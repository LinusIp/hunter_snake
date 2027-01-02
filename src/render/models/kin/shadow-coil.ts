/** The shadow dragon's body on its card: one clay tube swept along the pose, smoother round its bends than rigid
 *  blocks can be. A round dark back over a bevelled belly plate; the light of the card is baked into the plates. */
import * as THREE from 'three';
import { geo, shared } from '../clay.ts';
import { keeping } from '../sculpt.ts';
import { rimmed } from './shadow-rim.ts';
import { SPINE } from './shadow-pose.ts';

/** half the cross-section, from the middle of the back to the middle of the belly, in widths and heights; then what
 *  each point is: 0 back, 1 groove, 2 the belly's bevel, 3 the plate's lit edge, 4 the plate */
const RING: [number, number, number][] = [
  [0, 0.5, 0], [0.14, 0.494, 0], [0.26, 0.464, 0], [0.36, 0.404, 0], [0.432, 0.315, 0], [0.475, 0.2, 0], [0.496, 0.05, 0], [0.5, -0.12, 0], [0.49, -0.262, 0], [0.478, -0.284, 1],
  [0.474, -0.294, 2], [0.47, -0.315, 2], [0.463, -0.34, 2], [0.454, -0.358, 2], [0.447, -0.368, 1.6],
  [0.44, -0.376, 3], [0.425, -0.402, 3], [0.395, -0.436, 4], [0.33, -0.474, 4], [0.24, -0.495, 4], [0.12, -0.505, 4], [0, -0.507, 4],
];
/** where that seam lies when the belly climbs the flank by `c`: the back above it and the plate below give way */
const climbed = (y: number, c: number): number => y > 0.05 || y < -0.47 ? y : y > -0.376 ? y + c * THREE.MathUtils.clamp((0.05 - y) / 0.31, 0, 1) : y + (c * (y + 0.47)) / 0.094;
/** brightness of the belly plates, head end and tail end, from the chin down, and how much of a pink gloss lies on either
 *  end; the last one goes on to the tail */
const LIGHT: [number, number, (readonly [number, number])?][] = [[0.24, 0.32], [0.34, 0.42], [0.19, 0.5], [0.36, 1.05, [0, 1]], [1.25, 0.2, [1, 0]], [0.6, 0.48], [0.38, 0.32], [0.32, 0.3], [0.3, 0.3]];
const EDGE = 0.05; // how far from a seam the clay rounds off

