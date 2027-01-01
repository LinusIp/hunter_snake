/**
 * World styles for the realms of world 1 (Midnight, Desert, Frozen, Volcano) and worlds 2, 4–9 and 11.
 * Valley, Reef and Clockwork are in defs.ts. See docs/worlds.md for the art direction.
 */
import * as THREE from 'three';
import { GRID, type ThemeId } from '../../game/types.ts';
import { hash, noise2, tone, type Kit } from './kit.ts';
import type { WorldCtx, WorldStyle } from './island.ts';
import * as P from './props.ts';
import { bloom, cloud, cloudSea, islet, nestState, ransack, ring, scatter, sprinkle } from './common.ts';
import { capTile, flagTile, iceTile, lavaTile, panelTile, plankTile, plateTile, stoneTile, wallSet } from './tiles.ts';

const edgeness = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) / GRID;
const patch = (x: number, z: number, seed: number, f = 0.32) => noise2(x * f + seed, z * f, seed);

/** Far peaks (mountains, mesas, icebergs) in a ring. */
function peaks(c: WorldCtx, n: number, r0: number, r1: number, y: number, draw: (f: Kit, i: number) => void, phase = 0) {
  ring(c, n, r0, r1, (i, x, z) => c.far.at(x, y, z, hash(i, 31) * 6, 1, () => draw(c.far, i)), phase);
}

// ================================================================ 1b. MIDNIGHT REALM
const NIGHT: WorldStyle = {
  tiles: [capTile('#3f3560', '#4f7a8f', { tuft: '#44707f' }), capTile('#3f3560', '#487285'), stoneTile('#a3a6c0', '#8f92ad', { n: 4 }), stoneTile('#8c8aa8', '#7b7998', { n: 3 })],
  pick: (x, z) => (patch(x, z, 4) * 0.7 + edgeness(x, z) * 0.4 > 0.84 ? (hash(x, z) > 0.5 ? 0 : 1) : patch(x, z, 9, 0.4) < 0.4 ? 2 : 3),
  scorch: { tint: '#d8a872', variants: [0, 1] },
  land: capTile('#3f3560', '#456f82', { tuft: '#44707f' }),
  land2: stoneTile('#6b6a8f', '#5c5b80'),
  boulder: (k) => {
    k.box('#6b6a8f', 0, 0.22, 0, 0.86, 0.44, 0.86, { b: 0.22 });
    k.box('#a78bfa', 0, 0.2, 0.435, 0.2, 0.2, 0.01, { mat: 'glow', glow: 1.3, rz: 0.78, b: 0.2 });
  },
  raised: 0.14,
  cliff: ['#4a3566', '#3a3358'],
  under: 'rock',
  reach: 4,
  wobble: 1.3,
  lake: { deep: '#1e1b4b', shallow: '#4338ca', fall: '#818cf8', bed: '#3b2f5a', glow: 0.25 },
  wall: wallSet({ body: '#5f5c86', cap: '#6d5bb0', post: '#4e4b72', knob: '#c4b5fd', knobMat: 'glow', look: 'stone', drip: true }),
  life: [{ kind: 'wisp', count: 18, colors: ['#fde68a', '#c4b5fd', '#a5f3fc'], r: [9.5, 15], y: [0, 2.5] }],
  dress: (c) => {
    const { k } = c;
    const cs = c.take(2, 4, { size: 2, back: true });
    if (cs) k.at(cs.x + 0.5, cs.top, cs.z + 0.5, Math.atan2(cs.x, cs.z) + Math.PI, 1.05, () => P.castle(k, { wall: '#5b5a7e', roof: '#6d28d9', banner: '#a855f7', door: '#c4b5fd', burnt: c.hurt(900) }));
    scatter(c, 14, 2, 7, (i) => (c.hurt(i) ? P.pine(k, { leaf: '#000', burnt: true }) : P.pine(k, { leaf: tone('#3b3f8a', (i % 3) * 0.03), nest: nestState(c, i) })), { scale: [0.8, 1.3] });
    scatter(c, 10, 1, 5, (i) => P.mushroom(k, ['#a78bfa', '#67e8f9', '#f0abfc'][i % 3] as string, 1.3 + (i % 2) * 0.6, true));
    scatter(c, 5, 2, 5, () => P.lanternPost(k, '#2a2440', '#fde68a', 1.3));
    scatter(c, 8, 1, 5, () => P.bush(k, '#3f3a7a', 0.9, '#c4b5fd'));
    scatter(c, 4, 2, 6, () => P.rock(k, '#6b6a8f'));
    sprinkle(c, 30, (i) => P.flower(k, i % 2 ? '#c4b5fd' : '#e0e7ff', 1.2, '#fde68a'));
    ransack(c, { cloth: '#3f3a5a', stripe: '#a855f7' });
    bloom(c, ['#f0abfc', '#c4b5fd', '#fde68a']);
  },
  backdrop: (c) => {
    cloudSea(c, '#3b2f6a', -12, 30);
    ring(c, 8, 24, 40, (i, x, z) => c.far.at(x, -3 + hash(i, 3) * 8, z, hash(i, 4) * 6, 0.9, () => islet(c.far, '#574a92', '#4a3566', '#3a3358', 1, (kk) => P.pine(kk, { leaf: '#3b3f8a' }))), 0.5);
    peaks(c, 7, 50, 70, -8, (f, i) => {
      const h = 14 + hash(i, 5) * 10;
      f.box('#2e2450', 0, h / 2, 0, 3, h, 3, { b: 0.1 });
      f.cone('#4c1d95', 0, h + 2.5, 0, 2.6, 5, { seg: 8 });
      f.box('#fde68a', 0, h * 0.7, 1.55, 0.6, 0.9, 0.1, { mat: 'glow', glow: 1.5, b: 0.2 });
    }, 0.2);
  },
};

