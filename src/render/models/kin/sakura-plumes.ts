/**
 * The sakura dragon's wings and tail, traced off its shop card in the card's pixels: white outer feathers that turn
 * pink inwards, short rose ones laid over them, a smooth deep pink arm with a shining petal at its tip; and a tail of
 * layered petals, pink above and pale below.
 */
import * as THREE from 'three';
import { bunch, once, petal, solid, type Petal, type Tint, type V3 } from './sakura-petals.ts';
import { UNIT } from './sakura-pose.ts';

/** how far the near wing is swept away from the picture's plane there */
export const SWEEP = 0.35;
/** the wing is made larger than the card's, for the board; the pose hangs it at its card size */
export const WIDE = 1.3;
/** a pixel of the card in the wing's own plane: x out from the shoulder, y up, h towards its face (-z) */
const wing = (px: number, py: number, h: number): V3 => {
  const x = ((68 - px) * UNIT) / Math.cos(SWEEP);
  return [x * WIDE, (((105 - py) * UNIT) / 0.98 - 0.117 * Math.sin(SWEEP) * x) * WIDE, -h * WIDE];
};
const OUTER: Tint = { run: [[0, '#dc5a88'], [0.35, '#f085ac'], [0.7, '#f9accb'], [1, '#ffe4ef']], edge: '#ffeaf3', rim: '#fff4f8', rib: 0.08 };
const FIRST: Tint = { run: [[0, '#f08aac'], [0.4, '#ee6f9b'], [0.8, '#e6588c'], [1, '#f07aa4']], edge: '#ffd6e6', rim: '#ffc6d8' };
const INNER: Tint = { run: [[0, '#a82a5a'], [0.5, '#d04878'], [1, '#ee80a6']], edge: '#f9a8c6', rim: '#f7a9c2' };
const COVER: Tint = { run: [[0, '#b83262'], [0.6, '#dc4c7c'], [1, '#e86490']], edge: '#f48fb4', rim: '#f088ac', rib: 0.06 };
const ARM: Tint = { run: [[0, '#c8447a'], [0.5, '#d4528a'], [1, '#ea78a8']], edge: '#fbb4d2', rim: '#f6a4c6', rib: 0 };
const GLOW: Tint = { run: [[0, '#ffc4cc'], [0.4, '#ffeeee'], [1, '#fffafa']], rim: '#fff8f0', rib: 0, lit: 0.2 };
/** root to tip in pixels, half widths in pixels, height of root and tip over the wing's plane, colours */
type Feather = [line: [number, number][], half: number[], h: [number, number], tint: Tint];
const FEATHERS: Feather[] = [
  [[[50.5, 72], [48.6, 65.5], [47.2, 59.5], [45.8, 52.4]], [3.5, 5.5, 5, 0], [-0.03, -0.03], GLOW],
  [[[50, 82], [41, 69.5], [32.5, 59.5], [27.2, 47.5]], [3.5, 5, 4.4, 0], [0, 0.02], FIRST],
  [[[50, 90], [39, 82.5], [30.5, 77.5], [24, 71]], [3.5, 5, 4.2, 0], [0.015, 0.035], OUTER],
  [[[52, 98], [42, 93], [34, 90.8], [27.2, 88]], [3.5, 4.6, 3.6, 0], [0.03, 0.05], OUTER],
  [[[56, 104], [46, 101.5], [39, 99.8], [33, 97.5]], [3.5, 3.9, 2.9, 0], [0.045, 0.06], OUTER],
  [[[59, 107], [51, 106.5], [46, 107], [41, 107.5]], [3.2, 3.6, 2.8, 0], [0.055, 0.07], OUTER],
  [[[62, 108], [56, 111], [51.5, 112.3], [47, 112.2]], [3.2, 3.6, 2.8, 0], [0.065, 0.08], INNER],
  [[[65, 109], [61, 114], [58.5, 117], [55.5, 118.3]], [3, 3.5, 2.6, 0], [0.075, 0.09], INNER],
  [[[67, 109], [65.5, 115], [64, 118.5], [62, 120.3]], [2.6, 3.2, 2.4, 0], [0.085, 0.1], INNER],
  [[[56, 84], [49, 79], [44, 76], [41.5, 73]], [3.5, 4.8, 3.8, 1], [0.05, 0.065], COVER],
  [[[57, 92], [50, 87], [44.5, 84.5], [41, 82.5]], [3.5, 4.8, 3.8, 1], [0.065, 0.08], COVER],
  [[[59, 99], [52, 95.5], [46.5, 93.5], [42.5, 92]], [3.5, 4.6, 3.6, 1], [0.08, 0.095], COVER],
  [[[63, 104], [56.5, 101.5], [51.5, 100.5], [47.5, 99.5]], [3.2, 4.2, 3.4, 1], [0.095, 0.11], COVER],
  [[[67, 107], [61, 107], [57, 107.5], [53.5, 108]], [3, 3.8, 3, 1], [0.11, 0.12], COVER],
];
const ARM_LINE: [number, number][] = [[75, 108.5], [70, 105.5], [64, 99], [60, 92.3], [57.9, 85.5], [55.3, 77.7], [51.2, 70.8], [46, 65.5]];
export const sakuraWing = (_far: boolean, low: boolean) => once(`wing-${low}`, () => bunch([
  ...FEATHERS.map(([line, half, [h0, h1], tint]) => petal({ line: line.map(([x, y], i) => wing(x, y, h0 + ((h1 - h0) * i) / (line.length - 1))), half: half.map((v) => v * UNIT * 1.03 * WIDE), face: [0, 0, -1], tint, thick: 0.036 * WIDE, cup: 0.04, rows: 10 }, low)),
  petal({ line: ARM_LINE.map(([x, y]) => wing(x, y, 0.15)), half: [3.4, 4.2, 3.6, 3.1, 3.4, 3.6, 2.8, 0.9].map((v) => v * UNIT * WIDE), face: [0, 0, -1], tint: ARM, thick: 0.085 * WIDE, cup: 0, rows: 20 }, low),
]));
/** the middle of the shining petal, for its halo */
export const GLOW_AT = wing(44.3, 59.5, -0.12);

