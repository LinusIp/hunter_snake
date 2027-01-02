// Ember the hatchling, sculpted to coordinates measured off docs/concepts/11-evo-1-hatchling-sheet.webp.
// The head, shell and tongue are written in the sheet's own pixels (top row), with the origin at the middle of
// the skull (front view 167,144; side view 449,147), looking down -z; `K` turns them into board cells.
// Left and right are mirrored, apart from the shell.
import { chain, clamp, ellipsoid, limb, mix, smax, smin, spline, ss } from './sdf.mjs';

export const K = 0.0066;

// ------------------------------------------------------------------ head
/** A superellipsoid as a true-ish distance: its level function over its own slope. */
const level = (x, y, z) => {
  // round across the face, squarer behind
  const P_PLAN = z < 2 ? 2.2 : 2.7;
  const up = y > -18;
  const p = up ? 2.62 : 3;
  const h = ((Math.abs(x) / 102) ** P_PLAN + (Math.abs(z - 2) / (z < 2 ? 90 : 87)) ** P_PLAN) ** (1 / P_PLAN);
  const v = Math.abs(y + 18) / (up ? 103 : 62);
  return (h ** p + v ** p) ** (1 / p);
};
const skull = (x, y, z) => {
  const f = level(x, y, z);
  if (f < 0.05) return -60;
  const e = 0.5;
  const g = Math.hypot(level(x + e, y, z) - f, level(x, y + e, z) - f, level(x, y, z + e) - f) / e;
  return (f - 1) / g;
};

/**
 * the eye: a flattened ball facing 40 degrees outward (`out`; `along` runs from the nose to the temple), nearly
 * flush with the face, in a dark socket a little larger than it, at the bottom of a shallow dish
 */
const [S40, C40] = [Math.sin((40 * Math.PI) / 180), Math.cos((40 * Math.PI) / 180)];
export const EYE = { out: 68.3, along: 6.4, y: -0.5, r: [35.5, 34.6, 22] };
const eyeFrame = (x, y, z) => [x * C40 + z * S40 - EYE.along, y - EYE.y, x * S40 - z * C40 - EYE.out];
const socket = (x, y, z) => {
  const [a, b, c] = eyeFrame(x, y, z);
  return ellipsoid(a - 0.3, b - 2.8, c, 37.3, 36.8, 25);
};
/** a soft fold of brow over the eye: how far it swells */
const brow = (x, y, z) => {
  const [a, b] = eyeFrame(x, y, z);
  return z > 10 ? 0 : 2.6 * Math.exp(-(((Math.hypot(a, b) - 46) / 7.5) ** 2)) * ss(-8, 26, b) * ss(10, -12, z);
};
const dish = (x, y, z) => {
  const [a, b, c] = eyeFrame(x, y, z);
  const o = c - 8 - 60;
  return (((Math.abs(a) / 66) ** 2.4 + (Math.abs(b - 1) / (b > 1 ? 52 : 60)) ** 2.4 + (Math.abs(o) / 60) ** 2.4) ** (1 / 2.4) - 1) * 55;
};
/** the smile: height of the line between the lips, across the face */
export const smileY = (x) => -50 - 0.00997 * x * x + 9.3e-6 * x ** 4;
export const SLOT = 6;
/** how wide the jaw has come loose at x */
const loose = (x) => ss(39, 24, x);

