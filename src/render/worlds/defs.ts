/**
 * World styles, one per theme: tiles, island, walls, hero props, backdrop and life. See docs/worlds.md.
 */
import * as THREE from 'three';
import { GRID, type ThemeId } from '../../game/types.ts';
import { hash, noise2, tone } from './kit.ts';
import type { WorldCtx, WorldStyle } from './island.ts';
import * as P from './props.ts';
import { bloom, cloud, cloudSea, islet, nestState, ransack, ring, scatter, sprinkle } from './common.ts';
import { capTile, flagTile, glassTile, plateTile, stoneTile, wallSet } from './tiles.ts';
import { LAND as LAND_TOP } from './island.ts';
import { MORE_STYLES } from './defs2.ts';


// ================================================================ 1. GREEN VALLEY (concept 02)
const VALLEY: WorldStyle = {
  tiles: [
    capTile('#8d5b36', '#86bd3c', { tuft: '#5f9a2e' }),
    capTile('#8d5b36', '#7db536'),
    stoneTile('#f0dfba', '#e2cca2', { n: 3, side: '#cdb386' }),
    stoneTile('#b3a8ae', '#a0949c', { n: 5, side: '#8a8088' }),
    // grass with a few tiny daisies and a pebble: decoration only, flat enough never to hide anything
    (k, v) => {
      capTile('#8d5b36', '#82ba3a', { tuft: '#5f9a2e' })(k, v);
      for (let i = 0; i < 3; i++) k.at(-0.25 + i * 0.22, 0, (i % 2 ? 0.2 : -0.15), i, 0.55, () => P.flower(k, i === 1 ? '#f9a8d4' : '#ffffff', 1));
      k.ball('#b3a8ae', 0.28, 0.01, 0.28, 0.07, 0.04, 0.06, { seg: 6 });
    },
  ],
  tileW: 0.972,
  pick: (x, z) => {
    // grass everywhere, with two winding paths of sand, paved here and there with warm grey stone
    const p1 = Math.abs(noise2(x * 0.2 + 3, z * 0.2, 11) - 0.5);
    const p2 = Math.abs(noise2(x * 0.2, z * 0.2 + 9, 17) - 0.5);
    if (Math.min(p1, p2) < 0.045) return hash(x, z, 4) < 0.3 ? 3 : 2;
    const h = hash(x, z);
    if (hash(x, z, 8) < 0.04) return 3;
    return h < 0.14 ? 4 : h > 0.56 ? 0 : 1;
  },
  scorch: { tint: '#5c5238', variants: [0, 1, 4] },
  land: capTile('#8d5b36', '#7db536', { tuft: '#5f9a2e' }),
  land2: stoneTile('#f0dfba', '#e2cca2', { n: 3, side: '#cdb386' }),
  boulder: (k, v) => {
    k.box(tone('#b3a8ae', (v - 0.5) * 0.06), 0, 0.2, 0, 0.86, 0.42, 0.86, { b: 0.22 });
    if (v > 0.4) k.box('#7db536', 0.12, 0.43, -0.1, 0.42, 0.06, 0.4, { b: 0.4 });
  },
  raised: 0.16,
  cliff: ['#8d5b36', '#8a7f78'],
  under: 'rock',
  reach: 4.2,
  wobble: 1.4,
  lake: { deep: '#2f8fd0', shallow: '#6fd3f2', fall: '#a5e6ff', bed: '#b9a27a', river: true, pool: true },
  vines: true,
  wall: wallSet({ body: '#b3ab9f', cap: '#86c24d', post: '#a0988c', look: 'stone', drip: true }),
  life: [
    { kind: 'bird', count: 7, colors: ['#ffffff', '#f1f5f9'], r: [10, 18], y: [4, 8] },
    { kind: 'butterfly', count: 8, colors: ['#fde047', '#f9a8d4', '#ffffff', '#93c5fd'], r: [9.5, 13], y: [-0.2, 1.2] },
  ],
  dress: (c) => {
    const { k } = c;
    const ruinCastle = c.hurt(900);
    // the big castle close behind the board on the right, and a dense row of tall pines behind it (the menu view)
    const back = c.cells.filter((x) => !x.used && !x.water && !x.raised && x.d >= 2 && x.d <= 3 && x.z < -GRID && x.x >= 2 && x.x <= 7);
    const cs = back.find((x) => {
      const o = [[1, 0], [0, 1], [1, 1]].map(([dx, dz]) => c.cells.find((y) => y.x === x.x + dx! && y.z === x.z + dz!));
      return o.every((y) => y && !y.used && !y.water && !y.raised && y.top === x.top);
    });
    if (cs) {
      for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const y = c.cells.find((q) => q.x === cs.x + dx! && q.z === cs.z + dz!);
        if (y) y.used = true;
      }
      k.at(cs.x + 0.5, cs.top, cs.z + 0.5, 0, 1.5, () => P.castle(k, { wall: '#e7dfd2', roof: '#f0793a', banner: '#c0392b', burnt: ruinCastle }));
    }
    for (const cell of c.cells) {
      if (cell.used || cell.water || cell.raised || cell.z >= -GRID || cell.d < 2 || cell.d > 5) continue;
      if (hash(cell.x, cell.z, 71) > (c.low ? 0.4 : 0.62)) continue;
      cell.used = true;
      const i = cell.x * 7 + cell.z;
      const burnt = c.hurt(500 + i);
      k.at(cell.x + (hash(i, 1) - 0.5) * 0.3, cell.top, cell.z + (hash(i, 2) - 0.5) * 0.3, hash(i, 3) * 6, 1.2 + hash(i, 4) * 0.5, () =>
        P.pine(k, { leaf: tone('#3f8f3a', (hash(i, 5) - 0.5) * 0.08), burnt, tiers: 4, nest: burnt ? null : nestState(c, i) }));
    }
    const wm = c.take(3, 5, { back: true });
    if (wm) {
      k.at(wm.x, wm.top, wm.z, Math.atan2(wm.x, wm.z) + Math.PI, 1, () => P.windmillBody(k, '#f1e4cc', '#d2553a'));
      const a = Math.atan2(wm.x, wm.z) + Math.PI;
      if (!c.hurt(901)) c.anims.push({ pos: [wm.x + Math.sin(a) * 0.55, wm.top + 1.45, wm.z + Math.cos(a) * 0.55], rot: [0, a, 0], axis: 'z', speed: -1.2, draw: (kk) => P.windmillRotor(kk) });
    }
    for (let i = 0; i < 2; i++) {
      const h = c.take(3, 6);
      if (h) k.at(h.x, h.top, h.z, c.r() * 6.28, 0.9, () => P.cottage(k, '#f3e6cf', '#e0683a', c.hurt(910 + i)));
    }
    scatter(c, 16, 2, 7, (i) => {
      const burnt = c.hurt(i);
      if (burnt && i % 3 === 0) P.stump(k);
      else P.pine(k, { leaf: tone('#4f9a3c', (hash(i, 2) - 0.5) * 0.06), burnt, nest: burnt ? null : nestState(c, i) });
    }, { scale: [0.8, 1.25] });
    scatter(c, 5, 3, 7, (i) => P.roundTree(k, { leaf: '#6cb743', burnt: c.hurt(50 + i), fruit: i % 2 ? '#ef4444' : undefined, nest: nestState(c, i + 1) }));
    scatter(c, 10, 1, 5, (i) => P.bush(k, tone('#5ea43e', (i % 3) * 0.03), 0.8 + (i % 3) * 0.15, i % 3 === 0 ? '#ef4444' : undefined), { scale: [0.7, 1.0] });
    scatter(c, 4, 2, 6, () => P.rock(k, '#a9a1b5'));
    scatter(c, 3, 2, 5, (i) => P.fence(k, '#a8743f', 1.6, c.hurt(70 + i)));
    if (c.lake) {
      const lc = c.lake.cells;
      for (let i = 0; i < Math.min(lc.length, 6); i++) {
        const cell = lc[Math.floor(hash(i, 3) * lc.length)];
        if (cell) k.at(cell.x + (hash(i, 4) - 0.5) * 0.5, c.lake.level - 0.005, cell.z + (hash(i, 5) - 0.5) * 0.5, hash(i, 6) * 6, 0.9 + hash(i, 7) * 0.5, () => P.lilypad(k, 1, i % 3 === 0 ? '#fbcfe8' : undefined));
      }
      // wooden bridges across the river (concept 10), with rails
      const rows = [...new Set(lc.map((w) => w.z))].sort((a, b) => a - b);
      for (const rz of [rows[Math.floor(rows.length * 0.35)], rows[Math.floor(rows.length * 0.75)]]) {
        if (rz === undefined) continue;
        const row = lc.filter((w) => w.z === rz);
        const mid = row.reduce((a, w) => a + w.x, 0) / row.length;
        k.at(mid, LAND_TOP + 0.02, rz, Math.PI / 2, 1, () => {
          P.dock(k, '#b07a45', Math.max(1, row.length));
          for (const sx of [-0.42, 0.42]) {
            k.box('#8a5a30', sx, 0.3, 0, 0.05, 0.05, row.length + 0.9, { b: 0.3 });
            for (let j = 0; j <= row.length; j++) k.block('#8a5a30', sx, 0, -row.length / 2 - 0.2 + j * ((row.length + 0.4) / Math.max(1, row.length)), 0.08, 0.36, 0.08, { b: 0.3 });
          }
        });
      }
    }
    scatter(c, 2, 2, 4, () => P.lanternPost(k, '#6b4423', '#ffcf6b', 1.3));
    scatter(c, 3, 2, 5, () => P.crate(k, '#b07a45', 0.7));
    scatter(c, 10, 1, 6, (i) => {
      for (let j = 0; j < 5; j++) k.at(Math.cos(j * 1.3) * 0.18, 0, Math.sin(j * 1.3) * 0.18, j, 1.2, () => P.flower(k, (i + j) % 3 ? '#ffffff' : '#f9a8d4', 1.1));
      k.ball('#5ea43e', 0, 0.06, 0, 0.22, 0.08, 0.22, { seg: 7 });
    }, { scale: [0.9, 1.2] });
    sprinkle(c, 30, () => P.flower(k, '#ffffff', 1.3));
    sprinkle(c, 50, () => P.tuft(k, '#6fae3c'));
    ransack(c, { cloth: '#e9d8b4', stripe: '#b91c1c', load: 'eggs' });
    bloom(c, ['#f472b6', '#fde047', '#a78bfa', '#ffffff']);
  },
  backdrop: (c) => {
    const f = c.far;
    cloudSea(c, '#fff4ea', -12, 34);
    // far mesas with thin waterfalls (concept 10)
    ring(c, 7, 62, 78, (i, x, z) => f.at(x, -16, z, hash(i, 21) * 6, 0.8 + hash(i, 22) * 0.4, () => {
      const h = 10 + hash(i, 23) * 6;
      f.cone('#b88a98', 0, h / 2, 0, 5, h, { seg: 7, flat: true });
      f.cyl('#8f6a8a', 0, h + 0.6, 0, 2.2, 3.2, 1.6, { seg: 7, flat: true });
      f.box('#f3f6ff', 1.6, h * 0.55, 2.4, 0.5, h * 0.7, 0.1, { b: 0.2, noAo: true });
    }), 0.7);
    ring(c, 9, 24, 40, (i, x, z) => f.at(x, -6 + hash(i, 3) * 8, z, hash(i, 4) * 6, 0.8 + hash(i, 5) * 0.6, () => islet(f, '#8fcb50', '#8d5b36', '#7d6f86', 1, (kk) => P.pine(kk, { leaf: '#4f9a3c' }))), 0.3);
    ring(c, 10, 45, 75, (i, x, z) => f.at(x, 8 + hash(i, 6) * 14, z, hash(i, 7) * 6, 1, () => cloud(f, '#ffffff', 2.5 + hash(i, 8) * 2.5, i)));
  },
};

