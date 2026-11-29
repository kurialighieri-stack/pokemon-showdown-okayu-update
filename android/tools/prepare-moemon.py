#!/usr/bin/env python3
"""Build the optional Moemon pack from the user's PNG sheets, using Pillow."""

import argparse
import base64
from collections import Counter, defaultdict
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[2]
DEX = ROOT / "android/app/src/main/assets/client/data/pokedex.js"
CELL = 64
PREFIX = re.compile(r"^(\d+)((?:\([^)]*\))*)(?:-(\d+))?")
FORMS = {
    "m": "mega", "mx": "megax", "my": "megay", "mz": "megaz", "ra": "alola",
    "rg": "galar", "rh": "hisui", "rp": "paldea", "gmax": "gmax",
    "r": "primal", "fem": "f", "day": "midday", "night": "midnight",
    "pom": "pompom", "fly": "flying", "fight": "fighting", "amp": "amped",
    "low": "lowkey", "rapid": "rapidstrike", "sr": "singlestrike", "rap": "rapidstrike",
    "ma": "familyofthree", "3seg": "threesegment", "art": "artisan",
    "chest": "chest", "skelly": "skeleton", "unknown": "question",
}
VIVILLON = {
    "arc": "archipelago", "con": "continental", "ele": "elegant", "gar": "garden",
    "hig": "highplains", "icy": "icysnow", "jun": "jungle", "mar": "marine",
    "mea": "meadow", "mod": "modern", "mon": "monsoon", "oce": "ocean",
    "pok": "pokeball", "pol": "polar", "riv": "river", "san": "sandstorm",
    "sav": "savanna", "tun": "tundra",
}
FORM_OVERRIDES = {
    (25, "cosb"): "belle", (25, "cosl"): "libre", (25, "cosphd"): "phd", (25, "cosr"): "rockstar",
    (79, "r"): "galar", (83, "r"): "galar", (172, "spiky"): "spikyeared",
    (351, "rain"): "rainy", (351, "snow"): "snowy", (351, "sun"): "sunny",
    (382, "p"): "primal", (383, "p"): "primal", (386, "a"): "attack", (386, "d"): "defense", (386, "s"): "speed",
    (412, "plant"): "", (413, "plant"): "", (421, "over"): "", (421, "sun"): "sunshine",
    (422, "west"): "", (423, "west"): "", (487, "alt"): "", (492, "land"): "", (493, "normal"): "",
    (550, "red"): "", (550, "blue"): "bluestriped", (550, "white"): "whitestriped",
    (585, "fall"): "autumn", (586, "fall"): "autumn", (585, "spring"): "", (586, "spring"): "",
    (648, "a"): "", (648, "aria"): "", (648, "piro"): "pirouette", (666, "mea"): "", (666, "fan"): "fancy",
    (676, "pharoah"): "pharaoh", (678, "m"): "fmega", (681, "shield"): "",
    (710, "s"): "small", (710, "med"): "", (710, "l"): "large", (710, "xl"): "super",
    (711, "s"): "small", (711, "med"): "", (711, "l"): "large", (711, "xl"): "super",
    (716, "active"): "", (718, "100"): "complete", (718, "50"): "",
    (741, "piro"): "", (745, "day"): "",
    (774, "r"): "", (774, "o"): "orange", (774, "y"): "yellow", (774, "g"): "green",
    (774, "b"): "blue", (774, "i"): "indigo", (774, "v"): "violet",
    (801, "o"): "original", (845, "gorge"): "gorging", (845, "gulp"): "gulping",
    (849, "amp"): "", (854, "phony"): "", (855, "phony"): "",
    (888, "hero"): "", (889, "hero"): "", (889, "shield"): "crowned",
    (892, "sin"): "", (898, "sr"): "shadow", (925, "3"): "", (925, "4"): "four",
    (978, "curly"): "", (999, "chest"): "", (1012, "c"): "", (1013, "c"): "", (1013, "ma"): "masterpiece",
}
ALCREMIE = {
    "va": "", "ruc": "rubycream", "ma": "matchacream", "mi": "mintcream",
    "le": "lemoncream", "sa": "saltedcream", "rus": "rubyswirl", "ca": "caramelswirl", "ra": "rainbowswirl",
}


def ident(value):
    return re.sub(r"[^a-z0-9]", "", value.lower())


def species_index(dex):
    command = "const d=require(process.argv[1]).BattlePokedex; process.stdout.write(JSON.stringify(d))"
    data = json.loads(subprocess.check_output(["node", "-e", command, str(dex.resolve())]))
    index = defaultdict(dict)
    for key, entry in data.items():
        number = entry.get("num", 0)
        if number <= 0:
            continue
        index[number][ident(entry.get("forme", ""))] = key
        for name in entry.get("cosmeticFormes", []):
            index[number][ident(name[len(entry["name"]):])] = ident(name)
    return index


def species_for(number, tags, index):
    forms = index.get(number, {})
    if not tags:
        return forms.get("")
    tag = tags[0]
    if tag == "fem" and "f" not in forms:
        return forms.get("")
    if number == 869 and tag[:-3] in ALCREMIE:
        return forms.get(ALCREMIE[tag[:-3]])
    if number in (669, 670, 671):
        form = {"b":"blue","o":"orange","r":"","w":"white","y":"yellow","e":"eternal"}.get(tag)
        return forms.get(form)
    if number == 666:
        form = VIVILLON.get(tag, tag)
    else:
        form = tag if tag in forms else FORMS.get(tag, tag)
    form = FORM_OVERRIDES.get((number, tag), form)
    if len(tags) > 1 and not (number == 678 and tag == "m"):
        form += "".join(FORMS.get(extra, extra) for extra in tags[1:] if extra not in ("fem", "swirl"))
    return forms.get(form)


