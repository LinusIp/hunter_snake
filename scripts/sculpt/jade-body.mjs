// Jade's body, measured off its card in docs/concepts/09-shop-screen-v2.webp: smooth tiles pressed close with a fine
// dark joint, a thin gold cord in the seam between back and belly; the two gold ornaments of the chest; and the leaves
// along the tail. Every part is in the block's unit space: x across, back up (+y), tail towards +z.
import { merge, mesh, mix, ss } from './sdf.mjs';

/** where the back meets the belly */
const SEAM = -0.2;
// the cross-section, nearly round
const [RX, RY, P] = [0.485, 0.5, 2.25];
const sup = (c, r) => Math.sign(c) * Math.abs(c) ** (2 / P) * r;
/** a point of it and the way it faces; w from 0 (the cord on +x) over the top to 1 (the cord on -x), or under the belly */
const A = Math.asin((SEAM / -RY) ** (P / 2));
const rim = (q) => {
  const at = (k) => [sup(Math.cos(k), RX), sup(Math.sin(k), RY)];
  const [p, a, b] = [at(q), at(q - 1e-3), at(q + 1e-3)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [...p, (b[1] - a[1]) / l, (a[0] - b[0]) / l];
};
const over = (w) => rim(mix(-A, Math.PI + A, w));
const under = (w) => rim(mix(-A, A - Math.PI, w));

/** a grid of points (rows of [x, y, z, r, g, b, a]) as a smooth mesh; `flip` turns it inside out */
function sheet(rows, flip = false) {
  const [n, m] = [rows.length, rows[0].length];
  const pts = rows.flat();
  const normal = new Float32Array(pts.length * 3);
  const index = [];
  const tri = (a, b, c) => {
    if (flip) [b, c] = [c, b];
    const [p, q, r] = [pts[a], pts[b], pts[c]];
    const [u, v] = [[0, 1, 2].map((k) => q[k] - p[k]), [0, 1, 2].map((k) => r[k] - p[k])];
    const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...N) < 1e-9) return;
    index.push(a, b, c);
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) normal[i * 3 + k] += N[k];
  };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const q = i * m + j; tri(q, q + 1, q + m); tri(q + 1, q + m + 1, q + m); }
  for (let i = 0; i < pts.length; i++) { const l = Math.hypot(...normal.subarray(i * 3, i * 3 + 3)) || 1; for (let k = 0; k < 3; k++) normal[i * 3 + k] /= l; }
  return { position: new Float32Array(pts.flatMap((p) => p.slice(0, 3))), normal, color: new Uint8Array(pts.flatMap((p) => p.slice(3).map((c) => Math.round(Math.max(0, Math.min(1, c)) * 255)))), index: new Uint32Array(index), raw: true };
}
/** how far an edge rolled with radius r has sunk, d from it */
const roll = (d, r) => (d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : 0);