// ------------------------------------------------------------------ the tail
const UNDER: Tint = { run: [[0, '#7e3a54'], [0.45, '#94566a'], [1, '#c89a90']], rim: '#d8b0a2' };
const TIP: Tint = { run: [[0, '#c83c74'], [0.5, '#e0608f'], [0.74, '#ee88b0'], [0.88, '#ffe6ee'], [1, '#ffffff']], edge: '#ffdcea', rim: '#ffd3e2' };
const CREAM: Tint = { run: [[0, '#d85a8c'], [0.3, '#f0a0b8'], [0.55, '#fbd9d8'], [1, '#fff6f4']], rim: '#fff8f6' };
const CORAL: Tint = { run: [[0, '#d6487a'], [0.4, '#e65e80'], [0.75, '#ee8094'], [1, '#ffc8c8']], rim: '#ffb0b8' };
/** the quill runs back and bows up */
const quill = (t: number): V3 => [0, -0.01 + 0.25 * Math.sin(t * 2.5), t * 0.92];
/** where each tuft of the plume's down sits: how far along (0..1), how far round (radians from the top), its size */
const TUFTS = Array.from({ length: 70 }, (_, i): [number, number, number] => {
  const odd = (k: number) => { const v = Math.sin(i * 78.23 + k * 37.7) * 43758.5; return v - Math.floor(v); };
  return [(i + odd(1)) / 70, i * 2.4 + odd(2) * 1.1, 0.7 + odd(3) * 0.5];
});
/** The plume's down: one soft body of round tufts that swell into each other. */
function down(low: boolean): THREE.BufferGeometry {
  const [N, M] = low ? [14, 12] : [54, 40];
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const [deep, mid, soft, pale] = ['#98285a', '#cb4a80', '#e880ac', '#d9a0a4'].map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  const col = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const c = quill(u * 1.07 - 0.32);
    const body = Math.sqrt(Math.min(1, 0.8 + u * 2)) * Math.sqrt(Math.min(1, 0.02 + (1 - u) * 5)) * (0.14 + 0.02 * Math.sin(u * 2.8));
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      let puff = 0;
      for (const [tu, ta, size] of TUFTS) {
        const round = Math.atan2(Math.sin(a - ta), Math.cos(a - ta));
        // longer than wide, and fuller towards the tip
        const d = Math.hypot(round / (0.72 * size), (u - tu) / (0.085 * size));
        if (d < 1) puff = Math.max(puff, 1 - d * d);
      }
      const r = body * (0.84 + 0.32 * puff);
      const [s, h] = [Math.sin(a), Math.cos(a)];
      P.push(c[0] + s * r, c[1] + h * r, c[2]);
      col.copy(deep).lerp(mid, THREE.MathUtils.smoothstep(puff, 0, 0.55)).lerp(soft, THREE.MathUtils.smoothstep(puff, 0.5, 1) * 0.5).lerp(pale, THREE.MathUtils.smoothstep(-h, 0.5, 0.95) * 0.6);
      C.push(col.r, col.g, col.b);
      if (i < N && j < M) { const q = i * (M + 1) + j; I.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); }
    }
  }
  return solid(P, C, I);
}
/** The plume at the tail's end, pointing back along +z, its face up. */
export const sakuraPlume = (low: boolean) => once(`plume-${low}`, () => {
  const parts: Petal[] = [];
  // dusky tufts hang out below
  for (const [[z0, y0], [z1, y1], r] of [[[0.34, 0.1], [0.69, -0.06], 0.075], [[0.27, 0.08], [0.55, -0.135], 0.08], [[0.18, 0.05], [0.39, -0.14], 0.08], [[0.09, 0.03], [0.23, -0.12], 0.075]] as [[number, number], [number, number], number][]) for (const s of [-1, 1]) {
    const [dz, dy] = [z1 - z0, y1 - y0];
    parts.push({ line: [[s * 0.03, y0, z0], [s * 0.1, y0 + dy * 0.45, z0 + dz * 0.25], [s * 0.1, y0 + dy * 0.85, z0 + dz * 0.65], [s * 0.07, y1, z1]], half: [0.06, r, r, r * 0.6], blunt: 0.7, face: [s, -0.35, 0], tint: UNDER, thick: 0.05, cup: -0.25, rows: 9 });
  }
  parts.push(
    // a broad one that sweeps down and up again to a white tip, a pale one in its lap
    { line: [[0.02, 0.2, 0.48], [0.05, 0.1, 0.76], [0.05, 0.14, 0.97], [0.02, 0.315, 1.15]], half: [0.1, 0.12, 0.09, 0], face: [0.8, 0.6, 0.1], tint: TIP, thick: 0.05, cup: 0.3, rows: 14 },
    { line: [[0.11, 0.2, 0.62], [0.13, 0.215, 0.76], [0.1, 0.285, 0.93]], half: [0.03, 0.055, 0], face: [0.8, 0.6, 0.1], tint: CREAM, thick: 0.04 },
    { line: [[-0.1, 0.19, 0.5], [-0.13, 0.17, 0.72], [-0.12, 0.25, 0.9]], half: [0.06, 0.09, 0], face: [-0.8, 0.6, 0.1], tint: CREAM, thick: 0.04 },
    // the coral ribbon that waves up from the end, and a short one beside it
    { line: [[0.02, 0.27, 0.66], [0.03, 0.37, 0.79], [0.02, 0.48, 0.88], [0.02, 0.6, 0.955], [0.01, 0.76, 1.02]], half: [0.055, 0.065, 0.055, 0.075, 0], face: [0.9, 0.3, 0.1], tint: CORAL, thick: 0.045, rows: 18 },
    { line: [[0, 0.27, 0.64], [0, 0.39, 0.75], [-0.01, 0.53, 0.82]], half: [0.05, 0.05, 0], face: [0.9, 0.3, 0.1], tint: CORAL, thick: 0.04 },
  );
  return bunch([down(low), ...parts.map((p) => petal(p, low))]);
});