def clear_background(frame):
    """Apply crear_versiones_a's perimeter rule independently to each view."""
    right, bottom = frame.width - 1, frame.height - 1
    border = ([(x, 0) for x in range(right + 1)] +
              [(right, y) for y in range(1, bottom + 1)] +
              [(x, bottom) for x in range(right - 1, -1, -1)] +
              [(0, y) for y in range(bottom - 1, 0, -1)])
    pixels = frame.load()
    colors = Counter(pixel[:3] if pixel[3] else None for pixel in (pixels[xy] for xy in border))
    background = colors.most_common(1)[0][0]
    if background is not None:
        # A chroma-key mask removes the same color without a Python loop over the pixels.
        channels = frame.split()
        mask = channels[0].point(lambda v: 255 if v == background[0] else 0)
        for channel, color in zip(channels[1:3], background[1:]):
            mask = ImageChops.multiply(mask, channel.point(lambda v: 255 if v == color else 0))
        frame.paste((0, 0, 0, 0), (0, 0, frame.width, frame.height), mask)
    return frame


def png(frame):
    output = BytesIO()
    frame.save(output, "PNG")
    return output.getvalue()


def views(sheet, x=0, y=0):
    return [clear_background(sheet.crop((x + i * CELL, y, x + (i + 1) * CELL, y + CELL)))
            for i in range(4)]


def save_cleaned_sheet(sheet, destination):
    cleaned = Image.new("RGBA", sheet.size)
    # The two atlases duplicate individually named strips. Preserve their original grid.
    step = 65 if sheet.size == (513, 649) else CELL
    for y in range(0, sheet.height - CELL + 1, step):
        for x in range(0, sheet.width - 4 * CELL + 1, step + 3 * CELL):
            for i, frame in enumerate(views(sheet, x, y)):
                cleaned.paste(frame, (x + i * CELL, y))
    destination.parent.mkdir(parents=True, exist_ok=True)
    cleaned.save(destination)


def build(source, output, dex, cleaned):
    index = species_index(dex)
    designs = defaultdict(list)
    masc, atlases, unresolved = [], [], []
    for path in sorted(source.rglob("*")):
        if not path.is_file() or path.suffix.lower() != ".png":
            continue
        relative = path.relative_to(source)
        if "masc" in relative.as_posix().lower():
            masc.append(relative.as_posix())
            continue
        with Image.open(path) as image:
            sheet = image.convert("RGBA")
        if sheet.size in ((512, 640), (513, 649)):
            atlases.append(relative.as_posix())
            if cleaned:
                save_cleaned_sheet(sheet, cleaned / relative)
            continue
        if sheet.size != (256, 64):
            unresolved.append({"file": relative.as_posix(), "reason": f"size {sheet.size}"})
            continue
        sprites = views(sheet)
        if cleaned:
            destination = cleaned / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            strip = Image.new("RGBA", (256, 64))
            for i, frame in enumerate(sprites):
                strip.paste(frame, (i * CELL, 0))
            strip.save(destination)
        frames = [png(frame.crop(frame.getbbox() or (0, 0, 1, 1))) for frame in sprites]
        match = PREFIX.match(path.stem)
        tags = [ident(tag) for tag in re.findall(r"\(([^)]*)\)", match[2])] if match else []
        species = species_for(int(match[1]), tags, index) if match else None
        extra_design = path.parent.name == "Magikarp Jump"
        if extra_design:
            species = "magikarp"
        if not species:
            unresolved.append({"file": relative.as_posix(), "reason": "unmapped form"})
            continue
        variant = int(match[3] or 1)
        priority = 2 if extra_design or path.parent.name.lower() == "non-canon" else int(bool(tags))
        if int(match[1]) == 869 and tags and tags[0].endswith("str"):
            priority = 0
        designs[species].append((priority == 2, variant, priority, relative.as_posix(), frames))

    entries = {}
    for species, variants in sorted(designs.items()):
        entries[species] = []
        seen = set()
        for _, variant, _, relative, frames in sorted(variants):
            digest = hashlib.sha256(b"".join(frames)).hexdigest()
            if digest in seen:
                continue
            seen.add(digest)
            entries[species].append({
                "id": hashlib.sha256(relative.encode()).hexdigest()[:16],
                "number": variant,
                "frames": [base64.b64encode(data).decode() for data in frames],
                "sha256": digest,
            })
    if not entries:
        raise SystemExit("No matching Moemon sheets found.")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({"schema": "okayu-moemon-1", "species": entries}, separators=(",", ":")))
    report = {
        "species": len(entries), "designs": sum(map(len, entries.values())),
        "masc_skipped": masc, "reference_atlases": atlases, "unmapped": unresolved,
    }
    output.with_suffix(".report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(f"{report['species']} forms, {report['designs']} designs, {len(masc)} MASC skipped,"
          f" {len(unresolved)} unmapped sheets, {output.stat().st_size} bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--pokedex", type=Path, default=DEX)
    parser.add_argument("--cleaned", type=Path, help="Also write cleaned sheets to this directory")
    args = parser.parse_args()
    if args.cleaned and args.cleaned.resolve().is_relative_to(args.source.resolve()):
        parser.error("The cleaned directory must be outside the source directory.")
    build(args.source, args.output, args.pokedex, args.cleaned)
