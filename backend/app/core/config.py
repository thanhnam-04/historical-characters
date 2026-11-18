import hashlib
import os
import secrets
from dataclasses import dataclass
from pathlib import Path

from dotenv import dotenv_values

BACKEND_ROOT = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class Settings:
    database_path: Path
    app_secret: str
    public_origin: str = "http://127.0.0.1:8767"
    openrouter_api_key: str = ""
    frontend_dist: Path = BACKEND_ROOT.parent / "frontend" / "dist"
    ai_service_url: str = "http://127.0.0.1:8768"
    ai_service_token: str = ""
    require_knowledge: bool = False
    daily_ai_limit: int = 500
    max_concurrent_ai: int = 8
    request_timeout: int = 90
    registration_enabled: bool = True

    @property
    def service_token(self):
        return (
            self.ai_service_token
            or hashlib.sha256(("historical-characters-ai:" + self.app_secret).encode()).hexdigest()
        )

    @classmethod
    def load(cls):
        env_path = BACKEND_ROOT / ".env"
        if not env_path.exists() and not os.environ.get("APP_SECRET"):
            if (BACKEND_ROOT / "data" / "app.sqlite3").exists():
                raise RuntimeError("Restore backend/.env before opening an existing database.")
            env_path.write_text(f"APP_SECRET={secrets.token_hex(48)}\n", encoding="utf-8")
        values = {**dotenv_values(env_path), **os.environ}
        secret = values.get("APP_SECRET", "")
        if len(secret) < 32:
            raise RuntimeError("APP_SECRET must contain at least 32 characters.")
        if values.get("APP_ENV") == "production":
            if secret.startswith("replace-") or len(values.get("AI_SERVICE_TOKEN", "")) < 32:
                raise RuntimeError(
                    "Production requires a real APP_SECRET and a separate AI_SERVICE_TOKEN."
                )
        for name, default in (
            ("DAILY_AI_LIMIT", 500),
            ("AI_MAX_CONCURRENT", 8),
            ("AI_REQUEST_TIMEOUT", 90),
        ):
            if int(values.get(name, default)) <= 0:
                raise RuntimeError(name + " must be positive.")
        path = Path(values.get("DATABASE_PATH", str(BACKEND_ROOT / "data" / "app.sqlite3")))
        if not path.is_absolute():
            path = BACKEND_ROOT / path
        return cls(
            path,
            secret,
            values.get("PUBLIC_ORIGIN", cls.public_origin),
            values.get("OPENROUTER_API_KEY", ""),
            ai_service_url=values.get("AI_SERVICE_URL", cls.ai_service_url),
            ai_service_token=values.get("AI_SERVICE_TOKEN", ""),
            require_knowledge=values.get("REQUIRE_KNOWLEDGE", "false").lower() == "true",
            daily_ai_limit=int(values.get("DAILY_AI_LIMIT", "500")),
            max_concurrent_ai=int(values.get("AI_MAX_CONCURRENT", "8")),
            request_timeout=int(values.get("AI_REQUEST_TIMEOUT", "90")),
            registration_enabled=values.get("REGISTRATION_ENABLED", "true").lower() == "true",
        )
