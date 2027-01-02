/** Landmarks for worlds 3 to 11. Same rules as landmarks.ts: facing +z, about 7 wide, silhouettes that can't be confused. */
import * as THREE from 'three';
import { hash, tone, type Kit } from './kit.ts';
import type { WorldCtx } from './island.ts';
import * as P from './props.ts';
import { fall, pool, smoke, spin } from './landmarks.ts';

type C = THREE.ColorRepresentation;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- Sunken Reef
/** An open clam with a great glowing pearl. */
export function clam(k: Kit, c: WorldCtx): void {
  k.ball('#93a1ad', 0, 0.3, -0.2, 3.3, 0.7, 2.2, { seg: 12 });
  const shell = (up: boolean) => {
    for (let i = 0; i < 9; i++) {
      const a = -1.05 + (i / 8) * 2.1;
      const l = 2.9 - Math.abs(a) * 0.55;
      k.tilt(0, 0.9, -1.5, up ? -0.95 : 0.1, a, 0, () => {
        k.ball(i % 2 ? '#c084e8' : '#a667d6', 0, 0, l * 0.52, 0.52, 0.34, l * 0.58, { seg: 8 });
        k.ball('#ffd9ec', 0, up ? -0.16 : 0.16, l * 0.5, 0.42, 0.24, l * 0.5, { seg: 8 });
      });
    }
  };
  shell(false);
  shell(true);
  spin(c, k, 0, 1.75, 0.1, { axis: 'y', speed: 0.3, bob: 0.1, draw: (kk) => {
    kk.ball('#fff6ff', 0, 0, 0, 0.72, 0.72, 0.72, { seg: 14, mat: 'glow', glow: 1.15 });
    kk.ball('#ffffff', 0.25, 0.3, 0.5, 0.18, 0.18, 0.1, { seg: 8, mat: 'glow', glow: 1.6 });
  } });
  for (const [x, s, col] of [[-3.1, 1.5, '#fb7a4a'], [3.1, 1.7, '#f472b6']] as const) k.at(x, 0.2, 0.3, 0, s, () => P.branchCoral(k, col, 1.3));
}
/** A wreck on the sea bed, broken in two, its masts still up. */
export function wreck(k: Kit, _c: WorldCtx): void {
  const hull = (x: number, rz: number, l: number, bow: boolean) => k.tilt(x, 0.5, -0.2, 0.1, 0.12, rz, () => {
    k.box('#8b6242', 0, 0.5, 0, l, 1.4, 1.9, { b: 0.22 });
    k.box('#6d4a30', 0, 1.24, 0, l + 0.1, 0.18, 2.05, { b: 0.3 });
    for (let i = 0; i < 4; i++) k.box('#6d4a30', -l * 0.38 + i * l * 0.25, 0.5, 0.97, 0.12, 1.3, 0.06, { b: 0.2 });
    if (bow) k.cone('#8b6242', l * 0.5 + 0.55, 0.6, 0, 0.98, 1.6, { rz: -Math.PI / 2, rx: Math.PI / 4, seg: 4 });
    else k.box('#9a7050', -l * 0.32, 1.8, 0, l * 0.4, 1.1, 1.9, { b: 0.1 });
    k.ball('#14303a', l * 0.1, 0.55, 0.99, 0.28, 0.28, 0.04, { seg: 8, noAo: true });
  });
  hull(-1.9, 0.16, 2.8, false);
  hull(1.7, -0.14, 2.4, true);
  for (const [x, h, rz] of [[-1.5, 5.2, 0.14], [1.3, 4.4, -0.2]] as const) k.tilt(x, 1.5, -0.2, 0, 0, rz, () => {
    k.cyl('#6d4a30', 0, h / 2, 0, 0.09, 0.15, h, { seg: 7 });
    k.cyl('#6d4a30', 0, h * 0.68, 0, 0.06, 0.06, 2.4, { rz: Math.PI / 2, seg: 5 });
    k.box('#cfe0d8', 0.1, h * 0.5, 0.05, 1.7, 1.1, 0.05, { b: 0.2, rz: 0.06 });
  });
  for (let i = 0; i < 6; i++) k.at(-3.3 + i * 1.3, 0, 1.2 + (i % 2) * 0.5, i, 1.0 + (i % 3) * 0.3, () => (i % 2 ? P.tubeSponge(k, '#a55fd6') : P.branchCoral(k, '#fb923c')));
}
/** Kelp as tall as towers round a stack of fan corals. */
export function kelpTowers(k: Kit, _c: WorldCtx): void {
  for (let i = 0; i < 9; i++) {
    const x = -3.3 + i * 0.82;
    const h = 4.2 + hash(i, 1) * 2.6;
    const z = -0.9 + (i % 3) * 0.7;
    const n = Math.round(h / 0.75);
    for (let j = 0; j < n; j++) {
      const sw = Math.sin(j * 0.8 + i) * 0.28;
      k.caps(tone('#3f9a55', (j % 2) * 0.05), x + sw, j * 0.75 + 0.4, z, 0.13, 0.6, { seg: 5, rz: Math.cos(j * 0.8 + i) * 0.3 });
      k.ball('#58b568', x + sw + (j % 2 ? 0.36 : -0.36), j * 0.75 + 0.5, z, 0.36, 0.12, 0.1, { seg: 6, rz: j % 2 ? 0.5 : -0.5 });
    }
  }
  for (const [x, s, c] of [[-2, 2.3, '#b455d9'], [0.4, 3.1, '#f472b6'], [2.4, 2.1, '#b455d9']] as const) k.at(x, 0, 1.1, 0, s, () => P.fanCoral(k, c));
}

