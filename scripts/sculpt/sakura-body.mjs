// The sakura dragon's body block, off its shop card: rounder than the Phoenix's and cut nearly flush at both ends, so the
// chain reads as one smooth neck with fine joints. The pink back is laid over a cream belly. 1 long (z), back up (+y).
import { boxMesh, smax, smin, ss } from './sdf.mjs';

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
export const block = (x, y, z) => smax(smin(back(x, y, z), belly(x, y, z), 0.05), bar(x, y, z, 0.49, 0.5, 0.5, 0.41, 0.06) - swell(z), 0.03);
/** r = belly, g = the seam between the two, b = the rolled edges (the clay draws r and g crisply, from y = SEAM) */
export const blockPaint = (x, y, z, n) => {
  const a = back(x, y, z), b = belly(x, y, z);
  return [b < a ? 1 : 0, ss(0.055, 0.0, Math.abs(a - b)) * ss(0.42, 0.3, Math.max(0, -0.15 - y)), ss(0.05, 0.24, 1 - Math.max(...n.map(Math.abs)))];
};
/** An even grid, so that a block can bend a quarter turn and stay round. */
export function blockMesh() {
  const m = boxMesh(block, { c: [0, 0, 0], h: [0.49, 0.49, 0.5], r: 0.11, flat: 6, bend: 3 });
  const at = (a, i) => Array.from(a.subarray(i * 3, i * 3 + 3));
  for (let i = 0; i < m.position.length / 3; i++) {
    const p = at(m.position, i);
    m.color.set(blockPaint(...p, at(m.normal, i)).map((v) => Math.round(v * 255)), i * 4);
    m.color[i * 4 + 3] = 255 - (255 - m.color[i * 4 + 3]) * 0.5; // a light crease between back and belly
    m.color[i * 4 + 3] *= 1 - 0.55 * ss(0.462, 0.49, Math.abs(p[2])); // the shade between two blocks pressed together
  }
  return m;
}
