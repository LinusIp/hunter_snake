/** Jade's leaves, traced off its card (docs/concepts/09-shop-screen-v2.webp) in the card's pixels: wing, plume, crest, ears. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geo } from '../clay.ts';
import { blades, leaves, mirror, type Leaf } from '../plumage.ts';
import type { Blade, Pt } from '../traced.ts';
import { at, FACE, HOOK, PX } from './jade-pose.ts';

// ------------------------------------------------------------------ the wing
/** the card shows the wing swept back; laid flat it is this much wider */
const SPREAD = 1.42;
const flat = (p: Pt[]): Pt[] => p.map(([x, y]) => [(HOOK[0] - x) * PX * SPREAD, (HOOK[1] - y) * PX]);
const blade = (l: number, t: Blade['t'], up: Pt[], lo: Pt[]): Blade => ({ l, t, up: flat(up), lo: flat(lo) });
const WING: Blade[] = [
  blade(0, [0.3, 0.42, 0.62], [[28, 46.5], [31.5, 50], [35.4, 53.8], [40.8, 60.8], [46, 67], [54, 79]], [[28, 46.5], [27, 53.8], [30, 63.8], [34.5, 72.3], [41.5, 77.7], [54, 79]]),
  blade(0, [0.3, 0.55, 0.8], [[25, 70], [31.5, 73], [38.5, 76.5], [44, 81], [56, 88]], [[25, 70], [26, 77], [30.8, 85], [37.5, 90.6], [44, 92], [56, 88]]),
  blade(0, [0.2, 0.55, 0.85], [[33.5, 94.2], [37.5, 91.5], [44, 91.5], [57, 93]], [[33.5, 94.2], [36, 98.5], [42, 99.5], [48, 98.5], [57, 93]]),
  blade(0, [0.15, 0.45, 0.72], [[38, 100.6], [42, 98.6], [48, 98], [60, 99]], [[38, 100.6], [42.3, 104.8], [49, 105.2], [54, 104], [60, 99]]),
  blade(0, [0.05, 0.25, 0.5], [[47, 108.8], [51.5, 106], [57, 104.5], [65, 104]], [[47, 108.8], [51, 112.6], [57.5, 113.8], [62, 111.5], [65, 104]]),
  blade(0, [0, 0.12, 0.3], [[56, 116.3], [60, 112.5], [64, 110], [69, 106]], [[56, 116.3], [60.5, 119.4], [66.5, 118.5], [69.5, 114], [69, 106]]),
  blade(1, [0.02, 0.12, 0.22], [[42.5, 72], [47, 71], [51, 73], [55, 79]], [[42.5, 72], [42.5, 78], [46.5, 82.5], [52, 84], [55, 79]]),
  blade(1, [0.05, 0.2, 0.34], [[41.8, 81.5], [46, 80.3], [51, 82], [57, 87]], [[41.8, 81.5], [43.5, 86.5], [48.5, 89.5], [53, 90], [57, 87]]),
  blade(1, [0.05, 0.2, 0.34], [[41.5, 89], [46, 87.3], [51.5, 88.3], [58, 93]], [[41.5, 89], [44.5, 94], [49.5, 96.5], [54, 96.5], [58, 93]]),
  blade(1, [0.02, 0.14, 0.28], [[46, 96.5], [50, 94.8], [54.5, 95.3], [61, 99]], [[46, 96.5], [49, 100.8], [54, 102.5], [58, 101.8], [61, 99]]),
  blade(1, [0, 0.08, 0.2], [[50, 103], [54, 101], [58, 101], [66, 104]], [[50, 103], [53.5, 107.3], [58.5, 108.8], [62.5, 107.5], [66, 104]]),
  blade(1, [0, 0.04, 0.12], [[58, 110.5], [61, 107], [64.5, 105.5], [70, 105.5]], [[58, 110.5], [61.5, 113], [66, 112.5], [69.5, 110], [70, 105.5]]),
  // the bud of light at the wing's knuckle
  blade(0, [0.6, 1, 1], [[45.5, 44], [41.5, 51], [40.8, 57], [44, 63], [50, 69]], [[45.5, 44], [49.5, 50], [53, 58.5], [54.5, 65.5], [50, 69]]),
];
const ARM: { up: Pt[]; lo: Pt[] } = {
  up: flat([[43.5, 63.5], [48, 66], [53, 69.2], [57.7, 73], [60, 78.5], [60.8, 87.7], [63, 94.6], [67, 99], [71.5, 102.5], [76, 104.5]]),
  lo: flat([[43.5, 63.5], [46.5, 68], [51, 72.5], [53.8, 78.5], [54, 87], [56, 94.8], [60.3, 102], [65.4, 107], [71.5, 110], [76, 111]]),
};
/** The arm: a smooth limb, green with a gold edge along its front (tone 1 is the arm's second colour). */
function arm(): THREE.BufferGeometry {
  const line = (p: Pt[]) => new THREE.SplineCurve(p.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(40);
  const [up, lo] = [line(ARM.up), line(ARM.lo)];
  const M = 18;
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  up.forEach((a, i) => {
    const b = lo[i]!;
    const [cx, cy, dx, dy] = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.x - b.x) / 2, (a.y - b.y) / 2];
    const deep = Math.min(0.09, Math.hypot(dx, dy) * 0.9);
    for (let j = 0; j <= M; j++) {
      const q = (j / M) * Math.PI * 2;
      const c = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.75;
      P.push(cx + dx * c, cy + dy * c, -0.02 - deep * Math.sin(q));
      C.push(c > 0.85 ? 1 : 0, 0, 0);
    }
  });
  for (let i = 0; i < up.length - 1; i++) for (let j = 0; j < M; j++) {
    const q = i * (M + 1) + j;
    I.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
export const jadeWing = (): [THREE.BufferGeometry, THREE.BufferGeometry] => [geo('jade-wing', () => blades(WING, 0.034, (x, y, h) => [x, y, 0.1 - h], 1)), geo('jade-arm', arm)];

// ------------------------------------------------------------------ the plume: a curl of pale leaves, its tip a thin blade
/** pixels round the tail's end: x to the card's right, y back along the tail */
const tuft = (l: number, t: Blade['t'], up: Pt[], lo: Pt[]): Blade => ({ l, t, up: up.map(([x, y]) => [-x * PX, y * PX]), lo: lo.map(([x, y]) => [-x * PX, y * PX]) });
const PLUME: Blade[] = [
  tuft(0, [0.5, 0.75, 1], [[1.6, 14.5], [0.5, 9], [-0.4, 4], [0, -3]], [[1.6, 14.5], [2.3, 9], [2.9, 4], [2.5, -3]]),
  tuft(2, [0.6, 1, 1], [[-1.3, 6.6], [-4, 4.6], [-4.8, 0], [-3.4, -6]], [[-1.3, 6.6], [1.5, 4.2], [2.3, 0], [2, -6]]),
  tuft(1, [0.3, 0.6, 0.8], [[5.4, 2], [3.2, 1.4], [1.5, -1.5], [0.5, -6]], [[5.4, 2], [6, -1], [4.8, -3.8], [2, -6.5]]),
];
export const jadePlume = () => geo('jade-plume', () => {
  const place = (x: number, y: number, h: number): [number, number, number] => [x, h - 0.05, y];
  const back = PLUME.slice(1).map((b): Blade => ({ ...b, l: 0, up: b.up.map(([x, y]) => [-x * 0.9, y * 0.85]), lo: b.lo.map(([x, y]) => [-x * 0.9, y * 0.85]) }));
  return mergeGeometries([blades(PLUME, 0.045, place), blades(back, 0.04, (x, y, h) => place(x, y, h - 0.09))])!;
});

// ------------------------------------------------------------------ crest and ears
/** a card pixel in head space, where its line of sight crosses the plane x = v or z = v */
export function onHead(x: number, y: number, axis: 'x' | 'z', v: number): THREE.Vector3 {
  const a = FACE(new THREE.Vector3(...at(x, y, 0)));
  const b = FACE(new THREE.Vector3(...at(x, y, 40)));
  return a.lerp(b, (v - a[axis]) / (b[axis] - a[axis]));
}
/** a leaf from its two edges (x, y, x, y) at stations from quill to tip, its middle on a plane; `lean` turns its outer edge back, `dark` shades its first half */
function leaf(t0: number, t1: number, axis: 'x' | 'z', on: (k: number) => number, edges: [number, number, number, number][], lean = 0, dark = 0): Leaf {
  const st = edges.map(([x1, y1, x2, y2], i) => {
    const k = i / (edges.length - 1);
    const c = onHead((x1 + x2) / 2, (y1 + y2) / 2, axis, on(k));
    const m = onHead((x1 + x2) / 2, (y1 + y2) / 2, 'z', c.z);
    const w = onHead(x1, y1, 'z', c.z).sub(m);
    w.z = w.length() * lean;
    return [c.x, c.y, c.z, w.x, w.y, w.z];
  });
  return [t0, t1, dark, st];
}
export const jadeCrest = () => geo('jade-crest', () => {
  // their quills run together into the forehead
  const main = leaf(0.78, 0.78, 'x', () => 0, [[121, 66, 123, 66], [118.6, 58.5, 123.4, 58.5], [113, 51.5, 121.8, 51], [106, 43, 119.3, 42], [102.3, 35.5, 115.5, 33.5], [103, 29, 110.5, 27.5], [105, 24.5, 106.8, 24], [105.7, 22.5, 105.7, 22.5]], 0, 0.5);
  const right = leaf(0.95, 0.95, 'x', () => -0.08, [[121.4, 66, 123.2, 66], [120.5, 57, 124.6, 56.5], [118.5, 48, 124.2, 46.5], [117, 41, 121, 39.5], [117.3, 35.5, 117.3, 35.5]]);
  const left = leaf(0.5, 0.5, 'x', (k) => 0.09 * k, [[120.6, 66, 122.4, 66], [116.8, 58.3, 120.4, 57], [110, 50, 115.5, 47.5], [102.5, 43.5, 108.5, 40.5], [96.8, 38.2, 101.5, 35.7], [94.8, 35, 96.6, 34], [94.2, 33, 94.2, 33]]);
  const low = leaf(0.25, 0.25, 'x', (k) => 0.01 + 0.17 * k, [[120.4, 66, 122.2, 66], [115.2, 58.8, 118.8, 57], [107, 51.5, 112.5, 48.5], [99.5, 45, 104.5, 42], [95.3, 40.2, 98.6, 38], [94, 36.5, 94, 36.5]]);
  // out of the card's sight: two rows down the back of the head, which the player sees on the board
  const nape = (x: number, y: number, tone: number): Leaf => [tone, tone, 0, [[0, y, -0.1, 0.03, 0, 0], [x * 0.5, y + 0.13, 0.12, 0.13, 0, 0], [x, y + 0.16, 0.34, 0.14, 0, 0], [x * 1.2, y + 0.12, 0.52, 0.09, 0, 0], [x * 1.3, y + 0.06, 0.64, 0, 0, 0]]];
  const row = [nape(0, 0.46, 0.5), nape(0.2, 0.4, 0.3), nape(0, 0.3, 0.2)];
  return leaves([main, right, left, low, mirror(left), mirror(low), ...row, mirror(row[1]!)], (x) => [x * 2, 0.6, -1], 0.04);
});
export const jadeEars = () => geo('jade-ears', () => {
  const e = [
    leaf(0.4, 0.4, 'z', (k) => 0.16 + 0.3 * k, [[84, 57, 84, 62.5], [77.5, 52, 77.5, 62], [70, 49.3, 70, 59.3], [65, 48.3, 65.5, 55], [62, 48.1, 62.5, 50.5], [61, 48.2, 61, 48.2]]),
    leaf(0.45, 0.45, 'z', (k) => 0.2 + 0.25 * k, [[83, 61.5, 83, 66], [76, 60.5, 76, 67], [70, 59.8, 70, 66.2], [65.5, 61, 66, 64.5], [63.6, 62.5, 63.6, 62.5]]),
    leaf(0.3, 0.3, 'z', (k) => 0.16 + 0.2 * k, [[82, 64, 82, 69], [75, 63.8, 75, 69.8], [69.5, 64, 69.5, 68.2], [66.5, 65.6, 66.5, 65.6]]),
    leaf(0.12, 0.12, 'z', (k) => 0.26 + 0.2 * k, [[84, 53, 84, 57], [78, 49.5, 78, 54], [73, 48.3, 73, 51], [70.5, 48.3, 70.5, 48.3]]),
    leaf(0.6, 0.6, 'z', (k) => 0.18 + 0.12 * k, [[80, 75, 80, 81], [76, 72.3, 76, 82.5], [71.5, 73.8, 72, 83], [69, 76.5, 69.5, 80.5], [68, 78.7, 68, 78.7]]),
  ];
  return leaves([...e, ...e.map(mirror)], (x) => [x, 0.1, -1], 0.032);
});