// ---------------------------------------------------------------- Crystal Caverns
export function spires(k: Kit, _c: WorldCtx, o: { a: C; b: C; rock: C }): void {
  k.rock(o.rock, 0, 0.4, -0.2, 3.2, 0.9, 2.0, { seg: 1 });
  for (const [x, z, h, r, rz] of [[0, -0.5, 6.4, 0.95, 0.03], [-1.6, 0, 4.4, 0.7, 0.24], [1.7, -0.1, 4.9, 0.75, -0.22], [-2.9, 0.4, 2.5, 0.5, 0.42], [2.9, 0.5, 2.8, 0.5, -0.4], [0.7, 1.0, 2.3, 0.45, -0.12], [-0.8, 1.1, 1.8, 0.4, 0.15]] as const)
    k.tilt(x, 0.3, z, z * 0.06, x, rz, () => {
      const c = Math.round(x * 10) % 2 ? o.b : o.a;
      k.cyl(c, 0, h * 0.42, 0, r, r * 0.78, h * 0.84, { seg: 6, mat: 'gloss', flat: true });
      k.cone(tone(c, 0.08), 0, h * 0.92, 0, r, h * 0.2, { seg: 6, mat: 'gloss', flat: true });
      k.cyl(tone(c, 0.15), 0, h * 0.4, 0, r * 0.3, r * 0.3, h * 0.7, { seg: 5, mat: 'glow', glow: 1.1 });
      k.box(tone(c, 0.18), 0, h * 0.42, r * 0.84, r * 0.14, h * 0.6, 0.04, { mat: 'glow', glow: 1.2, b: 0.2 });
    });
}
/** A mine: headframe with a turning wheel, a timbered mouth, a cart on rails. */
export function mine(k: Kit, c: WorldCtx, o: { rock: C; wood: C; gem: C }): void {
  for (let i = 0; i < 6; i++) k.rock(tone(o.rock, hash(i, 2) * 0.05), -2.6 + i * 1.05, 1.0 + (i % 2) * 0.5, -1.2, 1.1, 1.6 + (i % 3) * 0.5, 1.0, { ry: i });
  k.box('#15122b', 0, 0.95, -0.3, 1.5, 1.9, 0.6, { b: 0.1, noAo: true });
  for (const s of [-1, 1]) k.box(o.wood, s * 0.9, 1.0, 0.1, 0.3, 2.0, 0.34, { b: 0.15 });
  k.box(tone(o.wood, 0.05), 0, 2.1, 0.1, 2.4, 0.34, 0.42, { b: 0.15 });
  for (const s of [-1, 1]) {
    k.box(o.wood, s * 0.95, 4.0, -0.9, 0.2, 4.6, 0.2, { b: 0.15, rz: s * 0.16 });
    k.box(tone(o.wood, -0.05), 0, 3.4 + s * 0.7, -0.9, 1.7 - s * 0.3, 0.16, 0.16, { b: 0.2 });
  }
  spin(c, k, 0, 6.1, -0.9, { axis: 'z', speed: 0.8, draw: (kk) => {
    kk.torus('#8d8aa6', 0, 0, 0, 0.85, 0.1, { seg: 16, mat: 'metal' });
    for (let i = 0; i < 3; i++) kk.box('#8d8aa6', 0, 0, 0, 1.6, 0.09, 0.07, { rz: (i / 3) * Math.PI, mat: 'metal', b: 0.2 });
  } });
  for (const s of [-0.3, 0.3]) k.box('#8d8aa6', s, 0.06, 1.3, 0.08, 0.1, 2.4, { mat: 'metal', b: 0.2 });
  for (let i = 0; i < 5; i++) k.box(tone(o.wood, -0.08), 0, 0.03, 0.4 + i * 0.5, 0.95, 0.06, 0.2, { b: 0.2 });
  k.at(0, 0.05, 1.5, Math.PI / 2, 1.3, () => P.cart(k, '#7d7a96', 'crystals'));
  k.at(-2.4, 0, 1.2, 0, 1.4, () => P.crystalCluster(k, o.gem, '#67e8f9', 1, 0.5));
  for (const s of [-1, 1]) k.at(s * 1.35, 0, 0.7, s > 0 ? 0 : Math.PI, 1.4, () => P.lanternPost(k, '#3a3248', '#fde68a'));
}
/** Half a giant geode, crystals glittering inside. */
export function geode(k: Kit, _c: WorldCtx, o: { rock: C; a: C; b: C }): void {
  for (let i = 0; i < 11; i++) {
    const a = (i / 10) * Math.PI;
    k.rock(tone(o.rock, (i % 2) * 0.04), Math.cos(a) * 3.0, Math.sin(a) * 3.9 + 0.5, -0.4, 0.95, 0.85, 1.3, { ry: i, rz: a });
  }
  k.ball('#3c1f5f', 0, 0.9, -1.1, 2.7, 3.3, 0.8, { seg: 14, noAo: true });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU * 1.9;
    const r = 0.6 + (i / 24) * 1.75;
    const x = Math.cos(a) * r;
    const y = 2.1 + Math.sin(a) * r * 1.05;
    if (y < 0.3) continue;
    k.tilt(x, y, -0.55, 1.2 - (y - 2) * 0.25, 0, -x * 0.3, () => k.cone(i % 3 ? o.a : o.b, 0, 0.4, 0, 0.27, 0.95, { seg: 5, flat: true, mat: 'glow', glow: 0.75 + (i % 3) * 0.2 }));
  }
}

// ---------------------------------------------------------------- Metro City
/** A cluster of skyscrapers with a clock and an antenna. */
export function skyline(k: Kit, _c: WorldCtx, o: { a: C; b: C; c: C; lit: C }): void {
  const block = (x: number, z: number, w: number, h: number, c: C, n: number) => {
    k.block(c, x, 0, z, w, h, w, { b: 0.04 });
    k.block(tone(c, -0.1), x, h, z, w * 1.05, 0.2, w * 1.05, { b: 0.3 });
    const cols = 3;
    const rows = Math.floor(h / 0.72);
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      const on = hash(r, i, n) > 0.42;
      k.box(on ? o.lit : '#4b5b74', x - w * 0.3 + i * w * 0.3, 0.5 + r * 0.7, z + w / 2 + 0.01, w * 0.17, 0.4, 0.03, { mat: on ? 'glow' : 'gloss', glow: 1.05, b: 0.15, noAo: true });
      k.box(on ? '#4b5b74' : o.lit, x + (x > 0 ? -1 : 1) * (w / 2 + 0.01), 0.5 + r * 0.7, z - w * 0.3 + i * w * 0.3, 0.03, 0.4, w * 0.17, { mat: on ? 'gloss' : 'glow', glow: 1.05, b: 0.15, noAo: true });
    }
  };
  block(0, -0.6, 1.9, 5.6, o.a, 1);
  block(-2.3, -0.2, 1.7, 3.9, o.b, 2);
  block(2.3, -0.3, 1.7, 4.5, o.c, 3);
  k.block(tone(o.a, 0.04), 0, 5.7, -0.6, 1.2, 0.8, 1.2, { b: 0.1 });
  k.cyl('#94a3b8', 0, 7.1, -0.6, 0.04, 0.1, 1.5, { seg: 6, mat: 'metal' });
  k.ball('#ef4444', 0, 7.9, -0.6, 0.13, 0.13, 0.13, { mat: 'glow', glow: 2, seg: 8 });
  k.block('#dc4b3a', 2.3, 4.7, 0.3, 1.5, 0.7, 0.14, { b: 0.2 });
}
/** A Ferris wheel, turning slowly with its cabins upright enough. */
export function ferris(k: Kit, c: WorldCtx, o: { rim: C; leg: C; cabins: C[] }): void {
  for (const s of [-1, 1]) for (const z of [-0.55, 0.55]) k.box(o.leg, s * 1.1, 1.75, z - 0.2, 0.2, 4.0, 0.2, { rz: s * 0.54, b: 0.2 });
  k.block(tone(o.leg, -0.06), 0, 0, -0.2, 5.2, 0.35, 2.0, { b: 0.2 });
  k.block('#f8fafc', 2.5, 0.35, 0.7, 0.9, 1.0, 0.8, { b: 0.1 });
  k.block('#ef4444', 2.5, 1.35, 0.7, 1.2, 0.2, 1.1, { b: 0.3 });
  spin(c, k, 0, 3.35, -0.2, { axis: 'z', speed: 0.16, draw: (kk) => {
    for (const z of [-0.38, 0.38]) {
      kk.torus(o.rim, 0, 0, z, 2.75, 0.09, { seg: 26 });
      kk.torus(o.rim, 0, 0, z, 1.4, 0.05, { seg: 18 });
      for (let i = 0; i < 4; i++) kk.box(o.rim, 0, 0, z, 5.4, 0.08, 0.06, { rz: (i / 4) * Math.PI, b: 0.2 });
    }
    kk.cyl(o.leg, 0, 0, 0, 0.32, 0.32, 1.1, { rx: Math.PI / 2, seg: 12 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const col = o.cabins[i % o.cabins.length] as C;
      kk.ball(col, Math.cos(a) * 2.75, Math.sin(a) * 2.75, 0, 0.42, 0.42, 0.4, { seg: 9 });
      kk.ball('#eaf4ff', Math.cos(a) * 2.75, Math.sin(a) * 2.75, 0.1, 0.34, 0.24, 0.36, { seg: 8, mat: 'gloss' });
    }
  } });
}
/** A tower crane, its arm swinging over half a building. */
export function crane(k: Kit, c: WorldCtx): void {
  for (let y = 0; y < 3; y++) {
    k.block('#c3c8d2', 1.9, y * 1.15, -0.3, 2.9, 0.16, 2.4, { b: 0.2 });
    for (const [x, z] of [[0.6, -1.3], [3.2, -1.3], [0.6, 0.7], [3.2, 0.7]] as const) k.block('#9aa2b2', x, y * 1.15, z, 0.2, 1.2, 0.2, { b: 0.15 });
  }
  k.block('#d98a5a', 1.9, 0.16, -1.2, 2.6, 0.95, 0.2, { b: 0.1 });
  for (let i = 0; i < 9; i++) {
    k.box('#f2b41c', -1.9, 0.35 + i * 0.6, -0.3, 0.6, 0.07, 0.6, { b: 0.2 });
    k.box('#f2b41c', -1.9, 0.65 + i * 0.6, 0.0, 0.08, 0.75, 0.06, { rz: i % 2 ? 0.8 : -0.8, b: 0.2 });
  }
  for (const x of [-0.27, 0.27]) for (const z of [-0.27, 0.27]) k.box('#f2b41c', -1.9 + x, 2.8, -0.3 + z, 0.1, 5.6, 0.1, { b: 0.2 });
  spin(c, k, -1.9, 5.8, -0.3, { axis: 'y', speed: 0.1, draw: (kk) => {
    kk.box('#2b3648', 0.1, 0.2, 0.35, 0.55, 0.6, 0.55, { b: 0.15 });
    for (const y of [0.4, 0.85]) kk.box('#f2b41c', 1.3, y, 0, 5.6 - (y > 0.5 ? 1.4 : 0), 0.09, 0.3, { b: 0.2 });
    for (let i = 0; i < 9; i++) kk.box('#f2b41c', -1.1 + i * 0.52, 0.62, 0, 0.07, 0.6, 0.06, { rz: i % 2 ? 0.7 : -0.7, b: 0.2 });
    kk.box('#6b7386', -1.5, 0.3, 0, 0.7, 0.6, 0.6, { b: 0.15 });
    kk.cyl('#2b3648', 3.2, -0.5, 0, 0.025, 0.025, 1.9, { seg: 4 });
    kk.box('#dc4b3a', 3.2, -1.6, 0, 0.7, 0.45, 0.45, { b: 0.15 });
  } });
}
/** A rooftop water tower beside a giant rooftop billboard snake. */
export function waterTower(k: Kit, _c: WorldCtx, o: { brick: C; tank: C }): void {
  k.block(o.brick, 0, 0, -0.5, 5.6, 2.3, 2.2, { b: 0.05 });
  k.block(tone(o.brick, 0.08), 0, 2.3, -0.5, 5.8, 0.22, 2.4, { b: 0.3 });
  for (let i = 0; i < 5; i++) {
    k.box(i % 2 ? '#fde68a' : '#4b5b74', -2.1 + i * 1.05, 1.5, 0.61, 0.55, 0.6, 0.03, { mat: i % 2 ? 'glow' : 'gloss', glow: 1.05, b: 0.15 });
    k.box(i % 2 ? '#e0553f' : '#f8fafc', -2.1 + i * 1.05, 0.95, 0.85, 1.0, 0.12, 0.6, { b: 0.2, rx: 0.3 });
  }
  for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) k.box('#57606f', -1.5 + x, 3.2, -0.5 + z, 0.12, 1.6, 0.12, { b: 0.2 });
  k.cyl(o.tank, -1.5, 4.8, -0.5, 1.0, 1.05, 1.7, { seg: 12 });
  for (const y of [4.3, 5.2]) k.torus('#57606f', -1.5, y, -0.5, 1.05, 0.05, { rx: Math.PI / 2, seg: 14 });
  k.cone(tone(o.tank, -0.12), -1.5, 6.1, -0.5, 1.2, 0.95, { seg: 12 });
  k.box('#2b3648', 1.4, 3.6, -0.3, 2.5, 1.7, 0.16, { b: 0.1 });
  k.box('#fff6df', 1.4, 3.6, -0.2, 2.3, 1.5, 0.06, { b: 0.1 });
  for (let i = 0; i < 4; i++) k.ball(i % 2 ? '#86c232' : '#3f9a3c', 0.75 + i * 0.4, 3.45 + Math.sin(i * 1.5) * 0.24, -0.14, 0.27, 0.27, 0.05, { seg: 9 });
  k.ball('#ef4444', 2.25, 3.95, -0.14, 0.16, 0.16, 0.05, { seg: 8 });
}

