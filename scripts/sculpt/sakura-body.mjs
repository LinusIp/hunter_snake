// The sakura dragon's body block, off its shop card: a soft pillow whose ends are well rolled over, so that the joints read
// as clean grooves, its pink back pressed against a cream belly. 1 long (z), back up (+y). Laid loop by loop, so that
// it can bend a quarter turn and stay round.
import { clamp, mix, ss } from './sdf.mjs';

const SEAM = -0.165; // where back and belly meet, as the clay paints it
const ROLL = 0.11; // how far each end rolls over along the block...
const DROP = 0.07; // ...and how deep
const bar = (x, y) => {
  const r = y > 0 ? 0.37 : 0.33;
  const a = Math.abs(x) - 0.488 + r, b = Math.abs(y) - 0.495 + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};
/** the section's outline: how far from the middle it lies at an angle */
function reach(c, s) {
  let [lo, hi] = [0.2, 0.8];
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (bar(c * m, s * m) < 0) lo = m; else hi = m; }
  return lo;
}
// angles round the section, closer together at the seam
const angles = (low) => {
  const seam = Math.atan2(SEAM, 0.48);
  const half = [];
  for (let i = 0; i <= (low ? 4 : 11); i++) half.push(mix(Math.PI / 2, seam + 0.12, i / (low ? 4 : 11)));
  half.push(...(low ? [seam] : [seam + 0.055, seam, seam - 0.055]));
  for (let i = 0; i <= (low ? 2 : 7); i++) half.push(mix(seam - 0.12, -Math.PI / 2, i / (low ? 2 : 7)));
  return [...half, ...half.slice(1, -1).reverse().map((a) => Math.PI - a)];
};
// loops along the block: [z, how far rolled in 0..1]
const loops = (low) => {
  const end = (low ? [1, 0.42, 0] : [1, 0.72, 0.42, 0.18, 0]).map((t) => [0.5 - ROLL * (1 - Math.sin((t * Math.PI) / 2)), 1 - Math.cos((t * Math.PI) / 2)]);
  const mid = (low ? [0] : [0.26, 0.13, 0]).map((z) => [z, 0]);
  const half = [...end, ...mid];
  return [...half.map(([z, k]) => [-z, k]), ...half.slice(0, -1).reverse()];
};
export function blockMesh(low = false) {
  const [ANGLES, LOOPS] = [angles(low), loops(low)];
  const [M, N] = [ANGLES.length, LOOPS.length];
  const position = [];
  const color = [];
  const index = [];
  for (const [z, k] of LOOPS) for (const a of ANGLES) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    let r = reach(c, s);
    const off = Math.abs(r * s - SEAM);
    const crease = Math.exp(-((off / 0.022) ** 2));
    r += 0.014 * (1 - (z / 0.5) ** 2) - DROP * k - 0.026 * crease;
    position.push(c * r, s * r, z);
    const shoulder = Math.max(0.5 * ss(0.32, 0.37, Math.abs(z)) * ss(0.42, 0.39, Math.abs(z)), ss(0.02, 0.05, off) * ss(0.13, 0.06, off) * 0.8);
    color.push(0, 0, Math.round(255 * shoulder), Math.round(255 * clamp(1 - 0.55 * ss(0.415, 0.475, Math.abs(z)) - 0.3 * crease)));
  }
  for (let n = 0; n < N - 1; n++) for (let i = 0; i < M; i++) {
    const [a, b] = [n * M + i, n * M + ((i + 1) % M)];
    index.push(a, a + M, b, b, a + M, b + M);
  }
  // the ends are closed flat: only a turn on the board ever shows them
  for (const [n, flip] of [[0, false], [N - 1, true]]) {
    const q = position.length / 3;
    position.push(0, 0, LOOPS[n][0]);
    color.push(0, 0, 0, 70);
    for (let i = 0; i < M; i++) { const [a, b] = [n * M + i, n * M + ((i + 1) % M)]; index.push(q, flip ? b : a, flip ? a : b); }
  }
  // turned the right way out, with smooth normals
  const at = (i) => position.slice(i * 3, i * 3 + 3);
  const cross = (a, b, c) => { const [e, f] = [b.map((t, k) => t - a[k]), c.map((t, k) => t - a[k])]; return [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; };
  const normal = new Float32Array(position.length);
  for (let i = 0; i < index.length; i += 3) {
    let n = cross(at(index[i]), at(index[i + 1]), at(index[i + 2]));
    const mid = [0, 1, 2].map((k) => (at(index[i])[k] + at(index[i + 1])[k] + at(index[i + 2])[k]) / 3);
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * (Math.abs(mid[2]) > 0.46 ? mid[2] : 0) < 0) { [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]; n = n.map((t) => -t); }
    for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) normal[index[i + c] * 3 + k] += n[k];
  }
  for (let i = 0; i < normal.length; i += 3) { const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1; for (let k = 0; k < 3; k++) normal[i + k] /= l; }
  return { position: Float32Array.from(position), normal, color: Uint8Array.from(color), index: Uint32Array.from(index) };
}