// ================================================================ 3. SUNKEN REEF (concept 06)
const REEF: WorldStyle = {
  tiles: [glassTile('#1f8fb0', '#5fcfe0'), glassTile('#1c88a8', '#56c6d9'), stoneTile('#f0dca6', '#e0c68a', { n: 4 })],
  pick: (x, z) => (noise2(x * 0.35, z * 0.35, 3) < 0.2 ? 2 : (x + z) % 2 === 0 ? 0 : 1),
  land: (k, v) => {
    k.box(tone('#8d99a3', (v - 0.5) * 0.08), 0, -0.25, 0, 0.94, 0.5, 0.94, { b: 0.28 });
    k.ball('#7d8b96', (v - 0.5) * 0.5, 0.02, 0.3, 0.12, 0.07, 0.1, { seg: 7 });
  },
  land2: stoneTile('#f0dca6', '#e0c68a', { n: 4 }),
  boulder: (k, v) => {
    // big rounded stone blocks, stacked, crowned with coral (concept 06)
    k.box(tone('#929eaa', (v - 0.5) * 0.08), 0, 0.27, 0, 0.98, 0.54, 0.98, { b: 0.42 });
    const tall = v > 0.45;
    if (tall) k.box(tone('#8693a0', 0.03), 0.04, 0.74, 0.02, 0.78, 0.42, 0.8, { b: 0.45 });
    k.ball('#a3afba', 0.38, 0.06, 0.4, 0.15, 0.11, 0.13, { seg: 7 });
    k.ball('#7d8b96', -0.4, 0.05, 0.35, 0.12, 0.09, 0.11, { seg: 7 });
    const top = tall ? 0.95 : 0.54;
    const pick = Math.floor(v * 97) % 6;
    const col = ['#fb7a4a', '#b455d9', '#a55fd6', '#f472b6', '#fb923c', '#4f9a3c'][pick] as string;
    k.at((v - 0.5) * 0.3, top, 0.05, v * 20, 0.75, () => {
      if (pick === 0 || pick === 4) P.branchCoral(k, col, 1);
      else if (pick === 1) P.fanCoral(k, col, 1);
      else if (pick === 2) P.tubeSponge(k, col, 1);
      else if (pick === 3) P.anemone(k, col, 1.1);
      else P.kelp(k, col, 1.4);
    });
    if (v > 0.8) k.ball('#6a9a4a', -0.25, top, -0.25, 0.16, 0.05, 0.16, { seg: 7 });
  },
  raised: 0.75,
  rays: { color: '#c9f6ff', count: 7, strength: 0.14 },
  cliff: ['#7f8c96', '#5d6b78'],
  under: 'rock',
  reach: 3.6,
  wobble: 1.1,
  caustics: 0.24,
  wall: wallSet({
    body: '#8896a2', cap: '#9ba8b4', look: 'stone',
    extra: (k, _nb, v) => {
      if (v < 0.12) k.at(-0.12, 0.96, 0.05, v * 9, 1, () => P.starfish(k, '#f97316', 0.9));
      if (v > 0.9) k.at(0.15, 0.96, 0.1, 0, 0.5, () => P.anemone(k, '#f472b6'));
    },
  }),
  life: [
    { kind: 'fish', count: 14, colors: ['#fb923c', '#facc15', '#38bdf8', '#f472b6', '#ffffff'], r: [9.5, 16], y: [-0.2, 3] },
    { kind: 'fish', count: 10, colors: ['#93c5fd', '#a5f3fc'], r: [18, 26], y: [-4, 2], speed: 0.6 },
  ],
  dress: (c) => {
    const { k } = c;
    const bl = (i: number) => c.hurt(i);
    // the stone arch (concept): two stacked pillars and a lintel of rounded stones
    const arch = c.take(2, 3, { size: 2, back: true });
    if (arch)
      k.at(arch.x + 0.5, arch.top, arch.z + 0.5, Math.atan2(arch.x, arch.z), 1, () => {
        for (const sx of [-0.75, 0.75]) for (let j = 0; j < 3; j++) k.box(tone('#8d99a3', j * 0.03), sx, 0.25 + j * 0.45, 0, 0.6, 0.48, 0.7, { b: 0.38 });
        k.box('#95a2ad', 0, 1.5, 0, 2.2, 0.5, 0.75, { b: 0.4 });
        P.kelp(k, '#4f9a3c', 1.2);
      });
    scatter(c, 14, 1, 5, (i) => P.branchCoral(k, ['#fb7a4a', '#f472b6', '#fb923c'][i % 3] as string, 1.1, bl(i)), { scale: [0.8, 1.3] });
    scatter(c, 8, 1, 5, (i) => P.fanCoral(k, '#b455d9', 1.2, bl(20 + i)));
    scatter(c, 10, 1, 5, (i) => P.tubeSponge(k, '#a55fd6', 1, bl(40 + i)), { scale: [0.8, 1.2] });
    scatter(c, 9, 1, 5, (i) => P.anemone(k, ['#f472b6', '#fb923c', '#fde047'][i % 3] as string, 1.2, bl(60 + i)));
    scatter(c, 16, 2, 6, (i) => P.kelp(k, tone('#3f8f3a', (i % 3) * 0.04), 1.6 + (i % 3) * 0.5));
    scatter(c, 4, 1, 3, (i) => P.starfish(k, i % 2 ? '#f97316' : '#fb7185', 1.2));
    sprinkle(c, 10, (i) => P.shell(k, ['#fde4cf', '#fbcfe8', '#fef3c7'][i % 3] as string));
    sprinkle(c, 20, () => P.pebbles(k, '#a3afba'));
    ransack(c, { cloth: '#e9d8b4', stripe: '#1d4ed8', noFire: true, noCamp: true, wood: '#8a6238', extra: (kk, i) => (i % 2 ? P.anchor(kk) : P.net(kk)) });
    bloom(c, ['#f472b6', '#fde047', '#fb923c'], 0);
    if (c.restored) scatter(c, 6, 1, 4, (i) => P.anemone(k, ['#f472b6', '#fde047'][i % 2] as string, 1.3));
  },
  backdrop: (c) => {
    const f = c.far;
    // sea floor far below, sunken pillars rising out of the blue
    f.cyl('#1d6f8f', 0, -16, 0, 90, 90, 0.5, { seg: 24 });
    // rounded rock stacks and kelp forests fading into the blue
    ring(c, 14, 34, 62, (i, x, z) => {
      const n = 3 + Math.floor(hash(i, 2) * 3);
      f.at(x, -16, z, hash(i, 3) * 6, 1.3 + hash(i, 4) * 0.8, () => {
        let y = 0;
        for (let j = 0; j < n; j++) {
          const w = 2.6 - j * 0.3 + hash(i, j) * 0.5;
          const h = 1.6 + hash(j, i) * 0.8;
          f.box(tone('#3d7f96', (hash(i, j, 3) - 0.5) * 0.06), (hash(i, j, 4) - 0.5) * 0.5, y + h / 2, 0, w, h, w * 0.9, { b: 0.45 });
          y += h - 0.15;
        }
        for (let j = 0; j < 3; j++) f.at(-1.6 + j * 1.5, 0, 1.2, 0, 1.8, () => P.kelp(f, '#2f6f4a', 3));
      });
    });
    ring(c, 14, 14, 30, (i, x, z) => f.at(x, -15.8, z, hash(i, 5) * 6, 2 + hash(i, 6) * 2, () => (i % 2 ? P.branchCoral(f, '#3f8fb0', 1.5) : P.fanCoral(f, '#4a7fb5', 1.6))), 0.2);
  },
};