// ================================================================ 1c. DESERT SANDS: the oasis
const DESERT: WorldStyle = {
  tiles: [stoneTile('#f1cf86', '#e4bd70', { n: 3 }), stoneTile('#ebc57a', '#dcb066', { n: 2 }), flagTile('#e6b77c', '#dcab70', 4), capTile('#c98e52', '#a3c25a')],
  pick: (x, z) => {
    const n = patch(x, z, 2, 0.3);
    if (n < 0.24) return 2;
    if (patch(x, z, 8, 0.5) > 0.8 && edgeness(x, z) > 0.6) return 3;
    return hash(x, z) > 0.5 ? 0 : 1;
  },
  scorch: { tint: '#d8a872', variants: [3] },
  land: stoneTile('#f0cd84', '#e2bb6e', { n: 3, side: '#d9a75e' }),
  land2: capTile('#c98e52', '#93b84f', { tuft: '#7aa33f' }),
  boulder: (k, v) => {
    k.box('#d69a5a', 0, 0.3, 0, 0.9, 0.6, 0.9, { b: 0.15 });
    k.box('#c98a4d', 0, 0.62, 0, 0.7, 0.12, 0.7, { b: 0.3 });
    if (v > 0.5) k.box('#e2ae6c', 0.1, 0.75, 0, 0.5, 0.2, 0.5, { b: 0.25 });
  },
  raised: 0.15,
  cliff: ['#d89a5a', '#b8753f'],
  under: 'rock',
  reach: 4.2,
  wobble: 1.4,
  lake: { deep: '#0f8fa8', shallow: '#3fd0d8', fall: '#8fe8f0', bed: '#c9a46a', dry: '#8a6a44' },
  wall: wallSet({ body: '#dca468', cap: '#c98a4d', post: '#c98a4d', knob: '#fbbf24', look: 'brick' }),
  life: [{ kind: 'bird', count: 5, colors: ['#5b3d22', '#3f2a18'], r: [11, 18], y: [5, 9], speed: 0.6 }],
  dress: (c) => {
    const { k } = c;
    // the oasis: palms crowd around the pool
    if (c.lake) {
      const lc = c.lake.cells;
      let n = 0;
      for (const cell of c.cells) {
        if (n >= 6 || cell.used || cell.water || cell.raised) continue;
        if (lc.some((w) => Math.abs(w.x - cell.x) + Math.abs(w.z - cell.z) === 1)) {
          cell.used = true;
          const i = n++;
          k.at(cell.x, cell.top, cell.z, hash(i, 2) * 6, 0.9 + hash(i, 3) * 0.3, () => P.palm(k, { leaf: '#4f9a3c', burnt: c.hurt(i), lean: 0.2 + (i % 2) * 0.1 }));
        }
      }
      for (let i = 0; i < Math.min(lc.length, 4); i++) {
        const cell = lc[Math.floor(hash(i, 8) * lc.length)];
        if (cell && c.ruin < 0.6) k.at(cell.x, c.lake.level - 0.005, cell.z, i, 1, () => P.lilypad(k, 1, '#f9a8d4'));
      }
    }
    const cs = c.take(2, 4, { size: 2, back: true });
    if (cs)
      k.at(cs.x + 0.5, cs.top, cs.z + 0.5, Math.atan2(cs.x, cs.z) + Math.PI, 1, () => {
        k.block('#e8b878', 0, 0, 0, 1.6, 1.0, 1.1, { b: 0.08 });
        k.dome('#f5f0e6', 0, 1.0, 0, 0.55, 0.65, 0.55, { seg: 14 });
        k.ball('#fbbf24', 0, 1.72, 0, 0.08, 0.1, 0.08, { mat: 'gloss', seg: 8 });
        for (const sx of [-0.85, 0.85]) {
          k.cyl('#e8b878', sx, 0.9, -0.2, 0.2, 0.24, 1.8, { seg: 10 });
          k.dome(c.hurt(901) ? '#5a4a3a' : '#dc2626', sx, 1.8, -0.2, 0.26, 0.35, 0.26, { seg: 10 });
        }
        k.block('#7c2d12', 0, 0, 0.56, 0.36, 0.6, 0.02, { b: 0.3 });
        k.torus('#c98a4d', 0, 0.6, 0.56, 0.18, 0.04, { arc: Math.PI, seg: 10 });
      });
    scatter(c, 6, 2, 7, (i) => P.palm(k, { leaf: '#5aa33f', burnt: c.hurt(20 + i), lean: 0.1 + (i % 3) * 0.08 }), { scale: [0.8, 1.15] });
    scatter(c, 8, 1, 6, (i) => (i % 2 ? P.cactus(k, '#5f9a45', 0.9 + (i % 3) * 0.2) : P.barrelCactus(k, '#6aa84f')));
    scatter(c, 5, 2, 5, (i) => {
      for (let j = 0; j < 3; j++) k.at((j - 1) * 0.3, 0, (j % 2) * 0.2, j, 0.8 + j * 0.15, () => {
        k.ball(['#c2703c', '#d08850', '#b5633a'][(i + j) % 3] as string, 0, 0.22, 0, 0.2, 0.22, 0.2, { seg: 10 });
        k.cyl('#a85a30', 0, 0.45, 0, 0.09, 0.11, 0.1, { seg: 10 });
      });
    });
    scatter(c, 3, 2, 5, (i) => P.tent(k, i % 2 ? '#f5e6c8' : '#e9d8b4', i % 2 ? '#2563eb' : '#c2410c'));
    scatter(c, 4, 2, 6, () => P.rock(k, '#d69a5a'));
    sprinkle(c, 24, () => P.pebbles(k, '#d4a468'));
    ransack(c, { cloth: '#8a6a4a', stripe: '#7f1d1d', load: 'sacks' });
    bloom(c, ['#f472b6', '#fde047', '#ffffff']);
  },
  backdrop: (c) => {
    peaks(c, 10, 40, 62, -14, (f, i) => {
      const h = 12 + hash(i, 5) * 8;
      const w = 6 + hash(i, 6) * 6;
      f.box('#d98a4a', 0, h / 2, 0, w, h, w * 0.7, { b: 0.08 });
      f.box('#c97a3e', 0, h * 0.35, 0, w * 1.12, h * 0.12, w * 0.8, { b: 0.2 });
      f.box('#e8a060', 0, h + 0.3, 0, w * 0.96, 0.6, w * 0.66, { b: 0.3 });
    });
    ring(c, 14, 20, 34, (i, x, z) => c.far.at(x, -9, z, hash(i, 2) * 6, 1, () => c.far.ball('#e8bb76', 0, 0, 0, 5 + hash(i, 3) * 3, 2.5, 4, { seg: 12 })));
  },
};

// ================================================================ 1d. FROZEN TUNDRA
const FROZEN: WorldStyle = {
  tiles: [capTile('#8aa3bd', '#f4f9ff', { drip: true }), capTile('#8aa3bd', '#e8f2fc'), iceTile('#cfeaff'), stoneTile('#a9bfd3', '#98aec4', { n: 3 })],
  pick: (x, z) => {
    const n = patch(x, z, 5);
    if (n < 0.25) return 2;
    if (n > 0.72) return 3;
    return hash(x, z) > 0.5 ? 0 : 1;
  },
  land: capTile('#8aa3bd', '#f4f9ff', { drip: true }),
  land2: stoneTile('#a9bfd3', '#98aec4'),
  boulder: (k) => {
    k.box('#a9bfd3', 0, 0.22, 0, 0.86, 0.44, 0.86, { b: 0.22 });
    k.box('#ffffff', 0, 0.46, 0, 0.8, 0.08, 0.8, { b: 0.45 });
  },
  raised: 0.16,
  cliff: ['#8aa3bd', '#6f88a6'],
  under: 'ice',
  reach: 4,
  wobble: 1.3,
  lake: { deep: '#7fb6d9', shallow: '#cdeaff', fall: '#e0f4ff', bed: '#9bc0dd', opacity: 0.95 },
  wall: wallSet({ body: '#b9dcf5', cap: '#ffffff', post: '#9cc8ea', look: 'brick', mat: 'gloss', capMat: 'clay', drip: true }),
  life: [{ kind: 'bird', count: 5, colors: ['#1e293b'], r: [11, 18], y: [4, 8] }],
  dress: (c) => {
    const { k } = c;
    const cs = c.take(2, 4, { size: 2, back: true });
    if (cs) k.at(cs.x + 0.5, cs.top, cs.z + 0.5, Math.atan2(cs.x, cs.z) + Math.PI, 1.05, () => P.castle(k, { wall: '#cfe4f5', roof: '#38bdf8', banner: '#0c4a6e', door: '#bae6fd', burnt: c.hurt(900) }));
    scatter(c, 16, 2, 7, (i) => (c.hurt(i) && i % 3 === 0 ? P.stump(k, '#6b4a2b', '#f4f9ff') : P.pine(k, { leaf: tone('#2f6a63', (i % 3) * 0.03), snow: true, burnt: c.hurt(i), nest: nestState(c, i) })), { scale: [0.8, 1.3] });
    scatter(c, 2, 2, 5, () => P.igloo(k));
    scatter(c, 6, 1, 6, () => P.rock(k, '#a9bfd3'));
    scatter(c, 4, 1, 5, () => {
      k.ball('#ffffff', 0, 0.22, 0, 0.24, 0.22, 0.24, { seg: 10 });
      k.ball('#ffffff', 0, 0.55, 0, 0.17, 0.16, 0.17, { seg: 10 });
      k.ball('#ffffff', 0, 0.8, 0, 0.12, 0.12, 0.12, { seg: 10 });
      k.cone('#f97316', 0, 0.8, 0.14, 0.03, 0.12, { rx: Math.PI / 2, seg: 6 });
      k.torus('#dc2626', 0, 0.68, 0, 0.13, 0.03, { rx: Math.PI / 2, seg: 10 });
    });
    sprinkle(c, 20, () => P.pebbles(k, '#cfe4f5', 2));
    ransack(c, { cloth: '#7c5a3a', stripe: '#1e3a8a', load: 'logs' });
    bloom(c, ['#38bdf8', '#ffffff', '#f0abfc']);
  },
  backdrop: (c) => {
    cloudSea(c, '#f4f9ff', -11, 30);
    peaks(c, 12, 26, 48, -7, (f, i) => {
      const h = 5 + hash(i, 5) * 7;
      f.cone('#e6f4ff', 0, h / 2, 0, 3 + hash(i, 6) * 2, h, { seg: 6, flat: true });
      f.cone('#bfe0f7', 1.2, h * 0.3, 0.8, 1.8, h * 0.6, { seg: 5, flat: true });
    });
  },
};

