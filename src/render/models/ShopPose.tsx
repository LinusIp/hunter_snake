/**
 * The shop's pose, after docs/concepts/09-shop-screen-v2.webp: the snake stands up on its coiled tail, the neck
 * rising straight, the head facing the viewer three-quarter, the body dropping in an S to a coil on the floor.
 * Use <ShopSnake skin> on the pedestal and in the card thumbnails. A skin with a sculpted whole.glb shows that
 * instead once it has loaded.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import type { HatItem, SkinItem, TrailItem } from '../../shared/catalog.ts';
import type { Vec } from '../../game/types.ts';
import { SnakeBody, type SnakeFrame } from '../Snake.tsx';
import { GlbShowcase } from './Glb.tsx';
import { DRAGONS } from './dragons.ts';
import type { Spine } from './SculptDragon.tsx';
import { EMBERS } from './traced.ts';

// ------------------------------------------------------------------ the dragons' stance
const PX = 0.00836; // world units per sheet pixel
/** The reared stance of the sheet's top row, traced from its side view. */
const px = (x: number, y: number) => new THREE.Vector3(0, (455 - y) * PX - 0.5, (x - 418) * PX);
export const STANCE: Spine = {
  head: [0, (455 - 137) * PX - 0.5, (400.5 - 418) * PX],
  look: [0, 0, 0],
  curve: new THREE.CatmullRomCurve3([px(412, 172), px(392, 222), px(386, 276), px(408, 336), px(462, 388), px(526, 412), px(582, 422), px(632, 430), px(694, 438)], false, 'centripetal'),
  back: [0, 0.2, 1],
  sizes: [[58, 96], [80, 108], [80, 112], [82, 112], [68, 98], [55, 76], [43, 57], [36, 44], [28, 34], [22, 25], [15, 17], [11, 12]],
};

/** The feathered dragons' pose on the shop cards: chest out, sitting on a coil, the plumed tail lifting behind. */
export const COIL: Spine = {
  head: [0.06, 2.42, -0.1],
  look: [0, 0, 0],
  curve: new THREE.CatmullRomCurve3([[0.08, 1.96, 0.1], [0.14, 1.56, 0.18], [0.04, 1.12, 0.02], [-0.18, 0.66, -0.2], [-0.26, 0.18, -0.22], [-0.08, -0.06, 0.06], [0.34, -0.1, 0.32], [0.86, -0.12, 0.42], [1.3, -0.08, 0.72], [1.5, 0.08, 1.1], [1.78, 0.42, 1.25]].map((v) => new THREE.Vector3(...(v as [number, number, number]))), false, 'centripetal'),
  back: [0, 0.1, 1],
  sizes: [[40, 62], [46, 74], [54, 88], [60, 98], [60, 98], [54, 88], [48, 76], [42, 64], [36, 54], [32, 46], [28, 38], [24, 32]],
};

// --- POSE (generated numbers)
const POSE_BLOCKS: NonNullable<Spine['blocks']> = [
  [[-0.344, 2.039, 0.087], [-0.056, 0.037, 0.998], [0.712, -0.699, 0.066], 0.48, 0.5, 0.3],
  [[-0.088, 1.787, 0.111], [0.167, -0.045, 0.985], [0.46, -0.88, -0.118], 0.6, 0.63, 0.523],
  [[-0.008, 1.27, -0.046], [0.317, -0.482, 0.817], [-0.063, -0.87, -0.489], 0.665, 0.68, 0.535],
  [[-0.138, 0.923, -0.36], [0.248, -0.798, 0.549], [-0.332, -0.602, -0.726], 0.64, 0.7, 0.471],
  [[-0.322, 0.697, -0.734], [0.361, -0.748, 0.556], [-0.227, -0.649, -0.726], 0.66, 0.71, 0.452],
  [[-0.344, 0.364, -0.997], [0.383, -0.151, 0.911], [-0.03, -0.988, -0.151], 0.665, 0.73, 0.453],
  [[-0.087, -0.05, -0.975], [0.26, 0.572, 0.778], [0.555, -0.748, 0.364], 0.69, 0.73, 0.55],
  [[0.381, -0.203, -0.755], [0.055, 0.985, 0.163], [0.801, -0.141, 0.582], 0.66, 0.7, 0.504],
  [[0.708, -0.198, -0.413], [-0.134, 0.981, -0.142], [0.337, 0.179, 0.924], 0.64, 0.68, 0.468],
  [[0.671, -0.056, 0.018], [0.14, 0.965, -0.221], [-0.501, 0.262, 0.825], 0.6, 0.64, 0.476],
  [[0.271, 0.022, 0.283], [0.082, 0.994, -0.072], [-0.747, 0.109, 0.656], 0.54, 0.56, 0.45],
  [[-0.006, 0.046, 0.602], [0.015, 0.998, -0.068], [-0.211, 0.07, 0.975], 0.5, 0.52, 0.408],
  [[0.107, 0.072, 0.984], [0.02, 1.0, 0.004], [0.982, -0.02, 0.187], 0.48, 0.5, 0.37],
  [[0.408, 0.042, 1.142], [-0.05, 0.998, -0.034], [0.823, 0.061, 0.565], 0.46, 0.48, 0.32],
  [[0.623, 0.084, 1.35], [-0.131, 0.98, -0.151], [0.552, 0.198, 0.81], 0.45, 0.47, 0.283],
  [[0.706, 0.245, 1.526], [-0.509, 0.645, -0.569], [-0.082, 0.622, 0.778], 0.4, 0.42, 0.263],
  [[0.564, 0.435, 1.608], [-0.527, -0.055, -0.848], [-0.151, 0.988, 0.03], 0.3, 0.3, 0.16],
];
/** The phoenix as it stands on docs/concepts/03-phoenix.webp: every block, both wings and the plume placed through its camera. */
export const POSE: Spine = {
  head: [-0.445, 2.256, -0.476],
  look: [0.02, 0.12, 0.1],
  curve: new THREE.CatmullRomCurve3(POSE_BLOCKS.map(([p]) => new THREE.Vector3(...p)), false, 'centripetal'),
  back: [0, 0, 1],
  blocks: POSE_BLOCKS,
  big: 1,
  wings: [[[0.188, 1.686, 0.32], [0.023, -0.317, -0.0], 1], [[-0.572, 1.333, 0.008], [0.156, -0.031, 0.42], 1]],
  plume: { at: [0.535, 0.585, 1.604], q: [-0.4332, 0.2414, -0.4615, 0.7356], size: 1 },
  embers: EMBERS,
};
// --- end POSE

