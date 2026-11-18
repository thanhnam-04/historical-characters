"""20 concurrent requests over real local HTTP, isolated SQLite and a fake provider."""

import asyncio
import json
import os
import socket
import statistics
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
import httpx

from app.database import Database
from app.repositories.conversations import ConversationRepository
from app.repositories.users import UserRepository


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


async def exercise(base_url, accounts):
    async def send(account):
        started = time.monotonic()
        async with httpx.AsyncClient(
            base_url=base_url,
            cookies={"longvan_session": account["session"]},
            headers={"Origin": base_url, "X-CSRF-Token": account["csrf"]},
            timeout=20,
        ) as client:
            response = await client.post(
                f"/api/conversations/{account['conversation']}/messages",
                json={
                    "content": "Offline concurrency check",
                    "requestId": "load-request-" + account["id"],
                },
            )
            if response.status_code == 200:
                assert (
                    "event: done" in response.text and "event: delta" in response.text
                )
            else:
                assert response.status_code == 429, response.text
        return response.status_code, round((time.monotonic() - started) * 1000, 2)

    return await asyncio.gather(*(send(account) for account in accounts))


def main():
    with tempfile.TemporaryDirectory(prefix="historical-load-") as temporary:
        db = Database(Path(temporary) / "test.sqlite3")
        db.initialize()
        accounts = []
        users = UserRepository(db)
        for index in range(20):
            user = users.create(f"Load {index}", f"load{index}@example.com", "user", 60)
            token, csrf = users.session(user["id"])
            conv = ConversationRepository(db).create(user["id"], "Offline test")
            accounts.append(
                {
                    "id": user["id"],
                    "session": token,
                    "csrf": csrf,
                    "conversation": conv["id"],
                }
            )
        web_port, ai_port = free_port(), free_port()
        while ai_port == web_port:
            ai_port = free_port()
        web_url = f"http://127.0.0.1:{web_port}"
        environment = {
            **os.environ,
            "PYTHONPATH": str(ROOT / "backend") + os.pathsep + str(ROOT / "scripts"),
            "HISTORICAL_SMOKE_ONLY": "1",
            "SMOKE_DATABASE": str(db.path),
            "SMOKE_AI_URL": f"http://127.0.0.1:{ai_port}",
        }
        processes = []
        with (Path(temporary) / "services.log").open("w+") as log:
            try:
                for service, port in [("ai", ai_port), ("web", web_port)]:
                    processes.append(
                        subprocess.Popen(
                            [
                                sys.executable,
                                "-m",
                                "uvicorn",
                                f"smoke_fixture:{service}",
                                "--factory",
                                "--host",
                                "127.0.0.1",
                                "--port",
                                str(port),
                                "--no-access-log",
                            ],
                            env=environment,
                            stdout=log,
                            stderr=log,
                        )
                    )
                for _ in range(100):
                    if any(process.poll() is not None for process in processes):
                        log.seek(0)
                        raise RuntimeError(log.read())
                    try:
                        if (
                            httpx.get(web_url + "/api/ready", timeout=1).status_code
                            == 200
                        ):
                            break
                    except httpx.HTTPError:
                        pass
                    time.sleep(0.1)
                else:
                    raise RuntimeError("Smoke services did not become ready")
                result = asyncio.run(exercise(web_url, accounts))
                success = sum(status == 200 for status, _ in result)
                rejected = sum(status == 429 for status, _ in result)
                assert success > 0 and success + rejected == 20
                assert (
                    db.one("SELECT COUNT(*) n FROM usage WHERE status='pending'")["n"]
                    == 0
                )
                assert (
                    db.one("SELECT COUNT(*) n FROM usage WHERE status='success'")["n"]
                    == success
                )
                assert (
                    db.one(
                        "SELECT SUM(count) n FROM limits WHERE key LIKE 'daily:%' AND key NOT LIKE 'daily:system:%'"
                    )["n"]
                    == success
                )
                latencies = sorted(duration for _, duration in result)
                report = {
                    "provider": "offline fixture; not a provider capacity benchmark",
                    "requests": 20,
                    "completed": success,
                    "busy429": rejected,
                    "serverErrors": 0,
                    "p50Ms": round(statistics.median(latencies), 2),
                    "p95Ms": latencies[18],
                    "pendingJobs": 0,
                }
                output = ROOT / ".runtime" / "load-smoke.json"
                output.parent.mkdir(exist_ok=True)
                output.write_text(json.dumps(report, indent=2) + "\n")
                print(json.dumps(report))
            finally:
                for process in processes:
                    process.terminate()
                for process in processes:
                    try:
                        process.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        process.kill()
                        process.wait()


if __name__ == "__main__":
    main()
