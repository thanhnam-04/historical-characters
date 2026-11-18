"""Exercise isolated web/AI containers through real local HTTPS; no provider key."""

import argparse
import json
import socket
import subprocess
import time
import uuid
from pathlib import Path

import httpx

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--image", default="historical-characters:pilot")
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]


def docker(*command):
    return subprocess.check_output(
        ["docker", *command], text=True, stderr=subprocess.STDOUT
    ).strip()


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


suffix = "hc-smoke-" + uuid.uuid4().hex[:8]
names = []
network = suffix
try:
    docker("network", "create", network)
    ai, proxy, web = suffix + "-ai", suffix + "-proxy", suffix + "-web"
    token = "offline-smoke-token-" * 3
    web_port, tls_port = port(), port()
    docker(
        "run",
        "-d",
        "--name",
        ai,
        "--network",
        network,
        "--read-only",
        "--tmpfs",
        "/tmp",
        "-e",
        "APP_ENV=production",
        "-e",
        "AI_SERVICE_TOKEN=" + token,
        "-e",
        "PYTHONPATH=/app/backend:/smoke",
        "-e",
        "HISTORICAL_SMOKE_ONLY=1",
        "-v",
        str(root / "scripts/smoke_fixture.py") + ":/smoke/smoke_fixture.py:ro",
        args.image,
        "python",
        "-m",
        "uvicorn",
        "smoke_fixture:ai",
        "--factory",
        "--host",
        "0.0.0.0",
        "--port",
        "8768",
        "--no-access-log",
    )
    names.append(ai)
    docker(
        "run",
        "-d",
        "--name",
        proxy,
        "--network",
        network,
        "--tmpfs",
        "/data",
        "--tmpfs",
        "/config",
        "-p",
        f"127.0.0.1:{tls_port}:443",
        "-e",
        "APP_DOMAIN=localhost",
        "-v",
        str(root / "deploy/Caddyfile") + ":/etc/caddy/Caddyfile:ro",
        "caddy:2-alpine",
    )
    names.append(proxy)
    proxy_ip = json.loads(docker("inspect", proxy))[0]["NetworkSettings"]["Networks"][
        network
    ]["IPAddress"]
    docker(
        "run",
        "-d",
        "--name",
        web,
        "--network",
        network,
        "--network-alias",
        "web",
        "--read-only",
        "--tmpfs",
        "/tmp",
        "--tmpfs",
        "/app/backend/data:uid=10001,gid=10001,mode=0700",
        "-p",
        f"127.0.0.1:{web_port}:8767",
        "-e",
        "APP_ENV=production",
        "-e",
        "APP_SECRET=" + "smoke-fake-secret-" * 4,
        "-e",
        "AI_SERVICE_TOKEN=" + token,
        "-e",
        "AI_SERVICE_URL=http://" + ai + ":8768",
        "-e",
        f"PUBLIC_ORIGIN=https://localhost:{tls_port}",
        "-e",
        "REGISTRATION_ENABLED=false",
        "-e",
        "REQUIRE_KNOWLEDGE=true",
        "-e",
        "OPENROUTER_API_KEY=sk-or-offline-fake",
        args.image,
        "python",
        "-m",
        "uvicorn",
        "app.main:create_app",
        "--factory",
        "--host",
        "0.0.0.0",
        "--port",
        "8767",
        "--proxy-headers",
        "--forwarded-allow-ips",
        proxy_ip,
        "--no-access-log",
    )
    names.append(web)
    base = f"http://127.0.0.1:{web_port}"
    for _ in range(100):
        try:
            if httpx.get(base + "/api/ready", timeout=1).status_code == 200:
                break
        except httpx.HTTPError:
            pass
        time.sleep(0.2)
    else:
        raise RuntimeError("Containers did not become ready: " + docker("logs", web))
    password = "Container-smoke-only-123!"
    response = httpx.post(
        base + "/api/auth/setup",
        headers={"Origin": base},
        json={
            "name": "Smoke admin",
            "email": "smoke@example.com",
            "password": password,
        },
    )
    response.raise_for_status()
    public = f"https://localhost:{tls_port}"
    with httpx.Client(base_url=public, verify=False, timeout=10) as client:
        for _ in range(50):
            try:
                if client.get("/api/ready").status_code == 200:
                    break
            except httpx.HTTPError:
                pass
            time.sleep(0.2)
        login = client.post(
            "/api/auth/login",
            headers={"Origin": public},
            json={"email": "smoke@example.com", "password": password},
        )
        assert login.status_code == 200, login.text
        cookie = login.headers["set-cookie"].lower()
        assert "secure" in cookie and "httponly" in cookie and "samesite=lax" in cookie
        assert client.get("/login").status_code == 200
        assert client.get("/api/me").status_code == 200
        assert client.post("/internal/models", json={}).status_code == 404
        assert client.get("/docs").status_code == 404
        assert client.get("/api/ready").headers.get("x-request-id")
        headers = {"Origin": public, "X-CSRF-Token": login.json()["csrf"]}
        document = client.post(
            "/api/admin/documents",
            headers=headers,
            json={
                "title": "Fixture",
                "author": "Offline smoke",
                "url": "https://example.com/offline",
                "topic": "Fixture",
                "content": "Nội dung fixture chỉ dùng cho kiểm thử. " * 8,
                "status": "approved",
            },
        )
        assert document.status_code == 201, document.text
        cid = client.post("/api/conversations", headers=headers, json={}).json()[
            "conversation"
        ]["id"]
        first_delta = completed = None
        started = time.monotonic()
        with client.stream(
            "POST",
            f"/api/conversations/{cid}/messages",
            headers=headers,
            json={"content": "fixture", "requestId": "container-stream-request-0001"},
        ) as stream:
            assert stream.status_code == 200
            assert not stream.headers.get("content-encoding")
            for line in stream.iter_lines():
                if line == "event: delta" and first_delta is None:
                    first_delta = time.monotonic() - started
                if line == "event: done":
                    completed = time.monotonic() - started
        assert first_delta is not None and completed is not None
        assert completed - first_delta > 0.1, (first_delta, completed)
        assert (
            client.post(
                "/api/auth/login", headers={"Origin": public}, content=b"x" * 300000
            ).status_code
            == 413
        )

    assert (
        docker(
            "exec", ai, "python", "-c", "import os;print('APP_SECRET' in os.environ)"
        )
        == "False"
    )
    assert docker("exec", web, "id", "-u") == "10001"
    print(
        json.dumps(
            {
                "https": True,
                "secureCookie": True,
                "webReady": True,
                "aiWithoutAppSecret": True,
                "nonRootWeb": True,
                "internalEndpointsBlocked": True,
                "realProviderCalls": 0,
                "sseIncremental": True,
                "jsonBodyLimit": True,
            }
        )
    )
finally:
    for name in reversed(names):
        subprocess.run(
            ["docker", "rm", "-f", name],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    subprocess.run(
        ["docker", "network", "rm", network],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