// ================================================================ 10. CLOCKWORK CITADEL (concept 05)
const BRASS = '#c9953f';
const CLOCKWORK: WorldStyle = {
  tiles: [plateTile('#4b5059', '#8c7b5a'), plateTile('#454a53', '#8c7b5a'), plateTile('#4b5059', '#b88a3e', { brass: '#c9953f' })],
  pick: (x, z) => (hash(x, z, 5) < 0.05 ? 2 : (x + z) % 2 === 0 ? 0 : 1),
  land: plateTile('#41454c', '#7d6e52'),
  land2: flagTile('#5b5048', '#524840', 2),
  boulder: (k, v) => (v > 0.5 ? P.crate(k, '#9a6a3a', 0.9) : P.barrel(k, '#8a5a2b', '#3f3f46')),
  raised: 0.12,
  cliff: ['#3a3c42', '#2b2826'],
  under: 'girder',
  reach: 3,
  wobble: 0.5,
  wall: wallSet({ body: BRASS, cap: '#b07e32', post: '#2f2d2c', knob: '#e0ad4a', look: 'panel', mat: 'metal' }),
  rimWall: (k, o) => {
    const [w, d] = o.along === 'x' ? [1.0, 0.56] : [0.56, 1.0];
    if (!o.corner) {
      k.box(BRASS, 0, 0.2, 0, w, 0.4, d, { b: 0.08, mat: 'metal' });
      k.box('#a87a30', 0, 0.43, 0, w + 0.02, 0.08, d + 0.04, { b: 0.3, mat: 'metal' });
      for (const t of [-0.32, 0.32]) for (const s of [-1, 1]) k.ball('#e0ad4a', o.along === 'x' ? t : s * 0.285, 0.2, o.along === 'x' ? s * 0.285 : t, 0.03, 0.03, 0.03, { seg: 6, mat: 'metal', noAo: true });
    }
    if (o.post) {
      k.box('#2f2d2c', 0, 0.32, 0, 0.6, 0.64, 0.6, { b: 0.12, mat: 'metal' });
      k.box('#3a3836', 0, 0.68, 0, 0.66, 0.08, 0.66, { b: 0.3, mat: 'metal' });
      k.ball('#e0ad4a', 0, 0.86, 0, 0.17, 0.15, 0.17, { seg: 12, mat: 'metal' });
    }
  },
  life: [{ kind: 'spark', count: 14, colors: ['#ffd27a'], r: [9, 14], y: [0, 3] }],
  dress: (c) => {
    const { k } = c;
    // the gate with two lanterns, at the back, in a brass wall stub
    const g = c.take(2, 2, { size: 2, back: true });
    if (g)
      k.at(g.x + 0.5, g.top, g.z + 0.5, Math.atan2(g.x, g.z) + Math.PI, 1, () => {
        for (const sx of [-0.85, 0.85]) {
          k.block('#2f2d2c', sx, 0, 0, 0.5, 1.7, 0.5, { b: 0.1, mat: 'metal' });
          k.ball('#e0ad4a', sx, 1.85, 0, 0.16, 0.14, 0.16, { mat: 'metal', seg: 10 });
          k.box('#2f2d2c', sx * 0.78, 1.25, 0.32, 0.14, 0.2, 0.14, { b: 0.2, mat: 'metal' });
          k.box('#ffcf6b', sx * 0.78, 1.25, 0.32, 0.1, 0.16, 0.1, { mat: 'glow', glow: 2.2, b: 0.2 });
        }
        k.torus(BRASS, 0, 1.2, 0, 0.62, 0.08, { arc: Math.PI, mat: 'metal', seg: 14 });
        for (let i = 0; i < 5; i++) k.cyl('#3a3836', -0.5 + i * 0.25, 0.75, 0, 0.035, 0.035, 1.5, { seg: 6, mat: 'metal' });
        k.box('#3a3836', 0, 0.95, 0, 1.2, 0.08, 0.08, { b: 0.2, mat: 'metal' });
      });
    if (g) c.lights.push({ pos: new THREE.Vector3(g.x + 0.5, g.top + 1.4, g.z + 0.5), color: '#ffb347', intensity: 2.2 });
    scatter(c, 7, 1, 4, (i) => (c.hurt(i) && i % 2 ? P.eggCrate(k, '#9a6a3a', true) : P.crate(k, '#9a6a3a', 0.9 + (i % 2) * 0.15)));
    scatter(c, 4, 1, 4, () => P.barrel(k, '#8a5a2b', '#3f3f46'));
    scatter(c, 3, 2, 4, () => P.lampPost(k, '#2f2d2c', '#ffcf6b', 1.6));
    scatter(c, 3, 2, 4, () => k.at(0, 0.5, 0, 0, 1, () => P.pipe(k, '#7a6a52', 2)), { size: 2 });
    // turning gears on the island, half sunk in the plates
    for (let i = 0; i < 4; i++) {
      const cell = c.take(2, 4);
      if (!cell) break;
      const broken = c.hurt(300 + i);
      const a = Math.atan2(cell.x, cell.z);
      if (broken) k.at(cell.x, cell.top, cell.z, a, 1, () => k.at(0, 0.08, 0, 0, 1, () => P.gearShape(k, '#8a6a3a', 0.7, 10, 0.12)));
      else c.anims.push({ pos: [cell.x, cell.top + 0.4, cell.z], rot: [0, a + Math.PI / 2, 0], axis: 'z', speed: (i % 2 ? 0.6 : -0.6), draw: (kk) => kk.tilt(0, 0, 0, Math.PI / 2, 0, 0, () => P.gearShape(kk, BRASS, 0.9, 12, 0.16, '#3a3836')), shadow: true });
    }
    sprinkle(c, 24, (i) => k.cyl(i % 2 ? '#b88a3e' : '#6b6b6b', 0, 0.03, 0, 0.05, 0.05, 0.06, { seg: 6, mat: 'metal' }));
    ransack(c, { cloth: '#6b5a45', stripe: '#c9953f', load: 'sacks', wood: '#8a5a2b', noFire: true, extra: (kk) => kk.at(0, 0.08, 0, 0, 1, () => P.gearShape(kk, '#6b5a45', 0.55, 9, 0.1)) });
    if (c.ruin > 0.3) for (const s of [0, 1]) {
      const cell = c.take(2, 4);
      if (cell) c.smokes.push(new THREE.Vector3(cell.x, cell.top + 0.2, cell.z + s * 0));
    }
    bloom(c, ['#e0ad4a', '#ffcf6b'], 0);
  },
  backdrop: (c) => {
    const f = c.far;
    // the giant clock face behind the citadel
    const clock = (x: number, z: number, y: number, R: number, a: number) => {
      f.at(x, y, z, a, 1, () => {
        f.cyl('#6b4a22', 0, 0, 0, R * 1.08, R * 1.08, 0.8, { rx: Math.PI / 2, seg: 40, mat: 'metal' });
        f.cyl('#f5d78a', 0, 0, 0.45, R, R, 0.2, { rx: Math.PI / 2, seg: 40, mat: 'glow', glow: 1.05 });
        for (let i = 0; i < 12; i++) {
          const t = (i / 12) * Math.PI * 2;
          f.box('#4a3416', Math.cos(t) * R * 0.82, Math.sin(t) * R * 0.82, 0.6, i % 3 ? 0.35 : 0.6, R * 0.14, 0.1, { rz: t + Math.PI / 2, b: 0.2 });
        }
        f.cyl('#4a3416', 0, 0, 0.7, R * 0.08, R * 0.08, 0.3, { rx: Math.PI / 2, seg: 14, mat: 'metal' });
      });
      c.anims.push({ pos: [x, y, z], rot: [0, a, 0], axis: 'z', speed: -0.05, draw: (kk) => { kk.forceMat = 'far'; kk.box('#3a2a12', 0, R * 0.32, 0.8, R * 0.06, R * 0.62, 0.1, { b: 0.2 }); } });
      c.anims.push({ pos: [x, y, z], rot: [0, a, 0], axis: 'z', speed: -0.35, draw: (kk) => { kk.forceMat = 'far'; kk.box('#3a2a12', 0, R * 0.42, 0.85, R * 0.04, R * 0.84, 0.1, { b: 0.2 }); } });
    };
    clock(0, -26, -2, 11, 0);
    // gears turning around the island, some below it
    const gears: [number, number, number, number, number][] = [[-16, -14, 2, 6, 0.3], [17, -12, -3, 7, -0.25], [-20, 6, -6, 5, 0.35], [19, 10, -1, 5.5, -0.3], [8, -20, -9, 6, 0.2], [-8, 18, -8, 6, -0.2]];
    for (const [x, z, y, r, s] of gears)
      c.anims.push({ pos: [x, y, z], rot: [0, Math.atan2(x, z), 0], axis: 'z', speed: s, draw: (kk) => { kk.forceMat = 'far'; kk.tilt(0, 0, 0, Math.PI / 2, 0, 0, () => P.gearShape(kk, tone('#8a6330', hash(x, z) * 0.1 - 0.05), r, Math.round(r * 3), 0.6, '#3a2a12')); } });
    // the citadel's arches and columns in the amber haze
    ring(c, 14, 30, 46, (i, x, z, a) => f.at(x, -20, z, -a + Math.PI / 2, 1.6, () => {
      for (const sx of [-1.4, 1.4]) f.box('#5a3e22', sx, 14, 0, 0.9, 28, 0.9, { b: 0.1 });
      f.torus('#5a3e22', 0, 24, 0, 1.4, 0.35, { arc: Math.PI, seg: 10 });
      f.box('#ffcf6b', 0, 18 + hash(i, 1) * 6, 0.2, 0.6, 0.9, 0.1, { mat: 'glow', glow: 1.4, b: 0.2 });
      f.box('#4a3416', 0, 28.5, 0, 4, 0.6, 1.2, { b: 0.2 });
    }), 0.15);
  },
};

