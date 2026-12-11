import json
import sqlite3
from pathlib import Path

from conftest import configure

from app.database import Database


def test_selected_persona_is_saved_and_isolated_between_conversations(admin):
    _, client, provider = admin
    configure(client)
    conversations = []
    for figure_id, name in (
        ("tran-hung-dao", "Trần Hưng Đạo"),
        ("quang-trung", "Quang Trung"),
        ("trung-trac", "Trưng Trắc"),
    ):
        created = client.post("/api/conversations", json={"figureId": figure_id})
        assert created.status_code == 201
        conversation = created.json()["conversation"]
        conversations.append(conversation)
        assert conversation["figure_id"] == figure_id
        response = client.post(
            f"/api/conversations/{conversation['id']}/messages", json={"content": "Xin chào"}
        )
        assert response.status_code == 200
        prompt = json.loads(provider.requests[-1].content)["messages"][0]["content"]
        assert name in prompt
        assert "Long Vân" not in prompt
        assert "vai diễn AI" in prompt

    first = conversations[0]
    detail = client.get(f"/api/conversations/{first['id']}").json()
    assert detail["conversation"]["figure_id"] == "tran-hung-dao"
    assert len(detail["messages"]) == 2
    response = client.post(
        f"/api/conversations/{first['id']}/messages", json={"content": "Tiếp tục"}
    )
    assert response.status_code == 200
    assert "Trần Hưng Đạo" in json.loads(provider.requests[-1].content)["messages"][0]["content"]


def test_unknown_persona_is_rejected_and_legacy_conversations_still_work(admin):
    _, client, _ = admin
    assert client.post("/api/conversations", json={"figureId": "unknown"}).status_code == 404
    response = client.post("/api/conversations", json={})
    assert response.status_code == 201
    assert response.json()["conversation"]["figure_id"] is None


def test_upgrade_keeps_existing_conversation_and_messages(tmp_path):
    db = Database(tmp_path / "legacy.sqlite3")
    schema = Path(__file__).parents[1] / "app" / "schema.sql"
    with sqlite3.connect(db.path) as connection:
        connection.executescript(schema.read_text(encoding="utf-8"))
        connection.execute(
            "INSERT INTO users(id,email,name,created_at,last_login) VALUES('u','u@example.com','User',0,0)"
        )
        connection.execute("INSERT INTO conversations VALUES('c','u','Hội thoại cũ',0,0,NULL)")
        connection.execute(
            "INSERT INTO messages(id,conversation_id,role,content,created_at) VALUES('m','c','user','Xin chào',0)"
        )
    db.initialize()
    db.initialize()
    assert db.one("SELECT * FROM conversations WHERE id='c'")["figure_id"] is None
    assert db.one("SELECT * FROM conversations WHERE id='c'")["title"] == "Hội thoại cũ"
    assert db.one("SELECT * FROM messages WHERE id='m'")["content"] == "Xin chào"
