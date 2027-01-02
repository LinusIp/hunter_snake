// The body parts every dragon shares: a clay block with its belly pillow, the back plate, the tail spike and the
// bat wing. Measured off docs/concepts/01-dragon-sheet.webp and the crops in dragon-parts.
import { boxMesh, chain, clamp, merge, mix, smax, smin, spline, ss } from './sdf.mjs';

/** Two distances joined into one solid with an edge rounded to r (a rounded extrusion). */
const edge = (a, b, r) => Math.min(Math.max(a + r, b + r), 0) + Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) - r;

// ---- block: 1 long (z), 1 high (y, belly down) and 1 wide. A clay pillow, and under it a narrower belly pillow;
// both roll in to meet in a crease. (sculptClay's `bend` deepens the belly where a dragon rears up.)
const SEAM = -0.31; // where the red ends and the belly shows
const redBox = { c: [0, (0.5 + SEAM) / 2, 0], h: [0.5, (0.5 - SEAM) / 2, 0.5], r: 0.21 };
const red = (x, y, z) => {
  const v = (y - redBox.c[1]) / redBox.h[1];
  const puff = (a, b) => 0.05 * (clamp(1 - a * a) * clamp(1 - b * b)); // the faces swell a little
  const side = edge(Math.abs(y - redBox.c[1]) - redBox.h[1] + 0.016 - puff(x / 0.5, z / 0.5), Math.abs(z) - 0.472 - puff(x / 0.5, v), mix(0.21, 0.165, ss(-0.2, 0.3, y)));
  return edge(side, Math.abs(x) - 0.466 - puff(v, z / 0.5), 0.19);
};
const bellyBox = { c: [0, -0.22, 0], h: [0.36, 0.28, 0.49], r: 0.25 };
const belly = (x, y, z) => {
  // seen from the side its corners are cut back generously; across, it narrows a little to the front
  const side = edge(Math.abs(y - bellyBox.c[1]) - bellyBox.h[1] + 0.06 * (z / 0.5) ** 4, Math.abs(z) - 0.49, 0.27);
  return edge(side, (Math.abs(x) - 0.355 - 0.14 * (y + 0.38)) * 0.99, 0.17);
};
const one = (x, y, z) => Math.min(red(x, y, z), belly(x, y, z));
const whole = (x, y, z) => Math.min(one(x, y, z), one(x, y, z - 1) + 0.05, one(x, y, z + 1) + 0.05); // with its neighbours, whose touch darkens the crease
export const block = (low) => merge(
  boxMesh(red, { ...redBox, near: whole, ...(low ? { flat: 2, bend: 1 } : { flat: 4, bend: 4 }) }),
  boxMesh(belly, { ...bellyBox, near: whole, flat: 2, bend: low ? 1 : 5, paint: [1, 0, 0], skip: ['+y'] }),
);