// ---------------------------------------------------------------- Candy Kingdom
export function cake(k: Kit, _c: WorldCtx): void {
  const tiers: [number, number, C, C][] = [[3.0, 1.5, '#f6c48a', '#ff8fc0'], [2.15, 1.4, '#f3b9d6', '#ffffff'], [1.35, 1.25, '#f6c48a', '#8ee6cf']];
  let y = 0;
  tiers.forEach(([r, h, c, f], t) => {
    k.cyl(c, 0, y + h / 2, -0.4, r, r, h, { seg: 18 });
    k.cyl(f, 0, y + h - 0.06, -0.4, r + 0.08, r + 0.08, 0.3, { seg: 18, mat: 'gloss' });
    const n = 12 - t * 2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      k.caps(f, Math.cos(a) * r, y + h - 0.35 - hash(i, t) * 0.25, -0.4 + Math.sin(a) * r, 0.17, 0.3, { seg: 6, mat: 'gloss' });
      k.ball(['#e11d48', '#ffffff', '#8b5cf6'][t] as C, Math.cos(a + 0.2) * r * 0.97, y + h + 0.17, -0.4 + Math.sin(a + 0.2) * r * 0.97, 0.19, 0.19, 0.19, { seg: 7, mat: 'gloss' });
    }
    y += h;
  });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    k.cyl(['#60a5fa', '#facc15', '#f472b6'][i % 3] as C, Math.cos(a) * 0.75, y + 0.5, -0.4 + Math.sin(a) * 0.75, 0.1, 0.1, 0.9, { seg: 7 });
    k.cone('#ffcf5a', Math.cos(a) * 0.75, y + 1.15, -0.4 + Math.sin(a) * 0.75, 0.12, 0.38, { seg: 6, mat: 'glow', glow: 1.8 });
  }
}
export function gingerbread(k: Kit, _c: WorldCtx, burnt: boolean): void {
  const d = burnt ? '#7a4a2a' : '#c9793f';
  k.block(d, 0, 0, -0.5, 4.2, 2.3, 2.6, { b: 0.06 });
  for (const s of [-1, 1]) k.tilt(0, 3.25, -0.5 + s * 0.85, s * 0.85, 0, 0, () => {
    k.box('#8a4a24', 0, 0, 0, 4.9, 0.2, 2.5, { b: 0.3 });
    k.box('#fff8fb', 0, 0.12, 0, 4.7, 0.12, 2.3, { b: 0.4 });
    for (let i = 0; i < 10; i++) k.ball(['#f472b6', '#5eead4', '#facc15', '#a78bfa'][i % 4] as C, -2 + (i % 5), 0.2, i < 5 ? -0.5 : 0.5, 0.2, 0.14, 0.2, { seg: 7, mat: 'gloss' });
  });
  k.cyl(d, 0, 3.0, 0.82, 1.5, 1.5, 0.08, { rx: Math.PI / 2, seg: 3, rz: 0 });
  k.block('#7c3a1a', 0, 0, 0.82, 0.95, 1.45, 0.06, { b: 0.25 });
  k.torus('#ffffff', 0, 1.0, 0.86, 0.55, 0.08, { arc: Math.PI, seg: 10 });
  for (const s of [-1, 1]) {
    k.box('#ffe08a', s * 1.35, 1.3, 0.83, 0.7, 0.7, 0.05, { mat: burnt ? 'clay' : 'glow', glow: 1.1, b: 0.15 });
    k.box('#ffffff', s * 1.35, 1.3, 0.87, 0.08, 0.72, 0.03, { b: 0.2 });
    k.box('#ffffff', s * 1.35, 1.3, 0.87, 0.72, 0.08, 0.03, { b: 0.2 });
    k.at(s * 2.75, 0, 0.9, s > 0 ? 0 : Math.PI, 2.0, () => P.candyCane(k));
  }
  k.block('#e11d48', 1.3, 3.1, -1.1, 0.55, 1.6, 0.55, { b: 0.1, mat: 'gloss' });
  k.ball('#ffffff', 1.3, 4.75, -1.1, 0.42, 0.25, 0.42, { seg: 8 });
}
/** Ice-cream mountains with a chocolate fall between them. */
export function sundae(k: Kit, c: WorldCtx): void {
  k.cyl('#ffb3d4', 0, 0.9, -0.9, 2.6, 3.3, 1.8, { seg: 14 });
  for (const [x, y, r, col] of [[-1.7, 2.5, 1.5, '#ffe6b0'], [1.7, 2.6, 1.55, '#a9ecd6'], [0, 4.3, 1.55, '#ff9fc8']] as const) {
    k.ball(col, x, y, -1.1, r, r * 0.92, r, { seg: 13 });
    for (let i = 0; i < 8; i++) k.ball(col, x + Math.cos(i * 0.785) * r * 0.95, y - r * 0.5, -1.1 + Math.sin(i * 0.785) * r * 0.95, 0.38, 0.3, 0.38, { seg: 6 });
  }
  k.ball('#5a2c14', 0, 5.3, -1.1, 1.15, 0.5, 1.15, { seg: 12, mat: 'gloss' });
  k.ball('#e11d48', 0.1, 6.1, -1.1, 0.45, 0.45, 0.45, { seg: 11, mat: 'gloss' });
  k.cyl('#3f6b2a', 0.2, 6.8, -1.1, 0.03, 0.04, 0.7, { rz: -0.3, seg: 5 });
  k.tilt(1.9, 4.6, -1.3, 0, 0, -0.5, () => k.box('#e0a861', 0, 0.5, 0, 0.5, 2.6, 0.3, { b: 0.15 }));
  fall(c, k, 0, 3.2, 0.55, 1.2, 3.1);
  pool(c, k, 0, 0.06, 1.6, 1.9, 0.85);
  k.at(-3.0, 0, 1.2, 0, 1.7, () => P.lollipop(k, '#a78bfa'));
  k.at(3.0, 0, 1.2, 0, 1.9, () => P.lollipop(k, '#f472b6'));
}

