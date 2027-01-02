// The Crimson head, sculpted to coordinates measured off docs/concepts/dragon-parts and the sheet's close-up. The
// four pictures were solved together for their cameras (the views front, side, three and close in Fit.tsx), so the
// numbers here are triangulated from all of them: 1 unit = one grid cell, looking down -z, nose at z = -1.05.
import { chain, clamp, curve, ellipsoid, limb, mix, smax, smin, spline, ss } from './sdf.mjs';

// ---------------------------------------------------------------- the eye: a shallow lens set in the slant of the face
/** centre and half axes (across, up, out) of the eyeball, and the way it faces: 41 degrees outward */
export const EYE = { c: [0.3355, 0.088, -0.288], r: [0.24, 0.205, 0.12], yaw: 0.715 };
const [SY, CY] = [Math.sin(EYE.yaw), Math.cos(EYE.yaw)];
/** model space -> [towards the nose, up, out] from the eye's centre */
const eyeLocal = (x, y, z) => { const [a, b, c] = [x - EYE.c[0], y - EYE.c[1], z - EYE.c[2]]; return [-CY * a - SY * c, b, SY * a - CY * c]; };
const eyeWorld = (u, v, h) => [EYE.c[0] - CY * u + SY * h, EYE.c[1] + v, EYE.c[2] - SY * u - CY * h];
// the opening between the lids: [across, up], anticlockwise from the nose side
const LIDS = [[0.212, -0.012], [0.206, 0.03], [0.178, 0.056], [0.119, 0.085], [0.041, 0.121], [-0.023, 0.146], [-0.088, 0.162], [-0.133, 0.161], [-0.167, 0.14], [-0.189, 0.099], [-0.199, 0.04], [-0.192, -0.032], [-0.14, -0.11], [-0.058, -0.158], [0.028, -0.168], [0.093, -0.156], [0.157, -0.122], [0.196, -0.075]].map(([u, v]) => [u * 0.94, v]);
const polar = (() => {
  const N = 256;
  const t = LIDS.map(([u, v]) => [(Math.atan2(v, u) + Math.PI * 2) % (Math.PI * 2), Math.hypot(u, v)]).sort((a, b) => a[0] - b[0]);
  const at = (i) => { const k = Math.floor(i / t.length); const q = t[((i % t.length) + t.length) % t.length]; return [q[0] + k * Math.PI * 2, q[1]]; };
  return Float64Array.from({ length: N }, (_, j) => {
    const a = (j / N) * Math.PI * 2;
    let i = -1;
    while (at(i + 1)[0] <= a) i++;
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const s = (a - p1[0]) / (p2[0] - p1[0]);
    const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0])) * (p2[0] - p1[0]);
    const m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0])) * (p2[0] - p1[0]);
    return (2 * s ** 3 - 3 * s * s + 1) * p1[1] + (s ** 3 - 2 * s * s + s) * m1 + (-2 * s ** 3 + 3 * s * s) * p2[1] + (s ** 3 - s * s) * m2;
  });
})();
const lidR = (a) => { const q = ((a / (Math.PI * 2)) % 1 + 1) % 1 * polar.length; const i = Math.floor(q); return mix(polar[i % polar.length], polar[(i + 1) % polar.length], q - i); };
/** how far outside the opening a point lies, measured across the eye */
const outside = (u, v) => Math.hypot(u, v) - lidR(Math.atan2(v, u));
/** width of the dark lid line: a broad lash band under the brow, a fine line below */
const lash = (a) => { const q = ((a * 180) / Math.PI + 360) % 360; return 0.0045 + ss(4, 30, q) * ss(150, 128, q) * mix(0.02, 0.036, ss(20, 110, q)); };

