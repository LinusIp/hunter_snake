// Jade's head, measured off its card in docs/concepts/09-shop-screen-v2.webp: the Phoenix's build with a deeper
// golden muzzle, a smile that climbs steeply to its corners, and eyes cut off by thick, slanting gold brows.
import { chain, clamp, curve, ellipsoid, limb, mix, roundBox, spline, smax, smin, ss } from './sdf.mjs';

export const SLOT = 0.042;
/** the eye opening: its middle on the surface, which way it looks out, and its half width and height */
export const EYE = [0.338, 0.1, -0.312];
export const EYE_OUT = 0.55;
export const EYE_R = [0.15, 0.168];
/** the upper lid: level over the outer half, then falling towards the nose (the eye's own axes) */
const lidAt = (a) => 0.138 - 0.075 * Math.max(0, (0.05 - a) / 0.2) ** 1.4;
/** the smile, seen from the front: almost level under the nose, then steeply up to the corners */
const SMILE = [[-0.085, -0.246], [0, -0.24], [0.085, -0.246], [0.15, -0.24], [0.22, -0.216], [0.29, -0.166], [0.345, -0.185]];
const smile = (x) => {
  const i = Math.max(1, SMILE.findIndex((k) => x < k[0]) - 1);
  const [a, b, c, d] = [SMILE[i - 1], SMILE[i], SMILE[Math.min(i + 1, 6)], SMILE[Math.min(i + 2, 6)]];
  const w = c[0] - b[0] || 1;
  const t = clamp((x - b[0]) / w);
  const m0 = ((c[1] - a[1]) / (c[0] - a[0] || 1)) * w;
  const m1 = ((d[1] - b[1]) / (d[0] - b[0] || 1)) * w;
  return (2 * t ** 3 - 3 * t * t + 1) * b[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * c[1] + (t ** 3 - t * t) * m1;
};
const LIP = 0.318;

/** the block before the eyes, mouth and nostrils are cut */
function lump(x, y, z) {
  const back = ss(-0.3, 0.35, z);
  const wide = mix(1, 0.9, ss(0, -0.5, z)) * mix(1, mix(0.97, 0.8, back), ss(0, 0.5, y)) * mix(1, 0.92, ss(0, -0.3, y));
  // the skull leans forward as it rises, and its crown drops towards the forehead
  let d = roundBox(x / wide, y - 0.085 - 0.01 * ss(-0.05, -0.4, z) * ss(-0.05, -0.25, y) + 0.07 * ss(-0.05, -0.45, z) * ss(0.2, 0.45, y), z + 0.03 + (0.12 * ss(0, 0.6, y) + 0.07 * ss(0, -0.3, y)) * back, 0.49, 0.385, 0.44, 0.22);
  // a knoll under each horn
  d = smin(d, ellipsoid(x - 0.34, y - 0.34, z + 0.17, 0.13, 0.13, 0.15), 0.1);
  // full cheeks under the eyes
  d = smin(d, ellipsoid(x - 0.3, y + 0.095, z + 0.27, 0.17, 0.15, 0.18), 0.2);
  // the plane each eye sits in
  const [a, b, c] = eyeSpace(x, y, z);
  d = smax(d, c - 0.3 * Math.max(0, Math.hypot(a, b * 0.9) - 0.16), 0.05);
  // the bridge: a flat ridge from the forehead down to the tip of the nose
  d = smin(d, roundBox(x, y - 0.13, z + 0.34 - 0.4 * (y - 0.27), mix(0.15, 0.185, ss(0, 0.35, y)), 0.28, 0.13, 0.055), 0.055);
  // the muzzle: its front falls back to a small chin
  const hw = mix(0.262, 0.2, ss(-0.06, -0.24, y));
  d = smin(d, roundBox(x * (0.24 / hw), y + 0.188, z + 0.43 - 0.25 * Math.max(0, -0.12 - y), 0.24, 0.138, 0.22, 0.09), 0.14);
  // and the lips between muzzle and cheek
  return smin(d, ellipsoid(x - 0.19, y + 0.145, z + 0.4, 0.12, 0.11, 0.12), 0.12);
}
/** a point in the eye's own axes: across (outward), up, and out of the head */
function eyeSpace(x, y, z) {
  const s = Math.sin(EYE_OUT);
  const c = Math.cos(EYE_OUT);
  const dx = x - EYE[0];
  const dz = z - EYE[2];
  return [dx * c + dz * s, y - EYE[1], dx * s - dz * c];
}
const ring = (a, b) => smax((Math.hypot(a / EYE_R[0], b / EYE_R[1]) - 1) * 0.16, (b - lidAt(a)) * 0.85, 0.03);
const socket = (x, y, z) => { const [a, b, c] = eyeSpace(x, y, z); return Math.max(ring(a, b), -c - 0.09); };
/** how far the jaw opens across the muzzle; the slit is cut to match, so the lips meet exactly when shut */
const gape = (x) => ss(0.315, 0.13, x);
const mouth = (x, y, z, l) => Math.max(Math.abs(y - smile(x) + SLOT * 0.5 * gape(x)) - SLOT * 0.5 * gape(x), x - 0.31, z + 0.25, -l - mix(0.03, 0.2, gape(x)));
/** a nostril's own axes: it leans outward as it rises */
const nostril = (x, y, z) => ellipsoid((x - 0.118) * 0.5 - (y + 0.11) * 0.866, (y + 0.11) * 0.5 + (x - 0.118) * 0.866, z + 0.645, 0.015, 0.032, 0.045);
export function head(X, y, z) {
  const x = Math.abs(X);
  const l = lump(x, y, z);
  return smax(smax(smax(l, -nostril(x, y, z), 0.015), -mouth(x, y, z, l), 0.02), -socket(x, y, z), 0.012);
}
/** the head with its lips unparted, for previews and for laying the ink */
export const shut = (X, y, z) => { const x = Math.abs(X); return smax(smax(lump(x, y, z), -nostril(x, y, z), 0.015), -socket(x, y, z), 0.012); };
/** r = gold: the front of the muzzle, the chin, and the rim of the jaw up behind the cheek; g = cavities; b = light */
export function paint(X, y, z) {
  const x = Math.abs(X);
  const deep = ss(-0.03, -0.06, lump(x, y, z)) * (z < -0.2 && y < 0 ? 1 : 0);
  // the gold's upper edge: crisp over the nostrils, down to the corner of the mouth, soft along the cheek
  const line = curve([[0.15, -0.035], [0.25, -0.13], [0.34, -0.21], [0.5, -0.18]])(x) + 0.1 * ss(-0.3, 0.1, z);
  const soft = mix(0.008, 0.045, ss(0.17, 0.3, x));
  const low = ss(line + soft, line - soft, y);
  const rim = ss(0.05, 0.015, Math.abs(z - 0.2 - 0.25 * Math.max(0, y))) * ss(0.24, 0.12, y) * ss(0.3, 0.38, x);
  const back = ss(0.22, 0.3, z) * ss(-0.25, -0.1, y);
  // light on the forehead, on the flat of the nose, and under the eyes
  const brow = ss(0.32, 0.05, Math.hypot(x * 0.8, y - 0.3, (z + 0.47) * 0.5));
  const nose = ss(0.2, 0.17, x) * ss(-0.035, -0.02, y) * ss(0.06, 0.035, y) * ss(-0.45, -0.5, z);
  const cheek = 0.4 * ss(0.17, 0.02, Math.hypot(x - 0.33, y + 0.1, (z + 0.4) * 0.6));
  const dusk = 0.3 * ss(-0.35, 0.05, z) * ss(0.25, 0.45, x) * ss(0.5, 0.3, y) + 0.25 * ss(0.12, 0.05, Math.hypot(x - 0.2, (y - 0.03) * 0.8)) * ss(-0.3, -0.4, z);
  return [Math.max(low * (1 - back), rim), Math.max(deep, dusk), Math.max(brow, nose, cheek)];
}

// ------------------------------------------------------------------ the ink: lashes, brow dashes, lips, nostrils
/** [distance, which] of the drawn lines, laid on the clay as thin slips: 0 lash, 3 nostril */
export function inkAt(X, y, z) {
  const x = Math.abs(X);
  const l = lump(x, y, z);
  const on = Math.abs(l) - 0.006;
  const [a, b, c] = eyeSpace(x, y, z);
  const e = ring(a, b);
  const up = b / Math.hypot(a, b, 1e-6);
  // the heavy upper lash; `lines` draws the hairline under the eye
  const heavy = ss(a > 0 ? 0 : 0.15, 0.7, up);
  const lid = smax(Math.max(-0.002 - 0.036 * heavy - e, e - 0.005 - 0.026 * heavy, -c - 0.07), l - 0.007, 0.006) + (heavy < 0.04 ? 1 : 0);
  const fl = (p, q, r0) => limb(a, b, 0, [...p, 0], [...q, 0], r0, 0.002);
  const flick = smax(fl([0.11, 0.118], [0.142, 0.135], 0.022), on, 0.006) + (z > 0 ? 1 : 0);
  const nose = smax(nostril(x, y, z + 0.0) - 0.002, Math.abs(l + 0.012) - 0.006, 0.004);
  return [[Math.min(lid, flick), 0], [nose, 3]].reduce((m, d) => (d[0] < m[0] ? d : m));
}
export const ink = (x, y, z) => inkAt(x, y, z)[0];
export const inkPaint = (x, y, z) => { const k = inkAt(x, y, z)[1]; return [0, k === 3 ? 1 : 0, 0]; };

/** sweeps a fine round line of radius r along points on the clay, tapering at the ends; region r */
function sweep(line, r0, taper) {
  const N = line.length - 1;
  const M = 6;
  const position = [];
  const normal = [];
  const color = [];
  const index = [];
  const f = (x, y, z) => lump(Math.abs(x), y, z);
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
  const e = 0.004;
  for (let i = 0; i <= N; i++) {
    const p = line[i];
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(N, i + 1)]];
    const t = b.map((c, k) => c - a[k]);
    const n = unit([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]);
    const s = unit([t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]);
    const r = r0 * Math.sqrt(Math.min(1, (Math.min(i, N - i) + 0.3) / taper));
    for (let k = 0; k < M; k++) {
      const w = (k / M) * Math.PI * 2;
      const d = [0, 1, 2].map((c) => s[c] * Math.cos(w) + n[c] * Math.sin(w));
      position.push(...p.map((c, h) => c + d[h] * r + n[h] * 0.001));
      normal.push(...d);
      color.push(0, 0, 0, 255);
      if (i < N) { const q = i * M + k; const k1 = i * M + ((k + 1) % M); index.push(q, q + M, k1, k1, q + M, k1 + M); }
    }
  }
  return { position, normal, color, index };
}
/** the closed mouth, tapering into its corners, and a hairline at each eye's outer corner */
export function lines() {
  const at = (x) => {
    const y = smile(Math.abs(x));
    let z = -0.75;
    for (let i = 0; i < 90; i++) z += lump(Math.abs(x), y, z) * 0.7;
    return [x, y, z];
  };
  // even steps along the mouth, which runs steeply back where the muzzle meets the cheek
  const fine = Array.from({ length: 1501 }, (_, i) => at((i / 750 - 1) * LIP));
  const run = [0];
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(...fine[i].map((c, k) => c - fine[i - 1][k])));
  const N = 110;
  const out = [sweep(Array.from({ length: N + 1 }, (_, i) => fine[Math.max(0, run.findIndex((d) => d >= (run[1500] * i) / N - 1e-9))]), 0.0058, 8)];
  for (const side of [1, -1]) {
    const under = Array.from({ length: 49 }, (_, i) => {
      const w = mix(0.5, -0.7, i / 48);
      const [a, b] = [Math.cos(w) * EYE_R[0], Math.sin(w) * EYE_R[1]];
      const [sn, cs] = [Math.sin(EYE_OUT), Math.cos(EYE_OUT)];
      const p = (c) => [EYE[0] + a * cs + c * sn, EYE[1] + b, EYE[2] + a * sn - c * cs];
      let c = 0.15;
      for (let k = 0; k < 90; k++) c -= lump(...p(c)) * 0.7;
      const [x, y, z] = p(c - 0.002);
      return [x * side, y, z];
    });
    out.push(sweep(under, 0.003, 20));
  }
  return out;
}