// ================================================================ 1e. VOLCANO CORE
const VOLCANO: WorldStyle = {
  tiles: [stoneTile('#5e3a2e', '#4e3026', { n: 4 }), stoneTile('#563428', '#472a22', { n: 3 }), stoneTile('#6a4536', '#5a3a2e', { n: 5 }), lavaTile('#4a2a22', '#a8461e', 2, 0)],
  pick: (x, z) => {
    const n = patch(x, z, 6);
    if (n > 0.8 && hash(x, z, 3) < 0.4) return 3;
    if (n < 0.3) return 2;
    return hash(x, z) > 0.5 ? 0 : 1;
  },
  land: lavaTile('#3a2420', '#ff5a10', 1),
  land2: stoneTile('#2a1d1a', '#1c1412'),
  boulder: (k, v) => {
    k.cone('#1c1412', 0, 0.45, 0, 0.35, 0.9 + v * 0.6, { seg: 5, flat: true, mat: 'gloss' });
    k.rock('#2a1d1a', 0.2, 0.1, 0.15, 0.25, 0.15, 0.2);
  },
  raised: 0.18,
  cliff: ['#3a2420', '#241614'],
  under: 'rock',
  reach: 3.8,
  wobble: 1.5,
  lake: { deep: '#ff4a0a', shallow: '#ffb020', fall: '#ff8a1a', bed: '#2a1612', glow: 1.2, opacity: 1 },
  wall: wallSet({ body: '#2a1d1a', cap: '#1c1412', post: '#1c1412', knob: '#ff6a1a', knobMat: 'glow', look: 'stone', mat: 'gloss', extra: (k, _n, v) => v > 0.6 && k.box('#ff6a1a', 0, 0.3, 0.405, 0.4, 0.03, 0.01, { mat: 'glow', glow: 2, rz: v, b: 0.1 }) }),
  life: [{ kind: 'spark', count: 24, colors: ['#ffb020', '#ff6a1a'], r: [8.5, 14], y: [-0.5, 2.5], speed: 1.2 }],
  dress: (c) => {
    const { k } = c;
    const cs = c.take(2, 4, { size: 2, back: true });
    if (cs) k.at(cs.x + 0.5, cs.top, cs.z + 0.5, Math.atan2(cs.x, cs.z) + Math.PI, 1.05, () => P.castle(k, { wall: '#2a1d1a', roof: '#dc2626', banner: '#ff6a1a', door: '#ff8a1a', burnt: c.hurt(900) }));
    scatter(c, 12, 1, 6, (i) => {
      k.cone('#1c1412', 0, 0.5 + (i % 3) * 0.25, 0, 0.28, 1 + (i % 3) * 0.5, { seg: 5, flat: true, mat: 'gloss' });
      k.cone('#241614', 0.25, 0.3, 0.1, 0.18, 0.6, { seg: 5, flat: true, mat: 'gloss', rz: -0.3 });
    });
    scatter(c, 6, 2, 6, () => P.deadTree(k, '#1c1412'));
    scatter(c, 5, 2, 6, (i) => P.crystalCluster(k, '#ff6a1a', '#ffb020', 0.6 + (i % 2) * 0.3, 0.8));
    scatter(c, 4, 1, 6, () => P.rock(k, '#3a2420'));
    ransack(c, { cloth: '#44403c', stripe: '#dc2626', load: 'sacks' });
    if (c.restored) scatter(c, 6, 2, 5, () => P.mushroom(k, '#f97316', 1.3, true));
  },
  backdrop: (c) => {
    const f = c.far;
    // the volcano behind, with a glowing crater and a smoke plume
    f.at(0, -14, -48, 0, 1, () => {
      f.cone('#2a1612', 0, 14, 0, 26, 30, { seg: 10, flat: true });
      f.cyl('#ff5a10', 0, 28.2, 0, 5, 5, 0.5, { seg: 12, mat: 'glow', glow: 1.6 });
      for (let i = 0; i < 5; i++) f.box('#ff5a10', Math.cos(i * 1.3) * 8, 18 - i * 2, 10 + i, 0.6, 9, 0.4, { mat: 'glow', glow: 1.5, rz: Math.cos(i) * 0.4, b: 0.1 });
      for (let i = 0; i < 7; i++) f.ball('#4a3a36', Math.sin(i * 0.7) * 3, 33 + i * 4, -i * 1.5, 4 + i * 0.8, 3 + i * 0.5, 4 + i * 0.8, { seg: 10, noAo: true });
    });
    peaks(c, 10, 30, 55, -12, (ff, i) => ff.cone('#241614', 0, 6, 0, 5 + hash(i, 4) * 4, 12 + hash(i, 5) * 8, { seg: 6, flat: true }), 0.9);
    // a lava sea far below
    f.cyl('#ff4a0a', 0, -18, 0, 100, 100, 0.4, { seg: 24, mat: 'glow', glow: 0.9 });
  },
};

// ================================================================ 2. EMERALD JUNGLE
const JUNGLE: WorldStyle = {
  tiles: [capTile('#5a4030', '#7fb85a', { tuft: '#5f9f45' }), stoneTile('#9aa58a', '#85906f', { n: 5 }), stoneTile('#b3ad93', '#a29c82', { n: 3 }), stoneTile('#7b6446', '#6a543a', { n: 6 })],
  pick: (x, z) => {
    const n = patch(x, z, 3);
    if (n * 0.7 + edgeness(x, z) * 0.4 > 0.82) return 0;
    if (patch(x, z, 12, 0.45) < 0.3) return 3;
    return hash(x, z) > 0.55 ? 2 : 1;
  },
  scorch: { tint: '#d8a872', variants: [0] },
  land: capTile('#5a4030', '#5d9e3e', { tuft: '#4f8f3a' }),
  land2: stoneTile('#8a9a7a', '#73845f'),
  boulder: (k, v) => {
    k.box('#8a9a7a', 0, 0.25, 0, 0.86, 0.5, 0.86, { b: 0.15 });
    k.box('#6fae4a', 0, 0.5, 0, 0.7, 0.06, 0.6, { b: 0.4 });
    if (v > 0.5) for (let i = 0; i < 3; i++) k.caps('#4f8f3a', -0.3 + i * 0.3, 0.25, 0.44, 0.03, 0.3, { seg: 5, mat: 'sway' });
  },
  raised: 0.2,
  cliff: ['#5a4030', '#5b6650'],
  under: 'roots',
  reach: 4.2,
  wobble: 1.5,
  lake: { deep: '#1f6f5f', shallow: '#4fb89a', fall: '#9fe8d0', bed: '#4a5a3a' },
  wall: wallSet({
    body: '#a3a894', cap: '#8e9580', post: '#8a8f7a', look: 'stone',
    extra: (k, nb, v) => {
      if (v > 0.45) return;
      const along = nb.e || nb.w;
      for (let i = 0; i < 3; i++) k.caps('#3f7f32', along ? -0.3 + i * 0.3 : 0.42, 0.55, along ? 0.42 : -0.3 + i * 0.3, 0.035, 0.35 + (i % 2) * 0.15, { seg: 5, mat: 'sway' });
    },
  }),
  life: [
    { kind: 'butterfly', count: 10, colors: ['#22d3ee', '#fde047', '#f472b6', '#fb923c'], r: [9.5, 13], y: [0, 1.6] },
    { kind: 'bird', count: 4, colors: ['#ef4444', '#facc15', '#2563eb'], r: [11, 16], y: [3, 6] },
  ],
  dress: (c) => {
    const { k } = c;
    const id = c.take(2, 4, { size: 2, back: true });
    if (id) k.at(id.x + 0.5, id.top, id.z + 0.5, Math.atan2(id.x, id.z) + Math.PI, 1.2, () => P.idol(k, '#9aa68a', '#5d9e3e'));
    scatter(c, 12, 2, 7, (i) => (c.hurt(i) ? (i % 2 ? P.stump(k) : P.logs(k)) : P.palm(k, { leaf: tone('#3f8f3a', (i % 3) * 0.04), lean: 0.15 + (i % 3) * 0.1, coco: i % 2 === 0 })), { scale: [0.9, 1.35] });
    scatter(c, 6, 3, 7, (i) => (c.hurt(40 + i) ? P.stump(k) : P.roundTree(k, { leaf: '#2f7f3a', trunk: '#5a4030', nest: nestState(c, i) })), { scale: [1.1, 1.5] });
    scatter(c, 12, 1, 5, (i) => P.fern(k, tone('#4f9a3c', (i % 3) * 0.04), 1.1 + (i % 2) * 0.4));
    scatter(c, 3, 2, 5, () => P.rafflesia(k));
    scatter(c, 6, 1, 5, () => P.bush(k, '#3f8f3a', 1, '#f472b6'));
    sprinkle(c, 40, () => P.tuft(k, '#4f8f3a', 1.3));
    sprinkle(c, 16, (i) => P.flower(k, i % 2 ? '#f472b6' : '#fde047', 1.2));
    ransack(c, { cloth: '#6b5a3a', stripe: '#a16207', load: 'logs', extra: (kk) => P.logs(kk) });
    bloom(c, ['#f472b6', '#fde047', '#fb923c']);
  },
  backdrop: (c) => {
    const f = c.far;
    // a stepped pyramid in the haze
    f.at(0, -16, -42, 0, 1, () => {
      for (let i = 0; i < 6; i++) f.box(tone('#6f7c62', i * 0.02), 0, 2 + i * 3.5, 0, 28 - i * 4.4, 3.5, 28 - i * 4.4, { b: 0.05 });
      f.box('#4f5a44', 0, 23, 0, 3, 3, 3, { b: 0.1 });
      f.box('#2f3a28', 0, 11, 14.1, 3, 14, 0.2, { b: 0.1 });
    });
    ring(c, 18, 24, 48, (i, x, z) => c.far.at(x, -12 + hash(i, 2) * 4, z, hash(i, 3) * 6, 2.2 + hash(i, 4) * 1.5, () => (i % 3 ? P.roundTree(f, { leaf: '#1f6f3a', trunk: '#4a3020' }) : P.palm(f, { leaf: '#2f7f3a' }))));
    f.cyl('#1f5a35', 0, -13, 0, 90, 90, 0.5, { seg: 24 });
  },
};

