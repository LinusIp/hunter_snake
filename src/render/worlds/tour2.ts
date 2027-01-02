/** Tours for worlds 3 to 11: see tour.ts for what a tour is. */
import type { ThemeId } from '../../game/types.ts';
import { tone } from './kit.ts';
import { capTile, flagTile, panelTile, plankTile, plateTile, stoneTile } from './tiles.ts';
import { range } from './common.ts';
import * as P from './props.ts';
import * as W from './walls.ts';
import * as L from './landmarks.ts';
import * as M from './landmarks2.ts';
import * as A from './critters.ts';
import { blooms, clump, floor, leaves, medal, R, stones, type Tour } from './tourkit.ts';

export const TOURS2: Partial<Record<ThemeId, Tour>> = {
  // ================================================================ 3 Sunken Reef
  REEF: {
    raised: 0.5,
    more: [flagTile('#f2dfb0', '#e3cb94', 4), medal('#f2dfb0', '#fb7a4a', '#a55fd6'), capTile('#b59a6a', '#a3a84e', { tuft: '#7f8a3a' }), stoneTile('#eda08c', '#d98c78', { n: 4 }), stoneTile('#e9cf9c', '#d9bb82', { n: 2 }), stoneTile('#eadbb8', '#dac79c', { n: 3 }), capTile('#b59a6a', '#b9b868')],
    pick: floor(9, 0.34, { road: [3, 3, 7], verge: [7, 2], ring: [3, 2], heart: [4], patch: [5, 5, 9], field: [8, 8, 7, 6] }),
    walls: {
      run: [W.masonry({ body: '#9badb8', cap: '#b9c8cf', post: '#8496a2', look: 'stone' }), W.coral('#fb7a4a', '#f472b6'), W.boulders('#93a6b1', '#4fae8a')],
      solo: [W.sponge('#a55fd6', '#5b2f86'), W.coral('#f5b942', '#fb923c'), W.crates('#8f6a48'), W.columns('#d5dcd6', '#4fae8a')],
    },
    litter: (k, t, v) => {
      if (t === 3 || t === 7 || t === 2) {
        if (v < 0.1) k.at(R(v, 1) * 0.4, 0, R(v, 2) * 0.4, v * 9, 0.75, () => P.shell(k, '#fff1dc'));
        else if (v < 0.25) stones(k, '#dcc592', v);
      } else if (t === 5 || t === 9) {
        if (v < 0.5) clump(k, '#3fae7a', v, 6, 0.15);
        if (v < 0.16) k.ball('#fb9a7a', R(v, 7) * 0.5, 0.02, R(v, 8) * 0.5, 0.08, 0.05, 0.08, { seg: 6 });
      }
    },
    critter: { n: 9, draw: A.crab('#ef6a4a') },
    sides: {
      n: { off: 4, d: 5, draw: (k, _c, burnt) => k.at(0, 0, 0, -0.1, 1.9, () => P.castle(k, { wall: '#f4e3c0', roof: '#f0629a', banner: '#0891b2', door: '#ffe08a', burnt })) },
      e: { draw: (k, c) => k.at(0, 0, 0, 0, 0.95, () => M.wreck(k, c)) },
      s: { off: -5.5, draw: (k, c) => k.at(0, 0, 0, 0, 0.9, () => M.kelpTowers(k, c)) },
      w: { draw: M.clam },
    },
    horizon: (c) => {
      range(c, { n: 26, r: 46, h: [6, 15], w: 8, base: -9, color: '#2f86a6', round: true, seed: 3, seg: 8 });
      range(c, { n: 20, r: 74, h: [20, 38], w: 11, base: -12, color: '#2a78a0', seed: 5, seg: 7 });
    },
  },
  // ================================================================ 4 Crystal Caverns
  CRYSTAL: {
    more: [flagTile('#8f88c4', '#7d76b4', 4), medal('#8f88c4', '#f0d3a0', '#f0abfc'), stoneTile('#6a5fa6', '#5b5196', { n: 3 }), stoneTile('#7a4f9e', '#6a428c', { n: 3 }), plankTile('#a07a52', '#6a4f38')],
    pick: floor(13, 0.34, { road: [4], verge: [6, 8], ring: [4], heart: [5], patch: [7, 7, 3], field: [0, 1, 6] }),
    walls: {
      run: [W.masonry({ body: '#7d74ac', cap: '#a79be0', post: '#655c96', look: 'stone' }), W.shards('#45c4dc', '#8b7cf0')],
      solo: [W.shards('#d98af0', '#f0abfc'), W.toadstools('#22b8cf', '#a855f7'), W.boulders('#6f66a0'), W.crates('#8f6a48')],
    },
    litter: (k, t, v) => {
      if (t === 8) return;
      if (t === 7 && v < 0.4) for (let i = 0; i < 3; i++) k.cone(i % 2 ? '#8be0f0' : '#d8a8f5', R(v, 1) * 0.5 + (i - 1) * 0.07, 0.05, R(v, 2) * 0.5, 0.035, 0.12 - i * 0.02, { seg: 5, flat: true, mat: 'gloss', rz: (i - 1) * -0.4, noAo: true });
      else if (v < 0.25) stones(k, '#8a82bc', v, 3);
    },
    critter: { n: 7, draw: A.lizard('#4fc3d9', '#f0abfc', true) },
    sides: {
      n: { off: 4, d: 5, draw: (k, _c, burnt) => k.at(0, 0, 0, -0.1, 1.9, () => P.castle(k, { wall: '#a9a0dc', roof: '#22b8cf', banner: '#d946ef', door: '#a5f3fc', burnt })) },
      e: { draw: (k, c) => k.at(0, 0, 0, 0, 0.95, () => M.spires(k, c, { a: '#45c4dc', b: '#a78bfa', rock: '#5b5196' })) },
      s: { off: -5.5, draw: (k, c) => k.at(0, 0, 0, 0, 0.9, () => M.mine(k, c, { rock: '#5b5196', wood: '#a07a52', gem: '#f0abfc' })) },
      w: { draw: (k, c) => M.geode(k, c, { rock: '#6a5fa6', a: '#e08af5', b: '#8be0f0' }) },
    },
    horizon: (c) => {
      range(c, { n: 26, r: 46, h: [8, 20], w: 7, base: -9, color: '#4f4494', seed: 11 });
      range(c, { n: 20, r: 72, h: [22, 42], w: 10, base: -12, color: '#6a55b4', cap: '#8be0f0', seed: 4 });
    },
  },
  // ================================================================ 5 Metro City
  CITY: {
    more: [flagTile('#e8d9c2', '#d9c7ab', 4), medal('#e8d9c2', '#dc4b3a', '#e0a040'), stoneTile('#7c8698', '#727c8e', { n: 1 }), (k, v) => {
      // road with a dashed lane line
      stoneTile('#7c8698', undefined)(k, v);
      k.box('#f2e7c0', 0, 0.003, 0, 0.1, 0.006, 0.5, { b: 0.1, noAo: true });
    }, stoneTile('#c9805c', '#b56f4c', { n: 2 }), capTile('#6b5a48', '#7dbb52', { tuft: '#5f9a3c' })],
    pick: floor(4, 0.36, { road: [6, 7, 6], verge: [0, 1], ring: [4], heart: [5], patch: [9, 9, 2], field: [0, 1, 0, 8] }),
    walls: {
      run: [W.barrier('#e2e5ea', '#1f2937', '#facc15'), W.planter('#b56f4c', '#5aa33f', '#f472b6'), W.hedge('#4f9a3c')],
      solo: [W.car(['#e0453a', '#3f7fd0', '#f2b41c', '#3fb57a']), W.crates('#b08a5a'), W.tanks('#9fb0c4', '#dc4b3a'), W.car(['#f2b41c', '#8b5cf6', '#f8fafc'])],
    },
    litter: (k, t, v) => {
      if (t === 9 || t === 2) { clump(k, '#5f9a3c', v, 6, 0.13); if (v < 0.25) blooms(k, ['#fde047', '#ffffff'], v, 2); }
      else if ((t === 6 || t === 0) && v < 0.08) { k.cyl('#454d5c', 0, 0.004, 0, 0.27, 0.27, 0.01, { seg: 12, noAo: true }); k.cyl('#6b7386', 0, 0.008, 0, 0.2, 0.2, 0.008, { seg: 12, noAo: true }); }
      else if (t === 0 && v > 0.94) leaves(k, ['#d9a23c', '#7dbb52'], v, 3);
    },
    critter: { n: 7, draw: A.cat('#e59a4a', '#fff1dc') },
    sides: {
      n: { off: 4, d: 5, draw: (k, c) => k.at(0, 0, 0, 0, 0.95, () => M.skyline(k, c, { a: '#7fa8dc', b: '#e9b48c', c: '#a9c7b0', lit: '#ffe9a8' })) },
      e: { draw: (k, c) => k.at(0, 0, 0, 0, 0.88, () => M.ferris(k, c, { rim: '#f8fafc', leg: '#3f7fd0', cabins: ['#ef4444', '#facc15', '#22c55e', '#a855f7'] })) },
      s: { off: -5.5, draw: (k, c) => k.at(0, 0, 0, 0, 0.84, () => M.crane(k, c)) },
      w: { draw: (k, c) => k.at(0, 0, 0, 0, 0.92, () => M.waterTower(k, c, { brick: '#c46a4a', tank: '#a9754a' })) },
    },
    horizon: (c) => {
      range(c, { n: 22, r: 74, h: [16, 28], w: 14, base: -12, color: '#8fb8c9', round: true, seed: 6 });
    },
  },
  // ================================================================ 6 Candy Kingdom
  CANDY: {
    more: [flagTile('#fff3dd', '#ffe2ec', 4), medal('#fff3dd', '#e11d48', '#fbbf24'), capTile('#c98a5a', '#ff9fc8', { drip: true, speck: '#ffffff' }), stoneTile('#8a5230', '#7a4526', { n: 0, mat: 'gloss' }), capTile('#e8b27a', '#c9b5fb', { drip: true, speck: '#ffffff' })],
    pick: floor(2, 0.36, { road: [2, 2, 4], verge: [4, 2], ring: [4], heart: [5], patch: [6, 6, 8], field: [0, 1, 0, 3] }),
    walls: {
      run: [W.masonry({ body: '#f2c98a', cap: '#ffffff', post: '#e8b27a', look: 'brick', drip: true }), W.candyLog('#ef4444', '#ffffff'), W.candyLog('#22b8a0', '#fff3dd')],
      solo: [W.stack('#8a4a28', '#fff6ea'), W.heap(['#f472b6', '#34d399', '#facc15', '#a78bfa', '#60a5fa'], { mat: 'gloss' }), W.stack('#f0c078', '#ff8fc0'), W.puff('#ffd3e6')],
    },
    litter: (k, t, v) => {
      if (t === 7 || t === 5) return;
      if (v < 0.4) for (let i = 0; i < 4; i++) k.box(['#f472b6', '#60a5fa', '#facc15', '#34d399'][i % 4] as string, R(v, i) * 0.75, 0.014, R(v, i + 5) * 0.75, 0.1, 0.022, 0.03, { ry: R(v, i + 9) * 6, b: 0.4, noAo: true });
      else if (v < 0.5) k.ball('#ffffff', R(v, 1) * 0.5, 0, R(v, 2) * 0.5, 0.12, 0.07, 0.12, { seg: 7, noAo: true });
    },
    critter: { n: 8, draw: A.frog('#5eead4', '#fff3dd') },
    sides: {
      n: { off: 4, d: 5, draw: (k, _c, burnt) => k.at(0, 0, 0, -0.1, 1.9, () => P.castle(k, { wall: '#fff1f7', roof: '#a78bfa', banner: '#f472b6', door: '#ffe08a', burnt })) },
      e: { draw: (k, c) => M.cake(k, c) },
      s: { off: -5.5, draw: M.gingerbread },
      w: { draw: (k, c) => k.at(0, 0, 0, 0, 0.9, () => M.sundae(k, c)) },
    },
    horizon: (c) => {
      range(c, { n: 24, r: 48, h: [6, 13], w: 11, base: -8, color: '#ffb3d4', round: true, seed: 7 });
      range(c, { n: 18, r: 74, h: [20, 36], w: 12, base: -12, color: '#b7a3f0', cap: '#ffffff', seed: 9, seg: 9 });
    },
  },
  // ================================================================ 7 Haunted Hollow
  HAUNTED: {
    more: [flagTile('#b3abc8', '#9c94b4', 4), medal('#b3abc8', '#ffb347', '#d8c98a'), capTile('#4a3e52', '#66774f', { tuft: '#566642' }), capTile('#4a3e52', '#8a7ab0'), stoneTile('#8a7690', '#77657e', { n: 5 }), capTile('#4a3e52', '#82926a', { tuft: '#6b7a55' }), capTile('#4a3e52', '#788861')],
    pick: floor(10, 0.36, { road: [4, 4, 1], verge: [8, 1], ring: [4], heart: [5], patch: [6, 6, 7], field: [9, 10, 9] }),
    scorch: { tint: '#d8a872', variants: [6, 7, 9, 10] },
    land: capTile('#4a3e52', '#728260', { tuft: '#5f6e4c' }),
    walls: {
      run: [W.masonry({ body: '#8d83a8', cap: '#6d628a', post: '#6d628a', look: 'brick' }), W.graves('#a9a2bd', '#5f8179'), W.palisade('#5f5070', '#8d83a8')],
      solo: [W.heap(['#f08a2c', '#e57a22', '#f59a44'], { stem: '#5f7a3a' }), W.roots('#5f4f66', '#6f948a'), W.columns('#b3abc8', '#5f8179'), W.toadstools('#8b5cf6', '#22a08a')],
    },
    litter: (k, t, v) => {
      if (t === 6 || t === 7) { clump(k, '#6f8a52', v, 7, 0.15); if (v < 0.15) k.at(R(v, 1) * 0.5, 0, R(v, 2) * 0.5, 0, 0.42, () => P.mushroom(k, '#a78bfa', 1)); }
      else if (v < 0.3) leaves(k, ['#c9803c', '#8a5a8f', '#a8622f'], v, 4);
      else if (v < 0.42) stones(k, '#a39bb8', v, 3);
      else if (t === 9 && v < 0.6) clump(k, '#8a9c6a', v, 4, 0.11);
    },
    critter: { n: 7, draw: A.cat('#3a3054', '#57497a') },
    sides: {
      n: { off: 4, d: 5, draw: (k, c, burnt) => k.at(0, 0, 0, -0.08, 0.92, () => M.mansion(k, c, burnt, { wall: '#8479a6', roof: '#4c3f7a', lit: '#ffc861' })) },
      e: { draw: (k, c) => M.giantPumpkin(k, c, { skin: '#f08a2c', glow: '#ffd65a' }) },
      s: { off: -5.5, draw: (k, c) => k.at(0, 0, 0, 0, 0.92, () => M.hangingTree(k, c, { bark: '#6a5874', light: '#ffc861' })) },
      w: { draw: (k, c) => k.at(0, 0, 0, 0, 0.82, () => M.bellTower(k, c, { wall: '#9188ad', roof: '#4c3f7a', lit: '#ffdf9a' })) },
    },
    horizon: (c) => {
      range(c, { n: 24, r: 48, h: [6, 14], w: 9, base: -9, color: '#4a4480', round: true, seed: 12 });
      range(c, { n: 20, r: 74, h: [20, 40], w: 11, base: -12, color: '#5f539a', seed: 3 });
    },
  },
  // ================================================================ 8 Sky Islands
  SKY: {
    more: [flagTile('#ffffff', '#e9eef7', 4), medal('#ffffff', '#e0785a', '#fbbf24'), capTile('#eef4fb', '#8fd07a', { tuft: '#6fb55c' }), flagTile('#fbe3a8', '#f3d48c', 4), capTile('#eef4fb', '#c5eab0')],
    pick: floor(7, 0.34, { road: [4, 4, 7], verge: [2, 8], ring: [4, 7], heart: [5], patch: [6, 6, 3], field: [0, 1, 8] }),
    scorch: { tint: '#d8a872', variants: [0, 1, 6, 8] },
    walls: {
      run: [W.masonry({ body: '#ffffff', cap: '#f3c64a', post: '#eef2f9', look: 'plain', capMat: 'gloss' }), W.puff('#ffffff'), W.hedge('#5fb34c', '#ffffff')],
      solo: [W.columns('#ffffff', '#8fd07a'), W.jars('#3f9df0', '#fbe3a8'), W.puff('#fff3e0'), W.planter('#f3c64a', '#5fb34c', '#f472b6')],
    },
    litter: (k, t, v) => {
      if (t === 6 || t === 8) { clump(k, '#6fb55c', v, 6, 0.14); if (v < 0.35) blooms(k, ['#ffffff', '#fbcfe8', '#fde047'], v, 3); }
      else if (t < 2 && v < 0.4) clump(k, '#7cc266', v, 4);
      else if (t === 4 && v < 0.1) leaves(k, ['#ffffff', '#fbcfe8'], v, 3);
    },
    critter: { n: 8, draw: A.sheep },
    sides: {
      n: { off: 4, d: 5, draw: (k, c) => M.marbleTemple(k, c, { stone: '#ffffff', roof: '#3f9df0', gold: '#fbbf24' }) },
      e: { draw: (k, c) => k.at(0, 0, 0, 0, 0.95, () => M.airship(k, c, { a: '#e0553f', b: '#fff3dc', wood: '#a8743f' })) },
      s: { off: -5.5, draw: (k, c) => k.at(0, 0, 0, 0, 0.78, () => M.beanstalk(k, c)) },
      w: { draw: (k, c) => M.rainbowGate(k, c, { cloud: '#ffffff' }) },
    },
    horizon: (c) => {
      range(c, { n: 26, r: 50, h: [6, 13], w: 12, base: -9, color: '#ffffff', round: true, seed: 2, seg: 9 });
      range(c, { n: 16, r: 78, h: [18, 32], w: 11, base: -12, color: '#9cc9ee', cap: '#ffffff', seed: 9 });
    },
  },
  // ================================================================ 9 Neon Grid
  NEON: {
    more: [panelTile('#4a3a86', '#f0abfc', 0.7), medal('#4a3a86', '#a78bfa', '#f0abfc'), panelTile('#4a2370', '#f472b6', 0.6), panelTile('#33206e', '#a78bfa', 0.5)],
    pick: floor(12, 0.34, { road: [3], verge: [5, 2], ring: [3, 2], heart: [4], patch: [5, 5, 6], field: [0, 1, 0, 1] }),
    walls: {
      run: [W.masonry({ body: '#2c2870', cap: '#22d3ee', look: 'glass', mat: 'gloss', capMat: 'glow', height: 0.66 }), W.masonry({ body: '#3d1f66', cap: '#f472b6', look: 'glass', mat: 'gloss', capMat: 'glow', height: 0.5 })],
      solo: [W.cubes('#2c2870', '#67e8f9'), W.shards('#7c5cf0', '#22d3ee', 'glow', 0.75), W.tanks('#4a46a0', '#f472b6'), W.cubes('#4a2370', '#facc15')],
    },
    litter: (k, t, v) => {
      if (t > 1 || v > 0.16) return;
      // a printed circuit: a dim trace and its solder dot
      k.box('#4a86b8', R(v, 1) * 0.3, 0.003, 0, 0.03, 0.005, 0.5, { b: 0.1, noAo: true });
      k.disc('#6aa6d0', R(v, 1) * 0.3, 0.006, 0.25, 0.05, { seg: 8, noAo: true });
    },
    critter: { n: 7, draw: A.bot('#5b57b8', '#8d8aea', '#67e8f9') },
    sides: {
      n: { off: 4, d: 5, draw: (k, c) => k.at(0, 0, 0, 0, 0.92, () => M.neonTower(k, c, { body: '#232058', a: '#22d3ee', b: '#f472b6' })) },
      e: { draw: (k, c) => M.holoGlobe(k, c, { body: '#2c2870', a: '#22d3ee', b: '#f472b6' }) },
      s: { off: -5.5, draw: (k, c) => k.at(0, 0, 0, 0, 0.92, () => M.arcade(k, c, { body: '#3a2c8a', a: '#22d3ee', b: '#f472b6' })) },
      w: { draw: (k, c) => k.at(0, 0, 0, 0, 0.95, () => L.fireGate(k, c, { stone: '#3d3688', glow: '#f472b6', core: '#3b1a78' })) },
    },
    horizon: (c) => {
      range(c, { n: 24, r: 60, h: [12, 26], w: 9, base: -12, color: '#33206e', cap: '#8b6cf0', seed: 8, seg: 4 });
    },
  },
  // ================================================================ 10 Clockwork Citadel
  CLOCKWORK: {
    more: [plateTile('#8d95a3', '#d9ab58'), medal('#8d95a3', '#f2c76a', '#c9953f'), plateTile('#6c7583', '#c9953f'), flagTile('#8a7a70', '#7a6b62', 4), (k, v) => {
      // a grating over the works below
      plateTile('#3b3a40', '#8c7b5a')(k, v);
      for (let i = 0; i < 5; i++) k.box('#1f1d1f', 0, 0.003, -0.26 + i * 0.13, 0.62, 0.006, 0.06, { b: 0.1, noAo: true });
    }],
    pick: floor(15, 0.34, { road: [3, 3, 5], verge: [5, 6], ring: [3], heart: [4], patch: [6, 6, 7], field: [0, 1, 0, 5] }),
    walls: {
      run: [W.masonry({ body: '#d3a04a', cap: '#8f6630', post: '#3a3634', look: 'panel', mat: 'metal' }), W.pipes('#4f8f8a', '#c0392b')],
      solo: [W.crates('#a8743f'), W.gears('#d9a84a', '#6b5a45'), W.tanks('#6c7583', '#d9ab58'), W.pipes('#8f9aa6', '#c0392b')],
    },
    litter: (k, t, v) => {
      if (t === 7 || t === 4) return;
      if (v < 0.13) for (let i = 0; i < 2; i++) k.cyl(i ? '#c9a45a' : '#8d8a86', R(v, i) * 0.5, 0.018, R(v, i + 3) * 0.5, 0.05, 0.05, 0.036, { seg: 6, mat: 'metal', noAo: true });
    },
    critter: { n: 7, draw: A.bot('#c9953f', '#4a423c', '#ffd27a') },
    sides: {
      n: { off: 4, d: 5, draw: (k, c) => k.at(0, 0, 0, 0, 0.86, () => M.clockTower(k, c, { brass: '#cf9c48', iron: '#57504c', face: '#fff0c0' })) },
      e: { draw: (k, c) => M.gearWorks(k, c, { brass: '#cf9c48', iron: '#57504c' }) },
      s: { off: -5.5, draw: (k, c) => M.locomotive(k, c, { body: '#a33a2c', brass: '#d9ab58', iron: '#4a4542' }) },
      w: { draw: (k, c) => k.at(0, 0, 0, 0, 0.88, () => M.furnaces(k, c, { brick: '#96563c', iron: '#4a4542', brass: '#d9ab58' })) },
    },
    horizon: (c) => {
      range(c, { n: 20, r: 72, h: [20, 36], w: 9, base: -14, color: '#7a5560', cap: '#d9a45a', seed: 5, seg: 4 });
    },
  },
  // ================================================================ 11 Lunar Base
  MOON: {
    more: [flagTile('#d9dee8', '#c3cad8', 4), medal('#d9dee8', '#ef4444', '#f2c14e'), stoneTile('#7f8594', '#727888', { n: 5 }), stoneTile('#b9a48f', '#a8937e', { n: 4 }), stoneTile('#8d93a3', '#808696', { n: 3 })],
    pick: floor(16, 0.36, { road: [4], verge: [8, 7], ring: [4], heart: [5], patch: [6, 6, 7], field: [0, 1, 2, 1] }),
    walls: {
      run: [W.masonry({ body: '#e2e6ee', cap: '#f8fafc', post: '#aab3c4', look: 'panel', mat: 'metal' }), W.boulders('#8f94a3')],
      solo: [W.solar('#2f5fb8', '#d9dee8'), W.tanks('#e2e6ee', '#ef4444'), W.cubes('#aab3c4', '#7dd3fc'), W.boulders('#a5978c')],
    },
    litter: (k, t, v) => {
      if (t === 4 || t === 3 || t === 5) return;
      if (v < 0.22) stones(k, '#a9aebb', v, 4);
      else if (v < 0.36) k.torus(tone('#a9aebb', 0), R(v, 1) * 0.4, 0.004, R(v, 2) * 0.4, 0.13 + v * 0.1, 0.022, { rx: Math.PI / 2, seg: 10, noAo: true });
    },
    critter: { n: 7, draw: A.bot('#eef1f6', '#8f97a8', '#7dd3fc') },
    sides: {
      n: { off: 4, d: 5, draw: (k, c) => k.at(0, 0, 0, 0, 0.84, () => M.rocket(k, c, { hull: '#f5f7fb', trim: '#e0453a', win: '#8be8ff' })) },
      e: { draw: (k, c) => k.at(0, 0, 0, 0, 0.82, () => M.bigDish(k, c, { body: '#aab3c4', dish: '#eef1f6' })) },
      s: { off: -5.5, draw: (k, c) => M.greenhouses(k, c, { body: '#d9dee8', glass: '#7ec8a8' }) },
      w: { draw: (k, c) => M.saucer(k, c, { hull: '#9a8fd0', light: '#7dff9a', rock: '#8f94a3' }) },
    },
    horizon: (c) => {
      range(c, { n: 26, r: 50, h: [5, 12], w: 10, base: -8, color: '#7a8094', round: true, seed: 5, seg: 8 });
      range(c, { n: 20, r: 76, h: [16, 32], w: 13, base: -12, color: '#6a7290', seed: 10 });
    },
  },
};