/** the gold brows: a thick pad over each eye, arched outside, bearing down on the bridge; drawn with the ink */
const BROW = [[0.155, 0.17, 0, 0.037], [0.118, 0.208, 0, 0.052], [0.045, 0.228, 0, 0.062], [-0.045, 0.216, 0, 0.067], [-0.125, 0.186, 0, 0.064], [-0.185, 0.146, 0, 0.061], [-0.212, 0.122, 0, 0.055]];
const ARCH = spline(BROW, 22);
export const brow = (X, y, z) => {
  const x = Math.abs(X);
  const l = lump(x, y, z);
  const [a, b] = eyeSpace(x, y, z);
  const d = chain(a, b, 0, ARCH, 0.01);
  return smax(smax(d, l - 0.052 - 0.1 * Math.max(0, -d), 0.06), -0.03 - l, 0.01) + (z > 0 ? 1 : 0);
};
/** gold, with a bright bevel above and dark olive where it turns under towards the eye */
export const browPaint = (X, y, z, n) => {
  const [a, b] = eyeSpace(Math.abs(X), y, z);
  const v = b - curve(ARCH.map((p) => [p[0], p[1]]).reverse())(a) - 0.25 * Math.max(0, -a - 0.05);
  return [0.9 * ss(-0.01, 0.025, v) * ss(-0.1, 0.3, n[1]), 0.62 * ss(0.004, -0.04, v), 1];
};
/** in a rage the brows come down over the eyes, the inner ends most */
export const padMove = (X) => [0, mix(-0.05, 0.02, ss(0.12, 0.45, Math.abs(X))), 0];

// split in the middle of the slit, so that no bit of the upper lip goes down with the jaw
export const jaw = (y, z, x = 0) => (y < smile(Math.abs(x)) - SLOT * 0.5 * gape(Math.abs(x)) && z < -0.2 ? ss(-0.18, -0.4, z) * ss(0.27, 0.12, Math.abs(x)) : 0);
/** how far the lower lip rises to meet the upper one at rest: the chin below it stays put */
export const seal = (y, z, x = 0) => jaw(y, z, x) * ss(-0.1, -0.02, y - smile(Math.abs(x)));
export const browMove = (X, y, z) => {
  const x = Math.abs(X);
  const w = ss(0.24, 0.3, y) * ss(0.45, 0.34, y) * ss(-0.1, -0.3, z);
  return [0, w * mix(-0.05, 0.02, ss(0.12, 0.45, x)), 0];
};
export const HINGE = [-0.14, -0.15];
export const BOX = { min: [-0.56, -0.38, -0.74], max: [0.56, 0.58, 0.54] };
