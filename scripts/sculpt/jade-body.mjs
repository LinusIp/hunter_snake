// Jade's body, measured off its card in docs/concepts/09-shop-screen-v2.webp: rounder blocks than the Phoenix's,
// pressed close, with a gold cord in the seam between back and belly; the two gold ornaments of the chest; and the
// leaves along the tail. Every part is in the block's unit space: x across, back up (+y), tail towards +z.
import { limb, merge, mesh, mix, smax, smin, ss } from './sdf.mjs';

/** where the back meets the belly; kin/jade.tsx colours the cord by it */
export const SEAM = -0.165;
const P = 2.2;
const corner = (a, b, r) => { const p = Math.max(a + r, 0), q = Math.max(b + r, 0); return (p ** P + q ** P) ** (1 / P) + Math.min(Math.max(a + r, b + r), 0) - r; };
/** a pad: a well rounded cross-section, its ends only softly rolled so that neighbours press together; z = 0 reads the middle */
const pad = (x, y, z, hx, hy, r, swell) => {
  const u = Math.min(1, (x / hx) ** 2), w = Math.min(1, (z / 0.5) ** 2);
  const across = corner(Math.abs(x) - hx, Math.abs(y) - hy, r) - swell * (1 - 0.5 * u) * (1 - w * w);
  return corner(across, Math.abs(z) - 0.485, 0.1);
};
const back = (x, y, z) => pad(x, y - 0.155, z, 0.455, 0.325, 0.25, 0.03);
const belly = (x, y, z) => pad(x, y + 0.325, z, 0.45, 0.165, 0.16, 0.035);
const cord = (x, y, z) => corner(Math.hypot(Math.abs(x) - 0.452, (y - SEAM) * 0.85) - 0.056, Math.abs(z) - 0.492, 0.03);
const block = (x, y, z) => smin(smin(back(x, y, z), belly(x, y, z), 0.012), cord(x, y, z), 0.008);
/** r = belly, g = the cord, b = the rolled edges (the clay draws r and g crisply from the height) */
const blockPaint = (x, y, z, n) => [belly(x, y, z) < back(x, y, z) ? 1 : 0, ss(0.01, 0, cord(x, y, z)), ss(0.05, 0.24, 1 - Math.max(...n.map(Math.abs)))];

// ------------------------------------------------------------------ the chest's gold
/** how far round the belly a point lies from its middle; the cord is at about 0.68 */
const round = (x, y) => Math.abs(x) + Math.max(0, y + 0.4);
const toLine = (u, z, L) => { let d = 9; for (let i = 1; i < L.length; i++) d = Math.min(d, limb(u, z, 0, [...L[i - 1], 0], [...L[i], 0], 0, 0)); return d; };
/** the height above the belly, for shells laid on it; it runs on past the block's end, over the next plate */
const over = (x, y, z) => belly(x, y, 0) - 0.02 - LIFT * Math.max(0, z - 0.45);
const LIFT = Number(process.env.LIFT ?? 0.06);
// the collar: solid gold, a point in the middle and its ends curling down by the cords
const COLLAR_TOP = [[0, 0.4], [0.3, 0.42], [0.45, 0.4], [0.56, 0.12], [0.7, -0.05]];
const COLLAR_END = [[0, 1.02], [0.07, 0.93], [0.26, 0.56], [0.36, 0.53], [0.5, 0.66], [0.62, 0.62], [0.74, 0.5]];
const lerp = (L) => (u) => { let i = 1; while (i < L.length - 1 && u > L[i][0]) i++; const [a, b] = [L[i - 1], L[i]]; return mix(a[1], b[1], Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0])))); };
const collar = (x, y, z) => {
  const u = round(x, y);
  const d = smax(smax(lerp(COLLAR_TOP)(u) - z, (z - lerp(COLLAR_END)(u)) * 0.5, 0.02), (u - 0.72) * 0.9, 0.02);
  const h = over(x, y, z);
  return smax(smax(d, h - 0.045, 0.045), -h - 0.06, 0.01);
};
// the second: a mint plate whose gold edge runs in points over the plate below
const ZIG = [[0, 1.0], [0.24, 0.5], [0.45, 0.72], [0.6, 0.56], [0.74, 0.5]];
const zig = (x, y, z) => {
  const u = round(x, y);
  const h = over(x, y, z);
  const band = smax(smax(toLine(u, z, ZIG) - 0.048, h - 0.055, 0.04), -h - 0.06, 0.01);
  const plate = smax(smax(smax(z - lerp(ZIG)(u), 0.1 - z, 0.01) * 0.5, h - 0.018, 0.02), -h - 0.06, 0.01);
  return Math.min(smax(band, u - 0.72, 0.02), smax(plate, u - 0.66, 0.02));
};
const zigPaint = (x, y, z) => [ss(0.05, 0.06, toLine(round(x, y), z, ZIG)), 0, 1];

// ------------------------------------------------------------------ the tail's leaves
/** a pointed leaf from a to b, flat along `up` */
const leaf = (x, y, z, a, b, r) => {
  const [dx, dy, dz] = b.map((c, i) => c - a[i]);
  const L = Math.hypot(dx, dy, dz);
  const t = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (L * L);
  const k = Math.max(0, Math.min(1, t));
  const px = x - a[0] - dx * t, py = y - a[1] - dy * t, pz = z - a[2] - dz * t;
  // its thin way is across its run, up
  const h = (py * dz - pz * dy) / Math.hypot(dy, dz);
  const s = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - h * h));
  const w = r * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * k) ** 0.75) + 0.015;
  return Math.max(Math.hypot(s / w, (h - 0.3 * s * s) / (0.05 + 0.1 * w)) - 1, 0) * 0.05 + Math.max(0, Math.abs(t - 0.5) - 0.5) * L - 0.012;
};
const LEAVES = [[[0, 0.42, -0.42], [0, 0.78, 0.74], 0.24], [[0.24, 0.36, -0.4], [0.5, 0.55, 0.62], 0.2]];
const ruff = (X, y, z) => { const x = Math.abs(X); return LEAVES.reduce((d, [a, b, r]) => Math.min(d, leaf(x, y, z, a, b, r)), 9); };
const ruffPaint = (X, y, z) => [0, 0, ss(0.1, 0.75, z)];

export const parts = () => ({
  block: mesh(block, { min: [-0.6, -0.6, -0.6], max: [0.6, 0.6, 0.6], cell: 0.024, paint: blockPaint }),
  // both ornaments in one mesh: the material shows the one whose block it is on (b = 0 the collar, 1 the second)
  chest: merge(mesh(collar, { min: [-0.66, -0.7, -0.2], max: [0.66, 0.05, 1.15], cell: 0.022, ao: 0.08 }), mesh(zig, { min: [-0.66, -0.7, 0], max: [0.66, 0.05, 1.15], cell: 0.022, paint: zigPaint, ao: 0.08 })),
  ruff: mesh(ruff, { min: [-0.8, 0.1, -0.6], max: [0.8, 1, 0.95], cell: 0.028, paint: ruffPaint }),
});
