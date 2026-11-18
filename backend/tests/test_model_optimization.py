import asyncio
import json
from types import SimpleNamespace

import pytest
from test_characters import glb

from app.core.config import Settings
from app.database import Database
from app.services import model_optimization as module
from app.services.backups import create_bundle, restore_bundle
from app.services.characters import CharacterService
from app.services.model_optimization import ModelOptimizer, optimization_info


@pytest.fixture
def model_job(tmp_path, monkeypatch):
    db = Database(tmp_path / "app.sqlite3")
    db.initialize()
    optimizer = ModelOptimizer(db)
    optimizer.directory.mkdir()
    identifier = "a1111111-1111-1111-1111-111111111111"
    source = glb(
        {
            "asset": {"version": "2.0"},
            "scenes": [{}],
            "meshes": [{}],
            "extras": {"padding": "x" * 1000},
        }
    )
    (optimizer.directory / (identifier + ".glb")).write_bytes(source)
    db.execute("INSERT INTO characters VALUES(?,?,?,?)", identifier, "Test", len(source), 0)
    optimizer.enqueue(identifier)
    runner = tmp_path / "optimizer" / "optimize.mjs"
    (runner.parent / "node_modules").mkdir(parents=True)
    monkeypatch.setattr(module, "OPTIMIZER", runner)
    monkeypatch.setattr(module.shutil, "which", lambda name: "node")
    return db, optimizer, identifier, source


def report(source, output, *, gpu_after=50):
    stats = {"triangles": 1, "morphTargets": 0, "animations": 0, "gpuBytesEstimate": 100}
    return {
        "originalBytes": len(source),
        "optimizedBytes": len(output),
        "before": stats,
        "after": {**stats, "gpuBytesEstimate": gpu_after},
    }


def fake_encoder(monkeypatch, payload, *, gpu_after=50, failed=False):
    async def start(*args, **kwargs):
        source_path, output_path, report_path = args[-3:]

        async def wait():
            return int(failed)

        if not failed:
            source = module.Path(source_path).read_bytes()
            module.Path(output_path).write_bytes(payload)
            module.Path(report_path).write_text(
                json.dumps(report(source, payload, gpu_after=gpu_after))
            )
        return SimpleNamespace(returncode=int(failed), wait=wait)

    monkeypatch.setattr(module.asyncio, "create_subprocess_exec", start)


def test_beneficial_output_has_separate_cache_url_and_preserves_original_and_backup(
    model_job, monkeypatch, tmp_path
):
    db, optimizer, identifier, source = model_job
    output = glb()
    fake_encoder(monkeypatch, output)
    asyncio.run(optimizer.process(identifier))
    item = CharacterService(db).get(identifier)
    assert item["optimization"]["status"] == "ready"
    assert item["url"].endswith("?optimized=true")
    assert item["bytes"] == len(output)
    assert item["originalBytes"] == len(source)
    assert (optimizer.directory / (identifier + ".glb")).read_bytes() == source
    assert (optimizer.directory / (identifier + ".optimized.glb")).read_bytes() == output
    assert not list(optimizer.directory.glob("*.part*"))
    settings = Settings(db.path, "backup-test-secret-" * 3)
    bundle = create_bundle(settings, tmp_path / "models.backup", b"x" * 32)
    restored = restore_bundle(bundle, tmp_path / "restored", b"x" * 32)
    directory = restored / "backend/data/models"
    assert (directory / (identifier + ".glb")).read_bytes() == source
    assert (directory / (identifier + ".optimized.glb")).read_bytes() == output


@pytest.mark.parametrize("outcome", ["larger", "more-memory", "failed"])
def test_unsafe_or_unhelpful_candidate_keeps_original(model_job, monkeypatch, outcome):
    db, optimizer, identifier, source = model_job
    fake_encoder(
        monkeypatch,
        source if outcome == "larger" else glb(),
        gpu_after=101 if outcome == "more-memory" else 50,
        failed=outcome == "failed",
    )
    asyncio.run(optimizer.process(identifier))
    item = CharacterService(db).get(identifier)
    assert item["optimization"]["status"] == ("failed" if outcome == "failed" else "unchanged")
    assert "?" not in item["url"]
    assert (optimizer.directory / (identifier + ".glb")).read_bytes() == source
    assert not (optimizer.directory / (identifier + ".optimized.glb")).exists()
    assert not list(optimizer.directory.glob("*.part*"))


