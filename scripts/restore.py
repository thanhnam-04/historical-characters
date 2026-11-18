"""Restore an encrypted bundle into a NEW directory without overwriting live data."""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from app.services.backups import load_key, restore_bundle

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("backup", type=Path)
parser.add_argument("destination", type=Path)
parser.add_argument("--key-file", required=True, type=Path)
arguments = parser.parse_args()
result = restore_bundle(
    arguments.backup, arguments.destination, load_key(arguments.key_file)
)
print(f"Validated and restored to: {result}")