/** The spine of the pose, head first (head looking down -z, floor at y = -0.5). */
const SPINE = new THREE.CatmullRomCurve3(
  [
    [0, 2.75, 0.1],
    [0, 2.0, 0.22],
    [0.12, 1.15, 0.12],
    [0.6, 0.35, -0.45],
    [1.6, -0.05, -0.35],
    [2.15, -0.05, 0.7],
    [1.55, -0.05, 1.75],
    [0.25, -0.05, 2.1],
    [-1.0, -0.05, 1.65],
    [-1.6, -0.05, 0.65],
    [-1.3, 0.0, -0.3],
    [-0.75, 0.3, -0.85],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  false,
  'centripetal',
);

/** Block centres along the spine for `n` blocks, spaced by their tapering size. */
export function shopPose(n: number, thin = 0.38): { x: number; y: number; z: number }[] {
  const L = SPINE.getLength();
  const tailLen = Math.min(11, Math.max(2, (n - 1) * 0.72));
  const size = (i: number) => (i === 0 ? 1 : thin + (1 - thin) * Math.pow(Math.min(1, (n - 1 - i) / tailLen), 0.85));
  // spacing proportional to block size, then the whole chain scaled to fit the spine
  const gaps = Array.from({ length: n }, (_, i) => (i === 0 ? 0 : 0.5 * (size(i - 1) + size(i)) * 0.92));
  const total = gaps.reduce((a, b) => a + b, 0);
  const k = Math.min(1, L / Math.max(1e-3, total));
  const out: { x: number; y: number; z: number }[] = [];
  let u = 0;
  const p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    u += (gaps[i] as number) * k;
    SPINE.getPointAt(Math.min(1, u / L), p);
    // the floor blocks sit on the floor, whatever their size
    const floorY = -0.5 + 0.45 * size(i) + 0.02;
    out.push({ x: p.x, y: Math.max(p.y, floorY), z: p.z });
  }
  return out;
}

export function ShopSnake({ skin, hat, trail, n = 13, still }: { skin: SkinItem; hat?: HatItem | null; trail?: TrailItem | null; n?: number; still?: boolean }) {
  const frame = useMemo(() => {
    const pose = shopPose(n);
    const segs: Vec[] = pose.map((p) => ({ x: p.x, z: p.z }));
    const f: SnakeFrame = { segments: segs, prev: segs, t: 1, dir: 'UP', invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, still, pose3: pose };
    return () => f;
  }, [n, still]);
  const body = <SnakeBody frame={frame} skin={skin} hat={hat} trail={trail} alwaysTrail spine={DRAGONS[skin.id]?.feathers ? COIL : STANCE} />;
  // turned so the face looks at a camera in front (+z), three-quarter
  return (
    <group rotation={[0, Math.PI - 0.5, 0]}>
      <GlbShowcase skin={skin.id} still={still} fallback={body} />
    </group>
  );
}
