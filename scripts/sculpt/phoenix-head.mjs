// The softer baby-dragon head of docs/concepts/03-phoenix.webp, the Phoenix's (its relatives' own heads started from it):
// a soft-cornered clay box with a flat bridge stepping out into a broad short muzzle; upright oval eyes set into angled planes.
import { clamp, curve, ellipsoid, mix, smax, smin, ss } from './sdf.mjs';

export const SLOT = 0.042;
/** the eye opening: its middle on the surface, which way it looks out, and its half width and height */
export const EYE = [0.326, 0.095, -0.297];
export const EYE_OUT = 0.645;
export const EYE_R = [0.14, 0.158];
/** the smile, seen from the front: a small bump in the middle, a dip to each side, then up to the corners */
const SMILE = [[-0.085, -0.214], [0, -0.203], [0.085, -0.214], [0.15, -0.203], [0.22, -0.174], [0.3, -0.147], [0.36, -0.147]];
const smile = (x) => {
  const i = Math.max(1, SMILE.findIndex((k) => x < k[0]) - 1);
  const [a, b, c, d] = [SMILE[i - 1], SMILE[i], SMILE[Math.min(i + 1, 6)], SMILE[Math.min(i + 2, 6)]];
  const w = c[0] - b[0] || 1;
  const t = clamp((x - b[0]) / w);
  const m0 = ((c[1] - a[1]) / (c[0] - a[0] || 1)) * w;
  const m1 = ((d[1] - b[1]) / (d[0] - b[0] || 1)) * w;
  return (2 * t ** 3 - 3 * t * t + 1) * b[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * c[1] + (t ** 3 - t * t) * m1;
};
const LIP = 0.292;

/** a box pressed out of clay: flat faces and wide soft corners, squarer than round fillets */
const softBox = (x, y, z, hx, hy, hz, r, P = 2.5) => {
  const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r;
  return (Math.max(a, 0) ** P + Math.max(b, 0) ** P + Math.max(c, 0) ** P) ** (1 / P) + Math.min(Math.max(a, b, c), 0) - r;
};
/** the block before the eyes, mouth and nostrils are cut */
function lump(x, y, z) {
  const back = ss(-0.25, 0.35, z);
  const fore = ss(-0.1, -0.4, z);
  // the sides run nearly straight, a little closer towards the crown and the chin
  const wide = mix(1, 0.94, ss(0.05, 0.45, y)) * mix(1, 0.94, back * ss(0, 0.5, y)) * mix(1, 0.93, fore * ss(0.25, -0.2, y));
  // the skull leans forward as it rises; under the cheeks the front falls back
  let d = softBox(x / wide, y - 0.085 - 0.012 * ss(0, 0.3, z), z + 0.045 + (0.13 * ss(0, 0.45, y) + 0.05 * ss(-0.05, -0.3, y)) * back - 0.1 * ss(-0.02, -0.3, y) * fore, 0.465, 0.35, 0.43, 0.19);
  // the plane each eye sits in
  const [a, b, c] = eyeSpace(x, y, z);
  d = smax(d, c - 0.3 * Math.max(0, Math.hypot(a, b * 0.9) - 0.16), 0.06);
  // flat ground for the eye, so its rim stays a true oval
  d = smin(d, softBox(a + 0.005, b, c + 0.1, 0.165, 0.195, 0.1, 0.05), 0.06);
  // full cheeks under the eyes
  d = smin(d, ellipsoid(x - 0.3, y + 0.12, z + 0.22, 0.15, 0.12, 0.17), 0.12);
  // the bridge: a broad flat band from the forehead down to the tip of the nose
  d = smin(d, softBox(x, y - 0.15, z + 0.335 - 0.3 * (y - 0.27), mix(0.15, 0.19, ss(0, 0.35, y)), 0.27, 0.13, 0.05), 0.05);
  // the forehead slopes back under the gem
  d = smax(d, 0.661 * (y - 0.286) - 0.75 * (z + 0.486) + 0.004 - 2 * Math.max(0, x - 0.05) ** 2, 0.05);
  // the muzzle steps out broad and low, its sides running back into the cheeks; its front falls back to a small chin
  const hw = mix(0.155, 0.125, ss(-0.06, -0.24, y)) + 0.17 * ss(-0.52, -0.3, z);
  d = smin(d, softBox(x * (0.24 / hw), y + 0.17 - 0.3 * Math.max(0, x - 0.13), z + 0.4 - 0.25 * Math.max(0, -0.09 - y), 0.24, 0.12, 0.215, 0.07), 0.11);
  // and nothing swells up over the eye's own ground
  const far = Math.hypot(a, b * 0.9);
  return smax(d, c - 0.004 - 3.4 * Math.max(0, far - 0.145) ** 2, 0.045);
}
/** a point in the eye's own axes: across (outward), up, and out of the head */
function eyeSpace(x, y, z) {
  const s = Math.sin(EYE_OUT);
  const c = Math.cos(EYE_OUT);
  const dx = x - EYE[0];
  const dz = z - EYE[2];
  return [dx * c + dz * s, y - EYE[1], dx * s - dz * c];
}
const ring = (a, b) => (Math.hypot(a / EYE_R[0], b / EYE_R[1]) - 1) * 0.16;
const socket = (x, y, z) => { const [a, b, c] = eyeSpace(x, y, z); return Math.max(ring(a, b), -c - 0.09); };
/** how far the jaw opens across the muzzle; the slit is cut to match, so the lips meet exactly when shut */
const gape = (x) => ss(0.285, 0.04, x);
const mouth = (x, y, z, l) => Math.max(Math.abs(y - smile(x) + SLOT * 0.5 * gape(x)) - SLOT * 0.5 * gape(x), x - 0.28, z + 0.25, -l - mix(0.03, 0.2, gape(x)));
/** a nostril's own axes: it leans outward as it rises */
const nostril = (x, y, z) => ellipsoid((x - 0.1) * 0.74 - (y + 0.108) * 0.67, (y + 0.108) * 0.74 + (x - 0.1) * 0.67, z + 0.61, 0.0105, 0.0225, 0.035);
export function head(X, y, z) {
  const x = Math.abs(X);
  const l = lump(x, y, z);
  return smax(smax(smax(l, -nostril(x, y, z), 0.015), -mouth(x, y, z, l), 0.02), -socket(x, y, z), 0.012);
}
/** the head with its lips unparted, for previews and for laying the ink */
export const shut = (X, y, z) => { const x = Math.abs(X); return smax(smax(lump(x, y, z), -nostril(x, y, z), 0.015), -socket(x, y, z), 0.012); };
/** r = the pale lower face, g = cavities */
export function paint(X, y, z) {
  const x = Math.abs(X);
  const deep = ss(-0.014, -0.035, lump(x, y, z)) * (z < -0.2 && y < 0 ? 1 : 0);
  // orange above, gold below: the line dips along the bridge to the nostrils, and climbs round the cheeks
  const line = mix(-0.05, 0.05, ss(0.1, 0.3, x)) + 0.06 * ss(-0.1, 0.3, z);
  // where the light lies along the top of the brow, and low on the bridge where it turns out to the nose
  const brow = (0.45 * ss(0.26, 0.02, Math.hypot(x - 0.1, y - 0.3)) + 0.25 * ss(0.24, 0.08, x) * ss(0.14, 0, Math.abs(y + 0.02))) * ss(-0.15, -0.3, z);
  const edge = z < -0.5 ? ss(0.034, 0.008, Math.hypot(Math.max(0, x - 0.1), y + 0.052 + 0.1 * x)) : 0;
  const low = ss(line + 0.13, line - 0.11, y);
  // the orange deepens towards the crown and the ears, and between the eye and the bridge
  const [ea, eb] = eyeSpace(x, y, z);
  const dusk = Math.max(0.3 * ss(-0.15, 0.25, z) * ss(0, 0.2, y), z < -0.2 ? 0.1 * ss(0.17, 0.05, Math.hypot(ea + 0.13, (eb - 0.04) * 0.55)) : 0);
  const nose = ss(-0.54, -0.58, z) * ss(-0.07, -0.1, y); // and the front of the muzzle
  return [low * (1 - 0.5 * edge - 0.2 * nose * (1 - edge)), Math.max(deep, dusk), z < -0.2 ? Math.max(brow, 0.8 * edge, 0.35 * nose) : 0];
}

// ------------------------------------------------------------------ the ink: lashes, brow dashes, lips, nostrils
/** the clay's surface straight out from a point in the eye's axes, lifted by h */
const onEye = (a, b, h) => {
  const [sn, cs] = [Math.sin(EYE_OUT), Math.cos(EYE_OUT)];
  const p = (c) => [EYE[0] + a * cs + c * sn, EYE[1] + b, EYE[2] + a * sn - c * cs];
  let c = 0.15;
  for (let k = 0; k < 90; k++) c -= lump(...p(c)) * 0.7;
  return p(c + h);
};
/** and straight in from the front */
const onFace = (x, y, h) => {
  let z = -0.8;
  for (let i = 0; i < 90; i++) z += lump(x, y, z) * 0.7;
  return [x, y, z - h];
};
/** rows of points as a sheet, mirrored to both sides of the head; its normals lie along the light the clay gets */
function sheets(rows, paint, closed = false) {
  const position = [], normal = [], color = [], index = [];
  const w = rows[0].length;
  for (const side of [1, -1]) {
    const base = position.length / 3;
    const at = (i, j) => rows[clamp(i, 0, rows.length - 1)][closed ? (j + w) % w : clamp(j, 0, w - 1)];
    const ns = rows.map((row, i) => row.map((_, j) => {
      const u = at(i + 1, j).map((c, k) => c - at(i - 1, j)[k]);
      const v = at(i, j + 1).map((c, k) => c - at(i, j - 1)[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1;
      return n.map((c) => c / l);
    }));
    // the sheet as a whole looks forward
    const out = ns.flat().reduce((m, n) => m + n[2], 0) < 0 ? 1 : -1;
    rows.forEach((row, i) => row.forEach(([x, y, z], j) => {
      const n = ns[i][j].map((c) => c * out);
      position.push(x * side, y, z);
      normal.push(n[0] * side, n[1], n[2]);
      color.push(...paint, 255);
      if (i < rows.length - 1 && (closed || j < w - 1)) {
        const [q, q1] = [base + i * w + j, base + i * w + ((j + 1) % w)];
        index.push(...(out * side > 0 ? [q, q + w, q1, q1, q + w, q1 + w] : [q, q1, q + w, q1, q1 + w, q + w]));
      }
    }));
  }
  return { position, normal, color, index };
}
/** the heavy upper lash, from the outer corner over the top and down the nose's side; its flick; brow dashes; nostrils */
export function marks() {
  const N = 64;
  const heavy = curve([[0, 0.002], [0.3, 0.006], [0.75, 0.016], [1.5, 0.026], [2.4, 0.026], [3.2, 0.016], [4.3, 0]]);
  const lash = Array.from({ length: N + 1 }, (_, i) => {
    const w = mix(0, 4.3, i / N);
    const t = heavy(w);
    const k = ss(0, 0.4, Math.min(w, 4.3 - w));
    // across: up out of the clay, clear of the socket's rough edge, over a low round back, and down inside the lid
    return [[0.002 + 0.009 * k, -0.014], [0.001 + 0.007 * k, 0.003 + 0.004 * k], [-t * 0.5, 0.003 + 0.0055 * k], [-t, 0.003 + 0.002 * k], [-t - 0.002, -0.05 * k]].map(([e, h]) => onEye(Math.cos(w) * (EYE_R[0] + e), Math.sin(w) * (EYE_R[1] + e), h));
  });
  const flick = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10;
    const [a, b] = [mix(0.094, 0.15, t), mix(0.112, 0.134, t) - 0.008 * Math.sin(Math.PI * t) + 0.006 * t * t];
    const r = 0.027 * (1 - t) ** 1.25 + 0.003;
    return [[1, -0.006], [0.75, 0.005], [0, 0.007], [-0.75, 0.005], [-1, -0.006]].map(([s, h]) => onEye(a - s * r * 0.55, b + s * r * 0.83, h));
  });
  const disc = (x, y, turn, rx, ry, h) => [1, 0.94, 0.75, 0.4, 0.02].map((k, j) => Array.from({ length: 24 }, (_, i) => {
    const [p, q] = [Math.cos((i / 24) * Math.PI * 2) * rx * k, Math.sin((i / 24) * Math.PI * 2) * ry * k];
    return onFace(x + p * Math.cos(turn) + q * Math.sin(turn), y - p * Math.sin(turn) + q * Math.cos(turn), h[j]);
  }));
  return [
    sheets(lash, [0, 0, 0]),
    sheets(flick, [0, 0, 0]),
    sheets(disc(0.237, 0.288, 0.52, 0.02, 0.05, [-0.006, 0.003, 0.0055, 0.006, 0.006]), [0, 0, 255], true),
    sheets(disc(0.1, -0.108, 0.72, 0.0125, 0.0245, [-0.002, -0.005, -0.008, -0.01, -0.01]), [0, 255, 0], true),
  ];
}

/** sweeps a fine round line of radius r along points on the clay, tapering at the ends; region r */
function sweep(line, r0, taper) {
  const N = line.length - 1;
  const M = 6;
  const position = [];
  const normal = [];
  const color = [];
  const index = [];
  const f = (x, y, z) => lump(Math.abs(x), y, z);
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
  const e = 0.004;
  for (let i = 0; i <= N; i++) {
    const p = line[i];
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(N, i + 1)]];
    const t = b.map((c, k) => c - a[k]);
    const n = unit([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]);
    const s = unit([t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]);
    const r = r0 * Math.sqrt(Math.min(1, (Math.min(i, N - i) + 0.3) / taper));
    for (let k = 0; k < M; k++) {
      const w = (k / M) * Math.PI * 2;
      const d = [0, 1, 2].map((c) => s[c] * Math.cos(w) + n[c] * Math.sin(w));
      position.push(...p.map((c, h) => c + d[h] * r + n[h] * 0.001));
      normal.push(...d);
      color.push(255, 0, 0, 255);
      if (i < N) { const q = i * M + k; const k1 = i * M + ((k + 1) % M); index.push(q, q + M, k1, k1, q + M, k1 + M); }
    }
  }
  return { position, normal, color, index };
}
/** the closed mouth, tapering into its corners, and the hairline under each eye */
export function lines() {
  const at = (x) => {
    const y = smile(Math.abs(x));
    let z = -0.75;
    for (let i = 0; i < 90; i++) z += lump(Math.abs(x), y, z) * 0.7;
    return [x, y, z];
  };
  // even steps along the mouth, which runs steeply back where the muzzle meets the cheek
  // the concept's far corner is the merest tick: there the line stops short
  const fine = Array.from({ length: 1501 }, (_, i) => at(mix(-0.258, LIP, i / 1500)));
  const run = [0];
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(...fine[i].map((c, k) => c - fine[i - 1][k])));
  const N = 110;
  const out = [sweep(Array.from({ length: N + 1 }, (_, i) => fine[Math.max(0, run.findIndex((d) => d >= (run[1500] * i) / N - 1e-9))]), 0.0045, 16)];
  for (const side of [1, -1]) {
    const under = Array.from({ length: 49 }, (_, i) => {
      const w = mix(0.05, -Math.PI - 0.35, i / 48);
      const [a, b] = [Math.cos(w) * (EYE_R[0] - 0.004), Math.sin(w) * (EYE_R[1] - 0.004)];
      const [sn, cs] = [Math.sin(EYE_OUT), Math.cos(EYE_OUT)];
      const p = (c) => [EYE[0] + a * cs + c * sn, EYE[1] + b, EYE[2] + a * sn - c * cs];
      let c = 0.15;
      for (let k = 0; k < 90; k++) c -= lump(...p(c)) * 0.7;
      const [x, y, z] = p(c - 0.002);
      return [x * side, y, z];
    });
    out.push(sweep(under, 0.0042, 10));
  }
  return out;
}

/** the jaw's share of a point: all below the middle of the slit, so no speck of the upper lip goes with it */
export const jaw = (y, z, x = 0) => (y < smile(Math.abs(x)) - SLOT * 0.5 * gape(Math.abs(x)) && z < -0.2 ? ss(-0.18, -0.4, z) * gape(Math.abs(x)) : 0);
/** how far the lower lip rises to meet the upper one at rest: the chin below it stays put */
export const seal = (y, z, x = 0) => jaw(y, z, x) * ss(-0.1, -0.02, y - smile(Math.abs(x)));
export const browMove = (X, y, z) => {
  const x = Math.abs(X);
  const w = ss(0.24, 0.3, y) * ss(0.45, 0.34, y) * ss(-0.1, -0.3, z);
  return [0, w * mix(-0.05, 0.02, ss(0.12, 0.45, x)), 0];
};
export const HINGE = [-0.14, -0.15];
export const BOX = { min: [-0.56, -0.38, -0.74], max: [0.56, 0.58, 0.54] };
