/** Layered flame feathers, traced from docs/concepts/03-phoenix.webp: the wings, crest, ear fans and tail plume. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geo } from './clay.ts';
import { OWN, ownColour } from './sculpt.ts';
import { ARM, ARM_FAR, PLUME, WING, WING_FAR, type Blade, type Pt } from './traced.ts';

type V = [number, number, number];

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
type Leaf = [number, number, number, number[][]];
// --- traced leaves
const TRACED: Record<string, Leaf> = {
  A: [0.5, 0, 0, [[0.147, 0.418, -0.45, -0.001, 0.004, 0], [0.209, 0.49, -0.37, -0.041, 0.032, 0.03], [0.292, 0.593, -0.2, -0.074, 0.073, 0.05], [0.367, 0.671, 0.04, -0.08, 0.117, 0.06], [0.442, 0.73, 0.25, -0.07, 0.125, 0.06], [0.502, 0.805, 0.41, -0.065, 0.112, 0.05], [0.543, 0.897, 0.51, -0.065, 0.077, 0.035], [0.539, 0.978, 0.56, -0.049, 0.035, 0.015], [0.511, 1.017, 0.575, -0.031, 0.001, 0.005], [0.501, 1.049, 0.58, 0, 0, 0]]],
  B: [0.3, 0, 0, [[0.143, 0.417, -0.46, 0, 0.003, 0], [0.225, 0.463, -0.4, -0.004, 0.031, 0.025], [0.324, 0.509, -0.27, -0.009, 0.058, 0.04], [0.397, 0.517, -0.07, -0.043, 0.081, 0.05], [0.487, 0.528, 0.1, -0.064, 0.07, 0.05], [0.549, 0.56, 0.25, -0.048, 0.041, 0.04], [0.582, 0.594, 0.34, -0.024, 0.015, 0.015], [0.588, 0.599, 0.35, -0.014, 0.011, 0.005], [0.592, 0.61, 0.37, 0, 0, 0]]],
  C: [0.76, 0.68, 0.14, [[0.027, 0.516, -0.1, -0.001, 0.02, 0], [0.066, 0.628, 0.02, -0.059, 0.037, 0.04], [0.146, 0.734, 0.16, -0.066, 0.049, 0.05], [0.225, 0.819, 0.29, -0.076, 0.039, 0.05], [0.287, 0.889, 0.38, -0.049, 0.02, 0.03], [0.296, 0.924, 0.425, -0.022, 0.01, 0.01], [0.298, 0.945, 0.44, 0, 0, 0]]],
  D: [0.95, 0.76, 0.3, [[0.087, 0.529, -0.24, 0, 0.02, 0], [0.113, 0.615, -0.18, -0.039, 0.032, 0.025], [0.173, 0.712, -0.09, -0.05, 0.03, 0.035], [0.235, 0.786, 0, -0.055, 0.024, 0.035], [0.272, 0.822, 0.06, -0.03, 0.015, 0.02], [0.298, 0.85, 0.11, -0.012, 0.005, 0.008], [0.306, 0.862, 0.13, 0, 0, 0]]],
  E: [1, 0.8, 0.32, [[-0.031, 0.538, -0.12, -0.04, 0.017, 0], [-0.066, 0.653, 0, -0.107, 0.017, 0.02], [-0.034, 0.752, 0.08, -0.137, 0.023, 0.03], [0.014, 0.836, 0.19, -0.149, 0.034, 0.04], [0.074, 0.923, 0.3, -0.143, 0.036, 0.05], [0.12, 1, 0.42, -0.101, 0.019, 0.04], [0.144, 1.067, 0.5, -0.045, 0.006, 0.02], [0.147, 1.085, 0.52, -0.028, 0.004, 0.01], [0.152, 1.109, 0.53, 0, 0, 0]]],
  F: [1, 0.95, 0, [[-0.138, 0.692, 0.05, -0.043, 0.008, 0], [-0.155, 0.838, 0.25, -0.049, 0.003, 0.01], [-0.154, 0.919, 0.37, -0.036, 0.007, 0.01], [-0.153, 0.957, 0.425, -0.016, 0.004, 0.005], [-0.15, 0.976, 0.44, 0, 0, 0]]],
  G: [1, 0.85, 0, [[-0.154, 0.527, -0.15, -0.033, 0.006, 0], [-0.192, 0.609, -0.05, -0.042, -0.002, -0.01], [-0.211, 0.698, 0.06, -0.034, 0.001, -0.015], [-0.209, 0.792, 0.18, -0.03, -0.009, -0.01], [-0.21, 0.828, 0.23, -0.011, 0.003, -0.005], [-0.207, 0.847, 0.24, 0, 0, 0]]],
  H: [0.5, 0.04, -1, [[-0.073, 0.39, -0.45, -0.003, 0.003, 0], [-0.149, 0.492, -0.36, -0.061, -0.023, 0.04], [-0.249, 0.614, -0.16, -0.116, -0.012, 0.08], [-0.332, 0.706, 0.08, -0.135, -0.017, 0.09], [-0.416, 0.793, 0.31, -0.089, -0.01, 0.07], [-0.452, 0.866, 0.49, -0.043, -0.003, 0.025], [-0.457, 0.888, 0.54, -0.02, 0.005, 0.01], [-0.464, 0.904, 0.57, 0, 0, 0]]],
  I: [0.5, 0.05, -1, [[-0.075, 0.387, -0.45, -0.004, 0.003, 0], [-0.168, 0.455, -0.36, -0.024, -0.025, 0.025], [-0.291, 0.495, -0.23, -0.041, -0.065, 0.04], [-0.422, 0.564, -0.04, -0.059, -0.054, 0.05], [-0.52, 0.626, 0.17, -0.05, -0.031, 0.035], [-0.554, 0.677, 0.29, -0.016, 0.003, 0.01], [-0.567, 0.695, 0.33, 0, 0, 0]]],
  e1: [0.25, 0.02, 0, [[0.36, 0.213, 0.278, 0.001, 0.018, 0], [0.433, 0.227, 0.37, -0.045, 0.054, 0.025], [0.512, 0.281, 0.46, -0.08, 0.079, 0.048], [0.572, 0.345, 0.58, -0.077, 0.072, 0.048], [0.606, 0.426, 0.7, -0.058, 0.054, 0.036], [0.612, 0.482, 0.77, -0.03, 0.02, 0.012], [0.606, 0.501, 0.79, -0.017, 0.011, 0.005], [0.605, 0.514, 0.8, 0, 0, 0]]],
  e2: [0.3, 0.02, 0, [[0.37, 0.154, 0.219, 0.002, 0.02, 0], [0.483, 0.149, 0.34, -0.01, 0.044, 0.015], [0.572, 0.151, 0.43, -0.017, 0.055, 0.025], [0.628, 0.172, 0.53, -0.019, 0.042, 0.018], [0.657, 0.21, 0.58, -0.012, 0.009, 0.005], [0.669, 0.22, 0.59, 0, 0, 0]]],
  e3: [0.32, 0.02, 0, [[0.38, 0.082, 0.21, 0.003, 0.025, 0], [0.503, 0.031, 0.33, -0.002, 0.066, 0.012], [0.59, 0.024, 0.42, -0.001, 0.069, 0.012], [0.644, 0.035, 0.5, -0.01, 0.038, 0.012], [0.67, 0.05, 0.54, -0.007, 0.013, 0.005], [0.686, 0.054, 0.55, 0, 0, 0]]],
  e4: [0.25, 0, 0, [[0.38, -0.008, 0.189, 0.003, 0.025, 0], [0.468, -0.073, 0.3, 0.007, 0.071, 0], [0.532, -0.1, 0.37, -0.008, 0.045, 0], [0.56, -0.12, 0.42, -0.005, 0.017, 0], [0.579, -0.122, 0.43, 0, 0, 0]]],
  e5: [0, 0.05, 0, [[0.3, 0.29, 0.354, -0.001, 0.021, 0], [0.384, 0.359, 0.42, -0.035, 0.043, 0.015], [0.428, 0.402, 0.49, -0.03, 0.018, 0.01], [0.444, 0.414, 0.52, 0, 0, 0]]],
};
// --- end of traced leaves
/** Thick soft clay leaves: rounded edges, a pressed midrib, `fine` (0..1) thinning to the tip. `leaf` = along, across, quill tone, tip tone. */
function leaves(list: Leaf[], out: (p: number[]) => V, thick = 0.032, N = 24, M = 12, fine = 0): THREE.BufferGeometry {
  const P: number[] = [];
  const L: number[] = [];
  const I: number[] = [];
  const c = new THREE.Vector3();
  const w = new THREE.Vector3();
  const n = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (const [t0, t1, lean, st] of list) {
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
      // round caps: the width runs out in a curve after the last station
      const past = Math.max(0, t * (st.length - 1) - (st.length - 2));
      half.getPoint(Math.min(t, (st.length - 2) / (st.length - 1)), w).multiplyScalar(Math.sqrt(1 - past * past));
      const wide = w.length();
      line.getTangent(t, v);
      n.crossVectors(v, w).normalize();
      if (n.dot(face) < 0) n.negate();
      const h = Math.min(thick, wide * 0.75 + 0.002) * (u === N ? 0 : 1) * (1 - fine * t * t);
      const al = along(t);
      const turn = lean < 0 ? -1 : 1;
      const side = Math.max(0, lean) * THREE.MathUtils.smoothstep(al, 0.25, 0.45) * (1 - 0.7 * THREE.MathUtils.smoothstep(al, 0.65, 0.85));
      for (let k = 0; k < M; k++) {
        const a = (k / M) * Math.PI * 2;
        const s = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.75;
        const up = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6;
        const rib = up > 0 ? 0.3 * Math.exp(-((s / 0.16) ** 2)) * Math.sin(Math.PI * t) : 0;
        v.copy(c).addScaledVector(w, s).addScaledVector(n, h * up * (1 - rib) + wide * 0.16 * (1 - s * s) * Math.sin(Math.PI * t));
        P.push(v.x, v.y, v.z);
        const tone = (1 - 0.45 * THREE.MathUtils.smoothstep(-up, 0.2, 0.9)); // yellow in the shade goes green: the undersides are redder
        L.push(al, s * turn, (t0 - side * THREE.MathUtils.smoothstep(-s, 0.1, 0.6)) * tone, (t1 - side * THREE.MathUtils.smoothstep(-s, 0.1, 0.6)) * tone);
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
    if (turn.dot(at(j).sub(at(j + M / 2))) < 0) for (let k = I.length - N * M * 6; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2]!, I[k + 1]!];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('leaf', new THREE.Float32BufferAttribute(L, 4));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const mirror = ([t0, t1, lean, st]: Leaf): Leaf => [t0, t1, lean, st.map((k) => [-k[0]!, k[1]!, k[2]!, -k[3]!, k[4]!, k[5]!])];
const traced = (...k: string[]): Leaf[] => k.map((n) => TRACED[n]!);
/** The crest: a flame swept up and back from the forehead gem; head space. */
/** a low-quality leaf's loops and the points round each */
const LOW: [number, number] = [7, 8];
export const crest = (horned: boolean, low = false) => geo(`plumage-crest-${horned}-${low}`, () => leaves(horned ? traced('D', 'E', 'F', 'G') : traced('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'), ([x]) => [x! * 2, 0.6, -1], 0.032, ...(low ? LOW : [])));
/** A fan of small leaves behind each cheek. */
export const earFans = (low = false) => geo(`plumage-ears-${low}`, () => { const l = traced('e1', 'e2', 'e3', 'e4', 'e5'); return leaves([...l, ...l.map(mirror)], ([x]) => [x!, 0.1, -1], 0.028, ...(low ? LOW : [])); });

// ------------------------------------------------------------------ the mane: the back of the flame
/** The feathered head's skull behind the eyes, as scripts/sculpt/phoenix-head.mjs shapes it: a distance to its surface. */
function skull(x: number, y: number, z: number): number {
  const back = smooth(-0.3, 0.35, z);
  const wide = (1 + (0.97 - 0.17 * back - 1) * smooth(0, 0.5, y)) * (1 - 0.08 * smooth(0, -0.3, y));
  const q = [Math.abs(x / wide) - 0.27, Math.abs(y - 0.085) - 0.165, Math.abs(z + 0.03 + (0.12 * smooth(0, 0.6, y) + 0.07 * smooth(0, -0.3, y)) * back) - 0.22] as const;
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - 0.22;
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
    ...both([lock(24, 54, [0.28, 0.08, 0.76], 0.33, 0.5, 0.04, 0.1), lock(48, 48, [0.52, 0.1, 0.62], 0.33, 0.42, 0.02, 0.12), lock(72, 40, [0.68, 0.14, 0.4], 0.3, 0.36, 0, 0.12)]),
    // the corners under them, beside the neck
    ...both([lock(42, 12, [0.4, -0.22, 0.56], 0.34, 0.3, 0, 0.1), lock(70, 10, [0.58, -0.16, 0.34], 0.3, 0.3, 0, 0.1)]),
  ];
  // the nape, which the first block hides in play
  if (!play) list.push(lock(0, -4, [0, -0.44, 0.54], 0.34, 0.3, 0, 0), ...both([lock(18, 14, [0.16, -0.24, 0.66], 0.36, 0.34, 0, 0.08)]));
  // the back of the crown stands up against the crest's own leaves, like an opening bud, and hides the quills below:
  // [lean to the side in degrees, length, how far back its tip lies, width, tones, hook]
  const bud = (lean: number, long: number, back: number, wide: number, t0: number, t1: number, hook: number): Leaf =>
    lock(lean * 0.7 + (lean ? 0 : 0.01), 74 - Math.abs(lean) * 0.12, [Math.sin(lean * RAD) * long, 0.42 + Math.cos(lean * RAD) * long, 0.24 + back], wide, t0, t1, hook, [Math.sin(lean * RAD) * 0.5, 0.35, 1]);
  const top: Leaf[] = horned ? [bud(0, 0.34, 0.16, 0.3, 0.9, 0.4, 0), ...both([bud(48, 0.4, 0.14, 0.28, 0.6, 0.1, -0.14)])] : [
    ...both([bud(26, 0.6, -0.02, 0.29, 0.85, 0.4, -0.12), bud(54, 0.64, 0, 0.28, 0.6, 0.06, -0.16), bud(80, 0.62, 0.02, 0.27, 0.45, 0.02, -0.18)]),
    bud(0, 0.62, 0.04, 0.36, 0.86, 0.66, 0), bud(0, 0.38, 0.16, 0.26, 0.8, 0.5, 0),
  ];
  const fine: [number, number] = low ? [7, 8] : [18, 12];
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
/** Clay for the head's leaves: quill, middle and tip colours in soft painted scallops, a pressed midrib. */
export function leafClay(c: [string, string, string], glow = 0.1, low = false): THREE.MeshStandardMaterial {
  const m = low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ sheen: 0.08, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd9c8') });
  m.roughness = 0.55;
  if (m instanceof THREE.MeshPhysicalMaterial) m.specularIntensity = 0.4; // matt clay: a white sheen would wash the reds out
  const u = { f0: { value: new THREE.Color(c[0]) }, f1: { value: new THREE.Color(c[1]) }, f2: { value: new THREE.Color(c[2]) }, fGlow: { value: glow }, uOwn: OWN };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 leaf;\nvarying vec4 vLeaf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = leaf;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vLeaf;\nuniform vec3 f0; uniform vec3 f1; uniform vec3 f2; uniform float fGlow; uniform float uOwn;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lt = vLeaf.x;
        float ls = abs(vLeaf.y);
        float b1 = 0.3 + 0.07 * vLeaf.y + 0.08 * abs(sin(vLeaf.y * 3.1 + 0.5));
        float b2 = 0.52 + 0.09 * vLeaf.y + 0.08 * abs(sin(vLeaf.y * 2.6 + 1.0));
        float k = 0.14 * lt + 0.34 * smoothstep(b1 - 0.02, b1 + 0.025, lt) + 0.52 * smoothstep(b2 - 0.025, b2 + 0.03, lt);
        float lx = mix(vLeaf.z, vLeaf.w, k);
        vec3 fc = mix(mix(f0, f1, smoothstep(0.0, 0.5, lx)), f2, smoothstep(0.5, 1.0, lx));
        fc *= 1.0 - 0.5 * smoothstep(0.06, 0.02, ls) * smoothstep(0.03, 0.1, lt) * smoothstep(0.97, 0.85, lt);
        fc *= 1.0 + 0.16 * smoothstep(0.05, 0.09, vLeaf.y) * smoothstep(0.17, 0.1, vLeaf.y) * smoothstep(0.1, 0.25, lt) * smoothstep(0.95, 0.75, lt);
        fc = mix(fc, mix(f1, f2, 0.15 + 0.5 * lx), smoothstep(0.86, 1.0, -vLeaf.y) * 0.45);
        fc = mix(fc, f1, smoothstep(0.9, 1.0, vLeaf.y) * 0.3);
        diffuseColor.rgb *= fc;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // light comes through a leaf from above, so its shaded side never goes grey
        float under = 0.5 - 0.5 * dot(normal, viewMatrix[1].xyz);
        totalEmissiveRadiance += fc * (fGlow + vec3(0.34, 0.24, 0.2) * under * under);`)
      .replace('#include <opaque_fragment>', ownColour('fc'));
  };
  m.customProgramCacheKey = () => 'leaf-clay';
  return m;
}
/** The forehead gem: a kite of gold in a bevelled orange rim, lying back along the brow. */
export const gem = () => geo('plumage-gem', () => {
  const low = new THREE.Vector3(0, 0.3, -0.5);
  const high = new THREE.Vector3(0, 0.74, -0.11);
  const axis = high.clone().sub(low);
  const up = new THREE.Vector3(0, axis.z * -1, axis.y).normalize().negate();
  // a kite's corner: top, right, bottom, left, at a size and a height above the brow
  const kite = (size: number, wide: number, h: number): THREE.Vector3[] => ([[0.5, 0], [0, wide], [-0.5, 0], [0, -wide]] as const).map(([t, x]) => low.clone().addScaledVector(axis, 0.5 + t * size).add(new THREE.Vector3(x, 0, 0)).addScaledVector(up, h));
  const rings = [kite(1, 0.128, -0.1), kite(1, 0.128, 0.008), kite(0.965, 0.122, 0.022), kite(0.66, 0.082, 0.05), kite(0.63, 0.078, 0.066)];
  const ridge = kite(0.56, 0, 0.088);
  const P: number[] = [];
  const C: number[] = [];
  const c = new THREE.Color();
  const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, ...hex: string[]) => {
    P.push(...a.toArray(), ...b.toArray(), ...d.toArray());
    for (let i = 0; i < 3; i++) C.push(...c.set(hex[i] ?? hex[0]!).toArray());
  };
  // facets in the order top right, low right, low left, top left
  const rim = ['#f58a30', '#ee6a1c', '#ec641a', '#f0701e'];
  const tone = [['#f07c30', '#e8661e', '#e2601c', '#ec6c22'], ['#f28226', '#ee7620', '#ec701e', '#f07c24'], rim, ['#e8801f', '#e8801f', '#e07a1c', '#e8861f']];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const [a, b] = [rings[r]!, rings[r + 1]!];
    const j = (k + 1) % 4;
    tri(a[k]!, a[j]!, b[k]!, tone[r]![k]!);
    tri(a[j]!, b[j]!, b[k]!, tone[r]![k]!);
  }
  const top = rings[4]!;
  const [hi, , lo] = ridge as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  // the gold roof, brightest along its ridge
  const glint = '#ffdb62';
  for (const [k, hex] of [[1, '#fdc640'], [3, '#fbab22']] as const) {
    const side = top[k]!;
    const fan = (a: THREE.Vector3, b: THREE.Vector3, ca: string, cb: string) => (k === 1 ? tri(a, side, b, ca, hex, cb) : tri(a, b, side, ca, cb, hex));
    fan(top[0]!, hi, hex, glint);
    fan(hi, lo, glint, glint);
    fan(lo, top[2]!, glint, hex);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
});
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

/**
 * The feathered dragons' body clay: blocks curve with the spine instead of only wedging, the belly is satin and
 * catches the light, and a warm glow lies in the seams and along the rims.
 */
export function gilded(m: THREE.MeshStandardMaterial, glow: number, warm: string): THREE.MeshStandardMaterial {
  const own = m.onBeforeCompile;
  if (m instanceof THREE.MeshPhysicalMaterial) m.sheen = 0.1;
  const u = { gGlow: { value: glow }, gWarm: { value: new THREE.Color(warm) } };
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('transformed.z *= 1.0 + dot(bend.xy, position.xy);', 'transformed.z *= 1.0 + dot(bend.xy, position.xy);\ntransformed.xy -= bend.xy * position.z * position.z * 0.36;');
    // the belly meets the back at one height: cut the colours there in the shader, crisper than the mesh could
    s.fragmentShader = s.fragmentShader.replaceAll('vRegion.r', 'gBelly').replaceAll('vRegion.g', 'gSeam')
      .replace('#include <common>', `#include <common>
        uniform float gGlow; uniform vec3 gWarm;
        #define gBelly smoothstep(-0.160, -0.170, vClayP.y)
        #define gSeam (smoothstep(0.03, 0.0, abs(vClayP.y + 0.165)) * 0.8)
        float gHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
      // light gathers in the seam instead of shade
      .replace('float occ = vRegion.a;', 'float occ = mix(vRegion.a, 1.0, smoothstep(0.1, 0.0, abs(vClayP.y + 0.165)) * 0.85);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor - 0.12 * vRegion.b, 0.34, gBelly);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.12, gBelly);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        diffuseColor.rgb *= 1.0 + vRegion.b * vec3(0.22, 0.3, 0.26);
        // gold dust in the belly's clay; it melts away before it could shimmer at a distance
        vec3 gp = vClayP * 72.0;
        float fine = clamp(1.3 - length(fwidth(gp)), 0.0, 1.0) * gBelly;
        float dust = gHash(floor(gp));
        diffuseColor.rgb *= 1.0 + fine * ((dust - 0.5) * 0.16 + step(0.93, dust) * 0.22);
        // pale where it faces the sky, and lit warm from the glow below
        float sky = dot(normal, viewMatrix[1].xyz) * 0.5 + 0.5;
        diffuseColor.rgb *= mix(vec3(1.0), mix(mix(vec3(1.0, 1.25, 0.9), vec3(0.86, 0.66, 0.4), gBelly), mix(vec3(1.0), vec3(1.06, 1.16, 1.3), gBelly), smoothstep(0.1, 0.85, sky)), min(1.0, gGlow * 2.0));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
        totalEmissiveRadiance += gWarm * gGlow * (gSeam * 0.9 + rim * 1.1);`);
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-gilded`;
  return m;
}
