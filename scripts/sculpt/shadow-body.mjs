// The shadow dragon's body block, measured off its shop card (docs/concepts/09-shop-screen-v2.webp): smoother than the
// phoenix's, a round dark back pressed tight against its neighbours, over a flat bevelled belly plate. 1 long (z), back up.
import { mix, smin, ss } from './sdf.mjs';

/** a rounded slab: generous corners across the body, tight ones where it meets its neighbours */
const slab = (x, y, z, hx, hy, hz, across, along, swell) => {
  const u = x / hx, v = y / hy, w = z / hz;
  const a = Math.abs(x) - hx + across, b = Math.abs(y) - hy + across;
  const ring = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - across - swell * (1 - Math.min(1, w * w)) * (1 - 0.35 * Math.min(1, u * u) * Math.min(1, v * v));
  const p = ring + along, q = Math.abs(z) - hz + along;
  return Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - along;
};
const back = (x, y, z) => slab(x, y - 0.155, z, 0.465, 0.325, 0.475, mix(0.17, 0.27, ss(0, 0.35, y)), 0.1, 0.03);
const belly = (x, y, z) => slab(x, y + 0.3, z, mix(0.45, 0.4, ss(-0.25, -0.48, y)), 0.19, 0.475, 0.1, 0.1, 0.035);
export const block = (x, y, z) => smin(back(x, y, z), belly(x, y, z), 0.012);
/** r = belly, g = the seam between the two, b = the rolled edges (the clay draws r and g crisply, from the seam's height) */
export const blockPaint = (x, y, z, n) => {
  const a = back(x, y, z), b = belly(x, y, z);
  return [b < a ? 1 : 0, ss(0.055, 0.0, Math.abs(a - b)) * ss(0.42, 0.3, Math.max(0, -0.15 - y)), ss(0.05, 0.24, 1 - Math.max(...n.map(Math.abs)))];
};
export const BLOCK_BOX = { min: [-0.6, -0.6, -0.6], max: [0.6, 0.6, 0.6] };
/** the card's light on the belly plates, baked: bright along the edge nearest the head, deepening towards the tail */
export const lit = (m) => {
  for (let i = 0; i < m.position.length / 3; i++) if (m.color[i * 4] > 127) m.color[i * 4 + 3] *= mix(1, 0.42, ss(-0.4, 0.5, m.position[i * 3 + 2]));
  return m;
};
