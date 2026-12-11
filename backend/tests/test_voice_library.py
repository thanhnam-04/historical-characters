import json
import sqlite3
from pathlib import Path

from conftest import configure
from test_api import new_user
from test_figure_catalog import create_figure

from app.database import Database
from app.schemas import VoiceUpdate
from app.services.backups import create_bundle, restore_bundle
from app.services.voices import VoiceService


def payload(**changes):
    return {
        "name": "Giọng Bắc thử nghiệm",
        "engine": "openrouter",
        "model": "demo/voice:free",
        "voice": "voice-one",
        "instructions": "confident",
        "accent": "north",
        **changes,
    }


def test_voice_library_is_admin_only_and_mutations_require_csrf(admin):
    app, owner, _ = admin
    member, _ = new_user(app)
    for method, path, data in (
        ("GET", "/api/admin/voices", None),
        ("POST", "/api/admin/voices", payload()),
        ("PUT", "/api/admin/voices/grand-epic-local", payload()),
        ("DELETE", "/api/admin/voices/grand-epic-local", None),
        ("POST", "/api/admin/voices/grand-epic-local/preview", {"text": "Xin chào"}),
    ):
        assert member.request(method, path, json=data).status_code == 403
    assert (
        owner.post(
            "/api/admin/voices", json=payload(), headers={"X-CSRF-Token": "wrong"}
        ).status_code
        == 403
    )
    assert (
        owner.post(
            "/api/admin/voices/fish-vietnamese-deep/preview",
            json={},
            headers={"X-CSRF-Token": "wrong"},
        ).status_code
        == 403
    )
    assert {item["id"] for item in owner.get("/api/admin/voices").json()["items"]} >= {
        "grand-epic-local",
        "fish-vietnamese-deep",
    }


def test_editing_shared_voice_updates_assigned_figures_and_disabled_voice_blocks_speech(admin):
    app, owner, provider = admin
    configure(owner, ttsEnabled=True, ttsEngine="browser")
    response = owner.post("/api/admin/voices", json=payload())
    assert response.status_code == 201
    voice = response.json()["voice"]
    figure, figure_payload = create_figure(owner, published=True, voiceProfileId=voice["id"])
    cid = owner.post("/api/conversations", json={"figureId": figure["id"]}).json()["conversation"][
        "id"
    ]
    owner.post(f"/api/conversations/{cid}/messages", json={"content": "Xin chào"})
    answer = owner.get(f"/api/conversations/{cid}").json()["messages"][-1]["id"]
    assert (
        owner.put(
            "/api/admin/voices/" + voice["id"],
            json=payload(voice="voice-two", instructions="determined"),
        ).status_code
        == 200
    )
    assert owner.post("/api/tts", json={"messageId": answer}).status_code == 200
    speech = json.loads(provider.requests[-1].content)
    assert speech["voice"] == "voice-two" and speech["instructions"] == "determined"
    saved = next(
        item for item in owner.get("/api/admin/voices").json()["items"] if item["id"] == voice["id"]
    )
    assert saved["figures"] == [{"id": figure["id"], "name": figure["name"]}]
    assert owner.delete("/api/admin/voices/" + voice["id"]).status_code == 409
    assert (
        owner.put("/api/admin/voices/" + voice["id"], json=payload(enabled=False)).status_code
        == 200
    )
    before = len(provider.requests)
    assert owner.post("/api/tts", json={"messageId": answer}).status_code == 400
    assert len(provider.requests) == before
    assert (
        next(
            item for item in owner.get("/api/figures").json()["items"] if item["id"] == figure["id"]
        )["ttsEngine"]
        == "off"
    )
    assert (
        owner.post("/api/admin/figures", json={**figure_payload, "name": "Another"}).status_code
        == 400
    )
    # Unassigning is explicit; it makes deletion safe without changing other figures.
    assert (
        owner.put(
            "/api/admin/figures/" + figure["id"], json={**figure_payload, "voiceProfileId": None}
        ).status_code
        == 200
    )
    assert owner.delete("/api/admin/voices/" + voice["id"]).status_code == 200
    assert not app.state.services.db.one("SELECT 1 FROM voice_profiles WHERE id=?", voice["id"])


