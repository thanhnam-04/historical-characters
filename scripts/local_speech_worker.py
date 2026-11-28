"""JSON-lines TTS worker; model dependencies live outside the web environment."""

import base64
import contextlib
import io
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / ".runtime"
REFERENCE = ROOT / "backend/data/voices/grand-epic/reference.wav"
if not REFERENCE.exists():
    REFERENCE = RUNTIME / "epic-voice/reference.wav"


def environment(*, offline=True):
    cache = RUNTIME / "epic-voice-cache"
    os.environ.update(
        HF_HOME=str(cache),
        XDG_CACHE_HOME=str(cache),
        NUMBA_CACHE_DIR=str(cache / "numba"),
        HF_HUB_DISABLE_IMPLICIT_TOKEN="1",
        HF_HUB_DISABLE_TELEMETRY="1",
        HF_HUB_DISABLE_XET="1",
        HF_HUB_OFFLINE="1" if offline else "0",
        GRADIO_ANALYTICS_ENABLED="False",
        OMP_NUM_THREADS="4",
    )


def load_voice():
    from vieneu import Vieneu

    tts = Vieneu(device="cpu", backend="onnx", threads=4)
    # The reference is already mono, trimmed to 7.7s and clean. This avoids the
    # SDK's preprocessing temporary directory in the user's home folder.
    speaker, codes = tts.engine.prepare_reference(str(REFERENCE), denoise=False)
    return tts, {"speaker_emb": speaker, "codes": codes}


def main():
    prepare = "--prepare" in sys.argv
    environment(offline=not prepare)
    if "--ipv4" in sys.argv:
        import socket

        original = socket.getaddrinfo
        socket.getaddrinfo = lambda host, port, family=0, type=0, proto=0, flags=0: (
            original(host, port, socket.AF_INET, type, proto, flags)
        )
    # Only protocol messages may reach stdout; SDK diagnostics stay on stderr.
    with contextlib.redirect_stdout(sys.stderr):
        tts, voice = load_voice()
    if prepare:
        print("Local epic voice ready.")
        return
    for line in sys.stdin:
        try:
            payload = json.loads(line)
            text = payload.get("text")
            if not isinstance(text, str) or not text.strip() or len(text) > 5000:
                raise ValueError("Invalid text")
            with contextlib.redirect_stdout(sys.stderr):
                audio = tts.infer(text, voice=voice, temperature=0.8)
                import soundfile as sf

                buffer = io.BytesIO()
                sf.write(buffer, audio, tts.sample_rate, format="WAV", subtype="PCM_16")
            result = {"audio": base64.b64encode(buffer.getvalue()).decode("ascii")}
        except (OSError, ValueError, RuntimeError, KeyError, TypeError):
            result = {"error": "local_speech_failed"}
        print(json.dumps(result), flush=True)


if __name__ == "__main__":
    main()