@pytest.mark.parametrize("cancel", [False, True])
def test_timeout_or_shutdown_kills_encoder_and_keeps_original(model_job, monkeypatch, cancel):
    db, optimizer, identifier, source = model_job
    killed = []

    async def scenario():
        started = asyncio.Event()
        process = SimpleNamespace(returncode=None)

        async def wait():
            started.set()
            if process.returncode is None:
                await asyncio.sleep(30)
            return process.returncode

        def kill():
            killed.append(True)
            process.returncode = -9

        process.wait, process.kill = wait, kill

        async def start(*args, **kwargs):
            return process

        monkeypatch.setattr(module.asyncio, "create_subprocess_exec", start)
        monkeypatch.setattr(module, "TIMEOUT", 30 if cancel else 0.01)
        task = asyncio.create_task(optimizer.process(identifier))
        await started.wait()
        if cancel:
            task.cancel()
            with pytest.raises(asyncio.CancelledError):
                await task
        else:
            await task

    asyncio.run(scenario())
    assert killed == [True]
    assert optimization_info(db, identifier)["status"] == ("queued" if cancel else "failed")
    assert (optimizer.directory / (identifier + ".glb")).read_bytes() == source


def test_model_deleted_during_encoding_is_not_recreated(model_job, monkeypatch):
    db, optimizer, identifier, _ = model_job

    async def start(*args, **kwargs):
        source_path, output_path, report_path = args[-3:]
        db.execute("DELETE FROM characters WHERE id=?", identifier)
        module.Path(output_path).write_bytes(glb())
        module.Path(report_path).write_text(
            json.dumps(report(module.Path(source_path).read_bytes(), glb()))
        )

        async def wait():
            return 0

        return SimpleNamespace(returncode=0, wait=wait)

    monkeypatch.setattr(module.asyncio, "create_subprocess_exec", start)
    asyncio.run(optimizer.process(identifier))
    assert optimization_info(db, identifier) is None
    assert not (optimizer.directory / (identifier + ".optimized.glb")).exists()
    assert not list(optimizer.directory.glob("*.part*"))


def test_optimized_and_original_endpoints_do_not_mix(admin):
    app, client, _ = admin
    library = app.state.services.characters
    library.directory.mkdir(exist_ok=True)
    identifier = "b1111111-1111-1111-1111-111111111111"
    source, output = glb(), glb({"asset": {"version": "2.0"}, "meshes": [{}], "scenes": [{}]})
    app.state.services.db.execute(
        "INSERT INTO characters VALUES(?,?,?,?)", identifier, "Test", len(source), 0
    )
    (library.directory / (identifier + ".glb")).write_bytes(source)
    (library.directory / (identifier + ".optimized.glb")).write_bytes(output)
    app.state.services.db.execute(
        "INSERT INTO model_optimizations VALUES(?,'ready',?,0)",
        identifier,
        json.dumps(report(source, output)),
    )
    status = client.get("/api/admin/characters/" + identifier)
    assert status.status_code == 200
    assert (
        client.post("/api/admin/characters/" + identifier + "/optimize").json()["optimization"][
            "status"
        ]
        == "ready"
    )
    assert client.get(status.json()["url"]).content == output
    assert client.get("/api/characters/" + identifier + "/model").content == source
    assert client.delete("/api/admin/characters/" + identifier).status_code == 200
    assert not list(library.directory.glob(identifier + "*"))


def test_large_source_is_preserved_without_starting_encoder(model_job, monkeypatch):
    db, optimizer, identifier, source = model_job
    monkeypatch.setattr(module, "MAX_SOURCE_BYTES", 10)

    called = []

    async def forbidden(*args, **kwargs):
        called.append(True)
        raise AssertionError("Oversized source must not start encoder")

    monkeypatch.setattr(module.asyncio, "create_subprocess_exec", forbidden)
    asyncio.run(optimizer.process(identifier))
    assert not called
    assert optimization_info(db, identifier)["status"] == "failed"
    assert (optimizer.directory / (identifier + ".glb")).read_bytes() == source


def test_restart_recovers_interrupted_job_once(model_job, monkeypatch):
    db, optimizer, identifier, _ = model_job
    db.execute(
        "UPDATE model_optimizations SET status='processing' WHERE character_id=?", identifier
    )

    async def scenario():
        done = asyncio.Event()
        calls = []

        async def process(key):
            calls.append(key)
            db.execute(
                "UPDATE model_optimizations SET status='unchanged' WHERE character_id=?", key
            )
            done.set()

        monkeypatch.setattr(optimizer, "process", process)
        task = asyncio.create_task(optimizer.run())
        await asyncio.wait_for(done.wait(), 1)
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        assert calls == [identifier]

    asyncio.run(scenario())
