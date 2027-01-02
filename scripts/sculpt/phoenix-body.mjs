// The feathered dragons' body block, measured off docs/concepts/03-phoenix.webp: a thick back pillow over an
// equally wide golden belly pillow, pressed together along a crease. 1 long (z), back up (+y).
import { smin, ss } from './sdf.mjs';

/** a clay pillow: flat faces that swell a little, every edge rolled over */
const pillow = (x, y, z, hx, hy, hz, r, swell) => {
  const u = x / hx, v = y / hy, w = z / hz;
  const bow = swell * (1 - 0.5 * Math.min(1, u * u) - 0.5 * Math.min(1, w * w)) * (1 - 0.4 * Math.min(1, v * v));
  const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r;
  const P = 2.3; // a little squarer than a round fillet, as thumbed clay is
  const o = (Math.max(a, 0) ** P + Math.max(b, 0) ** P + Math.max(c, 0) ** P) ** (1 / P);
  return o + Math.min(Math.max(a, b, c), 0) - r - bow;
};
const back = (x, y, z) => pillow(x, y - 0.13, z, 0.465, 0.35, 0.47, 0.19, 0.045);
// the gilding is cut squarer: a broad flat face with narrow rolled edges that catch the light
const belly = (x, y, z) => pillow(x, y + 0.35, z, 0.47, 0.14, 0.47, 0.11, 0.03);
export const block = (x, y, z) => smin(back(x, y, z), belly(x, y, z), 0.012);
/** r = belly, g = the seam between the two, b = the rolled edges (the clay draws r and g crisply, from y = SEAM) */
export const blockPaint = (x, y, z, n) => {
  const a = back(x, y, z), b = belly(x, y, z);
  return [b < a ? 1 : 0, ss(0.055, 0.0, Math.abs(a - b)) * ss(0.42, 0.3, Math.max(0, -0.2 - y)), ss(0.05, 0.24, 1 - Math.max(...n.map(Math.abs)))];
};
export const BLOCK_BOX = { min: [-0.6, -0.6, -0.6], max: [0.6, 0.6, 0.6] };
