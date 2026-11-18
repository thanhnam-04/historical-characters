"""Offline provider fixture used only by load_smoke.py, never a production entrypoint."""

import asyncio
import os
from pathlib import Path

import httpx

from ai_service.config import AISettings
from ai_service.main import create_app as ai_factory
from app.core.config import Settings
from app.main import create_app as web_factory


class Stream(httpx.AsyncByteStream):
    async def __aiter__(self):
        for piece in [
            b'data: {"choices":[{"delta":{"content":"Xin chao "}}]}\n\n',
            b'data: {"choices":[{"delta":{"content":"tu fixture."}}]}\n\n',
            b"data: [DONE]\n\n",
        ]:
            await asyncio.sleep(0.2)
            yield piece


def guard():
    if os.environ.get("HISTORICAL_SMOKE_ONLY") != "1":
        raise RuntimeError("This entrypoint is only for isolated offline smoke tests.")


def ai():
    guard()

    async def handle(request):
        if request.url.host != "openrouter.ai":
            raise RuntimeError("Unexpected provider host")
        return httpx.Response(
            200, stream=Stream(), headers={"content-type": "text/event-stream"}
        )

    return ai_factory(
        AISettings("offline-smoke-token-" * 3, 8, 10), httpx.MockTransport(handle)
    )


def web():
    guard()
    settings = Settings(
        Path(os.environ["SMOKE_DATABASE"]),
        "offline-smoke-secret-" * 4,
        openrouter_api_key="sk-or-offline-fake",
        ai_service_url=os.environ["SMOKE_AI_URL"],
        ai_service_token="offline-smoke-token-" * 3,
        request_timeout=10,
    )
    return web_factory(settings)
