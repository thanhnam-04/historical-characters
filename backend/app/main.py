import asyncio
import hashlib
import logging
from contextlib import asynccontextmanager
from types import SimpleNamespace

import httpx
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from app.api import admin, auth, characters, conversations, figures, profile, voices
from app.core.config import Settings
from app.core.errors import AppError
from app.core.observability import install_telemetry
from app.database import Database
from app.repositories.conversations import ConversationRepository
from app.repositories.users import UserRepository
from app.services.ai_client import AIClient
from app.services.authentication import AuthenticationService
from app.services.characters import CharacterService
from app.services.chat import ChatService
from app.services.configuration import ConfigurationService
from app.services.figures import FigureService
from app.services.knowledge import KnowledgeService
from app.services.model_optimization import ModelOptimizer
from app.services.usage import UsageService
from app.services.voices import VoiceService


def create_app(settings: Settings | None = None, transport=None):
    settings = settings or Settings.load()
    db = Database(settings.database_path)
    db.initialize()
    configuration = ConfigurationService(db, settings)
    usage = UsageService(db, settings)
    optimizer = ModelOptimizer(db)
    client = httpx.AsyncClient(
        base_url=settings.ai_service_url,
        timeout=httpx.Timeout(90, connect=15),
        transport=transport,
    )
    provider = AIClient(client, configuration, settings.service_token)

    @asynccontextmanager
    async def lifespan(app):
        usage.recover_expired()

        async def recover():
            while True:
                await asyncio.sleep(15)
                usage.recover_expired()

        recovery = asyncio.create_task(recover())
        optimization = asyncio.create_task(optimizer.run())
        try:
            yield
        finally:
            recovery.cancel()
            optimization.cancel()
            await asyncio.gather(recovery, optimization, return_exceptions=True)
            await client.aclose()

    application = FastAPI(title="Historical Characters API", version="3.0.0", lifespan=lifespan)
    install_telemetry(application)
    application.state.services = SimpleNamespace(
        settings=settings,
        characters=CharacterService(db, optimizer),
        figures=FigureService(db),
        voices=VoiceService(db),
        db=db,
        optimizer=optimizer,
        configuration=configuration,
        knowledge=KnowledgeService(db),
        usage=usage,
        users=UserRepository(db),
        conversations=ConversationRepository(db),
        auth=AuthenticationService(db, settings, configuration, usage),
        provider=provider,
        chat=ChatService(db, configuration, usage, provider),
    )

    @application.exception_handler(AppError)
    async def application_error(request, error):
        return JSONResponse({"error": error.message}, status_code=error.status)

    @application.exception_handler(RequestValidationError)
    @application.exception_handler(ValidationError)
    async def validation_error(request, error):
        # Do not echo submitted passwords or provider keys in validation errors.
        messages = [item["msg"].removeprefix("Value error, ") for item in error.errors()]
        return JSONResponse(
            {"error": "Dữ liệu chưa hợp lệ: " + "; ".join(messages)}, status_code=400
        )

    @application.exception_handler(httpx.HTTPError)
    async def provider_error(request, error):
        return JSONResponse(
            {"error": "Chưa kết nối được dịch vụ AI. Hãy thử lại sau."}, status_code=502
        )

    @application.exception_handler(Exception)
    async def unknown_error(request, error):
        logging.getLogger("longvan").error("Unhandled application error: %s", type(error).__name__)
        return JSONResponse(
            {"error": "Máy chủ gặp sự cố. Hãy thử lại hoặc liên hệ admin."}, status_code=500
        )

    @application.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        if request.url.path.startswith("/api/"):
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    @application.get("/api/health")
    def health():
        try:
            frontend_build = hashlib.sha256(
                (settings.frontend_dist / "index.html").read_bytes()
            ).hexdigest()[:12]
        except OSError:
            frontend_build = None
        return {
            "ok": True,
            "service": "historical-characters",
            "version": "3.0.0",
            "backend": "python",
            "frontendBuild": frontend_build,
        }

    @application.get("/api/ready")
    async def readiness():
        db.one("SELECT 1")
        try:
            response = await client.get("/ready", timeout=2)
            response.raise_for_status()
        except httpx.HTTPError:
            return JSONResponse({"ok": False, "dependency": "ai-service"}, status_code=503)
        return {
            "ok": True,
            "knowledgeReady": bool(
                db.one("SELECT 1 FROM documents WHERE status='approved' LIMIT 1")
            ),
        }

    for router in (
        auth.router,
        profile.router,
        conversations.router,
        admin.router,
        characters.router,
        figures.router,
        voices.router,
    ):
        application.include_router(router, prefix="/api")

    dist = settings.frontend_dist
    if dist.exists():
        application.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")
        application.mount("/dragon", StaticFiles(directory=dist / "dragon"), name="dragon")

        @application.get("/favicon.svg", include_in_schema=False)
        def favicon():
            return FileResponse(dist / "favicon.svg")

        @application.get("/{path:path}", include_in_schema=False)
        def frontend(path: str):
            if path.startswith("api/"):
                raise AppError(404, "Không tìm thấy API.")
            return FileResponse(
                dist / "index.html",
                headers={"Cache-Control": "no-cache, max-age=0, must-revalidate"},
            )

    return application
