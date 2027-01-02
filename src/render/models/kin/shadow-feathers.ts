/** The shadow dragon's wing and tail, traced from its card (docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geo } from '../clay.ts';
import { blades, halo } from '../plumage.ts';
import type { Blade, Pt } from '../traced.ts';

const PX = 0.02578; // world units to a pixel of the card
/** pixels of the card -> the wing's plane: x out from the shoulder, y up */
const wing = (...p: Pt[]): Pt[] => p.map(([x, y]) => [(72.5 - x) * PX, (106 - y) * PX]);
/** ... -> the tail's: x back from its last block, y up */
const tail = (...p: Pt[]): Pt[] => p.map(([x, y]) => [(52 - x) * PX, (118.5 - y) * PX]);

const WING: Blade[] = [
  // four long violet feathers behind
  { l: 0, t: [0.3, 0.42, 0.8], up: wing([28, 22.5], [30.5, 31], [35, 40], [41, 48], [47, 55], [57, 74]), lo: wing([28, 22.5], [24, 29], [22.3, 37], [23.5, 46], [27, 54], [32, 61], [40, 68], [57, 74]) },
  { l: 0, t: [0.5, 0.62, 0.95], up: wing([15.7, 55.5], [21, 58.5], [27, 62], [33, 65.5], [42, 70], [60, 85]), lo: wing([15.7, 55.5], [16, 61], [18.5, 67.5], [22.5, 73.5], [28, 79], [34, 83.5], [42, 86], [60, 85]) },
  { l: 0, t: [0.48, 0.62, 0.85], up: wing([23.7, 82], [28, 80.8], [33, 81.5], [38, 84], [62, 92]), lo: wing([23.7, 82], [26, 86], [30, 89.8], [35, 92.3], [41, 93], [62, 92]) },
  { l: 0, t: [0.48, 0.6, 0.8], up: wing([29.5, 94.5], [33, 91.8], [38, 91.5], [43, 93], [64, 97]), lo: wing([29.5, 94.5], [33, 97.8], [37.5, 99.8], [42, 100], [47, 98.5], [64, 97]) },
  // dark ones over their quills, and a ruffle down to the shoulder
  { l: 1, t: [0.02, 0.01, 0.03], up: wing([39.5, 60], [43, 58], [47, 59], [52, 63], [60, 74]), lo: wing([39.5, 60], [39.5, 65], [42, 69.5], [46, 73], [52, 76], [60, 74]) },
  { l: 1, t: [0.02, 0.01, 0.03], up: wing([36.5, 73], [40, 70.5], [45, 70.5], [52, 74], [62, 82]), lo: wing([36.5, 73], [38, 77.5], [41.5, 81], [47, 83.5], [54, 84.5], [62, 82]) },
  { l: 1, t: [0.02, 0.01, 0.03], up: wing([35.5, 82.5], [40, 81], [46, 81.5], [53, 84], [64, 90]), lo: wing([35.5, 82.5], [38, 86.5], [42.5, 89.5], [48, 91], [55, 91.5], [64, 90]) },
  { l: 1, t: [0.02, 0.01, 0.03], up: wing([40.5, 94.5], [43.5, 91], [48, 89.8], [55, 91], [67, 97]), lo: wing([40.5, 94.5], [45, 97.3], [50, 98.5], [57, 98.5], [67, 97]) },
  { l: 1, t: [0.02, 0.01, 0.03], up: wing([49.5, 107], [51.5, 102.5], [54, 99], [59, 97], [69, 101]), lo: wing([49.5, 107], [54, 106.5], [58, 106], [62, 105.5], [69, 101]) },
  { l: 1, t: [0.02, 0.01, 0.03], up: wing([57, 111.5], [58, 107], [60, 103], [64, 101], [71, 104]), lo: wing([57, 111.5], [61, 110.5], [64, 109.5], [67.5, 108], [71, 104]) },
  { l: 1, t: [0.02, 0.01, 0.03], up: wing([66, 115.5], [64.8, 111], [65.5, 106.5], [68, 103.5], [72, 105]), lo: wing([66, 115.5], [69.5, 112.5], [72, 109], [73, 107], [72, 105]) },
  // small ones along the arm
  { l: 2, t: [0.02, 0.02, 0.03], up: wing([47.5, 66], [50, 63.5], [53, 65], [56, 69], [61, 79]), lo: wing([47.5, 66], [48.5, 70.5], [51.5, 74.5], [55, 77.5], [61, 79]) },
  { l: 2, t: [0.02, 0.02, 0.03], up: wing([49, 77], [52, 75], [55.5, 76.5], [59, 80.5], [64, 89]), lo: wing([49, 77], [50.5, 81.5], [54, 85], [58, 87.5], [64, 89]) },
  { l: 2, t: [0.02, 0.02, 0.03], up: wing([52.5, 88], [55, 85.5], [58.5, 86.5], [62, 90], [67, 98]), lo: wing([52.5, 88], [54.5, 92], [58, 95], [62, 97], [67, 98]) },
  { l: 2, t: [0.02, 0.02, 0.03], up: wing([57, 97.5], [59.5, 94.5], [63, 95], [66, 98], [70, 104]), lo: wing([57, 97.5], [59.5, 101], [62.5, 103], [66, 104.5], [70, 104]) },
];
const plane = (x: number, y: number, h: number): [number, number, number] => [x, y, 0.06 - h];
export const feathers = (_far: boolean, low: boolean) => geo(`shadow-wing-${low}`, () => {
  const g = blades(WING, 0.026, plane, 0, low);
  // from behind, as the player sees it, the longest dark ones cover the quills too
  const behind = blades(WING.filter((b) => b.l === 1).slice(0, 5), 0.026, (x, y, h) => [x, y, 0.03 + h], 0, low);
  // `blades` lays down 17 rows of 11 points for a blade's face, then 17 of 5 for its back (low: 8 of 5, then of 3). The long feathers have no dark
  // quill on the card, and pale along their leading edge.
  const tone = g.attributes.tone as THREE.BufferAttribute;
  const [rows, face, back] = low ? [8, 5, 3] : [17, 11, 5];
  WING.forEach((b, k) => {
    for (let u = 0; u < rows; u++) for (let j = 0; j < face; j++) {
      const i = k * rows * (face + back) + u * face + j;
      if (j === face >> 1) tone.setY(i, Math.min(tone.getY(i), b.l ? 0.28 : Math.max(0.12, tone.getY(i - 1))));
      if (!b.l) tone.setX(i, Math.min(1, tone.getX(i) + 0.6 * THREE.MathUtils.smoothstep(j / (face - 1), 0.62, 0.8) * THREE.MathUtils.smoothstep(u / (rows - 1), 5 / 16, 12 / 16) + 0.55 * THREE.MathUtils.smoothstep(j / (face - 1), 0.72, 0.9) * THREE.MathUtils.smoothstep(u / (rows - 1), 2 / 16, 6 / 16)));
    }
  });
  return mergeGeometries([g, behind])!;
});
export const wingHalo = () => geo('shadow-wing-halo', () => halo(WING.filter((b) => b.l === 0), 0.12, plane));

