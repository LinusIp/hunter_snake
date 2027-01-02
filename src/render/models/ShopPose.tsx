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
import type { Spine, SpineBlock, WingPose } from './SculptDragon.tsx';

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
  head: [0, (455 - 137) * PX - 0.5, (400.5 - 418) * PX],
  look: [0, 0, 0],
  blocks: traced([
    ...CHEST, [526, 412, 62, 78, 134, -0.3, 0, 18, 11], [578, 422, 48, 61, 86, -0.5, 0, 10, 4], [617.5, 430.5, 36, 48, 60, -0.6, 0, 7, 2], [648, 436.5, 25, 36, 42, -0.7], [668, 439, 18, 27, 31, -0.7], [683.5, 440.5, 14, 20, 23, -0.7], [693.5, 440.5, 8, 14, 15],
  ], PX, sheetAt),
  end: [0, ...sheetAt(726, 440).reverse()] as [number, number, number],
  wings: [{ at: [0.41, 1.55, 0.26], turn: [0.17, -1.07, 0.13] }],
};
/**
 * The same stance as the sheet draws it three-quarter, and as the shop shows it: the head turned a little further,
 * the far wing swung forward into view, and the tail swung round and curled up with its spike in the air.
 */
/** The sheet's front view has the same wings let down a little, their knuckles clear of the jaw. */
export const WINGS_LOW: WingPose[] = [{ at: [0.4, 1.2, 0.15], turn: [-0.02, -0.98, -0.18] }];
export const STANCE_TURNED: Spine = {
  ...STANCE,
  look: [0.16, 0, 0],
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
  head: [0.06, 2.42, -0.1],
  look: [0, 0, 0],
  curve: new THREE.CatmullRomCurve3([[0.08, 1.96, 0.1], [0.14, 1.56, 0.18], [0.04, 1.12, 0.02], [-0.18, 0.66, -0.2], [-0.26, 0.18, -0.22], [-0.08, -0.06, 0.06], [0.34, -0.1, 0.32], [0.86, -0.12, 0.42], [1.3, -0.08, 0.72], [1.5, 0.08, 1.1], [1.78, 0.42, 1.25]].map((v) => new THREE.Vector3(...(v as [number, number, number]))), false, 'centripetal'),
  back: [0, 0.1, 1],
  sizes: [[40, 62], [46, 74], [54, 88], [60, 98], [60, 98], [54, 88], [48, 76], [42, 64], [36, 54], [32, 46], [28, 38], [24, 32]],
};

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
  const body = <SnakeBody frame={frame} skin={skin} hat={hat} trail={trail} alwaysTrail spine={DRAGONS[skin.id]?.feathers ? COIL : STANCE_TURNED} />;
  // turned so the face looks at a camera in front (+z), three-quarter; the dragons to the right, as on their cards
  return (
    <group rotation={[0, Math.PI + (DRAGONS[skin.id] ? 0.5 : -0.5), 0]}>
      <GlbShowcase skin={skin.id} still={still} fallback={body} />
    </group>
  );
}
