/**
 * Jade's card pose, traced off docs/concepts/09-shop-screen-v2.webp. Places are card pixels (the square at 814, 540,
 * 166 wide) and how near they lie to the viewer, in the same pixels; directions are the viewer's: right, up, towards.
 * To overlay it: CARD=2,1 Q="skin=x_jade&bg=0a5c55&cam=0.5,0.19,0,1.67,0,4.07" node scripts/fit.mjs out.png sheet-card
 */
import * as THREE from 'three';
import type { Spine } from '../SculptDragon.tsx';

type V3 = [number, number, number];
const [YAW, PITCH, MID, HIGH] = [0.5, 0.19, new THREE.Vector3(0, 1.67, 0), 4.07];
export const PX = HIGH / 166;
const near = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), -Math.cos(YAW) * Math.cos(PITCH));
const right = new THREE.Vector3(-Math.cos(YAW), 0, -Math.sin(YAW));
const up = new THREE.Vector3().crossVectors(near, right);
const FAR = HIGH / 2 / Math.tan(Math.PI / 18); // the camera's distance: a 20 degree lens
/** a card pixel in the world */
export function at(x: number, y: number, n: number): V3 {
  const k = PX * (1 - (n * PX) / FAR);
  return MID.clone().addScaledVector(right, (x - 83) * k).addScaledVector(up, (83 - y) * k).addScaledVector(near, n * PX).toArray();
}
/** a direction as the viewer sees it */
const dir = (r: number, u: number, n: number): V3 => new THREE.Vector3().addScaledVector(right, r).addScaledVector(up, u).addScaledVector(near, n).normalize().toArray();

/** x, y, nearness; width, height, length; where its back faces; and its tail end, when not along its neighbours */
type Block = [x: number, y: number, n: number, w: number, h: number, l: number, back: V3, along?: V3];
const BLOCKS: Block[] = [
  [89.3, 91.5, 5, 26.5, 31, 16, [-0.66, 0.05, -0.75]],
  [86.8, 103.5, 3, 27, 31.5, 16, [-0.67, 0, -0.74]],
  [88.3, 116.5, 2, 28, 34, 15, [-0.67, 0, -0.74], [0.22, -1, 0]],
  [95, 130, 6, 30.5, 36, 14.5, [-0.67, 0, -0.74], [0.16, -1, 0.05]],
  [98, 146, 10, 31, 37, 21, [-0.67, 0, -0.74], [0, -1, 0.05]],
  [97, 162.5, 10.5, 30, 34, 15, [-0.66, 0.4, -0.62], [-0.48, -0.84, 0]],
  [82.5, 161, 10, 29, 30.5, 21, [-0.22, 0.97, -0.15], [-0.98, -0.2, -0.05]],
  [66.3, 161, 7, 27, 28, 14.5, [0, 1, 0.1], [-0.97, 0.06, -0.25]],
  [59, 155, -3, 23.5, 24.5, 19, [0.12, 1, 0.2], [-0.62, 0.36, -0.7]],
  [57.5, 145, -25, 24, 23, 23, [0.05, 0.9, 0.45]],
  [60.5, 137.5, -43, 23.5, 21, 18, [-0.3, 0.9, 0.45]],
  [65, 131.5, -57, 22, 19.5, 18, [-0.25, 1, 0.3], [-0.4, 0.33, -0.87]],
  [59.5, 127, -68, 20.5, 18.5, 15, [-0.1, 1, 0.15], [-0.72, 0.2, -0.66]],
  [48.5, 126, -73, 18.5, 16.5, 13, [0, 1, 0.1], [-0.9, 0.1, -0.4]],
  [38, 125.5, -73, 16.5, 14.5, 11, [0.1, 1, 0.1]],
  [29, 122, -72, 14, 12, 10.5, [0.3, 1, 0.1]],
  [21.7, 115.5, -71, 11.5, 9.5, 9.5, [0.7, 0.7, 0.1]],
];
const TIP: V3 = [19, 109, -70];
const spots = BLOCKS.map(([x, y, n]) => at(x, y, n));
const ends = [at(95, 84, 12), ...spots, at(...TIP)];
const along = (i: number): V3 => new THREE.Vector3(...ends[i + 2]!).sub(new THREE.Vector3(...ends[i]!)).normalize().toArray();
/** the plume: its run up the card, its face to the viewer */
const plume = (run: V3, face: V3): [number, number, number, number] => {
  const z = new THREE.Vector3(...dir(...run));
  const x = new THREE.Vector3(...dir(...face)).cross(z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)).toArray();
};

const HEAD: Pick<Spine, 'head' | 'look'> & { big: number } = { head: [-0.411, 1.862, -0.45], look: [-0.055, -0.064, 0.117], big: 1.358 };
const skull = new THREE.Matrix4().compose(new THREE.Vector3(...HEAD.head), new THREE.Quaternion().setFromEuler(new THREE.Euler(HEAD.look[1], HEAD.look[0], HEAD.look[2], 'YXZ')), new THREE.Vector3(1, 1, 1).multiplyScalar(HEAD.big)).invert();
/** from the world into head space */
export const FACE = (p: THREE.Vector3) => p.applyMatrix4(skull);
/** the near wing's shoulder on the card */
export const HOOK = [72, 106.5] as const;

export const JADE_POSE: Spine = {
  ...HEAD,
  placed: BLOCKS.map(([, , , w, h, l, back, run], i) => [spots[i]!, dir(...back), run ? dir(...run) : along(i), w * PX, h * PX, l * PX]),
  hung: [[at(HOOK[0], HOOK[1], -12), [0.1, -1.1, 0], 1], [at(92, 106.5, -22), [0.1, 1.05, -0.08], 1]],
  plume: { at: at(...TIP), q: plume([0, 1, 0], [0.2, 0, 1]), size: 1 },
};
