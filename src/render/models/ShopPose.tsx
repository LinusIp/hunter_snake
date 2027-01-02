/**
 * The shop's pose, after docs/concepts/09-shop-screen-v2.webp: a dragon stands up on its coiled tail, the neck
 * rising straight, the head facing the viewer three-quarter; the block snakes lie in a loose curl.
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
import type { Spine, SpineBlock, WingPose } from './SculptDragon.tsx';
import { EMBERS } from './traced.ts';

// ------------------------------------------------------------------ the dragons' stance
const PX = 0.00836; // world units per sheet pixel
/** A block traced off a side view: its middle (pixels), its length, height and width (pixels), how far the belly
 *  climbs its flank, how far it has swung sideways (world units), and its tilt and wedge (degrees). */
type Traced = [x: number, y: number, length: number, height: number, width: number, chest?: number, side?: number, tilt?: number, wedge?: number];
const traced = (B: Traced[], k: number, at: (x: number, y: number) => [number, number]): SpineBlock[] =>
  B.map(([x, y, l, h, w, chest = 0, side = 0, tilt, wedge]) => {
    const [z, up] = at(x, y);
    return { p: [side, up, z], l: l * k, h: h * k, w: w * k, chest, ...(tilt === undefined ? {} : { tilt: (tilt * Math.PI) / 180, wedge: ((wedge ?? 0) * Math.PI) / 180 }) };
  });
const sheetAt = (x: number, y: number): [number, number] => [(x - 418) * PX, (455 - y) * PX - 0.5];
const CHEST: Traced[] = [
  [402, 198, 68, 88, 99, 0.62, 0, 100, 5], [384, 267, 73, 100, 105, 0.62, 0, 88, 8], [403, 336, 76, 108, 112, 0.62, 0, 66, 11], [457, 393.5, 80, 105, 128, 0.5, 0, 43, 14],
];
/**
 * The reared stance of the sheet's top row: lengths and heights traced from its side view, widths from its front
 * view. The tail lies flat behind, hidden from the front.
 */
export const STANCE: Spine = {
  head: [0, (455 - 137) * PX - 0.5, (396 - 418) * PX],
  look: [0, 0.075, 0],
  blocks: traced([
    ...CHEST, [526, 412, 62, 78, 134, -0.3, 0, 18, 11], [578, 422, 48, 61, 86, -0.5, 0, 10, 4], [617.5, 430.5, 36, 48, 60, -0.6, 0, 7, 2], [648, 436.5, 25, 36, 42, -0.7], [668, 439, 18, 27, 31, -0.7], [683.5, 440.5, 14, 20, 23, -0.7], [693.5, 440.5, 8, 14, 15],
  ], PX, sheetAt),
  end: [0, ...sheetAt(726, 440).reverse()] as [number, number, number],
  wings: [{ at: [0.41, 1.55, 0.26], turn: [0.17, -1.07, 0.13] }],
};
/** The sheet's front view has the same wings let down a little, their knuckles clear of the jaw. */
export const WINGS_LOW: WingPose[] = [{ at: [0.4, 1.2, 0.15], turn: [-0.02, -0.98, -0.18] }];
/**
 * The same stance as the sheet draws it three-quarter, and as the shop shows it: the head turned a little further,
 * the far wing swung forward into view, and the tail swung round and curled up with its spike in the air.
 */
