#!/usr/bin/env python3
"""Convert Expansion's indexed battle art and palettes into an installable Okayu pack."""

import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DEX = ROOT / 'android/app/src/main/assets/client/data/pokedex.js'


def identifier(text):
    return ''.join(char for char in text.lower() if char in 'abcdefghijklmnopqrstuvwxyz0123456789')


def palette(path):
    lines = path.read_text().splitlines()
    size = int(lines[2])
    if lines[:2] != ['JASC-PAL', '0100'] or not 1 <= size <= 256:
        raise ValueError(f'Invalid palette: {path}')
    colors = [tuple(map(int, line.split())) for line in lines[3:3 + size]]
    if len(colors) != size or any(len(color) != 3 or not all(0 <= c <= 255 for c in color) for color in colors):
        raise ValueError(f'Invalid palette colors: {path}')
    return [channel for color in colors for channel in color]


def convert(source, colors):
    with Image.open(source) as sheet:
        if sheet.mode != 'P' or sheet.width != 64 or sheet.height < 64:
            raise ValueError(f'Unexpected battle sheet: {source}')
        frame = sheet.crop((0, 0, 64, 64))
        if frame.getextrema()[1] >= len(colors) // 3:
            raise ValueError(f'Palette index out of range: {source}')
        frame = frame.crop(frame.getbbox() or (0, 0, 1, 1))
        frame.putpalette(colors)
        out = BytesIO()
        frame.save(out, format='PNG', transparency=0, optimize=True)
        return out.getvalue(), frame.width, frame.height


def build(checkout, output):
    directory = checkout / 'graphics/pokemon'
    dex = json.loads(subprocess.check_output(['node', '-e',
        'process.stdout.write(JSON.stringify(require(process.argv[1]).BattlePokedex))', str(DEX)]))
    known = {key for key, entry in dex.items() if entry.get('num', 0) > 0}
    known.update(identifier(name) for entry in dex.values() if entry.get('num', 0) > 0
                 for name in entry.get('cosmeticFormes', []))
    revision = subprocess.check_output(['git', '-C', str(checkout), 'rev-parse', 'HEAD'], text=True).strip()
    assets = {}
    folders = {path.parent for filename in ('normal.pal', 'front.png', 'anim_front.png', 'back.png')
               for path in directory.rglob(filename)}
    for folder in sorted(folders):
        normal = folder / 'normal.pal'
        shiny = folder / 'shiny.pal'
        key = identifier(''.join(folder.relative_to(directory).parts))
        shared = folder.parent if folder.parent == directory / 'minior/core' else folder
        if shared != folder:
            color = folder.name
            key = 'minior' if color == 'red' else 'minior' + color
        elif folder == directory / 'minior':
            key = 'miniormeteor'
        key = {
            'zaciancrownedsword': 'zaciancrowned', 'zamazentacrownedshield': 'zamazentacrowned',
            'xerneas': 'xerneasneutral', 'xerneasactive': 'xerneas',
        }.get(key, key)
        if key not in known:
            continue
        if folder.parent == directory / 'unown':
            normal, shiny = (folder.parent / name for name in ('normal.pal', 'shiny.pal'))
        if folder.parent in (directory / 'arceus', directory / 'silvally'):
            shared = folder.parent
        if not shiny.is_file() and folder.parent == directory / 'minior/core':
            shiny = shared / 'shiny.pal'
        views = {'front': next((shared / file for file in ('anim_front.png', 'front.png')
                              if (shared / file).is_file()), None), 'back': shared / 'back.png'}
        for variant in [normal, shiny]:
            if not variant.is_file():
                continue
            colors = palette(variant)
            for direction, source in views.items():
                if not source or not source.is_file():
                    continue
                path = direction + ('-shiny' if variant != normal else '') + '/' + key
                if path not in assets:
                    assets[path] = convert(source, colors)
    paths, seen = {}, {}
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, 'w', compression=ZIP_DEFLATED) as archive:
        for path, (blob, width, height) in sorted(assets.items()):
            digest = hashlib.sha256(blob).digest()
            if digest not in seen:
                entry = path + '.png'
                seen[digest] = entry
                archive.writestr(ZipInfo(entry), blob, compress_type=ZIP_DEFLATED)
            paths[path] = [seen[digest], width, height]
        index = {'revision': revision, 'paths': paths}
        archive.writestr(ZipInfo('index.json'), json.dumps(index, separators=(',', ':')), compress_type=ZIP_DEFLATED)
    print(f'{len(paths)} sprites, {len(seen)} unique PNGs, {output.stat().st_size} bytes; {revision}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('checkout', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build(args.checkout, args.output)
