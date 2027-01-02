/**
 * The sakura dragon's pose, traced off its shop card: every joint between two blocks where the picture shows it, in
 * the card's own pixels (from its crop's corner at 633, 540), with a guessed depth towards the viewer.
 */
import * as THREE from 'three';
import type { Spine } from '../SculptDragon.tsx';

type V3 = [number, number, number];
/** the card's camera: 0.5 round to the right, 0.19 up, 166 pixels to 3.9 units, looking at (0, 1.75, 0) */
const [YAW, PITCH] = [0.5, 0.19];
export const UNIT = 3.9 / 166;
const [LOOK, FAR] = [1.75, 3.9 / 2 / Math.tan(Math.PI / 18)];
export const RIGHT = new THREE.Vector3(-Math.cos(YAW), 0, -Math.sin(YAW));
export const TOWARDS = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), -Math.cos(YAW) * Math.cos(PITCH));
export const UPWARDS = new THREE.Vector3().crossVectors(TOWARDS, RIGHT);
/** the point a card pixel shows, `d` units nearer than the middle of the dragon */
export function card(px: number, py: number, d: number): THREE.Vector3 {
  const k = UNIT * (1 - d / FAR);
  return new THREE.Vector3(0, LOOK, 0).addScaledVector(RIGHT, (px - 83) * k).addScaledVector(UPWARDS, (83 - py) * k).addScaledVector(TOWARDS, d);
}
/** a direction by its parts to the right, up and towards the viewer */
const dir = (r: number, u: number, t: number) => new THREE.Vector3().addScaledVector(RIGHT, r).addScaledVector(UPWARDS, u).addScaledVector(TOWARDS, t).normalize();

/** joints: x, y and depth, the body's width there (pixels), where its back faces (right, up, towards), and which way the
 *  spine crosses it (degrees in the picture, 270 down), where the neighbours do not tell */
const JOINTS: [number, number, number, number, V3, number?][] = [
  [92, 82, -0.05, 20, [-0.8, 0.2, -0.6]], [85.5, 95.5, 0, 24, [-0.8, 0.1, -0.6], 252], [83, 108.7, 0, 27.5, [-0.77, 0, -0.64], 268], [86, 123, 0.08, 28, [-0.77, 0.1, -0.64], 300],
  [93.8, 137, 0.18, 29.5, [-0.77, 0.2, -0.64], 290], [94.3, 151, 0.25, 31, [-0.75, 0.25, -0.6], 257], [74.5, 161.8, 0.2, 28, [0, 1, 0], 171], [60.5, 159.5, -0.05, 26.5, [0.05, 1, 0], 158], [55, 150.5, -0.5, 23.5, [-0.25, 1, 0.3]],
  [55, 143, -0.95, 21, [-0.3, 1, 0.3]], [59, 139.5, -1.2, 19, [0, 1, 0]], [65.5, 139, -1.35, 17, [0, 1, 0]], [68, 136, -1.6, 15.5, [0, 1, 0]], [63, 131.5, -1.8, 14.5, [0, 1, 0]], [55.5, 128.5, -1.8, 13, [0, 1, 0]],
];
const P = JOINTS.map(([x, y, d]) => card(x, y, d));
const SPINE = new THREE.CatmullRomCurve3(P, false, 'centripetal');
const CROSS = JOINTS.map(([, , , , , deg], i) => {
  const t = SPINE.getTangent(i / (JOINTS.length - 1));
  if (deg === undefined) return t;
  const depth = t.dot(TOWARDS);
  const a = (deg * Math.PI) / 180;
  return new THREE.Vector3().addScaledVector(RIGHT, Math.cos(a)).addScaledVector(UPWARDS, Math.sin(a)).multiplyScalar(Math.sqrt(1 - depth * depth)).addScaledVector(TOWARDS, depth);
});
const TURNS: [number, number][] = [];
/** each block is a piece of a ring that leaves one joint and meets the next squarely */
const placed = P.slice(1).map((b, i): NonNullable<Spine['placed']>[number] => {
  const a = P[i]!;
  const [ta, tb] = [CROSS[i]!, CROSS[i + 1]!];
  const along = ta.clone().add(tb).normalize();
  const turn = ta.angleTo(tb);
  const out = ta.clone().sub(tb).normalize();
  const chord = a.distanceTo(b);
  const R = chord / 2 / Math.max(1e-4, Math.sin(turn / 2));
  const mid = a.clone().add(b).multiplyScalar(0.5).addScaledVector(out, R * (1 - Math.cos(turn / 2)));
  const back = dir(...JOINTS[i]![4]).add(dir(...JOINTS[i + 1]![4])).normalize();
  const x = new THREE.Vector3().crossVectors(back, along).normalize();
  const y = new THREE.Vector3().crossVectors(along, x);
  TURNS.push([out.dot(x) * turn, out.dot(y) * turn]);
  const w = ((JOINTS[i]![3] + JOINTS[i + 1]![3]) / 2) * UNIT;
  return [mid.toArray(), back.toArray(), along.toArray(), w, w, R * turn];
});

export const SAKURA_POSE: Spine = {
  head: card(106, 76, 0.35).toArray(),
  look: [-0.11, -0.12, 0.13],
  curve: SPINE,
  back: [0, 0, 1],
  placed,
  turns: TURNS,
  big: 1.2,
  hung: [[card(68, 105, -0.1).toArray(), [0, -0.85, 0], 1], [card(80, 104, -0.45).toArray(), [0, 1.245, 0], 1]],
  plume: { at: card(54.5, 128.2, -1.8).toArray(), q: [0, Math.sin(0.55), 0, Math.cos(0.55)], size: 1 },
};
