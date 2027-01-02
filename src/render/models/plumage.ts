/** Layered flame feathers, traced from docs/concepts/03-phoenix.webp: the wings, crest, ear fans and tail plume. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geo } from './clay.ts';
import { OWN, ownColour } from './sculpt.ts';
import { PAINT, PAINT_OUT, PAINTED, paintMap } from './paint.ts';
import { ARM, ARM_FAR, PLUME, WING, WING_FAR, type Blade, type Pt } from './traced.ts';

type V = [number, number, number];

/**
 * The concept's studio, for clay that should look lit by it under any sun: a broad key from the right, and the
 * bright window over the viewer's shoulder that draws every rolled edge. `grain` gives the clay its fine tooth.
 */
const STUDIO = `
  float sHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float sNoise(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(sHash(i), sHash(i + vec3(1, 0, 0)), f.x), mix(sHash(i + vec3(0, 1, 0)), sHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(sHash(i + vec3(0, 0, 1)), sHash(i + vec3(1, 0, 1)), f.x), mix(sHash(i + vec3(0, 1, 1)), sHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  // it melts away before it could shimmer at a distance
  float sNear(vec3 p) { return smoothstep(1.8, 0.7, length(fwidth(p))); }
  vec3 sBump(vec3 n, vec3 p) { return (vec3(sNoise(p), sNoise(p + 31.0), sNoise(p + 57.0)) - 0.5) * sNear(p); }
  float sKey(vec3 n) { return smoothstep(-0.25, 0.95, dot(n, vec3(0.76, 0.42, 0.5))); }
  float sWindow(vec3 n, float p) { return pow(max(dot(n, vec3(0.05, 0.49, 0.87)), 0.0), p); }
  // the embers' light, from below on the left: it only shows along an outline
  float sEmber(vec3 n, vec3 v) { return smoothstep(0.3, 0.95, dot(n, vec3(-0.78, -0.58, -0.05))) * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.5); }
  float sEdge(vec3 n, vec3 v) { return pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.5); }
`;

