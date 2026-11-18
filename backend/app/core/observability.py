"""Bounded process metrics and access logs without query strings or message bodies."""

import json
import logging
import re
import time
import uuid
from contextvars import ContextVar

current_request_id = ContextVar("request_id", default="")


def install_telemetry(app):
    logger = logging.getLogger("historical.access")
    if not logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(logging.Formatter("%(message)s"))
        logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False
    app.state.request_metrics = {"total": 0, "errors": 0, "durationMs": 0}
    app.add_middleware(RequestTelemetry, metrics=app.state.request_metrics)


class RequestTelemetry:
    def __init__(self, app, metrics):
        self.app, self.metrics = app, metrics

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = dict(scope.get("headers", []))
        candidate = headers.get(b"x-request-id", b"").decode("ascii", errors="ignore")
        request_id = (
            candidate if re.fullmatch(r"[a-zA-Z0-9-]{8,64}", candidate) else str(uuid.uuid4())
        )
        status, start = 500, time.monotonic()
        token = current_request_id.set(request_id)

        async def observed(message):
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
                message.setdefault("headers", []).append((b"x-request-id", request_id.encode()))
            await send(message)

        try:
            await self.app(scope, receive, observed)
        finally:
            current_request_id.reset(token)
            duration = round((time.monotonic() - start) * 1000, 2)
            self.metrics["total"] += 1
            self.metrics["errors"] += int(status >= 500)
            self.metrics["durationMs"] += duration
            logging.getLogger("historical.access").info(
                json.dumps(
                    {
                        "requestId": request_id,
                        "method": scope["method"],
                        "status": status,
                        "durationMs": duration,
                    },
                    separators=(",", ":"),
                )
            )