// ---------------------------------------------------------------- Haunted Hollow
export function mansion(k: Kit, _c: WorldCtx, burnt: boolean, o: { wall: C; roof: C; lit: C }): void {
  const win = (x: number, y: number, z: number, w = 0.5) => {
    k.box(o.lit, x, y, z, w, 0.75, 0.04, { mat: burnt ? 'clay' : 'glow', glow: 1.25, b: 0.15 });
    k.box('#2a2240', x, y, z + 0.03, 0.06, 0.78, 0.03, { b: 0.2 });
    k.box('#2a2240', x, y, z + 0.03, w + 0.04, 0.06, 0.03, { b: 0.2 });
  };
  k.block(o.wall, 0, 0, -0.6, 4.8, 2.6, 2.2, { b: 0.05 });
  k.block(tone(o.wall, 0.04), -1.5, 2.6, -0.6, 1.8, 1.9, 1.9, { b: 0.05 });
  for (const [x, y, r, h, rz] of [[0.9, 3.4, 1.75, 1.7, 0.02], [-1.5, 5.4, 1.45, 2.3, -0.05]] as const) k.cone(o.roof, x, y, -0.6, r, h, { seg: 4, ry: Math.PI / 4, rz });
  k.cyl(tone(o.wall, -0.03), 2.5, 2.4, 0.1, 0.7, 0.78, 4.8, { seg: 8, rz: -0.03 });
  k.cone(o.roof, 2.6, 5.9, 0.1, 1.05, 2.3, { seg: 8, rz: -0.07 });
  for (const [x, y, z, w] of [[-1.9, 1.5, 0.52, 0.5], [-0.8, 1.5, 0.52, 0.5], [1.3, 1.5, 0.52, 0.5], [-1.5, 3.6, 0.37, 0.6], [2.5, 3.6, 0.86, 0.42], [2.5, 1.7, 0.9, 0.42]] as const) win(x, y, z, w);
  k.block('#3a2f55', 0.3, 0, 0.55, 0.85, 1.35, 0.06, { b: 0.2 });
  for (let i = 0; i < 3; i++) k.block('#8d86a8', 0.3, 0, 0.85 + i * 0.3, 1.3, 0.36 - i * 0.12, 0.32, { b: 0.15 });
  k.block('#5f5678', 0.9, 3.6, -1.0, 0.45, 1.5, 0.45, { b: 0.1 });
  for (const s of [-1, 1]) k.at(s * 3.2, 0, 1.3, s, 1.8, () => P.deadTree(k, '#5a4a62'));
}
export function giantPumpkin(k: Kit, _c: WorldCtx, o: { skin: C; glow: C }): void {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.314;
    k.ball(tone(o.skin, (i % 2) * 0.04 - 0.02), Math.cos(a) * 1.15, 2.1, -0.5 + Math.sin(a) * 0.95, 1.45, 2.05, 1.3, { seg: 10 });
  }
  k.cyl('#5f7a3a', 0.1, 4.5, -0.5, 0.2, 0.42, 1.1, { rz: -0.25, seg: 7 });
  for (let i = 0; i < 3; i++) k.torus('#5f7a3a', -0.9 - i * 0.55, 4.0 - i * 0.55, 0.1, 0.4, 0.07, { arc: 4, rz: i, seg: 9 });
  const z = 1.72;
  for (const s of [-1, 1]) k.cyl(o.glow, s * 0.95, 2.75, z - 0.12, 0.55, 0.55, 0.12, { rx: Math.PI / 2, rz: 0, ry: 0, seg: 3, mat: 'glow', glow: 1.7 });
  k.cyl(o.glow, 0, 2.15, z + 0.04, 0.24, 0.24, 0.12, { rx: Math.PI / 2, seg: 3, mat: 'glow', glow: 1.7 });
  for (let i = 0; i < 7; i++) {
    const t = (i - 3) / 3;
    k.box(o.glow, t * 1.3, 1.25 + t * t * 0.35 + (i % 2) * 0.12, z - Math.abs(t) * 0.22, 0.42, 0.42, 0.12, { rz: -t * 0.3 + 0.785, mat: 'glow', glow: 1.7, b: 0.1 });
  }
  for (const [x, s] of [[-3.0, 1.9], [2.9, 2.3], [2.1, 1.3]] as const) k.at(x, 0, 1.2, x > 0 ? -0.3 : 0.3, s, () => P.pumpkin(k, o.skin as string));
}
/** A bent old tree hung with lanterns, two hollow eyes in its trunk. */
export function hangingTree(k: Kit, _c: WorldCtx, o: { bark: C; light: C }): void {
  for (let i = 0; i < 5; i++) k.cyl(tone(o.bark, (i % 2) * 0.03), Math.sin(i * 0.5) * 0.5, 0.5 + i * 0.95, -0.3, 0.78 - i * 0.11, 0.92 - i * 0.11, 1.1, { seg: 8, rz: -0.12 });
  for (let i = 0; i < 6; i++) k.cone(o.bark, Math.cos(i * 1.05) * 1.1, 0.35, -0.3 + Math.sin(i * 1.05) * 1.0, 0.36, 1.6, { seg: 5, rz: Math.cos(i * 1.05) * 0.95, rx: -Math.sin(i * 1.05) * 0.95 });
  for (const s of [-1, 1]) k.ball('#1a1228', 0.1 + s * 0.3, 2.2, 0.42, 0.17, 0.26, 0.12, { seg: 7, noAo: true });
  k.ball('#1a1228', 0.1, 1.5, 0.52, 0.28, 0.2, 0.12, { seg: 7, noAo: true });
  const arms: [number, number, number, number][] = [[0.5, 4.4, -0.95, 3.0], [0.5, 4.5, 0.95, 2.9], [0.4, 3.4, 1.2, 2.3], [0.6, 3.6, -1.2, 2.2], [0.5, 4.8, -0.25, 2.2]];
  arms.forEach(([x, y, rz, l], i) => k.tilt(x, y, -0.3, 0.15 * (i % 2 ? 1 : -1), 0, rz, () => {
    k.cyl(o.bark, 0, l / 2, 0, 0.09, 0.26, l, { seg: 6 });
    k.tilt(0, l * 0.65, 0, 0, 0, 0.8, () => k.cyl(o.bark, 0, 0.5, 0, 0.04, 0.11, 1.0, { seg: 5 }));
    k.tilt(0, l * 0.85, 0, 0, 0, -0.7, () => k.cyl(o.bark, 0, 0.45, 0, 0.03, 0.09, 0.9, { seg: 5 }));
  }));
  for (const [x, y] of [[-2.2, 4.6], [-1.2, 3.5], [2.6, 4.7], [1.9, 3.3], [-2.9, 5.2], [3.3, 5.0]] as const) {
    k.cyl('#2a2238', x, y, 0.1, 0.02, 0.02, 1.0, { seg: 4 });
    k.box(o.light, x, y - 0.65, 0.1, 0.32, 0.42, 0.32, { mat: 'glow', glow: 1.7, b: 0.2 });
    k.cone('#2a2238', x, y - 0.35, 0.1, 0.27, 0.22, { seg: 4, ry: Math.PI / 4 });
  }
}
/** A leaning bell tower over a graveyard gate. */
export function bellTower(k: Kit, c: WorldCtx, o: { wall: C; roof: C; lit: C }): void {
  k.tilt(0, 0, -0.9, 0, 0, 0.05, () => {
    k.block(o.wall, 0, 0, 0, 1.9, 4.2, 1.9, { b: 0.06 });
    for (const y of [1.4, 2.8]) k.block(tone(o.wall, 0.06), 0, y, 0, 2.05, 0.2, 2.05, { b: 0.3 });
    for (const [x, z] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]] as const) k.block(o.wall, x, 4.2, z, 0.3, 1.3, 0.3, { b: 0.15 });
    k.cone(o.roof, 0, 6.5, 0, 1.75, 2.1, { seg: 4, ry: Math.PI / 4 });
    k.cyl(o.lit, 0, 3.5, 0.97, 0.52, 0.52, 0.08, { rx: Math.PI / 2, seg: 16, mat: 'glow', glow: 1.1 });
    k.box('#2a2240', 0.08, 3.62, 1.03, 0.07, 0.4, 0.03, { rz: -0.5, b: 0.2 });
    k.box('#2a2240', 0.0, 3.4, 1.03, 0.07, 0.3, 0.03, { rz: 0.9, b: 0.2 });
    spin(c, k, 0, 5.1, 0, { axis: 'y', speed: 0.5, draw: (kk) => { kk.cyl('#d9a441', 0, 0, 0, 0.24, 0.48, 0.65, { seg: 10, mat: 'metal' }); kk.ball('#8a6220', 0, -0.35, 0, 0.13, 0.13, 0.13, { seg: 7 }); } });
  });
  for (const s of [-1, 1]) {
    k.block(tone(o.wall, -0.04), s * 1.7, 0, 1.2, 0.55, 2.0, 0.55, { b: 0.12 });
    k.ball(o.lit, s * 1.7, 2.25, 1.2, 0.26, 0.26, 0.26, { mat: 'glow', glow: 1.5, seg: 8 });
    for (let i = 0; i < 4; i++) {
      k.cyl('#2f2945', s * (2.2 + i * 0.38), 0.65, 1.2, 0.035, 0.035, 1.3, { seg: 5 });
      k.cone('#2f2945', s * (2.2 + i * 0.38), 1.4, 1.2, 0.08, 0.2, { seg: 4 });
    }
    k.box('#2f2945', s * 2.8, 1.0, 1.2, 1.5, 0.07, 0.06, { b: 0.2 });
  }
}

