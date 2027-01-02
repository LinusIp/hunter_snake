// The sakura dragon's body block, off its shop card: rounder than the Phoenix's and cut nearly flush at both ends, so the
// chain reads as one smooth neck with fine joints. The pink back is laid over a cream belly. 1 long (z), back up (+y).
import { smin, ss } from './sdf.mjs';

/** a soft bar along z: well rounded in section (r), its ends only just rolled over (e) */
const bar = (x, y, z, hx, hy, hz, r, e) => {
  const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r;
  const s = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
  const c = Math.abs(z) - hz;
  return Math.hypot(Math.max(s + e, 0), Math.max(c + e, 0)) + Math.min(Math.max(s, c) + e, 0) - e;
};
const swell = (z) => 0.018 * (1 - Math.min(1, (z / 0.5) ** 2));
const back = (x, y, z) => bar(x, y - 0.155, z, 0.475, 0.335, 0.487, 0.3, 0.06) - swell(z);
const belly = (x, y, z) => bar(x, y + 0.31, z, 0.475, 0.175, 0.487, 0.174, 0.06) - swell(z);
export const block = (x, y, z) => smin(back(x, y, z), belly(x, y, z), 0.05);
/** r = belly, g = the seam between the two, b = the rolled edges (the clay draws r and g crisply, from y = SEAM) */
export const blockPaint = (x, y, z, n) => {
  const a = back(x, y, z), b = belly(x, y, z);
  return [b < a ? 1 : 0, ss(0.055, 0.0, Math.abs(a - b)) * ss(0.42, 0.3, Math.max(0, -0.15 - y)), ss(0.05, 0.24, 1 - Math.max(...n.map(Math.abs)))];
};
export const BLOCK_BOX = { min: [-0.6, -0.6, -0.6], max: [0.6, 0.6, 0.6] };
