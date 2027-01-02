// Jade's body, measured off its card in docs/concepts/09-shop-screen-v2.webp: rounder blocks than the Phoenix's,
// pressed close, with a gold cord in the seam between back and belly; the two gold ornaments of the chest; and the
// leaves along the tail. Every part is in the block's unit space: x across, back up (+y), tail towards +z.
import { limb, merge, mesh, mix, smax, smin, ss } from './sdf.mjs';

/** where the back meets the belly; kin/jade.tsx colours the cord by it */
export const SEAM = -0.165;
const P = 2.2;
const corner = (a, b, r) => { const p = Math.max(a + r, 0), q = Math.max(b + r, 0); return (p ** P + q ** P) ** (1 / P) + Math.min(Math.max(a + r, b + r), 0) - r; };
/** the whole body's cross-section, nearly round, a little full in the middle of a block; its ends only softly rolled so that neighbours press together */
const tube = (x, y) => { const k = (Math.abs(x / 0.485) ** 2.3 + Math.abs(y / 0.5) ** 2.3) ** (1 / 2.3); return (k - 1) * Math.hypot(x, y) / (k || 1); };
const shell = (x, y, z, side) => corner(tube(x, y) + 0.06 * Math.min(1, (z / 0.5) ** 2), side, 0.07);
const pad = (x, y, z, side, roll) => corner(shell(x, y, z, side), Math.abs(z) - 0.488, roll);
const back = (x, y, z) => pad(x, y, z, SEAM + 0.03 - y, 0.17);
const belly = (x, y, z) => pad(x, y, z, y - SEAM + 0.03, 0.07);
const cord = (x, y, z) => corner(Math.hypot((Math.abs(x) - 0.42) * 1.1, (y - SEAM) * 0.72) - 0.062, Math.abs(z) - 0.492, 0.03);
const block = (x, y, z) => smin(smin(back(x, y, z), belly(x, y, z), 0.012), cord(x, y, z), 0.008);
/** r = belly, g = the cord, b = the rolled edges (the clay draws r and g crisply from the height) */
const blockPaint = (x, y, z, n) => [belly(x, y, z) < back(x, y, z) ? 1 : 0, ss(0.01, 0, cord(x, y, z)), ss(0.05, 0.24, 1 - Math.max(...n.map(Math.abs)))];

// ------------------------------------------------------------------ the chest's gold
/** how far round the belly a point lies from its middle (a little to the near side, as on the card); the cord is at about 0.68 */
const round = (x, y) => Math.abs(x - 0.09 * (1 - Math.min(1, (x / 0.45) ** 2))) + Math.max(0, y + 0.4);
const toLine = (u, z, L) => { let d = 9; for (let i = 1; i < L.length; i++) d = Math.min(d, limb(u, z, 0, [...L[i - 1], 0], [...L[i], 0], 0, 0)); return d; };
const over = (x, y, z) => shell(x, y, Math.max(z, -0.46), y - SEAM + 0.03) - 0.012;
const lerp = (L) => (u) => { let i = 1; while (i < L.length - 1 && u > L[i][0]) i++; const [a, b] = [L[i - 1], L[i]]; return mix(a[1], b[1], Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0])))); };
// both hang from the front edge of the block that wears them, as if from the plate above
// the collar: solid gold, a point in the middle and its ends curling down by the cords
const COLLAR = [[0, 0.1], [0.04, 0.05], [0.23, -0.38], [0.34, -0.42], [0.46, -0.24], [0.6, -0.16], [0.74, -0.3]];
const collar = (x, y, z) => {
  const u = round(x, y);
  const h = over(x, y, z);
  const d = smax(smax(-0.55 - z, (z - lerp(COLLAR)(u)) * 0.5, 0.02), (u - 0.72) * 0.9, 0.02);
  return smax(smax(d, h - 0.05, 0.05), -h - 0.06, 0.01);
};
// the second: the mint plate above ends in points, edged with gold
const ZIG = [[0, -0.02], [0.24, -0.46], [0.43, -0.2], [0.58, -0.38], [0.74, -0.44]];
const zig = (x, y, z) => {
  const u = round(x, y);
  const h = over(x, y, z);
  const band = smax(smax(toLine(u, z, ZIG) - 0.042, h - 0.055, 0.045), -h - 0.06, 0.01);
  const plate = smax(smax(smax(z - lerp(ZIG)(u), -0.54 - z, 0.01) * 0.5, h - 0.02, 0.02), -h - 0.06, 0.01);
  return Math.min(smax(band, u - 0.72, 0.02), smax(plate, u - 0.66, 0.02));
};
const zigPaint = (x, y, z) => [ss(0.05, 0.06, toLine(round(x, y), z, ZIG)), 0, 1];

// ------------------------------------------------------------------ the tail's leaves
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** a round-tipped leaf from a to b, lying flat under the direction n */
const leaf = (p, [a, b, r, n]) => {
  const run = b.map((c, i) => c - a[i]);
  const L = Math.hypot(...run);
  const e = run.map((c) => c / L);
  const f = n.map((c, i) => c - e[i] * dot(n, e));
  const d = p.map((c, i) => c - a[i]);
  const t = dot(d, e) / L;
  const h = dot(d, f) / Math.hypot(...f);
  const k = Math.max(0, Math.min(1, t));
  const s = Math.sqrt(Math.max(0, dot(d, d) - (t * L) ** 2 - h * h));
  const w = r * Math.sin(Math.PI * (0.22 + 0.78 * k)) ** 0.55 + 0.012;
  return Math.max(Math.hypot(s / w, (h + 0.5 * s * s - 0.02 * (s < 0.03 ? 1 - s / 0.03 : 0)) / (0.04 + 0.12 * w)) - 1, 0) * 0.06 + Math.max(0, Math.abs(t - 0.5) - 0.5) * L - 0.012;
};
const LEAVES = [[[0, 0.42, -0.5], [0, 0.72, 0.66], 0.3, [0, 1, 0]], [[0.3, 0.3, -0.5], [0.5, 0.5, 0.56], 0.3, [0.8, 0.6, 0]], [[0.42, 0.04, -0.5], [0.58, 0.14, 0.5], 0.26, [1, 0.1, 0]]];
const ruff = (X, y, z) => LEAVES.reduce((d, l) => Math.min(d, leaf([Math.abs(X), y, z], l)), 9);
const ruffPaint = (X, y, z) => [0, 0, ss(0.1, 0.75, z)];

export const parts = () => ({
  block: mesh(block, { min: [-0.6, -0.6, -0.6], max: [0.6, 0.6, 0.6], cell: 0.024, paint: blockPaint }),
  // both ornaments in one mesh: the material shows the one whose block it is on (b = 0 the collar, 1 the second)
  chest: merge(mesh(collar, { min: [-0.66, -0.66, -0.62], max: [0.66, 0.05, 0.2], cell: 0.022, ao: 0.08 }), mesh(zig, { min: [-0.66, -0.66, -0.62], max: [0.66, 0.05, 0.2], cell: 0.022, paint: zigPaint, ao: 0.08 })),
  ruff: mesh(ruff, { min: [-0.9, -0.2, -0.7], max: [0.9, 1.05, 0.95], cell: 0.028, paint: ruffPaint }),
});
