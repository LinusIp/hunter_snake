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
import type { Spine } from './SculptDragon.tsx';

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
  const body = <SnakeBody frame={frame} skin={skin} hat={hat} trail={trail} alwaysTrail spine={STANCE} />;
  // turned so the face looks at a camera in front (+z), three-quarter
  return (
    <group rotation={[0, Math.PI - 0.5, 0]}>
      <GlbShowcase skin={skin.id} still={still} fallback={body} />
    </group>
  );
}
