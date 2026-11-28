"""Install the optional local recreation of the selected Grand Epic voice."""

import argparse
import hashlib
import shutil
import socket
import subprocess
import sys
import urllib.request
import venv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / ".runtime"
SOURCE = (
    "https://d3c9evvqzpb6mt.cloudfront.net/voices/v2/vi_VN/preview/"
    "vd_vi_vn_fiction_epic_fantasy_a_m_old.mp3"
)
SHA256 = "b27ec318e142b2f4de6f64708aef674d2db464de943e516fc55375aa24f10643"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skip-install", action="store_true")
    parser.add_argument(
        "--ipv4", action="store_true", help="Use IPv4 if IPv6 is unavailable."
    )
    args = parser.parse_args()
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        parser.error("Install ffmpeg before preparing the local voice.")
    environment = RUNTIME / "epic-voice-venv"
    python = environment / (
        "Scripts/python.exe" if sys.platform == "win32" else "bin/python"
    )
    if not python.exists():
        venv.EnvBuilder(with_pip=True).create(environment)
    if not args.skip_install:
        pip_args = ["install", "-r", str(ROOT / "backend/requirements-voice.lock.txt")]
        if args.ipv4:
            code = (
                "import socket,runpy,sys;original=socket.getaddrinfo;"
                "socket.getaddrinfo=lambda host,port,family=0,type=0,proto=0,flags=0:"
                "original(host,port,socket.AF_INET,type,proto,flags);"
                "sys.argv=['pip',*sys.argv[1:]];runpy.run_module('pip',run_name='__main__')"
            )
            command = [str(python), "-c", code, *pip_args]
        else:
            command = [str(python), "-m", "pip", *pip_args]
        subprocess.run(command, check=True)
    if args.ipv4:
        original = socket.getaddrinfo
        socket.getaddrinfo = lambda host, port, family=0, type=0, proto=0, flags=0: (
            original(host, port, socket.AF_INET, type, proto, flags)
        )
    directory = ROOT / "backend/data/voices/grand-epic"
    directory.mkdir(parents=True, exist_ok=True)
    sample = directory / "original-sample.mp3"
    if not sample.exists() or hashlib.sha256(sample.read_bytes()).hexdigest() != SHA256:
        with urllib.request.urlopen(SOURCE, timeout=30) as response:
            audio = response.read(2 * 1024 * 1024)
        if hashlib.sha256(audio).hexdigest() != SHA256:
            raise RuntimeError(
                "The public voice sample changed; review it before using it."
            )
        sample.write_bytes(audio)
    subprocess.run(
        [
            ffmpeg,
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(sample),
            "-ss",
            "0.3",
            "-t",
            "7.7",
            "-ar",
            "48000",
            "-ac",
            "1",
            "-y",
            str(directory / "reference.wav"),
        ],
        check=True,
    )
    subprocess.run(
        [str(python), str(ROOT / "scripts/local_speech_worker.py"), "--prepare"]
        + (["--ipv4"] if args.ipv4 else []),
        check=True,
        cwd=ROOT,
    )
    print(
        "Ready. Figure model: local/vieneu-v3-turbo:free; voice: grand-epic-recreated"
    )


if __name__ == "__main__":
    main()