export const STANCE_TURNED: Spine = {
  ...STANCE,
  head: [-0.07, (455 - 137) * PX - 0.5, (396 - 418) * PX],
  look: [0.04, 0.075, 0],
  blocks: traced([
    ...CHEST, [518, 413, 65, 78, 124, 0, 0.25], [563, 418.5, 49, 61, 86, -0.3, 0.44], [601, 416.5, 37, 48, 64, 0, 0.53], [630, 408.6, 27, 37, 48, 0, 0.56], [648, 400.6, 19, 28, 33, 0, 0.58], [660, 390.3, 15, 21, 25, 0, 0.57], [667, 382.5, 9, 14, 15, 0, 0.56],
  ], PX, sheetAt),
  end: [0.58, ...sheetAt(686, 358).reverse()] as [number, number, number],
  wings: [{ at: [0.46, 1.53, 0.12], turn: [0.06, -1.1, 0.0] }, { at: [0.43, 1.35, 0.06], turn: [0, -0.28, -0.32] }],
};
/** The sheet's long row, straight and low: the head lifted a little, the tail rising gently (for comparing). */
const rowAt = (x: number, y: number): [number, number] => [3.13 + (x / 2 - 514.5) * 0.0085, (144.5 - y / 2) * 0.0085];
export const ROW: Spine = {
  head: [0, 0.17, 0.05],
  look: [0, 0.14, 0],
  blocks: traced([
    [449, 292, 116, 176, 190, 0, 0, 11, -2], [604, 304, 182, 196, 210, 0, 0, 3, 0], [789, 304, 182, 198, 212], [969.5, 309, 176, 184, 200], [1142, 307, 165, 167, 184], [1300, 307.5, 146, 147, 164], [1433, 305, 117, 125, 142],
    [1543, 305, 99, 110, 124], [1636, 303, 83, 98, 110], [1716, 302, 73, 86, 98], [1787, 300.5, 62, 75, 84], [1844, 296.5, 48, 60, 68], [1889, 292, 38, 45, 52], [1914, 289, 14, 28, 32],
  ], 0.00425, rowAt),
  end: [0, ...rowAt(1997, 272).reverse()] as [number, number, number],
  wings: [{ at: [0.35, 0.17, 0.6], turn: [0.38, -0.9, 0.62] }],
};

/** The feathered dragons' pose on the shop cards: chest out, sitting on a coil, the plumed tail lifting behind. */
export const COIL: Spine = {
  head: [-0.004, 2.477, -0.129],
  look: [-0.07, -0.14, 0.156],
  curve: new THREE.CatmullRomCurve3([[0.08, 1.96, 0.1], [0.14, 1.56, 0.18], [0.04, 1.12, 0.02], [-0.18, 0.66, -0.2], [-0.26, 0.18, -0.22], [-0.08, -0.06, 0.06], [0.34, -0.1, 0.32], [0.86, -0.12, 0.42], [1.3, -0.08, 0.72], [1.5, 0.08, 1.1], [1.78, 0.42, 1.25]].map((v) => new THREE.Vector3(...(v as [number, number, number]))), false, 'centripetal'),
  back: [0, 0.1, 1],
  sizes: [[40, 62], [46, 74], [54, 88], [60, 98], [60, 98], [54, 88], [48, 76], [42, 64], [36, 54], [32, 46], [28, 38], [24, 32]],
};

/** The block skins' pose: a loose curl on the floor, head first. The dragons stand on their `spine` instead. */
const CURL: Vec[] = [[0, 0], [0, 1], [1, 1], [1, 2], [0, 2], [-1, 2], [-1, 1], [-2, 1], [-2, 2], [-2, 3], [-1, 3], [0, 3], [1, 3], [2, 3]].map(([x, z]) => ({ x: x as number, z: z as number }));
// --- POSE (generated numbers)
const POSE_BLOCKS: NonNullable<Spine['placed']> = [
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
  head: [-0.51, 2.257, -0.339],
  look: [-0.154, -0.008, 0.204],
  curve: new THREE.CatmullRomCurve3(POSE_BLOCKS.map(([p]) => new THREE.Vector3(...p)), false, 'centripetal'),
  back: [0, 0, 1],
  placed: POSE_BLOCKS,
  big: 1.172,
  hung: [[[0.188, 1.686, 0.32], [0.023, -0.317, -0.0], 1], [[-0.572, 1.333, 0.008], [0.156, -0.031, 0.42], 1]],
  plume: { at: [0.535, 0.585, 1.604], q: [-0.4332, 0.2414, -0.4615, 0.7356], size: 1 },
  embers: EMBERS,
};
// --- end POSE

export function ShopSnake({ skin, hat, trail, n = 13, still }: { skin: SkinItem; hat?: HatItem | null; trail?: TrailItem | null; n?: number; still?: boolean }) {
  const frame = useMemo(() => {
    const segs = CURL.slice(0, n);
    const f: SnakeFrame = { segments: segs, prev: segs, t: 1, dir: 'UP', invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, still };
    return () => f;
  }, [n, still]);
  const body = <SnakeBody frame={frame} skin={skin} hat={hat} trail={trail} alwaysTrail spine={DRAGONS[skin.id]?.feathers ? COIL : STANCE_TURNED} />;
  // turned so the face looks at a camera in front (+z), three-quarter; the dragons to the right, as on their cards
  return (
    <group rotation={[0, Math.PI + (DRAGONS[skin.id] ? 0.5 : -0.5), 0]}>
      <GlbShowcase skin={skin.id} still={still} fallback={body} />
    </group>
  );
}