// ---------------------------------------------------------------- fallback, derived from the theme colours
export function basicStyle(seedColor: { ground: string; boardA: string; boardB: string; trim: string; wall: string; wallTop: string; tree: string }): WorldStyle {
  return {
    tiles: [stoneTile(seedColor.boardA, tone(seedColor.boardA, -0.05), { n: 3 }), stoneTile(seedColor.boardB, tone(seedColor.boardB, -0.05), { n: 3 })],
    pick: (x, z) => ((x + z) % 2 === 0 ? 0 : 1),
    land: capTile(seedColor.trim, seedColor.ground, { drip: false }),
    boulder: (k) => P.rock(k, seedColor.wall),
    raised: 0.1,
    cliff: [seedColor.trim, tone(seedColor.trim, -0.1).getStyle()],
    under: 'rock',
    reach: 3.5,
    wobble: 1,
    wall: wallSet({ body: seedColor.wall, cap: seedColor.wallTop, look: 'stone' }),
    life: [],
    dress: (c: WorldCtx) => {
      scatter(c, 10, 2, 6, () => P.roundTree(c.k, { leaf: seedColor.tree }));
      ransack(c, { cloth: '#e9d8b4', stripe: '#b91c1c' });
    },
    backdrop: () => undefined,
  };
}

export const STYLES: Partial<Record<ThemeId, WorldStyle>> = { VALLEY, REEF, CLOCKWORK, ...MORE_STYLES };