const groove = (a: number, at: number) => Math.exp(-(((a - at) / 0.17) ** 2));
/** A limb along a traced line: squarish, its radii in pixels; `tone` colours it from root to tip. */
function limb(line: [x: number, y: number, r: number][], place: (...p: Pt[]) => Pt[], z: number, low: boolean): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(line.map(([x, y]) => { const [u, v] = place([x, y])[0]!; return new THREE.Vector3(u, v, z); }), false, 'centripetal');
  const r = new THREE.CatmullRomCurve3(line.map((p, i) => new THREE.Vector3(i, p[2] * PX, 0)), false, 'centripetal');
  const [N, M] = low ? [12, 6] : [36, 24];
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const t = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const p = c.getPoint(i / N);
    c.getTangent(i / N, t);
    const w = r.getPoint(i / N).y * 1.15;
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      const [x, y] = [Math.cos(a), Math.sin(a)].map((k) => Math.sign(k) * Math.abs(k) ** 0.75) as [number, number];
      const wx = w * x * (x < 0 ? 1.7 : 1); // broad towards the feathers
      // two grooves run down its face, as on the card
      const cut = low ? 0 : Math.max(groove(a, 1.0), groove(a, 1.95)) * (1 - 0.8 * (i / N) ** 2);
      P.push(p.x - t.y * wx * (1 - 0.06 * cut), p.y + t.x * wx * (1 - 0.06 * cut), p.z - w * (0.95 - 0.3 * cut) * y);
      C.push(i / N, cut, 0);
      if (i < N && j < M) { const q = i * (M + 1) + j; I.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/** the arm: thick at the shoulder, in an S up to the first long feather, whose front edge it runs out on */
export const arm = (_far: boolean, low: boolean) => geo(`shadow-arm-${low}`, () => limb([[75, 109, 3.9], [70.5, 103.5, 3.7], [66, 98.5, 3.3], [62.3, 92.5, 2.9], [60.3, 85, 2.6], [59, 77, 2.5], [56, 69.5, 2.3], [52.3, 62.2, 2], [48.8, 57, 1.5], [44.3, 50.8, 0.4]], wing, -0.08, low));

// ------------------------------------------------------------------ the tail: dark fur, and a violet flame at its end
const FLAME: Blade[] = [
  { l: 0, t: [0.3, 0.8, 1], up: tail([16.5, 95], [19, 100], [20.3, 105], [22.8, 109.5], [27, 113], [34, 115.5]), lo: tail([16.5, 95], [14, 99.5], [12.8, 105], [14.3, 110.3], [17.2, 114.6], [21.5, 117.6], [26.5, 118], [34, 115.5]) },
  { l: 1, t: [0.3, 0.8, 1], up: tail([15.3, 102], [17.5, 106.5], [20, 110.5], [24.5, 113.8], [32, 115.5]), lo: tail([15.3, 102], [14.6, 106.5], [16.5, 111.5], [19.8, 115.2], [24.5, 117], [32, 115.5]) },
];
/** a tuft: a soft pointed tongue from `at` towards `to`, bowed by `bow` */
function tuft(P: number[], C: number[], I: number[], at: THREE.Vector3, to: THREE.Vector3, bow: THREE.Vector3, r: number, tone: number, low: boolean): void {
  const base = P.length / 3;
  const [N, M] = low ? [3, 4] : [6, 7];
  const axis = to.clone().sub(at);
  const a = new THREE.Vector3(1, 0, 0).cross(axis).normalize();
  const b = axis.clone().normalize().cross(a);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const c = at.clone().addScaledVector(axis, t).addScaledVector(bow, t * t);
    const w = r * (i === N ? 0.04 : Math.sin(Math.PI * (0.28 + 0.72 * t)) ** 0.8);
    for (let j = 0; j < M; j++) {
      const q = (j / M) * Math.PI * 2;
      const v = c.clone().addScaledVector(a, Math.cos(q) * w).addScaledVector(b, Math.sin(q) * w);
      P.push(v.x, v.y, v.z);
      C.push(tone * t, 0, 0);
      if (i < N) { const k = base + i * M + j; const k1 = base + i * M + ((j + 1) % M); I.push(k, k1, k + M, k1, k1 + M, k + M); }
    }
  }
}
export const plume = (low: boolean) => geo(`shadow-tail-${low}`, () => {
  const at = (x: number, y: number, h: number): [number, number, number] => [h, y, x];
  const flame = [blades(FLAME, 0.05, (x, y, h) => at(x, y, h - 0.03), 0, low), blades(FLAME.slice(0, 1).map((b): Blade => ({ ...b, up: b.up.map(([x, y]) => [x * 0.94, y * 0.8]), lo: b.lo.map(([x, y]) => [x * 0.94, y * 0.8]) })), 0.045, (x, y, h) => at(x, y, -h + 0.05 - y * 0.35), 0, low)];
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  // long fur, combed back along the tail over a smooth core; lit violet from above
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const line = new THREE.CatmullRomCurve3(tail([61, 121.6], [54, 119.4], [47, 117.8], [39, 116.7], [31, 115.8], [24, 114.6]).map(([x, y]) => new THREE.Vector3(0, y, x)));
  const glow = (y: number) => 0.04 + 0.4 * THREE.MathUtils.smoothstep(y, 0, 0.9);
  for (let i = 0; i < 4; i++) tuft(P, C, I, line.getPoint(0.1 + i * 0.15), line.getPoint(i * 0.15 + 0.46), new THREE.Vector3(), 0.155 - i * 0.02, 0.1, low);
  const [rings, ring] = low ? [5, 6] : [7, 9];
  for (let k = 0; k < rings; k++) for (let j = 0; j < ring; j++) {
    const t = k / (rings - 1);
    const c = line.getPoint(t * 0.78);
    const dir = line.getTangent(t * 0.78);
    const a = ((j + (k % 2) / 2) / ring) * Math.PI * 2 + rnd() * 0.4;
    const out = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    const r = 0.172 - 0.082 * t;
    const len = (0.3 + rnd() * 0.14) * (1 - 0.35 * t);
    const from = c.clone().addScaledVector(out, r * 0.56);
    const curl = new THREE.Vector3(-out.y, out.x, 0).multiplyScalar((rnd() - 0.5) * 0.14).addScaledVector(out, 0.01 + rnd() * 0.03);
    tuft(P, C, I, from, from.clone().addScaledVector(dir, len).addScaledVector(out, r * 0.05), curl, r * (low ? 0.62 : 0.52), glow(out.y), low);
  }
  // thin dark licks ride up the flame's inner side
  for (const [x, y, z, w] of [[0.02, 0.3, 0.72, 0.036], [0.05, 0.2, 0.66, 0.03], [-0.03, 0.24, 0.76, 0.026]] as const) tuft(P, C, I, new THREE.Vector3(x, 0.03, 0.44), new THREE.Vector3(x * 0.5, y, z), new THREE.Vector3(0, 0.13, 0.05), w, 0.16, low);
  const fur = new THREE.BufferGeometry();
  fur.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  fur.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  fur.setIndex(I);
  fur.computeVertexNormals();
  return mergeGeometries([...flame, fur])!;
});
export const plumeHalo = () => geo('shadow-tail-halo', () => halo(FLAME.slice(0, 1), 0.14, (x, y, h) => [h - 0.05, y, x]));