// ================================================================ 4. CRYSTAL CAVERNS
const CRYSTAL: WorldStyle = {
  tiles: [stoneTile('#5d5890', '#514c80', { n: 4 }), stoneTile('#555088', '#4a4578', { n: 3 }), (k, v) => {
    stoneTile('#4f4a7a', '#433e6b', { n: 2 })(k, v);
    k.box('#8fb8d8', 0, 0.002, 0, 0.7, 0.004, 0.04, { ry: v * 3, b: 0.1 });
    k.box('#8fb8d8', 0.15, 0.002, 0.1, 0.35, 0.004, 0.03, { ry: v * 3 + 1.1, b: 0.1 });
  }, stoneTile('#6b5aa8', '#5d4d98', { n: 2, mat: 'gloss' })],
  pick: (x, z) => {
    const n = patch(x, z, 7);
    if (n > 0.78) return 3;
    if (hash(x, z, 4) < 0.05) return 2;
    return hash(x, z) > 0.5 ? 0 : 1;
  },
  land: stoneTile('#3d3868', '#332e5a', { n: 4 }),
  land2: stoneTile('#4f4a7a', '#433e6b'),
  boulder: (k, v) => (v > 0.5 ? P.crystalCluster(k, '#67e8f9', '#a78bfa', 0.55, 0.5) : P.rock(k, '#3d3868')),
  raised: 0.22,
  cliff: ['#3d3868', '#2b2550'],
  under: 'crystal',
  reach: 3.8,
  wobble: 1.3,
  rays: { color: '#a5f3fc', count: 5, strength: 0.08 },
  wall: wallSet({ body: '#4a4470', cap: '#5a5288', post: '#3d3868', look: 'stone', extra: (k, _n, v) => v > 0.55 && k.at(0, 0.9, 0, v * 6, 0.35, () => P.crystalCluster(k, v > 0.8 ? '#f0abfc' : '#67e8f9', '#a78bfa', 1, 0.7)) }),
  life: [{ kind: 'wisp', count: 20, colors: ['#67e8f9', '#f0abfc', '#a5b4fc'], r: [9, 15], y: [0, 3] }],
  dress: (c) => {
    const { k } = c;
    scatter(c, 7, 2, 6, (i) => P.crystalCluster(k, i % 2 ? '#67e8f9' : '#f0abfc', i % 2 ? '#a78bfa' : '#67e8f9', 1.3 + (i % 3) * 0.4, 0.6, c.hurt(i)), { scale: [0.9, 1.3] });
    scatter(c, 10, 1, 5, (i) => P.crystalCluster(k, '#67e8f9', '#a78bfa', 0.5, 0.5, c.hurt(30 + i)));
    scatter(c, 10, 1, 5, (i) => P.mushroom(k, ['#22d3ee', '#a78bfa', '#f0abfc'][i % 3] as string, 1.2 + (i % 3) * 0.4, true));
    scatter(c, 6, 2, 6, (i) => k.cone('#3d3868', 0, 0.6 + (i % 2) * 0.3, 0, 0.3, 1.2 + (i % 2) * 0.6, { seg: 6, flat: true }));
    scatter(c, 3, 2, 5, () => {
      k.dome('#3d3868', 0, 0, 0, 0.5, 0.45, 0.5, { seg: 10, flat: true });
      k.gem('#f0abfc', 0, 0.2, 0.25, 0.25, 0.22, 0.12, { mat: 'glow', glow: 1.3 });
    });
    // rails for the mine carts
    scatter(c, 2, 2, 4, () => {
      for (const s of [-0.22, 0.22]) k.box('#6b6b7b', 0, 0.04, s, 2, 0.05, 0.05, { mat: 'metal', b: 0.2 });
      for (let i = 0; i < 5; i++) k.box('#5a4030', -0.8 + i * 0.4, 0.015, 0, 0.12, 0.03, 0.62, { b: 0.2 });
    }, { size: 2 });
    sprinkle(c, 20, () => P.pebbles(k, '#4f4a7a'));
    ransack(c, { cloth: '#5a4a3a', stripe: '#facc15', load: 'crystals', extra: (kk) => P.lanternPost(kk, '#3a3028', '#fde68a', 0.9) });
    if (c.ruin > 0) scatter(c, Math.round(c.ruin * 3), 2, 5, () => P.cart(k, '#6b6b7b', 'crystals'));
    bloom(c, ['#67e8f9', '#f0abfc'], 0);
    if (c.restored) scatter(c, 6, 2, 5, () => P.crystalCluster(k, '#f0abfc', '#67e8f9', 1.1, 0.9));
  },
  backdrop: (c) => {
    const f = c.far;
    // the cave: a ceiling of stalactites over everything, walls glowing with veins
    ring(c, 30, 20, 60, (i, x, z) => f.cone(tone('#2b2550', hash(i, 3) * 0.05), x, 18, z, 3 + hash(i, 4) * 3, 10 + hash(i, 5) * 8, { seg: 6, rx: Math.PI, flat: true }));
    ring(c, 14, 26, 50, (i, x, z) => f.at(x, -14, z, hash(i, 2) * 6, 2 + hash(i, 5), () => {
      f.cone('#2b2550', 0, 6, 0, 3, 14 + hash(i, 6) * 8, { seg: 6, flat: true });
      P.crystalCluster(f, i % 2 ? '#67e8f9' : '#f0abfc', '#a78bfa', 2.5, 0.9);
    }), 0.3);
    f.cyl('#1b1740', 0, -14, 0, 90, 90, 0.4, { seg: 24 });
  },
};

