/**
 * The sakura dragon's wings and tail, traced off its shop card in the card's pixels: white outer feathers that turn
 * pink inwards, short rose ones laid over them, a smooth deep pink arm with a shining petal at its tip; and a tail of
 * layered petals, pink above and pale below.
 */
import { bunch, once, petal, type Petal, type Tint, type V3 } from './sakura-petals.ts';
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
const OUTER: Tint = { run: [[0, '#d63a7a'], [0.35, '#ea689c'], [0.7, '#fbaacb'], [1, '#ffe6f0']], rim: '#fff4f8' };
const FIRST: Tint = { run: [[0, '#f08aac'], [0.4, '#ee6f9b'], [0.8, '#e6588c'], [1, '#f07aa4']], rim: '#ffc6d8' };
const INNER: Tint = { run: [[0, '#d8487c'], [0.5, '#e4608e'], [1, '#f08cae']], rim: '#f7a9c2' };
const COVER: Tint = { run: [[0, '#bb2e68'], [0.6, '#d8437c'], [1, '#e45a8c']], rim: '#ee77a0' };
const ARM: Tint = { run: [[0, '#c83a70'], [0.5, '#d2487e'], [1, '#e0608f']], rim: '#e37aa2', rib: 0 };
const GLOW: Tint = { run: [[0, '#ffc9d8'], [0.4, '#ffe4e8'], [1, '#fff1ec']], rim: '#fff6f4', rib: 0.05, lit: 0.25 };
/** root to tip in pixels, half widths in pixels, height of root and tip over the wing's plane, colours */
type Feather = [line: [number, number][], half: number[], h: [number, number], tint: Tint];
const FEATHERS: Feather[] = [
  [[[50, 73], [48.9, 65], [47.8, 59], [45.3, 52.5]], [3, 4.8, 4.2, 0], [-0.03, -0.03], GLOW],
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
const ARM_LINE: [number, number][] = [[70, 105.5], [64, 99], [60, 92.3], [57.9, 85.5], [55.3, 77.7], [51.2, 70.8], [46, 65.5]];
export const sakuraWing = () => once('wing', () => bunch([
  ...FEATHERS.map(([line, half, [h0, h1], tint]) => petal({ line: line.map(([x, y], i) => wing(x, y, h0 + ((h1 - h0) * i) / (line.length - 1))), half: half.map((v) => v * UNIT * 1.03 * WIDE), face: [0, 0, -1], tint, thick: 0.036 * WIDE, cup: 0.04, rows: 12 })),
  petal({ line: ARM_LINE.map(([x, y]) => wing(x, y, 0.15)), half: [4.4, 3.6, 3.1, 3.4, 3.6, 2.8, 0.9].map((v) => v * UNIT * WIDE), face: [0, 0, -1], tint: ARM, thick: 0.085 * WIDE, cup: 0, rows: 20 }),
]));
/** the middle of the shining petal, for its halo */
export const GLOW_AT = wing(48.3, 61.5, -0.03);

// ------------------------------------------------------------------ the tail
const TOP: Tint = { run: [[0, '#c43c74'], [0.5, '#d54c83'], [1, '#e26a9c']], rim: '#e67ea9', rib: 0.08 };
const UNDER: Tint = { run: [[0, '#d27a94'], [0.5, '#eaaab4'], [1, '#f9d6d2']], rim: '#fbe2da' };
const TIP: Tint = { run: [[0, '#d2447a'], [0.45, '#ea7aa4'], [0.75, '#fbc8d8'], [1, '#fff2f4']], rim: '#fff6f6' };
const CORAL: Tint = { run: [[0, '#d54c80'], [0.45, '#ec6c80'], [1, '#ff9690']], rim: '#ffb8ac' };
/** The plume at the tail's end, pointing back along +z, its face up. */
export const sakuraPlume = () => once('plume', () => {
  // the quill runs back and bows up; round petals lie on it in rings, each ring over the one behind
  const quill = (t: number): V3 => [0, -0.01 + 0.25 * Math.sin(t * 2.5), t * 0.92];
  const parts: Petal[] = [];
  const RINGS = 6;
  for (let r = 0; r < RINGS; r++) {
    const t = 0.7 * (1 - r / (RINGS - 1));
    const c = quill(t);
    const R = 0.14 + 0.03 * Math.sin(Math.min(1, t * 1.3 + 0.1) * Math.PI);
    for (let k = 0; k < 6; k++) {
      const a = ((k + (r % 2) * 0.5) / 6) * Math.PI * 2;
      const [sx, sy] = [Math.sin(a), Math.cos(a)];
      const up = sy > -0.25;
      const long = up ? 0.3 : 0.36;
      const at = (l: number, o: number): V3 => [c[0] + sx * o, c[1] + sy * o * (up ? 1 : 1.25), c[2] + l];
      parts.push({ line: [at(-0.1, R * 0.4), at(-0.02, R * 0.85), at(long * 0.3, R * 1.02), at(long * 0.65, R * 1.22), at(long, R * 1.3)], half: up ? [0.07, 0.125, 0.14, 0.12, 0.05] : [0.06, 0.1, 0.11, 0.09, 0.04], blunt: 0.66, face: [sx, sy, 0.3], tint: up ? TOP : UNDER, thick: 0.035, cup: -0.3, rows: 8 });
    }
  }
  const end = quill(0.72);
  const from = (x: number, y: number, z: number): V3 => [end[0] + x, end[1] + y, end[2] + z];
  parts.push(
    { line: [from(0, -0.03, -0.14), from(0, -0.14, 0.14), from(0, -0.1, 0.34), from(0, 0.08, 0.5)], half: [0.09, 0.15, 0.115, 0], face: [0.5, 1, 0.2], tint: TIP, thick: 0.045, rows: 12 },
    { line: [from(0.05, 0.02, -0.1), from(0.14, 0, 0.14), from(0.17, 0.08, 0.34)], half: [0.07, 0.11, 0], face: [0.5, 1, 0.1], tint: TIP, thick: 0.04 },
    { line: [from(-0.05, 0.02, -0.1), from(-0.14, 0, 0.14), from(-0.17, 0.08, 0.34)], half: [0.07, 0.11, 0], face: [-0.5, 1, 0.1], tint: TIP, thick: 0.04 },
    { line: [from(0, 0.04, -0.06), from(0.02, 0.14, 0.13), from(0, 0.28, 0.24), from(-0.03, 0.47, 0.33)], half: [0.06, 0.09, 0.075, 0], face: [0.75, 0.45, -0.45], tint: CORAL, thick: 0.04 },
  );
  return bunch(parts.map(petal));
});
