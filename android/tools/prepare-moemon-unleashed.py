#!/usr/bin/env python3
"""Package the approved Moemon Unleashed designs from individual PNGs."""
import argparse
import base64
import hashlib
from io import BytesIO
import json
from pathlib import Path

from PIL import Image

# Each prefix belongs to the exact Showdown form. The counts list only approved
# designs, so a new or unfinished file in the source directory stays out.
APPROVED = {
    "pikachualola": ("0025(ALOLA)", 1),
    "pikachucosplay": ("0025(COSPLAY)", 1),
    "pikachugmax": ("0025(GMAX)", 1),
    "garchompmegaz": ("0445(MZ)", 1),
    "orbeetle": ("0826", 1),
    "orbeetlegmax": ("0826(GMAX)", 1),
    "indeedee": ("0876", 2),
    "indeedeef": ("0876(F)", 2),
    "zaciancrowned": ("0888(CROWNED)", 1),
    "urshifugmax": ("0892(GMAX)", 1),
    "urshifurapidstrikegmax": ("0892(RAPID-STRIKE-GMAX)", 1),
    "zarude": ("0893", 1),
    "zarudedada": ("0893(DADA)", 1),
    "glastrier": ("0896", 2),
    "calyrexice": ("0898(IR)", 2),
    "enamorus": ("0905", 2),
    "enamorustherian": ("0905(THERIAN)", 1),
    "squawkabilly": ("0931", 1),
    "squawkabillyblue": ("0931(BLUE)", 1),
    "squawkabillyyellow": ("0931(YELLOW)", 1),
    "squawkabillywhite": ("0931(WHITE)", 1),
    "bramblin": ("0946", 2),
    "brambleghast": ("0947", 2),
    "wiglett": ("0960", 1),
    "wugtrio": ("0961", 1),
    "tatsugiridroopy": ("0978(DROOPY)", 1),
    "tatsugiristretchy": ("0978(STRETCHY)", 1),
    "tatsugiricurlymega": ("0978(CURLY-MEGA)", 1),
    "tatsugiridroopymega": ("0978(DROOPY-MEGA)", 1),
    "tatsugiristretchymega": ("0978(STRETCHY-MEGA)", 1),
    "gimmighoulroaming": ("0999(ROAMING)", 1),
    "ironleaves": ("1010", 2),
    "ironboulder": ("1022", 2),
    "ironcrown": ("1023", 2),
    "terapagos": ("1024", 2),
    "terapagosterastal": ("1024(TERASTAL)", 2),
    "terapagosstellar": ("1024(STELLAR)", 3),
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
    species = {
        name: [design(source, prefix, number) for number in range(1, count + 1)]
        for name, (prefix, count) in APPROVED.items()
    }
    write_pack(output, {"schema": "okayu-moemon-1", "species": species})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.source, args.output)
