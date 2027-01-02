// The feathered relatives' body block, measured off docs/concepts/03-phoenix.webp: a thick back pillow over an
// equally wide golden belly pillow, pressed together along a crease. 1 long (z), back up (+y).
import { boxMesh, clamp, merge, mix, smin, ss } from './sdf.mjs';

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

// ------------------------------------------------------------------ the Phoenix's own block
// Two soft pillows pressed together: the red back over the gilded belly, both round all along their edges. Each is
// shaped at its true proportions (width : height : length of the concept's neck) and written one unit each way, so
// that the pose can size and place every pillow by itself (`back`, `belly`), while the board draws both as one
// `block`. Region paint: r = belly, g = how near the other pillow (0 far side .. 1 touching).
const TRUE = { back: [1, 0.72, 0.72], belly: [1, 0.3, 0.82] };
const R = 0.17; // the rolled edge, in widths
const soft = ([w, h, l]) => (x, y, z) => pillow(x, y, z, w / 2, h / 2, l / 2, Math.min(R, h / 2 - 0.004), 0.012);
/** one pillow, one unit each way; `from`, `to` = where its bottom and top lie in the block */
function unit(name, from, to, flat, bend) {
  const S = TRUE[name];
  const m = boxMesh(soft(S), { c: [0, 0, 0], h: S.map((s) => s / 2), r: Math.min(R, S[1] / 2 - 0.004), flat, bend });
  for (let i = 0; i < m.position.length; i += 3) {
    const n = [0, 1, 2].map((k) => m.normal[i + k] * S[k] * (k === 1 ? 1 / (to - from) : 1));
    const l = Math.hypot(...n);
    const y = m.position[i + 1] / S[1];
    for (let k = 0; k < 3; k++) { m.position[i + k] /= S[k]; m.normal[i + k] = n[k] / l; }
    m.position[i + 1] = mix(from, to, y + 0.5);
    m.color.set([name === 'belly' ? 255 : 0, Math.round(255 * clamp(name === 'belly' ? y + 0.5 : 0.5 - y)), 0, 255], (i / 3) * 4);
  }
  return m;
}
/** the two as the board shows them, and each alone */
export const pillows = () => {
  const both = (flat, bend) => merge(unit('back', -0.24, 0.5, flat, bend), unit('belly', -0.5, -0.17, flat, bend));
  return { block: both(2, 3), back: unit('back', -0.5, 0.5, 3, 4), belly: unit('belly', -0.5, 0.5, 3, 4), 'block-low': both(1, 2), 'back-low': unit('back', -0.5, 0.5, 1, 2), 'belly-low': unit('belly', -0.5, 0.5, 1, 2) };
};
