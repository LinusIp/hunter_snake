/** The shadow dragon's body on its card: one clay tube swept along the pose, smoother round its bends than rigid
 *  blocks can be. A round dark back over a bevelled belly plate; the light of the card is baked into the plates. */
import * as THREE from 'three';
import { geo, shared } from '../clay.ts';
import { rimmed } from './shadow-rim.ts';
import { SPINE } from './shadow-pose.ts';

/** half the cross-section, from the middle of the back to the middle of the belly, in widths and heights; then what
 *  each point is: 0 back, 1 groove, 2 the belly's bevel, 3 the plate's lit edge, 4 the plate */
const RING: [number, number, number][] = [
  [0, 0.5, 0], [0.14, 0.494, 0], [0.26, 0.464, 0], [0.36, 0.404, 0], [0.432, 0.315, 0], [0.475, 0.2, 0], [0.496, 0.05, 0], [0.5, -0.1, 0], [0.496, -0.22, 0], [0.484, -0.242, 1],
  [0.479, -0.255, 2], [0.466, -0.31, 2], [0.445, -0.37, 2], [0.421, -0.415, 2], [0.411, -0.427, 1.6],
  [0.4, -0.44, 3], [0.375, -0.467, 3], [0.325, -0.484, 4], [0.24, -0.498, 4], [0.12, -0.505, 4], [0, -0.507, 4],
];
/** brightness of the belly plates, head end and tail end, from the chin down; the last one goes on to the tail */
const LIGHT: [number, number][] = [[0.3, 0.38], [0.42, 0.52], [0.55, 0.78], [1.15, 1], [1.06, 0.66], [0.72, 0.6], [0.42, 0.34], [0.34, 0.32], [0.32, 0.32]];
const EDGE = 0.05; // how far from a seam the clay rounds off

