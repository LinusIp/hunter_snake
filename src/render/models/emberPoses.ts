/**
 * Ember's poses, measured off docs/concepts/11-evo-1-hatchling-sheet.webp. Positions are written in the sheet's
 * pixels and turned into board cells by `K` (the floor is y = -0.5, the head looks down -z).
 */
type V3 = [number, number, number];
/** board cells per pixel of the sheet's top row, as in scripts/sculpt/ember.mjs */
export const K = 0.0066;

export interface EmberLink {
  p: V3;
  yaw: number;
  pitch: number;
  /** width, thickness (belly to back), length along the spine */
  w: number;
  h: number;
  l: number;
  /** how much it wedges: length grows with x and y */
  bx: number;
  by: number;
}
export interface EmberPose {
  head: V3;
  /** yaw, pitch, roll of the head */
  look: V3;
  /** from the neck to the tail; the last one is the tail wedge */
  blocks: EmberLink[];
  /** the eggshell: its middle in the head, and how it is turned */
  shell: { at: V3; turn: V3 };
  /** where the pupil sits on each ball: right eye, left eye (outward), and up */
  gaze?: V3;
  /** the catch light on each ball */
  shine?: [[number, number], [number, number]];
  /** the belly slab let into the front, green on both sides of it (seen upright), not lying from flank to flank */
  inset?: boolean;
}
const R = Math.PI / 180;
const at = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];

/** a block of the top row's side view: middle in sheet pixels, slope of its spine (degrees below level), size in pixels, wedge */
const side = (xs: number, ys: number, down: number, w: number, h: number, l: number, by = 0): EmberLink => ({
  p: [0, (381 - ys) * K - 0.5, (xs - 449) * K], yaw: 0, pitch: down * R, w: w * K, h: h * K, l: l * K, bx: 0, by,
});
const REARED: EmberLink[] = [
  side(470, 267, 85, 94, 105, 78, -0.55),
  side(501, 317, 38, 108, 90, 82, -0.8),
  side(573.5, 337, 4, 110, 83, 86, -0.22),
  side(638, 341, 2, 82, 67, 62, -0.1),
];
/** the flat row, drawn 1.08 times as large */
const row = (xs: number, ys: number, w: number, h: number, l: number): EmberLink => ({
  p: [0, ((632 - ys) / 1.08) * K - 0.5, ((xs - 282.5) / 1.08) * K], yaw: 0, pitch: 0, w: (w / 1.08) * K, h: (h / 1.08) * K, l: (l / 1.08) * K, bx: 0, by: 0,
});
/** turns a laid body about the neck, seen from above */
const turned = (b: EmberLink[], degs: number[], z0 = 17 * K): EmberLink[] => b.map((k, i) => ({ ...k, yaw: degs[i]! * R, p: [Math.sin(degs[i]! * R) * (k.p[2] - z0), k.p[1], z0 + Math.cos(degs[i]! * R) * (k.p[2] - z0)] }));
/** in the side views the head looks a little towards us */
const LOOK = 18 * R;
const SHELL_SIDE = { at: at(-39, 23, 13), turn: [0, 54 * R, 0] as V3 };
export const EMBER_POSES = {
  side: { head: [0, (381 - 149) * K - 0.5, 0], look: [LOOK, 0, 0], blocks: REARED, shell: SHELL_SIDE, gaze: [-0.42, -0.42, -0.02] },
  front: {
    head: [0, (381 - 147) * K - 0.5, 0], look: [0, 0, 0],
    blocks: [side(458, 240, 86, 90, 100, 50), side(462, 289, 88, 103, 102, 72), side(470, 347, 82, 110, 94, 68), side(545, 340, 4, 136, 70, 76), side(610, 342, 2, 84, 60, 58)],
    shell: { at: at(-37, 30, -6), turn: [0, 0, 0] }, gaze: [-0.44, -0.42, -0.02], inset: true,
  },
  three: {
    head: [0.056, (385 - 167.5) * K - 0.5, 0], look: [0, 2.6 * R, -14 * R],
    blocks: turned([side(466, 277, 82, 92, 104, 68, -0.4), side(487, 331, 50, 100, 86, 70, -0.8), side(566, 338, 5, 104, 88, 79, -0.22), side(628, 337, 2, 78, 64, 58, -0.1)], [-5, -4, 9, 11]),
    shell: { at: at(-36, 29, -16), turn: [0, -20 * R, 0] }, gaze: [-0.44, -0.42, -0.02], inset: true },
  face: {
    head: [0, (381 - 147) * K - 0.5, 0], look: [0, 2.6 * R, -6.9 * R], blocks: REARED,
    shell: { at: at(-32, 30, -13), turn: [0, -14 * R, 0] }, gaze: [-0.44, -0.42, -0.02], inset: true,
  },
  row: {
    head: [0, ((632 - 518) / 1.08) * K - 0.5, 0], look: [LOOK, 0, 0],
    blocks: [row(437, 564, 137, 136, 138), row(560.5, 571.5, 120, 121, 116), row(668.5, 578, 108, 108, 105), row(753.5, 581.5, 86, 84, 80)],
    shell: SHELL_SIDE, gaze: [-0.42, -0.42, -0.02],
  },
  /** the shop and the pedestal: the sheet's three-quarter figure, head level */
  shop: { head: [0, (381 - 150) * K - 0.5, 0], look: [0, 0, -5 * R], blocks: REARED, shell: { at: at(-36, 29, -10), turn: [0, 5 * R, 0] }, inset: true },
  /** on the board only the shell is used */
  board: { head: [0, 0, 0], look: [0, 0, 0], blocks: [], shell: { at: at(-34, 30, 12), turn: [0, 35 * R, 0] } },
} satisfies Record<string, EmberPose>;
