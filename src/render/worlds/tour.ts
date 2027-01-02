/**
 * What makes each world worth travelling through with the camera behind the snake: roads on the floor that lead to four
 * landmarks, walls with different silhouettes, ground detail, small animals, and a horizon all the way round.
 * Layered over the base styles in defs.ts and defs2.ts. Art direction: docs/worlds.md.
 */
import * as THREE from 'three';
import type { ThemeId } from '../../game/types.ts';
import { hash, tone, type Kit } from './kit.ts';
import type { TileFn, WorldCtx, WorldStyle } from './island.ts';
import { capTile, flagTile, lavaTile, stoneTile } from './tiles.ts';
import { range } from './common.ts';
import { plan, type Spot } from './floors.ts';
import * as P from './props.ts';
import * as W from './walls.ts';
import * as L from './landmarks.ts';
import * as A from './critters.ts';

type C = THREE.ColorRepresentation;

export interface Tour extends Partial<Omit<WorldStyle, 'tiles'>> {
  /** tiles added after the base style's own */
  more: TileFn[];
  /** drawn behind the base backdrop */
  horizon: (c: WorldCtx) => void;
}

/** A floor from a plan: the tile variants to choose from for each kind of spot. */
function floor(seed: number, patch: number, by: Record<Spot, number[]>): (x: number, z: number) => number {
  return (x, z) => {
    const list = by[plan(x, z, seed, patch)];
    return list[Math.floor(hash(x, z, seed + 7) * list.length)] as number;
  };
}

/** A carved centre stone for plazas: a block with rings cut into it. */
function medal(c: C, line: C, dot: C): TileFn {
  return (k) => {
    stoneTile(c, undefined, { side: tone(c, -0.14) })(k, 0.3);
    // a compass star: four long points and four short, quiet enough not to pass for something to eat
    const soft = tone(c, 0).lerp(new THREE.Color(line), 0.45);
    for (let i = 0; i < 8; i++) k.at(0, 0, 0, (i * Math.PI) / 4, 1, () => k.box(i % 2 ? tone(c, 0).lerp(new THREE.Color(dot), 0.3) : soft, 0, 0.004, i % 2 ? 0.13 : 0.2, i % 2 ? 0.06 : 0.09, 0.008, i % 2 ? 0.26 : 0.4, { b: 0.1, noAo: true }));
  };
}

// ---------------------------------------------------------------- ground detail
const R = (v: number, i: number) => hash(Math.floor(v * 9973), i, 77) - 0.5;
/** Blades of grass in a clump. */
function clump(k: Kit, c: C, v: number, n = 5, h = 0.13) {
  const x = R(v, 1) * 0.5;
  const z = R(v, 2) * 0.5;
  for (let i = 0; i < n; i++) k.cone(tone(c, R(v, i + 9) * 0.1), x + R(v, i + 20) * 0.2, h * 0.45, z + R(v, i + 30) * 0.2, 0.026, h * (0.8 + R(v, i) * 0.5), { seg: 3, mat: 'sway', noAo: true, rz: R(v, i + 40) * 0.8 });
}
function stones(k: Kit, c: C, v: number, n = 3) {
  for (let i = 0; i < n; i++) k.ball(tone(c, R(v, i) * 0.06), R(v, 3) * 0.5 + R(v, i + 4) * 0.3, 0.01, R(v, 6) * 0.5 + R(v, i + 7) * 0.3, 0.05 + Math.abs(R(v, i + 9)) * 0.08, 0.035, 0.05, { seg: 6, noAo: true });
}
function leaves(k: Kit, cs: C[], v: number, n = 4) {
  for (let i = 0; i < n; i++) k.ball(cs[i % cs.length] as C, R(v, i) * 0.8, 0.012, R(v, i + 5) * 0.8, 0.075, 0.01, 0.04, { seg: 5, ry: R(v, i + 9) * 9, noAo: true });
}
function blooms(k: Kit, cs: C[], v: number, n = 3) {
  for (let i = 0; i < n; i++) k.at(R(v, i) * 0.7, 0, R(v, i + 4) * 0.7, i, 0.62, () => P.flower(k, cs[i % cs.length] as C, 1));
}