// ---------------------------------------------------------------- Sky Islands
export function marbleTemple(k: Kit, _c: WorldCtx, o: { stone: C; roof: C; gold: C }): void {
  for (let i = 0; i < 3; i++) k.block(tone(o.stone, -0.02 * i), 0, i * 0.26, -0.3, 6.2 - i * 0.6, 0.27, 3.6 - i * 0.5, { b: 0.2 });
  for (let i = 0; i < 6; i++) for (const z of [0.75, -1.4]) {
    const x = -2.2 + i * 0.88;
    k.cyl(o.stone, x, 2.1, z, 0.22, 0.27, 2.7, { seg: 9 });
    k.cyl(o.gold, x, 3.45, z, 0.34, 0.24, 0.18, { seg: 9, mat: 'gloss' });
    k.cyl(tone(o.stone, -0.04), x, 0.86, z, 0.34, 0.36, 0.18, { seg: 9 });
  }
  k.block('#dfe8f5', 0, 0.78, -0.6, 3.4, 2.7, 1.2, { b: 0.05 });
  k.block('#ffe9a8', 0, 0.78, 0.02, 0.9, 1.9, 0.04, { mat: 'glow', glow: 1.05, b: 0.15 });
  k.block(o.stone, 0, 3.54, -0.3, 5.6, 0.45, 3.0, { b: 0.12 });
  for (let i = 0; i < 6; i++) k.block(i % 2 ? o.roof : tone(o.roof, 0.04), 0, 3.99 + i * 0.26, -0.3, 5.7 - i * 1.0, 0.27, 3.1 - i * 0.14, { b: 0.1 });
  k.ball(o.gold, 0, 4.55, 1.28, 0.34, 0.34, 0.12, { seg: 12, mat: 'gloss' });
  for (let i = 0; i < 8; i++) k.cone(o.gold, Math.cos(i * 0.785) * 0.5, 4.55 + Math.sin(i * 0.785) * 0.5, 1.28, 0.07, 0.24, { rz: i * 0.785 - Math.PI / 2, seg: 4, mat: 'gloss' });
}
/** An airship bobbing at its mooring mast. */
export function airship(k: Kit, c: WorldCtx, o: { a: C; b: C; wood: C }): void {
  for (let i = 0; i < 6; i++) k.box(o.wood, 2.7, 0.5 + i * 0.75, -0.6, 0.9 - i * 0.1, 0.08, 0.9 - i * 0.1, { b: 0.2 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) k.box(o.wood, 2.7 + s * 0.26, 2.2, -0.6 + z * 0.26, 0.12, 4.6, 0.12, { rz: s * 0.06, b: 0.2 });
  spin(c, k, -0.4, 4.4, -0.2, { bob: 0.28, draw: (kk) => {
    for (let i = 0; i < 9; i++) {
      const t = (i - 4) / 4.4;
      const r = 1.35 * Math.sqrt(1 - t * t);
      kk.cyl(i % 2 ? o.a : o.b, t * 3.0, 0, 0, r * 1.0, r * (i < 4 ? 0.9 : 1.08), 0.72, { rz: Math.PI / 2, seg: 14 });
    }
    kk.cone(o.a, 3.2, 0, 0, 0.5, 0.7, { rz: -Math.PI / 2, seg: 10 });
    for (let i = 0; i < 3; i++) kk.tilt(-2.7, 0, 0, (i / 3) * TAU, 0, 0, () => kk.box(o.a, 0, 1.15, 0, 1.0, 1.0, 0.1, { b: 0.2, rz: 0.3 }));
    kk.box(o.wood, 0.1, -1.95, 0, 2.4, 0.7, 0.9, { b: 0.2 });
    kk.box(tone(o.wood, 0.08), 0.1, -1.58, 0, 2.6, 0.12, 1.1, { b: 0.3 });
    for (const x of [-0.9, 1.1]) for (const z of [-0.45, 0.45]) kk.cyl('#5b4630', x, -1.3, z, 0.02, 0.02, 0.7, { seg: 4 });
    for (const x of [-0.5, 0.1, 0.7]) kk.ball('#ffe9a8', x, -1.95, 0.46, 0.14, 0.14, 0.03, { seg: 8, mat: 'glow', glow: 1.2 });
  } });
}
export function rainbowGate(k: Kit, c: WorldCtx, o: { cloud: C }): void {
  ['#ef5350', '#ff9f43', '#ffd93d', '#4ccb6a', '#45a9f5', '#a56bf0'].forEach((col, i) => k.torus(col, 0, 0.2, -0.3, 3.5 - i * 0.28, 0.16, { arc: Math.PI, seg: 26 }));
  for (const s of [-1, 1]) for (const [dx, y, r] of [[0, 0.4, 0.95], [0.75, 0.3, 0.7], [-0.75, 0.3, 0.65], [0.2, 0.95, 0.6]] as const) k.ball(o.cloud, s * 2.8 + dx, y, 0, r, r * 0.8, r * 0.9, { seg: 9 });
  spin(c, k, 0, 1.7, -0.3, { axis: 'y', speed: 0.5, bob: 0.2, draw: (kk) => {
    kk.ball('#ffe066', 0, 0, 0, 0.55, 0.55, 0.55, { mat: 'glow', glow: 1.3, seg: 12 });
    for (let i = 0; i < 8; i++) kk.cone('#ffe066', Math.cos(i * 0.785) * 0.85, Math.sin(i * 0.785) * 0.85, 0, 0.14, 0.42, { rz: i * 0.785 - Math.PI / 2, seg: 5, mat: 'glow', glow: 1.3 });
  } });
}
/** A beanstalk twisting up into a cloud with a house on it. */
export function beanstalk(k: Kit, _c: WorldCtx): void {
  for (let i = 0; i < 22; i++) {
    const a = i * 0.55;
    const y = i * 0.23 + 0.2;
    k.ball('#5cb04a', Math.cos(a) * 0.45, y, -0.3 + Math.sin(a) * 0.45, 0.34, 0.3, 0.34, { seg: 7 });
    k.ball('#4a9a3e', -Math.cos(a) * 0.4, y, -0.3 - Math.sin(a) * 0.4, 0.26, 0.26, 0.26, { seg: 7 });
    if (i % 2 === 0) k.ball('#7fd05f', Math.cos(a) * 1.15, y + 0.15, -0.3 + Math.sin(a) * 1.0, 0.62, 0.1, 0.36, { seg: 8, ry: -a, rz: 0.35 });
  }
  for (const [x, y, r] of [[0, 5.3, 1.35], [1.4, 5.1, 1.0], [-1.4, 5.15, 1.05], [2.4, 5.0, 0.65], [-2.4, 5.0, 0.7]] as const) k.ball('#ffffff', x, y, -0.3, r, r * 0.55, r, { seg: 10 });
  k.at(0.1, 5.85, -0.2, 0.15, 1.5, () => P.cottage(k, '#fff3dc', '#e0553f'));
  for (const s of [-1, 1]) k.at(s * 2.3, 0, 0.7, 0, 1.6, () => P.bush(k, '#5cb04a', 1, '#f9a8d4'));
}

// ---------------------------------------------------------------- Neon Grid
export function neonTower(k: Kit, _c: WorldCtx, o: { body: C; a: C; b: C }): void {
  const block = (x: number, z: number, w: number, y0: number, h: number, c: C) => {
    k.block(o.body, x, y0, z, w, h, w, { b: 0.03, mat: 'gloss' });
    for (const s of [-1, 1]) {
      k.box(c, x + s * (w / 2), y0 + h / 2, z + w / 2, 0.06, h, 0.06, { mat: 'glow', glow: 1.7, b: 0.1 });
      k.box(c, x + s * (w / 2), y0 + h / 2, z - w / 2, 0.06, h, 0.06, { mat: 'glow', glow: 1.7, b: 0.1 });
    }
    k.box(c, x, y0 + h, z + w / 2, w, 0.06, 0.06, { mat: 'glow', glow: 1.7, b: 0.1 });
    for (const s of [-1, 1]) k.box(c, x + s * (w / 2), y0 + h, z, 0.06, 0.06, w, { mat: 'glow', glow: 1.7, b: 0.1 });
    for (let i = 1; i < h / 0.55; i++) for (let j = 0; j < 3; j++) if (hash(i, j, Math.round(x * 3)) > 0.45) k.box(c === o.a ? o.b : o.a, x - w * 0.27 + j * w * 0.27, y0 + i * 0.5, z + w / 2 + 0.01, w * 0.16, 0.16, 0.02, { mat: 'glow', glow: 0.9, b: 0.1 });
  };
  block(0, -0.6, 2.0, 0, 3.4, o.a);
  block(0, -0.6, 1.3, 3.4, 2.0, o.b);
  block(-2.4, -0.1, 1.5, 0, 2.6, o.b);
  block(2.4, -0.2, 1.5, 0, 3.3, o.b);
  k.cyl(o.a, 0, 6.3, -0.6, 0.03, 0.09, 1.8, { seg: 5, mat: 'glow', glow: 1.8 });
}
/** A wireframe planet turning over its projector. */
export function holoGlobe(k: Kit, c: WorldCtx, o: { body: C; a: C; b: C }): void {
  k.cyl(o.body, 0, 0.3, -0.2, 1.4, 1.9, 0.6, { seg: 12, mat: 'gloss' });
  k.torus(o.a, 0, 0.62, -0.2, 1.35, 0.06, { rx: Math.PI / 2, seg: 20, mat: 'glow', glow: 1.9 });
  k.torus(o.b, 0, 0.1, -0.2, 1.95, 0.06, { rx: Math.PI / 2, seg: 20, mat: 'glow', glow: 1.9 });
  spin(c, k, 0, 3.5, -0.2, { axis: 'y', speed: 0.35, bob: 0.12, draw: (kk) => {
    kk.ball('#123a5a', 0, 0, 0, 1.75, 1.75, 1.75, { seg: 14, mat: 'gloss' });
    for (let i = 0; i < 5; i++) kk.torus(o.a, 0, 0, 0, 1.8, 0.03, { ry: (i / 5) * Math.PI, seg: 22, mat: 'glow', glow: 1.5 });
    for (const y of [-1.0, 0, 1.0]) kk.torus(o.a, 0, y, 0, Math.sqrt(1.8 * 1.8 - y * y), 0.03, { rx: Math.PI / 2, seg: 22, mat: 'glow', glow: 1.5 });
    kk.torus(o.b, 0, 0, 0, 2.7, 0.07, { rx: Math.PI / 2 - 0.4, seg: 28, mat: 'glow', glow: 1.9 });
    kk.ball(o.b, 2.6, 0.5, 0.6, 0.2, 0.2, 0.2, { mat: 'glow', glow: 2, seg: 8 });
  } });
}
/** An arcade cabinet the size of a house, a snake on its screen. */
export function arcade(k: Kit, _c: WorldCtx, o: { body: C; a: C; b: C }): void {
  k.block(o.body, 0, 0, -0.8, 3.4, 2.3, 2.4, { b: 0.06, mat: 'gloss' });
  k.block(o.body, 0, 2.3, -1.1, 3.4, 2.9, 1.7, { b: 0.06, mat: 'gloss' });
  k.block(tone(o.body, 0.1), 0, 5.2, -0.7, 3.5, 0.95, 2.1, { b: 0.1, mat: 'gloss' });
  k.box(o.b, 0, 5.68, 0.37, 3.0, 0.62, 0.05, { mat: 'glow', glow: 1.3, b: 0.15 });
  k.box('#07131f', 0, 3.75, -0.24, 2.8, 2.3, 0.08, { b: 0.08, noAo: true });
  for (const [x, y] of [[-0.9, 3.1], [-0.6, 3.1], [-0.3, 3.1], [-0.3, 3.4], [-0.3, 3.7], [0, 3.7], [0.3, 3.7], [0.3, 4.0], [0.3, 4.3]] as const) k.box('#7dff6a', x, y, -0.18, 0.27, 0.27, 0.04, { mat: 'glow', glow: 1.5, b: 0.1 });
  k.box('#ff5a6a', 0.9, 4.3, -0.18, 0.25, 0.25, 0.04, { mat: 'glow', glow: 1.7, b: 0.1 });
  k.tilt(0, 2.45, 0.45, 0.3, 0, 0, () => {
    k.box(tone(o.body, 0.12), 0, 0, 0, 3.4, 0.25, 1.3, { b: 0.2, mat: 'gloss' });
    k.cyl('#cbd5e1', -0.8, 0.4, 0, 0.06, 0.06, 0.6, { seg: 6, mat: 'metal' });
    k.ball('#ef4444', -0.8, 0.78, 0, 0.22, 0.22, 0.22, { seg: 9, mat: 'gloss' });
    for (let i = 0; i < 4; i++) k.cyl([o.a, o.b, '#facc15', '#7dff6a'][i] as C, 0.2 + (i % 2) * 0.55, 0.16, i < 2 ? -0.25 : 0.25, 0.17, 0.17, 0.12, { seg: 10, mat: 'glow', glow: 1.2 });
  });
  for (const s of [-1, 1]) {
    k.box(o.a, s * 1.73, 2.6, -0.05, 0.05, 5.2, 0.08, { mat: 'glow', glow: 1.8, b: 0.1 });
    k.at(s * 2.8, 0, 0.5, 0, 1.9, () => P.speaker(k, o.body, s > 0 ? o.b : o.a));
  }
}

// ---------------------------------------------------------------- Clockwork Citadel
export function clockTower(k: Kit, c: WorldCtx, o: { brass: C; iron: C; face: C }): void {
  k.block(o.iron, 0, 0, -0.5, 3.0, 1.1, 2.6, { b: 0.08, mat: 'metal' });
  k.block(tone(o.brass, -0.04), 0, 1.1, -0.5, 2.3, 2.1, 2.1, { b: 0.05, mat: 'metal' });
  k.block(o.iron, 0, 3.2, -0.5, 2.7, 0.3, 2.5, { b: 0.2, mat: 'metal' });
  k.block(o.brass, 0, 3.5, -0.5, 2.5, 2.3, 2.3, { b: 0.06, mat: 'metal' });
  k.block(o.iron, 0, 5.8, -0.5, 2.8, 0.25, 2.6, { b: 0.2, mat: 'metal' });
  k.cone(tone(o.brass, -0.08), 0, 6.85, -0.5, 1.9, 1.7, { seg: 4, ry: Math.PI / 4, mat: 'metal' });
  for (const x of [-1.2, 1.2]) for (const y of [1.1, 3.5]) k.box(o.iron, x, y + 1.1, 0.62, 0.24, 2.3, 0.24, { b: 0.15, mat: 'metal' });
  k.cyl(o.iron, 0, 4.65, 0.7, 1.02, 1.02, 0.14, { rx: Math.PI / 2, seg: 24, mat: 'metal' });
  k.cyl(o.face, 0, 4.65, 0.79, 0.9, 0.9, 0.06, { rx: Math.PI / 2, seg: 24, mat: 'glow', glow: 1.0 });
  for (let i = 0; i < 12; i++) k.box('#3a2a14', Math.cos(i * 0.5236) * 0.74, 4.65 + Math.sin(i * 0.5236) * 0.74, 0.83, 0.17, 0.05, 0.02, { rz: i * 0.5236, b: 0.1 });
  for (const [l, s] of [[0.66, -0.7], [0.44, -0.1]] as const) spin(c, k, 0, 4.65, 0.86, { axis: 'z', speed: s, draw: (kk) => kk.box('#3a2a14', 0, l / 2, 0, 0.08, l, 0.03, { b: 0.2 }) });
  k.block('#ffcf6b', 0, 0.1, 0.82, 0.8, 0.85, 0.05, { mat: 'glow', glow: 1.3, b: 0.2 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl(i % 2 ? o.iron : o.brass, s * 2.4, 0.4 + i * 0.75, -0.3, 0.45 - i * 0.05, 0.5 - i * 0.05, 0.75, { seg: 10, mat: 'metal' });
}
export function gearWorks(k: Kit, c: WorldCtx, o: { brass: C; iron: C }): void {
  k.block(o.iron, 0, 0, -0.9, 6.4, 0.5, 1.6, { b: 0.15, mat: 'metal' });
  for (const x of [-2.7, 0.1, 2.7]) k.block(o.iron, x, 0.5, -1.4, 0.4, 4.6, 0.4, { b: 0.15, mat: 'metal' });
  k.block(o.iron, 0, 5.0, -1.4, 6.2, 0.35, 0.5, { b: 0.2, mat: 'metal' });
  const g: [number, number, number, number, C][] = [[-1.0, 2.9, 2.1, 0.22, o.brass], [1.95, 4.0, 1.25, -0.37, tone(o.brass, 0.07)], [1.75, 1.5, 1.15, -0.4, tone(o.brass, -0.08)]];
  for (const [x, y, r, s, col] of g) spin(c, k, x, y, -0.7, { axis: 'z', speed: s, draw: (kk) => kk.tilt(0, 0, 0, Math.PI / 2, 0, 0, () => P.gearShape(kk, col, r, Math.round(r * 8), 0.34, o.iron)) });
  for (let i = 0; i < 4; i++) k.at(-2.8 + i * 0.75, 0, 1.3 + (i % 2) * 0.35, i, 1.0, () => (i % 2 ? P.barrel(k) : P.crate(k, '#9a6a3a')));
}
export function locomotive(k: Kit, c: WorldCtx, o: { body: C; brass: C; iron: C }): void {
  for (const z of [-0.95, 0.35]) k.box(o.iron, 0, 0.08, z - 0.2, 7.2, 0.14, 0.14, { mat: 'metal', b: 0.2 });
  for (let i = 0; i < 10; i++) k.box('#6b4a2f', -3.3 + i * 0.73, 0.03, -0.5, 0.3, 0.08, 2.0, { b: 0.2 });
  k.box(o.iron, 0, 0.95, -0.5, 5.8, 0.35, 1.7, { b: 0.15, mat: 'metal' });
  k.cyl(o.body, 0.8, 2.0, -0.5, 0.95, 0.95, 3.7, { rz: Math.PI / 2, seg: 14, mat: 'metal' });
  for (const x of [-0.6, 0.6, 1.8]) k.cyl(o.brass, x, 2.0, -0.5, 1.0, 1.0, 0.16, { rz: Math.PI / 2, seg: 14, mat: 'metal' });
  k.cyl(o.iron, 2.72, 2.0, -0.5, 0.98, 0.98, 0.2, { rz: Math.PI / 2, seg: 14, mat: 'metal' });
  k.ball('#ffe6a0', 2.9, 2.3, -0.5, 0.36, 0.36, 0.36, { mat: 'glow', glow: 1.6, seg: 10 });
  k.box(o.body, -2.0, 2.4, -0.5, 1.7, 2.6, 1.9, { b: 0.08, mat: 'metal' });
  k.box(o.iron, -2.0, 3.8, -0.5, 2.1, 0.22, 2.3, { b: 0.3, mat: 'metal' });
  k.box('#ffcf6b', -2.0, 2.9, 0.47, 0.95, 0.8, 0.05, { mat: 'glow', glow: 1.2, b: 0.15 });
  k.cyl(o.iron, 2.0, 3.35, -0.5, 0.5, 0.28, 1.2, { seg: 10, mat: 'metal' });
  k.ball(o.brass, 0.5, 3.05, -0.5, 0.42, 0.5, 0.42, { seg: 10, mat: 'metal' });
  for (const x of [-2.2, -0.9, 0.4]) {
    k.cyl(o.brass, x, 0.75, 0.42, 0.72, 0.72, 0.18, { rx: Math.PI / 2, seg: 16, mat: 'metal' });
    k.cyl(o.iron, x, 0.75, 0.52, 0.28, 0.28, 0.12, { rx: Math.PI / 2, seg: 10, mat: 'metal' });
  }
  k.box(o.iron, -0.9, 0.75, 0.62, 2.9, 0.14, 0.1, { mat: 'metal', b: 0.2 });
  for (const x of [1.7, 2.5]) k.cyl(o.brass, x, 0.48, 0.42, 0.42, 0.42, 0.16, { rx: Math.PI / 2, seg: 12, mat: 'metal' });
  k.cone(o.iron, 3.3, 0.45, -0.5, 0.9, 0.9, { rz: -Math.PI / 2, seg: 4, mat: 'metal' });
  smoke(c, k, 2.0, 4.0, -0.5);
}
export function furnaces(k: Kit, c: WorldCtx, o: { brick: C; iron: C; brass: C }): void {
  k.block(o.brick, 0, 0, -0.7, 5.8, 2.1, 2.0, { b: 0.05 });
  k.block(o.iron, 0, 2.1, -0.7, 6.0, 0.25, 2.2, { b: 0.25, mat: 'metal' });
  for (const x of [-1.8, 0, 1.8]) {
    k.cyl('#ff9a3c', x, 0.85, 0.32, 0.62, 0.62, 0.06, { rx: Math.PI / 2, seg: 14, mat: 'glow', glow: 1.7 });
    k.torus(o.brass, x, 0.85, 0.36, 0.66, 0.12, { seg: 14, mat: 'metal' });
    for (const y of [-0.25, 0, 0.25]) k.box(o.iron, x, 0.85 + y, 0.4, 1.1, 0.06, 0.05, { mat: 'metal', b: 0.2 });
  }
  for (const [x, h] of [[-2.0, 3.6], [0.1, 4.6], [2.1, 3.2]] as const) {
    k.cyl(tone(o.brick, -0.04), x, 2.3 + h / 2, -0.8, 0.42, 0.6, h, { seg: 10 });
    for (const t of [0.35, 0.95]) k.cyl(o.brass, x, 2.3 + h * t, -0.8, 0.62 - t * 0.12, 0.64 - t * 0.12, 0.22, { seg: 10, mat: 'metal' });
  }
  smoke(c, k, 0.1, 6.9, -0.8);
}

// ---------------------------------------------------------------- Lunar Base
export function rocket(k: Kit, c: WorldCtx, o: { hull: C; trim: C; win: C }): void {
  k.cyl('#8b909c', 0, 0.15, -0.4, 2.4, 2.6, 0.3, { seg: 14 });
  for (let i = 0; i < 8; i++) k.box(i % 2 ? '#facc15' : '#2b2f3a', Math.cos(i * 0.785) * 2.2, 0.32, -0.4 + Math.sin(i * 0.785) * 2.2, 0.5, 0.04, 0.3, { ry: -i * 0.785, b: 0.2 });
  k.cyl(o.hull, 0, 2.8, -0.4, 0.95, 0.85, 3.6, { seg: 14 });
  k.cyl(o.hull, 0, 5.1, -0.4, 0.62, 0.95, 1.0, { seg: 14 });
  k.cone(o.trim, 0, 6.3, -0.4, 0.64, 1.5, { seg: 14 });
  for (const y of [1.35, 4.5]) k.cyl(o.trim, 0, y, -0.4, 0.97, 0.97, 0.26, { seg: 14 });
  for (const y of [2.6, 3.7]) {
    k.cyl('#cbd5e1', 0, y, 0.5, 0.36, 0.36, 0.12, { rx: Math.PI / 2, seg: 14, mat: 'metal' });
    k.cyl(o.win, 0, y, 0.57, 0.26, 0.26, 0.05, { rx: Math.PI / 2, seg: 12, mat: 'glow', glow: 1.1 });
  }
  for (let i = 0; i < 3; i++) k.tilt(0, 0, -0.4, 0, (i / 3) * TAU + Math.PI / 2, 0, () => {
    k.box(o.trim, 1.25, 1.3, 0, 1.0, 1.5, 0.18, { b: 0.2, rz: -0.35 });
    k.box(o.trim, 1.6, 0.7, 0, 0.3, 0.9, 0.2, { b: 0.2 });
  });
  k.cyl('#4b5563', 0, 0.75, -0.4, 0.45, 0.7, 0.5, { seg: 12, mat: 'metal' });
  for (let i = 0; i < 7; i++) k.box('#dc4b3a', 2.5, 0.6 + i * 0.75, -0.9, 0.7, 0.07, 0.7, { b: 0.2 });
  for (const x of [2.2, 2.8]) k.box('#dc4b3a', x, 2.8, -0.9, 0.1, 5.2, 0.1, { b: 0.2 });
  k.box('#dc4b3a', 1.7, 4.2, -0.8, 1.3, 0.14, 0.4, { b: 0.2 });
  void c;
}
export function bigDish(k: Kit, c: WorldCtx, o: { body: C; dish: C }): void {
  k.cyl(o.body, 0, 0.5, -0.3, 1.7, 2.1, 1.0, { seg: 10 });
  for (let i = 0; i < 5; i++) k.box('#7dd3fc', Math.cos(0.5 + i * 0.54) * 1.9, 0.55, -0.3 + Math.sin(0.5 + i * 0.54) * 1.9, 0.5, 0.3, 0.08, { ry: -(0.5 + i * 0.54) + Math.PI / 2, mat: 'glow', glow: 1.1, b: 0.2 });
  spin(c, k, 0, 1.0, -0.3, { axis: 'y', speed: 0.12, draw: (kk) => {
    for (const s of [-1, 1]) kk.box(o.body, s * 0.8, 1.1, 0, 0.3, 2.3, 0.6, { b: 0.15, rz: s * 0.1 });
    kk.tilt(0, 2.7, 0, 0.95, 0, 0, () => {
      for (let i = 0; i < 4; i++) kk.cyl(tone(o.dish, -i * 0.02), 0, 0.2 + i * 0.26, 0, 1.2 + i * 0.56, 0.7 + i * 0.56, 0.27, { seg: 18 });
      kk.cyl(tone(o.dish, 0.06), 0, 1.12, 0, 2.5, 2.5, 0.05, { seg: 18 });
      for (let i = 0; i < 3; i++) kk.tilt(0, 1.0, 0, 0, (i / 3) * TAU, 0, () => kk.cyl('#94a3b8', 0.75, 0.75, 0, 0.05, 0.05, 2.0, { rz: 0.78, seg: 5 }));
      kk.ball('#ef4444', 0, 2.5, 0, 0.26, 0.26, 0.26, { mat: 'glow', glow: 1.9, seg: 9 });
    });
  } });
}
export function saucer(k: Kit, c: WorldCtx, o: { hull: C; light: C; rock: C }): void {
  for (let i = 0; i < 9; i++) k.rock(tone(o.rock, hash(i, 1) * 0.06), Math.cos(i * 0.7) * 3.2, 0.25, -0.5 + Math.sin(i * 0.7) * 1.9, 0.8, 0.5 + hash(i, 3) * 0.5, 0.7, { ry: i });
  k.tilt(0, 2.0, -0.5, 0.12, 0, 0.3, () => {
    k.ball(o.hull, 0, 0, 0, 3.0, 0.62, 2.8, { seg: 18, mat: 'metal' });
    k.cyl(tone(o.hull, 0.08), 0, 0.2, 0, 1.9, 2.5, 0.45, { seg: 18, mat: 'metal' });
    k.dome('#8be8ff', 0, 0.4, 0, 1.35, 1.3, 1.35, { seg: 14, mat: 'gloss' });
    k.ball('#5fbf5a', 0, 0.85, 0.35, 0.45, 0.5, 0.42, { seg: 9 });
    for (const s of [-1, 1]) k.ball('#14202a', s * 0.17, 0.98, 0.74, 0.12, 0.17, 0.06, { seg: 7, noAo: true });
    for (let i = 0; i < 10; i++) k.ball(i % 2 ? o.light : '#facc15', Math.cos(i * 0.628) * 2.62, 0.16, Math.sin(i * 0.628) * 2.45, 0.19, 0.16, 0.19, { mat: 'glow', glow: 1.7, seg: 7 });
  });
  smoke(c, k, 2.2, 2.2, -0.5);
}
export function greenhouses(k: Kit, _c: WorldCtx, o: { body: C; glass: C }): void {
  for (const [x, z, s] of [[0, -0.6, 2.7], [-2.6, 0.5, 1.5], [2.7, 0.4, 1.7]] as const) {
    k.cyl(o.body, x, 0.3 * s * 0.5, z, s * 0.86, s * 0.9, 0.3 * s, { seg: 16 });
    k.dome(o.glass, x, 0.3 * s, z, s * 0.82, s * 0.95, s * 0.82, { seg: 16, mat: 'gloss' });
    for (let i = 0; i < 4; i++) k.torus(o.body, x, 0.3 * s, z, s * 0.84, 0.05, { arc: Math.PI, ry: (i / 4) * Math.PI, seg: 14 });
    k.cyl('#86efac', x, 0.3 * s + 0.04, z, s * 0.84, s * 0.84, 0.08, { seg: 16, mat: 'glow', glow: 0.9 });
  }
  k.cyl(o.body, -1.5, 0.6, 0.3, 0.45, 0.45, 1.6, { rz: Math.PI / 2, seg: 10 });
  k.cyl(o.body, 1.5, 0.6, 0.2, 0.45, 0.45, 1.6, { rz: Math.PI / 2, seg: 10 });
  k.block(o.body, 0, 0, 1.5, 1.3, 1.3, 0.8, { b: 0.15 });
  k.block('#7dd3fc', 0, 0.1, 1.92, 0.7, 0.95, 0.04, { mat: 'glow', glow: 1.1, b: 0.2 });
}
