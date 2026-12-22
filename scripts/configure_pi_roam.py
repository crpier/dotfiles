#!/usr/bin/env python3
"""Render the dotfiles Pi Roam profile without copying any Pi state."""

import argparse
import json
from pathlib import Path

PLUGINS = Path(__file__).resolve().parents[1] / "pi-roam-plugins"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dir", type=Path, help="Pi Roam --dir directory")
    parser.add_argument("--apply", action="store_true", help="create pi.json; default is preview")
    args = parser.parse_args()
    if args.apply and args.dir is None:
        parser.error("--apply requires an explicit --dir")

    profile = json.loads((PLUGINS / "profile.json").read_text())
    sources = []
    for name in profile["folders"]:
        folder = PLUGINS / name
        if not (folder / "plugin.json").is_file():
            parser.error(f"missing plugin manifest: {folder}")
        sources.append(f"dir:{folder}")
    config = json.dumps({"plugins": {"sources": sources, "off": profile["off"]}}, indent=2) + "\n"

    if not args.apply:
        print(config, end="")
        return

    directory = args.dir.expanduser().absolute()
    if directory.is_symlink():
        parser.error(f"refusing a symlinked Pi directory: {directory}")
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    target = directory / "pi.json"
    if target.is_file() and not target.is_symlink() and target.read_text() == config:
        print(f"Already configured: {target}")
        return
    try:
        with target.open("x", encoding="utf-8") as file:
            file.write(config)
    except FileExistsError:
        parser.error(f"refusing to overwrite {target}; review and merge the preview manually")
    print(f"Created {target}")


if __name__ == "__main__":
    main()