// ------------------------------------------------------------------ traced blades: the wings and the plume
/** Evenly spaced points along a smooth curve through `pts`. */
function along(pts: Pt[], n: number): THREE.Vector2[] {
  return new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(n);
}
/** Columns across a blade: the rolled rim, the swell, and a fine groove for the midrib. */
const COLS = [-1, -0.965, -0.86, -0.5, -0.09, 0, 0.09, 0.5, 0.86, 0.965, 1];
/** and what low quality makes do with */
const FEW = [-1, -0.7, 0, 0.7, 1];
/** Builds thick, rounded blades from their traced outlines; `at` places a blade's point (x, y, height) in the mesh. */
function blades(list: Blade[], thick: number, at: (x: number, y: number, h: number) => V, root = 0, low = false): THREE.BufferGeometry {
  const ROWS = low ? 7 : 16;
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const count = [0, 0, 0];
  const rank = list.map((b) => b.l * 100 + count[b.l]!++);
  const outline = list.map((b) => [...along(b.up, 14), ...along(b.lo, 14).reverse()]);
  /** how far inside (negative) or outside a blade's outline a point lies */
  const edge = (o: THREE.Vector2[], x: number, y: number): number => {
    let d = 1e9;
    let inside = false;
    for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
      const a = o[i]!;
      const b = o[j]!;
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey || 1)));
      d = Math.min(d, Math.hypot(x - a.x - ex * t, y - a.y - ey * t));
      if (a.y > y !== b.y > y && x < (ex * (y - a.y)) / ey + a.x) inside = !inside;
    }
    return inside ? -d : d;
  };
  /** the soft shade a blade gathers where the ones above it press down */
  const shade = (self: number, x: number, y: number): number => {
    let s = 0;
    for (let i = 0; i < list.length; i++) if (rank[i]! > rank[self]!) s = Math.max(s, smooth(0.075, -0.02, edge(outline[i]!, x, y)));
    return s;
  };
  list.forEach((b, self) => {
    const k = rank[self]! % 100;
    const up = along([...b.up].reverse(), ROWS);
    const lo = along([...b.lo].reverse(), ROWS);
    // both callers map (x, y, height) onto a left-handed frame, so a clockwise outline is the one facing out
    const half = ROWS >> 1;
    const flip = (up[half]!.x - lo[half]!.x) * (up[ROWS]!.y - up[0]!.y) - (up[half]!.y - lo[half]!.y) * (up[ROWS]!.x - up[0]!.x) > 0;
    for (const face of [1, -1]) {
      const cols = face > 0 ? (low ? FEW : COLS) : low ? [-1, 0, 1] : [-1, -0.9, 0, 0.9, 1];
      const base = P.length / 3;
      for (let u = 0; u <= ROWS; u++) {
        // rows crowd towards the tip, where the outline turns
        const t = 1 - (1 - u / ROWS) ** 1.25;
        const f = Math.min(ROWS - 1, Math.floor(t * ROWS));
        const e1 = up[f]!.clone().lerp(up[f + 1]!, t * ROWS - f);
        const e2 = lo[f]!.clone().lerp(lo[f + 1]!, t * ROWS - f);
        // clay has no razor edges: a little roundness all along, and a blunt rounded tip
        const ax = up[Math.min(ROWS, f + 1)]!.clone().add(lo[Math.min(ROWS, f + 1)]!).sub(up[Math.max(0, f - 1)]!).sub(lo[Math.max(0, f - 1)]!).normalize();
        const pad = 0.013 * Math.sqrt(1 - t ** 12);
        const side = Math.sign(ax.x * (lo[half]!.y - up[half]!.y) - ax.y * (lo[half]!.x - up[half]!.x)) * pad;
        e1.x += ax.y * side; e1.y -= ax.x * side;
        e2.x -= ax.y * side; e2.y += ax.x * side;
        const wide = e1.distanceTo(e2);
        for (const s of cols) {
          const m = (1 - s) / 2;
          const swell = Math.pow(Math.max(0, 1 - Math.abs(s) ** 3.2), 0.5);
          const rib = Math.abs(s) < 0.05 && face > 0 && t > 0.18 && t < 0.93;
          const full = Math.min(thick, wide * 0.3);
          const h = full * swell - (rib ? Math.min(0.011, full * 0.35) : 0);
          // shingled: each blade's upper edge rides over the one before, its tip lifts a little
          const z = b.l * 0.062 + k * 0.009 + s * Math.min(0.03, wide * 0.1) * (t < 0.9 ? 1 : (1 - t) * 10) + 0.035 * t * t;
          const x = e1.x + (e2.x - e1.x) * m;
          const y = e1.y + (e2.y - e1.y) * m;
          P.push(...at(x, y, z + face * h));
          // the colours meet in rounded patches, as if each tone were laid over the last
          const q = Math.max(0, t - 0.13 * s * s * (1 - t) * 2);
          const tone = q < 0.5 ? b.t[0] + (b.t[1] - b.t[0]) * smooth(0.14, 0.5, q) : b.t[1] + (b.t[2] - b.t[1]) * smooth(0.5, 0.92, q);
          const dark = face > 0 ? Math.max(shade(self, x, y), root * smooth(0.55, 0.05, Math.hypot(x, y)) * 0.8) : 0;
          C.push(tone, Math.max(rib ? 0.8 : 0, dark), Math.abs(s) > 0.94 ? 1 - dark : 0);
        }
      }
      const w = cols.length;
      for (let u = 0; u < ROWS; u++) for (let j = 0; j < w - 1; j++) {
        const q = base + u * w + j;
        if (face > 0 === flip) I.push(q, q + 1, q + w, q + 1, q + w + 1, q + w);
        else I.push(q, q + w, q + 1, q + 1, q + w, q + w + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A soft light round the blades that end bright: flat skirts that fade out from their edges. */
function halo(list: Blade[], reach: number, at: (x: number, y: number, h: number) => V): THREE.BufferGeometry {
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const N = 20;
  const count = [0, 0, 0];
  for (const b of list) {
    const low = b.l * 0.062 + count[b.l]!++ * 0.009;
    const hot = b.t[2] > 0.6 ? 1 : b.t[2] * 0.6;
    const line = [...along([...b.up].reverse(), N), ...along(b.lo, N).slice(1)];
    const mid = line.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(line.length);
    const turn = Math.sign(line.reduce((a, p, i) => { const q = line[(i + 1) % line.length]!; return a + (p.x - mid.x) * (q.y - mid.y) - (p.y - mid.y) * (q.x - mid.x); }, 0));
    const base = P.length / 3;
    line.forEach((p, i) => {
      const a = line[Math.max(0, i - 1)]!;
      const c = line[Math.min(line.length - 1, i + 1)]!;
      const l = Math.hypot(c.x - a.x, c.y - a.y) || 1;
      // at the point itself the normal is the blade's own direction
      const nx = (turn * (c.y - a.y)) / l;
      const ny = (-turn * (c.x - a.x)) / l;
      const t = 1 - Math.abs(i - N) / N;
      for (const [d, f] of [[-0.15, 0], [0, 0.95], [0.12, 0.62], [0.36, 0.26], [1, 0]] as const) {
        P.push(...at(p.x + nx * d * reach, p.y + ny * d * reach, low));
        C.push(1, 1, 1, f * hot * smooth(0.25, 0.75, t));
      }
    });
    for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < 4; j++) {
      const q = base + i * 5 + j;
      I.push(q, q + 1, q + 5, q + 1, q + 6, q + 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
  g.setIndex(I);
  return g;
}
export const wingHalo = (far = false) => geo(`plumage-halo-${far}`, () => halo((far ? WING_FAR : WING).filter((b) => b.l === 0), 0.1, (x, y, h) => [x, y, 0.1 - h]));
export const plumeHalo = () => geo('plumage-tail-halo', () => halo(PLUME.filter((b) => b.l < 2), 0.13, (x, y, h) => [x, h - 0.1, y]));
export const haloMat = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });

/** A wing in its own plane (x out, y up), shoulder at the origin, face to -z (forward); the far one is its partly turned twin. */
export const featherWing = (far = false, low = false) => geo(`plumage-wing-${far}-${low}`, () => blades(far ? WING_FAR : WING, 0.03, (x, y, h) => [x, y, 0.1 - h], 1, low));
/** The arm along the wing's leading edge: squarish and ringed at the shoulder, red and smooth up to its hooked point. */
export const wingArm = (far = false, low = false) => geo(`plumage-arm-${far}-${low}`, () => {
  const A = far ? ARM_FAR : ARM;
  const N = 200;
  const up = along([...A.up].reverse(), N);
  const lo = along([...A.lo].reverse(), N);
  const seams = far ? [0.17, 0.27, 0.36, 0.47] : [0.1, 0.24, 0.35, 0.46];
  const ts = Array.from({ length: low ? 13 : 41 }, (_, i) => i / (low ? 12 : 40)).filter((t) => seams.every((s) => Math.abs(s - t) > 0.014));
  if (!low) for (const s of seams) ts.push(s - 0.012, s - 0.004, s, s + 0.004, s + 0.012);
  ts.sort((a, b) => a - b);
  const M = low ? 8 : 18;
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  for (const t of ts) {
    const a = up[Math.round(t * N)]!;
    const b = lo[Math.round(t * N)]!;
    const ring = seams.some((s) => Math.abs(s - t) < 0.002);
    const w = (a.distanceTo(b) / 2) * (ring ? 0.93 : 1) + 0.002;
    const d = Math.min(0.13, w * 0.95);
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    const dx = (a.x - b.x) / (2 * w);
    const dy = (a.y - b.y) / (2 * w);
    for (let j = 0; j <= M; j++) {
      const q = (j / M) * Math.PI * 2;
      const e = 0.7; // squarer than a tube
      const c = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** e;
      const s = Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** e;
      P.push(cx + dx * w * c, cy + dy * w * c, -0.02 - d * s);
      C.push(smooth(0.4, 0.68, t), ring ? 1 : 0, 0);
    }
  }
  for (let i = 0; i < ts.length - 1; i++) for (let j = 0; j < M; j++) {
    const q = i * (M + 1) + j;
    I.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
});
// ------------------------------------------------------------------ the head's leaves: crest and ear fans
/**
 * Each leaf of the concept's crest and ear fan, traced off the picture into head space: the tone at its quill and
 * at its tip (0 quill colour, 0.5 middle, 1 tip colour), how much its first edge falls towards the quill colour (-1: the paint is mirrored), then stations from quill to tip: the middle of the leaf
 * and half its width, as a vector from the middle to one edge.
 */
type Leaf = [number, number, number, number[][], tile?: number];
// --- traced leaves
const TRACED: Record<string, Leaf> = {
  A: [0.5, 0, 0, [[0.141, 0.416, -0.45, 0, 0, 0], [0.186, 0.485, -0.375, -0.046, -0.004, 0.022], [0.23, 0.545, -0.289, -0.084, 0, 0.038], [0.279, 0.601, -0.184, -0.119, 0.014, 0.049], [0.328, 0.646, -0.062, -0.148, 0.044, 0.055], [0.375, 0.674, 0.07, -0.163, 0.081, 0.059], [0.426, 0.728, 0.205, -0.172, 0.083, 0.058], [0.49, 0.781, 0.325, -0.145, 0.055, 0.048], [0.515, 0.841, 0.431, -0.123, 0.038, 0.044], [0.535, 0.91, 0.502, -0.086, 0.021, 0.031], [0.54, 0.973, 0.543, -0.043, 0.005, 0.014], [0.517, 1.024, 0.568, -0.021, -0.001, 0.005], [0.495, 1.043, 0.579, 0, 0, 0]]],
  B: [0.3, 0, 0, [[0.147, 0.415, -0.46, 0, 0, 0], [0.178, 0.44, -0.42, -0.015, 0.006, 0.013], [0.233, 0.469, -0.36, -0.044, 0.012, 0.026], [0.3, 0.494, -0.268, -0.065, 0.034, 0.037], [0.367, 0.506, -0.148, -0.083, 0.063, 0.045], [0.43, 0.516, -0.021, -0.092, 0.08, 0.049], [0.489, 0.529, 0.098, -0.081, 0.069, 0.048], [0.56, 0.529, 0.189, -0.041, 0.031, 0.027], [0.591, 0.566, 0.275, -0.024, 0.016, 0.017], [0.593, 0.599, 0.336, -0.017, 0.007, 0.009], [0.59, 0.609, 0.366, 0, 0, 0]]],
  C: [0.76, 0.68, 0.14, [[0.03, 0.474, -0.1, 0, 0, 0], [0.078, 0.571, -0.008, -0.05, 0.02, 0.025], [0.131, 0.657, 0.092, -0.073, 0.033, 0.042], [0.191, 0.743, 0.193, -0.094, 0.041, 0.049], [0.236, 0.814, 0.275, -0.099, 0.032, 0.047], [0.291, 0.851, 0.322, -0.056, 0.015, 0.026], [0.304, 0.885, 0.371, -0.033, 0.007, 0.018], [0.299, 0.924, 0.414, -0.024, 0.006, 0.013], [0.294, 0.944, 0.439, 0, 0, 0]]],
  D: [0.95, 0.76, 0.3, [[0.072, 0.49, -0.24, -0.001, 0.003, 0], [0.089, 0.532, -0.2, -0.033, 0.015, 0.025], [0.118, 0.597, -0.15, -0.054, 0.021, 0.025], [0.146, 0.667, -0.08, -0.06, 0.03, 0.025], [0.177, 0.728, -0.01, -0.056, 0.035, 0.025], [0.217, 0.778, 0.05, -0.052, 0.033, 0.025], [0.25, 0.813, 0.09, -0.031, 0.024, 0.012], [0.273, 0.839, 0.11, -0.017, 0.01, 0.012], [0.287, 0.852, 0.12, 0, 0, 0]]],
  E: [1, 0.8, 0.32, [[-0.07, 0.48, -0.12, 0, 0, 0], [-0.08, 0.54, -0.093, -0.067, 0.018, 0.003], [-0.078, 0.612, -0.042, -0.086, 0.031, 0.012], [-0.065, 0.698, 0.028, -0.099, 0.033, 0.023], [-0.038, 0.775, 0.103, -0.113, 0.028, 0.032], [0.002, 0.839, 0.181, -0.123, 0.033, 0.039], [0.067, 0.884, 0.254, -0.115, 0.038, 0.04], [0.125, 0.929, 0.324, -0.094, 0.032, 0.034], [0.154, 0.98, 0.394, -0.065, 0.022, 0.027], [0.164, 1.032, 0.458, -0.039, 0.014, 0.017], [0.163, 1.086, 0.502, -0.015, 0.006, 0.007], [0.15, 1.109, 0.53, 0, 0, 0]]],
  F: [1, 0.95, 0, [[-0.162, 0.733, 0.098, 0, 0, 0], [-0.169, 0.795, 0.178, -0.021, 0.002, 0.006], [-0.165, 0.85, 0.256, -0.034, 0.004, 0.009], [-0.144, 0.896, 0.323, -0.026, 0.003, 0.006], [-0.148, 0.934, 0.383, -0.031, 0.006, 0.007], [-0.141, 0.965, 0.419, -0.012, 0.003, 0.003], [-0.147, 0.975, 0.44, 0, 0, 0]]],
  G: [1, 0.85, 0, [[-0.189, 0.484, -0.15, 0, 0, 0], [-0.185, 0.537, -0.113, -0.03, -0.011, -0.003], [-0.197, 0.602, -0.052, -0.036, -0.008, -0.008], [-0.209, 0.676, 0.028, -0.036, -0.009, -0.012], [-0.2, 0.744, 0.111, -0.024, -0.004, -0.009], [-0.196, 0.796, 0.176, -0.021, -0.001, -0.007], [-0.199, 0.833, 0.217, -0.009, 0.007, -0.004], [-0.204, 0.848, 0.24, 0, 0, 0]]],
  H: [0.5, 0.04, -1, [[-0.09, 0.423, -0.422, 0, 0, 0], [-0.137, 0.476, -0.355, -0.036, 0.009, 0.034], [-0.196, 0.544, -0.266, -0.074, 0.014, 0.056], [-0.258, 0.608, -0.145, -0.103, 0.009, 0.075], [-0.29, 0.674, -0.008, -0.099, 0.008, 0.07], [-0.321, 0.736, 0.144, -0.078, 0.008, 0.054], [-0.384, 0.799, 0.298, -0.051, 0.006, 0.04], [-0.436, 0.853, 0.437, -0.015, 0.003, 0.012], [-0.451, 0.89, 0.521, -0.015, 0.005, 0.009], [-0.462, 0.901, 0.566, 0, 0, 0]]],
  I: [0.5, 0.05, -1, [[-0.094, 0.417, -0.42, 0, 0, 0], [-0.165, 0.447, -0.361, -0.037, -0.014, 0.021], [-0.238, 0.464, -0.29, -0.064, -0.031, 0.032], [-0.313, 0.498, -0.199, -0.077, -0.033, 0.04], [-0.367, 0.549, -0.096, -0.052, -0.015, 0.03], [-0.441, 0.594, 0.041, -0.039, -0.005, 0.027], [-0.5, 0.64, 0.171, -0.025, 0.003, 0.018], [-0.54, 0.679, 0.269, -0.018, 0.006, 0.012], [-0.562, 0.692, 0.324, 0, 0, 0]]],
  e1: [0.25, 0.02, 0, [[0.405, 0.131, 0.317, 0, 0, 0], [0.41, 0.166, 0.341, -0.027, 0.01, 0.016], [0.433, 0.213, 0.374, -0.064, 0.023, 0.025], [0.471, 0.249, 0.417, -0.094, 0.042, 0.036], [0.514, 0.279, 0.471, -0.114, 0.064, 0.045], [0.548, 0.319, 0.535, -0.112, 0.069, 0.047], [0.577, 0.362, 0.603, -0.1, 0.055, 0.045], [0.598, 0.407, 0.67, -0.079, 0.029, 0.037], [0.618, 0.454, 0.728, -0.043, 0.012, 0.02], [0.617, 0.5, 0.771, -0.015, 0.005, 0.006], [0.606, 0.514, 0.8, 0, 0, 0]]],
  e2: [0.3, 0.02, 0, [[0.426, 0.111, 0.28, 0, 0, 0], [0.463, 0.13, 0.323, -0.037, 0.019, 0.013], [0.511, 0.141, 0.371, -0.053, 0.04, 0.018], [0.559, 0.148, 0.425, -0.063, 0.05, 0.022], [0.601, 0.168, 0.483, -0.058, 0.035, 0.02], [0.636, 0.193, 0.535, -0.038, 0.02, 0.013], [0.663, 0.217, 0.57, -0.013, 0.008, 0.005], [0.662, 0.224, 0.588, 0, 0, 0]]],
  e3: [0.32, 0.02, 0, [[0.432, 0.046, 0.264, 0, 0, 0], [0.461, 0.038, 0.3, -0.02, 0.052, 0.009], [0.508, 0.033, 0.342, -0.025, 0.073, 0.011], [0.56, 0.03, 0.392, -0.025, 0.073, 0.012], [0.608, 0.034, 0.445, -0.022, 0.059, 0.012], [0.647, 0.038, 0.494, -0.021, 0.032, 0.01], [0.68, 0.051, 0.529, -0.009, 0.009, 0.005], [0.683, 0.053, 0.548, 0, 0, 0]]],
  e4: [0.25, 0, 0, [[0.424, -0.06, 0.254, 0, 0, 0], [0.445, -0.068, 0.283, -0.002, 0.068, 0], [0.479, -0.084, 0.316, -0.008, 0.068, 0], [0.516, -0.097, 0.354, -0.008, 0.058, 0], [0.548, -0.107, 0.389, -0.012, 0.037, 0], [0.574, -0.113, 0.414, -0.008, 0.011, 0], [0.58, -0.113, 0.43, 0, 0, 0]]],
  e5: [0, 0.05, 0, [[0.354, 0.253, 0.367, 0, 0, 0], [0.365, 0.325, 0.4, -0.039, 0.032, 0.009], [0.393, 0.365, 0.436, -0.041, 0.024, 0.012], [0.433, 0.388, 0.469, -0.019, 0.012, 0.007], [0.443, 0.407, 0.501, -0.013, 0.009, 0.004], [0.449, 0.411, 0.52, 0, 0, 0]]],
};
// --- end of traced leaves
/** Across a leaf, from edge to edge over its face and back underneath: rolled rims, and one half riding over the other at the midrib. */
const LEAF_FULL: [number, number][] = [[-1, 0], [-0.975, 0.5], [-0.87, 0.9], [-0.5, 1.06], [-0.12, 1.14], [-0.055, 1.08], [0.02, 0.5], [0.13, 0.84], [0.5, 0.98], [0.87, 0.86], [0.975, 0.48], [1, 0], [0.8, -0.8], [0, -1], [-0.8, -0.8]];
/** the same for low quality, in eight points */
const LEAF_LOW: [number, number][] = [[-1, 0], [-0.72, 0.95], [-0.08, 1.1], [0.08, 0.7], [0.72, 0.9], [1, 0], [0.55, -0.9], [-0.55, -0.9]];
/** Thick soft clay leaves, `fine` thinner towards their tips. `leaf` = along, across, quill tone, tip tone; `tile` = its place in the painting, or -1. */
function leaves(list: Leaf[], out: (p: number[]) => V, thick = 0.036, N = 30, LEAF = LEAF_FULL, fine = 0): THREE.BufferGeometry {
  const M = LEAF.length;
  const P: number[] = [];
  const L: number[] = [];
  const T: number[] = [];
  const I: number[] = [];
  const c = new THREE.Vector3();
  const w = new THREE.Vector3();
  const n = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (const [t0, t1, lean, st, tile = -1] of list) {
    const line = new THREE.CatmullRomCurve3(st.map((k) => new THREE.Vector3(k[0], k[1], k[2])), false, 'centripetal');
    const half = new THREE.CatmullRomCurve3(st.map((k) => new THREE.Vector3(k[3], k[4], k[5])), false, 'catmullrom', 0.5);
    const face = new THREE.Vector3(...out(st[Math.floor(st.length / 2)]!));
    const base = P.length / 3;
    // stations are uneven, so the paint goes by true length
    const run = line.getLengths(160);
    const along = (t: number) => run[Math.round(t * 160)]! / run[160]!;
    for (let u = 0; u <= N; u++) {
      // stations close up towards the tip, so its hook stays round
      const t = 1 - (1 - u / N) ** 1.6;
      line.getPoint(t, c);
      // the width runs out to a point, blunted by a small round cap
      const last = (st.length - 2) / (st.length - 1);
      const past = Math.max(0, (t - last) / (1 - last));
      half.getPoint(Math.min(t, last), w);
      w.multiplyScalar(Math.max(1 - past, Math.min(1, 0.011 / (w.length() + 1e-6)) * Math.sqrt(1 - past * past)));
      const wide = w.length();
      const trim = tile < 0 ? 0 : Math.min(0.02 / (wide + 1e-6), 0.25); // the leaf's thickness hides part of the picture's outline
      line.getTangent(t, v);
      n.crossVectors(v, w).normalize();
      if (n.dot(face) < 0) n.negate();
      const h = Math.min(thick, wide * 0.7 + 0.002) * (u === N ? 0 : 1) * (1 - fine * t * t);
      const al = along(t);
      const turn = lean < 0 ? -1 : 1;
      const side = Math.max(0, lean) * THREE.MathUtils.smoothstep(al, 0.25, 0.45) * (1 - 0.7 * THREE.MathUtils.smoothstep(al, 0.65, 0.85));
      const ribbed = Math.sin(Math.PI * Math.min(1, t * 1.15));
      for (const [s, up] of LEAF) {
        const flat = Math.sign(up) * Math.min(1, Math.abs(up)); // the rib fades out at both ends
        v.copy(c).addScaledVector(w, s > 0 ? s * (1 - trim) : s).addScaledVector(n, h * (Math.abs(s) < 0.6 && up > 0 ? 1 + (up - 1) * ribbed : flat) + wide * 0.16 * (1 - s * s) * Math.sin(Math.PI * t));
        P.push(v.x, v.y, v.z);
        const tone = (1 - 0.45 * THREE.MathUtils.smoothstep(-up, 0.2, 0.9)); // yellow in the shade goes green: the undersides are redder
        L.push(al, s * turn, (t0 - side * THREE.MathUtils.smoothstep(-s, 0.1, 0.6)) * tone, (t1 - side * THREE.MathUtils.smoothstep(-s, 0.1, 0.6)) * tone);
        T.push(tile);
      }
    }
    for (let u = 0; u < N; u++) for (let k = 0; k < M; k++) {
      const q = base + u * M;
      const k1 = (k + 1) % M;
      I.push(q + k, q + k1, q + k + M, q + k1, q + k1 + M, q + k + M);
    }
    // wind every leaf so that its outside is its front
    v.fromArray(P, base * 3);
    const at = (i: number) => new THREE.Vector3().fromArray(P, i * 3);
    const j = base + Math.floor(N / 2) * M + 3;
    const turn = at(j + 1).sub(at(j)).cross(at(j + M).sub(at(j)));
    if (turn.dot(at(j).sub(at(j + M - 4))) < 0) for (let k = I.length - N * M * 6; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2]!, I[k + 1]!];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('leaf', new THREE.Float32BufferAttribute(L, 4));
  g.setAttribute('tile', new THREE.Float32BufferAttribute(T, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const mirror = ([t0, t1, lean, st, tile]: Leaf): Leaf => [t0, t1, lean, st.map((k) => [-k[0]!, k[1]!, k[2]!, -k[3]!, k[4]!, k[5]!]), tile];
const traced = (...k: string[]): Leaf[] => k.map((n) => { const [a, b, c, d] = TRACED[n]!; return [a, b, c, d, PAINTED.indexOf(n)]; });
/** a low-quality leaf's loops and the points round each */
const coarse = (low: boolean): [number, typeof LEAF_FULL] => low ? [7, LEAF_LOW] : [30, LEAF_FULL];
/**
 * The crest: a flame swept up and back from the forehead gem; head space. The concept shows the far side's leaves
 * nearly edge on; from behind, in `play`, the near side's stand there in their place, so that the flame is full.
 */
export const crest = (horned: boolean, low = false, play = false) => geo(`plumage-crest-${horned}-${low}-${play}`, () => leaves(horned ? traced('D', 'E', 'F', 'G') : play ? [...traced('A', 'B', 'C', 'D', 'E', 'F', 'G'), ...traced('A', 'B', 'C').map(mirror)] : traced('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'), ([x]) => [x! * 2, 0.6, -1], 0.032, ...coarse(low)));
/** A fan of small leaves behind each cheek. */
export const earFans = (low = false) => geo(`plumage-ears-${low}`, () => { const l = traced('e1', 'e2', 'e3', 'e4', 'e5'); return leaves([...l, ...l.map(mirror)], ([x]) => [x!, 0.1, -1], 0.028, ...coarse(low)); });

// ------------------------------------------------------------------ the mane: the back of the flame
/** The feathered head's skull behind the eyes, as `lump` in scripts/sculpt/phoenix-head.mjs shapes it: a distance to its surface. */
function skull(x: number, y: number, z: number): number {
  const back = smooth(-0.25, 0.35, z);
  const wide = (1 - 0.06 * smooth(0.05, 0.45, y)) * (1 - 0.06 * back * smooth(0, 0.5, y));
  const q = [
    Math.abs(x / wide) - 0.275, Math.abs(y - 0.085 - 0.012 * smooth(0, 0.3, z)) - 0.16,
    Math.abs(z + 0.045 + (0.13 * smooth(0, 0.45, y) + 0.05 * smooth(-0.05, -0.3, y)) * back) - 0.24,
  ] as const;
  return (Math.max(q[0], 0) ** 2.5 + Math.max(q[1], 0) ** 2.5 + Math.max(q[2], 0) ** 2.5) ** 0.4 + Math.min(Math.max(...q), 0) - 0.19;
}
const RAD = Math.PI / 180;
/** A point `lift` above the skull, looking out from its middle: `az` degrees round from the back, `el` degrees up. */
function onSkull(az: number, el: number, lift: number): THREE.Vector3 {
  const d = new THREE.Vector3(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD));
  let r = 0.2;
  for (let i = 0; i < 24; i++) r -= skull(d.x * r, 0.08 + d.y * r, d.z * r) * 0.9;
  return d.multiplyScalar(r + lift).add(new THREE.Vector3(0, 0.08, 0));
}
/**
 * A leaf that grows out of the skull at (az, el) and sweeps off it to `tip`, `wide` across. `hook` swings its tip to
 * its own side, as the concept's do; its face looks the way the skull does there, or `look`.
 */
function lock(az: number, el: number, tip: V, wide: number, t0: number, t1: number, hook = 0.12, look?: V): Leaf {
  const root = onSkull(az, el, -0.03);
  const out = onSkull(az, el, 1).sub(root).normalize();
  const end = new THREE.Vector3(...tip);
  const go = end.clone().sub(root);
  const long = go.length();
  // it leaves along the skull, not straight out of it, and lifts off towards the tip
  const ctrl = root.clone().addScaledVector(go, 0.5).addScaledVector(out, 0.2 * long - go.dot(out) * 0.35);
  const line = new THREE.QuadraticBezierCurve3(root, ctrl, end);
  const face = look ? new THREE.Vector3(...look).normalize() : out;
  const W = [0.36, 0.74, 0.97, 1, 0.86, 0.58, 0.28, 0];
  const st = W.map((w, i) => {
    const t = [0, 0.13, 0.3, 0.47, 0.65, 0.81, 0.93, 1][i]!;
    const side = line.getTangent(t).cross(face).normalize().negate();
    const way = side.x * (az || 1) < 0 ? -1 : 1;
    const p = line.getPoint(t).addScaledVector(side, way * hook * long * (t ** 2.6 - 0.45 * Math.sin(Math.PI * t) ** 2));
    side.multiplyScalar(wide * w * 0.5);
    return [p.x, p.y, p.z, side.x, side.y, side.z];
  });
  return [t0, t1, 0, st];
}
/**
 * What the concept cannot show: rows of leaves from the crown down the nape, each row's tips over the next one's
 * quills, so the flame closes over the back of the head. In play (`low` the neck, which lies straight behind) they
 * run on over the first block. Small for the horned relatives, whose crowns are their own.
 */
export const mane = (horned: boolean, low = false, play = false) => geo(`plumage-mane-${horned}-${low}-${play}`, () => {
  const both = (l: Leaf[]) => l.flatMap((k) => [k, mirror(k)]);
  const list: Leaf[] = [
    // the back of the head: long leaves from the crown down, their tips flaring out
    lock(0, 56, [0, 0.06, 0.84], 0.34, 0.55, 0.06, 0),
    ...both(play || horned ? [lock(24, 54, [0.28, 0.08, 0.76], 0.33, 0.5, 0.04, 0.1), lock(48, 48, [0.52, 0.1, 0.62], 0.33, 0.42, 0.02, 0.12), lock(72, 40, [0.68, 0.14, 0.4], 0.3, 0.36, 0, 0.12)]
      // a pose is seen from the front: nothing may stick out round the face that the concept does not show
      : [lock(24, 54, [0.22, 0.08, 0.74], 0.33, 0.5, 0.04, 0.06), lock(46, 46, [0.36, 0.1, 0.62], 0.32, 0.42, 0.02, 0.04)]),
    // the corners under them, beside the neck
    ...both(play || horned ? [lock(42, 12, [0.4, -0.22, 0.56], 0.34, 0.3, 0, 0.1), lock(70, 10, [0.58, -0.16, 0.34], 0.3, 0.3, 0, 0.1)] : [lock(38, 12, [0.3, -0.2, 0.58], 0.34, 0.3, 0, 0.04), lock(62, 4, [0.49, 0.06, 0.52], 0.34, 0.2, 0.05, 0.04)]),
  ];
  // the nape, which the first block hides in play
  if (!play) list.push(lock(0, -4, [0, -0.44, 0.54], 0.34, 0.3, 0, 0), ...both([lock(18, 14, [0.16, -0.24, 0.66], 0.36, 0.34, 0, 0.08)]));
  // the back of the crown stands up against the crest's own leaves, like an opening bud, and hides the quills below:
  // [lean to the side in degrees, length, how far back its tip lies, width, tones, hook]
  const bud = (lean: number, long: number, back: number, wide: number, t0: number, t1: number, hook: number): Leaf =>
    lock(lean * 0.7 + (lean ? 0 : 0.01), 74 - Math.abs(lean) * 0.12, [Math.sin(lean * RAD) * long, 0.42 + Math.cos(lean * RAD) * long, 0.24 + back], wide, t0, t1, hook, [Math.sin(lean * RAD) * 0.5, 0.35, 1]);
  const top: Leaf[] = horned ? [bud(0, 0.34, 0.16, 0.3, 0.9, 0.4, 0), ...both([bud(48, 0.4, 0.14, 0.28, 0.6, 0.1, -0.14)])] : [
    ...both(play ? [bud(26, 0.6, -0.02, 0.29, 0.85, 0.4, -0.12), bud(54, 0.64, 0, 0.28, 0.6, 0.06, -0.16), bud(80, 0.62, 0.02, 0.27, 0.45, 0.02, -0.18)]
      : [bud(24, 0.42, 0.06, 0.29, 0.85, 0.4, -0.1), bud(50, 0.4, 0.06, 0.28, 0.6, 0.06, -0.1), bud(76, 0.34, 0.08, 0.25, 0.45, 0.02, -0.1)]),
    bud(0, play ? 0.62 : 0.46, 0.04, 0.36, 0.86, 0.66, 0), bud(0, 0.38, 0.16, 0.26, 0.8, 0.5, 0),
  ];
  const fine: [number, typeof LEAF_FULL] = low ? [7, LEAF_LOW] : [18, LEAF_FULL];
  return mergeGeometries([leaves(list, ([x, y, z]) => [x! * 0.8, 0.3 + y! * 0.6, 0.35 + z!], 0.032, ...fine, 0.7), leaves(top, ([x]) => [x! * 0.5, 0.1, 1], 0.032, ...fine, 0.7)])!;
});
/** In play the camera follows from behind, along the swept-back crest: there its leaves stand up, so it reads as a flame. */
export function raised(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = src.clone();
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const back = p.getZ(i) + 0.45;
    p.setY(i, 0.42 + 0.65 * (p.getY(i) - 0.42) + 0.35 * back);
    p.setZ(i, 0.45 * back - 0.45);
  }
  g.computeVertexNormals();
  return g;
}
/** And the ear fans open to the side, their faces to the camera. */
export const earsBehind = (low = false) => geo(`plumage-ears-play-${low}`, () => {
  const g = earFans(low).clone();
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.2 + (p.getZ(i) - 0.2) * 0.45);
  g.computeVertexNormals();
  return g;
});
/** Clay for the head's leaves: `own` = the Phoenix's, painted from the concept; the others take quill, middle and tip colours in plain scallops. */
export function leafClay(c: [string, string, string], glow = 0.1, low = false, own = false): THREE.MeshStandardMaterial {
  const m = low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ sheen: 0.08, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd9c8') });
  m.roughness = 0.5;
  if (m instanceof THREE.MeshPhysicalMaterial) m.specularIntensity = 0.4; // matt clay: a white sheen would wash the reds out
  const u = { f0: { value: new THREE.Color(c[0]) }, f1: { value: new THREE.Color(c[1]) }, f2: { value: new THREE.Color(c[2]) }, fGlow: { value: glow }, tPaint2: paintMap(), uOwn: OWN };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 leaf; attribute float tile;\nvarying vec4 vLeaf; varying float vTile; varying vec3 vLeafP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = leaf; vTile = tile; vLeafP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vLeaf; varying float vTile; varying vec3 vLeafP;\nuniform vec3 f0; uniform vec3 f1; uniform vec3 f2; uniform float fGlow; uniform float uOwn;${STUDIO}${own ? PAINT : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lt = vLeaf.x;
        float ls = vLeaf.y;
        float b1 = 0.3 + 0.07 * ls + 0.08 * abs(sin(ls * 3.1 + 0.5));
        float b2 = 0.52 + 0.09 * ls + 0.08 * abs(sin(ls * 2.6 + 1.0));
        float lx = mix(vLeaf.z, vLeaf.w, 0.14 * lt + 0.34 * smoothstep(b1 - 0.02, b1 + 0.025, lt) + 0.52 * smoothstep(b2 - 0.025, b2 + 0.03, lt));
        // the tones lie in washes with soft edges
        float wash = lx * 6.0;
        lx = mix(lx, (floor(wash) + smoothstep(0.32, 0.68, fract(wash))) / 6.0, 0.8);
        vec3 fc = mix(mix(f0, f1, smoothstep(0.0, 0.5, lx)), f2, smoothstep(0.5, 1.0, lx));
        // the midrib: a fine line in a deeper shade of the leaf's own colour, its raised side catching the light
        float ribbed = smoothstep(0.03, 0.12, lt) * smoothstep(0.97, 0.8, lt);
        vec3 rib = mix(vec3(1.0), mix(vec3(0.5, 0.22, 0.16), vec3(0.78, 0.5, 0.3), smoothstep(0.3, 0.8, lx)), smoothstep(0.075, 0.025, abs(ls - 0.01)) * ribbed);
        rib *= 1.0 + 0.3 * smoothstep(0.045, 0.07, -ls) * smoothstep(0.17, 0.09, -ls) * ribbed;
        fc *= rib;
        ${own ? 'diffuseColor.rgb = vec3(0.5);' : 'diffuseColor.rgb *= fc;'}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + sBump(normal, vLeafP * 95.0) * 0.06);
        float lit = sKey(normal);
        ${own ? `vec3 ink = vTile > -0.5 ? leafInk(vTile, vec2(lt, ls * 0.5 + 0.5)) : fc * mix(vec3(0.66, 0.5, 0.4), vec3(1.0), lit);` : 'diffuseColor.rgb *= mix(vec3(0.74, 0.5, 0.34), vec3(0.82, 0.82, 0.68), lit);'}`)
      .replace('#include <emissivemap_fragment>', own ? '' : `#include <emissivemap_fragment>
        totalEmissiveRadiance += fc * (fGlow + vec3(0.34, 0.26, 0.1) * smoothstep(0.45, 1.0, lx));
        totalEmissiveRadiance += diffuseColor.rgb * sWindow(normal, 22.0) * 0.16;
        totalEmissiveRadiance += f1 * vec3(1.2, 1.0, 0.6) * pow(sEmber(normal, normalize(vViewPosition)), 2.2) * 2.4;`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', own ? PAINT_OUT('ink') : ownColour('fc'));
  };
  m.customProgramCacheKey = () => `leaf-clay-${own}`;
  return m;
}
/** The forehead gem: a closed kite-shaped frame with bevelled sides, and a smaller cut gold kite rising out of it to a ridge. */
export const gem = () => geo('plumage-gem', () => {
  // its own axes: from the frame's lower point on the brow, along its length, and out of its face
  const low = new THREE.Vector3(0, 0.28, -0.479);
  const axis = new THREE.Vector3(0, 0.75, 0.6614);
  const face = new THREE.Vector3(0, 0.6614, -0.75);
  /** a kite's top, waist and lower point along the axis, and its half width at the waist */
  type Kite = [top: number, waist: number, low: number, wide: number];
  const FRAME: Kite = [0.6, 0.27, 0, 0.127];
  const GOLD: Kite = [0.43, 0.25, 0.086, 0.085];
  const ARC = 4;
  /** one ring round the kite: pulled towards its middle by `k`, its corners rounded by `r`, `h` above the brow */
  const ring = ([t, m, l, x]: Kite, k: number, r: number, h: number): THREE.Vector3[] => {
    const C = [[0, t], [x, m], [0, l], [-x, m]].map(([p, q]) => new THREE.Vector2(p! * (1 - k), m + (q! - m) * (1 - k)));
    return C.flatMap((c, i) => {
      const a = C[(i + 3) % 4]!.clone().sub(c).setLength(r).add(c);
      const b = C[(i + 1) % 4]!.clone().sub(c).setLength(r).add(c);
      return Array.from({ length: ARC + 1 }, (_, j) => {
        const p = a.clone().lerp(c, j / ARC).lerp(c.clone().lerp(b, j / ARC), j / ARC);
        return low.clone().addScaledVector(axis, p.y).addScaledVector(face, h).setX(p.x);
      });
    });
  };
  const rings: [THREE.Vector3[], string][] = [
    [ring(FRAME, 0, 0.016, -0.12), '#e0560c'], [ring(FRAME, 0, 0.016, 0.02), '#ec6a14'], [ring(FRAME, 0.03, 0.014, 0.03), '#ff9038'], [ring(FRAME, 0.06, 0.012, 0.033), '#f57a1e'],
    [ring(GOLD, -0.09, 0.008, 0.05), '#f0701a'], [ring(GOLD, -0.03, 0.007, 0.047), '#b84404'], [ring(GOLD, 0, 0.007, 0.055), '#ee8a10'], [ring(GOLD, 0.03, 0.006, 0.061), '#ffcf48'],
    [ring(GOLD, 0.09, 0.011, 0.064), '#fcae1c'], [ring(GOLD, 0.94, 0.003, 0.1), '#fdb524'],
  ];
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const c = new THREE.Color();
  const n = (ARC + 1) * 4;
  rings.forEach(([pts, hex], r) => pts.forEach((p, i) => {
    P.push(p.x, p.y, p.z);
    C.push(...c.set(hex).toArray());
    if (!r) return;
    const [a, b] = [(r - 1) * n + i, (r - 1) * n + ((i + 1) % n)];
    I.push(a, b, a + n, b, b + n, a + n);
  }));
  const top = (rings.length - 1) * n;
  for (let i = 1; i < n - 1; i++) I.push(top, top + i, top + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
});
/** Polished gold and orange glaze. */
export function gemClay(): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, specularIntensity: 0.3 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGemP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGemP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGemP;${STUDIO}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float gold = smoothstep(0.3, 0.45, diffuseColor.g);
        normal = normalize(normal + sBump(normal, vGemP * 110.0) * mix(0.05, 0.16, gold));
        diffuseColor.rgb *= mix(vec3(0.84, 0.7, 0.5), mix(vec3(0.92, 0.96, 0.85), vec3(0.98, 1.16, 1.15), gold), sKey(normal));
        // the ridge, bright from point to point
        float ridge = gold * smoothstep(0.0065, 0.002, abs(vGemP.x));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.78, 0.26), ridge * 0.7);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * (0.04 + 0.22 * gold + 0.12 * ridge) + mix(diffuseColor.rgb, vec3(1.0, 0.92, 0.6), 0.5) * sWindow(normal, 20.0) * (0.08 + 0.1 * gold);`);
  };
  m.customProgramCacheKey = () => 'gem-clay';
  return m;
}
/** The plume at the end of the tail, pointing back along +z, its face up; a smaller fan droops behind it for fullness. */
export const tailPlume = (low = false) => geo(`plumage-tail-${low}`, () => {
  const at = (x: number, y: number, h: number): V => [x, h - 0.1, y];
  const face = blades(PLUME, 0.035, at, 0, low);
  const under = blades(PLUME.filter((b) => b.l < 2).map((b): Blade => ({ ...b, l: 0, up: b.up.map(([x, y]) => [-x * 0.7, y * 0.7]), lo: b.lo.map(([x, y]) => [-x * 0.7, y * 0.7]) })), 0.03, (x, y, h) => at(x, y, h - 0.07 - y * 0.35), 0, low);
  return mergeGeometries([face, under])!;
});

/** Feather clay: quill, middle and tip colours along each feather, a shaded rib, and a glowing rim. */
export function featherClay(c: [string, string, string], glow = 0.12, low = false): THREE.MeshStandardMaterial {
  const m = low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ sheen: 0.3, sheenRoughness: 0.5 });
  m.roughness = 0.5;
  m.side = THREE.DoubleSide;
  const u = { f0: { value: new THREE.Color(c[0]) }, f1: { value: new THREE.Color(c[1]) }, f2: { value: new THREE.Color(c[2]) }, fGlow: { value: glow }, uOwn: OWN };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tone;\nvarying vec3 vTone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = tone;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTone;\nuniform vec3 f0; uniform vec3 f1; uniform vec3 f2; uniform float fGlow; uniform float uOwn;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        // tones settle into soft-edged steps, like washes of glaze
        float ft = vTone.x * 7.0;
        ft = mix(vTone.x, (floor(ft) + smoothstep(0.3, 0.7, fract(ft))) / 7.0, 0.65);
        vec3 fc = mix(mix(f0, f1, smoothstep(0.0, 0.5, ft)), f2, smoothstep(0.45, 1.0, ft));
        fc *= mix(vec3(1.0), vec3(0.66, 0.42, 0.34), clamp(vTone.y, 0.0, 1.0) * 0.85);
        fc = mix(fc, mix(f2, vec3(1.0, 0.95, 0.7), 0.4), smoothstep(0.2, 0.9, vTone.z) * smoothstep(0.1, 0.7, ft) * 0.6);
        diffuseColor.rgb *= fc;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fc * fGlow * (0.5 + vTone.x + vTone.z * 2.0 * smoothstep(0.1, 0.7, vTone.x)) * (1.0 - 0.6 * vTone.y);')
      .replace('#include <opaque_fragment>', ownColour('fc'));
  };
  m.customProgramCacheKey = () => 'feather-clay';
  return m;
}

/** The Phoenix's head clay, painted from the concept; the inside of its mouth stays dark. */
export function embered(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const own = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.uniforms.tPaint2 = paintMap();
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>${STUDIO}${PAINT}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + sBump(normal, vClayP * 95.0) * 0.07);
        vec3 ink = faceInk(vClayP);
        diffuseColor.rgb = vec3(0.5);
        ink = mix(ink, vec3(0.07, 0.006, 0.003), smoothstep(0.5, 0.9, vRegion.g));`)
      .replace('#include <opaque_fragment>', PAINT_OUT('ink'));
  };
  m.customProgramCacheKey = () => `${key}-embered`;
  return m;
}

/**
 * The feathered dragons' body clay: blocks curve with the spine instead of only wedging, the belly is satin
 * gilding with a fine sparkle, and the joints sink into a deep warm shade.
 */
export function gilded(m: THREE.MeshStandardMaterial, glow: number, warm: string, paint = false): THREE.MeshStandardMaterial {
  const own = m.onBeforeCompile;
  if (m instanceof THREE.MeshPhysicalMaterial) m.sheen = 0.1;
  const u = { gGlow: { value: glow }, gWarm: { value: new THREE.Color(warm) }, tPaint2: paintMap() };
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('transformed.z *= 1.0 + dot(bend.xy, position.xy);', `transformed.z *= 1.0 + dot(bend.xy, position.xy);${paint ? '' : '\ntransformed.xy -= bend.xy * position.z * position.z * 0.36;'}`);
    if (paint) return gild(s);
    // the belly meets the back at one height: cut the colours there in the shader, crisper than the mesh could
    s.fragmentShader = s.fragmentShader.replaceAll('vRegion.r', 'gBelly').replaceAll('vRegion.g', '0.0')
      .replace('#include <common>', `#include <common>
        uniform float gGlow; uniform vec3 gWarm;${STUDIO}
        #define gBelly smoothstep(-0.21, -0.23, vClayP.y)
        #define gSeam smoothstep(0.11, 0.0, abs(vClayP.y + 0.22))`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor - 0.1, 0.36, gBelly);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.1, gBelly);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 gp = vClayP * 46.0;
        float fine = sNoise(gp) * 0.6 + sNoise(gp * 1.9) * 0.4 - 0.5;
        normal = normalize(normal + sBump(normal, gp) * mix(0.05, 0.2, gBelly));
        float lit = sKey(normal);
        float ember = min(1.0, gGlow * 2.0);
        vec3 inShade = mix(vec3(0.86, 0.62, 0.5), vec3(1.0, 0.68, 0.3), gBelly);
        vec3 inLight = mix(vec3(0.94, 0.92, 0.9), vec3(1.0, 1.1, 0.98), gBelly);
        diffuseColor.rgb *= mix(vec3(1.0), mix(inShade, inLight, lit), ember);
        diffuseColor.rgb *= 1.0 + fine * sNear(gp) * mix(vec3(0.2), mix(vec3(0.35), vec3(0.2, 0.6, 1.5), ember), gBelly); // in a strong light only a change of hue shows
        // both clays deepen where they turn in to a joint: along the seam, and where block meets block
        float joint = max(gSeam * mix(0.15, 1.0, gBelly), smoothstep(0.385, 0.475, abs(vClayP.z)));
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.72, 0.5, 0.4), vec3(0.96, 0.68, 0.32), gBelly), joint * (0.35 + 0.65 * ember));
        diffuseColor.rgb *= 1.0 + vRegion.b * (1.0 - gBelly) * lit * ember * vec3(0.25, 0.8, 0.7);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float spark = smoothstep(0.74, 0.9, sNoise(gp * 1.5)) * sNear(gp * 1.2);
        vec3 shine = mix(diffuseColor.rgb, mix(vec3(1.0), vec3(1.0, 0.9, 0.56), ember), 0.7 * gBelly);
        totalEmissiveRadiance += shine * (sWindow(normal, mix(30.0, 48.0, gBelly)) * mix(0.2, 0.85, gBelly) + gBelly * 0.1 * sWindow(normal, 7.0) + spark * gBelly * 0.34 * (0.2 + 1.3 * lit)) * (0.3 + 0.7 * ember);
        totalEmissiveRadiance += gWarm * gBelly * (1.0 - 0.7 * lit) * gGlow * 0.5; // its shade stays warm
        // the gold throws its light back onto the clay beside it
        float beside = smoothstep(-0.22, -0.175, vClayP.y) * smoothstep(-0.03, -0.14, vClayP.y) * (1.0 - smoothstep(0.38, 0.47, abs(vClayP.z)));
        totalEmissiveRadiance += gWarm * vec3(0.95, 0.5, 0.5) * beside * gGlow * (0.3 + 0.55 * vRegion.b) * smoothstep(-0.2, 0.7, normal.z);
        totalEmissiveRadiance += gWarm * gGlow * (sEdge(normal, normalize(vViewPosition)) * 0.5 + sEmber(normal, normalize(vViewPosition)) * 1.1);`);
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-gilded-${paint}`;
  return m;
}
/**
 * The Phoenix's own finish on its pillows (scripts/sculpt/phoenix-body.mjs), as the concept's studio lights them: satin
 * orange-red clay that turns brighter where it rolls in to the gold, and gilding with one broad soft highlight. No
 * outlines: every tone follows from which way the clay faces, how near the other pillow is, and how near the next block.
 */
