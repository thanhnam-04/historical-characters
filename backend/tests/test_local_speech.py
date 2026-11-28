import asyncio
import base64
import io
import sys
import wave

import pytest
from conftest import configure
from test_figure_catalog import create_figure

from ai_service.local_speech import LocalSpeech
from app.core.errors import AppError
from app.core.speech import LOCAL_EPIC_MODEL, LOCAL_EPIC_VOICE
from app.schemas import AIConfig


def wav_bytes():
    output = io.BytesIO()
    with wave.open(output, "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(48000)
        audio.writeframes(bytes(9600))
    return output.getvalue()


def local_config():
    return AIConfig(ttsModel=LOCAL_EPIC_MODEL, ttsVoice=LOCAL_EPIC_VOICE, ttsEngine="local")


def test_local_voice_works_without_provider_key_and_keeps_ownership_and_disable_rules(
    admin, monkeypatch
):
    app, owner, cloud = admin
    calls = []

    async def local(self, config, text):
        calls.append((config, text))
        return wav_bytes(), "audio/wav"

    monkeypatch.setattr(LocalSpeech, "speech", local)
    configure(owner, ttsEnabled=True, ttsEngine="browser")
    figure, _ = create_figure(
        owner, published=True, ttsModel=LOCAL_EPIC_MODEL, ttsVoice=LOCAL_EPIC_VOICE
    )
    assert figure["ttsEngine"] == "local"
    cid = owner.post("/api/conversations", json={"figureId": figure["id"]}).json()["conversation"][
        "id"
    ]
    owner.post(f"/api/conversations/{cid}/messages", json={"content": "Xin chào"})
    answer = owner.get(f"/api/conversations/{cid}").json()["messages"][-1]
    assert owner.patch("/api/admin/config", json={"clearKey": True}).status_code == 200
    before = len(cloud.requests)
    response = owner.post("/api/tts", json={"messageId": answer["id"]})
    assert response.status_code == 200, response.text
    assert response.headers["content-type"] == "audio/wav"
    assert response.content == wav_bytes()
    assert len(cloud.requests) == before
    assert calls[0][0].ttsEngine == "local"
    assert calls[0][1] == answer["content"]
    used = owner.get("/api/usage").json()["used"]
    assert owner.post("/api/tts", json={"messageId": "missing"}).status_code == 404
    assert owner.get("/api/usage").json()["used"] == used
    owner.patch("/api/admin/config", json={"config": {"ttsEnabled": False}})
    assert owner.post("/api/tts", json={"messageId": answer["id"]}).status_code == 400
    assert len(calls) == 1


def test_local_worker_is_reused_restarted_after_failure_and_closed(tmp_path):
    worker = tmp_path / "worker.py"
    encoded = base64.b64encode(wav_bytes()).decode()
    worker.write_text(
        "import json,sys\n"
        "for line in sys.stdin:\n"
        " request=json.loads(line)\n"
        " if request['text']=='broken': print('bad-json',flush=True)\n"
        f" else: print(json.dumps({{'audio':{encoded!r}}}),flush=True)\n"
    )

    async def run():
        provider = LocalSpeech(python=sys.executable, worker=worker)
        try:
            assert (await provider.speech(local_config(), "First"))[0] == wav_bytes()
            process = provider.process
            await provider.speech(local_config(), "Second")
            assert provider.process is process
            with pytest.raises(AppError) as error:
                await provider.speech(local_config(), "broken")
            assert error.value.status == 503
            assert process.returncode is not None
            assert provider.process is None
            await provider.speech(local_config(), "Recovered")
            assert provider.process.pid != process.pid
        finally:
            process = provider.process
            await provider.aclose()
            if process:
                assert process.returncode is not None

    asyncio.run(run())


def test_cancelled_local_generation_stops_worker_and_unknown_voice_never_starts_it(tmp_path):
    worker = tmp_path / "worker.py"
    worker.write_text("import time,sys\nfor line in sys.stdin: time.sleep(30)\n")

    async def run():
        provider = LocalSpeech(python=sys.executable, worker=worker)
        with pytest.raises(AppError):
            await provider.speech(AIConfig(ttsVoice="unknown"), "Test")
        assert provider.process is None
        task = asyncio.create_task(provider.speech(local_config(), "Wait"))
        for _ in range(100):
            if provider.process:
                break
            await asyncio.sleep(0.01)
        process = provider.process
        assert process is not None
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        assert provider.process is None
        assert process.returncode is not None

    asyncio.run(run())
