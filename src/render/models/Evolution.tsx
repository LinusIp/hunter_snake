/**
 * The story's evolution (stages 0..6, see stages.ts): the lime hatchling grows into the crowned Oasis Guardian.
 * Fractional stages blend the colours, so a transformation can be animated by tweening `stage`.
 * Use <SnakeBody stage={...}> in the game, or <EvolutionModel stage={...}> on its own (cut-scenes, the Nest).
 */
import { useMemo } from 'react';
import { ITEM_BY_ID, type SkinItem } from '../../shared/catalog.ts';
import type { Dir, Vec } from '../../game/types.ts';
import { SnakeBody, type SnakeFrame } from '../Snake.tsx';
import { lookForStage } from './stages.ts';

export { lookForStage, stageParts, STAGE_NAMES, MAX_STAGE } from './stages.ts';

const dragonSkin = () => ITEM_BY_ID.get('x_dragon') as SkinItem;

/** The snake as it is in `stage`, shown with its own little pose (for the story scenes). */
export function EvolutionModel({ stage, path, dir = 'UP', still }: { stage: number; path?: Vec[]; dir?: Dir; still?: boolean }) {
  const segs = useMemo<Vec[]>(() => path ?? [{ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 1, z: 3 }, { x: 1, z: 4 }, { x: 0, z: 4 }], [path]);
  const frame = useMemo(() => {
    const f: SnakeFrame = { segments: segs, prev: segs, t: 1, dir, invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, still };
    return () => f;
  }, [segs, dir, still]);
  const look = lookForStage(stage);
  return <SnakeBody frame={frame} skin={dragonSkin()} stage={stage} look={look} alwaysTrail />;
}

/** All four stages in a row (model lab). */
export function EvolutionLineup() {
  return (
    <group>
      {[0, 1, 2, 3, 4, 5, 6].map((s) => (
        <group key={s} position={[((s % 4) - 1.5) * 3.4 + (s >= 4 ? 1.7 : 0), 0, s >= 4 ? 5.5 : 0]}>
          <EvolutionModel stage={s} dir="DOWN" path={Array.from({ length: 4 + s }, (_, i) => ({ x: 0, z: -i }))} />
        </group>
      ))}
    </group>
  );
}