const TOURS: Partial<Record<ThemeId, Tour>> = {
  // ================================================================ 1-1 Green Valley
  VALLEY: {
    more: [flagTile('#dccfb6', '#cabb9f', 4), medal('#dccfb6', '#c9543a', '#f2b134'), capTile('#8d5b36', '#6ea431', { tuft: '#56902a' }), capTile('#8d5b36', '#98c94a')],
    pick: floor(5, 0.33, { road: [2, 2, 2, 5], verge: [2, 3, 8], ring: [5], heart: [6], patch: [7, 7, 4], field: [0, 1, 0, 8] }),
    scorch: { tint: '#5c5238', variants: [0, 1, 4, 7, 8] },
    walls: {
      run: [W.masonry({ body: '#b9aea4', cap: '#86c24d', post: '#a0988c', look: 'stone', drip: true }), W.hedge('#4f9a34', '#ffffff'), W.palisade('#a06f3f', '#d9ac73')],
      solo: [W.boulders('#b3a8ae', '#7db536'), W.logPile('#8a5a35', '#e7c48f'), W.hedge('#5aa53a', '#f9a8d4'), W.crates('#b07a45')],
    },
    litter: (k, t, v) => {
      if (t === 2 || t === 3 || t === 5) {
        if (v < 0.14) stones(k, '#c9bca3', v);
        else if (v < 0.3) clump(k, '#6fae35', v, 4, 0.1);
      } else if (t === 7 || t === 4) {
        clump(k, '#5f9a2e', v, 7, 0.15);
        if (v < 0.5) blooms(k, ['#ffffff', '#fde047', '#f9a8d4'], v, 3);
      } else if (t !== 6 && v < 0.5) clump(k, '#69a532', v, 5);
    },
    boulder: (k, v) => {
      k.rock(tone('#b3a8ae', (v - 0.5) * 0.08), 0, 0.2, 0, 0.42, 0.26 + v * 0.22, 0.38, { ry: v * 20 });
      if (v < 0.5) k.rock('#a0949c', 0.3, 0.1, 0.26, 0.2, 0.16, 0.18, { ry: v * 9 });
      k.ball('#7db536', -0.05, 0.4 + v * 0.2, 0, 0.24, 0.07, 0.22, { seg: 7 });
    },
    critter: { n: 8, draw: A.sheep },
    sides: {
      n: { off: 4, d: 4.6, h: 0.25, draw: (k, _c, burnt) => k.at(0, 0, 0, -0.12, 1.75, () => P.castle(k, { wall: '#e7dfd2', roof: '#f0793a', banner: '#c0392b', burnt })) },
      e: { draw: (k, c, burnt) => k.at(0, 0, 0, 0, 0.88, () => L.windmillHill(k, c, burnt)) },
      s: { off: -5.5, draw: (k, c, burnt) => L.greatTree(k, c, { bark: '#7a4f2f', leaf: '#5aa53a', burnt, hut: '#f0ddbb', fruit: '#ef4444' }) },
      w: { off: 1, draw: L.waterMill },
    },
    horizon: (c) => {
      range(c, { n: 26, r: 52, h: [7, 15], w: 11, base: -9, color: '#7fb766', round: true, seed: 3 });
      range(c, { n: 20, r: 78, h: [22, 40], w: 15, base: -12, color: '#8f8fc4', cap: '#fdf6ff', seed: 9 });
    },
  },
  // ================================================================ 1-2 Midnight Realm
  NIGHT: {
    more: [flagTile('#b3adcf', '#9f98c0', 4), medal('#a79fd0', '#fde68a', '#f0abfc'), capTile('#3f3560', '#3d6577', { tuft: '#3a5f70' }), capTile('#3f3560', '#5f6fae')],
    pick: floor(11, 0.34, { road: [2, 2, 4], verge: [3, 7], ring: [4], heart: [5], patch: [6, 6, 7], field: [0, 1, 0] }),
    scorch: { tint: '#5c5238', variants: [0, 1, 6, 7] },
    walls: {
      run: [W.masonry({ body: '#7a769f', cap: '#8f79c9', post: '#5f5c86', look: 'stone' }), W.hedge('#3f6f86', '#c4b5fd')],
      solo: [W.toadstools('#a855f7', '#22b8cf'), W.columns('#a5a1c4', '#4f7a8f'), W.shards('#8b7cf0', '#67e8f9', 'gloss'), W.boulders('#7a769f', '#4f7a8f')],
    },
    litter: (k, t, v) => {
      if (t === 6 || t === 7) {
        clump(k, '#3f7d8c', v, 6, 0.14);
        if (v < 0.35) k.at(R(v, 1) * 0.5, 0, R(v, 2) * 0.5, 0, 0.42, () => P.mushroom(k, '#b794f4', 1));
      } else if (t === 0 || t === 1) { if (v < 0.5) clump(k, '#4a8496', v, 5); }
      else if (v < 0.14) stones(k, '#a29ebf', v);
    },
    critter: { n: 7, draw: A.owl },
    sides: {
      n: { off: 4, d: 4.8, draw: (k, _c, burnt) => k.at(0, 0, 0, -0.1, 1.9, () => P.castle(k, { wall: '#7d7aa6', roof: '#6d28d9', banner: '#a855f7', door: '#fde68a', burnt })) },
      e: { draw: (k, c) => k.at(0, 0, 0, 0, 0.8, () => L.moonTower(k, c)) },
      s: { off: -5.5, draw: (k, c) => k.at(0, 0, 0, 0, 0.88, () => L.giantMushrooms(k, c)) },
      w: { draw: (k, c) => L.stoneCircle(k, c, { stone: '#77749c', rune: '#67e8f9', core: '#f0abfc' }) },
    },
    horizon: (c) => {
      range(c, { n: 24, r: 50, h: [6, 14], w: 10, base: -9, color: '#4a4f9a', round: true, seed: 4 });
      range(c, { n: 20, r: 76, h: [20, 40], w: 13, base: -12, color: '#6a58b8', cap: '#c9bcff', seed: 8 });
    },
  },
  // ================================================================ 1-3 Desert Sands
  DESERT: {
    more: [flagTile('#f3dab0', '#e8c48c', 4), medal('#f3dcb0', '#1f9aa8', '#d9603a'), stoneTile('#e2ab70', '#d39a60', { n: 3 }), stoneTile('#fbe6b4', '#efd596', { n: 2 }), flagTile('#6fb3b4', '#f3dab0', 4)],
    pick: floor(3, 0.36, { road: [4], verge: [7, 3], ring: [8, 4, 4], heart: [5], patch: [6], field: [0, 1, 7] }),
    walls: {
      run: [W.masonry({ body: '#e2ae72', cap: '#c9773f', post: '#c98a4d', look: 'brick' }), W.boulders('#d98e52')],
      solo: [W.jars('#c4623a', '#fbe6b4'), W.columns('#f0d3a2'), W.drift('#f3cf8a', '#8a5a35'), W.crates('#a86f3a')],
    },
    litter: (k, t, v) => {
      if (t === 3) { clump(k, '#8fae45', v, 6, 0.14); return; }
      if (v < 0.1) stones(k, '#dcae78', v, 3);
      else if (v < 0.17 && t !== 5) k.at(R(v, 1) * 0.5, 0, R(v, 2) * 0.5, v * 9, 0.8, () => { k.ball('#fff6e0', 0, 0.02, 0, 0.07, 0.035, 0.06, { seg: 6 }); });
      else if (v > 0.9 && t !== 5) clump(k, '#c9a94f', v, 5, 0.12);
      // wind ripples in the sand
      if ((t === 0 || t === 1 || t === 7) && v > 0.45 && v < 0.85) for (let i = 0; i < 3; i++) k.box('#dcae68', R(v, i) * 0.1, 0.004, -0.25 + i * 0.22, 0.6, 0.012, 0.035, { b: 0.4, noAo: true });
    },
    critter: { n: 7, draw: A.meerkat },
    sides: {
      n: { off: 4, d: 5.2, draw: L.desertPalace },
      e: { draw: L.pyramid },
      s: { off: -5.5, draw: (k, c) => L.sandArch(k, c, { a: '#e0985a', b: '#c97c44' }) },
      w: { draw: (k, c, burnt) => L.pavilion(k, c, burnt) },
    },
    horizon: (c) => {
      range(c, { n: 24, r: 48, h: [5, 10], w: 13, base: -8, color: '#edc07a', round: true, seed: 5 });
      range(c, { n: 15, r: 76, h: [18, 32], w: 12, base: -12, color: '#cf8a58', seed: 12, seg: 8 });
    },
  },
  // ================================================================ 1-4 Frozen Tundra
  FROZEN: {
    more: [flagTile('#b9cfe4', '#a3bcd6', 4), medal('#d6ebfa', '#2f7fb5', '#ffffff'), capTile('#8aa3bd', '#d5e6f5'), stoneTile('#8fb0cb', '#7e9fbc', { n: 4 })],
    pick: floor(8, 0.3, { road: [4, 4, 7], verge: [3, 6], ring: [4, 7], heart: [5], patch: [2, 2, 6], field: [0, 1, 0] }),
    walls: {
      run: [W.masonry({ body: '#a9d3ef', cap: '#ffffff', post: '#8fc0e2', look: 'brick', mat: 'gloss', capMat: 'clay', drip: true }), W.palisade('#7a5a42', '#ffffff')],
      solo: [W.shards('#a5dcf8', '#e4f6ff'), W.drift('#ffffff', '#7a5a42'), W.boulders('#93a9bf', '#ffffff'), W.logPile('#6f523c', '#e3c9a2')],
    },
    litter: (k, t, v) => {
      if (t === 2) { if (v < 0.5) for (let i = 0; i < 3; i++) k.box('#ffffff', R(v, i) * 0.4, 0.004, R(v, i + 3) * 0.4, 0.4, 0.004, 0.018, { ry: R(v, i + 6) * 6, b: 0.1, noAo: true }); return; }
      if (v < 0.12 && t !== 4) k.ball('#ffffff', R(v, 0) * 0.5, -0.01, R(v, 3) * 0.5, 0.26, 0.1, 0.2, { seg: 9, noAo: true });
      else if (v < 0.42) stones(k, '#a5bbd2', v, 3);
      else if (v < 0.58 && t < 2) clump(k, '#7fa08f', v, 5, 0.12);
    },
    critter: { n: 9, draw: A.penguin },
    sides: {
      n: { off: 4, d: 4.8, draw: (k, _c, burnt) => k.at(0, 0, 0, -0.1, 1.9, () => P.castle(k, { wall: '#cfe4f5', roof: '#2f8fd0', banner: '#0c4a6e', door: '#fde68a', burnt })) },
      e: { draw: L.iceFall },
      s: { off: -5.5, draw: (k, c) => k.at(0, 0, 0, 0, 0.92, () => L.iceShip(k, c)) },
      w: { draw: (k, c) => k.at(0, 0, 0, 0, 0.82, () => L.snowGiant(k, c)) },
    },
    horizon: (c) => {
      range(c, { n: 24, r: 50, h: [6, 12], w: 11, base: -8, color: '#dcebf8', round: true, seed: 6 });
      range(c, { n: 22, r: 74, h: [22, 44], w: 13, base: -12, color: '#8db3d4', cap: '#ffffff', seed: 2 });
    },
  },
  // ================================================================ 1-5 Volcano Core
  VOLCANO: {
    more: [flagTile('#a58b86', '#917872', 4), medal('#a58b86', '#d9542a', '#ffb35c'), stoneTile('#574a55', '#4a3f49', { n: 4 }), stoneTile('#a07a70', '#8d6a61', { n: 4 }), stoneTile('#6e5f6b', '#5f515d', { n: 4 }), stoneTile('#675864', '#594b56', { n: 2 }), (k, v) => {
      // a cooled crust with dull ember seams: warm, but not bright enough to read as a hazard
      stoneTile('#574a55', undefined)(k, v);
      for (let i = 0; i < 3; i++) k.box('#b5522a', R(v, i) * 0.5, 0.003, R(v, i + 3) * 0.5, 0.42, 0.005, 0.03, { ry: R(v, i + 6) * 6, b: 0.1, noAo: true });
    }],
    pick: floor(14, 0.33, { road: [4], verge: [7, 9], ring: [4, 4, 7], heart: [5], patch: [6, 6, 10], field: [8, 9, 8] }),
    land: lavaTile('#5c4e58', '#ff6a1a', 1, 1.4),
    land2: stoneTile('#6e5f6b', '#5f515d', { n: 3 }),
    cliff: ['#4a3f49', '#332b35'],
    walls: {
      run: [W.emberRock('#4b3f4c', '#ff7a2a'), W.masonry({ body: '#7b6672', cap: '#a8502e', post: '#54465a', look: 'stone' })],
      solo: [W.shards('#3a2f3f', '#54465a'), W.crates('#7d5240'), W.boulders('#7b6672'), W.columns('#9a8084')],
    },
    litter: (k, t, v) => {
      if (t === 5) return;
      if (v < 0.22) stones(k, '#85747f', v, 3);
      else if (v > 0.92) k.at(R(v, 1) * 0.4, 0, R(v, 2) * 0.4, v * 9, 1, () => k.caps('#e9dcc3', 0, 0.03, 0, 0.022, 0.16, { rz: Math.PI / 2, seg: 5 }));
    },
    critter: { n: 7, draw: A.lizard('#c2410c', '#ffc04a', true) },
    sides: {
      n: { off: 4, d: 4.8, draw: (k, _c, burnt) => k.at(0, 0, 0, -0.1, 1.9, () => P.castle(k, { wall: '#8a7482', roof: '#dc3a26', banner: '#ff6a1a', door: '#ffb35c', burnt })) },
      e: { draw: L.volcano },
      s: { off: -5.5, draw: (k, c) => k.at(0, 0, 0, 0.12, 0.86, () => L.dragonSkull(k, c)) },
      w: { draw: (k, c) => L.fireGate(k, c, { stone: '#4a3c4c', glow: '#ff8a2a', core: '#b3260a' }) },
    },
    horizon: (c) => {
      range(c, { n: 24, r: 50, h: [8, 18], w: 9, base: -9, color: '#5a3040', seed: 7 });
      range(c, { n: 18, r: 78, h: [22, 42], w: 14, base: -12, color: '#7a3a44', cap: '#ff8a3a', seed: 15 });
    },
  },
  // ================================================================ 2 Emerald Jungle
  JUNGLE: {
    more: [flagTile('#d9c79a', '#c6b285', 4), medal('#d9c79a', '#2fa08a', '#e9b949'), capTile('#5a4030', '#4f9440', { tuft: '#3f8036' }), capTile('#5a4030', '#9cc455'), stoneTile('#c98f58', '#b67e4a', { n: 5 }), flagTile('#7fae9a', '#d9c79a', 4)],
    pick: floor(6, 0.38, { road: [8, 8, 4], verge: [3, 7], ring: [4, 9], heart: [5], patch: [6, 6, 7], field: [0, 7, 0, 1] }),
    scorch: { tint: '#d8a872', variants: [0, 6, 7] },
    walls: {
      run: [W.masonry({ body: '#d0bf92', cap: '#a8562f', post: '#b8a77c', look: 'stone' }), W.hedge('#3a8a3c', '#ff6f91'), W.roots('#8a6040', '#55a344')],
      solo: [W.idolHead('#c9b88c', '#2fa08a', '#55a344'), W.columns('#d0bf92', '#55a344'), W.boulders('#9c9478', '#55a344'), W.logPile('#7a5234', '#e0bb86')],
    },
    litter: (k, t, v) => {
      if (t === 5) return;
      if (t === 6 || t === 7) {
        if (v < 0.55) k.at(R(v, 1) * 0.4, 0, R(v, 2) * 0.4, v * 8, 0.3, () => P.fern(k, '#3f8f3a', 1));
        else clump(k, '#4f9a3c', v, 7, 0.15);
        if (v < 0.22) blooms(k, ['#ff6f91', '#fde047'], v, 2);
      } else if (v < 0.4) leaves(k, ['#c9a23c', '#a8562f', '#6fa83e'], v, 4);
      else if (v < 0.6) clump(k, '#5da544', v, 5, 0.11);
      else if (v < 0.68) stones(k, '#bdb18e', v, 3);
    },
    critter: { n: 8, draw: A.frog('#3fb56b', '#f6f0b4') },
    sides: {
      n: { off: 4, d: 5.4, draw: (k, c, burnt) => k.at(0, 0, 0, 0, 0.86, () => L.jungleTemple(k, c, burnt)) },
      e: { draw: (k, c) => k.at(0, 0, 0, 0, 0.9, () => L.jungleFalls(k, c)) },
      s: { off: -5.5, draw: (k, c, burnt) => L.greatTree(k, c, { bark: '#6f4a30', leaf: '#2f8a42', burnt, h: 4.0, hut: '#d9b27c', vines: '#4f9f3c' }) },
      w: { draw: (k, c) => L.serpentIdol(k, c, { stone: '#a9a382', accent: '#2f9a86', eye: '#ffd24a', moss: '#55a344' }) },
    },
    horizon: (c) => {
      range(c, { n: 30, r: 46, h: [7, 15], w: 9, base: -9, color: '#3a8a4c', round: true, seed: 8 });
      range(c, { n: 20, r: 74, h: [20, 38], w: 12, base: -12, color: '#5f9f96', seed: 3, seg: 7 });
    },
  },
};

/** The base style with its tour layered on. */
export function withTour(id: ThemeId, base: WorldStyle): WorldStyle {
  const t = TOURS[id];
  if (!t) return base;
  const { more, horizon, ...rest } = t;
  return {
    ...base,
    ...rest,
    tiles: [...base.tiles, ...more],
    // the corners need room for terraces
    reach: Math.max(base.reach, 5),
    backdrop: (c) => {
      horizon(c);
      base.backdrop(c);
    },
  };
}
