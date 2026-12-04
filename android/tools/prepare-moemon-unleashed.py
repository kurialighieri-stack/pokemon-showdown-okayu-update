#!/usr/bin/env python3
"""Package the approved Moemon Unleashed designs from individual PNGs."""
import argparse
import base64
import hashlib
from io import BytesIO
import json
from pathlib import Path

from PIL import Image

APPROVED = {
    "enamorus": "0905",
    "orbeetle": "0826",
    "orbeetlegmax": "0826(GMAX)",
}
VIEWS = ("frente", "frente-shiny", "dorso", "dorso-shiny")


def read_sprite(path):
    with Image.open(path) as source:
        if source.format != "PNG" or source.size != (64, 64):
            raise ValueError(f"Expected a 64×64 PNG in {path.name}")
        sprite = source.convert("RGBA")
    bounds = sprite.getchannel("A").getbbox()
    if not bounds:
        raise ValueError(f"Empty sprite in {path.name}")
    output = BytesIO()
    sprite.crop(bounds).save(output, "PNG")
    return output.getvalue()


def build(source, output):
    species = {}
    for name, prefix in APPROVED.items():
        frames = [read_sprite(source / f"{prefix}-1-{view}.png") for view in VIEWS]
        species[name] = [{
            "id": hashlib.sha256(f"Unleashed/{prefix}-1".encode()).hexdigest()[:16],
            "number": 1,
            "frames": [base64.b64encode(frame).decode("ascii") for frame in frames],
            "sha256": hashlib.sha256(b"".join(frames)).hexdigest(),
        }]
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({"schema": "okayu-moemon-1", "species": species}, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.source, args.output)
