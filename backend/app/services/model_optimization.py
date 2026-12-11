"""One bounded local encoder process; originals remain usable on any failure."""

import asyncio
import json
import shutil
from pathlib import Path

from app.database import now

OPTIMIZER = Path(__file__).resolve().parents[2] / "model_optimizer" / "optimize.mjs"
TIMEOUT = 300
MAX_SOURCE_BYTES = 128 * 1024 * 1024


class ModelOptimizer:
    def __init__(self, db):
        self.db = db
        self.directory = db.path.parent / "models"
        self.wake = asyncio.Event()

    def enqueue(self, character_id):
        self.db.execute(
            "INSERT INTO model_optimizations VALUES(?,'queued',NULL,?) "
            "ON CONFLICT(character_id) DO UPDATE SET status='queued',report=NULL,updated_at=excluded.updated_at",
            character_id,
            now(),
        )
        self.wake.set()

    async def run(self):
        self.db.execute("UPDATE model_optimizations SET status='queued' WHERE status='processing'")
        for item in self.db.all(
            "SELECT character_id FROM model_optimizations WHERE status='ready'"
        ):
            if not (self.directory / (item["character_id"] + ".optimized.glb")).is_file():
                self.enqueue(item["character_id"])
        while True:
            self.wake.clear()
            item = self.db.one(
                "SELECT character_id FROM model_optimizations WHERE status='queued' ORDER BY updated_at LIMIT 1"
            )
            if not item:
                await self.wake.wait()
                continue
            await self.process(item["character_id"])

    async def process(self, identifier):
        from app.services.characters import MAX_BYTES, validate_glb

        source = self.directory / (identifier + ".glb")
        output = self.directory / (identifier + ".optimized.part.glb")
        report_path = self.directory / (identifier + ".report.part.json")
        destination = self.directory / (identifier + ".optimized.glb")
        process = None
        self.db.execute(
            "UPDATE model_optimizations SET status='processing',updated_at=? WHERE character_id=?",
            now(),
            identifier,
        )
        try:
            if source.stat().st_size > MAX_SOURCE_BYTES:
                raise RuntimeError("Source exceeds processing budget")
            node = shutil.which("node")
            if not node or not (OPTIMIZER.parent / "node_modules").is_dir():
                raise RuntimeError("Optimizer not installed")
            process = await asyncio.create_subprocess_exec(
                node,
                "--max-old-space-size=256",
                "--wasm-max-mem-pages=4096",
                str(OPTIMIZER),
                str(source),
                str(output),
                str(report_path),
                stdout=asyncio.subprocess.DEVNULL,
                stderr=asyncio.subprocess.DEVNULL,
            )
            await asyncio.wait_for(process.wait(), TIMEOUT)
            if process.returncode or not output.is_file() or output.stat().st_size > MAX_BYTES:
                raise RuntimeError("Encoder failed")
            if not report_path.is_file() or report_path.stat().st_size > 128 * 1024:
                raise RuntimeError("Invalid report")
            report = json.loads(report_path.read_text(encoding="utf-8"))
            original_bytes, optimized_bytes = source.stat().st_size, output.stat().st_size
            if (
                report["originalBytes"] != original_bytes
                or report["optimizedBytes"] != optimized_bytes
            ):
                raise RuntimeError("Size mismatch")
            for key in ("triangles", "morphTargets", "animations"):
                if report["before"][key] != report["after"][key]:
                    raise RuntimeError("Model structure changed")
            validate_glb(output)
            # Never automatically publish a bigger download or a larger GPU estimate.
            beneficial = (
                optimized_bytes < original_bytes
                and report["after"]["gpuBytesEstimate"] <= report["before"]["gpuBytesEstimate"]
            )
            with self.db.transaction() as connection:
                exists = connection.execute(
                    "SELECT 1 FROM characters WHERE id=?", (identifier,)
                ).fetchone()
                if not exists:
                    return
                if beneficial:
                    output.replace(destination)
                connection.execute(
                    "UPDATE model_optimizations SET status=?,report=?,updated_at=? WHERE character_id=?",
                    ("ready" if beneficial else "unchanged", json.dumps(report), now(), identifier),
                )
        except asyncio.CancelledError:
            self.db.execute(
                "UPDATE model_optimizations SET status='queued' WHERE character_id=?", identifier
            )
            raise
        except Exception:
            self.db.execute(
                "UPDATE model_optimizations SET status='failed',updated_at=? WHERE character_id=?",
                now(),
                identifier,
            )
        finally:
            if process and process.returncode is None:
                process.kill()
                await process.wait()
            output.unlink(missing_ok=True)
            report_path.unlink(missing_ok=True)


def optimization_info(db, identifier):
    row = db.one("SELECT * FROM model_optimizations WHERE character_id=?", identifier)
    if not row:
        return None
    return {"status": row["status"], "report": json.loads(row["report"]) if row["report"] else None}