// ---- plate: a low gold tile with a faint ridge down the spine, clipped corners and a bright bevelled rim,
// half sunk in the clay (the clay's surface is at y = 0). In the block's own units.
export function plate(low) {
  const [HX, HZ, CUT] = [0.38, 0.305, 0.09];
  const line = outline([[HX, -HZ + CUT], [HX, HZ - CUT], [HX - CUT, HZ], [-HX + CUT, HZ], [-HX, HZ - CUT], [-HX, -HZ + CUT], [-HX + CUT, -HZ], [HX - CUT, -HZ]], 0.04, low ? 0 : 3);
  const [EDGE, TOP] = [0.062, 0.145];
  // [how far in towards the ridge, height]
  const rings = [[0, -0.2], [0, EDGE - 0.035], [0.007, EDGE - 0.013], [0.022, EDGE], [0.042, EDGE + 0.011], [0.066, EDGE + 0.019], [9, TOP]];
  const kept = rings.filter((_, i) => !low || i % 2 || i === 6);
  // the bevel catches the light, the foot is in shade
  const lit = kept.map(([, y]) => (y > EDGE - 0.005 && y < EDGE + 0.015 ? 255 : 0));
  return loft(kept.map(([inset, y]) => line.map(([x, z]) => {
    const r = [0, clamp(z, -0.265, 0.265)]; // the ridge runs from end to end
    const t = Math.min(1, inset / Math.hypot(x, z - r[1]));
    return [mix(x, r[0], t), y + (y > 0 && inset < 9 ? 0.06 * (1 - Math.abs(x) / HX) : 0), mix(z, r[1], t)];
  })), (ring) => lit[ring]);
}
/** A closed outline with every corner rounded over `soft`, n + 1 points to a corner. */
function outline(corners, soft, n) {
  const out = [];
  corners.forEach((c, i) => {
    const toward = (q) => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [0, 1].map((k) => c[k] + ((q[k] - c[k]) / l) * soft); };
    const [A, B] = [toward(corners.at(i - 1)), toward(corners[(i + 1) % corners.length])];
    for (let j = 0; j <= n; j++) { const t = n ? j / n : 0.5; out.push([0, 1].map((k) => (1 - t) ** 2 * A[k] + 2 * t * (1 - t) * c[k] + t * t * B[k])); }
  });
  return out;
}
/** Skins a stack of rings, each a list of as many [x, y, z]. */
function loft(rings, accent) {
  const n = rings[0].length;
  const index = [];
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const [a, b] = [r * n + i, r * n + ((i + 1) % n)];
    index.push(a, a + n, b, b, a + n, b + n);
  }
  const m = shaded(rings.flat(2), index, () => 255);
  if (accent) for (let i = 0; i < rings.length * n; i++) m.color[i * 4 + 2] = accent(Math.floor(i / n));
  return m;
}
/** Smooth normals, worked out from the triangles; alpha(i) is the baked occlusion. */
function shaded(position, index, alpha) {
  const P = new Float32Array(position);
  const N = new Float32Array(P.length);
  const same = new Map(); // corners that lie together share a normal
  const id = Array.from({ length: P.length / 3 }, (_, i) => { const k = [0, 1, 2].map((c) => Math.round(P[i * 3 + c] * 1e4)).join(); if (!same.has(k)) same.set(k, i); return same.get(k); });
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index[i + k] * 3);
    const e = [0, 1, 2].map((k) => P[b + k] - P[a + k]);
    const f = [0, 1, 2].map((k) => P[c + k] - P[a + k]);
    const m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[id[v / 3] * 3 + k] += m[k];
  }
  const normal = new Float32Array(P.length);
  const color = new Uint8Array((P.length / 3) * 4);
  for (let i = 0; i < id.length; i++) {
    const n = [0, 1, 2].map((k) => N[id[i] * 3 + k]);
    const l = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) normal[i * 3 + k] = n[k] / l;
    color[i * 4 + 3] = alpha(i);
  }
  return { position: P, normal, color, index: new Uint32Array(index) };
}

// ---- spike: a four-sided gold arrowhead pointing back (+z), an edge up, flat-faced with soft edges; the base is
// at z = 0 and measures about 1 across its corners
export function spike() {
  const q = outline([[0.56, 0], [0, 0.56], [-0.56, 0], [0, -0.56]].reverse(), 0.1, 5);
  // [z, size]: the closed back, its rounded rim, the straight faces and the blunt tip
  const rings = [[0.03, 0], [0, 0.72], [0.012, 0.86], [0.05, 0.95], [0.11, 0.955], [0.19, 0.9], [0.55, 0.56], [0.95, 0.19], [1.04, 0.1], [1.075, 0.045], [1.085, 0]];
  return loft(rings.map(([z, k]) => q.map(([x, y]) => [x * k, y * k, z])));
}

