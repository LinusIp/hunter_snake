// The body parts every dragon shares: a clay block with its belly inlay, the back plate, the tail spike and the
// bat wing. Measured off docs/concepts/01-dragon-sheet.webp and the crops in dragon-parts.
import { chain, clamp, limb, mix, roundBox, smax, smin, spline, ss } from './sdf.mjs';

// ---- block: 1 long (z), the belly a separate slab let into the underside with a crease round it
// a clay pillow: a superellipsoid, whose faces swell a little and whose edges are all soft
const pillow = (x, y, z, hx, hy, hz, p) => {
  const u = (Math.abs(x) / hx) ** p + (Math.abs(y) / hy) ** p + (Math.abs(z) / hz) ** p;
  return (u ** (1 / p) - 1) * Math.min(hx, hy, hz) * 0.9;
};
const body = (x, y, z) => pillow(x, y - 0.08, z, 0.5, 0.42, 0.5, 5.2);
const belly = (x, y, z) => pillow(x, y + 0.24, z, 0.38, 0.26, 0.495, 5.2);
export const block = (x, y, z) => {
  const b = belly(x, y, z);
  return Math.min(smax(body(x, y, z), -(b - 0.014), 0.05), b);
};
export const blockPaint = (x, y, z) => [belly(x, y, z) < 0.006 ? 1 : 0, 0, 0];
export const BLOCK_BOX = { min: [-0.6, -0.6, -0.6], max: [0.6, 0.58, 0.6] };

// ---- plate: a thick bevelled gold tile, a little narrower at the top, sunk into the clay (base at y = 0)
export const plate = (x, y, z) => {
  const k = 1 - clamp(y, 0, 0.2) * 0.9;
  let d = roundBox(x / k, y - 0.05, z / k, 0.27, 0.13, 0.28, 0.045);
  d = smax(d, (Math.abs(x) + Math.abs(z)) * 0.707 - 0.34, 0.03); // clipped corners
  return d;
};
export const PLATE_BOX = { min: [-0.34, -0.12, -0.34], max: [0.34, 0.24, 0.34] };

// ---- spike: a four-sided gold arrowhead pointing back (+z), flat-faced with soft edges; base at z = 0
export const spike = (x, y, z) => {
  const r = mix(0.5, 0.0, clamp(z / 1.35, 0, 1));
  const side = Math.max(Math.abs(x), Math.abs(y)) * 0.93 + Math.min(Math.abs(x), Math.abs(y)) * 0.25;
  let d = (side - r) * 0.93;
  d = smax(d, -z, 0.09);
  d = smax(d, z - 1.28, 0.06);
  return smin(d, limb(x, y, z, [0, 0, -0.2], [0, 0, 0.05], 0.3, 0.3), 0.05) - 0.02;
};
export const SPIKE_BOX = { min: [-0.62, -0.62, -0.55], max: [0.62, 0.62, 1.4] };

// ---- bat wing, flat in its own plane: u out from the body, v up. Crop: 1024 px = the frame below.
// shoulder at the origin; the knuckle is up at K; three fingers fan out to their claws.
const P = (px, py) => [(px - 765) / 430, (1085 - py) / 430]; // coordinates in the 1400-px contact sheet
const K = P(843, 776);
const arm = [[...P(762, 1108), 0, 0.085], [...P(815, 1040), 0, 0.07], [...P(832, 930), 0, 0.055], [...K, 0, 0.06]];
const F1 = [[...K, 0, 0.06], [...P(960, 722), 0, 0.048], [...P(1080, 716), 0, 0.047], [...P(1200, 738), 0, 0.046], [...P(1328, 782), 0, 0.04]];
const F2 = [[...K, 0, 0.065], [...P(960, 775), 0, 0.06], [...P(1090, 810), 0, 0.056], [...P(1230, 895), 0, 0.055], [...P(1346, 1026), 0, 0.042]];
const F3 = [[...K, 0, 0.065], [...P(905, 866), 0, 0.054], [...P(985, 970), 0, 0.053], [...P(1050, 1090), 0, 0.054], [...P(1093, 1232), 0, 0.045]];
const S = [arm, F1, F2, F3].map((c) => spline(c, 18));
// each finger lies a little behind the one before, so the wing cups
const DEPTH = [0, 0.1, 0.0, -0.06];
S.forEach((c, i) => c.forEach((p) => { p[2] = DEPTH[i] * Math.hypot(p[0] - K[0], p[1] - K[1]); }));
const ball = (x, y, z) => Math.hypot(x - K[0], y - K[1], z) - 0.105;
export const bones = (x, y, z) => {
  let d = 1e9;
  for (const c of S) d = smin(d, chain(x, y, z, c, 0.01), 0.025);
  return smin(d, ball(x, y, z), 0.02);
};
const tips = [F1, F2, F3].map((c) => c[c.length - 1]);
/** r = the red stretches of the outer bones; the claws and the inner struts stay bone-coloured */
export const bonePaint = (x, y, z) => {
  const claw = Math.min(...tips.map((t) => Math.hypot(x - t[0], y - t[1])));
  const out = ss(0.5, 0.95, Math.hypot(x - K[0], y - K[1]));
  const lead = chain(x, y, z, S[1]) < 0.03 ? ss(0.1, 0.25, Math.hypot(x - K[0], y - K[1])) : 0;
  const shoulder = ss(0.45, 0.1, Math.hypot(x, y)) * 0.6;
  return [Math.max(out, lead, shoulder) * ss(0.1, 0.15, claw), ball(x, y, z) > 0 && ball(x, y, z) < 0.02 ? 0.25 : 0, ss(0.012, 0, ball(x, y, z))];
};
/** the web: the fan between neighbouring struts, its free edge scalloped towards the knuckle */
const inFan = (x, y) => {
  let best = 1e9;
  const a = Math.atan2(y - K[1], x - K[0]);
  const rho = Math.hypot(x - K[0], y - K[1]);
  const T = [...tips, [...P(790, 1205)]];
  const ang = T.map((t) => Math.atan2(t[1] - K[1], t[0] - K[0]));
  const len = T.map((t) => Math.hypot(t[0] - K[0], t[1] - K[1]));
  for (let i = 0; i < 3; i++) {
    const t = (ang[i] - a) / (ang[i] - ang[i + 1]);
    if (t < -0.25 || t > 1.25) continue;
    const c = clamp(t);
    const edge = mix(len[i], len[i + 1], c) * (1 - [0.3, 0.3, 0.2][i] * (4 * c * (1 - c)) ** 0.75);
    const side = Math.max(-t, t - 1) * (ang[i] - ang[i + 1]) * rho;
    best = Math.min(best, Math.max(rho - edge, side));
  }
  return best;
};
const sheet = (x, y) => {
  const rho = Math.hypot(x - K[0], y - K[1]);
  const a = Math.atan2(y - K[1], x - K[0]);
  return rho * (0.1 * ss(-0.35, 0.05, a) - 0.06 * ss(-0.7, -1.1, a)) - 0.05 * Math.sin(Math.min(Math.PI, rho * 2.6)) * 0.6;
};
export const membrane = (x, y, z) => {
  const t = Math.abs(z - sheet(x, y)) * 0.96 - 0.014;
  return smax(t, inFan(x, y) * 0.8, 0.012);
};
export const WING_BOX = { min: [-0.15, -0.4, -0.2], max: [1.45, 0.98, 0.24] };
