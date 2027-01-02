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

/** joints: x, y and depth, the body's width there (pixels), and where its back faces (right, up, towards) */
const JOINTS: [number, number, number, number, V3][] = [
  [92, 82, -0.05, 21, [-0.8, 0.2, -0.6]], [85.5, 95.5, 0, 25, [-0.8, 0.1, -0.6]], [83.2, 108.7, 0, 29, [-0.77, 0, -0.64]], [86.5, 123, 0.08, 30, [-0.77, 0.1, -0.64]],
  [94, 137, 0.18, 32, [-0.77, 0.2, -0.64]], [96, 152, 0.25, 33.5, [-0.72, 0.35, -0.55]], [73, 163, 0.2, 29, [0, 1, -0.15]], [58, 160, -0.05, 27.5, [0.05, 1, -0.1]], [49.5, 151.5, -0.5, 25, [0.1, 1, 0]],
  [50, 142, -0.95, 22, [0.1, 1, 0]], [56.5, 138, -1.2, 19, [0, 1, 0]], [64, 138, -1.35, 17, [0, 1, 0]], [67.5, 135.5, -1.62, 16, [0, 1, 0]], [62.5, 131, -1.85, 15, [0, 1, 0]], [55, 128, -1.85, 13, [0, 1, 0]],
];
const P = JOINTS.map(([x, y, d]) => card(x, y, d));
const SPINE = new THREE.CatmullRomCurve3(P, false, 'centripetal');
const TURNS: [number, number][] = [];
/** each block is a piece of a ring that leaves one joint and meets the next squarely */
const placed = P.slice(1).map((b, i): NonNullable<Spine['placed']>[number] => {
  const a = P[i]!;
  const [ta, tb] = [SPINE.getTangent(i / (P.length - 1)), SPINE.getTangent((i + 1) / (P.length - 1))];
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
  plume: { at: card(54, 127.8, -1.85).toArray(), q: [0, Math.sin(0.55), 0, Math.cos(0.55)], size: 1 },
};