const coil = () => geo('shadow-coil', () => {
  const line = new THREE.CatmullRomCurve3(SPINE.map((s) => new THREE.Vector3(...s[0])), false, 'centripetal');
  const size = new THREE.CatmullRomCurve3(SPINE.map((s, i) => new THREE.Vector3(s[2], s[3], i)), false, 'centripetal');
  const N = SPINE.length - 1;
  const cols = [...RING.map(([x, y, k]) => [x, y, k] as const), ...RING.slice(1, -1).reverse().map(([x, y, k]) => [-x, y, k] as const)];
  const M = cols.length;
  const [P, C, I]: [number[], number[], number[]] = [[], [], []];
  const [back, groove, bevel, edge, plate, deep] = ['#2a2342', '#0e0817', '#7a2ac6', '#c45cff', '#9f3cf6', '#34104f'].map((c) => new THREE.Color(c)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  const c = new THREE.Color();
  const hue = new THREE.Color();
  const [gloss, soft] = [new THREE.Color('#ee8aff'), new THREE.Color('#45127e')];
  const [shade, sheen, seamB, fold, dusk] = [new THREE.Color('#6c46d8'), new THREE.Color('#4d4868'), new THREE.Color('#241038'), new THREE.Color('#6a22a6'), new THREE.Color('#6a35b8')];
  const [x, y, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  // rows: close together at the seams, where the clay turns
  const rows: number[] = [];
  for (let i = 0; i < N; i++) {
    const l = line.getPoint(i / N).distanceTo(line.getPoint((i + 1) / N));
    const near = (k: number) => [0, 0.004, 0.012, 0.028, 0.05].map((d) => d / l).filter((t) => t < (k ? 0.5 : 0.4));
    const [a, b] = [SPINE[i]![4], SPINE[i + 1]![4]];
    const at = new Set<number>([...(a ? near(0) : [0]), ...(b ? near(1).map((t) => 1 - t) : []), ...(l > 0.25 ? [0.25, 0.4, 0.55, 0.7] : [0.3, 0.6])]);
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
    const climb = THREE.MathUtils.lerp(SPINE[k]![5], SPINE[k + 1]![5], t - k);
    const dist = (kinds: number[]) => Math.min(9, ...seams.filter((q) => kinds.includes(q.kind)).map((q) => q.p.distanceTo(p)));
    const [full, belly, fine] = [dist([1]), dist([1, 2]), dist([3])];
    const inset = (d: number, r: number) => (d < r ? r - Math.sqrt(r * r - (r - d) ** 2) : 0);
    // which plate this is, and where along it
    const marks = seams.filter((q) => q.kind < 3);
    const n = marks.filter((q) => q.i <= t).length;
    const from = marks[n - 1]?.i ?? 0;
    const to = marks[n]?.i ?? N;
    const [l0, l1, pink] = LIGHT[Math.min(n, LIGHT.length - 1)]!;
    const along = (t - from) / (to - from);
    const light = (l0 ** 0.45 + (l1 ** 0.45 - l0 ** 0.45) * along) ** (1 / 0.45);
    const shine = pink ? pink[0] * (1 - THREE.MathUtils.smoothstep(along, 0.05, 0.42)) + pink[1] * THREE.MathUtils.smoothstep(along, 0.62, 0.92) : 0;
    const under = THREE.MathUtils.smoothstep(n, 4.5, 6.5); // the plates it lies on are in the shade, and bluer
    const tail = 0.5 * THREE.MathUtils.smoothstep(t, N - 7, N - 2);
    const hairy = THREE.MathUtils.smoothstep(t, N - 7.6, N - 6.4); // the tail's end is brushed: fine streaks lead over to its fur
    for (const [j, [cx, flat, kind]] of cols.entries()) {
      const cy = climbed(flat, climb);
      const low = kind > 1;
      const d = low ? belly : full;
      const ring = fine < 0.03 ? 0.003 * (1 - fine / 0.03) : 0;
      const cut = inset(d, EDGE) * 0.72 + ring;
      const swell = 0.014 * Math.min(1, d / 0.16);
      const [w, h] = [s.x - 2 * cut + swell, s.y - 2 * cut + swell];
      P.push(p.x + x.x * cx * w + y.x * cy * h, p.y + x.y * cx * w + y.y * cy * h, p.z + x.z * cx * w + y.z * cy * h);
      if (kind === 0) c.copy(back).lerp(dusk, tail * THREE.MathUtils.smoothstep(y.y * cy + x.y * cx, 0.2, 0.48)); // the tail's upper side is lit violet
      else if (kind === 1) c.copy(seamB);
      else c.copy(kind < 2 ? fold : kind === 2 ? hue.copy(soft).lerp(bevel, (j < M / 2 ? j - 10 : M - j - 10) / 3) : kind === 3 ? edge : plate).lerp(shade, 0.4 * under).multiplyScalar(light);
      const lip = THREE.MathUtils.smoothstep(d, 0.008, 0.024) * (1 - THREE.MathUtils.smoothstep(d, 0.028, 0.06));
      if (kind === 0) c.lerp(sheen, 0.6 * lip + (j % 2 ? 0.3 : 0) * hairy);
      if (kind >= 3) c.lerp(gloss, 0.55 * shine);
      // the lit lip of a plate, just inside its seam
      if (kind >= 3) c.lerp(edge, 0.6 * light * lip);
      c.lerp(low ? deep : groove, 0.95 * (1 - THREE.MathUtils.smoothstep(d, 0.002, 0.022)) + (low ? 0 : 0.2 * Math.max(0, 1 - fine / 0.014)));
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
  return keeping(rimmed(low ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 0.25, clearcoatRoughness: 0.4, specularIntensity: 0.55 }), low ? 0 : 0.5));
});
