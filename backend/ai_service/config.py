"""Production AI settings require no application encryption key or database."""

import hashlib
import os
from dataclasses import dataclass

from dotenv import dotenv_values

from app.core.config import BACKEND_ROOT


@dataclass(frozen=True)
class AISettings:
    service_token: str
    max_concurrent_ai: int = 8
    request_timeout: int = 90

    @classmethod
    def load(cls):
        values = {**dotenv_values(BACKEND_ROOT / ".env"), **os.environ}
        token = values.get("AI_SERVICE_TOKEN", "")
        if not token and values.get("APP_ENV") != "production" and values.get("APP_SECRET"):
            token = hashlib.sha256(
                ("historical-characters-ai:" + values["APP_SECRET"]).encode()
            ).hexdigest()
        if len(token) < 32:
            raise RuntimeError("AI_SERVICE_TOKEN must contain at least 32 characters.")
        return cls(
            token,
            max(1, int(values.get("AI_MAX_CONCURRENT", "8"))),
            max(5, int(values.get("AI_REQUEST_TIMEOUT", "90"))),
        )