// ---------------------------------------------------------------- the head
/** a curve through [x, y] keys that keeps its swing from one to the next (no steps) */
const flow = (keys) => (x) => {
  const n = keys.length;
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1;
  while (x > keys[i][0]) i++;
  const m = (q) => { const [a, b] = [keys[Math.max(0, q - 1)], keys[Math.min(n - 1, q + 1)]]; return (b[1] - a[1]) / (b[0] - a[0]); };
  const [a, b] = [keys[i - 1], keys[i]];
  const w = b[0] - a[0];
  const t = (x - a[0]) / w;
  return (2 * t ** 3 - 3 * t * t + 1) * a[1] + (t ** 3 - 2 * t * t + t) * w * m(i - 1) + (3 * t * t - 2 * t ** 3) * b[1] + (t ** 3 - t * t) * w * m(i);
};
/** the closed mouth seen from the side, as [up, back]: a dimple, a curl, then a long easy line to the nose */
const SMILE = spline([[-0.186, -0.257, 0, 0], [-0.212, -0.275, 0, 0], [-0.246, -0.315, 0, 0], [-0.287, -0.395, 0, 0], [-0.332, -0.516, 0, 0], [-0.376, -0.68, 0, 0], [-0.417, -0.855, 0, 0], [-0.445, -0.96, 0, 0], [-0.453, -1.06, 0, 0]], 72);
const mouthY = flow([...SMILE].filter((p, i) => i >= 9 && i % 3 === 0).map((p) => [p[1], p[0]]).sort((a, b) => a[0] - b[0]));
const CORNER = -0.33; // where the lips part; the smile runs on behind it as a groove
export const SLOT = 0.03;
const brow = spline([[0.21, 0.25, -0.47, 0.11], [0.29, 0.3, -0.38, 0.107], [0.375, 0.344, -0.282, 0.103], [0.45, 0.372, -0.2, 0.104], [0.475, 0.32, -0.15, 0.065]], 24);
const snoutTop = flow([[-1.06, -0.04], [-0.97, -0.02], [-0.87, -0.003], [-0.8, 0.011], [-0.7, 0.035], [-0.6, 0.075], [-0.45, 0.14]]);
const snoutBot = flow([[-1.06, -0.507], [-0.84, -0.5], [-0.74, -0.484], [-0.56, -0.443], [-0.38, -0.406], [-0.2, -0.39]]);

/** the back of the head, which the sheets only show from the side: clay pressed up round the horns' roots, a muscle on
 *  either side of the plate, and a soft rim where the plate was pushed in */
function nape(x, y, z, d) {
  const on = ss(-0.06, 0.14, z);
  d = smin(d, limb(x, y, z, [0.25, 0.35, -0.06], [0.32, 0.482, 0.045], mix(0.11, 0.17, on), mix(0.12, 0.187, on)), mix(0.03, 0.12, on));
  d = smin(d, ellipsoid(x - 0.34, y + 0.06, z - 0.31, 0.15, 0.25, 0.125), 0.12);
  if (z < 0.2) return d;
  // how far outside the plate's own outline, its corners rounded
  const [a, b] = [x - 0.15, Math.abs(y + 0.03) - 0.12];
  const edge = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.1;
  return d + (0.012 * Math.exp(-(((edge - 0.0) / 0.022) ** 2)) - 0.014 * Math.exp(-(((edge - 0.06) / 0.045) ** 2))) * ss(0.2, 0.36, z);
}
/** the muzzle: a soft block with a round nose, seen from above. Towards the face its flanks widen into the cheeks,
 *  its top stays narrow, clear of the eyes. Below the lips it is narrower and sits back. */
