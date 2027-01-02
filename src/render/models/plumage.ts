/** Layered flame feathers, traced from docs/concepts/03-phoenix.webp: the wings, crest, ear fans and tail plume. */
import * as THREE from 'three';
import { geo } from './clay.ts';

type V = [number, number, number];
/** One feather: quill, tip, how far its middle bows aside, width, and its tones (0 quill colour .. 1 tip colour). */
interface F { a: V; b: V; bow?: number; w: number; t0: number; t1: number; z?: number }

/** A cupped leaf with a raised rim of light, a midrib and a hooked point; `n` is the side it faces. */
function feather(f: F, n: THREE.Vector3): { p: number[]; c: number[]; i: number[] } {
  const A = new THREE.Vector3(...f.a);
  const B = new THREE.Vector3(...f.b);
  const dir = B.clone().sub(A);
  const len = dir.length();
  dir.normalize();
  const side = new THREE.Vector3().crossVectors(n, dir).normalize();
  const N = 12;
  const M = 6;
  const p: number[] = [];
  const c: number[] = [];
  const i: number[] = [];
  const v = new THREE.Vector3();
  for (const face of [1, -1]) {
    const base = p.length / 3;
    for (let u = 0; u <= N; u++) {
      const t = u / N;
      const wide = f.w * 1.32 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9) ** 0.8), 0.8) * (1 - t ** 9);
      for (let k = 0; k <= M; k++) {
        const s = (k / M) * 2 - 1;
        v.copy(A).addScaledVector(dir, t * len).addScaledVector(side, s * wide * 0.5 + (f.bow ?? 0) * len * (4 * t * (1 - t) - (t > 0.75 ? (t - 0.75) * 1.2 : 0)));
        const puff = 0.022 * (1 - s * s) * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.004;
        v.addScaledVector(n, face * (puff - (Math.abs(s) < 0.1 ? 0.008 : 0)) + (f.z ?? 0) - s * s * wide * 0.12);
        p.push(v.x, v.y, v.z);
        // tone along the feather; a darker rib; a lit rim
        c.push(f.t0 + (f.t1 - f.t0) * t ** 0.8, Math.abs(s) < 0.1 && t > 0.06 && t < 0.92 ? 1 : 0, Math.abs(s) > 0.9 ? 1 : 0);
      }
    }
    const w = M + 1;
    for (let u = 0; u < N; u++) for (let k = 0; k < M; k++) {
      const q = base + u * w + k;
      if (face > 0) i.push(q, q + 1, q + w, q + 1, q + w + 1, q + w);
      else i.push(q, q + w, q + 1, q + 1, q + w, q + w + 1);
    }
  }
  return { p, c, i };
}
function plume(fs: F[], n: V | ((f: F) => V)): THREE.BufferGeometry {
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  for (const f of fs) {
    const r = feather(f, new THREE.Vector3(...(typeof n === 'function' ? n(f) : n)).normalize());
    const o = P.length / 3;
    P.push(...r.p);
    C.push(...r.c);
    I.push(...r.i.map((x) => x + o));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** The right wing in its own plane (x out, y up), shoulder at the origin; three layers, longest at the back. */
export const featherWing = () => geo('plumage-wing', () => {
  const row = (z: number, list: [number, number, number, number, number, number, number, number?][]): F[] => list.map(([x0, y0, x1, y1, w, t0, t1, bow], i) => ({ a: [x0, y0, 0], b: [x1, y1, 0], w, t0, t1, bow: bow ?? 0.05, z: z + i * 0.006 }));
  return plume([
    ...row(-0.05, [[1.05, 1.2, 1.64, 2.16, 0.42, 0.75, 1, 0.1], [0.98, 1.05, 2.06, 1.98, 0.42, 0, 0.35, 0.09], [0.9, 0.9, 2.08, 1.08, 0.38, 0.55, 1, 0.08], [0.85, 0.72, 1.84, 0.36, 0.36, 0.5, 1, 0.07], [0.72, 0.5, 1.45, -0.06, 0.32, 0.2, 0.75, 0.06], [0.58, 0.32, 1.09, -0.34, 0.29, 0.15, 0.6, 0.05], [0.4, 0.18, 0.74, -0.46, 0.26, 0.1, 0.55, 0.04], [0.22, 0.08, 0.38, -0.5, 0.23, 0.05, 0.45, 0.03]]),
    ...row(0.02, [[0.98, 1.3, 1.5, 1.42, 0.3, 0.1, 0.5], [0.9, 1.1, 1.66, 1.17, 0.32, 0.5, 0.95], [0.82, 0.9, 1.38, 0.6, 0.3, 0.45, 0.9], [0.7, 0.68, 1.1, 0.2, 0.27, 0.4, 0.85], [0.54, 0.46, 0.8, -0.06, 0.24, 0.3, 0.7], [0.36, 0.28, 0.52, -0.18, 0.2, 0.2, 0.55]]),
    ...row(0.08, [[0.84, 1.18, 1.28, 1.02, 0.23, 0.35, 0.8], [0.74, 0.98, 1.08, 0.64, 0.22, 0.35, 0.8], [0.62, 0.76, 0.86, 0.36, 0.2, 0.3, 0.7], [0.46, 0.54, 0.6, 0.14, 0.18, 0.2, 0.6]]),
  ], [0, 0, 1]);
});
/** The arm along the wing's leading edge: thick at the shoulder, sweeping up to a point. */
export const wingArm = () => geo('plumage-arm', () => {
  const path = new THREE.CatmullRomCurve3([[0, 0, 0.03], [0.3, 0.2, 0.06], [0.58, 0.62, 0.08], [0.78, 1.15, 0.08], [1.0, 1.52, 0.05], [1.2, 1.72, 0]].map((v) => new THREE.Vector3(...(v as V))));
  const N = 54;
  const g = new THREE.TubeGeometry(path, N, 1, 12, false);
  const p = g.attributes.position as THREE.BufferAttribute;
  const tone = new Float32Array(p.count * 3);
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    path.getPointAt(t, c);
    const ring = Math.exp(-((((t * 9) % 1) - 0.5) ** 2) / 0.004) * (t < 0.62 ? 1 : 0);
    const r = (0.165 * (1 - t) ** 0.62 + 0.012) * (1 - ring * 0.07);
    for (let j = 0; j <= 12; j++) {
      const k = i * 13 + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
      tone.set([t, ring, 0], k * 3);
    }
  }
  g.setAttribute('tone', new THREE.BufferAttribute(tone, 3));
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
  D: [0.95, 0.76, 0.3, [[0.087, 0.529, -0.24, 0, 0.02, 0], [0.113, 0.615, -0.18, -0.039, 0.032, 0.025], [0.173, 0.712, -0.09, -0.05, 0.03, 0.035], [0.235, 0.786, 0, -0.055, 0.024, 0.035], [0.271, 0.819, 0.07, -0.03, 0.015, 0.02], [0.304, 0.824, 0.04, -0.012, 0.005, 0.005], [0.31, 0.834, 0.05, 0, 0, 0]]],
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
  // behind, out of the concept's sight: a second row that closes the flame from the back
  k0: [0.5, 0.05, 0, [[0, 0.44, -0.2, 0.02, 0, 0], [0.02, 0.56, 0.02, 0.1, 0, 0], [0.04, 0.68, 0.26, 0.12, 0, 0], [0.06, 0.78, 0.46, 0.07, 0, 0], [0.07, 0.82, 0.6, 0, 0, 0]]],
  k1: [0.5, 0, 0, [[0.08, 0.43, -0.16, 0.01, 0.01, 0], [0.16, 0.51, 0.02, 0.07, 0.03, 0], [0.24, 0.58, 0.22, 0.09, 0.05, 0], [0.31, 0.64, 0.38, 0.05, 0.03, 0], [0.34, 0.68, 0.5, 0, 0, 0]]],
  k2: [0.45, 0, 0, [[0, 0.43, -0.02, 0.02, 0, 0], [0.01, 0.5, 0.16, 0.09, 0, 0], [0.01, 0.55, 0.34, 0.09, 0, 0], [0, 0.57, 0.48, 0.04, 0, 0], [0, 0.57, 0.56, 0, 0, 0]]],
};
// --- end of traced leaves
/** Thick soft clay leaves: rounded edges, a pressed midrib. `leaf` = along, across, quill tone, tip tone. */
function leaves(list: Leaf[], out: (x: number) => V, thick = 0.032): THREE.BufferGeometry {
  const N = 24;
  const M = 14;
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
    const face = new THREE.Vector3(...out(st[Math.floor(st.length / 2)]![0]!));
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
      const h = Math.min(thick, wide * 0.75 + 0.002) * (u === N ? 0 : 1);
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
        L.push(al, s * turn, t0 - side * THREE.MathUtils.smoothstep(-s, 0.1, 0.6), t1 - side * THREE.MathUtils.smoothstep(-s, 0.1, 0.6));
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
export const crest = (horned: boolean) => geo(`plumage-crest-${horned}`, () => leaves(horned ? traced('D', 'E', 'F', 'G') : [...traced('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'k0', 'k1', 'k2'), mirror(TRACED.k1!)], (x) => [x * 2, 0.6, -1]));
/** A fan of small leaves behind each cheek. */
export const earFans = () => geo('plumage-ears', () => { const l = traced('e1', 'e2', 'e3', 'e4', 'e5'); return leaves([...l, ...l.map(mirror)], (x) => [x, 0.1, -1], 0.028); });
/** Clay for the head's leaves: quill, middle and tip colours in soft painted scallops, a pressed midrib. */
export function leafClay(c: [string, string, string], glow = 0.1, low = false): THREE.MeshStandardMaterial {
  const m = low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ sheen: 0.08, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd9c8') });
  m.roughness = 0.55;
  if (m instanceof THREE.MeshPhysicalMaterial) m.specularIntensity = 0.4; // matt clay: a white sheen would wash the reds out
  const u = { f0: { value: new THREE.Color(c[0]) }, f1: { value: new THREE.Color(c[1]) }, f2: { value: new THREE.Color(c[2]) }, fGlow: { value: glow } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 leaf;\nvarying vec4 vLeaf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = leaf;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vLeaf;\nuniform vec3 f0; uniform vec3 f1; uniform vec3 f2; uniform float fGlow;')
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
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fc * fGlow;');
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
/** The plume at the end of the tail, pointing back along +z. */
export const tailPlume = () => geo('plumage-tail', () => plume([[-0.5, 0.25, 0.95, 0.4, 0.9], [0.5, 0.25, 0.95, 0.4, 0.9], [-0.3, 0.5, 1.15, 0, 0.6], [0.3, 0.5, 1.15, 0, 0.6], [0, 0.62, 1.05, 0.1, 0.8], [-0.2, 0.1, 1.3, 0.5, 1], [0.2, 0.1, 1.3, 0.5, 1], [0, 0.3, 1.45, 0.2, 0.9]].map(([x, y, z, t0, t1], i): F => ({ a: [x! * 0.2, 0, 0], b: [x!, y!, z!], w: 0.34, t0: t0!, t1: t1!, bow: 0.08 * Math.sign(x!), z: i * 0.008 })), [0, 1, -0.2]));

/** Feather clay: quill, middle and tip colours along each feather, a shaded rib, and a glowing rim. */
export function featherClay(c: [string, string, string], glow = 0.12, low = false): THREE.MeshStandardMaterial {
  const m = low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ sheen: 0.3, sheenRoughness: 0.5 });
  m.roughness = 0.5;
  m.side = THREE.DoubleSide;
  const u = { f0: { value: new THREE.Color(c[0]) }, f1: { value: new THREE.Color(c[1]) }, f2: { value: new THREE.Color(c[2]) }, fGlow: { value: glow } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tone;\nvarying vec3 vTone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = tone;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTone;\nuniform vec3 f0; uniform vec3 f1; uniform vec3 f2; uniform float fGlow;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 fc = mix(mix(f0, f1, smoothstep(0.0, 0.5, vTone.x)), f2, smoothstep(0.45, 1.0, vTone.x));
        fc = mix(fc, fc * 0.68, vTone.y * 0.7);
        fc = mix(fc, mix(fc, f2, 0.45), vTone.z * 0.6);
        diffuseColor.rgb *= fc;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fc * fGlow * (0.5 + vTone.x);');
  };
  m.customProgramCacheKey = () => 'feather-clay';
  return m;
}
