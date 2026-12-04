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


def design(source, prefix, number):
    filename = f"{prefix}-{number}"
    frames = [read_sprite(source / f"{filename}-{view}.png") for view in VIEWS]
    return {
        "id": hashlib.sha256(f"Unleashed/{filename}".encode()).hexdigest()[:16],
        "number": number,
        "frames": [base64.b64encode(frame).decode("ascii") for frame in frames],
        "sha256": hashlib.sha256(b"".join(frames)).hexdigest(),
    }


def write_pack(output, pack):
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(pack, separators=(",", ":")) + "\n")


def build(source, output):
    species = {name: [design(source, prefix, 1)] for name, prefix in APPROVED.items()}
    write_pack(output, {"schema": "okayu-moemon-1", "species": species})


def add_enamorus_c(source, output):
    pack = json.loads(output.read_text())
    if pack.get("schema") != "okayu-moemon-1":
        raise ValueError("Expected the existing Moemon Unleashed pack")
    variants = pack["species"]["enamorus"]
    candidate = design(source, APPROVED["enamorus"], 2)
    existing = next((variant for variant in variants if variant["number"] == 2), None)
    if existing:
        if existing != candidate:
            raise ValueError("The pack already contains a different Enamorus variant 2")
        return
    variants.append(candidate)
    write_pack(output, pack)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--add-enamorus-c", action="store_true", help="Append Enamorus variant 2 to the published pack")
    args = parser.parse_args()
    (add_enamorus_c if args.add_enamorus_c else build)(args.source, args.output)
