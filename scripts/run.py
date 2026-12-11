"""Start the complete app; install dependencies on first use only."""

import argparse
import os
import shutil
import signal
import subprocess
import sys
import time
import venv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
FRONTEND = ROOT / "frontend"
VENV = BACKEND / ".venv"
PYTHON = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def runtime_environment():
    environment = os.environ.copy()
    temporary = ROOT / ".runtime" / "tmp"
    temporary.mkdir(parents=True, exist_ok=True)
    environment.setdefault("TMPDIR", str(temporary))
    environment.setdefault("npm_config_cache", str(ROOT / ".runtime" / "npm-cache"))
    # Windows defaults to a legacy code page; project files and logs are Vietnamese UTF-8.
    environment.setdefault("PYTHONUTF8", "1")
    return environment


def run(command, directory):
    subprocess.run(
        [str(part) for part in command],
        cwd=directory,
        check=True,
        env=runtime_environment(),
    )


def frontend_needs_build():
    index = FRONTEND / "dist" / "index.html"
    if not index.is_file():
        return True
    built_at = index.stat().st_mtime_ns
    inputs = [
        FRONTEND / name
        for name in (
            "index.html",
            "package.json",
            "package-lock.json",
            "vite.config.js",
        )
    ]
    for directory in ("src", "public"):
        source = FRONTEND / directory
        if not source.is_dir():
            return True
        inputs.append(source)
        inputs.extend(source.rglob("*"))
    return any(path.exists() and path.stat().st_mtime_ns > built_at for path in inputs)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8767)
    parser.add_argument(
        "--host", default="127.0.0.1", help="Web bind address; AI stays on loopback."
    )
    parser.add_argument("--ai-port", type=int, default=8768)
    parser.add_argument("--service", choices=("all", "web", "ai"), default="all")
    arguments = parser.parse_args()
    if arguments.service == "all" and arguments.port == arguments.ai_port:
        parser.error("Web and AI service must use different ports.")
    if not PYTHON.exists():
        print("Creating the Python environment...", flush=True)
        venv.EnvBuilder(with_pip=True).create(VENV)
        run([PYTHON, "-m", "pip", "install", "-r", "requirements.lock.txt"], BACKEND)
    if arguments.service != "ai":
        optimizer = BACKEND / "model_optimizer"
        installed = optimizer / "node_modules" / ".package-lock.json"
        if (
            not installed.is_file()
            or (optimizer / "package-lock.json").stat().st_mtime_ns
            > installed.stat().st_mtime_ns
        ):
            npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
            if not npm:
                raise RuntimeError("Install Node.js 22.13+ for local 3D optimization.")
            run([npm, "ci", "--omit=dev"], optimizer)
    if arguments.service != "ai" and frontend_needs_build():
        npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
        if not npm:
            raise RuntimeError("Install Node.js 22.13+ to build the React frontend.")
        installed_lock = FRONTEND / "node_modules" / ".package-lock.json"
        if (
            not installed_lock.is_file()
            or (FRONTEND / "package-lock.json").stat().st_mtime_ns
            > installed_lock.stat().st_mtime_ns
        ):
            run([npm, "ci"], FRONTEND)
        print("Building the updated web interface...", flush=True)
        run([npm, "run", "build"], FRONTEND)
    processes = []
    # Initialize the shared local secret before starting two processes concurrently.
    run(
        [PYTHON, "-c", "from app.core.config import Settings; Settings.load()"], BACKEND
    )
    environment = runtime_environment()
    if arguments.service == "all":
        environment["AI_SERVICE_URL"] = f"http://127.0.0.1:{arguments.ai_port}"
    targets = []
    if arguments.service in ("all", "ai"):
        targets.append(("ai_service.main:create_app", arguments.ai_port, "127.0.0.1"))
        print(f"AI service: http://127.0.0.1:{arguments.ai_port}/health", flush=True)
    if arguments.service in ("all", "web"):
        targets.append(("app.main:create_app", arguments.port, arguments.host))
        print(f"Web: http://{arguments.host}:{arguments.port}/", flush=True)

    def stop(signum, frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, stop)
    try:
        for target, port, host in targets:
            processes.append(
                subprocess.Popen(
                    [
                        str(PYTHON),
                        "-m",
                        "uvicorn",
                        target,
                        "--factory",
                        "--host",
                        host,
                        "--port",
                        str(port),
                        "--no-access-log",
                    ],
                    cwd=BACKEND,
                    env=environment,
                )
            )
        while all(process.poll() is None for process in processes):
            time.sleep(0.25)
        raise RuntimeError("A service stopped. Check the logs above.")
    except KeyboardInterrupt:
        pass
    finally:
        for process in processes:
            if process.poll() is None:
                process.terminate()
        for process in processes:
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()


if __name__ == "__main__":
    try:
        main()
    except (subprocess.CalledProcessError, RuntimeError) as error:
        print(f"Cannot start Historical Characters: {error}", file=sys.stderr)
        sys.exit(1)