// ------------------------------------------------------------------ a block: back, belly and two cords
const ROWS = [-0.5, -0.496, -0.48, -0.455, -0.43, -0.4, -0.35, -0.27, 0];
const DOME = [[0.515, 0.06], [0.58, 0.18], [0.64, 0.42], [0.66, 0.98]];
/** a tile of the cross-section: `side` its edges' roll along the seam, `end` at the joints; kind = its region */
function tile(at, width, n, side, end, kind, sink = 0, low = false) {
  const ws = (low ? [0, 0.4, 1.15] : [0, 0.15, 0.4, 0.75, 1.15]).map((k) => (k * side) / width);
  let k0;
  for (let i = 1; i <= n; i++) ws.push(mix((k0 ??= ws.at(-1)), 0.5, i / n));
  const W = [-1, ...ws, ...ws.slice(0, -1).reverse().map((w) => 1 - w), 2];
  // the ends close in a dome: round a turn it fills the wedge between two blocks, as a dark fold
  const [rows, dome] = low ? [[-0.5, -0.43, 0], [DOME[1], DOME[3]]] : [ROWS, DOME];
  const Z = [...[...dome].reverse().map(([z, c]) => [-z, c]), ...rows.map((z) => [z, 0]), ...rows.slice(0, -1).reverse().map((z) => [-z, 0]), ...dome];
  return sheet(Z.map(([z, cap]) => W.map((w) => {
    const k = Math.max(0, Math.min(1, w));
    const [x, y, nx, ny] = at(k);
    const [ds, dz] = [Math.min(k, 1 - k) * width, 0.5 - Math.abs(z)];
    const d = sink + roll(ds, side) + roll(Math.max(0, dz), end) + 0.035 * Math.min(1, (z / 0.5) ** 2) + (k !== w ? 0.1 : 0);
    const shut = Math.min(ss(-0.2 * side, side * 0.8, k === w ? ds : -1), ss(0.03, 0.085, dz));
    const lit = Math.max(ss(side * 0.35, side, ds) * ss(side * 2.6, side * 1.2, ds), ss(0.06, 0.1, dz) * ss(0.2, 0.11, dz));
    return [(x - nx * d) * (1 - cap), (y - ny * d) * (1 - cap), z, kind, 0, lit, cap ? 0.3 : mix(0.12, 1, shut)];
  })));
}
function cord(s, low = false) {
  const [x, y] = over(0);
  const Z = low ? [-0.497, 0, 0.497] : [-0.497, -0.49, -0.47, -0.25, 0, 0.25, 0.47, 0.49, 0.497];
  const n = low ? 3 : 8;
  return sheet(Z.map((z) => Array.from({ length: n + 1 }, (_, j) => {
    const q = mix(-2, 2, j / n);
    const r = (low ? 0.066 : 0.052) - roll(0.5 - Math.abs(z), 0.03) * 0.8 - 0.1 * ss(0.49, 0.5, Math.abs(z));
    return [s * (x - 0.018 + Math.cos(q) * r * 0.85 - 0.035 * (z / 0.5) ** 2), y + Math.sin(q) * r, z, 0, 1, 0, mix(0.25, 1, ss(1.9, 0.9, Math.abs(q)) * ss(0.5, 0.48, Math.abs(z)))];
  })), s < 0);
}
const block = (low = false) => merge(tile(over, 1.06, low ? 3 : 6, 0.06, 0.13, 0, 0, low), flipped(tile(under, 0.78, low ? 2 : 5, 0.03, 0.06, 1, 0.006, low)), cord(1, low), cord(-1, low));
const flipped = (m) => { const n = m.normal.map((v) => -v); const index = m.index.slice(); for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]; return { ...m, normal: n, index }; };