// ================================================================ 5. METRO CITY
const CITY: WorldStyle = {
  tiles: [flagTile('#c3c8d2', '#b7bcc7', 4), flagTile('#b2b8c4', '#a6acb9', 4), capTile('#6b5a48', '#8cc860'), stoneTile('#7a8296', '#6e7689', { n: 0 })],
  pick: (x, z) => {
    if (patch(x, z, 4, 0.35) > 0.78 && edgeness(x, z) > 0.5) return 2;
    if (x === 0 || z === 0) return 3;
    return (x + z) % 2 === 0 ? 0 : 1;
  },
  scorch: { tint: '#d8a872', variants: [2] },
  land: stoneTile('#8a92a6', '#7f879b', { n: 0 }),
  land2: capTile('#6b5a48', '#86c25a', { tuft: '#6aa84f' }),
  boulder: (k) => P.planterTree(k, '#c9b89a', '#5aa33f'),
  raised: 0.08,
  cliff: ['#9aa2b2', '#6b7386'],
  under: 'girder',
  reach: 3.5,
  wobble: 0.6,
  rimWall: (k, o) => {
    if (o.post) {
      k.cyl('#facc15', 0, 0.18, 0, 0.07, 0.08, 0.36, { seg: 10, mat: 'gloss' });
      k.cyl('#1f2937', 0, 0.26, 0, 0.082, 0.082, 0.06, { seg: 10 });
    }
  },
  wall: wallSet({
    body: '#d9dde4', cap: '#c3c8d2', look: 'plain',
    extra: (k, nb) => {
      const along = nb.e || nb.w || !(nb.n || nb.s);
      for (let i = 0; i < 4; i++) {
        const t = -0.36 + i * 0.24;
        for (const s of [-1, 1]) k.box(i % 2 ? '#1f2937' : '#facc15', along ? t : s * 0.405, 0.45, along ? s * 0.405 : t, along ? 0.2 : 0.01, 0.2, along ? 0.01 : 0.2, { b: 0.2, rz: along ? 0.5 : 0, rx: along ? 0 : 0.5 });
      }
    },
  }),
  life: [{ kind: 'pigeon', count: 8, colors: ['#94a3b8', '#cbd5e1', '#64748b'], r: [10, 15], y: [1, 4] }],
  dress: (c) => {
    const { k } = c;
    scatter(c, 12, 3, 6, (i) => P.building(k, ['#f4d3b0', '#c7d7ee', '#e8b4a0', '#d7e3c7', '#f5e6a8'][i % 5] as string, '#475569', 2 + (i % 4), '#fde68a', i), { jitter: 0.02, scale: [1, 1] });
    scatter(c, 6, 1, 3, () => P.lampPost(k, '#334155', '#fef3c7', 1.5));
    scatter(c, 6, 1, 4, () => P.planterTree(k, '#c9b89a', '#5aa33f'));
    scatter(c, 4, 1, 3, () => P.bench(k, '#a8743f'));
    scatter(c, 3, 1, 3, () => P.hydrant(k));
    scatter(c, 5, 1, 4, (i) => (c.hurt(i) ? P.roundTree(k, { leaf: '#000', burnt: true }) : P.roundTree(k, { leaf: '#5aa33f', nest: nestState(c, i) })));
    if (c.ruin > 0) {
      scatter(c, Math.round(2 + c.ruin * 6), 1, 4, () => P.cone(k));
      scatter(c, Math.round(c.ruin * 2), 2, 4, () => {
        // a toy bulldozer
        k.block('#facc15', 0, 0.15, 0, 0.8, 0.35, 0.5, { b: 0.15 });
        k.block('#facc15', -0.1, 0.5, 0, 0.4, 0.35, 0.45, { b: 0.15 });
        k.box('#1f2937', -0.1, 0.7, 0, 0.36, 0.2, 0.42, { b: 0.2 });
        k.box('#9ca3af', 0.55, 0.2, 0, 0.1, 0.35, 0.6, { b: 0.2, mat: 'metal' });
        for (const s of [-0.28, 0.28]) k.box('#1f2937', 0, 0.1, s, 0.85, 0.2, 0.12, { b: 0.4 });
      });
      scatter(c, Math.round(c.ruin * 2), 2, 4, () => {
        for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) k.cyl('#9ca3af', x, 0.9, z, 0.03, 0.03, 1.8, { seg: 5, mat: 'metal' });
        for (const y of [0.6, 1.2, 1.75]) k.box('#a8743f', 0, y, 0, 1.0, 0.05, 1.0, { b: 0.3 });
      });
    }
    ransack(c, { cloth: '#f97316', stripe: '#1f2937', load: 'sacks', noFire: true, wood: '#a8743f' });
    bloom(c, ['#f472b6', '#fde047', '#60a5fa']);
  },
  backdrop: (c) => {
    const f = c.far;
    // the skyline, and streets far below
    ring(c, 40, 24, 60, (i, x, z) => {
      const h = 8 + hash(i, 3) * 22;
      const w = 3 + hash(i, 4) * 3;
      const col = ['#8fa3c0', '#a7b5cc', '#7a8aa8', '#b8c4d8'][i % 4] as string;
      f.at(x, -16, z, hash(i, 5) * 6, 1, () => {
        f.box(col, 0, h / 2, 0, w, h, w, { b: 0.03 });
        f.box(tone(col, -0.08), 0, h + 0.4, 0, w * 0.6, 0.8, w * 0.6, { b: 0.1 });
        for (let j = 0; j < Math.floor(h / 3); j++) if (hash(i, j) > 0.4) f.box('#fde68a', 0, 2 + j * 3, w / 2 + 0.05, w * 0.7, 0.6, 0.05, { mat: 'glow', glow: 0.9, b: 0.1 });
      });
    });
    f.cyl('#4b5568', 0, -16, 0, 90, 90, 0.4, { seg: 24 });
  },
};

// ================================================================ 6. CANDY KINGDOM
const CANDY: WorldStyle = {
  tiles: [capTile('#e8b27a', '#fbc6de', { drip: true, speck: '#ffffff' }), capTile('#e8b27a', '#b9f0dc', { drip: true, speck: '#ffffff' }), (k, v) => {
    k.box('#f6dcae', 0, -0.25, 0, 0.94, 0.5, 0.94, { b: 0.08 });
    for (let i = 0; i < 3; i++) k.box('#ebc48c', -0.3 + i * 0.3, 0.001, 0, 0.03, 0.004, 0.85, { b: 0.1 });
    for (let i = 0; i < 3; i++) k.box('#ebc48c', 0, 0.001, -0.3 + i * 0.3, 0.85, 0.004, 0.03, { b: 0.1 });
    void v;
  }, capTile('#e8b27a', '#fde7b0', { drip: true, speck: '#f472b6' })],
  pick: (x, z) => {
    const n = patch(x, z, 2, 0.3);
    if (n < 0.18) return 2;
    if (n > 0.72) return 3;
    return hash(x, z) > 0.5 ? 0 : 1;
  },
  scorch: { tint: '#d8a872', variants: [0, 1, 3] },
  land: capTile('#c98a5a', '#f9b4d4', { drip: true, speck: '#ffffff' }),
  land2: capTile('#c98a5a', '#a7ecd2', { drip: true, speck: '#ffffff' }),
  boulder: (k, v) => P.gumdrop(k, ['#f472b6', '#34d399', '#facc15', '#a78bfa'][Math.floor(v * 4)] as string, 1.3),
  raised: 0.16,
  cliff: ['#c98a5a', '#8a5a3a'],
  under: 'candy',
  reach: 4,
  wobble: 1.3,
  lake: { deep: '#6b3a1f', shallow: '#8a4f2a', fall: '#7a4422', bed: '#5a3018', opacity: 1 },
  wall: wallSet({ body: '#f2c98a', cap: '#ffffff', post: '#e8b27a', knob: '#e11d48', knobMat: 'gloss', look: 'brick', drip: true, extra: (k, _n, v) => {
    for (let i = 0; i < 5; i++) k.box(['#f472b6', '#60a5fa', '#facc15', '#34d399'][i % 4] as string, (hash(i, Math.floor(v * 99)) - 0.5) * 0.7, 0.97, (hash(i, 3, Math.floor(v * 99)) - 0.5) * 0.7, 0.08, 0.02, 0.025, { ry: i, b: 0.4, noAo: true });
  } }),
  life: [{ kind: 'butterfly', count: 10, colors: ['#f472b6', '#a78bfa', '#5eead4', '#fde047'], r: [9.5, 13], y: [0, 1.5] }],
  dress: (c) => {
    const { k } = c;
    const cs = c.take(2, 4, { size: 2, back: true });
    if (cs) k.at(cs.x + 0.5, cs.top, cs.z + 0.5, Math.atan2(cs.x, cs.z) + Math.PI, 1.05, () => P.castle(k, { wall: '#fde7f3', roof: '#a78bfa', banner: '#f472b6', door: '#fde68a', burnt: c.hurt(900) }));
    scatter(c, 3, 2, 5, () => P.cupcakeHouse(k, '#f9a8d4', '#ffffff'));
    scatter(c, 9, 2, 7, (i) => P.lollipop(k, ['#f472b6', '#a78bfa', '#facc15', '#34d399'][i % 4] as string, 0.9 + (i % 3) * 0.2));
    scatter(c, 8, 1, 6, (i) => P.candyCane(k, 0.9, c.hurt(i)));
    scatter(c, 10, 1, 5, (i) => P.gumdrop(k, ['#f472b6', '#34d399', '#facc15', '#a78bfa', '#60a5fa'][i % 5] as string, 1 + (i % 2) * 0.4));
    scatter(c, 3, 2, 5, () => P.donut(k, '#e8a860', '#f9a8d4'));
    scatter(c, 5, 2, 6, (i) => P.roundTree(k, { leaf: ['#f9a8d4', '#c4b5fd', '#a7f3d0'][i % 3] as string, trunk: '#fafafa', burnt: c.hurt(50 + i), nest: nestState(c, i) }));
    sprinkle(c, 30, (i) => k.box(['#f472b6', '#60a5fa', '#facc15', '#34d399'][i % 4] as string, 0, 0.02, 0, 0.1, 0.03, 0.03, { b: 0.4, noAo: true }));
    ransack(c, { cloth: '#8a6a5a', stripe: '#f472b6', load: 'sacks' });
    bloom(c, ['#f472b6', '#fde047', '#a78bfa', '#5eead4']);
  },
  backdrop: (c) => {
    peaks(c, 10, 34, 56, -14, (f, i) => {
      const h = 10 + hash(i, 5) * 10;
      f.cone(['#f9a8d4', '#c4b5fd', '#a7f3d0'][i % 3] as string, 0, h / 2, 0, 6 + hash(i, 6) * 3, h, { seg: 12 });
      f.cone('#ffffff', 0, h * 0.82, 0, 2.6, h * 0.36, { seg: 12 });
    });
    cloudSea(c, '#fbcfe8', -12, 32);
    ring(c, 8, 45, 70, (i, x, z) => c.far.at(x, 8 + hash(i, 6) * 12, z, 0, 1, () => cloud(c.far, '#fde7f3', 3 + hash(i, 8) * 2, i)));
  },
};