def test_voice_preview_obeys_free_mode_global_disable_quota_and_uses_saved_voice(admin):
    app, owner, provider = admin
    configure(owner, ttsEnabled=True)
    voice = owner.post("/api/admin/voices", json=payload()).json()["voice"]
    before = owner.get("/api/usage").json()["used"]
    response = owner.post(
        f"/api/admin/voices/{voice['id']}/preview", json={"text": "Non sông Đại Việt."}
    )
    assert response.status_code == 200 and response.headers["content-type"] == "audio/mpeg"
    speech = json.loads(provider.requests[-1].content)
    assert speech["input"] == "Non sông Đại Việt." and speech["voice"] == "voice-one"
    assert owner.get("/api/usage").json()["used"] == before + 1
    provider.status = 500
    assert owner.post(f"/api/admin/voices/{voice['id']}/preview", json={}).status_code == 502
    assert owner.get("/api/usage").json()["used"] == before + 1
    provider.status = 200
    owner.put(f"/api/admin/voices/{voice['id']}", json=payload(model="paid/voice"))
    calls = len(provider.requests)
    assert owner.post(f"/api/admin/voices/{voice['id']}/preview", json={}).status_code == 400
    assert len(provider.requests) == calls
    configure(owner, ttsEnabled=False)
    assert owner.post("/api/admin/voices/fish-vietnamese-deep/preview", json={}).status_code == 400
    assert len(provider.requests) == calls
    assert owner.post("/api/admin/voices", json=payload(engine="local")).status_code == 400
    assert (
        owner.post("/api/admin/voices", json=payload(sourceUrl="javascript:alert(1)")).status_code
        == 400
    )


def test_migration_preserves_existing_custom_voice_and_library_survives_reopen(tmp_path):
    path = tmp_path / "old.sqlite3"
    migrations = Path(__file__).parents[1] / "app/migrations"
    with sqlite3.connect(path) as connection:
        schema = Path(__file__).parents[1].joinpath("app/schema.sql")
        connection.executescript(schema.read_text(encoding="utf-8"))
        connection.execute(
            "CREATE TABLE schema_migrations(name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)"
        )
        for migration in sorted(migrations.glob("*.sql")):
            if migration.name == "006_voice_library.sql":
                break
            connection.executescript(migration.read_text(encoding="utf-8"))
            connection.execute("INSERT INTO schema_migrations VALUES(?,0)", (migration.name,))
        connection.execute(
            "UPDATE historical_figures SET tts_model='custom/voice:free',tts_voice='saved-voice',tts_instructions='solemn' WHERE id='tran-hung-dao'"
        )
    db = Database(path)
    db.initialize()
    figure = db.one("SELECT * FROM historical_figures WHERE id='tran-hung-dao'")
    voice = VoiceService(db).get(figure["voice_profile_id"])
    assert (voice["model"], voice["voice"], voice["instructions"]) == (
        "custom/voice:free",
        "saved-voice",
        "solemn",
    )
    saved = VoiceService(db).save(VoiceUpdate.model_validate(payload()), {"id": "test"})
    Database(path).initialize()
    assert VoiceService(Database(path)).get(saved["id"])["name"] == saved["name"]


def test_backup_restores_voice_presets_and_reference_audio(admin, tmp_path):
    app, owner, _ = admin
    voice = owner.post("/api/admin/voices", json=payload()).json()["voice"]
    settings = app.state.services.settings
    reference = settings.database_path.parent / "voices/grand-epic/reference.wav"
    reference.parent.mkdir(parents=True)
    reference.write_bytes(b"voice-reference-test")
    bundle = tmp_path / "voices.hcbackup"
    create_bundle(settings, bundle, b"v" * 32)
    restored = restore_bundle(bundle, tmp_path / "restored", b"v" * 32)
    assert (
        restored / "backend/data/voices/grand-epic/reference.wav"
    ).read_bytes() == reference.read_bytes()
    assert (
        VoiceService(Database(restored / "backend/data/app.sqlite3")).get(voice["id"])["voice"]
        == "voice-one"
    )
