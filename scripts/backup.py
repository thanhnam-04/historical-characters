"""Create a consistent SQLite snapshot. Run with the backend Python environment."""

import argparse
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from app.core.config import Settings
from app.services.backups import create_bundle, load_key


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--bundle",
        action="store_true",
        help="Include models and recovery settings in an encrypted bundle",
    )
    parser.add_argument(
        "--key-file",
        type=Path,
        help="Base64 AES-256 key, stored separately from backups",
    )
    parser.add_argument(
        "destination",
        nargs="?",
        type=Path,
        default=ROOT
        / "backups"
        / (datetime.now().strftime("%Y%m%d-%H%M%S") + ".sqlite3"),
    )
    arguments = parser.parse_args()
    destination = arguments.destination.resolve()
    settings = Settings.load()
    source = settings.database_path
    if arguments.bundle:
        if not arguments.key_file:
            parser.error("--bundle requires --key-file")
        if destination.suffix == ".sqlite3":
            destination = destination.with_suffix(".hcbackup")
        create_bundle(settings, destination, load_key(arguments.key_file))
        print(f"Saved encrypted bundle: {destination}")
        return
    if destination.exists() or destination == source.resolve():
        parser.error("Choose a new destination file.")
    destination.parent.mkdir(parents=True, exist_ok=True)
    with (
        sqlite3.connect(f"file:{source.as_posix()}?mode=ro", uri=True) as original,
        sqlite3.connect(destination) as backup,
    ):
        original.backup(backup)
    print(f"Saved database snapshot: {destination}")
    print(
        "Keep backend/.env with your backup; it is needed to restore passwords and keys."
    )


if __name__ == "__main__":
    main()
