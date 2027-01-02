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
  [91, 91, 9, 24, 26, 15, [-0.55, 0.4, -0.75]],
  [86.5, 103.5, 3, 27, 29, 16, [-0.6, 0, -0.8]],
  [88.3, 117.5, 2, 29, 33, 16.5, [-0.6, 0, -0.8]],
  [95, 131.5, 6, 31, 34, 15.5, [-0.6, 0, -0.8]],
  [98.5, 147, 10, 32, 35, 18.5, [-0.6, 0, -0.8], [0.06, -1, 0.08]],
  [89, 161, 9, 31, 31, 24, [-0.5, 0.6, -0.6], [-0.8, -0.6, -0.1]],
  [65, 161.5, 5, 28, 29, 17, [-0.05, 1, 0.15], [-1, 0, -0.25]],
  [54.5, 155.5, -8, 25, 26, 16, [0, 1, 0.25]],
  [56, 145, -27, 24, 24, 17, [-0.2, 0.9, 0.45]],
  [61, 137, -43, 24, 22, 16, [-0.3, 0.9, 0.45]],
  [65, 131.5, -57, 22, 20, 14, [-0.25, 1, 0.3]],
  [58, 127.5, -68, 19, 16, 13, [0, 1, 0.1]],
  [47.5, 127, -72, 16, 14, 12, [0, 1, 0.1]],
  [38, 126, -73, 14.5, 12.5, 11, [0.1, 1, 0.1]],
  [29, 122.5, -72, 13, 11, 10, [0.3, 1, 0.1]],
  [22, 116, -71, 11, 9, 9, [0.7, 0.7, 0.1]],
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
