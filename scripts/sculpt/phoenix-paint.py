#!/usr/bin/env python3
"""Paints the Phoenix's face: public/models/sculpt/phoenix-paint.webp, from docs/concepts/03-phoenix.webp.

    python3 scripts/sculpt/phoenix-paint.py        (needs numpy, scipy, pillow, and node for the head's mesh)

The head of phoenix-head.mjs is set where POSE (src/render/models/poses.ts) puts it in front of the concept's camera,
and every point of it takes the picture's colour there, unrolled as `faceUv` in src/render/models/paint.ts reads it.
What is drawn on the face (eyes, brows, nostrils, lips) or hides it (the crest) is left out and filled in from around
it; the side the picture does not show takes the seen one's mirror image. Run it again when the head or its place in
the pose changes.

The leaves' tiles below the face are kept as they are in the file. They were laid the same way once, a leaf at a time,
by projecting the picture onto the crest and the ear fans from a render of the lab; that step has no script.
"""
import re
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_erosion, gaussian_filter
from scipy.spatial.transform import Rotation

ROOT = Path(__file__).resolve().parents[2]
ATLAS = ROOT / 'public/models/sculpt/phoenix-paint.webp'
FACE_W, FACE_H, LEAF_W, LEAF_H = 1024, 512, 256, 128  # as in paint.ts: the face on top, the leaves' tiles under it

# ---- the head, in the world
DUMP = '''
import { mesh } from './scripts/sculpt/sdf.mjs';
import * as F from './scripts/sculpt/phoenix-head.mjs';
const m = mesh(F.shut, { ...F.BOX, cell: 0.016 });
process.stdout.write(JSON.stringify([[...m.position], [...m.index]]));
'''
pos, idx = __import__('json').loads(subprocess.run(['node', '--input-type=module', '-e', DUMP], cwd=ROOT, capture_output=True, check=True, text=True).stdout)
pos, idx = np.array(pos).reshape(-1, 3), np.array(idx).reshape(-1, 3)
poses = (ROOT / 'src/render/models/poses.ts').read_text()
pose = poses[poses.index('export const POSE: Spine'):]
numbers = lambda key: [float(n) for n in re.search(rf'\n  {key}: \[?([-\d., ]+)', pose).group(1).strip(', ').split(',')]
yaw, pitch, roll = numbers('look')
world = pos * numbers('big')[0] @ Rotation.from_euler('YXZ', [yaw, pitch, roll]).as_matrix().T + np.array(numbers('head'))

# ---- the concept's camera: the lab's sheet-phoenix view
YAW, PITCH, AT, HEIGHT, FOV = 0.5, 0.2, np.array([0, 1.35, 0]), 4.9, np.radians(20)
far = HEIGHT / 2 / np.tan(FOV / 2)
eye = AT + far * np.array([np.sin(YAW) * np.cos(PITCH), np.sin(PITCH), -np.cos(YAW) * np.cos(PITCH)])
ahead = (AT - eye) / far
right = np.cross(ahead, [0, 1, 0])
right /= np.linalg.norm(right)
up = np.cross(right, ahead)
X0, Y0, SPAN, FINE = 480, 180, 320, 4  # the square of the picture with the face in it, and how finely it is sampled
W = SPAN * FINE
ray = world - eye
depth = ray @ ahead
zoom = 512 / np.tan(FOV / 2)
at = (np.stack([512 + zoom * (ray @ right) / depth, 512 - zoom * (ray @ up) / depth], 1) - [X0, Y0]) * FINE

# ---- which point of the head each of those samples shows
near = np.full((W, W), 1e9)
point = np.zeros((W, W, 3))
for tri in idx:
    a, b, c = at[tri]
    det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    lo = np.maximum(0, np.ceil(np.min([a, b, c], 0))).astype(int)
    hi = np.minimum(W - 1, np.max([a, b, c], 0)).astype(int)
    if abs(det) < 1e-9 or (lo > hi).any():
        continue
    x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1))
    u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det
    v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det
    z = depth[tri[0]] + u * (depth[tri[1]] - depth[tri[0]]) + v * (depth[tri[2]] - depth[tri[0]])
    m = (u >= 0) & (v >= 0) & (u + v <= 1) & (z < near[y, x])
    near[y[m], x[m]] = z[m]
    point[y[m], x[m]] = pos[tri[0]] + u[m][:, None] * (pos[tri[1]] - pos[tri[0]]) + v[m][:, None] * (pos[tri[2]] - pos[tri[0]])

