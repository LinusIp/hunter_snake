/** Jade's leaves, traced off its card (docs/concepts/09-shop-screen-v2.webp) in the card's pixels: wing, plume, crest, ears. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geo, ss } from '../clay.ts';
import { blades, raised } from '../plumage.ts';
import type { Blade, Pt } from '../traced.ts';
import { at, FACE, HOOK, PX } from './jade-pose.ts';

// ------------------------------------------------------------------ the wing
/** the card shows the wing swept back; laid flat it is this much wider */
const SPREAD = 1.42;
const flat = (p: Pt[]): Pt[] => p.map(([x, y]) => [(HOOK[0] - x) * PX * SPREAD, (HOOK[1] - y) * PX]);
const blade = (l: number, t: Blade['t'], up: Pt[], lo: Pt[]): Blade => ({ l, t, up: flat(up), lo: flat(lo) });
const WING: Blade[] = [
  blade(0, [0.5, 0.56, 0.72], [[28, 46.5], [31.5, 50], [35.4, 53.8], [40.8, 60.8], [46, 67], [54, 79]], [[28, 46.5], [27, 53.8], [30, 63.8], [34.5, 72.3], [41.5, 77.7], [54, 79]]),
  blade(0, [0.58, 0.72, 0.95], [[25, 70], [31.5, 73], [38.5, 76.5], [44, 81], [56, 88]], [[25, 70], [26, 77], [30.8, 85], [37.5, 90.6], [44, 92], [56, 88]]),
  blade(0, [0.3, 0.6, 0.85], [[33.5, 94.2], [37.5, 91.5], [44, 91.5], [57, 93]], [[33.5, 94.2], [36, 98.5], [42, 99.5], [48, 98.5], [57, 93]]),
  blade(0, [0.15, 0.45, 0.72], [[38, 100.6], [42, 98.6], [48, 98], [60, 99]], [[38, 100.6], [42.3, 104.8], [49, 105.2], [54, 104], [60, 99]]),
  blade(0, [0.05, 0.25, 0.5], [[47, 108.8], [51.5, 106], [57, 104.5], [65, 104]], [[47, 108.8], [51, 112.6], [57.5, 113.8], [62, 111.5], [65, 104]]),
  blade(0, [0, 0.12, 0.3], [[56, 116.3], [60, 112.5], [64, 110], [69, 106]], [[56, 116.3], [60.5, 119.4], [66.5, 118.5], [69.5, 114], [69, 106]]),
  blade(1, [0.02, 0.12, 0.22], [[42.5, 72], [47, 71], [51, 73], [55, 79]], [[42.5, 72], [42.5, 78], [46.5, 82.5], [52, 84], [55, 79]]),
  blade(1, [0.05, 0.2, 0.34], [[41.8, 81.5], [46, 80.3], [51, 82], [57, 87]], [[41.8, 81.5], [43.5, 86.5], [48.5, 89.5], [53, 90], [57, 87]]),
  blade(1, [0.05, 0.2, 0.34], [[41.5, 89], [46, 87.3], [51.5, 88.3], [58, 93]], [[41.5, 89], [44.5, 94], [49.5, 96.5], [54, 96.5], [58, 93]]),
  blade(1, [0.02, 0.14, 0.28], [[46, 96.5], [50, 94.8], [54.5, 95.3], [61, 99]], [[46, 96.5], [49, 100.8], [54, 102.5], [58, 101.8], [61, 99]]),
  blade(1, [0, 0.08, 0.2], [[50, 103], [54, 101], [58, 101], [66, 104]], [[50, 103], [53.5, 107.3], [58.5, 108.8], [62.5, 107.5], [66, 104]]),
  blade(1, [0, 0.04, 0.12], [[58, 110.5], [61, 107], [64.5, 105.5], [70, 105.5]], [[58, 110.5], [61.5, 113], [66, 112.5], [69.5, 110], [70, 105.5]]),
];
const ARM: { up: Pt[]; lo: Pt[] } = {
  up: flat([[43.5, 63.5], [48, 66], [53, 69.2], [57.7, 73], [60, 78.5], [60.8, 87.7], [63, 94.6], [67, 99], [71.5, 102.5], [76, 104.5]]),
  lo: flat([[43.5, 63.5], [46.5, 68], [51, 72.5], [53.8, 78.5], [54, 87], [56, 94.8], [60.3, 102], [65.4, 107], [71.5, 110], [76, 111]]),
};
/** The arm: a smooth limb, green with a gold edge along its front (tone 1 is the arm's second colour). */
function arm(low: boolean): THREE.BufferGeometry {
  const line = (p: Pt[]) => new THREE.SplineCurve(p.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(low ? 14 : 40);
  const [up, lo] = [line(ARM.up), line(ARM.lo)];
  const M = low ? 8 : 18;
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
      C.push(c > 0.93 ? 1 : 0, 0, 0);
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
/** the card's leaves are plain: fills in the midribs pressed by `blades` (its rows: 11 points across the front, 5 across the back, 17 each; low: 5, 3 and 8) */
function plain(g: THREE.BufferGeometry, low: boolean): THREE.BufferGeometry {
  const [rows, face, back] = low ? [8, 5, 3] : [17, 11, 5];
  for (const a of [g.attributes.position, g.attributes.tone] as THREE.BufferAttribute[]) for (let b = 0; b < a.count; b += rows * (face + back)) for (let r = 0; r < rows; r++) {
    const q = b + r * face + (face >> 1);
    a.setXYZ(q, (a.getX(q - 1) + a.getX(q + 1)) / 2, (a.getY(q - 1) + a.getY(q + 1)) / 2, (a.getZ(q - 1) + a.getZ(q + 1)) / 2);
  }
  g.computeVertexNormals();
  return g;
}
export const jadeWing = (_far: boolean, low: boolean) => geo(`jade-wing-${low}`, () => plain(blades(WING, 0.034, (x, y, h) => [x, y, 0.1 - h], 1, low), low));
export const jadeArm = (_far: boolean, low: boolean) => geo(`jade-arm-${low}`, () => arm(low));

// ------------------------------------------------------------------ the plume: a curl of pale leaves, its tip a thin blade
/** pixels round the tail's end: x to the card's right, y back along the tail */
const tuft = (l: number, t: Blade['t'], up: Pt[], lo: Pt[]): Blade => ({ l, t, up: up.map(([x, y]) => [-x * PX, y * PX]), lo: lo.map(([x, y]) => [-x * PX, y * PX]) });
const PLUME: Blade[] = [
  tuft(0, [0.5, 0.75, 1], [[1.6, 14.5], [0.5, 9], [-0.4, 4], [0, -3]], [[1.6, 14.5], [2.3, 9], [2.9, 4], [2.5, -3]]),
  tuft(2, [0.6, 1, 1], [[-1.3, 6.6], [-4, 4.6], [-4.8, 0], [-3.4, -6]], [[-1.3, 6.6], [1.5, 4.2], [2.3, 0], [2, -6]]),
  tuft(1, [0.3, 0.6, 0.8], [[5.4, 2], [3.2, 1.4], [1.5, -1.5], [0.5, -6]], [[5.4, 2], [6, -1], [4.8, -3.8], [2, -6.5]]),
];
export const jadePlume = (low: boolean) => geo(`jade-plume-${low}`, () => {
  const place = (x: number, y: number, h: number): [number, number, number] => [x, h - 0.05, y];
  const back = PLUME.slice(1).map((b): Blade => ({ ...b, l: 0, up: b.up.map(([x, y]) => [-x * 0.9, y * 0.85]), lo: b.lo.map(([x, y]) => [-x * 0.9, y * 0.85]) }));
  return mergeGeometries([plain(blades(PLUME, 0.045, place, 0, low), low), blades(back, 0.04, (x, y, h) => place(x, y, h - 0.09), 0, low)])!;
});

// ------------------------------------------------------------------ crest and ears
/** a card pixel in head space, where its line of sight crosses the plane x = v or z = v */
export function onHead(x: number, y: number, axis: 'x' | 'z', v: number): THREE.Vector3 {
  const a = FACE(new THREE.Vector3(...at(x, y, 0)));
  const b = FACE(new THREE.Vector3(...at(x, y, 40)));
  return a.lerp(b, (v - a[axis]) / (b[axis] - a[axis]));
}
/** a leaf: its two edges (x, y, x, y) on the card from quill to tip, and its colours: quill, middle, tip; the second edge's side is lit by `lit` */
interface Spear { on: (k: number) => number; axis: 'x' | 'z'; e: [number, number, number, number][]; c: [string, string, string]; lit: number; lean?: number; fat?: number }
type V6 = [c: THREE.Vector3, w: THREE.Vector3];
function stations({ on, axis, e, lean = 0 }: Spear): V6[] {
  return e.map(([x1, y1, x2, y2], i) => {
    const c = onHead((x1 + x2) / 2, (y1 + y2) / 2, axis, on(i / (e.length - 1)));
    const m = onHead((x1 + x2) / 2, (y1 + y2) / 2, 'z', c.z);
    const w = onHead(x1, y1, 'z', c.z).sub(m);
    w.z = w.length() * lean;
    return [c, w];
  });
}
/** Crisp pointed leaves with a raised spine, one flank lit and the other in shade, painted in vertex colours. */
function spears(list: [V6[], Spear, boolean][], out: (x: number) => [number, number, number], thick: number, low: boolean): THREE.BufferGeometry {
  const N = low ? 8 : 18;
  const COLS = [-1, -0.9, -0.5, 0, 0, 0.5, 0.9, 1]; // the spine twice: its crease stays sharp
  const [P, C, I]: [number[], number[], number[]] = [[], [], []];
  const [c, w, n, v, t] = Array.from({ length: 5 }, () => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  for (const [st, spec, flip] of list) {
    const m = flip ? -1 : 1;
    const line = new THREE.CatmullRomCurve3(st.map(([p]) => new THREE.Vector3(p.x * m, p.y, p.z)), false, 'centripetal');
    const half = new THREE.CatmullRomCurve3(st.map(([, p]) => new THREE.Vector3(p.x * m, p.y, p.z)), false, 'catmullrom', 0.5);
    const face = new THREE.Vector3(...out(line.points[Math.floor(st.length / 2)]!.x));
    const tone = spec.c.map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color];
    const k = new THREE.Color();
    for (const side of [1, -1]) {
      const base = P.length / 3;
      const cols = side > 0 ? COLS : [-1, 0, 1];
      for (let i = 0; i <= N; i++) {
        const u = 1 - (1 - i / N) ** 1.3;
        line.getPoint(u, c);
        half.getPoint(u, w);
        line.getTangent(u, t);
        n.crossVectors(t, w).normalize();
        if (n.dot(face) < 0) n.negate();
        const h = Math.min(thick * (spec.fat ?? 1), w.length() * 0.5) * (i === N ? 0 : 1);
        for (const [j, s] of cols.entries()) {
          const rise = side > 0 ? h * (Math.abs(s) > 0.95 ? 0 : 0.35 + 0.65 * (1 - Math.abs(s))) : -h * 0.5 * (1 - Math.abs(s));
          v.copy(c).addScaledVector(w, s).addScaledVector(n, rise);
          P.push(v.x, v.y, v.z);
          k.copy(tone[0]).lerp(tone[1], ss(0.05, 0.55, u)).lerp(tone[2], ss(0.5, 1, u));
          const right = side > 0 && (s < 0 || (s === 0 && j === 3));
          k.multiplyScalar(right ? 1 + spec.lit : 1 - spec.lit * 0.6);
          if (side > 0 && Math.abs(s) > 0.85) k.lerp(tone[2], 0.45 * ss(0.1, 0.4, u));
          C.push(k.r, k.g, k.b);
        }
      }
      const q = cols.length;
      for (let i = 0; i < N; i++) for (let j = 0; j < q - 1; j++) {
        if (side > 0 && j === 3) continue;
        const a = base + i * q + j;
        I.push(a, a + 1, a + q, a + 1, a + q + 1, a + q);
      }
      // wound so that each face looks out
      const a = base + Math.floor(N / 2) * q;
      const at = (i: number) => new THREE.Vector3().fromArray(P, i * 3);
      line.getTangent(0.5, t);
      half.getPoint(0.5, w);
      if (n.crossVectors(t, w).dot(face) < 0) n.negate();
      const turn = at(a + 1).sub(at(a)).cross(at(a + q).sub(at(a))).dot(n) * side;
      if (turn < 0) for (let i = I.length - 3; i >= 0 && I[i]! >= base; i -= 3) [I[i + 1], I[i + 2]] = [I[i + 2]!, I[i + 1]!];
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const grown = (s: Spear, flip = false): [V6[], Spear, boolean] => [stations(s), s, flip];
const ROOT: [number, number, number, number] = [121, 63.8, 122.4, 63.4];
/** their quills lie on the forehead, not in it */
const OUT = (k: number) => 0.075 * Math.max(0, 1 - 2 * k);
const TEAL: Spear['c'] = ['#008058', '#00bf8c', '#2cf0c0'];
const DEEP: Spear['c'] = ['#004a34', '#00724f', '#00946a'];
/** The crest; in play its leaves stand up, over the rows that lie down the back of the head. */
export const jadeCrest = (low: boolean, play: boolean) => geo(`jade-crest-${low}-${play}`, () => {
  // four leaves fan out of one point on the forehead
  const main: Spear = { axis: 'x', on: (k) => 0.01 + OUT(k), e: [ROOT, [116, 55.5, 121.5, 54], [109, 46, 118.5, 43], [103.5, 37, 115, 33.5], [102.3, 32, 111.5, 28], [103.8, 26.5, 108.3, 25], [105.8, 22.6, 105.8, 22.6]], c: TEAL, lit: 0.25 };
  const right: Spear = { axis: 'x', on: (k) => -0.05 + 1.6 * OUT(k), e: [ROOT, [119.3, 53.5, 124, 54.5], [117.3, 43.5, 124, 47], [116.6, 38.5, 121.3, 42], [117.4, 35.2, 117.4, 35.2]], c: ['#0b9a70', '#3fe0b0', '#86f4d2'], lit: 0.2 };
  const left: Spear = { axis: 'x', on: (k) => 0.01 + 0.15 * k + OUT(k), e: [ROOT, [118, 60.6, 120, 58.6], [114.3, 56.5, 118.5, 53], [105, 47.5, 111, 43], [98, 40, 103, 36], [94.3, 33.2, 94.3, 33.2]], c: ['#006b4a', '#00a676', '#20d8a4'], lit: 0.3 };
  const last: Spear = { axis: 'x', on: (k) => 0.02 + 0.22 * k + 1.2 * OUT(k), e: [ROOT, [117, 61.2, 119.6, 59.6], [112.4, 57.8, 116, 55], [103.8, 50.5, 108, 46.5], [97.2, 43, 100.6, 39.6], [94.2, 36.4, 94.2, 36.4]], c: DEEP, lit: 0.3 };
  // out of the card's sight: rows down the back of the head, which the player sees on the board
  const nape = (x: number, y: number, c: Spear['c'], flip = false): [V6[], Spear, boolean] => [([[0, y, -0.12, 0.03], [x * 0.5, y + 0.14, 0.1, 0.13], [x, y + 0.19, 0.34, 0.15], [x * 1.25, y + 0.15, 0.56, 0.1], [x * 1.4, y + 0.1, 0.74, 0]] as const).map(([a, b, d, w]): V6 => [new THREE.Vector3(a, b, d), new THREE.Vector3(w, 0, 0)]), { ...left, c }, flip];
  const rows = [nape(0, 0.47, TEAL), nape(0.21, 0.4, left.c), nape(0.21, 0.4, left.c, true), nape(0, 0.3, DEEP), nape(0.24, 0.24, DEEP), nape(0.24, 0.24, DEEP, true)];
  const [flame, back] = [[grown(main), grown(right), grown(left), grown(last), ...[left, last].map((l, i) => grown({ ...l, on: (k: number) => (0.14 + 0.06 * i) * k }, true))], rows].map((l) => spears(l, (x) => [x * 2, 0.6, -1], 0.05, low)) as [THREE.BufferGeometry, THREE.BufferGeometry];
  return mergeGeometries([play ? raised(flame) : flame, back])!;
});
export const jadeEars = (low: boolean) => geo(`jade-ears-${low}`, () => {
  const long: Spear = { axis: 'z', on: (k) => 0.16 + 0.3 * k, e: [[84.5, 58, 84, 64.5], [76, 53, 77, 63.3], [69, 50, 70.5, 60.5], [64.5, 48.8, 65, 55.5], [61, 48.2, 61, 48.2]], c: ['#005a3f', '#00825b', '#06a878'], lit: 0.22 };
  const e: Spear[] = [
    long,
    { ...long, on: (k) => 0.3 + 0.2 * k, e: [[85, 54, 84, 60], [77, 50, 77, 56], [71, 49, 72, 53], [66.5, 49.3, 66.5, 49.3]], c: ['#04472f', '#056044', '#077a58'] },
    { ...long, on: (k) => 0.14 + 0.2 * k, e: [[83.5, 62.5, 82.5, 69.5], [75, 62.5, 75, 70], [69, 63, 69.5, 68.8], [64.3, 63.8, 64.3, 63.8]] },
    { ...long, on: (k) => 0.12 + 0.2 * k, e: [[79, 61, 78, 65], [73, 60.3, 73, 65.5], [68, 60.5, 67.5, 65.3], [63.6, 63.2, 63.6, 63.2]], c: ['#00704e', '#00906a', '#12b88a'] },
    { ...long, on: (k) => 0.18 + 0.12 * k, e: [[79.5, 74, 79.5, 81.5], [75, 71.5, 75.3, 83], [70.5, 73.6, 71, 83.8], [67, 79, 67, 79]], c: ['#05684a', '#119268', '#5cc98a'] },
  ];
  // the tip of the far ear, peeping out beyond its horn on the card
  const peep: Spear = { axis: 'z', on: (k) => 0.1 + 0.1 * k, e: [[135.5, 61, 137, 63], [137.5, 56.5, 141, 60], [142.2, 54.6, 142.2, 54.6]], c: ['#0a8a80', '#14a89c', '#2cc8ba'], lit: 0.1 };
  return spears([...e.flatMap((l) => [grown(l), grown(l, true)]), grown(peep)], (x) => [x, 0.1, -1], 0.04, low);
});