const NOSE = 0.3; // how far back the nose's dome begins
const wideNose = flow([[-0.52, 0.3], [-0.46, 0.34], [-0.38, 0.382], [-0.26, 0.375], [-0.12, 0.355], [0, 0.325], [0.1, 0.29]]);
const wideFace = flow([[-0.45, 0.42], [-0.32, 0.4], [-0.2, 0.35], [-0.08, 0.28], [0, 0.25], [0.1, 0.23]]);
function muzzle(x, y, z) {
  const below = ss(0.03, -0.015, y - mouthY(z)) * ss(-0.65, -0.98, z);
  const w = mix(wideNose(y), wideFace(y), ss(-0.95, -0.42, z)) - 0.085 * below;
  const e = Math.max(0, (NOSE - 1.042 + 0.065 * below + 2.2 * Math.max(0, -0.29 - y) ** 2 - z) / NOSE, (z + 0.45) / 0.3);
  const A = 2.5;
  const u = x / w;
  const q = Math.max(1e-6, (u ** A + e ** A) ** (1 / A));
  let d = (q - 1) / Math.max(1.5, Math.hypot((u / q) ** (A - 1) / w, (e / q) ** (A - 1) / NOSE));
  d = smax(d, y - snoutTop(z) + 0.3 * x * x, 0.16);
  return smax(d, snoutBot(z) + mix(0.1, 0.2, ss(-0.9, -0.6, z)) * x * x - y, 0.1);
}
/** the head as one closed lump of clay: no mouth, no nostrils, no eye sockets */
function lump(x, y, z) {
  // the skull: a soft-edged block whose sides bulge, cut by the slopes of the face
  let d = smax(x - 0.685 + 0.1 * (z - 0.12) ** 2 + 0.06 * (y + 0.1) ** 2, 0.949 * x + 0.315 * y - 0.662 - 0.02 * ss(0.24, 0.08, y), 0.03); // side, and its slope up to the crown, a little step in
  d = smax(d, 0.64 * x + 0.658 * y + 0.395 * z - 0.657, mix(0.07, 0.1, ss(0, 0.2, z))); // the upper back corner
  d = smax(d, 0.462 * x - 0.887 * y - 0.635, 0.1); // under the cheek
  const dip = 0.04 * ss(0.08, 0.25, x) * ss(0.46, 0.3, x) * ss(0.1, -0.05, z) * ss(-0.45, -0.25, z); // the hollow in front of the horn
  d = smax(d, 0.975 * y + 0.2 * z - 0.54 + 0.25 * x * x + dip, 0.1); // the crown, domed
  d = smax(d, 0.587 * y + 0.81 * z - 0.455 + 0.1 * x * x, 0.1); // steeply down the back
  d = smax(d, z - 0.44 + 0.2 * x * x + 0.1 * (y + 0.05) ** 2, 0.1); // which is no wall: it swells to the plate
  d = smax(d, -y - mix(0.392, 0.412, ss(-0.1, -0.45, z)), 0.08);
  d = smax(d, -0.6 * y + 0.8 * z - 0.494, 0.07); // the lower back corner
  d = smax(d, 0.82 * y - 0.572 * z - 0.545 + 0.25 * x * x + dip, 0.1); // the forehead, domed
  d = smax(d, 0.35 * y - 0.937 * z - 0.584 + 0.25 * x * x, 0.07); // steeper down to the bridge of the nose
  // the face slants back from the nose: flat round the eye, full in the cheek below it
  const eyeWall = mix(0.615, 0.515, ss(-0.24, -0.0, y));
  d = smax(d, SY * x - CY * z - eyeWall, 0.1);
  // the muzzle, flowing into the cheeks at its sides; over the bridge the turn up to the forehead is tighter
  d = smin(d, muzzle(x, y, z), mix(0.03, 0.17, ss(0.1, 0.3, x)));
  d -= 0.028 * Math.exp(-(((x - 0.25) / 0.1) ** 2) - ((y + 0.13) / 0.1) ** 2 - ((z + 0.92) / 0.11) ** 2); // the nostrils' soft bulbs
  // the rim of bone behind the eye, running from the brow down into the cheek
  d = smin(d, chain(x, y, z, [[0.505, 0.26, -0.175, 0.07], [0.545, 0.1, -0.145, 0.06], [0.545, -0.1, -0.155, 0.055]], 0.05), 0.14);
  d -= 0.02 * Math.exp(-(((x - 0.55) / 0.045) ** 2) - ((y - 0.27) / 0.04) ** 2 - ((z + 0.22) / 0.07) ** 2); // and up into the brow's end, with no crease
  if (z > -0.15) d = nape(x, y, z, d);
  // the heavy brow, one piece with the forehead
  return smin(d, chain(x, y, z, brow, 0.03), mix(0.036, 0.16, ss(0.33, 0.5, x)));
}
// the nostril: a slanted oval funnel that faces outward
const NOS = { c: [0.2, -0.165, -0.962], yaw: 0.8 };
function nostril(x, y, z) {
  const [a, b, c] = [x - NOS.c[0], y - NOS.c[1], z - NOS.c[2]];
  const u = Math.cos(NOS.yaw) * a + Math.sin(NOS.yaw) * c;
  const h = Math.sin(NOS.yaw) * a - Math.cos(NOS.yaw) * c; // out of the nose
  const [p, q] = [u * 0.8 - b * 0.6, u * 0.6 + b * 0.8]; // leaning outward at the top
  return ellipsoid(p, q, h + 0.01, 0.05, 0.077, 0.09);
}
/** how the jaw moves: 0 above the mouth and behind its corner, 1 on the chin */
export const jaw = (y, z) => (y < mouthY(z) - SLOT / 2 ? ss(CORNER + 0.03, -0.56, z) : 0);
/** how far the closed lower jaw is pushed up, to shut the slot the lips were cut with */
export const press = (y, z) => (y < mouthY(z) - SLOT / 2 ? SLOT * ss(CORNER, CORNER - 0.03, z) * ss(-0.1, -0.035, y - mouthY(z)) : 0);
/** the smile: a slot that the closed lips press shut, and the soft groove that stays */
const mouth = (x, y, z, l) => Math.max(Math.abs(y - mouthY(z) + SLOT / 2) - SLOT * 0.5 * ss(CORNER, CORNER - 0.03, z), z - CORNER, -l - mix(0.05, 0.25, ss(CORNER, -0.6, z)));
function smile(y, z) {
  let d = 1e9;
  for (let i = 1; i < SMILE.length; i++) {
    const [a, b] = [SMILE[i - 1], SMILE[i]];
    const [dy, dz] = [b[0] - a[0], b[1] - a[1]];
    const t = clamp(((y - a[0]) * dy + (z - a[1]) * dz) / (dy * dy + dz * dz));
    d = Math.min(d, Math.hypot(y - a[0] - dy * t, z - a[1] - dz * t));
  }
  return d;
}
function full(x, y, z) {
  const l = lump(x, y, z);
  // the eye socket: cut straight in round the lids, its edge rolled over
  const [u, v, h] = eyeLocal(x, y, z);
  let d = l;
  if (h > -0.1 && Math.hypot(u, v) < 0.4) {
    const a = Math.atan2(v, u);
    const k = Math.min(0.97, Math.hypot((lidR(a) * Math.cos(a)) / EYE.r[0], (lidR(a) * Math.sin(a)) / EYE.r[1]));
    const edge = EYE.r[2] * Math.sqrt(1 - k * k); // how high the eyeball stands at the lids
    const outer = ss(-0.3, -0.7, Math.cos(a));
    const open = 0.9 * ss(mix(0.6, 0.95, outer), mix(0.1, 0.45, outer), Math.sin(a)) * ss(0.45, -0.2, Math.cos(a)); // the clay slopes down to the lids from the cheek, but hangs over them under the brow
    d = smax(d, -Math.max((outside(u, v) - lash(a) * 0.95 - open * clamp(h - edge, 0, 0.09)) / Math.hypot(1, open), -h - 0.02), 0.025);
  }
  const n = nostril(x, y, z);
  d = smax(d, -n, 0.05) - 0.0045 * Math.exp(-(((n - 0.035) / 0.024) ** 2)); // with a soft raised rim
  return [l, d];
}
/** the soft groove of the closed lips, and the dimple it curls up into */
const crease = (x, y, z) => (0.0018 * Math.exp(-((smile(y, z) / 0.026) ** 2)) * ss(-0.25, -0.29, z) + 0.014 * Math.exp(-(((y + 0.19) / 0.04) ** 2) - ((z + 0.258) / 0.022) ** 2)) * ss(0.25, 0.4, x + (z < -0.5 ? 1 : 0));
export function head(X, y, z) {
  const x = Math.abs(X);
  const [l, e] = full(x, y, z);
  let d = e;
  if (l > -0.06 && z < 0 && y < 0) {
    d += crease(x, y, z);
  }
  return smax(d, -mouth(x, y, z, l), mix(0.013, 0.035, ss(-0.5, -0.95, z)));
}
/** region weights: r = underside colour (the jaw's and cheeks' undersides, half way), g = cavity (nostrils, mouth, sockets) */
export function paint(X, y, z, n) {
  const x = Math.abs(X);
  // behind the closed lips the dark starts deep inside, or it would peep through them
  const shy = 0.05 * ss(-0.7, -0.55, z);
  const deep = z < -0.85 || y < mouthY(z) + 0.02 ? ss(-0.015 - shy, mix(-0.05, -0.115, ss(-0.37, -0.3, y)) - shy, lump(x, y, z)) * (z < -0.85 ? mix(0.55, 1, ss(-0.235, -0.15, y)) : 1) : 0; // light falls into the nostrils' lower halves
  const [u, v, h] = eyeLocal(x, y, z);
  const a = Math.atan2(v, u);
  const o = outside(u, v) - lash(a);
  // under the brow the whole recess is in shade; elsewhere only what the lids cover
  const socket = h > -0.1 && h < 0.2 ? Math.max(ss(0.006, -0.002, o) * ss(0.11, 0.08, h), ss(0.018, 0.0, o) * ss(0.15, 0.1, h) * ss(0.45, 0.7, Math.sin(a)) * ss(-0.85, -0.55, Math.cos(a))) : 0;
  const dimple = x > 0.4 ? 0.55 * Math.exp(-(((y + 0.195) / 0.036) ** 2) - ((z + 0.262) / 0.022) ** 2) : 0;
  // the clay darkens softly towards the eye, most on the nose's side
  const near = h > -0.1 && h < 0.25 ? Math.exp(-Math.max(0, o) / 0.03) * mix(0.45, 0.75, ss(0.2, 0.9, Math.cos(a))) : 0;
  return [Math.max(0.3 * ss(-0.25, -0.95, n[1]), near), Math.max(deep, socket, dimple), 0];
}
/** the brow as a morph: +1 = furious (inner ends down, outer up), -1 = worried or surprised */
export const browMove = (X, y, z) => {
  const x = Math.abs(X);
  const d = chain(x, y, z, brow, 0.02);
  const w = ss(0.07, 0.0, d) * ss(0.13, 0.24, y);
  return [0, w * mix(-0.045, 0.03, ss(0.15, 0.5, x)), w * ss(0.5, 0.15, x) * -0.012];
};
export const BOX = { min: [-0.75, -0.56, -1.12], max: [0.75, 0.6, 0.5] };
export const HINGE = [-0.2, -0.14];

