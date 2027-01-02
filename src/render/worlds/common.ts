/**
 * Dressing helpers shared by every world: scatter props over free land, the story's damage (camps, carts of stolen
 * eggs, crates, stumps) and the restored state (flowers, banners, nests full of eggs), plus backdrop pieces.
 */
import * as THREE from 'three';
import { hash, tone, type Kit } from './kit.ts';
import type { LandCell, WorldCtx } from './island.ts';
import * as P from './props.ts';

type C = THREE.ColorRepresentation;

/** Place `n` props on free land between minD and maxD cells out. `draw` runs in the prop's frame. */
export function scatter(c: WorldCtx, n: number, minD: number, maxD: number, draw: (i: number, cell: LandCell) => void, o: { size?: number; jitter?: number; scale?: [number, number] } = {}): LandCell[] {
  const out: LandCell[] = [];
  const count = c.low ? Math.ceil(n * 0.6) : n;
  for (let i = 0; i < count; i++) {
    const cell = c.take(minD, maxD, { size: o.size });
    if (!cell) break;
    const j = o.jitter ?? 0.18;
    const [s0, s1] = o.scale ?? [0.85, 1.15];
    const off = (o.size ?? 1) > 1 ? 0.5 : 0;
    c.k.at(cell.x + off + (c.r() - 0.5) * j * 2, cell.top, cell.z + off + (c.r() - 0.5) * j * 2, c.r() * Math.PI * 2, s0 + c.r() * (s1 - s0), () => draw(i, cell));
    out.push(cell);
  }
  return out;
}

/** Tiny stuff that doesn't reserve a cell: tufts, pebbles, flowers on any dry land tile. */
export function sprinkle(c: WorldCtx, n: number, draw: (i: number) => void, o: { minD?: number; ground?: boolean } = {}): void {
  const dry = c.cells.filter((x) => !x.water && !x.raised && x.d >= (o.minD ?? 1));
  const count = c.low ? Math.ceil(n * 0.5) : n;
  for (let i = 0; i < count && dry.length; i++) {
    const cell = dry[Math.floor(c.r() * dry.length)] as LandCell;
    c.k.at(cell.x + (c.r() - 0.5) * 0.7, cell.top, cell.z + (c.r() - 0.5) * 0.7, c.r() * 6.28, 0.8 + c.r() * 0.5, () => draw(i));
  }
}

export interface Ransack {
  cloth: C;
  stripe: C;
  load?: 'eggs' | 'logs' | 'crystals' | 'sacks';
  wood?: C;
  /** no campfire (underwater) */
  noFire?: boolean;
  /** no tents either */
  noCamp?: boolean;
  /** a world-specific extra damage prop (drills, nets, scaffolds...) */
  extra?: (k: Kit, i: number) => void;
}

/** The people's mark on the world: camps with fires and stolen eggs, scaling with the damage. */
export function ransack(c: WorldCtx, o: Ransack): void {
  if (c.ruin <= 0) return;
  const camps = o.noCamp ? 0 : Math.min(3, 1 + Math.floor(c.ruin * 2.6));
  for (let i = 0; i < camps; i++) {
    const cell = c.take(2, 4, { size: 2 });
    if (!cell) break;
    const x = cell.x + 0.5;
    const z = cell.z + 0.5;
    const rot = Math.atan2(-x, -z) + Math.PI;
    c.k.at(x, cell.top, z, rot, 1, () => {
      P.tent(c.k, o.cloth, o.stripe);
    });
    if (!o.noFire) {
      const fx = x + Math.sin(rot) * -0.1 + Math.cos(rot) * 0.9;
      const fz = z + Math.cos(rot) * -0.1 - Math.sin(rot) * 0.9;
      c.k.at(fx, cell.top, fz, 0, 0.9, () => P.campfire(c.k));
      c.fires.push(new THREE.Vector3(fx, cell.top + 0.3, fz));
      c.smokes.push(new THREE.Vector3(fx, cell.top + 0.45, fz));
    }
  }
  const carts = Math.round(c.ruin * 2.4);
  for (let i = 0; i < carts; i++) {
    const cell = c.take(2, 5);
    if (!cell) break;
    c.k.at(cell.x, cell.top, cell.z, c.r() * 6.28, 0.9, () => P.cart(c.k, o.wood ?? '#9a6a3a', i === 0 ? 'eggs' : (o.load ?? 'eggs')));
  }
  const crates = Math.round(1 + c.ruin * 5);
  scatter(c, crates, 2, 5, (i) => {
    P.eggCrate(c.k, o.wood ?? '#a8743f', i % 2 === 0);
    if (i % 3 === 1) c.k.at(0.05, 0.47, 0, 0.4, 0.9, () => P.eggCrate(c.k, o.wood ?? '#a8743f', true));
  });
  if (o.extra) scatter(c, Math.round(c.ruin * 3), 2, 5, (i) => o.extra?.(c.k, i));
}

