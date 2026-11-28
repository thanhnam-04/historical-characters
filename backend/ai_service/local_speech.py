"""Keep the optional local TTS model in an isolated, persistent worker."""

import asyncio
import base64
import contextlib
import json
import os
from pathlib import Path

from app.core.errors import AppError
from app.core.speech import LOCAL_EPIC_VOICE

ROOT = Path(__file__).resolve().parents[2]


class LocalSpeech:
    def __init__(self, python=None, worker=None):
        binary = "Scripts/python.exe" if os.name == "nt" else "bin/python"
        self.python = Path(python or ROOT / ".runtime/epic-voice-venv" / binary)
        self.worker = Path(worker or ROOT / "scripts/local_speech_worker.py")
        self.process = None
        self.lock = asyncio.Lock()

    async def _start(self):
        if self.process and self.process.returncode is None:
            return self.process
        if not self.python.is_file() or not self.worker.is_file():
            raise AppError(503, "Chưa cài giọng sử thi cục bộ. Chạy scripts/setup_epic_voice.py.")
        environment = {
            key: value
            for key, value in os.environ.items()
            if not any(part in key.upper() for part in ("TOKEN", "SECRET", "API_KEY"))
        }
        self.process = await asyncio.create_subprocess_exec(
            str(self.python),
            str(self.worker),
            cwd=ROOT,
            env=environment,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
            limit=22 * 1024 * 1024,
        )
        return self.process

    async def _stop(self):
        process, self.process = self.process, None
        if process and process.returncode is None:
            with contextlib.suppress(ProcessLookupError):
                process.terminate()
            try:
                await asyncio.wait_for(process.wait(), 3)
            except TimeoutError:
                with contextlib.suppress(ProcessLookupError):
                    process.kill()
                await process.wait()

    async def aclose(self):
        async with self.lock:
            await self._stop()

    async def speech(self, config, text):
        if config.ttsVoice != LOCAL_EPIC_VOICE:
            raise AppError(400, "Chọn mã giọng grand-epic-recreated cho model sử thi cục bộ.")
        async with self.lock:
            try:
                process = await self._start()
                process.stdin.write(
                    (json.dumps({"text": text}, ensure_ascii=False) + "\n").encode()
                )
                await process.stdin.drain()
                result = await asyncio.wait_for(process.stdout.readline(), 85)
                payload = json.loads(result)
                audio = base64.b64decode(payload["audio"], validate=True)
                if not (44 < len(audio) <= 15 * 1024 * 1024):
                    raise ValueError("Invalid audio size")
                if audio[:4] != b"RIFF" or audio[8:12] != b"WAVE":
                    raise ValueError("Invalid WAV header")
                return audio, "audio/wav"
            except AppError:
                raise
            except asyncio.CancelledError:
                await self._stop()
                raise
            except (OSError, ValueError, KeyError, TimeoutError) as error:
                await self._stop()
                raise AppError(
                    503, "Chưa tạo được giọng sử thi cục bộ. Vui lòng thử lại."
                ) from error