function gild(s: { vertexShader: string; fragmentShader: string }): void {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUpright; varying vec3 vGrain;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vUpright = normalize((viewMatrix * modelMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz).y;
    vGrain = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) * 50.0 + instanceMatrix[3].xyz * 31.0;`);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying float vUpright; varying vec3 vGrain;${STUDIO}${PAINT}
      vec3 sRgb(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float gold = step(0.5, vRegion.r);
      float near = vRegion.g;
      float away = abs(vClayP.z);
      float lies = smoothstep(0.4, 0.9, vUpright); // where the body lies down, its gilding lights the red from below
      float fine = (sNoise(vGrain) * 0.55 + sNoise(vGrain * 2.1) * 0.45 - 0.5) * sNear(vGrain);
      normal = normalize(normal + sBump(normal, vGrain) * mix(0.03, 0.06, gold));
      vec3 n = normal;
      // the embers' light, from below on the left, along the outlines only
      float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5) * smoothstep(-0.1, 0.5, -n.x * 0.8 - n.y * 0.6);
      vec3 ink;
      if (gold < 0.5) {
        float joint = smoothstep(0.33, 0.5, away);
        ink = mix(sRgb(193.0, 56.0, 13.0), sRgb(222.0, 98.0, 56.0), smoothstep(0.3, 0.95, n.y));
        ink = mix(ink, sRgb(158.0, 38.0, 6.0), 0.6 * smoothstep(-0.25, -0.9, n.y));
        ink = mix(ink, sRgb(243.0, 98.0, 24.0), smoothstep(0.7, 0.97, near) * (0.95 - 0.5 * joint));
        ink = mix(ink, sRgb(236.0, 92.0, 14.0), lies * 0.7 * smoothstep(0.4, 0.92, near));
        ink = mix(ink, sRgb(255.0, 158.0, 104.0), 0.36 * exp(-190.0 * (1.0 - dot(n, normalize(vec3(-0.2, 0.1, 0.97))))) * smoothstep(0.66, 0.84, near) * (1.0 - lies));
        ink *= mix(vec3(1.0), vec3(0.52, 0.15, 0.07), joint);
        ink = mix(ink, sRgb(255.0, 150.0, 52.0), min(1.0, rim * (2.2 - 1.1 * joint)));
        ink *= 1.0 + fine * 0.14;
      } else {
        ink = mix(sRgb(233.0, 162.0, 54.0), sRgb(250.0, 194.0, 88.0), smoothstep(-0.05, 0.7, n.y));
        ink = mix(ink, sRgb(206.0, 132.0, 42.0), smoothstep(0.0, -0.8, n.y));
        ink = mix(ink, sRgb(241.0, 152.0, 38.0), 0.9 * smoothstep(0.15, 0.7, -n.x));
        float off = 1.0 - dot(n, normalize(vec3(0.27, 0.4, 0.87)));
        ink = mix(ink, sRgb(255.0, 222.0, 120.0), 0.45 * exp(-11.0 * off));
        ink = mix(ink, sRgb(255.0, 242.0, 172.0), 0.85 * exp(-38.0 * off));
        ink *= mix(vec3(1.0), vec3(0.72, 0.35, 0.09), smoothstep(0.38, 0.5, away));
        ink *= mix(vec3(1.0), mix(vec3(0.85, 0.55, 0.22), vec3(0.9, 0.62, 0.3), lies), smoothstep(0.55, 1.0, near));
        ink = mix(ink, sRgb(255.0, 214.0, 90.0), 0.9 * lies * smoothstep(0.83, 0.97, near));
        ink *= mix(vec3(1.0), vec3(0.87, 0.68, 0.45), lies * smoothstep(0.75, 0.2, near)); // it deepens towards the floor
        ink = mix(ink, sRgb(255.0, 206.0, 96.0), min(1.0, rim * 1.5));
        ink *= 1.0 + fine * vec3(0.16, 0.26, 0.7);
        ink += sRgb(150.0, 140.0, 95.0) * smoothstep(0.8, 0.96, sNoise(vGrain * 1.7 + 9.0)) * sNear(vGrain * 1.5);
      }
      ink *= vColor.rgb;
      diffuseColor.rgb = vec3(0.5);`)
    .replace('#include <opaque_fragment>', PAINT_OUT('ink'));
}