// ================================================================ 7. HAUNTED HOLLOW
const HAUNTED: WorldStyle = {
  tiles: [capTile('#4a3e34', '#7a7a62', { tuft: '#64644c' }), stoneTile('#8a857c', '#7a756c', { n: 4 }), stoneTile('#6a5c4e', '#5a4e42', { n: 5 }), capTile('#4a3e34', '#6e6e58')],
  pick: (x, z) => {
    const n = patch(x, z, 5);
    if (n < 0.32) return 1;
    if (n > 0.7) return 2;
    return hash(x, z) > 0.5 ? 0 : 3;
  },
  land: capTile('#4a3e34', '#66664e', { tuft: '#55553e' }),
  land2: stoneTile('#4a3e34', '#3e342c'),
  boulder: (k, v) => P.tombstone(k, '#7a766e', Math.floor(v * 10)),
  raised: 0.2,
  cliff: ['#3a302a', '#2a2420'],
  under: 'roots',
  reach: 4,
  wobble: 1.6,
  lake: { deep: '#1a2a1a', shallow: '#3a5a2a', fall: '#6a8a4a', bed: '#2a2420', glow: 0.15 },
  wall: wallSet({
    body: '#5e554c', cap: '#4a433c', post: '#4a433c', look: 'brick',
    extra: (k, nb) => {
      const along = nb.e || nb.w || !(nb.n || nb.s);
      for (let i = 0; i < 4; i++) {
        const t = -0.36 + i * 0.24;
        k.cyl('#1f1f24', along ? t : 0, 1.05, along ? 0 : t, 0.018, 0.018, 0.34, { seg: 4, mat: 'metal' });
        k.cone('#1f1f24', along ? t : 0, 1.26, along ? 0 : t, 0.035, 0.08, { seg: 4, mat: 'metal' });
      }
    },
  }),
  life: [
    { kind: 'bat', count: 8, colors: ['#1f1f24'], r: [10, 16], y: [2, 6], speed: 1.4 },
    { kind: 'wisp', count: 14, colors: ['#bef264', '#a7f3d0'], r: [9.5, 14], y: [0, 2] },
  ],
  dress: (c) => {
    const { k } = c;
    const cs = c.take(3, 5, { size: 2, back: true });
    if (cs) k.at(cs.x + 0.5, cs.top, cs.z + 0.5, Math.atan2(cs.x, cs.z) + Math.PI, 1.05, () => P.castle(k, { wall: '#5e554c', roof: '#3f6212', banner: '#65a30d', door: c.restored ? '#ffb347' : '#a3e635' }));
    scatter(c, 12, 2, 7, (i) => P.deadTree(k, i % 2 ? '#3a302a' : '#2a2420'), { scale: [1, 1.6] });
    scatter(c, 14, 1, 5, (i) => {
      P.tombstone(k, tone('#7a766e', (i % 3) * 0.04).getStyle(), i);
      if (c.hurt(i)) k.box('#2a2018', 0, 0.02, 0.35, 0.36, 0.04, 0.5, { b: 0.4 });
    });
    scatter(c, 8, 1, 5, () => P.pumpkin(k, '#f97316', true));
    scatter(c, 4, 2, 5, (i) => P.fence(k, '#1f1f24', 1.6, c.hurt(80 + i)));
    scatter(c, 4, 2, 5, () => P.lanternPost(k, '#1f1f24', c.restored ? '#ffb347' : '#a3e635', 1.2));
    sprinkle(c, 30, () => P.tuft(k, '#5a5a3a', 1.2));
    ransack(c, { cloth: '#44403c', stripe: '#65a30d', load: 'sacks', extra: (kk) => { kk.box('#5a4838', 0, 0.02, 0, 0.5, 0.04, 0.8, { b: 0.4 }); kk.cyl('#6b4423', 0.3, 0.4, 0, 0.02, 0.02, 0.8, { seg: 5, rz: 0.4 }); } });
    bloom(c, ['#ffb347', '#fde68a', '#fb923c']);
  },
  backdrop: (c) => {
    const f = c.far;
    f.at(12, -10, -40, -0.3, 1.5, () => {
      f.box('#2a2430', 0, 6, 0, 8, 12, 6, { b: 0.05 });
      f.box('#231f28', -3, 14, 0, 3, 8, 3, { b: 0.05, rz: 0.06 });
      f.cone('#1a1620', -3, 20, 0, 2.6, 5, { seg: 4 });
      f.cone('#1a1620', 1.5, 14, 0, 5, 5, { seg: 4 });
      for (let i = 0; i < 6; i++) f.box(hash(i, 2) > 0.4 ? '#d9f99d' : '#1a1620', -2.5 + (i % 3) * 2.5, 4 + Math.floor(i / 3) * 4, 3.05, 1, 1.4, 0.1, { mat: hash(i, 2) > 0.4 ? 'glow' : 'clay', glow: 1.2, b: 0.1 });
    });
    ring(c, 16, 24, 50, (i, x, z) => c.far.at(x, -12 + hash(i, 3) * 5, z, hash(i, 4) * 6, 3 + hash(i, 5) * 2, () => P.deadTree(f, '#1a1620')));
    cloudSea(c, '#2b3350', -12, 24);
  },
};

