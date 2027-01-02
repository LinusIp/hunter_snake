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
  { l: 0, t: [0.3, 0.42, 1], up: wing([28, 22.5], [30.5, 31], [35, 40], [41, 48], [47, 55], [57, 74]), lo: wing([28, 22.5], [24, 29], [22.3, 37], [23.5, 46], [27, 54], [32, 61], [40, 68], [57, 74]) },
  { l: 0, t: [0.4, 0.66, 0.96], up: wing([15.7, 55.5], [21, 58.5], [27, 62], [33, 65.5], [42, 70], [60, 85]), lo: wing([15.7, 55.5], [16, 61], [18.5, 67.5], [22.5, 73.5], [28, 79], [34, 83.5], [42, 86], [60, 85]) },
  { l: 0, t: [0.5, 0.7, 0.9], up: wing([23.7, 82], [28, 80.8], [33, 81.5], [38, 84], [62, 92]), lo: wing([23.7, 82], [26, 86], [30, 89.8], [35, 92.3], [41, 93], [62, 92]) },
  { l: 0, t: [0.5, 0.66, 0.8], up: wing([29.5, 94.5], [33, 91.8], [38, 91.5], [43, 93], [64, 97]), lo: wing([29.5, 94.5], [33, 97.8], [37.5, 99.8], [42, 100], [47, 98.5], [64, 97]) },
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
export const feathers = () => geo('shadow-wing', () => blades(WING, 0.026, plane, 0));
export const wingHalo = () => geo('shadow-wing-halo', () => halo(WING.filter((b) => b.l === 0), 0.12, plane));

/** A limb along a traced line: squarish, its radii in pixels; `tone` colours it from root to tip. */
function limb(line: [x: number, y: number, r: number][], place: (...p: Pt[]) => Pt[], z: number): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(line.map(([x, y]) => { const [u, v] = place([x, y])[0]!; return new THREE.Vector3(u, v, z); }), false, 'centripetal');
  const r = new THREE.CatmullRomCurve3(line.map((p, i) => new THREE.Vector3(i, p[2] * PX, 0)), false, 'centripetal');
  const [N, M] = [36, 12];
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const t = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const p = c.getPoint(i / N);
    c.getTangent(i / N, t);
    const w = r.getPoint(i / N).y;
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      const [x, y] = [Math.cos(a), Math.sin(a)].map((k) => Math.sign(k) * Math.abs(k) ** 0.75) as [number, number];
      P.push(p.x - t.y * w * x, p.y + t.x * w * x, p.z - w * 0.95 * y);
      C.push(i / N, 0, 0);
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
export const arm = () => geo('shadow-arm', () => limb([[75, 110, 4.6], [70.5, 104.5, 4.6], [65.5, 99, 4.2], [61.5, 92.5, 3.5], [59.5, 85, 3], [58.3, 77, 2.8], [55.5, 69.5, 2.5], [51, 62.5, 2.1], [45.5, 56, 1.5], [40, 48, 0.9], [35.5, 40.5, 0.35]], wing, -0.03));

// ------------------------------------------------------------------ the tail: dark fur, and a violet flame at its end
const FLAME: Blade[] = [
  { l: 0, t: [0.3, 0.62, 1], up: tail([16.5, 95], [19, 100], [20.5, 105.5], [23.5, 110.5], [28, 115.5], [36, 119]), lo: tail([16.5, 95], [14, 99.5], [12.8, 105], [14.5, 111], [18, 116], [23, 120], [29, 121.5], [36, 119]) },
  { l: 1, t: [0.3, 0.8, 1], up: tail([15.3, 102], [17.5, 107], [20.5, 112], [25, 116.5], [33, 119.5]), lo: tail([15.3, 102], [14.6, 107], [16.8, 112.5], [20.8, 117], [26, 119.8], [33, 119.5]) },
];
/** a tuft: a soft pointed tongue from `at` towards `to`, bowed by `bow` */
function tuft(P: number[], C: number[], I: number[], at: THREE.Vector3, to: THREE.Vector3, bow: THREE.Vector3, r: number, tone: number): void {
  const base = P.length / 3;
  const [N, M] = [5, 6];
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
export const plume = () => geo('shadow-tail', () => {
  const at = (x: number, y: number, h: number): [number, number, number] => [h, y, x];
  const flame = [blades(FLAME, 0.05, (x, y, h) => at(x, y, h - 0.03)), blades(FLAME.slice(0, 1).map((b): Blade => ({ ...b, up: b.up.map(([x, y]) => [x * 0.94, y * 0.8]), lo: b.lo.map(([x, y]) => [x * 0.94, y * 0.8]) })), 0.045, (x, y, h) => at(x, y, -h + 0.05 - y * 0.35))];
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  // the fur lies back along the tail in rings, shorter at the root
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const line = new THREE.CatmullRomCurve3(tail([55, 118.5], [47, 117], [39, 117], [31, 119], [25, 120]).map(([x, y]) => new THREE.Vector3(0, y, x)));
  const ring = 7;
  for (let k = 0; k < 8; k++) for (let j = 0; j < ring; j++) {
    const t = k / 7.5;
    const c = line.getPoint(t * 0.8);
    const dir = line.getTangent(t * 0.8);
    const a = ((j + (k % 2) / 2) / ring) * Math.PI * 2 + rnd() * 0.3;
    const out = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    const r = 0.145 - 0.05 * t;
    const len = 0.2 + rnd() * 0.09;
    const from = c.clone().addScaledVector(out, r * 0.45);
    tuft(P, C, I, from, from.clone().addScaledVector(dir, len).addScaledVector(out, r * 0.62), out.clone().multiplyScalar(0.035), r * 0.52, out.y > 0.3 ? 0.1 : 0.02);
  }
  // one long dark lick rides up the flame's inner side
  tuft(P, C, I, new THREE.Vector3(0.02, 0.05, 0.42), new THREE.Vector3(0.01, 0.34, 0.74), new THREE.Vector3(0, 0.14, 0.05), 0.06, 0.05);
  const fur = new THREE.BufferGeometry();
  fur.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  fur.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  fur.setIndex(I);
  fur.computeVertexNormals();
  return mergeGeometries([...flame, fur])!;
});
export const plumeHalo = () => geo('shadow-tail-halo', () => halo(FLAME.slice(0, 1), 0.14, (x, y, h) => [h - 0.05, y, x]));
