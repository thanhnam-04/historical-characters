import asyncio
import json
import sqlite3
from dataclasses import replace
from pathlib import Path

import httpx
import pytest
from conftest import configure
from fastapi.testclient import TestClient
from test_api import conversation, new_user

from ai_service.config import AISettings
from ai_service.main import create_app as create_ai_app
from app.core.errors import AppError
from app.database import Database, now
from app.services.backups import create_bundle, restore_bundle


def document(client, status="draft"):
    response = client.post(
        "/api/admin/documents",
        json={
            "title": "Nguồn kiểm thử về Thăng Long",
            "author": "Cơ quan kiểm thử",
            "url": "https://example.com/testing-only",
            "topic": "Thăng Long",
            "content": "Tài liệu giả lập để kiểm tra truy xuất: Thăng Long là chủ đề của đoạn văn dùng trong bộ kiểm thử. Đây không phải tư liệu để dùng cho người dùng thật. "
            * 3,
            "status": status,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()["document"]


def test_repeated_request_replays_without_duplicate_message_or_charge(admin):
    app, client, provider = admin
    configure(client)
    cid = conversation(client)
    payload = {"content": "Xin chào", "requestId": "test-request-00000001"}
    first = client.post(f"/api/conversations/{cid}/messages", json=payload)
    count = len(provider.requests)
    second = client.post(f"/api/conversations/{cid}/messages", json=payload)
    assert first.status_code == second.status_code == 200
    assert '"replayed": true' in second.text
    assert len(provider.requests) == count
    assert client.get("/api/usage").json()["used"] == 1
    assert len(app.state.services.conversations.history(cid)["messages"]) == 2
    assert (
        client.post(
            f"/api/conversations/{cid}/messages", json={**payload, "content": "Different"}
        ).status_code
        == 409
    )


def test_retry_failed_request_reuses_user_message(admin):
    app, client, provider = admin
    configure(client)
    cid = conversation(client)
    payload = {"content": "Xin chào", "requestId": "test-request-00000002"}
    provider.status = 429
    assert client.post(f"/api/conversations/{cid}/messages", json=payload).status_code == 429
    provider.status = 200
    assert client.post(f"/api/conversations/{cid}/messages", json=payload).status_code == 200
    messages = app.state.services.conversations.history(cid)["messages"]
    assert [item["role"] for item in messages] == ["user", "assistant"]
    assert client.get("/api/usage").json()["used"] == 1


def test_expired_job_refund_is_idempotent(admin):
    app, client, _ = admin
    services = app.state.services
    user = services.db.one("SELECT * FROM users LIMIT 1")
    completed = services.usage.reserve(user, "chat", "model")
    services.usage.finish(completed, "success")
    expired = services.usage.reserve(user, "chat", "model")
    services.db.execute(
        "UPDATE locks SET expires_at=? WHERE request_id=?", now() - 1, expired["id"]
    )
    services.usage.recover_expired()
    services.usage.recover_expired()
    services.usage.finish(expired, "error")
    assert services.usage.used(user["id"]) == 1
    assert (
        services.db.one("SELECT count FROM limits WHERE key=?", services.usage.day_key("system"))[
            "count"
        ]
        == 1
    )
    assert not services.usage.in_flight(user["id"])


def test_global_daily_limit_is_counted_across_completed_jobs(admin):
    app, _, _ = admin
    service = app.state.services
    service.usage.settings = replace(service.settings, daily_ai_limit=3)
    user = service.db.one("SELECT * FROM users LIMIT 1")
    for _ in range(3):
        job = service.usage.reserve(user, "chat", "model")
        service.usage.finish(job, "success")
    with pytest.raises(AppError) as error:
        service.usage.reserve(user, "chat", "model")
    assert error.value.status == 429


def test_only_reviewed_documents_are_retrieved_and_sources_survive_reload(admin):
    app, client, provider = admin
    configure(client)
    saved = document(client)
    assert app.state.services.knowledge.retrieve("Thăng Long") == []
    update = {key: saved[key] for key in ("title", "author", "url", "topic", "content", "status")}
    update["status"] = "approved"
    assert client.put("/api/admin/documents/" + saved["id"], json=update).status_code == 200
    cid = conversation(client)
    result = client.post(f"/api/conversations/{cid}/messages", json={"content": "Thăng Long"})
    assert result.status_code == 200
    payload = json.loads(provider.requests[-1].content)
    assert "<TAI_LIEU>" in payload["messages"][0]["content"]
    assert saved["title"] in payload["messages"][0]["content"]
    answer = client.get(f"/api/conversations/{cid}").json()["messages"][-1]
    assert answer["sources"][0]["url"] == saved["url"]
    assert "excerpt" not in answer["sources"][0]
    assert (
        client.get(f"/api/conversations/{cid}/export").json()["messages"][-1]["sources"]
        == answer["sources"]
    )
    update["status"] = "draft"
    client.put("/api/admin/documents/" + saved["id"], json=update)
    assert app.state.services.knowledge.retrieve("Thăng Long") == []


def test_strict_knowledge_mode_does_not_spend_quota_without_reviewed_sources(admin):
    app, client, provider = admin
    configure(client)
    service = app.state.services
    service.configuration.settings = replace(service.settings, require_knowledge=True)
    cid = conversation(client)
    response = client.post(
        f"/api/conversations/{cid}/messages",
        json={"content": "Unknown question", "requestId": "knowledge-request-00001"},
    )
    assert response.status_code == 503
    assert not provider.requests
    assert client.get("/api/usage").json()["used"] == 0
    assert service.db.one("SELECT status FROM message_requests")["status"] == "error"


def test_document_review_requires_sufficient_content_and_admin(admin):
    app, client, _ = admin
    member, _ = new_user(app)
    saved = document(client)
    update = {key: saved[key] for key in ("title", "author", "url", "topic", "content", "status")}
    assert member.get("/api/admin/documents").status_code == 403
    assert member.post("/api/admin/documents", json=update).status_code == 403
    assert (
        client.put(
            "/api/admin/documents/" + saved["id"],
            json={**update, "status": "approved", "content": "Too short"},
        ).status_code
        == 400
    )
    assert (
        client.put(
            "/api/admin/documents/" + saved["id"], json={**update, "url": "http://example.com"}
        ).status_code
        == 400
    )


def test_report_permissions_and_permanent_deletion_cascade(admin):
    app, client, _ = admin
    configure(client)
    cid = conversation(client)
    client.post(
        f"/api/conversations/{cid}/messages",
        json={"content": "Xin chào", "requestId": "delete-request-0000001"},
    )
    answer = client.get(f"/api/conversations/{cid}").json()["messages"][-1]
    member, _ = new_user(app)
    assert (
        member.post(
            f"/api/messages/{answer['id']}/reports", json={"reason": "Cần kiểm tra"}
        ).status_code
        == 404
    )
    assert (
        client.post(
            f"/api/messages/{answer['id']}/reports", json={"reason": "Cần kiểm tra nguồn"}
        ).status_code
        == 201
    )
    report = client.get("/api/admin/reports").json()["items"][0]
    assert (
        client.patch("/api/admin/reports/" + report["id"], json={"status": "resolved"}).status_code
        == 200
    )
    assert client.delete(f"/api/conversations/{cid}/permanent").status_code == 400
    client.delete(f"/api/conversations/{cid}")
    assert member.delete(f"/api/conversations/{cid}/permanent").status_code == 404
    assert client.delete(f"/api/conversations/{cid}/permanent").status_code == 200
    assert client.get(f"/api/conversations/{cid}").status_code == 404
    for table in ("messages", "message_sources", "message_requests", "reports"):
        assert app.state.services.db.one(f"SELECT COUNT(*) n FROM {table}")["n"] == 0


def test_schema_migrations_can_run_again_without_losing_existing_data(tmp_path):
    db = Database(tmp_path / "test.sqlite3")
    db.initialize()
    db.execute("INSERT INTO settings VALUES('sentinel','keep',0)")
    db.initialize()
    assert db.one("SELECT value FROM settings WHERE key='sentinel'")["value"] == "keep"
    expected = {
        path.name for path in Path(__file__).parents[1].joinpath("app/migrations").glob("*.sql")
    }
    assert {row["name"] for row in db.all("SELECT name FROM schema_migrations")} == expected


def test_encrypted_backup_restore_and_wrong_key_preserve_existing_data(admin, tmp_path):
    app, _, _ = admin
    settings = app.state.services.settings
    bundle = tmp_path / "snapshot.hcbackup"
    key = bytes(range(32))
    create_bundle(settings, bundle, key)
    assert settings.app_secret.encode() not in bundle.read_bytes()
    restored = restore_bundle(bundle, tmp_path / "restored", key)
    with sqlite3.connect(restored / "backend/data/app.sqlite3") as db:
        assert db.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 1
    assert settings.app_secret in (restored / "backend/.env").read_text(encoding="utf-8")
    with pytest.raises(ValueError):
        restore_bundle(bundle, restored, key)
    with pytest.raises(Exception):
        restore_bundle(bundle, tmp_path / "wrong-key", b"x" * 32)
    assert not (tmp_path / "wrong-key").exists()


def test_ai_production_settings_do_not_require_application_secret(monkeypatch, tmp_path):
    import ai_service.config as config

    monkeypatch.setattr(config, "BACKEND_ROOT", tmp_path)
    monkeypatch.delenv("APP_SECRET", raising=False)
    monkeypatch.setenv("AI_SERVICE_TOKEN", "a" * 64)
    monkeypatch.setenv("APP_ENV", "production")
    settings = AISettings.load()
    assert settings.service_token == "a" * 64
    assert not hasattr(settings, "app_secret")
    monkeypatch.setenv("AI_SERVICE_TOKEN", "")
    with pytest.raises(RuntimeError):
        AISettings.load()


def test_ai_admission_rejects_overload_and_timeout_releases_slot(admin):
    service = admin[0].state.services
    settings = replace(service.settings, request_timeout=0.02, max_concurrent_ai=1)

    async def slow(request):
        await asyncio.sleep(1)
        return httpx.Response(200, json={})

    ai = create_ai_app(settings, httpx.MockTransport(slow))
    headers = {"Authorization": "Bearer " + settings.service_token}
    with TestClient(ai) as client:
        ai.state.active = 1
        assert client.post("/internal/models", headers=headers, json={}).status_code == 429
        ai.state.active = 0
        assert client.post("/internal/models", headers=headers, json={}).status_code == 504
        assert ai.state.active == 0


def test_request_id_readiness_and_registration_override(admin):
    app, client, _ = admin
    response = client.get("/api/ready", headers={"X-Request-ID": "test-correlation-123"})
    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == "test-correlation-123"
    assert client.get("/api/admin/operations").json()["requests"]["total"] > 0
    app.state.services.auth.settings = replace(
        app.state.services.settings, registration_enabled=False
    )
    assert (
        client.post(
            "/api/auth/register",
            json={
                "name": "Guest",
                "email": "guest@example.com",
                "password": "Password-for-testing123",
            },
        ).status_code
        == 403
    )