// ---- bat wing in its own frame: the shoulder at the origin, u out from the body, v up, w behind. The stance turns
// it 49 degrees back. Each strut is [u, v, w, radius], solved from the sheet's three views and the far wing together
// (with WingPose in poses.ts), to about a pixel. bends.ts has the same struts.
const K = [0.49, 0.65, 0.02];
const R = 0.05;
const ARM = [[-0.03, -0.03, 0, R], [0.085, 0.049, -0.028, 0.05], [0.228, 0.164, -0.003, 0.05], [0.377, 0.361, 0.027, 0.047], [...K, 0.05]];
// two fingers: the third seen on the sheet's side view and close-up is the far wing's, showing above this one
const F2 = [[...K, 0.055], [0.809, 0.488, 0.021, 0.051], [1.079, 0.293, 0.025, 0.05], [1.301, 0.046, 0.019, 0.047], [1.438, -0.223, 0.022, 0.033]];
const F3 = [[...K, 0.055], [0.572, 0.394, 0.013, 0.047], [0.658, 0.024, 0.032, 0.047], [0.665, -0.382, 0.067, 0.034]];
const S = [ARM, F2, F3].map((c) => spline(c, 20));
const ball = (x, y, z) => Math.hypot(x - K[0], y - K[1], z - K[2]) - 0.084;
/** the clay shoulder the arm grows from: one lump, and a smaller one tucked under it */
const shoulder = (x, y, z) => {
  const a = edge(edge(Math.abs(x + 0.1) - 0.088, Math.abs(y + 0.05) - 0.102, 0.083), Math.abs(z) - 0.09, 0.08);
  const b = edge(edge(Math.abs(x + 0.13) - 0.072, Math.abs(y + 0.145) - 0.065, 0.062), Math.abs(z) - 0.07, 0.06);
  return smin(a, b, 0.07);
};
const LEN = 0.11; // the claws
const claws = [F2, F3].map((c) => c[c.length - 1]);
const clawAt = (x, y, z) => Math.min(...claws.map((t) => Math.hypot(x - t[0], y - t[1], z - t[2])));
export const bones = (x, y, z) => {
  let d = 1e9;
  // a hair's groove where each claw starts
  const c = clawAt(x, y, z);
  const groove = 0.006 * ss(0.014, 0, Math.abs(c - LEN));
  for (const s of S) d = smin(d, chain(x, y, z, s, 0.004), 0.018);
  return Math.min(smin(d + groove, ball(x, y, z), 0.014), shoulder(x, y, z));
};
/** how far towards the outer edge of the leading finger a point lies: -1 at the web, 1 at the edge */
const outer = (x, y, z) => {
  const F = S[1];
  let [k, d] = [1, 9];
  for (let i = 1; i < F.length; i++) { const e = Math.hypot(x - F[i][0], y - F[i][1], z - F[i][2]); if (e < d) [k, d] = [i, e]; }
  const [dx, dy] = [F[k][0] - F[k - 1][0], F[k][1] - F[k - 1][1]];
  return clamp(((y - F[k][1]) * dx - (x - F[k][0]) * dy) / Math.hypot(dx, dy) / F[k][3], -1, 1);
};
/** r = red clay, g = dark seams, b = the knuckle */
export const bonePaint = (x, y, z) => {
  if (shoulder(x, y, z) < 0.004) return [1, 0, 0];
  const at = Math.hypot(x - K[0], y - K[1], z - K[2]);
  const near = S.map((s) => chain(x, y, z, s));
  const i = near.indexOf(Math.min(...near));
  const c = clawAt(x, y, z);
  // the leading finger is red along its outer edge first, and all round towards the tip
  const r = [0, i === 1 ? ss(0.3, 0.8, at + 0.42 * outer(x, y, z)) : 0, ss(0.6, 0.9, at)][i] * ss(LEN - 0.006, LEN + 0.006, c);
  const b = ball(x, y, z);
  return [r * ss(0, 0.01, b), Math.max(0.5 * ss(0.012, 0, Math.abs(c - LEN)), b > 0.001 && b < 0.014 ? 0.4 : 0), b < 0.004 ? 1 : 0];
};
export const WING_BOX = { min: [-0.24, -0.46, -0.16], max: [1.5, 0.84, 0.22] };

/** The web: one skin stretched between neighbouring struts, its free edge scalloped and its middle billowing. */
export function membrane(U = 30, V = 20) {
  const INNER = spline([[...K, 0], [0.377, 0.361, 0.027, 0], [0.228, 0.164, -0.003, 0], [0.05, 0.0, 0, 0], [-0.06, -0.255, 0.03, 0]], 40);
  const line = (c) => spline(c, 40);
  const fans = [[line(F2), line(F3), 0.1, 0.9], [line(F3), INNER, 0.07, 1]];
  const position = [];
  const shade = [];
  const index = [];
  const pick = (c, s) => { const a = clamp(s) * (c.length - 1); const i = Math.min(c.length - 2, Math.floor(a)); return [0, 1, 2].map((k) => mix(c[i][k], c[i + 1][k], a - i)); };
  const len = (c) => Math.hypot(...[0, 1, 2].map((k) => c[c.length - 1][k] - c[0][k]));
  for (const [A, B, cut, end] of fans) {
    const base = position.length / 3;
    const [ea, eb] = [(len(A) - LEN) / len(A), end === 1 ? 1 : (len(B) - LEN) / len(B)];
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const t = j / V;
      const e = mix(ea, eb, t) * (1 - cut * (4 * t * (1 - t)) ** 0.65);
      const s = (i / U) * e;
      const [a, b] = [pick(A, s), pick(B, s)];
      const sag = 0.05 * 4 * t * (1 - t) * s;
      position.push(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) - sag);
      const gap = Math.min(t, 1 - t) * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      shade.push(Math.round(255 * mix(0.5, 1, ss(0.03, 0.13, gap))));
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
      const q = base + j * (U + 1) + i;
      index.push(q, q + 1, q + U + 2, q, q + U + 2, q + U + 1);
    }
  }
  return shaded(position, index, (i) => shade[i]);
}
