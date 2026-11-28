import json

from conftest import configure
from test_api import new_user
from test_characters import glb


def create_figure(client, **changes):
    payload = {
        "name": "Nhân vật thử nghiệm",
        "period": "Thời kỳ thử nghiệm",
        "description": "Giới thiệu để kiểm thử",
        "systemPrompt": "Chỉ dẫn riêng của admin: giải thích phù hợp với học sinh.",
        "ttsVoice": "figure-test-voice",
        "published": False,
        **changes,
    }
    response = client.post("/api/admin/figures", json=payload)
    assert response.status_code == 201, response.text
    return response.json()["figure"], payload


def test_historical_commander_uses_acted_ai_voice_with_browser_default(admin):
    app, owner, provider = admin
    configure(owner, ttsEnabled=True, ttsEngine="browser")
    catalog = {item["id"]: item for item in owner.get("/api/figures").json()["items"]}
    assert catalog["tran-hung-dao"]["ttsEngine"] == "openrouter"
    assert catalog["trung-trac"]["ttsEngine"] is None
    assert "ttsInstructions" not in catalog["tran-hung-dao"]

    answers = {}
    for figure_id in ("tran-hung-dao", "trung-trac"):
        created = owner.post("/api/conversations", json={"figureId": figure_id})
        cid = created.json()["conversation"]["id"]
        assert (
            owner.post(
                f"/api/conversations/{cid}/messages", json={"content": "Xin chào"}
            ).status_code
            == 200
        )
        answers[figure_id] = owner.get(f"/api/conversations/{cid}").json()["messages"][-1]["id"]

    response = owner.post("/api/tts", json={"messageId": answers["tran-hung-dao"]})
    assert response.status_code == 200
    speech = json.loads(provider.requests[-1].content)
    assert speech["model"] == "fish-audio/s2.1-pro-free:free"
    assert "heroic" in speech["instructions"]
    assert "authoritative" in speech["instructions"]
    assert speech["voice"] == "0d8d700984bd49d3b286694256cbddde"

    calls = len(provider.requests)
    used = owner.get("/api/usage").json()["used"]
    assert owner.post("/api/tts", json={"messageId": answers["trung-trac"]}).status_code == 400
    assert len(provider.requests) == calls
    assert owner.get("/api/usage").json()["used"] == used

    for disabled in ({"ttsEnabled": False}, {"ttsEnabled": True, "ttsEngine": "off"}):
        configure(owner, **disabled)
        assert (
            owner.post("/api/tts", json={"messageId": answers["tran-hung-dao"]}).status_code == 400
        )
        assert len(provider.requests) == calls


def test_figure_speech_direction_can_be_edited_and_cannot_bypass_free_only(admin):
    _, owner, provider = admin
    configure(owner, ttsEnabled=True, ttsEngine="browser")
    figure, payload = create_figure(
        owner,
        published=True,
        ttsModel="fish-audio/s2.1-pro-free:free",
        ttsVoice="",
        ttsInstructions="Speak Vietnamese with a dignified, heroic delivery.",
    )
    assert figure["ttsInstructions"] == payload["ttsInstructions"]
    cid = owner.post("/api/conversations", json={"figureId": figure["id"]}).json()["conversation"][
        "id"
    ]
    owner.post(f"/api/conversations/{cid}/messages", json={"content": "Xin chào"})
    answer = owner.get(f"/api/conversations/{cid}").json()["messages"][-1]["id"]
    edited = {**payload, "ttsInstructions": "Speak with a calm, authoritative voice."}
    assert owner.put(f"/api/admin/figures/{figure['id']}", json=edited).status_code == 200
    assert owner.post("/api/tts", json={"messageId": answer}).status_code == 200
    assert json.loads(provider.requests[-1].content)["instructions"] == edited["ttsInstructions"]

    assert (
        owner.put(
            f"/api/admin/figures/{figure['id']}", json={**edited, "ttsModel": "paid/voice"}
        ).status_code
        == 200
    )
    calls = len(provider.requests)
    assert owner.post("/api/tts", json={"messageId": answer}).status_code == 400
    assert len(provider.requests) == calls


def test_admin_publishes_character_and_user_chats_with_that_role_and_voice(admin):
    app, owner, provider = admin
    configure(owner, ttsEnabled=True, ttsEngine="openrouter")
    member, _ = new_user(app)
    figure, payload = create_figure(owner)
    fid = figure["id"]
    assert fid not in [item["id"] for item in member.get("/api/figures").json()["items"]]
    assert member.post("/api/conversations", json={"figureId": fid}).status_code == 404
    assert (
        owner.put(f"/api/admin/figures/{fid}", json={**payload, "published": True}).status_code
        == 200
    )
    public = next(item for item in member.get("/api/figures").json()["items"] if item["id"] == fid)
    assert public["name"] == payload["name"]
    assert public["model"] is None
    assert "systemPrompt" not in public and "ttsVoice" not in public
    created = member.post("/api/conversations", json={"figureId": fid})
    assert created.status_code == 201, created.text
    cid = created.json()["conversation"]["id"]
    assert created.json()["conversation"]["figure"]["id"] == fid
    assert (
        member.post(f"/api/conversations/{cid}/messages", json={"content": "Xin chào"}).status_code
        == 200
    )
    prompt = json.loads(provider.requests[-1].content)["messages"][0]["content"]
    assert payload["name"] in prompt and payload["systemPrompt"] in prompt
    detail = member.get(f"/api/conversations/{cid}").json()
    answer = detail["messages"][-1]
    assert detail["conversation"]["figure"]["name"] == payload["name"]
    assert member.post("/api/tts", json={"messageId": answer["id"]}).status_code == 200
    assert json.loads(provider.requests[-1].content)["voice"] == payload["ttsVoice"]
    assert json.loads(provider.requests[-1].content)["input"] == answer["content"]
    assert (
        member.get(f"/api/conversations/{cid}/export").json()["conversation"]["figure"]["id"] == fid
    )
    assert payload["systemPrompt"] not in member.get(f"/api/conversations/{cid}/export").text


