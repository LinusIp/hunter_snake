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

/** x, y, nearness; width, height, length; where its back faces */
type Block = [x: number, y: number, n: number, w: number, h: number, l: number, back: V3];
const BLOCKS: Block[] = [
  [86, 101, -2, 23, 23, 20, [-0.72, 0, -0.68]],
  [87.5, 117, 0, 24, 23, 17, [-0.72, 0, -0.68]],
  [95, 131, 8, 25, 24, 16, [-0.72, 0.1, -0.68]],
  [100, 147, 13, 26, 25, 18, [-0.72, 0, -0.66]],
  [91.5, 162, 12, 26, 26, 23, [-0.45, 0.75, -0.45]],
  [65, 160.5, 8, 25, 25, 19, [-0.05, 1, 0.15]],
  [53, 154.5, -8, 24, 24, 19, [0, 1, 0.25]],
  [54, 143.5, -27, 23, 22, 18, [-0.2, 0.9, 0.45]],
  [59, 135, -43, 22, 20, 17, [-0.3, 0.9, 0.45]],
  [63, 128.5, -57, 20, 18, 15, [-0.25, 1, 0.3]],
  [57, 126, -68, 17, 14.5, 13, [0, 1, 0.1]],
  [47.5, 127, -72, 15, 13, 12, [0, 1, 0.1]],
  [38, 126, -73, 13.5, 11.5, 11, [0.1, 1, 0.1]],
  [29, 122.5, -72, 12, 10, 10, [0.3, 1, 0.1]],
  [22, 116, -71, 10, 8.5, 9, [0.7, 0.7, 0.1]],
];
const TIP: V3 = [19, 109, -70];
const spots = BLOCKS.map(([x, y, n]) => at(x, y, n));
const ends = [at(86, 84, -4), ...spots, at(...TIP)];
const along = (i: number): V3 => new THREE.Vector3(...ends[i + 2]!).sub(new THREE.Vector3(...ends[i]!)).normalize().toArray();
/** the plume: its run up the card, its face to the viewer */
const plume = (run: V3, face: V3): [number, number, number, number] => {
  const z = new THREE.Vector3(...dir(...run));
  const x = new THREE.Vector3(...dir(...face)).cross(z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)).toArray();
};

const HEAD: Pick<Spine, 'head' | 'look'> & { big: number } = { head: [-0.29, 1.902, -0.64], look: [-0.055, -0.064, 0.117], big: 1.33 };
const skull = new THREE.Matrix4().compose(new THREE.Vector3(...HEAD.head), new THREE.Quaternion().setFromEuler(new THREE.Euler(HEAD.look[1], HEAD.look[0], HEAD.look[2], 'YXZ')), new THREE.Vector3(1, 1, 1).multiplyScalar(HEAD.big)).invert();
/** from the world into head space */
export const FACE = (p: THREE.Vector3) => p.applyMatrix4(skull);
/** the near wing's shoulder on the card */
export const HOOK = [72, 106.5] as const;

export const JADE_POSE: Spine = {
  ...HEAD,
  placed: BLOCKS.map(([, , , w, h, l, back], i) => [spots[i]!, dir(...back), along(i), w * PX, h * PX, l * PX]),
  hung: [[at(HOOK[0], HOOK[1], -12), [0.1, -1.1, 0], 1], [at(92, 106.5, -22), [0.1, 1.2, 0.1], 1]],
  plume: { at: at(...TIP), q: plume([0, 1, 0], [0.2, 0, 1]), size: 1 },
};
