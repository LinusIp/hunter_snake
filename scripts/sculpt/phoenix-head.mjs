// The softer baby-dragon head of docs/concepts/03-phoenix.webp, shared by Phoenix, Shadow, Sakura and Jade:
// a rounded block with a short muzzle, a small smile across the front, and big upright eyes.
import { clamp, curve, ellipsoid, limb, mix, roundBox, smax, smin, ss } from './sdf.mjs';

export const SLOT = 0.03;
export const EYE = [0.385, 0.1, -0.335];
export const EYE_R = [0.175, 0.225, 0.17];
/** the smile, seen from the front: it dips in the middle, and turns up at the corners */
const smile = curve([[0, -0.285], [0.1, -0.292], [0.22, -0.262], [0.34, -0.19], [0.4, -0.13]]);

function lump(x, y, z) {
  const wide = mix(1, 0.86, ss(0.1, 0.55, y)) * mix(1, 0.84, ss(-0.15, -0.42, y)) * mix(1, 0.86, ss(0.05, -0.5, z)) * mix(1, 0.93, ss(0.2, 0.5, z));
  let d = roundBox(x / wide, y - 0.1, z - 0.02, 0.665, 0.49, 0.5, 0.25);
  // a short soft muzzle, wider than tall
  const hw = mix(0.44, 0.36, ss(-0.4, -0.78, z));
  d = smin(d, roundBox(x * (0.4 / hw), y + 0.2, z + 0.47, 0.4, 0.185, 0.31, 0.16), 0.22);
  // full cheeks under the eyes, a soft ridge over them
  d = smin(d, ellipsoid(x - 0.44, y + 0.17, z + 0.2, 0.2, 0.17, 0.25), 0.16);
  d = smax(d, -ellipsoid(x - 0.44, y - 0.1, z + 0.46, 0.17, 0.2, 0.15), 0.09);
  d = smin(d, limb(x, y, z, [0.22, 0.335, -0.43], [0.5, 0.33, -0.3], 0.05, 0.05), 0.12);
  return d;
}
const mouth = (x, y, z, l) => Math.max(Math.abs(y - smile(x)) - SLOT * 0.5 * (1 - 0.6 * ss(0.25, 0.4, x)), x - 0.385, z + 0.3, -l - mix(0.22, 0.02, ss(0.15, 0.38, x)));
const nostril = (x, y, z) => ellipsoid(x - 0.1, y + 0.095 + (x - 0.1) * 0.5, z + 0.755, 0.034, 0.02, 0.05);
export function head(X, y, z) {
  const x = Math.abs(X);
  const l = lump(x, y, z);
  return smax(smax(l, -nostril(x, y, z), 0.025), -mouth(x, y, z, l), 0.03);
}
/** r = the pale lower face, g = cavities and the lash line, b = the markings (small brow dashes) */
export function paint(X, y, z) {
  const x = Math.abs(X);
  const deep = ss(-0.01, -0.045, lump(x, y, z));
  const e = ellipsoid(x - EYE[0], y - EYE[1], z - EYE[2], ...EYE_R);
  const lash = ss(0.045, 0.012, Math.abs(e)) * ss(0.16, 0.25, y + (x - 0.38) * 0.35);
  const dash = ss(0.03, 0.012, limb(x, y, z, [0.24, 0.42, -0.46], [0.3, 0.375, -0.45], 0.012, 0.012)) * (z < -0.2 ? 1 : 0);
  const lower = ss(0.2, -0.2, y + 0.18 * ss(-0.1, 0.4, z) * -1);
  return [lower * ss(0.5, -0.1, z + 0.2), Math.max(deep, lash * 0.9), dash];
}
export const jaw = (y, z, x = 0) => (y < smile(Math.abs(x)) && z < -0.25 ? ss(-0.22, -0.42, z) * ss(0.42, 0.3, Math.abs(x)) : 0);
export const browMove = (X, y, z) => {
  const x = Math.abs(X);
  const w = ss(0.2, 0.3, y) * ss(0.5, 0.36, y) * ss(-0.2, -0.36, z);
  return [0, w * mix(-0.06, 0.02, ss(0.15, 0.5, x)), 0];
};
export const HINGE = [-0.16, -0.2];
export const BOX = { min: [-0.78, -0.5, -0.9], max: [0.78, 0.7, 0.62] };
