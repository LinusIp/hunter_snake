// The Crimson head, sculpted to coordinates measured off docs/concepts/dragon-parts (front and side crops):
// 1 unit = one grid cell, looking down -z, nose at z = -1.06, back of the skull at z = 0.5.
import { chain, curve, ellipsoid, limb, mix, roundBox, smax, smin, spline, ss } from './sdf.mjs';

const mouthY = curve([[-1.06, -0.385], [-0.95, -0.395], [-0.86, -0.405], [-0.7, -0.375], [-0.47, -0.335], [-0.29, -0.29], [-0.2, -0.235], [-0.155, -0.165]]);
export const SLOT = 0.04;
const EYE = [0.36, 0.09, -0.275];
const EYE_R = [0.165, 0.18, 0.165];
const brow = spline([[0.15, 0.215, -0.525, 0.088], [0.285, 0.305, -0.47, 0.1], [0.415, 0.385, -0.32, 0.096], [0.49, 0.375, -0.15, 0.08], [0.525, 0.26, -0.075, 0.055], [0.545, 0.08, -0.06, 0.03]], 26);
const snoutTop = curve([[-1.06, -0.05], [-0.95, -0.025], [-0.8, -0.03], [-0.6, 0.03], [-0.42, 0.1], [-0.2, 0.2]]);
const snoutBot = curve([[-1.06, -0.4], [-0.95, -0.465], [-0.85, -0.495], [-0.6, -0.455], [-0.3, -0.375], [-0.1, -0.33]]);
const snoutHalf = curve([[-1.06, 0.33], [-0.93, 0.35], [-0.72, 0.325], [-0.5, 0.36], [-0.25, 0.5]]);

/** the head as one closed lump of clay: no mouth, no nostrils */
function lump(x, y, z) {
  // skull: widest at the cheeks, narrowing to the crown and chin; the face angles back from the muzzle
  const face = mix(0.64, 0.84, ss(-0.05, -0.3, y));
  const wide = mix(1, 0.76, ss(0.05, 0.5, y)) * mix(1, 0.86, ss(-0.2, -0.42, y)) * mix(1, face, ss(0.16, -0.46, z)) * mix(1, 0.93, ss(0.22, 0.52, z));
  let d = roundBox(x / wide, y - 0.085, z - 0.045, 0.69, 0.425, 0.46, 0.13);
  d = smax(d, 0.97 * y + 0.25 * z - 0.462, 0.08); // the crown falls away gently behind the brow
  d = smax(d, 0.707 * (y + z) - 0.445, 0.08); // then steeply down the back
  d = smax(d, 0.42 * x + 0.9 * y - 0.66, 0.14);
  // the forehead is full behind the brow
  d = smin(d, roundBox(x, y - 0.24, z + 0.17, 0.44, 0.2, 0.3, 0.14), 0.08);
  // muzzle: narrow along the bridge between the eyes, full at the nose
  const top = snoutTop(z);
  const bot = snoutBot(z);
  const bridge = mix(1, 0.6, ss(-0.34, 0.08, y) * ss(-0.92, -0.55, z));
  const hw = snoutHalf(z) * bridge * mix(1, 0.94, ss(-0.25, -0.5, y));
  d = smin(d, roundBox(x * (0.35 / hw), y - (top + bot) / 2, z + 0.63, 0.35, (top - bot) / 2, 0.43, 0.14), 0.13);
  d = smin(d, ellipsoid(x - 0.2, y + 0.155, z + 0.955, 0.135, 0.125, 0.105), 0.08); // nostril rims
  // the chin sits back from the nose
  d = smax(d, -(z + 0.94) - mix(0.2, 0, ss(-0.35, -0.42, y)), 0.05);
  // a hollow that the eyeball stands in, open to the front and the side
  d = smax(d, -ellipsoid(x - 0.455, y - 0.06, z + 0.36, 0.17, 0.175, 0.17), 0.07);
  // the heavy furrowed brow, running round behind the eye
  return smin(d, chain(x, y, z, brow, 0.02), 0.05);
}
const nostril = (x, y, z) => limb(x - 0.2, y + 0.165, z + 1.05, [0.018, 0.03, 0], [-0.016, -0.03, 0.005], 0.042, 0.034);
/** the slot between the lips: a crease at the smile's corner, opening deep into the mouth further forward */
const mouth = (x, y, z, l) => {
  const o = ss(-0.15, -0.3, z);
  return Math.max(Math.abs(y - mouthY(z)) - SLOT * (0.3 + 0.7 * o) * 0.5, z + 0.155, -l - mix(0.03, 0.3, ss(-0.2, -0.45, z)));
};