/** A grid of points (rows of equal length, rows going outward, points anticlockwise seen from outside) as mesh arrays. */
function sheet(rows, color, closed) {
  const n = rows[0].length;
  const position = new Float32Array(rows.flat(2));
  const normal = new Float32Array(position.length);
  const index = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < (closed ? n : n - 1); j++) {
    const [a, b, c, d] = [i * n + j, i * n + ((j + 1) % n), (i + 1) * n + ((j + 1) % n), (i + 1) * n + j];
    index.push(a, c, b, a, d, c);
  }
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index[i + k] * 3);
    const e = [0, 1, 2].map((k) => position[b + k] - position[a + k]);
    const f = [0, 1, 2].map((k) => position[c + k] - position[a + k]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (const q of [a, b, c]) for (let k = 0; k < 3; k++) normal[q + k] += g[k];
  }
  for (let i = 0; i < normal.length; i += 3) { const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1; for (let k = 0; k < 3; k++) normal[i + k] /= l; }
  return { position, normal, color: new Uint8Array(color.flat(2).map((c) => Math.round(clamp(c) * 255))), index: new Uint32Array(index), raw: true };
}
const mirror = (m) => {
  const n = m.position.length / 3;
  const flip = (a) => Float32Array.from([...a, ...a.map((c, i) => (i % 3 ? c : -c))]);
  const index = [...m.index];
  for (let i = 0; i < m.index.length; i += 3) index.push(m.index[i] + n, m.index[i + 2] + n, m.index[i + 1] + n);
  return { ...m, position: flip(m.position), normal: flip(m.normal), color: Uint8Array.from([...m.color, ...m.color]), index: new Uint32Array(index) };
};