function lump(x, y, z) {
  let d = skull(x, y, z);
  // the muzzle: a low wide bump; the jaw under it, set back
  d = smin(d, ellipsoid(x, y + 33, z + 78, 35, 19, 33), 21);
  d = smin(d, ellipsoid(x, y + 56, z + 62, 44, 20, 32), 28);
  d = smax(d, -dish(x, y, z), 14) - brow(x, y, z);
  return smax(d, -socket(x, y, z), 4);
}
const nostril = (x, y, z) => limb(x - 14, y + 30, z + 100, [1.5, 1.5, -6], [-1, -1, 8], 3.3, 2.2);
/** a slot between the lips, so that the jaw can drop; its line is drawn by the shader out to the corners */
const mouth = (x, y, z, l) => {
  const top = smileY(x);
  return Math.max(y - top, top - SLOT * loose(x) - y, -l - 26 * loose(x), x - 38, z + 50);
};
const headPx = (X, y, z) => {
  const x = Math.abs(X);
  const l = lump(x, y, z);
  let d = smax(l, -nostril(x, y, z), 2.5);
  d = smax(d, -mouth(x, y, z, l), 2);
  return d;
};
export const head = (x, y, z) => headPx(x / K, y / K, z / K) * K;
/** region weights: g = nostrils and the dark of the eye sockets, b = inside the mouth */
export function paint(X, Y, Z) {
  const [x, y, z] = [Math.abs(X) / K, Y / K, Z / K];
  const l = lump(x, y, z);
  const deep = ss(-1.5, -5, l);
  const inMouth = y < -42 ? 1 : 0;
  return [0, deep * (1 - inMouth), deep * inMouth];
}
/** how the jaw moves: 0 above the smile and outside its corners, 1 on the chin */
const jawW = (x, y, z) => (y < smileY(x) - 0.4 ? loose(x) * ss(-34, -66, z) * ss(30, 7, smileY(x) - y) : 0);
const dropW = (x, y, z) => (y < smileY(x) - 0.4 ? ss(52, 14, x) * ss(-20, -66, z) * ss(38.5, 36, x < 38.5 && y > smileY(x) - 8 ? x : 0) : 0);
/** rest: lips pressed together. morph: the jaw dropped. morph2: brows up and sockets wide */
export function jawed(m) {
  const P = m.position;
  m.morph = new Float32Array(P.length);
  m.morph2 = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [Math.abs(P[i]) / K, P[i + 1] / K, P[i + 2] / K];
    const [a, v] = eyeFrame(x, y, z);
    const b = z > 0 ? 0 : ss(34, 40, Math.hypot(a, v)) * ss(72, 44, Math.hypot(a, v)) * ss(0, 24, v);
    m.morph2.set([0, b * 6 * K, b * -1.5 * K], i);
    const d = dropW(x, y, z);
    m.morph[i + 1] = -24 * K * d;
    m.morph[i + 2] = 7 * K * d;
    P[i + 1] += SLOT * 1.02 * K * jawW(x, y, z);
  }
  return m;
}
export const BOX = { min: [-0.72, -0.62, -0.76], max: [0.72, 0.64, 0.64] };

// ------------------------------------------------------------------ tongue: two lobes, side by side out of the smile
const LOBE = spline([[4.6, -48, -72, 4.2], [4.9, -50.5, -88, 4.4], [4.9, -54.5, -98, 4.6], [5, -60, -103.5, 4.5], [5.3, -65.5, -106.5, 3.5], [5.5, -69, -108, 2.2]], 20);
export const tongue = (X, Y, Z) => {
  const [x, y, z] = [X / K, Y / K, Z / K];
  const one = (s) => {
    let d = 1e9;
    for (let i = 1; i < LOBE.length; i++) d = Math.min(d, limb(x * s * 0.95 + 0.7, y, z, LOBE[i - 1], LOBE[i], LOBE[i - 1][3], LOBE[i][3]));
    return d;
  };
  return smin(one(1), one(-1), 1.6) * K;
};
export const TONGUE_BOX = { min: [-0.12, -0.56, -0.8], max: [0.12, -0.26, -0.42] };

