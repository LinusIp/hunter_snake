/**
 * The shop's pose, after docs/concepts/09-shop-screen-v2.webp: a dragon stands up on its coiled tail, the neck
 * rising straight, the head facing the viewer three-quarter; the block snakes lie in a loose curl.
 * Use <ShopSnake skin> on the pedestal and in the card thumbnails. A skin with a sculpted whole.glb shows that
 * instead once it has loaded.
 */
import { useMemo } from 'react';
import type { HatItem, SkinItem, TrailItem } from '../../shared/catalog.ts';
import type { Vec } from '../../game/types.ts';
import { SnakeBody, type SnakeFrame } from '../Snake.tsx';
import { GlbShowcase } from './Glb.tsx';
import { DRAGONS } from './dragons.ts';
import { KIN, type Kin } from './kin/index.ts';
import { POSE, STANCE_TURNED } from './poses.ts';
import type { Spine } from './SculptDragon.tsx';

/** The block skins' pose: a loose curl on the floor, head first. The dragons stand on their `spine` instead. */
const CURL: Vec[] = [[0, 0], [0, 1], [1, 1], [1, 2], [0, 2], [-1, 2], [-1, 1], [-2, 1], [-2, 2], [-2, 3], [-1, 3], [0, 3], [1, 3], [2, 3]].map(([x, z]) => ({ x: x as number, z: z as number }));

/** The pose a dragon stands in on the shop's stage and cards; the block skins have none and lie on the floor. */
export const standing = (id: string): Spine | undefined => {
  const d = DRAGONS[id];
  return d && (d.kin ? KIN[d.kin].pose : d.feathers ? POSE : STANCE_TURNED);
};
/** A camera that frames a standing dragon as its concept does: where it is, and what it looks at. */
export function portrait(id: string, fov: number): [at: [number, number, number], to: [number, number, number]] {
  const dragon = DRAGONS[id];
  const own: Kin['card'] | undefined = dragon?.kin && KIN[dragon.kin].card;
  const card = own?.shop ?? own;
  const [to, h]: [[number, number, number], number] = card ? [[0, card.look, 0], card.tall] : dragon?.feathers ? [[0, 1.33, 0], 4.75] : [[-0.1, 1.33, 0.3], 4.1];
  const d = h / 2 / Math.tan((fov * Math.PI) / 360);
  return [[to[0] + Math.sin(0.5) * Math.cos(0.19) * d, to[1] + Math.sin(0.19) * d, to[2] - Math.cos(0.5) * Math.cos(0.19) * d], to];
}

export function ShopSnake({ skin, hat, trail, n = 13, still }: { skin: SkinItem; hat?: HatItem | null; trail?: TrailItem | null; n?: number; still?: boolean }) {
  const frame = useMemo(() => {
    const segs = CURL.slice(0, n);
    const f: SnakeFrame = { segments: segs, prev: segs, t: 1, dir: 'UP', invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, still };
    return () => f;
  }, [n, still]);
  const body = <SnakeBody frame={frame} skin={skin} hat={hat} trail={trail} alwaysTrail spine={standing(skin.id)} />;
  // turned so the face looks at a camera in front (+z), three-quarter; the dragons to the right, as on their cards
  return (
    <group rotation={[0, Math.PI + (standing(skin.id) ? 0.5 : -0.5), 0]}>
      <GlbShowcase skin={skin.id} still={still} fallback={body} />
    </group>
  );
}