// ================================================================ 8. SKY ISLANDS
const SKY: WorldStyle = {
  tiles: [capTile('#eef4fb', '#b0e29a', { tuft: '#8fcf7a' }), capTile('#eef4fb', '#a4d98c'), stoneTile('#f4f7fb', '#e2e8f0', { n: 2 }), plankTile('#d9a86a', '#9a6a3a')],
  pick: (x, z) => {
    const n = patch(x, z, 3);
    if (n < 0.27) return 2;
    if (n > 0.76) return 3;
    return hash(x, z) > 0.5 ? 0 : 1;
  },
  scorch: { tint: '#d8a872', variants: [0, 1] },
  land: capTile('#eef4fb', '#a4d98c', { tuft: '#8fcf7a' }),
  land2: stoneTile('#f4f7fb', '#e2e8f0'),
  boulder: (k) => {
    k.box('#f8fafc', 0, 0.25, 0, 0.86, 0.5, 0.86, { b: 0.2 });
    k.box('#fbbf24', 0, 0.5, 0, 0.88, 0.05, 0.88, { b: 0.4, mat: 'gloss' });
  },
  raised: 0.1,
  cliff: ['#eef4fb', '#d7e3f0'],
  under: 'cloud',
  reach: 3.8,
  wobble: 1.6,
  lake: { deep: '#38bdf8', shallow: '#a5f3fc', fall: '#e0f7ff', bed: '#cbd5e1' },
  wall: wallSet({ body: '#f8fafc', cap: '#e2e8f0', post: '#f1f5f9', knob: '#fbbf24', knobMat: 'gloss', look: 'plain', extra: (k, nb) => {
    const along = nb.e || nb.w || !(nb.n || nb.s);
    for (const s of [-1, 1]) k.box('#fbbf24', along ? 0 : s * 0.405, 0.6, along ? s * 0.405 : 0, along ? 0.9 : 0.01, 0.06, along ? 0.01 : 0.9, { b: 0.3, mat: 'gloss' });
  } }),
  life: [{ kind: 'bird', count: 9, colors: ['#ffffff', '#fef3c7'], r: [9.5, 18], y: [0, 6] }],
  dress: (c) => {
    const { k } = c;
    for (let i = 0; i < 2; i++) {
      const wm = c.take(2, 5);
      if (!wm) break;
      const a = Math.atan2(wm.x, wm.z) + Math.PI;
      k.at(wm.x, wm.top, wm.z, a, 0.9, () => P.windmillBody(k, '#f8fafc', '#38bdf8'));
      if (!c.hurt(500 + i)) c.anims.push({ pos: [wm.x + Math.sin(a) * 0.5, wm.top + 1.3, wm.z + Math.cos(a) * 0.5], rot: [0, a, 0], axis: 'z', speed: -1.8, draw: (kk) => P.windmillRotor(kk, '#fef3c7', '#0369a1') });
    }
    for (let i = 0; i < (c.low ? 2 : 4); i++) {
      const a = (i / 4) * Math.PI * 2 + 0.6;
      const r = GRID + 5 + (i % 2) * 3;
      c.anims.push({ pos: [Math.cos(a) * r, 1.5 + (i % 2) * 2, Math.sin(a) * r], bob: 0.5, axis: 'y', speed: 0.1, draw: (kk) => P.balloon(kk, ['#f472b6', '#fbbf24', '#38bdf8', '#34d399'][i % 4] as string, '#ffffff') });
    }
    // the rainbow arch at the back
    const rb = c.take(3, 5, { size: 2, back: true });
    if (rb)
      k.at(rb.x + 0.5, rb.top, rb.z + 0.5, Math.atan2(rb.x, rb.z), 1, () => {
        ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'].forEach((col, j) => k.torus(col, 0, 0, 0, 1.5 - j * 0.12, 0.065, { arc: Math.PI, seg: 20, mat: 'gloss' }));
        cloud(k, '#ffffff', 0.35, 1);
      });
    scatter(c, 10, 2, 7, (i) => (c.hurt(i) ? P.stump(k) : P.roundTree(k, { leaf: tone('#6cc04a', (i % 3) * 0.03), fruit: i % 2 ? '#f472b6' : undefined, nest: nestState(c, i) })));
    scatter(c, 4, 2, 5, (i) => P.birdhouse(k, ['#f472b6', '#38bdf8', '#fbbf24'][i % 3] as string, '#f8fafc'));
    scatter(c, 8, 1, 5, () => P.bush(k, '#7cc45a', 0.9, '#f9a8d4'));
    sprinkle(c, 30, (i) => P.flower(k, i % 2 ? '#ffffff' : '#fde047', 1.2));
    ransack(c, { cloth: '#7c5a3a', stripe: '#0369a1', load: 'eggs' });
    bloom(c, ['#f472b6', '#fde047', '#38bdf8', '#ffffff']);
  },
  backdrop: (c) => {
    cloudSea(c, '#ffffff', -9, 44);
    ring(c, 10, 20, 42, (i, x, z) => c.far.at(x, -4 + hash(i, 3) * 12, z, hash(i, 4) * 6, 0.7 + hash(i, 5) * 0.8, () => {
      islet(c.far, '#a4d98c', '#eef4fb', '#d7e3f0', 1, (kk) => P.roundTree(kk, { leaf: '#6cc04a' }));
      cloud(c.far, '#ffffff', 0.8, i);
    }), 0.2);
    ring(c, 10, 45, 75, (i, x, z) => c.far.at(x, 6 + hash(i, 6) * 14, z, hash(i, 7) * 6, 1, () => cloud(c.far, '#ffffff', 3 + hash(i, 8) * 2, i)));
  },
};

// ================================================================ 9. NEON GRID
const NEON: WorldStyle = {
  tiles: [panelTile('#221f52', '#22d3ee', 0.55), panelTile('#1f1c4c', '#c084fc', 0.45), panelTile('#2c287a', '#22d3ee', 1.0)],
  pick: (x, z) => ((((x + 64) % 4) === 0 && ((z + 64) % 4) === 0) ? 2 : (x + z) % 2 === 0 ? 0 : 1),
  land: panelTile('#15133a', '#a855f7', 0.9),
  land2: panelTile('#15133a', '#22d3ee', 0.7),
  boulder: (k, v) => {
    k.box('#1e1b4b', 0, 0.3, 0, 0.7, 0.6, 0.7, { b: 0.1, mat: 'gloss' });
    k.box(v > 0.5 ? '#22d3ee' : '#f0abfc', 0, 0.62, 0, 0.72, 0.03, 0.72, { mat: 'glow', glow: 2, b: 0.2 });
  },
  raised: 0.1,
  cliff: ['#15133a', '#0c0a24'],
  under: 'ring',
  reach: 3.2,
  wobble: 0.4,
  wall: wallSet({ body: '#1e1b4b', cap: '#22d3ee', look: 'glass', mat: 'gloss', capMat: 'glow' }),
  rimWall: (k, o) => {
    const [w, d] = o.along === 'x' ? [1.0, 0.12] : [0.12, 1.0];
    k.box('#f0abfc', 0, 0.28, 0, w, 0.05, d, { mat: 'glow', glow: 1.6, b: 0.2 });
    if (o.post) {
      k.box('#1e1b4b', 0, 0.2, 0, 0.18, 0.4, 0.18, { b: 0.2, mat: 'gloss' });
      k.box('#22d3ee', 0, 0.42, 0, 0.2, 0.04, 0.2, { mat: 'glow', glow: 2, b: 0.2 });
    }
  },
  life: [{ kind: 'spark', count: 26, colors: ['#22d3ee', '#f0abfc'], r: [8.5, 14], y: [-1, 2], speed: 0.9 }],
  dress: (c) => {
    const { k } = c;
    scatter(c, 8, 2, 6, (i) => P.neonPalm(k, i % 2 ? '#22d3ee' : '#f0abfc', i % 2 ? '#f0abfc' : '#22d3ee'));
    scatter(c, 3, 2, 5, (i) => P.pyramidHolo(k, i % 2 ? '#22d3ee' : '#f472b6', 1.3), { size: 2 });
    scatter(c, 4, 1, 4, (i) => P.speaker(k, '#15133a', i % 2 ? '#22d3ee' : '#f472b6'));
    scatter(c, 6, 2, 6, (i) => {
      k.box('#0f0d2a', 0, 1.2, 0, 0.2, 2.4, 0.2, { b: 0.2, mat: 'gloss' });
      for (const y of [0.6, 1.4, 2.2]) k.torus(i % 2 ? '#22d3ee' : '#f472b6', 0, y, 0, 0.3, 0.035, { rx: Math.PI / 2, mat: 'glow', glow: 2.2, seg: 16 });
    });
    if (c.ruin > 0)
      scatter(c, Math.round(1 + c.ruin * 4), 1, 4, (i) => {
        k.box('#facc15', 0, 0.35, 0, 0.9, 0.12, 0.08, { b: 0.2 });
        for (let j = 0; j < 3; j++) k.box('#1f2937', -0.3 + j * 0.3, 0.35, 0.045, 0.12, 0.125, 0.01, { rz: 0.6, b: 0.2 });
        for (const x of [-0.4, 0.4]) k.block('#9ca3af', x, 0, 0, 0.06, 0.4, 0.3, { b: 0.2, mat: 'metal' });
        if (i % 2) k.box('#ef4444', 0.35, 0.5, 0, 0.08, 0.08, 0.08, { mat: 'glow', glow: 2.5, b: 0.3 });
      });
    ransack(c, { cloth: '#1e1b4b', stripe: '#facc15', load: 'sacks', noFire: true, wood: '#374151' });
    if (c.restored) scatter(c, 4, 2, 5, () => P.pyramidHolo(k, '#a3e635', 1));
  },
  backdrop: (c) => {
    const f = c.far;
    // the striped synthwave sun and a grid floor to the horizon, far below
    f.at(0, -6, -70, 0, 1, () => {
      for (let i = 0; i < 9; i++) {
        const y = 22 - i * 2.6;
        const w = Math.sqrt(Math.max(0, 22 * 22 - Math.pow(y - 10, 2) * 1.0));
        if (w > 0) f.box(new THREE.Color('#fde047').lerp(new THREE.Color('#f472b6'), i / 8), 0, y, 0, w * 1.6, 1.8 - i * 0.12, 0.4, { mat: 'glow', glow: 1.3, b: 0.1 });
      }
    });
    f.cyl('#0c0a24', 0, -14, 0, 100, 100, 0.2, { seg: 24 });
    for (let i = -12; i <= 12; i++) {
      f.box('#a855f7', i * 7, -13.85, 0, 0.12, 0.05, 180, { mat: 'glow', glow: 1.4, b: 0.1 });
      f.box('#a855f7', 0, -13.85, i * 7, 180, 0.05, 0.12, { mat: 'glow', glow: 1.4, b: 0.1 });
    }
    ring(c, 24, 30, 55, (i, x, z) => {
      const h = 6 + hash(i, 3) * 16;
      f.at(x, -14, z, hash(i, 4) * 6, 1, () => {
        f.box('#130f33', 0, h / 2, 0, 3, h, 3, { b: 0.05 });
        f.box(i % 2 ? '#22d3ee' : '#f472b6', 0, h, 0, 3.05, 0.15, 3.05, { mat: 'glow', glow: 1.8, b: 0.2 });
      });
    });
    // the glowing ring under the platform
    c.k.torus('#22d3ee', 0, -2.6, 0, GRID + 2.5, 0.12, { rx: Math.PI / 2, mat: 'glow', glow: 2, seg: 48 });
    c.k.torus('#f0abfc', 0, -3.4, 0, GRID + 1, 0.08, { rx: Math.PI / 2, mat: 'glow', glow: 2, seg: 48 });
  },
};

