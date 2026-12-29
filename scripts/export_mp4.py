#!/usr/bin/env python3
"""Copy finished `final.mp4` renders into the local Google Drive output folder.

Reads `VISUALIZE_OUT_DIR` from the environment or a gitignored `.env.local` file
at the repo root. Output layout mirrors `<category>/<topic>.mp4` so multiple
engines rendering the same topic never collide.
"""

from __future__ import annotations

import argparse
import os
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", "node_modules", "media", "out", "dist", "target", "frames", "__pycache__"}


def load_out_dir() -> Path:
    raw = os.environ.get("VISUALIZE_OUT_DIR", "").strip()
    if not raw:
        env_file = ROOT / ".env.local"
        if env_file.is_file():
            for line in env_file.read_text(encoding="utf-8").splitlines():
                stripped = line.strip()
                if not stripped or stripped.startswith("#"):
                    continue
                if stripped.startswith("VISUALIZE_OUT_DIR="):
                    raw = stripped.split("=", 1)[1].strip().strip('"').strip("'")
                    break
    if not raw:
        raise SystemExit(
            "VISUALIZE_OUT_DIR is not set. Copy .env.example to .env.local "
            "and set your local Google Drive Visualize-outputs path."
        )
    return Path(raw).expanduser()


def find_final_mp4s() -> list[tuple[Path, Path]]:
    found: list[tuple[Path, Path]] = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        if "final.mp4" not in filenames:
            continue
        src = Path(dirpath) / "final.mp4"
        rel = src.relative_to(ROOT)
        if len(rel.parts) < 3:
            continue
        # <category>/<topic>/final.mp4 -> <category>/<topic>.mp4
        category = rel.parts[0]
        topic = "-".join(rel.parts[1:-1])
        dst_rel = Path(category) / f"{topic}.mp4"
        found.append((src, dst_rel))
    return sorted(found, key=lambda pair: str(pair[1]))


def main() -> int:
    parser = argparse.ArgumentParser(description="Export final.mp4 renders to Google Drive.")
    parser.add_argument("--dry-run", action="store_true", help="Print actions without copying.")
    args = parser.parse_args()

    out_dir = load_out_dir()
    items = find_final_mp4s()
    if not items:
        print("No final.mp4 files found.")
        return 0

    for src, dst_rel in items:
        dst = out_dir / dst_rel
        src_stat = src.stat()
        same = dst.is_file() and dst.stat().st_size == src_stat.st_size
        action = "SKIP (same size)" if same else ("WOULD COPY" if args.dry_run else "COPY")
        print(f"{action}: {src.relative_to(ROOT)} -> {dst} ({src_stat.st_size:,} bytes)")
        if not same and not args.dry_run:
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            if dst.stat().st_size != src_stat.st_size:
                print(f"ERROR: size mismatch for {dst}", file=sys.stderr)
                return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