def test_admin_edits_and_hides_existing_role_without_losing_history(admin):
    app, owner, provider = admin
    configure(owner)
    member, _ = new_user(app)
    figure, payload = create_figure(owner, published=True)
    fid = figure["id"]
    cid = member.post("/api/conversations", json={"figureId": fid}).json()["conversation"]["id"]
    member.post(f"/api/conversations/{cid}/messages", json={"content": "Xin chào"})
    updated = {
        **payload,
        "name": "Tên được cập nhật",
        "systemPrompt": "Chỉ dẫn mới: dùng ví dụ dễ hiểu.",
    }
    assert owner.put(f"/api/admin/figures/{fid}", json=updated).status_code == 200
    assert (
        member.post(f"/api/conversations/{cid}/messages", json={"content": "Tiếp tục"}).status_code
        == 200
    )
    assert (
        updated["systemPrompt"]
        in json.loads(provider.requests[-1].content)["messages"][0]["content"]
    )
    assert (
        owner.put(f"/api/admin/figures/{fid}", json={**updated, "published": False}).status_code
        == 200
    )
    used = member.get("/api/usage").json()["used"]
    assert (
        member.post(f"/api/conversations/{cid}/messages", json={"content": "Còn nữa"}).status_code
        == 404
    )
    assert member.post("/api/conversations", json={"figureId": fid}).status_code == 404
    assert member.get("/api/usage").json()["used"] == used
    detail = member.get(f"/api/conversations/{cid}").json()
    assert len(detail["messages"]) == 4
    assert detail["conversation"]["figure"]["name"] == updated["name"]
    assert detail["conversation"]["figure"]["published"] is False
    assert (
        next(
            item for item in member.get("/api/conversations").json()["items"] if item["id"] == cid
        )["figure"]["published"]
        is False
    )
    app.state.services.db.initialize()
    assert not app.state.services.figures.get(fid)["published"]


def test_optional_3d_model_is_linked_to_its_figure_and_deleted_model_falls_back(admin):
    _, owner, _ = admin
    model = owner.post("/api/admin/characters?name=Test", content=glb()).json()
    figure, _ = create_figure(
        owner, published=True, modelId=model["id"], portraitUrl="https://example.com/portrait.png"
    )
    fid = figure["id"]
    public = next(item for item in owner.get("/api/figures").json()["items"] if item["id"] == fid)
    assert public["model"]["id"] == model["id"]
    assert public["portraitUrl"] == "https://example.com/portrait.png"
    assert owner.get(public["model"]["url"]).content == glb()
    assert owner.delete("/api/admin/characters/" + model["id"]).status_code == 200
    public = next(item for item in owner.get("/api/figures").json()["items"] if item["id"] == fid)
    assert public["model"] is None
    assert owner.post("/api/conversations", json={"figureId": fid}).status_code == 201


def test_catalog_management_requires_admin_and_csrf(admin):
    app, owner, _ = admin
    member, _ = new_user(app)
    assert member.get("/api/figures").status_code == 200
    assert member.get("/api/admin/figures").status_code == 403
    assert member.post("/api/admin/figures", json={"name": "Không được tạo"}).status_code == 403
    assert (
        member.put("/api/admin/figures/tran-hung-dao", json={"name": "Không được sửa"}).status_code
        == 403
    )
    assert (
        owner.post(
            "/api/admin/figures", json={"name": "CSRF"}, headers={"X-CSRF-Token": "wrong"}
        ).status_code
        == 403
    )
    assert owner.get("/api/figures", cookies={"longvan_session": "invalid"}).status_code == 401


def test_bad_image_and_missing_model_are_rejected(admin):
    _, owner, _ = admin
    assert owner.post("/api/admin/figures", json={"name": "   "}).status_code == 400
    for url in (
        "javascript:alert(1)",
        "data:image/svg+xml,test",
        "https://user:secret@example.com/photo",
    ):
        assert (
            owner.post("/api/admin/figures", json={"name": "Test", "portraitUrl": url}).status_code
            == 400
        )
    assert (
        owner.post("/api/admin/figures", json={"name": "Test", "modelId": "missing"}).status_code
        == 404
    )