const join = (a, b) => {
  const n = a.position.length / 3;
  return { ...a, position: Float32Array.from([...a.position, ...b.position]), normal: Float32Array.from([...a.normal, ...b.normal]), color: Uint8Array.from([...a.color, ...b.color]), index: Uint32Array.from([...a.index, ...[...b.index].map((i) => i + n)]) };
};

// ---------------------------------------------------------------- the line of the closed lips
/** A hair-thin dark ribbon along the groove, from the dimple round onto the nose, where it fades: finer than the clay's
 *  own mesh can draw. It stays with the upper lip when the mouth opens. */
function smileLine() {
  const f = (x, y, z) => lump(x, y, z) + crease(x, y, z);
  const path = SMILE.filter((p) => p[1] > -0.8).map((p) => [p[0], p[1], 0]);
  const side = path.length;
  for (let i = 1; i <= 8; i++) path.push([0, 0, (i / 30) * Math.PI * 0.5]);
  const OFF = [-2, -0.7, 0.7, 2]; // across the line
  const rows = OFF.map(() => []);
  const color = OFF.map(() => []);
  const N = OFF.map(() => []);
  path.forEach(([py, pz, a], i) => {
    const w = 0.005 * mix(0.6, 1, ss(0, 6, i));
    const cast = (off, up) => { // from deep inside outward to the clay
      let t = 0;
      let p;
      const [dx, dz] = [Math.cos(a), -Math.sin(a)];
      let [lo, hi] = [0, 0.9];
      for (let k = 0; k < 30; k++) {
        t = (lo + hi) / 2;
        const z = a ? -0.8 + dz * t : pz + off[1];
        const y = (a ? mouthY(z) : py) + off[0];
        p = [dx * t, y, z];
        if (f(...p) < 0) lo = t; else hi = t;
      }
      const e = 0.004;
      const n = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)];
      const l = Math.hypot(...n);
      return [p.map((c, k) => c + (n[k] / l) * up), n.map((c) => c / l)];
    };
    // across the line, in the picture plane of the side view
    const q = path[Math.min(side - 1, i + 1)];
    const o = path[Math.max(0, Math.min(side - 1, i) - 1)];
    let [ty, tz] = a ? [0, -1] : [q[0] - o[0], q[1] - o[1]];
    const l = Math.hypot(ty, tz);
    [ty, tz] = [ty / l, tz / l];
    OFF.forEach((k, j) => {
      const [P, n] = cast([-tz * k * w, ty * k * w], Math.abs(k) > 1 ? 0.002 : 0.005);
      let occ = 0; // the clay's own shading (see mesh() in sdf.mjs)
      for (let q = 1; q <= 5; q++) { const e = (0.28 * q) / 5; occ += Math.max(0, e - f(P[0] + n[0] * e, P[1] + n[1] * e, P[2] + n[2] * e)) / e / 2 ** (q * 0.35); }
      rows[j].push(P);
      N[j].push(n);
      color[j].push([0.3 * ss(-0.25, -0.95, n[1]), (Math.abs(k) > 1 ? 0.3 : 1) * mix(0.9, 0.75, ss(3, 14, i)) * ss(-1, 4, i) * (a ? ss(0.42, 0, a) : 1), 0, 1 - occ * 0.42 * 0.7]);
    });
  });
  const m = sheet(rows.reverse(), color.reverse(), false);
  N.reverse();
  m.normal = Float32Array.from(N.flat(2));
  return m;
}

