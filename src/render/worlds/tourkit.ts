/** What the tours share: floor plans turned into tiles, plaza stones, and ground detail. */
import * as THREE from 'three';
import { hash, tone, type Kit } from './kit.ts';
import type { TileFn, WorldCtx, WorldStyle } from './island.ts';
import { stoneTile } from './tiles.ts';
import { plan, type Spot } from './floors.ts';
import * as P from './props.ts';

type C = THREE.ColorRepresentation;

export interface Tour extends Partial<Omit<WorldStyle, 'tiles'>> {
  /** tiles added after the base style's own */
  more: TileFn[];
  /** drawn behind the base backdrop */
  horizon: (c: WorldCtx) => void;
}

/** A floor from a plan: the tile variants to choose from for each kind of spot. */
export function floor(seed: number, patch: number, by: Record<Spot, number[]>): (x: number, z: number) => number {
  return (x, z) => {
    const list = by[plan(x, z, seed, patch)];
    return list[Math.floor(hash(x, z, seed + 7) * list.length)] as number;
  };
}

/** A carved centre stone for plazas: a block with rings cut into it. */
export function medal(c: C, line: C, dot: C): TileFn {
  return (k) => {
    stoneTile(c, undefined, { side: tone(c, -0.14) })(k, 0.3);
    // a compass star: four long points and four short, quiet enough not to pass for something to eat
    const soft = tone(c, 0).lerp(new THREE.Color(line), 0.45);
    for (let i = 0; i < 8; i++) k.at(0, 0, 0, (i * Math.PI) / 4, 1, () => k.box(i % 2 ? tone(c, 0).lerp(new THREE.Color(dot), 0.3) : soft, 0, 0.004, i % 2 ? 0.13 : 0.2, i % 2 ? 0.06 : 0.09, 0.008, i % 2 ? 0.26 : 0.4, { b: 0.1, noAo: true }));
  };
}

// ---------------------------------------------------------------- ground detail
export const R = (v: number, i: number) => hash(Math.floor(v * 9973), i, 77) - 0.5;
/** Blades of grass in a clump. */
export function clump(k: Kit, c: C, v: number, n = 5, h = 0.13) {
  const x = R(v, 1) * 0.5;
  const z = R(v, 2) * 0.5;
  for (let i = 0; i < n; i++) k.cone(tone(c, R(v, i + 9) * 0.1), x + R(v, i + 20) * 0.2, h * 0.45, z + R(v, i + 30) * 0.2, 0.026, h * (0.8 + R(v, i) * 0.5), { seg: 3, mat: 'sway', noAo: true, rz: R(v, i + 40) * 0.8 });
}
export function stones(k: Kit, c: C, v: number, n = 3) {
  for (let i = 0; i < n; i++) k.ball(tone(c, R(v, i) * 0.06), R(v, 3) * 0.5 + R(v, i + 4) * 0.3, 0.01, R(v, 6) * 0.5 + R(v, i + 7) * 0.3, 0.05 + Math.abs(R(v, i + 9)) * 0.08, 0.035, 0.05, { seg: 6, noAo: true });
}
export function leaves(k: Kit, cs: C[], v: number, n = 4) {
  for (let i = 0; i < n; i++) k.ball(cs[i % cs.length] as C, R(v, i) * 0.8, 0.012, R(v, i + 5) * 0.8, 0.075, 0.01, 0.04, { seg: 5, ry: R(v, i + 9) * 9, noAo: true });
}
export function blooms(k: Kit, cs: C[], v: number, n = 3) {
  for (let i = 0; i < n; i++) k.at(R(v, i) * 0.7, 0, R(v, i + 4) * 0.7, i, 0.62, () => P.flower(k, cs[i % cs.length] as C, 1));
}
