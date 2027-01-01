// A tiny clay-sculpting kit: shapes are signed distance functions, blended smoothly like pressed clay, then
// meshed (surface nets, snapped to the true surface) with baked ambient occlusion.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
/** Piecewise-smooth curve through [x, y] keys. */
export const curve = (keys) => (x) => {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], ss(keys[i - 1][0], keys[i][0], x));
  return keys[keys.length - 1][1];
};
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k / 6; };
export const smax = (a, b, k) => -smin(-a, -b, k);

export const ellipsoid = (x, y, z, rx, ry, rz) => {
  const k0 = Math.hypot(x / rx, y / ry, z / rz);
  const k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const roundBox = (x, y, z, hx, hy, hz, r) => {
  const a = Math.abs(x) - hx + r;
  const b = Math.abs(y) - hy + r;
  const c = Math.abs(z) - hz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
};
/** A capsule between two points whose radius changes from ra to rb. */
export const limb = (x, y, z, a, b, ra, rb) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - mix(ra, rb, t);
};
/** A chain of limbs; pts are [x, y, z, r]. */
export const chain = (x, y, z, pts, k = 0.03) => {
  let d = 1e9;
  for (let i = 1; i < pts.length; i++) d = smin(d, limb(x, y, z, pts[i - 1], pts[i], pts[i - 1][3], pts[i][3]), k);
  return d;
};
/** Resamples control points [x, y, z, r] into a smooth chain (Catmull-Rom). */
export const spline = (pts, n) => {
  const out = [];
  const g = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let j = 0; j <= n; j++) {
    const u = (j / n) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(u));
    const t = u - i;
    out.push([0, 1, 2, 3].map((c) => {
      const [p0, p1, p2, p3] = [g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c]];
      return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
    }));
  }
  return out;
};

/**
 * Meshes f over the box. paint(x, y, z, n) -> [r, g, b] region weights (0..1); the alpha channel is the baked
 * ambient occlusion. Returns { position, normal, color (u8 x4), index }.
 */
export function mesh(f, { min, max, cell, paint = () => [0, 0, 0], ao = 0.16, aoGain = 1 }) {
  const n = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / cell) + 1);
  const [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz);
  const at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[at(i, j, k)] = f(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    const edge = (i0, j0, k0, i1, j1, k1) => {
      const a = v[at(i + i0, j + j0, k + k0)];
      const b = v[at(i + i1, j + j1, k + k1)];
      if (a < 0 === b < 0) return;
      const t = a / (a - b);
      sx += i0 + (i1 - i0) * t; sy += j0 + (j1 - j0) * t; sz += k0 + (k1 - k0) * t; c++;
    };
    for (const a of [0, 1]) for (const b of [0, 1]) { edge(0, a, b, 1, a, b); edge(a, 0, b, a, 1, b); edge(a, b, 0, a, b, 1); }
    if (!c) continue;
    id[at(i, j, k)] = pos.length / 3;
    pos.push(min[0] + (i + sx / c) * cell, min[1] + (j + sy / c) * cell, min[2] + (k + sz / c) * cell);
  }
  const index = [];
  const quad = (a, b, c, d, flip) => (flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d));
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[at(i, j, k)] < 0;
    if (s !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const count = pos.length / 3;
  const normal = new Float32Array(pos.length);
  const color = new Uint8Array(count * 4);
  const e = cell * 0.35;
  for (let q = 0; q < count; q++) {
    let [x, y, z] = [pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]];
    let g = [0, 1, 0];
    for (let it = 0; it < 2; it++) {
      const d = f(x, y, z);
      g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)].map((c) => c / (2 * e));
      const l2 = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 || 1;
      const s = clamp(d / l2, -cell * 0.6, cell * 0.6); // snap onto the surface, never far enough to fold it
      x -= g[0] * s; y -= g[1] * s; z -= g[2] * s;
    }
    const l = Math.hypot(...g) || 1;
    const N = g.map((c) => c / l);
    pos[q * 3] = x; pos[q * 3 + 1] = y; pos[q * 3 + 2] = z;
    normal.set(N, q * 3);
    // ambient occlusion: how much clay closes in above the surface
    let occ = 0;
    for (let i = 1; i <= 5; i++) { const h = (ao * i) / 5; occ += Math.max(0, h - f(x + N[0] * h, y + N[1] * h, z + N[2] * h)) / h / 2 ** (i * 0.35); }
    const c = paint(x, y, z, N);
    color.set([...c.map((u) => Math.round(clamp(u) * 255)), Math.round(clamp(1 - occ * 0.42 * aoGain) * 255)], q * 4);
  }
  return { position: new Float32Array(pos), normal, color, index: new Uint32Array(index) };
}