// ------------------------------------------------------------------ the eggshell: a cracked cap about its own middle
// azimuth (0 = forward, + = towards -x, the side it leans to) and height of each tooth and notch of the rim, in degrees
const RIM = [[-65, 48], [-51, 53], [-37, 38], [-10, 44], [6, 15], [32, 20], [48, -9], [69, 1], [92, -19], [112, -9], [136, -20], [158, -4], [182, -3], [202, 16], [224, 20], [246, 40], [268, 43], [282, 54], [295, 48]];
export const SHELL_R = [67, 75, 73];
/** built ring by ring from the crown to the rim: outside, a small bevel, the broken edge, inside */
export function shell(thick = 5.2) {
  const az = [];
  for (let i = 1; i < RIM.length; i++) {
    const n = Math.max(3, Math.round((RIM[i][0] - RIM[i - 1][0]) / 3.2));
    for (let j = 0; j < n; j++) az.push([mix(RIM[i - 1][0], RIM[i][0], j / n), mix(RIM[i - 1][1], RIM[i][1], j / n)]);
  }
  const R = Math.PI / 180;
  // the crown of the cap leans with the rim, so the rings run evenly to it
  const A = [Math.sin(95 * R) * Math.sin(36 * R), Math.cos(36 * R), -Math.cos(95 * R) * Math.sin(36 * R)];
  const rings = [];
  const M = 16;
  const at = (dir, t) => dir.map((c, k) => c * (SHELL_R[k] - t));
  const dirs = az.map(([a, e]) => [Math.sin(a * R) * Math.cos(e * R), Math.sin(e * R), -Math.cos(a * R) * Math.cos(e * R)]);
  const slerp = (b, t) => {
    const o = Math.acos(clamp(A[0] * b[0] + A[1] * b[1] + A[2] * b[2], -1, 1));
    return A.map((c, k) => (Math.sin((1 - t) * o) * c + Math.sin(t * o) * b[k]) / Math.sin(o));
  };
  const B = 1.1; // bevel
  for (let i = 1; i <= M; i++) rings.push(dirs.map((d) => at(slerp(d, (i / M) * 0.985), 0)));
  rings.push(dirs.map((d) => at(d, B)));
  rings.push(dirs.map((d) => at(d, thick - B)));
  rings.push(dirs.map((d) => at(slerp(d, 0.985), thick)));
  for (let i = M - 2; i >= 2; i -= 3) rings.push(dirs.map((d) => at(slerp(d, (i / M) * 0.985), thick)));
  const pos = [at(A, 0)];
  for (const r of rings) pos.push(...r);
  pos.push(at(A, thick));
  const n = dirs.length;
  const index = [];
  const v = (r, j) => 1 + r * n + (j % n);
  for (let j = 0; j < n; j++) {
    index.push(0, v(0, j), v(0, j + 1));
    for (let r = 0; r < rings.length - 1; r++) index.push(v(r, j), v(r + 1, j), v(r + 1, j + 1), v(r, j), v(r + 1, j + 1), v(r, j + 1));
    index.push(pos.length - 1, v(rings.length - 1, j + 1), v(rings.length - 1, j));
  }
  // -x is the side it leans to
  const position = new Float32Array(pos.flatMap(([x, y, z]) => [-x * K, y * K, z * K]));
  const normal = new Float32Array(position.length);
  const sub = (a, b) => [0, 1, 2].map((k) => position[a * 3 + k] - position[b * 3 + k]);
  const tri = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    const [u, w] = [sub(b, a), sub(c, a)];
    const N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    tri.push(a, b, c);
    for (const q of [a, b, c]) for (let k = 0; k < 3; k++) normal[q * 3 + k] += N[k];
  }
  for (let i = 0; i < normal.length; i += 3) {
    const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1;
    for (let k = 0; k < 3; k++) normal[i + k] /= l;
  }
  const color = new Uint8Array((position.length / 3) * 4).fill(255);
  for (let i = 0; i < position.length / 3; i++) color.set([0, 0, 0, i > n * (M + 2) ? 120 : 255], i * 4);
  return { position, normal, color, index: new Uint32Array(tri) };
}

// ------------------------------------------------------------------ body: unit blocks, 1 long (z), belly down
const pillow = (x, y, z, hx, hy, hz, p) => {
  const u = (Math.abs(x) / hx) ** p + (Math.abs(y) / hy) ** p + (Math.abs(z) / hz) ** p;
  return (u ** (1 / p) - 1) * Math.min(hx, hy, hz) * 0.9;
};
/**
 * The green block, and the cream slab pressed into its underside, each meshed on its own so the seam between them
 * is a clean crease. The slab runs from flank to flank, or (`inset`) leaves green on both sides of it.
 */
export const green = (x, y, z) => pillow(x, y, z, 0.5, 0.5, 0.5, 4.8);
export const slab = (x, y, z) => pillow(x, y + 0.315, z, 0.516, 0.202, 0.455, 4.6);
export const slabInset = (x, y, z) => pillow(x, y + 0.25, z, 0.34, 0.295, 0.47, 4);
/** joins the two; the shade in the seam between them is drawn by the shader (EmberSnake.tsx) */
export function clad(g, s) {
  const n = g.position.length / 3;
  const join = (k, T) => { const o = new T(g[k].length + s[k].length); o.set(g[k]); o.set(s[k], g[k].length); return o; };
  const m = { position: join('position', Float32Array), normal: join('normal', Float32Array), color: join('color', Uint8Array), index: join('index', Uint32Array) };
  for (let i = g.index.length; i < m.index.length; i++) m.index[i] += n;
  for (let i = 0; i < m.color.length / 4; i++) m.color.set([i < n ? 0 : 255, 0, 0, 255], i * 4);
  return m;
}
export const BLOCK_BOX = { min: [-0.62, -0.62, -0.58], max: [0.62, 0.58, 0.58] };

/** the tail: the same block, pinched towards its end, the belly rising */
const pinch = (f) => (x, y, z) => {
  const t = clamp(z + 0.5);
  const kx = mix(1, 0.62, t);
  const top = mix(0.5, 0.4, t);
  const bot = mix(-0.5, -0.27, t);
  return f(x / kx, (y - (top + bot) / 2) / (top - bot), z);
};
export const tailGreen = pinch((x, y, z) => green(x, y, z) * 0.7);
export const tailSlab = pinch((x, y, z) => slab(x, y, z) * 0.7);