const coil = () => geo('shadow-coil', () => {
  const line = new THREE.CatmullRomCurve3(SPINE.map((s) => new THREE.Vector3(...s[0])), false, 'centripetal');
  const size = new THREE.CatmullRomCurve3(SPINE.map((s, i) => new THREE.Vector3(s[2], s[3], i)), false, 'centripetal');
  const N = SPINE.length - 1;
  const cols = [...RING.map(([x, y, k]) => [x, y, k] as const), ...RING.slice(1, -1).reverse().map(([x, y, k]) => [-x, y, k] as const)];
  const M = cols.length;
  const [P, C, I]: [number[], number[], number[]] = [[], [], []];
  const [back, groove, bevel, edge, plate, deep] = ['#2b2741', '#0e0817', '#8a30d6', '#c855fb', '#a632ee', '#34104f'].map((c) => new THREE.Color(c)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  const c = new THREE.Color();
  const [seamB, seamC, dusk] = [new THREE.Color('#241038'), new THREE.Color('#5c1c94'), new THREE.Color('#6a35b8')];
  const [x, y, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  // rows: close together at the seams, where the clay turns
  const rows: number[] = [];
  for (let i = 0; i < N; i++) {
    const l = line.getPoint(i / N).distanceTo(line.getPoint((i + 1) / N));
    const near = (k: number) => [0, 0.004, 0.012, 0.028, 0.05].map((d) => d / l).filter((t) => t < (k ? 0.5 : 0.4));
    const [a, b] = [SPINE[i]![4], SPINE[i + 1]![4]];
    const at = new Set<number>([...(a ? near(0) : [0]), ...(b ? near(1).map((t) => 1 - t) : []), ...(l > 0.25 ? [0.25, 0.4, 0.55, 0.7] : [0.5])]);
    for (const t of [...at].filter((t) => t < 1).sort((p, q) => p - q)) rows.push(i + t);
  }
  rows.push(N);
  const seams = SPINE.flatMap((s, i) => (s[4] ? [{ i, kind: s[4], p: line.getPoint(i / N) }] : []));
  rows.forEach((t, r) => {
    const p = line.getPoint(t / N);
    line.getTangent(Math.min(0.9999, Math.max(0.0001, t / N)), z);
    const k = Math.min(N - 1, Math.floor(t));
    y.set(...SPINE[k]![1]).lerp(x.set(...SPINE[k + 1]![1]), THREE.MathUtils.smoothstep(t - k, 0, 1));
    x.crossVectors(y, z).normalize();
    y.crossVectors(z, x);
    const s = size.getPoint(t / N);
    const dist = (kinds: number[]) => Math.min(9, ...seams.filter((q) => kinds.includes(q.kind)).map((q) => q.p.distanceTo(p)));
    const [full, belly, fine] = [dist([1]), dist([1, 2]), dist([3])];
    const inset = (d: number, r: number) => (d < r ? r - Math.sqrt(r * r - (r - d) ** 2) : 0);
    // which plate this is, and where along it
    const marks = seams.filter((q) => q.kind < 3);
    const n = marks.filter((q) => q.i <= t).length;
    const from = marks[n - 1]?.i ?? 0;
    const to = marks[n]?.i ?? N;
    const [l0, l1] = LIGHT[Math.min(n, LIGHT.length - 1)]!;
    const light = l0 + (l1 - l0) * ((t - from) / (to - from));
    const tail = 0.75 * THREE.MathUtils.smoothstep(t, N - 7, N - 2);
    for (const [cx, cy, kind] of cols) {
      const low = kind > 1;
      const d = low ? belly : full;
      const ring = fine < 0.03 ? 0.008 * (1 - fine / 0.03) : 0;
      const cut = inset(d, EDGE) * 0.72 + ring;
      const swell = 0.014 * Math.min(1, d / 0.16);
      const [w, h] = [s.x - 2 * cut + swell, s.y - 2 * cut + swell];
      P.push(p.x + x.x * cx * w + y.x * cy * h, p.y + x.y * cx * w + y.y * cy * h, p.z + x.z * cx * w + y.z * cy * h);
      if (kind === 0) c.copy(back).lerp(dusk, tail * THREE.MathUtils.smoothstep(y.y * cy + x.y * cx, 0, 0.45)); // the tail's upper side is lit violet
      else if (kind === 1) c.copy(seamB);
      else c.copy(kind < 2 ? seamC : kind === 2 ? bevel : kind === 3 ? edge : plate).multiplyScalar(light);
      // the lit lip of a plate, just inside its seam
      if (kind >= 3) c.lerp(edge, 0.55 * light * THREE.MathUtils.smoothstep(d, 0.008, 0.02) * (1 - THREE.MathUtils.smoothstep(d, 0.03, 0.055)));
      c.lerp(low ? deep : groove, 0.95 * (1 - THREE.MathUtils.smoothstep(d, 0.002, 0.022)) + (low ? 0 : 0.7 * Math.max(0, 1 - fine / 0.014)));
      C.push(c.r, c.g, c.b);
    }
    if (r < rows.length - 1) for (let j = 0; j < M; j++) {
      const [a, b] = [r * M + j, r * M + ((j + 1) % M)];
      I.push(a, a + M, b, b, a + M, b + M);
    }
  });
  // on the inside of a tight bend the rings would cross: there they share one pivot instead
  for (let r = 1; r < rows.length; r++) {
    line.getTangent(Math.min(0.9999, (rows[r]! - 0.01) / N), z);
    for (let j = 0; j < M; j++) {
      const [a, b] = [((r - 1) * M + j) * 3, (r * M + j) * 3];
      const step = (P[b]! - P[a]!) * z.x + (P[b + 1]! - P[a + 1]!) * z.y + (P[b + 2]! - P[a + 2]!) * z.z;
      if (step < 0.0005) for (let k = 0; k < 3; k++) P[b + k] = P[a + k]! + [z.x, z.y, z.z][k]! * 0.0005;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
});
export const coilGeo = coil;
export const coilMat = (low: boolean) => shared(`shadow-coil-${low}`, () => {
  const o = { vertexColors: true, roughness: 0.46 };
  return rimmed(low ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 0.25, clearcoatRoughness: 0.4, specularIntensity: 0.7 }), low ? 0 : 0.5);
});