// ---------------------------------------------------------------- the lids: a dark soft roll between eyeball and clay
export function lids() {
  const rows = [];
  const color = [];
  const N = 72;
  const P = [[-0.012, -0.03], [-0.003, 0.006], [0.14, 0.014], [0.5, 0.018], [0.86, 0.014], [1.1, 0.0], [1.3, -0.03]]; // across the roll, and its height
  for (const [s, up] of P) {
    const row = [];
    const col = [];
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2;
      const w = lash(a);
      const r0 = lidR(a);
      const r = r0 + (s < 0 ? s : s * w + (s > 1 ? 0.003 : 0)); // its foot reaches well under the clay
      const k = Math.min(0.97, Math.hypot((r0 * Math.cos(a)) / EYE.r[0], (r0 * Math.sin(a)) / EYE.r[1]));
      const ball = EYE.r[2] * Math.sqrt(1 - k * k);
      row.push(eyeWorld(r * Math.cos(a), r * Math.sin(a), ball + up * mix(0.35, 1, ss(0.011, 0.04, w))));
      const lit = ss(0.1, 0.45, s) * ss(1.15, 0.8, s); // the lash catches a little light along its middle
      const fine = ss(0.012, 0.005, w); // the fine line below is soft and warm
      col.push([0, mix(1 - lit * mix(0.5, 1, ss(0.01, 0.03, w)), 0.25, fine), 1, 1]);
    }
    rows.push(row);
    color.push(col);
  }
  return join(mirror(sheet(rows, color, true)), mirror(smileLine()));
}

