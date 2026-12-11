"""Authenticated encrypted snapshots; restore only into a new directory."""

import base64
import hashlib
import io
import json
import os
import shutil
import sqlite3
import tarfile
import tempfile
from pathlib import Path, PurePosixPath

from cryptography.hazmat.primitives.ciphers.aead import AESGCM


def load_key(path):
    key = base64.b64decode(Path(path).read_text(encoding="utf-8").strip(), validate=True)
    if len(key) != 32:
        raise ValueError("Backup key must contain 32 bytes encoded as base64.")
    return key


def sqlite_snapshot(source, destination):
    with (
        sqlite3.connect(f"file:{Path(source).resolve().as_posix()}?mode=ro", uri=True) as original,
        sqlite3.connect(destination) as backup,
    ):
        original.backup(backup)


def create_bundle(settings, destination, key):
    destination = Path(destination)
    if destination.exists():
        raise ValueError("Choose a new backup destination.")
    with tempfile.TemporaryDirectory() as work:
        root = Path(work)
        data = root / "backend" / "data"
        data.mkdir(parents=True)
        sqlite_snapshot(settings.database_path, data / "app.sqlite3")
        with sqlite3.connect(data / "app.sqlite3") as db:
            models = db.execute("SELECT id FROM characters").fetchall()
        for (model_id,) in models:
            if not model_id or any(character not in "0123456789abcdef-" for character in model_id):
                raise ValueError("Invalid model identifier in snapshot.")
            target = data / "models" / (model_id + ".glb")
            target.parent.mkdir(exist_ok=True)
            shutil.copyfile(settings.database_path.parent / "models" / target.name, target)
            optimized = settings.database_path.parent / "models" / (model_id + ".optimized.glb")
            if optimized.is_file():
                shutil.copyfile(optimized, target.with_name(optimized.name))
        voices = settings.database_path.parent / "voices"
        if voices.exists():
            for file in voices.rglob("*"):
                if file.is_symlink():
                    raise ValueError("Voice storage must not contain symbolic links.")
                if file.is_file():
                    target = data / "voices" / file.relative_to(voices)
                    target.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(file, target)
        # Serialize only the configuration required to recover this application.
        values = {
            "APP_SECRET": settings.app_secret,
            "OPENROUTER_API_KEY": settings.openrouter_api_key,
            "AI_SERVICE_TOKEN": settings.service_token,
            "PUBLIC_ORIGIN": settings.public_origin,
            "DATABASE_PATH": "data/app.sqlite3",
            "AI_SERVICE_URL": settings.ai_service_url,
            "REQUIRE_KNOWLEDGE": str(settings.require_knowledge).lower(),
            "REGISTRATION_ENABLED": str(settings.registration_enabled).lower(),
            "DAILY_AI_LIMIT": str(settings.daily_ai_limit),
            "AI_MAX_CONCURRENT": str(settings.max_concurrent_ai),
            "AI_REQUEST_TIMEOUT": str(settings.request_timeout),
        }
        (root / "backend" / ".env").write_text(
            "\n".join(f"{key}={json.dumps(value)}" for key, value in values.items()) + "\n",
            encoding="utf-8",
        )
        files = {
            file.relative_to(root).as_posix(): hashlib.sha256(file.read_bytes()).hexdigest()
            for file in root.rglob("*")
            if file.is_file()
        }
        (root / "manifest.json").write_text(
            json.dumps({"version": 1, "files": files}), encoding="utf-8"
        )
        buffer = io.BytesIO()
        with tarfile.open(fileobj=buffer, mode="w:gz") as archive:
            for file in root.rglob("*"):
                if file.is_file():
                    archive.add(file, arcname=file.relative_to(root).as_posix(), recursive=False)
        nonce = os.urandom(12)
        ciphertext = b"HCB1" + nonce + AESGCM(key).encrypt(nonce, buffer.getvalue(), b"HCB1")
        destination.parent.mkdir(parents=True, exist_ok=True)
        fd = os.open(destination, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "wb") as output:
            output.write(ciphertext)
    return destination


def restore_bundle(source, destination, key):
    destination = Path(destination).resolve()
    if destination.exists():
        raise ValueError("Restore destination must not exist; live data is never overwritten.")
    raw = Path(source).read_bytes()
    if raw[:4] != b"HCB1":
        raise ValueError("Unsupported backup format.")
    plaintext = AESGCM(key).decrypt(raw[4:16], raw[16:], b"HCB1")
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as temporary:
        root = Path(temporary)
        with tarfile.open(fileobj=io.BytesIO(plaintext), mode="r:gz") as archive:
            seen = set()
            for member in archive:
                path = PurePosixPath(member.name)
                if (
                    not member.isfile()
                    or path.is_absolute()
                    or ".." in path.parts
                    or member.name in seen
                ):
                    raise ValueError("Unsafe backup member.")
                seen.add(member.name)
                target = root.joinpath(*path.parts)
                target.parent.mkdir(parents=True, exist_ok=True)
                with archive.extractfile(member) as incoming, target.open("wb") as output:
                    shutil.copyfileobj(incoming, output)
        manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
        if manifest.get("version") != 1 or set(manifest["files"]) != seen - {"manifest.json"}:
            raise ValueError("Backup manifest mismatch.")
        for name, expected in manifest["files"].items():
            if hashlib.sha256((root / name).read_bytes()).hexdigest() != expected:
                raise ValueError("Backup checksum mismatch.")
        with sqlite3.connect(root / "backend/data/app.sqlite3") as db:
            if db.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
                raise ValueError("Restored database failed integrity_check.")
        os.chmod(root / "backend/.env", 0o600)
        os.chmod(root, 0o700)
        # Rename on the same filesystem, after validation completes.
        root.rename(destination)
    return destination
