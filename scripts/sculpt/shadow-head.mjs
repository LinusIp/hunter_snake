// The shadow dragon's head, measured off its shop card (docs/concepts/09-shop-screen-v2.webp, third in the top row):
// the phoenix's build with a shorter skull, heavy slanted brows, a stepped muzzle with a flat nose, a mouth whose
// corners hook down, and small bat ears.
import { chain, clamp, ellipsoid, limb, mix, roundBox, smax, smin, spline, ss } from './sdf.mjs';

export const SLOT = 0.042;
export const EYE = [0.338, 0.1, -0.312];
export const EYE_OUT = 0.55;
export const EYE_R = [0.146, 0.161];
const [SN, CS] = [Math.sin(EYE_OUT), Math.cos(EYE_OUT)];

/** the mouth from the front: flat under the nose, up over the cheek, then a small hook down at the corner */
const LINE = [[-0.1, -0.24], [0, -0.233], [0.1, -0.24], [0.17, -0.233], [0.225, -0.21], [0.265, -0.176], [0.292, -0.157], [0.316, -0.157], [0.336, -0.172], [0.348, -0.196], [0.354, -0.22]];
const smile = (x) => {
  const i = clamp(LINE.findIndex((k) => x < k[0]) - 1, 1, LINE.length - 2);
  const at = (j) => LINE[clamp(j, 0, LINE.length - 1)];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const w = c[0] - b[0] || 1;
  const t = clamp((x - b[0]) / w);
  const m0 = ((c[1] - a[1]) / (c[0] - a[0] || 1)) * w;
  const m1 = ((d[1] - b[1]) / (d[0] - b[0] || 1)) * w;
  return (2 * t ** 3 - 3 * t * t + 1) * b[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * c[1] + (t ** 3 - t * t) * m1;
};
const LIP = 0.35;

/** a point in the eye's own axes: across (outward), up, and out of the head; and back again */
const eyeSpace = (x, y, z) => { const dx = x - EYE[0]; const dz = z - EYE[2]; return [dx * CS + dz * SN, y - EYE[1], dx * SN - dz * CS]; };
const fromEye = (a, b, c) => [EYE[0] + a * CS + c * SN, EYE[1] + b, EYE[2] + a * SN - c * CS];

/** the skull and muzzle, before brows, ears, eyes and mouth */
function bare(x, y, z) {
  const back = ss(-0.3, 0.25, z);
  const wide = mix(1, 0.92, ss(0, -0.5, z)) * mix(1, mix(1.03, 0.86, back), ss(0.05, 0.5, y)) * mix(1, 0.9, ss(0, -0.3, y));
  let d = roundBox(x / wide, y - 0.095 + 0.05 * ss(-0.05, -0.45, z) * ss(0.2, 0.45, y), z + 0.09 + 0.05 * ss(0, -0.3, y) * back, 0.475, 0.37, 0.375, mix(0.21, 0.17, ss(0.1, 0.35, y)));
  // cheeks: full under the eyes, drawn in towards the throat
  d = smin(d, ellipsoid(x - 0.3, y + 0.09, z + 0.25, 0.165, 0.15, 0.18), 0.2);
  // the nape: on the board it reaches back into the first block of the body
  d = smin(d, roundBox(x, y + 0.075, z - 0.2, 0.28, 0.19, 0.3, 0.17), 0.2);
  const [a, b, c] = eyeSpace(x, y, z);
  d = smax(d, c - 0.3 * Math.max(0, Math.hypot(a, b * 0.9) - 0.16), 0.05);
  // the bridge: a broad flat plane from the forehead to the step above the nose
  d = smin(d, roundBox(x, y - 0.16, z + 0.355 - 0.24 * (y - 0.27), mix(0.126, 0.18, ss(0.05, 0.35, y)), 0.24, 0.135, 0.035), mix(0.04, 0.12, ss(0.12, 0.34, y)));
  // the nose: a block whose top slopes down to a clean front edge, and whose front falls back to the chin
  const slope = 0.46 * clamp(-0.5 - z, -0.1, 0.25);
  const hw = mix(0.182, 0.158, ss(-0.08, -0.28, y)) * (1 - 0.2 * ss(-0.58, -0.7, z) ** 2);
  d = smin(d, roundBox(x * (0.2 / hw), y + 0.152 + slope * ss(-0.22, -0.05, y), z + 0.44 - 0.28 * Math.max(0, -0.14 - y), 0.2, 0.158, 0.24, mix(0.034, 0.075, ss(-0.16, -0.26, y))), 0.045);
  d = smin(d, ellipsoid(x - 0.135, y + 0.2, z + 0.56, 0.105, 0.085, 0.12), 0.05); // the lips swell out under the nostrils
  return smin(d, ellipsoid(x - 0.222, y + 0.15, z + 0.42, 0.135, 0.115, 0.135), 0.13);
}
/** out along the eye's gaze from (a, b), to the clay */
const onFace = (a, b, lift) => {
  let c = 0.3;
  for (let i = 0; i < 80; i++) c -= bare(...fromEye(a, b, c)) * 0.7;
  return fromEye(a, b, c + lift);
};
/** the brow, outer end to inner: [across, up, lift off the clay, half its height] in the eye's axes */
const BROW = spline([[0.155, 0.185, -0.085, 0.025], [0.11, 0.216, -0.03, 0.05], [0.035, 0.234, 0.02, 0.076], [-0.055, 0.213, 0.034, 0.08], [-0.145, 0.158, 0.028, 0.066], [-0.238, 0.097, 0.004, 0.045]].map(([a, b, l, r]) => [a, b, eyeSpace(...onFace(a, b, l))[2], r]), 18);
/** how far from the brow's line a point lies, less its half height; and how far in front of its middle */
const browSpace = (x, y, z) => {
  const [a, b, c] = eyeSpace(x, y, z);
  if (Math.abs(a) > 0.5 || b < -0.1 || b > 0.5) return [0.15, 0, 0, 0];
  let m = [1e9, 0, 0, 0];
  let near = 1e9;
  for (let i = 1; i < BROW.length; i++) {
    const [p, q] = [BROW[i - 1], BROW[i]];
    const [u, v] = [q[0] - p[0], q[1] - p[1]];
    const t = clamp(((a - p[0]) * u + (b - p[1]) * v) / (u * u + v * v));
    const [e, f] = [a - p[0] - u * t, b - p[1] - v * t];
    const d = Math.hypot(e, f);
    if (d < near) { near = d; m = [d - mix(p[3], q[3], t), c - mix(p[2], q[2], t), f, (i - 1 + t) / (BROW.length - 1)]; }
  }
  return m;
};
/** a clay slab: a steep face over the eye, and a top that melts into the forehead */
const brow = (x, y, z) => {
  const [d, c] = browSpace(x, y, z);
  const r = 0.026;
  const [e, f] = [d + r, Math.abs(c) - 0.05 + r];
  return (Math.hypot(Math.max(e, 0), Math.max(f, 0)) + Math.min(Math.max(e, f), 0) - r) * 0.9;
};

/** the ear: a cupped leaf out to the side, its tip a little up; its inside faces forward */
const EAR = { at: [0.4, 0.2, 0.06], turn: 0.3 };
const earSpace = (x, y, z) => {
  const dx = x - EAR.at[0]; const dy = y - EAR.at[1]; const dz = z - EAR.at[2];
  const c = Math.cos(EAR.turn); const s = Math.sin(EAR.turn);
  const u = (dx * c + dy * s) * 1.1; const v = (-dx * s + dy * c) * 1.06;
  // swept back as it goes out
  return [u, v, dz - 0.35 * u];
};
/** its middle line curls up towards the tip; the lower edge waves */
const earMid = (u) => 0.1 * clamp(u / 0.42) ** 2;
const earRim = (u) => 0.13 * Math.sqrt(clamp((u + 0.08) / 0.16)) * clamp((0.45 - u) / 0.3) ** 0.52 + 0.006;
const torn = (u) => 0.006 * ss(0.05, 0.12, u) * ss(0.42, 0.34, u) * Math.sin(u * 46 + 1) + 0.055 * ss(0.1, 0.26, u) * ss(0.43, 0.34, u);
/** how far outside the ear's outline (u, v) lies */
const earEdge = (u, v) => { const d = v - earMid(u); return d > 0 ? d - earRim(u) : -d - earRim(u) * 1.08 - torn(u); };
/** its upper edge is rolled over towards the viewer, broadest at the root: how far above the roll's lip (u, v) lies */
const earRoll = (u, v) => v - earMid(u) - earRim(u) + 0.155 * ss(0.42, 0.12, u);
const ear = (x, y, z) => {
  const [u, v, w] = earSpace(x, y, z);
  if (u < -0.15 || u > 0.6 || Math.abs(v) > 0.45) return 0.1;
  const roll = ss(-0.02, 0.022, earRoll(u, v)) * ss(0.42, 0.32, u);
  const dish = mix(0.07 * (1 - clamp(Math.abs(v - earMid(u)) / 0.16) ** 2) * ss(-0.02, 0.12, u) * ss(0.47, 0.28, u), -0.012 - 0.5 * Math.max(0, earRoll(u, v)) * ss(0.4, 0.2, u), 0.85 * roll);
  const side = Math.max(earEdge(u, v), u - 0.43, -u - 0.1);
  const t = Math.abs(w - dish) - mix(0.03, 0.012, ss(0, 0.4, u)) - 0.012 * roll;
  return (Math.min(Math.max(side + 0.02, t + 0.02), 0) + Math.hypot(Math.max(side + 0.02, 0), Math.max(t + 0.02, 0)) - 0.02) * 0.38;
};
/** a small dark tuft between the ear and the horn */
const fold = (x, y, z) => { const [u, v, w] = earSpace(x, y, z); const [a, b] = [(u - 0.02) * 0.93 + (v - 0.17) * 0.37, (v - 0.17) * 0.93 - (u - 0.02) * 0.37]; return ellipsoid(a, b + 1.6 * Math.max(0, a) ** 2, w - 0.07, 0.12, 0.05 * (1 - 0.4 * clamp(a / 0.15)), 0.03); };
const browed = (x, y, z) => {
  const [, , v, t] = browSpace(x, y, z);
  return smin(bare(x, y, z), brow(x, y, z), 0.016 + 0.05 * ss(0, 0.07, v) + 0.11 * ss(0.34, 0, t) * ss(-0.05, 0.02, v));
};
/** the block before the eyes, mouth and nostrils are cut */
const lump = (x, y, z) => smin(browed(x, y, z), x > 0.3 ? smin(ear(x, y, z), fold(x, y, z), 0.01) : 1, 0.03);

const ring = (a, b) => (Math.hypot(a / EYE_R[0], b / EYE_R[1]) - 1) * 0.16;
const socket = (x, y, z) => { const [a, b, c] = eyeSpace(x, y, z); return Math.max(ring(a, b), -c - 0.09); };
const gape = (x) => ss(0.29, 0.05, x);
const mouth = (x, y, z, l) => Math.max(Math.abs(y - smile(x) + SLOT * 0.5 * gape(x)) - SLOT * 0.5 * gape(x), x - 0.29, z + 0.25, -l - mix(0.03, 0.2, gape(x)));
/** a nostril's own axes: it leans outward as it rises */
const nostril = (x, y, z) => ellipsoid((x - 0.12) * 0.8 - (y + 0.135) * 0.6, (y + 0.135) * 0.8 + (x - 0.12) * 0.6, z + 0.67, 0.028, 0.042, 0.075);
/** the corner of the mouth is pressed in with a thumbnail */
const crease = (x, y, z) => limb(x, y, z, [0.315, -0.158, -0.43], [0.342, -0.196, -0.385], 0.008, 0.003);
const cuts = (l, x, y, z) => smax(smax(l, -nostril(x, y, z), 0.02), -crease(x, y, z), 0.02);
export function head(X, y, z) {
  const x = Math.abs(X);
  const l = lump(x, y, z);
  const d = smax(smax(cuts(l, x, y, z), -mouth(x, y, z, l), 0.02), -socket(x, y, z), 0.012);
  // the brow hangs over the top of the eye, clear of the lens and its lid
  return z < 0 && y > 0 ? smin(d, smax(brow(x, y, z), 0.022 - eyeSpace(x, y, z)[2], 0.01), 0.006) : d;
}
/** r = the violet-grey lower face and the ears' insides, g = cavities, b = where the light pools */
export function paint(X, y, z) {
  const x = Math.abs(X);
  const deep = Math.max(ss(-0.03, -0.06, lump(x, y, z)) * (z < -0.2 && y < 0 ? 1 : 0), 0.9 * ss(0.012, -0.01, nostril(x, y, z)));
  // the edge of the eye's opening, in the lid's shade
  const rim = z < 0 && y > -0.15 ? 0.9 * ss(0.014, 0.002, socket(x, y, z)) : 0;
  const low = 0.27 * ss(0.02, -0.28, y);
  const b = brow(x, y, z);
  const ridge = ss(0.03, 0.004, b);
  // light along the edge where the brow's front turns into its top
  const [bd, bc, bv, bt] = browSpace(x, y, z);
  const crown = bc > 0 && bv > 0 ? 0.8 * ss(0.034, 0.004, Math.abs(bd + 0.014)) * ss(0.25, 0.8, bt) * ss(0.02, 0.005, b) : 0;
  const [u, v, w] = earSpace(x, y, z);
  // violet strands in the hollow of the ear, under the shade of its rolled edge; the roll itself is paler
  const roll = earRoll(u, v);
  const near = x > 0.36 && u > -0.02 ? ss(0.03, 0.008, ear(x, y, z)) * ss(0, 0.06, u) : 0;
  const strand = 0.6 + 0.4 * Math.sin((v - earMid(u)) * 80 - u * 20);
  const inEar = near ? near * ss(0.1, 0.07, w) * ss(0.05, 0.16, u) * ss(0.42, 0.36, u) * ss(-0.01, -0.04, earEdge(u, v)) * ss(-0.012, -0.05, roll) * strand : 0;
  const lap = near ? near * ss(0.08, 0.05, w) * 0.85 * ss(0.022, 0.0, Math.abs(roll + 0.016)) * ss(0.38, 0.28, u) : 0;
  const fore = near ? near * ss(0.05, 0.02, w) * 0.4 * ss(0.01, 0.04, roll) * ss(0.02, 0.1, u) * ss(0.3, 0.2, u) : 0;
  const lit = Math.max(ss(0.3, 0.05, Math.hypot(x * 0.9, y - 0.25, (z + 0.47) * 0.5)) * 0.3, z < -0.5 ? 0.85 * ss(0.03, 0.004, Math.abs(y + 0.085)) * ss(0.195, 0.16, x) * ss(-0.62, -0.66, z) : 0, z < -0.5 ? 0.2 * ss(0.05, 0.003, Math.abs(y - 0.0)) * ss(0.17, 0.13, x) : 0) * (1 - ridge);
  return [Math.max(low, inEar), Math.max(deep, lap, rim, 0.16 * ridge * (1 - crown)), Math.max(lit, crown, fore)];
}

// ------------------------------------------------------------------ the ink: upper lids and the mouth
export function inkAt(X, y, z) {
  const x = Math.abs(X);
  const l = bare(x, y, z); // behind the brow
  const [a, b, c] = eyeSpace(x, y, z);
  const e = ring(a, b);
  const up = b / Math.hypot(a, b, 1e-6);
  const heavy = ss(a > 0 ? 0.1 : -0.3, 0.6, up) * (1 - 0.95 * ss(0.02, 0.12, a));
  return smax(Math.max(-0.003 - 0.05 * heavy - e, e - 0.012 * heavy, -c - 0.07, c - 0.017), l - 0.008 + 0.022 * ss(0.05, 0.12, a), 0.006) + (heavy < 0.03 ? 1 : 0);
}
export const ink = (x, y, z) => inkAt(x, y, z);
export const inkPaint = () => [0, 0, 0];

/** sweeps a fine round line of radius r along points on the clay, tapering at the ends; region r */
function sweep(line, r0, taper) {
  const N = line.length - 1;
  const M = 6;
  const [position, normal, color, index] = [[], [], [], []];
  const f = (x, y, z) => lump(Math.abs(x), y, z);
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
  const e = 0.004;
  for (let i = 0; i <= N; i++) {
    const p = line[i];
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(N, i + 1)]];
    const t = b.map((c, k) => c - a[k]);
    const n = unit([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]);
    const s = unit([t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]);
    const r = (typeof r0 === 'function' ? r0(i / N) : r0) * Math.sqrt(Math.min(1, (Math.min(i, N - i) + 0.3) / taper));
    for (let k = 0; k < M; k++) {
      const w = (k / M) * Math.PI * 2;
      const d = [0, 1, 2].map((c) => s[c] * Math.cos(w) + n[c] * Math.sin(w));
      position.push(...p.map((c, h) => c + d[h] * r + n[h] * 0.001));
      normal.push(...d);
      color.push(255, 0, 0, 255);
      if (i < N) { const q = i * M + k; const k1 = i * M + ((k + 1) % M); index.push(q, q + M, k1, k1, q + M, k1 + M); }
    }
  }
  return { position, normal, color, index };
}
/** the closed mouth, heaviest in its hooked corners, and a fine rim under each eye */
export function lines() {
  const at = (x) => {
    const y = smile(Math.abs(x));
    let z = -0.85;
    for (let i = 0; i < 110; i++) z += lump(Math.abs(x), y, z) * 0.6;
    return [x, y, z];
  };
  const fine = Array.from({ length: 1501 }, (_, i) => at((i / 750 - 1) * LIP));
  const run = [0];
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(...fine[i].map((c, k) => c - fine[i - 1][k])));
  const N = 120;
  const out = [sweep(Array.from({ length: N + 1 }, (_, i) => fine[Math.max(0, run.findIndex((d) => d >= (run[1500] * i) / N - 1e-9))]), (t) => mix(0.0032, 0.0085, ss(0.15, 0.42, Math.abs(t - 0.5))), 5)];
  for (const side of [1, -1]) {
    out.push(sweep(Array.from({ length: 49 }, (_, i) => {
      const w = mix(-0.5, -Math.PI - 0.1, i / 48); // not round the outer corner: the clay falls away there, and it would hang in the air
      const [a, b] = [Math.cos(w) * EYE_R[0], Math.sin(w) * EYE_R[1]];
      let c = 0.15;
      for (let k = 0; k < 90; k++) c -= lump(...fromEye(a, b, c)) * 0.7;
      const [x, y, z] = fromEye(a, b, c - 0.002);
      return [x * side, y, z];
    }), 0.0042, 14));
  }
  return out;
}

/** split in the middle of the slit, so that no vertex of the upper lip goes down with the jaw */
export const jaw = (y, z, x = 0) => (y < smile(Math.abs(x)) - SLOT * 0.5 * gape(Math.abs(x)) && z < -0.2 ? ss(-0.18, -0.4, z) * gape(Math.abs(x)) : 0);
export const seal = (y, z, x = 0) => jaw(y, z, x) * ss(-0.1, -0.02, y - smile(Math.abs(x)));
/** the brows press down towards the nose, and lift when it is glad */
export const browMove = (X, y, z) => {
  const x = Math.abs(X);
  const w = ss(0.2, 0.26, y + 0.35 * (x < 0.3 ? 0.3 - x : 0)) * ss(0.45, 0.36, y) * ss(-0.1, -0.3, z) * ss(0.06, 0.14, x);
  return [0, w * mix(-0.035, 0.015, ss(0.12, 0.45, x)), 0];
};
export const HINGE = [-0.14, -0.15];
export const BOX = { min: [-0.9, -0.38, -0.8], max: [0.9, 0.58, 0.56] };