/** The restored world: flowers and banners; eggs go back in the nests via `nestState`. */
export function bloom(c: WorldCtx, colors: C[], n = 30): void {
  if (!c.restored) return;
  sprinkle(c, n, (i) => P.flower(c.k, colors[i % colors.length] as C, 1.2));
  scatter(c, 3, 2, 3, (i) => P.banner(c.k, colors[i % colors.length] as C));
}

/** Which nest (if any) a tree carries: eggs when restored, empty when the eggs were stolen. */
export function nestState(c: WorldCtx, i: number): 'eggs' | 'empty' | null {
  if (c.restored) return i % 3 === 0 ? 'eggs' : null;
  if (c.ruin > 0.2) return i % 4 === 0 ? 'empty' : null;
  return i % 6 === 0 ? 'eggs' : null;
}

// ---------------------------------------------------------------- backdrop pieces (for the far kit)
/** A small floating islet: grass top, earth, a point underneath, a couple of trees. */
export function islet(k: Kit, top: C, earth: C, rock: C, s: number, tree?: (k: Kit) => void) {
  k.box(top, 0, 0, 0, 3 * s, 0.5 * s, 2.6 * s, { b: 0.15 });
  k.box(earth, 0, -0.6 * s, 0, 2.8 * s, 0.9 * s, 2.4 * s, { b: 0.12 });
  k.cone(rock, 0, -2.2 * s, 0, 1.4 * s, 2.6 * s, { rx: Math.PI, seg: 6, flat: true });
  k.cone(tone(rock, -0.05), 0.7 * s, -1.6 * s, 0.4 * s, 0.6 * s, 1.6 * s, { rx: Math.PI, seg: 5, flat: true });
  if (tree) {
    k.at(-0.6 * s, 0.25 * s, 0.2 * s, 0, s, () => tree(k));
    k.at(0.7 * s, 0.25 * s, -0.4 * s, 1, s * 0.8, () => tree(k));
  }
}

/** A puffy cloud of fat balls. */
export function cloud(k: Kit, c: C, s: number, seed: number) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.9 * s;
    const r = (0.9 + hash(i, seed) * 0.7) * s * (1 - Math.abs(i - (n - 1) / 2) * 0.18);
    k.ball(c, x, r * 0.35, (hash(i, seed, 2) - 0.5) * s, r, r * 0.75, r * 0.85, { seg: 10, noAo: true });
  }
}

/** A ring of backdrop things around the island at radius [r0,r1]. */
export function ring(c: WorldCtx, n: number, r0: number, r1: number, draw: (i: number, x: number, z: number, a: number) => void, phase = 0): void {
  const count = c.low ? Math.ceil(n * 0.6) : n;
  for (let i = 0; i < count; i++) {
    const a = phase + (i / count) * Math.PI * 2 + (hash(i, 91) - 0.5) * 0.4;
    const r = r0 + hash(i, 92) * (r1 - r0);
    draw(i, Math.cos(a) * r, Math.sin(a) * r, a);
  }
}

/**
 * A range of hills or peaks all the way round, so every direction has a horizon. Overlapping shapes of varied height;
 * the kit's haze fades the further rows.
 */
export function range(c: WorldCtx, o: { n: number; r: number; h: [number, number]; w: number; base: number; color: C; cap?: C; round?: boolean; seed: number; seg?: number }): void {
  const f = c.far;
  for (let i = 0; i < o.n; i++) {
    const a = ((i + hash(i, o.seed) * 0.7) / o.n) * Math.PI * 2;
    const r = o.r * (0.92 + hash(i, o.seed, 1) * 0.22);
    const h = o.h[0] + Math.pow(hash(i, o.seed, 2), 1.5) * (o.h[1] - o.h[0]);
    const w = o.w * (0.75 + hash(i, o.seed, 3) * 0.6);
    const col = tone(o.color, (hash(i, o.seed, 4) - 0.5) * 0.06);
    f.ground = o.base;
    f.at(Math.cos(a) * r, o.base, Math.sin(a) * r, hash(i, o.seed, 5) * 6, 1, () => {
      if (o.round) f.ball(col, 0, 0, 0, w, h, w * 0.8, { seg: o.seg ?? 10 });
      else {
        f.cone(col, 0, h / 2, 0, w, h, { seg: o.seg ?? 6, flat: true });
        f.cone(tone(col, -0.03), w * 0.6, h * 0.3, w * 0.2, w * 0.65, h * 0.6, { seg: 5, flat: true });
        if (o.cap) f.cone(o.cap, 0, h * 0.84, 0, w * 0.34, h * 0.34, { seg: o.seg ?? 6, flat: true });
      }
    });
  }
}

/** A sea of soft clouds far below the island (what you see past the edge when looking down). */
export function cloudSea(c: WorldCtx, color: C, y: number, n = 40) {
  ring(c, n, 16, 60, (i, x, z) => c.far.at(x, y - hash(i, 7) * 3, z, hash(i, 8) * 6, 1, () => cloud(c.far, color, 2.2 + hash(i, 9) * 2, i)));
}
