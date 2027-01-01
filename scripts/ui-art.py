#!/usr/bin/env python3
"""Turn uploaded Tripo pictures into the game's UI art.

Usage: python3 -I scripts/ui-art.py <folder with the uploads>

For every picture whose name matches docs/ui-assets.md (icon-coin.png, world-3.jpg, splash.png, ...):
- cuts the plain white background out (flood fill from the edges, with a soft edge), except for the splash,
- trims it, pads icons to a square, and resizes it to twice its largest size in the game,
- saves public/ui/<name>.webp, and lists it in src/ui/art-files.json so the game starts using it.
"""
import json
import re
import sys
from collections import deque
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'ui'
LIST = ROOT / 'src' / 'ui' / 'art-files.json'

# name pattern -> (longest side in px, cut the background out, pad to a square)
RULES = [
    (r'^(icon|power)-', 256, True, True),
    (r'^world-\d+$', 256, True, True),
    (r'^(badge|trophy|medal)-', 256, True, True),
    (r'^(chest-daily|coin-pile)$', 320, True, True),
    (r'^card-', 512, True, False),
    (r'^btn-', 512, True, False),
    (r'^panel-', 1024, True, False),
    (r'^shop-pedestal$', 768, True, False),
    (r'^logo$', 1200, True, False),
    (r'^splash-portrait$', 1080, False, False),
    (r'^splash$', 1920, False, False),
    (r'^shop-room$', 1920, False, False),
    (r'^title-chip$', 768, True, False),
]


def rule_for(name):
    for pat, size, cut, square in RULES:
        if re.search(pat, name):
            return size, cut, square
    return None


def cut_background(im, tol=38, soft=24):
    """Make the background transparent: flood from the border through pixels close to the corner colour."""
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    bg = tuple(sorted(c[i] for c in corners)[2] for i in range(3))  # median-ish corner colour

    def dist(c):
        return max(abs(c[0] - bg[0]), abs(c[1] - bg[1]), abs(c[2] - bg[2]))

    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    mask = Image.new('L', (w, h), 255)
    m = mask.load()
    while q:
        x, y = q.popleft()
        i = y * w + x
        if seen[i]:
            continue
        seen[i] = 1
        d = dist(px[x, y])
        if d > tol + soft:
            continue
        # fully clear inside the tolerance, partly clear on the soft edge
        m[x, y] = 0 if d <= tol else int(255 * (d - tol) / soft)
        if d <= tol:
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                    q.append((nx, ny))
    mask = mask.filter(ImageFilter.GaussianBlur(0.8))
    if im.getextrema()[3][0] < 250:  # already had transparency: keep the stricter of the two
        from PIL import ImageChops
        mask = ImageChops.darker(mask, im.getchannel('A'))
    im.putalpha(mask)
    return im


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    src = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    have = set(json.loads(LIST.read_text())) if LIST.exists() else set()
    for f in sorted(src.iterdir()):
        if f.suffix.lower() not in ('.png', '.jpg', '.jpeg', '.webp'):
            continue
        name = re.sub(r'[^a-z0-9-]', '-', f.stem.lower()).strip('-')
        rule = rule_for(name)
        if not rule:
            print(f'skip {f.name}: not a name from docs/ui-assets.md')
            continue
        size, cut, square = rule
        im = Image.open(f)
        im = cut_background(im) if cut else im.convert('RGB')
        if cut:
            box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
            if box:
                im = im.crop(box)
            if square:
                s = max(im.size)
                pad = int(s * 0.04)
                canvas = Image.new('RGBA', (s + 2 * pad, s + 2 * pad), (0, 0, 0, 0))
                canvas.paste(im, ((s - im.width) // 2 + pad, (s - im.height) // 2 + pad))
                im = canvas
        k = size / max(im.size)
        if k < 1:
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        out = OUT / f'{name}.webp'
        im.save(out, 'WEBP', quality=86, method=6)
        have.add(name)
        print(f'{f.name} -> public/ui/{name}.webp {im.size[0]}x{im.size[1]} {out.stat().st_size // 1024} KB')
    LIST.write_text(json.dumps(sorted(have), indent=2) + '\n')
    print(f'{len(have)} pictures listed in src/ui/art-files.json')


if __name__ == '__main__':
    main()