export function head(X, y, z) {
  const x = Math.abs(X);
  const l = lump(x, y, z);
  let d = smax(l, -nostril(x, y, z), 0.05);
  d = smax(d, -mouth(x, y, z, l), 0.04);
  return d;
}
/** region weights: r = underside colour, g = cavity (nostrils, mouth, the shadow line of the upper lid) */
export function paint(X, y, z) {
  const x = Math.abs(X);
  const deep = ss(-0.012, -0.055, lump(x, y, z));
  const e = ellipsoid(x - EYE[0], y - EYE[1], z - EYE[2], ...EYE_R);
  const lid = ss(0.04, 0.012, Math.abs(e)) * ss(0.1, 0.17, y) * 0.8;
  return [0, Math.max(deep, lid), 0];
}
/** how the jaw moves: 0 above the mouth and behind its corner, 1 on the chin */
export const jaw = (y, z) => (y < mouthY(z) ? ss(-0.1, -0.34, z) : 0);
/** the brow as a morph: +1 = furious (inner ends down, outer up), -1 = worried or surprised */
export const browMove = (X, y, z) => {
  const x = Math.abs(X);
  const d = chain(x, y, z, brow, 0.02);
  const w = ss(0.07, 0.0, d) * ss(0.16, 0.3, y + 0.35 * ss(0.5, 0.15, x) * 0.3);
  return [0, w * mix(-0.055, 0.03, ss(0.15, 0.5, x)), w * ss(0.5, 0.15, x) * -0.012];
};
export const BOX = { min: [-0.75, -0.56, -1.12], max: [0.75, 0.58, 0.56] };
export const HINGE = [-0.2, -0.14];

// ---------------------------------------------------------------- horns (the right one; mirrored in the game)
const HORN = spline([[0.26, 0.36, -0.08, 0.175], [0.325, 0.535, 0.07, 0.168], [0.4, 0.655, 0.29, 0.134], [0.425, 0.74, 0.54, 0.098], [0.395, 0.89, 0.77, 0.055], [0.375, 1.03, 0.94, 0.022]], 30);
const RINGS = [0.2, 0.34, 0.47, 0.6, 0.73];
/** distance to the horn, and how far along it the nearest point lies */
function along(x, y, z, H) {
  let d = 1e9;
  let u = 0;
  let sum = 0;
  for (let i = 1; i < H.length; i++) {
    const a = H[i - 1];
    const b = H[i];
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
    const e = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - mix(a[3], b[3], t);
    d = Math.min(d, e);
    const w = Math.exp(-e / 0.012); // a soft nearest point, so the rings run clean across the joints
    u += (w * (i - 1 + t)) / (H.length - 1);
    sum += w;
  }
  return [d, sum > 1e-30 ? u / sum : 0.5];
}
export function horn(x, y, z) {
  const [d, u] = along(x, y, z, HORN);
  // each ring swells a little, then steps in to the next
  let g = 0;
  for (const r of RINGS) g += 0.014 * Math.exp(-(((u - r) / 0.012) ** 2)) - 0.007 * Math.exp(-(((u - r + 0.045) / 0.035) ** 2));
  return d + g * (1 - u * 0.5);
}
export function hornPaint(x, y, z) {
  const [, u] = along(x, y, z, HORN);
  let g = 0;
  for (const r of RINGS) g = Math.max(g, Math.exp(-(((u - r) / 0.013) ** 2)));
  return [ss(0.42, 0.12, u), g * 0.45, ss(0.55, 0.95, u)];
}
export const HORN_BOX = { min: [0.06, 0.18, -0.24], max: [0.62, 1.1, 1.0] };
