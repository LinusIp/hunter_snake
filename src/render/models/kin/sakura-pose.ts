/**
 * The sakura dragon's pose, traced off its shop card: every joint between two blocks where the picture shows it, in
 * the card's own pixels (from its crop's corner at 633, 540), with a guessed depth towards the viewer. To compare:
 * CARD=1,1 Q="skin=x_sakura&bg=5e1a4e&cam=0.5,0.19,0,1.6,0,3.9" node scripts/fit.mjs out.png sheet-card
 */
import * as THREE from 'three';
import type { Spine } from '../SculptDragon.tsx';

type V3 = [number, number, number];
/** the card's camera: 0.5 round to the right, 0.19 up, 166 pixels to 3.9 units, looking at (0, 1.6, 0) */
const [YAW, PITCH] = [0.5, 0.19];
export const UNIT = 3.9 / 166;
const [LOOK, FAR] = [1.6, 3.9 / 2 / Math.tan(Math.PI / 18)];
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
  [98, 80, 0.12, 20, [-0.8, 0.2, -0.6]], [85.5, 95.5, 0, 24, [-0.8, 0.1, -0.6], 252], [83, 108.7, 0, 27.5, [-0.77, 0, -0.64], 268], [86, 123, 0.08, 28, [-0.77, 0.1, -0.64], 300],
  [94.3, 137, 0.18, 30, [-0.77, 0.2, -0.64], 290], [95.8, 150.6, 0.25, 31.5, [-0.74, 0.3, -0.5], 257], [75, 160, 0.2, 27.5, [0, 1, -0.25], 171], [61.5, 158.5, -0.05, 26, [-0.05, 1, 0.08], 160], [55.5, 150.5, -0.5, 23.5, [-0.3, 1, 0.4]],
  [55, 143, -0.95, 21, [-0.4, 1, 0.45]], [59, 139.5, -1.2, 19, [-0.1, 1, 0.45]], [65.5, 139, -1.35, 17, [0.2, 1, 0.5]], [68, 136, -1.6, 15.5, [0.4, 1, 0]], [63, 131.5, -1.8, 14.5, [0, 1, 0]], [55.5, 128.5, -1.8, 13, [0, 1, 0]],
];
const SEEN = JOINTS.map(([x, y, d]) => card(x, y, d));
const P = SEEN.map((p) => p.clone());
const SPINE = new THREE.CatmullRomCurve3(P, false, 'centripetal');
const CROSS = JOINTS.map(([, , , , , deg], i) => {
  const t = SPINE.getTangent(i / (JOINTS.length - 1));
  if (deg === undefined) return t;
  const depth = t.dot(TOWARDS);
  const a = (deg * Math.PI) / 180;
  return new THREE.Vector3().addScaledVector(RIGHT, Math.cos(a)).addScaledVector(UPWARDS, Math.sin(a)).multiplyScalar(Math.sqrt(1 - depth * depth)).addScaledVector(TOWARDS, depth);
});
// a ring leaves one joint at the same angle to the straight line as it meets the next: nudge directions and joints until
// they all nearly do, or the blocks would meet in steps
const WANT = CROSS.map((t) => t.clone());
for (let round = 0; round < 300; round++) for (let i = 1; i < P.length; i++) {
  const [a, b, ta, tb] = [P[i - 1]!, P[i]!, CROSS[i - 1]!, CROSS[i]!];
  const line = b.clone().sub(a);
  const long = line.length();
  line.divideScalar(long);
  const mirrored = (t: THREE.Vector3) => line.clone().multiplyScalar(2 * t.dot(line)).sub(t);
  const [na, nb] = [mirrored(tb), mirrored(ta)];
  ta.addScaledVector(na, 0.12).normalize();
  tb.addScaledVector(nb, 0.12).normalize();
  if (JOINTS[i]![5] !== undefined) tb.lerp(WANT[i]!, 0.2).normalize();
  const off = ta.clone().add(tb).normalize().multiplyScalar(long).add(a).sub(b).multiplyScalar(0.1);
  a.sub(off).lerp(SEEN[i - 1]!, 0.01);
  b.add(off).lerp(SEEN[i]!, 0.01);
}
const TURNS: [number, number][] = [];
let [lastBack, lastAlong] = [dir(...JOINTS[0]![4]), CROSS[0]!];
const bent = new THREE.Quaternion();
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
  // the back follows the bends, and turns to where the picture has it over a few blocks, not in steps
  const back = lastBack.clone().applyQuaternion(bent.setFromUnitVectors(lastAlong, along)).lerp(dir(...JOINTS[i]![4]).add(dir(...JOINTS[i + 1]![4])).normalize(), i ? 0.35 : 1).normalize();
  [lastBack, lastAlong] = [back, along];
  const x = new THREE.Vector3().crossVectors(back, along).normalize();
  const y = new THREE.Vector3().crossVectors(along, x);
  TURNS.push([out.dot(x) * turn, out.dot(y) * turn]);
  const w = ((JOINTS[i]![3] + JOINTS[i + 1]![3]) / 2) * 1.045 * UNIT;
  return [mid.toArray(), back.toArray(), along.toArray(), w, w, R * turn];
});

/** how far off square the blocks still meet: [world units each joint moved, radians off], for checking */
export const SLACK = P.map((p, i) => [p.distanceTo(SEEN[i]!), i ? P[i]!.clone().sub(P[i - 1]!).normalize().angleTo(CROSS[i]!.clone().add(CROSS[i - 1]!).normalize()) : 0]);

export const SAKURA_POSE: Spine = {
  head: card(106, 76, 0.35).toArray(),
  look: [-0.11, -0.12, 0.13],
  curve: SPINE,
  back: [0, 0, 1],
  placed,
  turns: TURNS,
  big: 1.2,
  hung: [[card(68, 105, -0.1).toArray(), [0, -0.85, 0], 1], [card(80, 104, -0.45).toArray(), [0, 1.245, 0], 1]],
  plume: { at: card(54.5, 128.2, -1.8).toArray(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.02, 1.1, 0, 'YXZ')).toArray(), size: 1 },
};
