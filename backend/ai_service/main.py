"""Stateless AI process: no database, users, sessions or quota bookkeeping."""

import secrets
import time
from contextlib import asynccontextmanager
from types import SimpleNamespace
from typing import Literal

import anyio
import httpx
from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response, StreamingResponse
from pydantic import BaseModel, Field, SecretStr

from ai_service.config import AISettings
from ai_service.local_speech import LocalSpeech
from ai_service.provider import OpenRouter
from app.core.errors import AppError
from app.core.observability import install_telemetry
from app.core.speech import LOCAL_EPIC_MODEL
from app.schemas import AIConfig


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=18000)


class AIRequest(BaseModel):
    api_key: SecretStr = SecretStr("")
    config: AIConfig = Field(default_factory=AIConfig)


class ModelsRequest(AIRequest):
    include_paid: bool = False


class ChatRequest(AIRequest):
    messages: list[Message] = Field(min_length=1, max_length=24)
    sources: list["Source"] = Field(default_factory=list, max_length=3)


class Source(BaseModel):
    id: str = Field(max_length=80)
    label: str = Field(pattern=r"^D[1-3]$")
    title: str = Field(max_length=200)
    author: str = Field(max_length=160)
    url: str = Field(max_length=2000)
    excerpt: str = Field(max_length=2400)


class SpeechRequest(AIRequest):
    text: str = Field(min_length=1, max_length=5000)


def create_app(settings=None, transport=None):
    settings = settings or AISettings.load()
    client = httpx.AsyncClient(
        base_url="https://openrouter.ai/api/v1",
        timeout=httpx.Timeout(90, connect=15),
        transport=transport,
    )

    @asynccontextmanager
    async def lifespan(app):
        yield
        await app.state.local_speech.aclose()
        await client.aclose()

    app = FastAPI(title="Historical Characters AI Service", lifespan=lifespan)
    install_telemetry(app)
    app.state.active = 0
    app.state.local_speech = LocalSpeech()

    def acquire():
        if app.state.active >= settings.max_concurrent_ai:
            raise AppError(429, "AI service đang bận. Vui lòng thử lại sau.")
        app.state.active += 1

    @asynccontextmanager
    async def slot():
        acquire()
        try:
            with anyio.fail_after(settings.request_timeout):
                yield
        finally:
            app.state.active -= 1

    @app.exception_handler(TimeoutError)
    async def timeout_error(request, error):
        return JSONResponse({"error": "AI xử lý quá lâu. Vui lòng thử lại."}, status_code=504)

    @app.exception_handler(AppError)
    async def application_error(request, error):
        return JSONResponse({"error": error.message}, status_code=error.status)

    @app.exception_handler(RequestValidationError)
    async def validation_error(request, error):
        return JSONResponse({"error": "Yêu cầu AI không hợp lệ."}, status_code=400)

    @app.exception_handler(httpx.HTTPError)
    async def provider_error(request, error):
        return JSONResponse({"error": "Chưa kết nối được OpenRouter."}, status_code=502)

    async def authenticate(request: Request):
        expected = "Bearer " + settings.service_token
        if not secrets.compare_digest(
            request.headers.get("Authorization", "").encode(), expected.encode()
        ):
            raise AppError(401, "Không có quyền truy cập AI service.")

    def provider(payload):
        return OpenRouter(
            client,
            SimpleNamespace(api_key=payload.api_key.get_secret_value, get=lambda: payload.config),
        )

    def model_allowed(config, model):
        if config.freeOnly and model != "openrouter/free" and not model.endswith(":free"):
            raise AppError(400, "Chế độ hiện tại chỉ cho phép model miễn phí.")

    @app.get("/health")
    async def health():
        return {"ok": True, "service": "historical-characters-ai"}

    @app.get("/ready")
    async def ready():
        return {"ok": True, "active": app.state.active, "limit": settings.max_concurrent_ai}

    @app.post("/internal/connection", dependencies=[Depends(authenticate)])
    async def connection(payload: AIRequest):
        async with slot():
            return await provider(payload).connection()

    @app.post("/internal/models", dependencies=[Depends(authenticate)])
    async def models(payload: ModelsRequest):
        async with slot():
            return {"items": await provider(payload).models(payload.include_paid)}

    @app.post("/internal/chat", dependencies=[Depends(authenticate)])
    async def chat(payload: ChatRequest):
        model_allowed(payload.config, payload.config.chatModel)
        acquire()
        started = time.monotonic()
        try:
            with anyio.fail_after(settings.request_timeout):
                upstream = await provider(payload).chat(
                    payload.config,
                    [message.model_dump() for message in payload.messages],
                    [source.model_dump() for source in payload.sources],
                )
        except BaseException:
            app.state.active -= 1
            raise

        async def generate():
            try:
                with anyio.fail_after(
                    max(0.1, settings.request_timeout - (time.monotonic() - started))
                ):
                    async for chunk in upstream.aiter_bytes():
                        yield chunk
            except TimeoutError:
                yield b'data: {"error":{"message":"AI request timed out"}}\n\n'
            finally:
                with anyio.CancelScope(shield=True):
                    await upstream.aclose()
                    app.state.active -= 1

        return StreamingResponse(
            generate(),
            media_type=upstream.headers.get("content-type", "text/event-stream"),
            headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
        )

    @app.post("/internal/speech", dependencies=[Depends(authenticate)])
    async def speech(payload: SpeechRequest):
        model_allowed(payload.config, payload.config.ttsModel)
        async with slot():
            if payload.config.ttsModel == LOCAL_EPIC_MODEL:
                audio, media_type = await app.state.local_speech.speech(
                    payload.config, payload.text
                )
            else:
                audio, media_type = await provider(payload).speech(payload.config, payload.text)
        return Response(audio, media_type=media_type, headers={"Cache-Control": "no-store"})

    return app