// ================================================================ 11. LUNAR BASE
const MOON: WorldStyle = {
  tiles: [stoneTile('#a3a7b0', '#8e929c', { n: 4 }), stoneTile('#979ba5', '#868a94', { n: 3 }), (k, v) => {
    stoneTile('#a3a7b0', '#8e929c', { n: 1 })(k, v);
    k.cyl('#868a94', 0.1, 0.001, -0.05, 0.26, 0.26, 0.004, { seg: 14 });
    k.torus('#b7bbc4', 0.1, 0.01, -0.05, 0.26, 0.03, { rx: Math.PI / 2, seg: 14 });
  }, plateTile('#c8ccd4', '#60a5fa')],
  pick: (x, z) => {
    if (patch(x, z, 4) > 0.8) return 3;
    if (hash(x, z, 6) < 0.1) return 2;
    return hash(x, z) > 0.5 ? 0 : 1;
  },
  land: stoneTile('#8c9099', '#7c8089', { n: 4 }),
  land2: plateTile('#b8bcc4', '#60a5fa'),
  boulder: (k) => P.rock(k, '#7c8089', 1.2),
  raised: 0.18,
  cliff: ['#7c8089', '#5a5d66'],
  under: 'rock',
  reach: 3.8,
  wobble: 1.4,
  rimWall: (k, o) => {
    if (!o.post) return;
    k.cyl('#9ca3af', 0, 0.25, 0, 0.06, 0.08, 0.5, { seg: 8, mat: 'metal' });
    k.ball('#60a5fa', 0, 0.54, 0, 0.07, 0.07, 0.07, { mat: 'glow', glow: 2, seg: 8 });
  },
  wall: wallSet({ body: '#d4d8df', cap: '#e5e7eb', post: '#9ca3af', knob: '#60a5fa', knobMat: 'glow', look: 'panel', mat: 'metal', extra: (k, nb) => {
    const along = nb.e || nb.w || !(nb.n || nb.s);
    for (const s of [-1, 1]) k.box('#60a5fa', along ? 0 : s * 0.41, 0.5, along ? s * 0.41 : 0, along ? 0.7 : 0.01, 0.05, along ? 0.01 : 0.7, { mat: 'glow', glow: 1.8, b: 0.2 });
  } }),
  life: [{ kind: 'wisp', count: 8, colors: ['#ef4444', '#60a5fa'], r: [10, 14], y: [1, 3] }],
  dress: (c) => {
    const { k } = c;
    scatter(c, 3, 2, 5, () => P.dome(k, '#d4d8df', c.restored ? '#a7f3d0' : '#93c5fd', !c.hurt(7)), { size: 2 });
    scatter(c, 2, 2, 5, () => P.dish(k, '#e5e7eb'));
    scatter(c, 2, 2, 4, () => P.rover(k, '#f8fafc'));
    scatter(c, 2, 1, 4, () => P.flag(k, '#ef4444', '#f8fafc'));
    scatter(c, 4, 2, 6, () => {
      k.cyl('#9ca3af', 0, 0.8, 0, 0.02, 0.03, 1.6, { seg: 5, mat: 'metal' });
      k.ball('#ef4444', 0, 1.65, 0, 0.06, 0.06, 0.06, { mat: 'glow', glow: 2.5, seg: 6 });
    });
    scatter(c, 10, 1, 6, (i) => P.rock(k, tone('#8c9099', (i % 3) * 0.03).getStyle(), 0.8 + (i % 3) * 0.3));
    sprinkle(c, 14, () => {
      k.cyl('#7c8089', 0, 0.001, 0, 0.3, 0.3, 0.004, { seg: 12 });
      k.torus('#9ca0a9', 0, 0.02, 0, 0.3, 0.04, { rx: Math.PI / 2, seg: 12 });
    });
    ransack(c, { cloth: '#52525b', stripe: '#ef4444', load: 'eggs', noFire: true, wood: '#6b7280', extra: (kk) => {
      kk.block('#facc15', 0, 0, 0, 0.5, 0.35, 0.5, { b: 0.15 });
      kk.cyl('#9ca3af', 0, 0.6, 0, 0.05, 0.12, 0.6, { seg: 8, mat: 'metal' });
      kk.cone('#6b7280', 0, 0.2, 0, 0.1, 0.4, { seg: 8, rx: Math.PI, mat: 'metal' });
    } });
    if (c.restored) scatter(c, 3, 2, 4, () => P.dome(k, '#d4d8df', '#86efac', true), { size: 2 });
  },
  backdrop: (c) => {
    const f = c.far;
    f.cyl('#4a4d55', 0, -14, 0, 90, 90, 0.4, { seg: 24 });
    ring(c, 22, 18, 55, (i, x, z) => f.at(x, -13.8, z, 0, 2 + hash(i, 3) * 3, () => {
      f.torus('#5a5d66', 0, 0, 0, 1, 0.25, { rx: Math.PI / 2, seg: 14 });
      f.cyl('#3f4249', 0, -0.05, 0, 0.9, 0.9, 0.1, { seg: 14 });
    }));
    peaks(c, 8, 40, 60, -14, (ff, i) => ff.cone('#5a5d66', 0, 4, 0, 6 + hash(i, 4) * 4, 8 + hash(i, 5) * 5, { seg: 7, flat: true }));
  },
};

export const MORE_STYLES: Partial<Record<ThemeId, WorldStyle>> = { NIGHT, DESERT, FROZEN, VOLCANO, JUNGLE, CRYSTAL, CITY, CANDY, HAUNTED, SKY, NEON, MOON };

