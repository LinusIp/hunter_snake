/**
 * The story's evolution: the snake grows into a dragon in four stages.
 *   0 hatchling  the cute lime snake
 *   1 horned     a warmer snake with horn nubs, a brow and the first gold plates
 *   2 drake      the dragon's head with short horns, small wings, a tail spike
 *   3 dragon     the full dragon from the concept sheet
 * Fractional stages blend the colours and grow the parts, so a transformation can be animated by tweening
 * `stage`. Use <SnakeBody stage={...}> in the game, or <EvolutionModel stage={...}> on its own (cut-scenes).
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { ITEM_BY_ID, type SkinItem } from '../../shared/catalog.ts';
import type { Dir, Vec } from '../../game/types.ts';
import { SnakeBody, type SnakeFrame } from '../Snake.tsx';
import { DRAGON_LOOK, LIME_LOOK, type Look } from './looks.ts';

const hsl = (c: string) => new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 });
/** Blends colours through the hue wheel (lime, yellow, orange, red), not through muddy brown. */
function hueMix(a: string, b: string, k: number): string {
  const A = hsl(a);
  const B = hsl(b);
  let dh = B.h - A.h;
  if (dh > 0.5) dh -= 1;
  if (dh < -0.5) dh += 1;
  return `#${new THREE.Color().setHSL((A.h + dh * k + 1) % 1, A.s + (B.s - A.s) * k, A.l + (B.l - A.l) * k).getHexString()}`;
}

const cache = new Map<number, Look>();
/** The look of a stage (cached per 0.05 step). */
export function lookForStage(stage: number): Look {
  const s = Math.round(Math.max(0, Math.min(3, stage)) * 20) / 20;
  const hit = cache.get(s);
  if (hit) return hit;
  const k = Math.pow(s / 3, 0.8);
  const L: Look = {
    ...(s >= 1.5 ? DRAGON_LOOK : LIME_LOOK),
    top: hueMix(LIME_LOOK.top, DRAGON_LOOK.top, k),
    alt: hueMix(LIME_LOOK.alt, DRAGON_LOOK.alt, k),
    band: hueMix(LIME_LOOK.band, DRAGON_LOOK.band, k),
    head: hueMix(LIME_LOOK.head, DRAGON_LOOK.head, k),
    plate: DRAGON_LOOK.plate,
    tail: s >= 1 ? 'spike' : 'round',
    tailColor: s >= 1 ? DRAGON_LOOK.tailColor : LIME_LOOK.top,
    thin: LIME_LOOK.thin + (DRAGON_LOOK.thin - LIME_LOOK.thin) * Math.min(1, s / 2),
    blush: s < 1.5 ? LIME_LOOK.blush : undefined,
    face: s >= 1.5 ? 'dragon' : 'cute',
  };
  cache.set(s, L);
  return L;
}

export const STAGE_NAMES = ['Hatchling', 'Horned Snake', 'Winged Drake', 'Dragon'] as const;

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
      {[0, 1, 2, 3].map((s) => (
        <group key={s} position={[(s - 1.9) * 3.3, 0, 0]}>
          <EvolutionModel stage={s} dir="DOWN" path={Array.from({ length: 4 + s * 2 }, (_, i) => ({ x: 0, z: -i }))} />
        </group>
      ))}
    </group>
  );
}