// ------------------------------------------------------------------ the chest's gold
// Each plate ends like a tabard over the next: its hem is gold, and dips to a point in the middle. They hang from the
// front edge of the block that wears them. u runs from cord to cord (-1..1); `worn` marks which block shows it.
const belly = (u, z, h) => { const [x, y, nx, ny] = under(0.5 - u * 0.5); const d = h - 0.035 * Math.min(1, (z / 0.5) ** 2); return [x + nx * d, y + ny * d, z]; };
/** a fine bead laid along z = f(u), its half width and height by u */
function hem(f, wide, tall, worn, N = 56) {
  const M = 8;
  return sheet(Array.from({ length: N + 1 }, (_, i) => {
    const u = mix(-1.03, 1.03, i / N);
    const e = 0.004;
    const [a, b] = [belly(u - e, f(u - e), 0), belly(u + e, f(u + e), 0)];
    const t = b.map((c, k) => c - a[k]);
    const [, , nx, ny] = under(0.5 - u * 0.5);
    const n = [nx, ny, 0];
    let s = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    const l = Math.hypot(...s);
    s = s.map((c) => c / l);
    const o = belly(u, f(u), 0.004);
    return Array.from({ length: M + 1 }, (_, j) => {
      const q = (j / M) * Math.PI * 2;
      return [...o.map((c, k) => c + s[k] * Math.cos(q) * wide(u) + n[k] * Math.sin(q) * tall(u)), 0, 0, worn, mix(0.3, 1, ss(-0.4, 0.5, Math.sin(q)))];
    });
  }), true);
}
/** straight runs between its keys: the points stay sharp */
const line = (keys) => (x) => { let i = 1; while (i < keys.length - 1 && x > keys[i][0]) i++; const [a, b] = [keys[i - 1], keys[i]]; return mix(a[1], b[1], Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])))); };
const even = (f) => (u) => f(Math.abs(u));
const JOINT = -0.5;
const COLLAR = even(() => JOINT - 0.01);
/** the collar: a hem with a broad gold point hung from its middle, chased with small beads */
const pendant = () => {
  const [N, M] = [26, 12];
  const tip = even(line([[0, -0.1], [0.12, -0.19], [0.34, -0.32], [0.5, -0.43], [0.6, -0.5]]));
  return sheet(Array.from({ length: M + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => {
    const u = mix(-0.58, 0.58, i / N);
    const v = Math.sin(((j / M) * 2 - 1) * Math.PI / 2) * 0.5 + 0.5;
    const z = mix(JOINT - 0.07, tip(u), v);
    const edge = Math.min(ss(0, 0.2, 1 - v), ss(0, 0.2, v), ss(0.58, 0.42, Math.abs(u)));
    const chase = Math.sin(u * 42) * Math.sin((z + 0.5) * 50);
    return [...belly(u, z, -0.02 + 0.07 * Math.sqrt(edge) + 0.006 * chase * edge), 0, 0, 0, mix(0.35, 1, edge) * (0.86 + 0.14 * chase)];
  })), false);
};
const ZIG = even(line([[0, -0.2], [0.03, -0.215], [0.24, -0.4], [0.4, -0.545], [0.46, -0.56], [0.56, -0.515], [0.72, -0.485], [1.03, -0.5]]));
/** the mint of the plate above, running on under its hem */
const tabard = () => sheet(Array.from({ length: 5 }, (_, j) => Array.from({ length: 41 }, (_, i) => {
  const u = mix(-0.99, 0.99, i / 40);
  const top = -0.56;
  return [...belly(u, mix(top, Math.max(top, ZIG(u)), j / 4), 0.014), 1, 0, 1, mix(0.8, 1, j / 4)];
})), false);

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
  const w = r * Math.sin(Math.PI * (0.2 + 0.72 * k)) ** 0.5;
  // it swells in the middle and tucks its tip in
  const H = h - 0.09 * Math.sin(Math.PI * k);
  return Math.max(Math.hypot(s / w, (H + 0.9 * s * s) / (0.05 + 0.18 * w)) - 1, 0) * 0.07 + Math.max(0, Math.abs(t - 0.5) - 0.5) * L - 0.012;
};
const LEAVES = [[[0, 0.4, -0.5], [0, 0.5, 0.62], 0.33, [0, 1, 0]], [[0.3, 0.27, -0.55], [0.42, 0.33, 0.5], 0.3, [0.8, 0.6, 0]], [[0.42, 0, -0.5], [0.5, 0.02, 0.42], 0.25, [1, 0.1, 0]]];
const ruff = (X, y, z) => LEAVES.reduce((d, l) => Math.min(d, leaf([Math.abs(X), y, z], l)), 9);
const ruffPaint = (X, y, z) => [0, 0, ss(0.1, 0.75, z)];

const hemline = () => sheet(Array.from({ length: 11 }, (_, i) => Array.from({ length: 17 }, (_, j) => {
  const [z, u] = [mix(-0.56, 0.56, i / 10), mix(-1, 1, j / 16)];
  const edge = Math.abs(u) ** 6;
  const [x, y, nx, ny] = under(0.5 - u * (0.5 + 0.06 * Math.sin(z * 11) * edge));
  const d = 0.03 + 0.05 * edge + 0.02 * Math.sin(z * 11 + 1) * edge;
  return [x + nx * d, y + ny * d + 0.05 * edge, z, 0, 0.72 + 0.28 * Math.sin(z * 19 + 6 * u), 0, mix(0.5, 1, edge)];
})));
export const parts = () => ({
  block: block(),
  light: block(true),
  // both ornaments in one mesh: the material shows the one whose block it is on (b = 0 the collar, 1 the second)
  chest: merge(hem(COLLAR, (u) => 0.05 + 0.03 * ss(0.5, 0.75, Math.abs(u)), () => 0.04, 0), pendant(), hem(ZIG, (u) => 0.046, () => 0.04, 1, 72), tabard()),
  leaves: mesh(ruff, { min: [-0.9, -0.2, -0.7], max: [0.9, 1.05, 0.95], cell: 0.028, paint: ruffPaint, aoGain: 1.5 }),
  // the tail's belly has no plates: a gold hem, ruffled at its edge
  hem: hemline(),
});
