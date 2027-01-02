/**
 * The sakura dragon's wings and tail, traced off its shop card in the card's pixels: white outer feathers that turn
 * pink inwards, short rose ones laid over them, a smooth deep pink arm with a shining petal at its tip; and a tail of
 * layered petals, pink above and pale below.
 */
import type * as THREE from 'three';
import { bunch, once, petal, type Petal, type Tint, type V3 } from './sakura-petals.ts';
import { UNIT } from './sakura-pose.ts';

/** how far the near wing is swept away from the picture's plane there */
export const SWEEP = 0.35;
/** a pixel of the card in the wing's own plane: x out from the shoulder, y up, h towards its face (-z) */
const wing = (px: number, py: number, h: number): V3 => {
  const x = ((68 - px) * UNIT) / Math.cos(SWEEP);
  return [x, ((105 - py) * UNIT) / 0.98 - 0.117 * Math.sin(SWEEP) * x, -h];
};
const OUTER: Tint = { run: [[0, '#d63a72'], [0.35, '#e8638f'], [0.7, '#f9a6c0'], [1, '#ffe2ea']], rim: '#fff0f3' };
const FIRST: Tint = { run: [[0, '#f08aac'], [0.4, '#ee6f9b'], [0.8, '#e6588c'], [1, '#f07aa4']], rim: '#ffc6d8' };
const INNER: Tint = { run: [[0, '#d8487c'], [0.5, '#e4608e'], [1, '#f08cae']], rim: '#f7a9c2' };
const COVER: Tint = { run: [[0, '#c02e62'], [0.6, '#d83e70'], [1, '#e2547f']], rim: '#e8688e' };
const ARM: Tint = { run: [[0, '#c83a70'], [0.5, '#d2487e'], [1, '#e0608f']], rim: '#e37aa2', rib: 0 };
const GLOW: Tint = { run: [[0, '#ffd9e0'], [1, '#fff4ee']], rim: '#ffffff', rib: 0.05, lit: 0.5 };
/** root to tip in pixels, half widths in pixels, height of root and tip over the wing's plane, colours */
type Feather = [line: [number, number][], half: number[], h: [number, number], tint: Tint];
const FEATHERS: Feather[] = [
  [[[49.5, 71], [48.6, 62], [46, 53]], [3, 5, 0], [-0.03, -0.03], GLOW],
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
const ARM_LINE: [number, number][] = [[69.5, 106], [63, 99.5], [58.8, 93], [56.6, 86], [54, 78], [50, 71.5], [45.5, 66.5]];
export const sakuraWing = () => once('wing', () => bunch([
  ...FEATHERS.map(([line, half, [h0, h1], tint]) => petal({ line: line.map(([x, y], i) => wing(x, y, h0 + ((h1 - h0) * i) / (line.length - 1))), half: half.map((v) => v * UNIT * 1.03), face: [0, 0, -1], tint, thick: 0.028, cup: 0.06, rows: 12 })),
  petal({ line: ARM_LINE.map(([x, y]) => wing(x, y, 0.1)), half: [4, 3.3, 3, 3.3, 3.5, 2.7, 0.8].map((v) => v * UNIT), face: [0, 0, -1], tint: ARM, thick: 0.085, cup: 0, rows: 20 }),
]));
/** the middle of the shining petal, for its halo */
export const GLOW_AT = wing(48, 61.5, -0.03);

// ------------------------------------------------------------------ the tail
const TOP: Tint = { run: [[0, '#c23268'], [0.5, '#d8487c'], [1, '#ec7aa2']], rim: '#f7a6c2' };
const UNDER: Tint = { run: [[0, '#d98b98'], [0.5, '#e8b0b2'], [1, '#f6dcd2']], rim: '#fbe9e0' };
const TIP: Tint = { run: [[0, '#d2447a'], [0.45, '#ea7aa4'], [0.75, '#fbc8d8'], [1, '#fff2f4']], rim: '#fff6f6' };
const CORAL: Tint = { run: [[0, '#d8507a'], [0.4, '#f0707e'], [1, '#ff9a92']], rim: '#ffb8ac' };
/** The plume at the tail's end, pointing back along +z, its face up. */
export const sakuraPlume = () => once('plume', () => {
  // the quill runs back and bows up a little; petals stand round it in rings, each ring over the one behind
  const quill = (t: number): V3 => [0, 0.02 + 0.13 * Math.sin(t * 2.2), t * 0.86];
  const parts: Petal[] = [];
  const RINGS = 5;
  for (let r = 0; r < RINGS; r++) {
    const t = 0.72 * (1 - r / (RINGS - 1));
    const n = r === RINGS - 1 ? 7 : 6;
    for (let k = 0; k < n; k++) {
      const a = ((k + (r % 2) * 0.5) / n) * Math.PI * 2;
      const [sx, sy] = [Math.sin(a), Math.cos(a)];
      const c = quill(t);
      const up = sy > -0.3;
      const long = (up ? 0.36 : 0.32) * (1 - t * 0.15);
      const R = 0.085 + 0.05 * Math.sin(Math.min(1, t * 1.6 + 0.2) * Math.PI);
      const at = (l: number, o: number): V3 => [c[0] + sx * o, c[1] + sy * o, c[2] + l];
      parts.push({ line: [at(-0.02, R * 0.35), at(long * 0.35, R * 1.25), at(long * 0.7, R * 1.6), at(long, R * 1.75)], half: [0.05, 0.1, 0.095, 0.02], face: [sx, sy, 0.25], tint: up ? TOP : UNDER, thick: 0.025, cup: -0.25, rows: 7 });
    }
  }
  const end = quill(0.72);
  const from = (x: number, y: number, z: number): V3 => [end[0] + x, end[1] + y, end[2] + z];
  parts.push(
    { line: [from(0, -0.03, -0.12), from(0, -0.13, 0.16), from(0, -0.1, 0.36), from(0, 0.06, 0.52)], half: [0.07, 0.135, 0.1, 0], face: [0, 1, 0.3], tint: TIP, rows: 12 },
    { line: [from(0.05, 0, -0.1), from(0.14, -0.02, 0.14), from(0.2, 0.06, 0.34)], half: [0.06, 0.1, 0], face: [0.3, 1, 0.1], tint: TIP },
    { line: [from(-0.05, 0, -0.1), from(-0.14, -0.02, 0.14), from(-0.2, 0.06, 0.34)], half: [0.06, 0.1, 0], face: [-0.3, 1, 0.1], tint: TIP },
    { line: [from(0, 0.06, -0.14), from(0.02, 0.2, 0.06), from(0, 0.34, 0.16), from(-0.03, 0.5, 0.24)], half: [0.05, 0.08, 0.065, 0], face: [0.6, 0.5, -0.5], tint: CORAL },
  );
  return bunch(parts.map(petal));
});
export type Plumage = { wing: () => THREE.BufferGeometry; plume: () => THREE.BufferGeometry };
