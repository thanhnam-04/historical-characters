"""HTTP boundary between the web application and the stateless AI service."""

import httpx

from app.core.errors import AppError
from app.core.observability import current_request_id
from app.core.speech import LOCAL_EPIC_MODEL


class AIClient:
    def __init__(self, client, configuration, token):
        self.client, self.configuration, self.token = client, configuration, token

    def headers(self):
        if not self.configuration.api_key():
            raise AppError(503, "Admin chưa kết nối OpenRouter.")
        return {"Authorization": "Bearer " + self.token}

    async def request(self, path, *, config=None, stream=False, **payload):
        request = self.client.build_request(
            "POST",
            path,
            headers={
                "Authorization": "Bearer " + self.token,
                "X-Request-ID": current_request_id.get(),
            },
            json={
                "api_key": self.configuration.api_key(),
                "config": (config or self.configuration.get()).model_dump(),
                **payload,
            },
        )
        try:
            response = await self.client.send(request, stream=stream)
        except httpx.HTTPError as error:
            raise AppError(503, "Chưa kết nối được AI service. Hãy kiểm tra dịch vụ AI.") from error
        if not response.is_success:
            try:
                await response.aread()
                message = response.json().get("error")
                if not isinstance(message, str):
                    message = "AI service từ chối yêu cầu."
                raise AppError(response.status_code, message)
            finally:
                await response.aclose()
        return response

    async def connection(self):
        self.headers()
        return (await self.request("/internal/connection")).json()

    async def models(self, include_paid=False):
        return (await self.request("/internal/models", include_paid=include_paid)).json()["items"]

    async def chat(self, config, messages, sources=None):
        self.headers()
        return await self.request(
            "/internal/chat", config=config, messages=messages, sources=sources or [], stream=True
        )

    async def speech(self, config, text):
        if config.ttsModel != LOCAL_EPIC_MODEL:
            self.headers()
        response = await self.request("/internal/speech", config=config, text=text)
        return response.content, response.headers.get("content-type", "audio/mpeg")