# ---- the bare clay of the face in the picture (its pixels)
OUTLINE = [(540, 222), (528, 262), (517, 305), (513, 325), (516, 343), (525, 357), (545, 375), (600, 393), (650, 408), (690, 416), (715, 412), (735, 406), (750, 396), (760, 375), (764, 350), (768, 305), (776, 275), (775, 262), (765, 250), (752, 243), (740, 240), (721, 250), (712, 266), (703, 277), (692, 264), (680, 246), (668, 234), (650, 224), (630, 215), (600, 208), (570, 207), (555, 211)]
# ovals to leave out: middle, half axes, turn (radians): eyes and lashes, brows, nostrils, the lips' far corner
DRAWN = [(601, 297, 43, 49, 0), (573, 261, 11, 9, 0), (747, 326, 24, 46, 0.2), (768, 298, 8, 12, 0), (638, 259, 9, 17, -0.45), (752, 283, 7, 17, 0.55), (671, 370, 7, 9, -0.3), (717, 378, 8, 7, 0), (729, 389, 6, 6, 0)]
LIPS = [(601, 363), (606, 365), (620, 378), (640, 391), (660, 394.5), (680, 396), (694, 399), (707, 405)]
spot = lambda pts: [((x - X0) * FINE, (y - Y0) * FINE) for x, y in pts]
bare = Image.new('L', (W, W))
ImageDraw.Draw(bare).polygon(spot(OUTLINE), fill=255)
bare = Image.fromarray(np.uint8(binary_erosion(np.asarray(bare) > 0, iterations=3 * FINE)) * 255)
draw = ImageDraw.Draw(bare)
w = np.linspace(0, 2 * np.pi, 60)
for x, y, rx, ry, t in DRAWN:
    draw.polygon(spot(zip(x + rx * np.cos(w) * np.cos(t) - ry * np.sin(w) * np.sin(t), y + rx * np.cos(w) * np.sin(t) + ry * np.sin(w) * np.cos(t))), fill=0)
draw.line(spot(LIPS), fill=0, width=8 * FINE, joint='curve')
bare = (np.asarray(bare) > 0) & (near < 1e8)

# ---- unroll it, and fill the holes from ever wider neighbourhoods
picture = Image.open(ROOT / 'docs/concepts/03-phoenix.webp').convert('RGB')
colour = np.asarray(picture.resize((W, W), Image.BICUBIC, (X0, Y0, X0 + SPAN, Y0 + SPAN))).astype(float)[bare]
px, py, pz = point[bare].T
py = py + 0.25
col = np.clip(((0.5 + np.arctan2(px, -pz) / 4.7124) * FACE_W).astype(int), 0, FACE_W - 1)
row = np.clip(((0.45 - np.arctan2(py, np.hypot(px, pz)) / 2.9) * FACE_H).astype(int), 0, FACE_H - 1)
count = np.zeros((FACE_H, FACE_W))
total = np.zeros((FACE_H, FACE_W, 3))
np.add.at(count, (row, col), 1)
np.add.at(total, (row, col), colour)
face = None
for sigma, enough in (((80, 320), 0), ((32, 120), 0.005), ((16, 32), 0.025), ((8, 10), 0.1), ((4, 4), 0.3), ((1.6, 1.6), 1), ((0.8, 0.8), 2.5)):
    n = gaussian_filter(count, sigma, mode='nearest')
    mean = gaussian_filter(total, (*sigma, 0), mode='nearest') / np.maximum(n, 1e-9)[..., None]
    face = mean if face is None else face + (mean - face) * np.clip(n / enough, 0, 1)[..., None]
seen = np.clip(gaussian_filter(count, 6) / 0.5, 0, 1)
face += (face[:, ::-1] - face) * ((1 - seen) * seen[:, ::-1])[..., None]

old = Image.open(ATLAS).convert('RGB')
leaves = old.crop((0, old.height - LEAF_H, LEAF_W, old.height))
atlas = Image.new('RGB', (FACE_W, FACE_H + LEAF_H))
atlas.paste(Image.fromarray(np.uint8(np.clip(face, 0, 255) + 0.5)), (0, 0))
atlas.paste(leaves, (0, FACE_H))
atlas.save(ATLAS, quality=94, method=6)
print(f'{ATLAS.relative_to(ROOT)}: {ATLAS.stat().st_size / 1024:.0f} kB')
