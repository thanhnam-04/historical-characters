import asyncio
from dataclasses import replace

import httpx
import pytest
from conftest import TEST_KEY, ProviderStub, configure
from fastapi.testclient import TestClient
from test_api import conversation

from ai_service.main import ChatRequest, create_app
from app.core.config import Settings


@pytest.fixture
def ai(tmp_path):
    settings = Settings(tmp_path / "unused.sqlite3", "ai-test-secret-" * 4)
    stub = ProviderStub()
    app = create_app(settings, httpx.MockTransport(stub))
    with TestClient(app) as client:
        yield client, settings, stub
    assert not settings.database_path.exists()


@pytest.mark.parametrize("path", ["connection", "models", "chat", "speech"])
def test_internal_endpoints_require_service_token(ai, path):
    client, settings, stub = ai
    assert client.get("/health").json()["ok"]
    for token in ("", "Bearer invalid"):
        response = client.post(
            "/internal/" + path, json={"api_key": TEST_KEY}, headers={"Authorization": token}
        )
        assert response.status_code == 401
        assert TEST_KEY not in response.text
    assert not stub.requests


def test_authenticated_service_does_not_echo_invalid_key_or_payload(ai):
    client, settings, stub = ai
    headers = {"Authorization": "Bearer " + settings.service_token}
    response = client.post(
        "/internal/chat",
        headers=headers,
        json={"api_key": TEST_KEY, "messages": [{"role": "system", "content": TEST_KEY}]},
    )
    assert response.status_code == 400
    assert TEST_KEY not in response.text
    response = client.post("/internal/connection", headers=headers, json={"api_key": TEST_KEY})
    assert response.status_code == 200
    assert stub.requests[-1].headers["Authorization"] == "Bearer " + TEST_KEY
    assert stub.requests[-1].headers["Authorization"] != headers["Authorization"]


def test_service_rejects_paid_chat_before_contacting_provider(ai):
    client, settings, stub = ai
    response = client.post(
        "/internal/chat",
        headers={"Authorization": "Bearer " + settings.service_token},
        json={
            "api_key": TEST_KEY,
            "config": {"chatModel": "paid/model"},
            "messages": [{"role": "user", "content": "Hello"}],
        },
    )
    assert response.status_code == 400
    assert not stub.requests


def test_explicit_token_allows_independently_configured_services(ai):
    _, settings, _ = ai
    other = replace(settings, app_secret="different-secret", ai_service_token="shared-token")
    assert replace(settings, ai_service_token="shared-token").service_token == other.service_token


def test_ai_stream_closes_upstream_on_cancellation(tmp_path):
    class Stream(httpx.AsyncByteStream):
        closed = False

        async def __aiter__(self):
            yield b'data: {"choices": []}\n\n'
            await asyncio.Event().wait()

        async def aclose(self):
            self.closed = True

    stream = Stream()

    async def run():
        settings = Settings(tmp_path / "unused.sqlite3", "test-secret-" * 8)
        app = create_app(
            settings,
            httpx.MockTransport(
                lambda request: httpx.Response(
                    200, stream=stream, headers={"content-type": "text/event-stream"}
                )
            ),
        )
        async with app.router.lifespan_context(app):
            endpoint = next(
                route.endpoint for route in app.routes if route.path == "/internal/chat"
            )
            response = await endpoint(
                ChatRequest(api_key=TEST_KEY, messages=[{"role": "user", "content": "Hello"}])
            )
            iterator = response.body_iterator
            assert (await iterator.__anext__()).startswith(b"data:")
            assert not stream.closed
            with pytest.raises(asyncio.CancelledError):
                await iterator.athrow(asyncio.CancelledError())
            assert stream.closed

    asyncio.run(run())


def test_unreachable_ai_service_refunds_quota_and_web_still_works(admin):
    app, client, _ = admin
    configure(client)
    cid = conversation(client)

    async def unavailable(request):
        raise httpx.ConnectError("AI service is offline", request=request)

    service = app.state.services
    original = service.provider.client
    service.provider.client = httpx.AsyncClient(
        base_url=service.settings.ai_service_url, transport=httpx.MockTransport(unavailable)
    )
    try:
        response = client.post(f"/api/conversations/{cid}/messages", json={"content": "Xin chào"})
        assert response.status_code == 503
        assert TEST_KEY not in response.text
        assert client.get("/api/health").status_code == 200
        assert client.get("/api/usage").json()["used"] == 0
        assert not service.usage.in_flight(client.get("/api/me").json()["user"]["id"])
    finally:
        asyncio.run(service.provider.client.aclose())
        service.provider.client = original