// ---------------------------------------------------------------- horns (the right one; mirrored in the game)
const HORN = spline([[0.19, 0.24, -0.15, 0.16], [0.25, 0.35, -0.05, 0.172], [0.303, 0.475, 0.037, 0.175], [0.365, 0.59, 0.182, 0.158], [0.406, 0.668, 0.357, 0.13], [0.42, 0.724, 0.535, 0.102], [0.416, 0.795, 0.725, 0.075], [0.386, 0.935, 0.872, 0.034]], 120);
/** the seams between the horn's segments, as [x, y, z] the seam passes through */
const RINGS = [0.3, 0.46, 0.61, 0.8];
export function horn(low) {
  const len = [0];
  for (let i = 1; i < HORN.length; i++) len.push(len[i - 1] + Math.hypot(...[0, 1, 2].map((k) => HORN[i][k] - HORN[i - 1][k])));
  const L = len[len.length - 1];
  const at = (s) => { // a point of the centre line, its radius and direction, s along it
    let i = 1;
    while (i < len.length - 1 && len[i] < s * L) i++;
    const t = (s * L - len[i - 1]) / (len[i] - len[i - 1]);
    const p = [0, 1, 2, 3].map((k) => mix(HORN[i - 1][k], HORN[i][k], t));
    const q = Math.max(1, Math.min(HORN.length - 2, i));
    const v = [0, 1, 2].map((k) => mix(HORN[q][k] - HORN[q - 1][k], HORN[q + 1][k] - HORN[q][k], clamp(t + i - 0.5 - q)));
    const l = Math.hypot(...v);
    return [p, v.map((c) => c / l)];
  };
  // where the loops go: evenly, and close together at each seam
  const S = [];
  for (let s = 0; s < 1; s += low ? 0.11 : 0.035) if (!RINGS.some((r) => Math.abs(r - s) < 0.02)) S.push(s);
  for (const r of RINGS) for (const e of low ? [-0.004, 0.003, 0.012] : [-0.018, -0.009, -0.004, -0.001, 0.001, 0.005, 0.0085, 0.016]) S.push(r + e);
  S.sort((a, b) => a - b);
  const N = low ? 14 : 36;
  const rows = [];
  const color = [];
  const loop = (p, r, v, c) => {
    const e = [-v[1], v[0], 0];
    const l = Math.hypot(...e) || 1;
    const A = e.map((k) => k / l);
    const B = [v[1] * A[2] - v[2] * A[1], v[2] * A[0] - v[0] * A[2], v[0] * A[1] - v[1] * A[0]];
    rows.push(Array.from({ length: N }, (_, j) => { const a = (-j / N) * Math.PI * 2; return [0, 1, 2].map((k) => p[k] + r * (Math.cos(a) * A[k] + Math.sin(a) * B[k])); }));
    color.push(Array.from({ length: N }, () => c));
  };
  const bands = [-0.1, ...RINGS, 1.15];
  for (const s of S) {
    const [p, v] = at(s);
    const k = bands.findIndex((b) => b > s);
    const t = (s - bands[k - 1]) / (bands[k] - bands[k - 1]);
    let g = 0.018 * p[3] * 4 * t * (1 - t); // each segment swells a little
    let line = 0;
    let lip = 0;
    for (const r of RINGS) {
      const e = s - r;
      g += e < 0 ? 0.004 * Math.exp(-((e / 0.014) ** 2)) : -0.006 * Math.exp(-e / 0.006) - 0.002 * Math.exp(-e / 0.05); // the lower segment's lip, then a step in
      line = Math.max(line, e > 0 && e < 0.007 ? 1 : 0, e > 0 ? 0.25 * Math.exp(-e / 0.012) : 0);
      lip = Math.max(lip, e < 0 ? ss(-0.014, -0.004, e) : 0);
    }
    loop(p, p[3] + g, v, [lip, line * 0.8, s, 1]);
  }
  const [p, v] = at(1);
  for (const a of low ? [0.85, 1.5] : [0.45, 0.85, 1.2, 1.5]) loop([0, 1, 2].map((k) => p[k] + v[k] * p[3] * Math.sin(a)), p[3] * Math.cos(a), v, [0, 0, 1, 1]);
  // bronze, red at the root, and warmed red where it faces forward: the sheet's horns are red from the front and
  // brown from the side; a light lip at each seam
  const m = sheet(rows, color, true);
  for (let i = 0; i < m.position.length / 3; i++) {
    const [p, q] = [[0, 1, 2].map((k) => m.position[i * 3 + k]), [0, 1, 2].map((k) => m.normal[i * 3 + k])];
    const s = m.color[i * 4 + 2] / 255;
    const lip = m.color[i * 4] / 255;
    const front = ss(-0.1, 0.5, 0.7 * (q[1] - q[2])) * ss(0.8, 0.1, q[0]) * mix(1, 0.65, ss(-0.2, -0.7, q[0]));
    const warm = 0.3 * ss(0.0, -0.5, q[2]); // seen from the front no part of it goes grey
    const near = ss(0.12, 0.02, lump(Math.abs(p[0]), p[1], p[2]));
    m.color[i * 4] = 255 * clamp(Math.max(ss(RINGS[0] + 0.004, RINGS[0] - 0.004, s) * mix(0.2, 1, front), near * 0.6 * ss(0.3, -0.3, q[1]), 0.62 * front, warm) * (1 - lip * 0.6));
    m.color[i * 4 + 3] = 255 * mix(0.5, 1, ss(-1, 0.4, q[1] - 0.25 * q[2])); // its own shade below
    m.color[i * 4 + 2] = 255 * clamp(Math.max(lip * 0.6, 0.5 * front, 0.5 * ss(0.8, 0.95, s)));
  }
  return m;
}
