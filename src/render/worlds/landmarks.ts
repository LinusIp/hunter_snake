/**
 * The four landmarks of each world: big silhouettes beyond the rim that players steer by. Each is drawn facing +z (the
 * board) about a headland some 7 wide and 5 deep, 4 to 8 cells tall. They cast no shadows and lose their hidden sides,
 * so they can be rich without costing much.
 */
import * as THREE from 'three';
import { hash, tone, type Kit } from './kit.ts';
import type { AnimSpec, WorldCtx } from './island.ts';
import * as P from './props.ts';

type C = THREE.ColorRepresentation;
const TAU = Math.PI * 2;

/** An animated part at a point of the current frame. */
export function spin(c: WorldCtx, k: Kit, x: number, y: number, z: number, a: Omit<AnimSpec, 'pos'>): void {
  const w = k.where(x, y, z);
  c.anims.push({ ...a, pos: [w.pos.x, w.pos.y, w.pos.z], rot: [a.rot?.[0] ?? 0, w.ry + (a.rot?.[1] ?? 0), a.rot?.[2] ?? 0], scale: w.s * (a.scale ?? 1) });
}
export function fall(c: WorldCtx, k: Kit, x: number, y: number, z: number, w: number, h: number): void {
  const p = k.where(x, y, z);
  c.falls.push({ pos: p.pos, ry: p.ry, w: w * p.s, h: h * p.s });
}
export function pool(c: WorldCtx, k: Kit, x: number, y: number, z: number, rx: number, rz = rx): void {
  const p = k.where(x, y, z);
  const turned = Math.abs(Math.sin(p.ry)) > 0.5;
  c.pools.push({ pos: p.pos, rx: (turned ? rz : rx) * p.s, rz: (turned ? rx : rz) * p.s });
}
export function smoke(c: WorldCtx, k: Kit, x: number, y: number, z: number): void {
  c.smokes.push(k.where(x, y, z).pos);
}

/** A cliff of stepped blocks, `w` wide and `h` tall, its face at z = 0 and its steps behind. */
export function cliff(k: Kit, o: { w: number; h: number; rock: C; top: C; seed?: number; gap?: number }): void {
  const n = Math.round(o.w / 1.15);
  for (let i = 0; i < n; i++)
    for (let r = 0; r < 2; r++) {
      const x = -o.w / 2 + (i + 0.5) * (o.w / n);
      const mid = 1 - Math.abs(x) / (o.w * 0.62);
      const h = Math.max(0.8, o.h * (0.45 + mid * 0.55) * (0.82 + hash(i, r, o.seed ?? 1) * 0.3)) + r * 0.5;
      const back = Math.abs(x) < (o.gap ?? 0) ? -0.45 : 0;
      const z = -r * 1.1 - 0.5 + back + (hash(i, r, 7) - 0.5) * 0.35;
      const w = o.w / n + 0.08;
      k.box(tone(o.rock, (hash(i, r, 9) - 0.5) * 0.07), x, h * 0.28, z, w, h * 0.56, 1.25, { b: 0.1 });
      k.box(tone(o.rock, (hash(i, r, 10) - 0.5) * 0.07 + 0.02), x + (hash(i, r) - 0.5) * 0.12, h * 0.77, z - 0.06, w * 0.94, h * 0.46, 1.15, { b: 0.12 });
      k.box(o.top, x, h + 0.05, z - 0.04, w * 1.02, 0.2, 1.25, { b: 0.35 });
    }
}

// ---------------------------------------------------------------- shared shapes
/** A watchtower with a lit balcony and a pointed hat. */
export function tower(k: Kit, o: { wall: C; roof: C; light: C; h?: number; r?: number; burnt?: boolean }): void {
  const h = o.h ?? 5;
  const r = o.r ?? 0.9;
  k.cyl(o.wall, 0, h / 2, 0, r * 0.78, r, h, { seg: 10 });
  for (let i = 1; i < 4; i++) k.cyl(tone(o.wall, -0.05), 0, (h * i) / 4, 0, r * (1.02 - i * 0.055), r * (1.02 - i * 0.055), 0.14, { seg: 10 });
  k.cyl(tone(o.wall, 0.04), 0, h + 0.1, 0, r * 1.15, r * 0.85, 0.3, { seg: 10 });
  for (let i = 0; i < 8; i++) k.box(tone(o.wall, 0.02), Math.cos((i / 8) * TAU) * r * 1.05, h + 0.42, Math.sin((i / 8) * TAU) * r * 1.05, 0.26, 0.36, 0.26, { ry: -(i / 8) * TAU, b: 0.15 });
  for (const y of [0.35, 0.65]) k.box(o.light, 0, h * y, r * (1 - 0.22 * y), 0.26, 0.5, 0.06, { mat: 'glow', glow: 1.5, b: 0.3 });
  if (o.burnt) return;
  k.cyl(o.light, 0, h + 0.7, 0, r * 0.5, r * 0.5, 0.7, { seg: 8, mat: 'glow', glow: 1.3 });
  k.cone(o.roof, 0, h + 1.75, 0, r * 1.25, 1.6, { seg: 10 });
}

/** A giant tree: flared trunk, roots, a crown of many puffs, a hut in its branches. */
export function greatTree(k: Kit, c: WorldCtx, o: { bark: C; leaf: C; burnt: boolean; h?: number; hut?: C; fruit?: C; vines?: C }): void {
  const h = o.h ?? 3.4;
  const bark = o.burnt ? '#3a2e27' : o.bark;
  k.cyl(bark, 0, h / 2, 0, 0.6, 1.0, h, { seg: 9 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    k.cone(tone(bark, (i % 2) * 0.03), Math.cos(a) * 1.0, 0.45, Math.sin(a) * 1.0, 0.4, 1.7, { seg: 5, rz: Math.cos(a) * 0.85, rx: -Math.sin(a) * 0.85 });
  }
  for (const [x, rz] of [[0.9, -0.75], [-0.9, 0.8]] as const) k.cyl(bark, x, h * 0.9, 0, 0.18, 0.34, 2.2, { rz, seg: 7 });
  if (o.hut) {
    k.box(tone(o.hut, -0.1), 0.25, h * 0.62, 1.0, 2.0, 0.14, 1.5, { b: 0.3 });
    k.at(0.25, h * 0.62 + 0.06, 1.05, 0, 1.25, () => P.cottage(k, o.hut as C, '#c9543a', o.burnt));
    for (let i = 0; i < 7; i++) k.box('#a8743f', 1.0, 0.2 + i * (h * 0.085), 1.62 - i * 0.02, 0.5, 0.05, 0.06, { b: 0.3 });
    for (const s of [-0.26, 0.26]) k.cyl('#8a5a30', 1.0 + s, h * 0.3, 1.58, 0.03, 0.03, h * 0.62, { seg: 4 });
  }
  if (o.burnt) return;
  const puffs: [number, number, number, number][] = [[0, h + 1.3, -0.2, 1.9], [1.7, h + 0.7, 0.1, 1.35], [-1.7, h + 0.8, 0, 1.4], [0.7, h + 2.3, -0.3, 1.25], [-0.8, h + 2.1, 0, 1.2], [0.6, h + 0.6, 1.0, 1.05], [-0.9, h + 0.7, 0.95, 1.0]];
  puffs.forEach(([x, y, z, r], i) => k.ball(tone(o.leaf, ((i * 3) % 5) * 0.022 - 0.04), x, y, z, r, r * 0.78, r, { seg: 9 }));
  if (o.fruit) for (let i = 0; i < 9; i++) k.ball(o.fruit, Math.cos(i * 2.4) * 1.9, h + 0.4 + (i % 4) * 0.5, 0.9 + Math.sin(i * 2.4) * 0.7, 0.14, 0.14, 0.14, { seg: 7, mat: 'gloss' });
  if (o.vines) for (let i = 0; i < 9; i++) {
    const x = -2.4 + i * 0.6;
    const l = 1 + hash(i, 4) * 1.6;
    k.caps(o.vines, x, h + 0.5 - l / 2, 0.9 - Math.abs(x) * 0.25, 0.045, l, { seg: 4 });
    k.ball(tone(o.vines, 0.06), x, h + 0.4 - l, 0.9 - Math.abs(x) * 0.25, 0.13, 0.16, 0.13, { seg: 5 });
  }
  P.nest(k, -1.1, h * 1.02, 1.5, c.restored || c.ruin < 0.2);
}

// ---------------------------------------------------------------- Green Valley
export function windmillHill(k: Kit, c: WorldCtx, burnt: boolean): void {
  k.cyl('#7db536', 0, 0.3, -0.3, 2.2, 3.2, 0.6, { seg: 12 });
  k.at(0, 0.6, -0.3, 0, 2.5, () => {
    P.windmillBody(k, '#f4e8d2', '#d2553a');
    if (!burnt) spin(c, k, 0, 1.5, 0.55, { axis: 'z', speed: -0.9, draw: (kk) => P.windmillRotor(kk) });
  });
  // wheat in rows, and hay bales
  for (let i = 0; i < 26; i++) {
    const x = -3.2 + (i % 13) * 0.53;
    if (Math.abs(x) < 1.1) continue;
    k.caps(i % 2 ? '#e8bf4d' : '#dcae3c', x, 0.5, 1.5 + (i > 12 ? 0.55 : 0), 0.1, 0.75, { seg: 5 });
  }
  for (const [x, z] of [[-2.6, 0.6], [2.5, 0.4]] as const) {
    k.cyl('#e3b84e', x, 0.5, z, 0.5, 0.5, 0.8, { rz: Math.PI / 2, ry: 0.4, seg: 11 });
    k.cyl('#c99a35', x, 0.5, z, 0.3, 0.3, 0.82, { rz: Math.PI / 2, ry: 0.4, seg: 11 });
  }
}

/** A waterfall down a cliff, a mill with a turning wheel beside it. */
export function waterMill(k: Kit, c: WorldCtx, burnt: boolean): void {
  cliff(k, { w: 6.8, h: 4.6, rock: '#8f7a66', top: '#7db536', seed: 4, gap: 0.8 });
  fall(c, k, 0.1, 4.0, 0.12, 1.5, 4.0);
  pool(c, k, 0.1, 0.08, 1.2, 1.5, 1.0);
  for (let i = 0; i < 5; i++) k.ball('#ffffff', -0.5 + i * 0.3, 0.12, 0.62, 0.24, 0.17, 0.2, { seg: 6, noAo: true });
  k.at(2.3, 0, 1.0, -0.2, 1.9, () => P.cottage(k, '#f3e6cf', '#e0683a', burnt));
  spin(c, k, 1.25, 0.95, 1.1, { axis: 'x', speed: 0.7, draw: (kk) => {
    for (const s of [-0.16, 0.16]) kk.torus('#8a5a30', s, 0, 0, 0.9, 0.07, { ry: Math.PI / 2, seg: 14 });
    for (let i = 0; i < 8; i++) kk.tilt(0, 0, 0, (i / 8) * TAU, 0, 0, () => {
      kk.box('#a8743f', 0, 0.85, 0, 0.42, 0.28, 0.06, { b: 0.2 });
      kk.box('#8a5a30', 0, 0.45, 0, 0.07, 0.85, 0.06, { b: 0.2 });
    });
  } });
  for (const [x, z, s] of [[-2.7, 0.9, 1.3], [-1.9, 1.7, 0.9], [-3.2, 1.9, 1.05]] as const) k.at(x, 0, z, x, s, () => P.pine(k, { leaf: '#3f8f3a', burnt, tiers: 4 }));
}

// ---------------------------------------------------------------- Midnight Realm
/** A tower with a great glowing moon held in a crescent. */
export function moonTower(k: Kit, c: WorldCtx): void {
  k.cyl('#4e4b72', 0, 0.2, 0, 1.9, 2.2, 0.4, { seg: 10 });
  tower(k, { wall: '#6b6a92', roof: '#6d28d9', light: '#fde68a', h: 4.2, r: 1.0, burnt: true });
  k.torus('#c4b5fd', 0, 6.0, 0, 1.35, 0.17, { arc: Math.PI * 1.35, rz: Math.PI * 0.83, seg: 20, mat: 'gloss' });
  spin(c, k, 0, 6.05, 0, { axis: 'y', speed: 0.25, bob: 0.12, draw: (kk) => {
    kk.ball('#fff3c4', 0, 0, 0, 0.95, 0.95, 0.95, { mat: 'glow', glow: 1.25, seg: 14 });
    for (let i = 0; i < 6; i++) kk.ball('#e8cf8a', Math.cos(i * 2) * 0.72, Math.sin(i * 1.7) * 0.5, Math.sin(i * 2) * 0.62, 0.17, 0.17, 0.17, { mat: 'glow', glow: 1.1, seg: 7 });
  } });
  for (const s of [-1, 1]) k.at(s * 2.5, 0, 0.6, s, 1.4, () => P.pine(k, { leaf: '#3b4f8a', tiers: 4 }));
}
export function giantMushrooms(k: Kit, c: WorldCtx): void {
  for (const [x, z, h, r, col] of [[0, -0.4, 4.6, 2.2, '#8b5cf6'], [-2.5, 0.5, 2.8, 1.35, '#22b8cf'], [2.5, 0.3, 3.3, 1.5, '#d946ef'], [1.1, 1.4, 1.4, 0.75, '#22b8cf']] as const) {
    k.cyl('#d9cfe8', x, h / 2, z, r * 0.19, r * 0.3, h, { seg: 9 });
    k.cyl('#b9a8d8', x, h * 0.8, z, r * 0.36, r * 0.24, 0.14, { seg: 10 });
    k.dome(col, x, h - 0.1, z, r, r * 0.68, r, { seg: 14, mat: 'gloss' });
    k.cyl(tone(col, 0.18), x, h - 0.12, z, r * 0.94, r * 0.94, 0.06, { seg: 14, mat: 'glow', glow: 0.9 });
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      const q = 0.35 + (i % 3) * 0.22;
      k.ball('#fdf4ff', x + Math.cos(a) * r * q, h - 0.1 + r * 0.68 * Math.sqrt(1 - q * q), z + Math.sin(a) * r * q, r * 0.12, r * 0.05, r * 0.12, { seg: 7, mat: 'glow', glow: 1.3 });
    }
  }
  void c;
}
/** Standing stones with glowing runes round a floating crystal. */
export function stoneCircle(k: Kit, c: WorldCtx, o: { stone: C; rune: C; core: C }): void {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.22;
    const h = 2.6 + hash(i, 6) * 1.3;
    const x = Math.cos(a) * 2.9;
    const z = Math.sin(a) * 1.8 - 0.2;
    k.box(tone(o.stone, (hash(i, 3) - 0.5) * 0.06), x, h / 2, z, 0.85, h, 0.55, { b: 0.15, ry: -a + Math.PI / 2, rz: (hash(i, 8) - 0.5) * 0.14 });
    k.box(o.rune, x * 0.9, h * 0.55, z + (z > -0.2 ? -0.3 : 0.32), 0.12, 0.75, 0.05, { mat: 'glow', glow: 1.6, b: 0.2 });
  }
  for (const x of [-0.75, 0.75]) k.box(o.stone, x, 1.9, -2.0, 0.7, 3.8, 0.7, { b: 0.12 });
  k.box(tone(o.stone, 0.04), 0, 3.95, -2.0, 2.7, 0.6, 0.85, { b: 0.15 });
  spin(c, k, 0, 2.1, -0.2, { axis: 'y', speed: 0.8, bob: 0.22, draw: (kk) => kk.gem(o.core, 0, 0, 0, 0.55, 1.0, 0.55, { mat: 'glow', glow: 1.4, flat: true }) });
}

// ---------------------------------------------------------------- Desert Sands
export function desertPalace(k: Kit, _c: WorldCtx, burnt: boolean): void {
  k.block('#eec48a', 0, 0, -0.4, 5.4, 1.9, 2.6, { b: 0.05 });
  for (let i = 0; i < 9; i++) k.block('#e0b074', -2.5 + i * 0.625, 1.9, 0.75, 0.34, 0.34, 0.28, { b: 0.15 });
  k.block('#f2cf9b', 0, 1.9, -0.6, 2.9, 1.2, 1.9, { b: 0.06 });
  k.ball(burnt ? '#6b5a48' : '#3fa7b8', 0, 3.6, -0.6, 1.25, 1.2, 1.25, { seg: 14, mat: 'gloss' });
  k.cone('#fbbf24', 0, 5.0, -0.6, 0.16, 0.8, { seg: 8, mat: 'gloss' });
  for (const s of [-1, 1]) {
    k.cyl('#f2cf9b', s * 2.9, 2.2, 0.1, 0.46, 0.56, 4.4, { seg: 10 });
    k.cyl('#e0b074', s * 2.9, 3.6, 0.1, 0.62, 0.52, 0.22, { seg: 10 });
    k.ball(burnt ? '#6b5a48' : '#3fa7b8', s * 2.9, 4.75, 0.1, 0.58, 0.62, 0.58, { seg: 11, mat: 'gloss' });
    k.cone('#fbbf24', s * 2.9, 5.5, 0.1, 0.1, 0.5, { seg: 7, mat: 'gloss' });
    k.box('#7c4a24', s * 1.55, 1.05, 0.92, 0.5, 0.8, 0.05, { b: 0.3 });
  }
  k.block('#5b3216', 0, 0, 0.92, 1.1, 1.35, 0.06, { b: 0.3 });
  k.torus('#fbbf24', 0, 1.0, 0.95, 0.62, 0.09, { arc: Math.PI, seg: 12, mat: 'gloss' });
}
export function pyramid(k: Kit, _c: WorldCtx): void {
  const put = (x: number, z: number, s: number, h: number) => {
    k.cyl('#e9bd78', x, h / 2, z, 0.02, s * 1.42, h, { seg: 4, ry: Math.PI / 4, flat: true });
    for (let i = 1; i < 6; i++) {
      const y = (h * i) / 6;
      const w = s * 2 * (1 - i / 6) + 0.06;
      k.box('#d9a75e', x, y, z, w, 0.09, w, { b: 0.1, noAo: true });
    }
    k.cyl('#fbd24a', x, h * 0.93, z, 0.02, s * 0.2, h * 0.15, { seg: 4, ry: Math.PI / 4, mat: 'gloss', flat: true });
  };
  put(0, -0.5, 3.0, 5.6);
  put(-3.0, 0.9, 1.3, 2.3);
  k.block('#c98a4d', 0, 0, 2.15, 1.3, 1.3, 0.9, { b: 0.1 });
  k.block('#4a2f1a', 0, 0, 2.62, 0.65, 0.95, 0.03, { b: 0.2 });
  for (const s of [-1, 1]) {
    k.block('#d9a75e', s * 1.7, 0, 2.0, 0.42, 2.1, 0.42, { b: 0.12 });
    k.cone('#fbd24a', s * 1.7, 2.3, 2.0, 0.3, 0.42, { seg: 4, ry: Math.PI / 4, mat: 'gloss' });
  }
}
/** A wind-carved arch you can see the sky through. */
export function sandArch(k: Kit, _c: WorldCtx, o: { a: C; b: C; cap?: C }): void {
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI;
    const x = Math.cos(t) * 2.7;
    const y = Math.sin(t) * 4.2;
    k.rock(i % 2 ? o.a : o.b, x, y + 0.2, 0, 1.05 + Math.abs(Math.cos(t)) * 0.45, 0.85, 1.0, { ry: i, rz: t });
  }
  for (const [x, h, r] of [[3.9, 2.6, 0.75], [-3.8, 3.4, 0.85], [-4.4, 1.4, 0.7]] as const) {
    for (let j = 0; j < 4; j++) k.cyl(j % 2 ? o.a : o.b, x, (j + 0.5) * (h / 4), -0.6, r * (1 - j * 0.1), r * (1.05 - j * 0.1), h / 4, { seg: 8, flat: true });
    k.cyl(o.a, x, h + 0.16, -0.6, r * 0.95, r * 0.8, 0.34, { seg: 8, flat: true });
    if (o.cap) k.ball(o.cap, x, h + 0.34, -0.6, r * 0.9, 0.16, r * 0.9, { seg: 8 });
  }
}
/** A caravan camp: a great striped pavilion, flags and rugs. */
export function pavilion(k: Kit, _c: WorldCtx, burnt: boolean, o: { a: C; b: C; gold?: C } = { a: '#c2410c', b: '#fbf0dc' }): void {
  const big = (x: number, z: number, r: number, h: number) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      k.box(burnt ? '#5a4a3c' : i % 2 ? o.a : o.b, x + Math.cos(a) * r * 0.96, h * 0.25, z + Math.sin(a) * r * 0.96, 0.08, h * 0.5, r * 0.54, { ry: -a, b: 0.2 });
      k.tilt(x, 0, z, 0, -a, 0, () => k.box(burnt ? '#5a4a3c' : i % 2 ? o.a : o.b, r * 0.52, h * 0.72, 0, Math.hypot(r * 1.08, h * 0.5), 0.09, r * 0.34, { rz: -Math.atan2(h * 0.5, r * 1.08), b: 0.2 }));
    }
    k.cyl('#8a5a30', x, h * 1.08, z, 0.05, 0.06, h * 0.3, { seg: 5 });
    k.ball(o.gold ?? '#fbbf24', x, h * 1.24, z, 0.15, 0.15, 0.15, { seg: 8, mat: 'gloss' });
  };
  big(0, -0.5, 2.3, 4.4);
  big(-3.1, 0.7, 1.15, 2.3);
  big(3.1, 0.6, 1.2, 2.5);
  k.block('#4a2f1a', 0, 0, 1.78, 1.0, 1.5, 0.05, { b: 0.3 });
  for (const s of [-1, 1]) k.at(s * 1.9, 0, 2.0, 0, 1.6, () => P.banner(k, o.a));
}

// ---------------------------------------------------------------- Frozen Tundra
/** A frozen waterfall: icicle curtains down a snowy cliff. */
export function iceFall(k: Kit, _c: WorldCtx): void {
  cliff(k, { w: 7, h: 5.2, rock: '#8fa9c4', top: '#ffffff', seed: 8 });
  for (let i = 0; i < 15; i++) {
    const x = -2.5 + i * 0.36;
    const l = 2.0 + Math.cos(x * 0.7) * 1.6 + hash(i, 3) * 0.9;
    const top = 4.4 - Math.abs(x) * 0.55;
    k.cone(i % 3 ? '#bfe6fb' : '#e4f6ff', x, top - l / 2, 0.25 + hash(i, 5) * 0.25, 0.27, l, { rx: Math.PI, seg: 6, mat: 'gloss', flat: true });
    if (i % 2) k.cone('#d8f0fd', x, 0.4, 0.6 + hash(i, 6) * 0.5, 0.26, 0.9 + hash(i, 7) * 0.7, { seg: 6, mat: 'gloss', flat: true });
  }
}
/** A ship caught in the ice. */
export function iceShip(k: Kit, _c: WorldCtx): void {
  k.tilt(0, 0.2, -0.2, 0.06, 0.25, 0.1, () => {
    k.box('#8a5a38', 0, 0.75, 0, 4.8, 1.3, 1.7, { b: 0.25 });
    k.cone('#8a5a38', 2.9, 0.85, 0, 0.85, 1.7, { rz: -Math.PI / 2, seg: 4, rx: Math.PI / 4 });
    k.box('#6f452a', 0, 1.42, 0, 5.0, 0.16, 1.9, { b: 0.3 });
    k.box('#9a6a44', -1.9, 1.95, 0, 1.3, 1.0, 1.7, { b: 0.1 });
    k.box('#ffffff', -1.9, 2.5, 0, 1.45, 0.16, 1.85, { b: 0.4 });
    for (const [x, h] of [[0.9, 5.0], [-0.9, 5.8]] as const) {
      k.cyl('#6f452a', x, h / 2, 0, 0.08, 0.13, h, { seg: 7 });
      for (const y of [0.5, 0.78]) {
        k.cyl('#6f452a', x, h * y, 0.05, 0.05, 0.05, 2.4 * (1.3 - y), { rx: Math.PI / 2, seg: 5 });
        k.box(y > 0.6 ? '#e8eef5' : '#d5dfea', x + 0.12, h * y - 0.5, 0, 0.08, 0.95, 2.1 * (1.3 - y), { b: 0.2 });
      }
      k.box('#dc2626', x + 0.3, h + 0.05, 0, 0.6, 0.3, 0.03, { b: 0.2 });
    }
    k.torus('#4b5563', 1.9, 0.9, 0.9, 0.3, 0.06, { seg: 12 });
  });
  for (let i = 0; i < 10; i++) k.cone(i % 2 ? '#bfe6fb' : '#eaf7ff', -3.3 + i * 0.72, 0.4, 1.1 + (i % 3) * 0.35, 0.42, 0.9 + hash(i, 2), { seg: 5, rz: (hash(i, 4) - 0.5) * 0.5, mat: 'gloss', flat: true });
}
export function snowGiant(k: Kit, _c: WorldCtx): void {
  k.ball('#ffffff', 0, 1.3, 0, 1.75, 1.6, 1.65, { seg: 14 });
  k.ball('#fafdff', 0, 3.35, 0, 1.25, 1.15, 1.2, { seg: 13 });
  k.ball('#ffffff', 0, 4.95, 0, 0.9, 0.86, 0.88, { seg: 12 });
  k.torus('#dc2626', 0, 4.25, 0, 0.9, 0.2, { rx: Math.PI / 2, seg: 14 });
  k.box('#dc2626', 0.62, 3.7, 0.95, 0.34, 1.1, 0.14, { b: 0.2, rz: 0.15 });
  k.cone('#f97316', 0, 4.95, 1.2, 0.16, 0.95, { rx: Math.PI / 2, seg: 8 });
  for (const s of [-1, 1]) {
    k.ball('#1f2937', s * 0.33, 5.2, 0.76, 0.12, 0.13, 0.08, { seg: 8, mat: 'gloss' });
    k.cyl('#6b4a2b', s * 1.9, 3.7, 0, 0.07, 0.1, 1.9, { rz: -s * 0.95, seg: 6 });
  }
  for (let i = 0; i < 3; i++) k.ball('#1f2937', 0, 3.8 - i * 0.45, 1.13 + (i === 1 ? 0.06 : 0), 0.11, 0.11, 0.07, { seg: 7, mat: 'gloss' });
  k.cyl('#26324a', 0, 5.72, 0, 1.0, 1.0, 0.13, { seg: 14 });
  k.cyl('#26324a', 0, 6.25, 0, 0.62, 0.66, 1.0, { seg: 12 });
  k.cyl('#dc2626', 0, 5.92, 0, 0.68, 0.68, 0.2, { seg: 12 });
  for (const s of [-1, 1]) k.at(s * 2.9, 0, 0.2, s, 1.7, () => P.pine(k, { leaf: '#2f6a63', snow: true }));
}

// ---------------------------------------------------------------- Volcano Core
/** A smoking cone with lava running down its face. */
export function volcano(k: Kit, c: WorldCtx): void {
  k.cyl('#4a2c24', 0, 2.4, -0.6, 1.0, 3.5, 4.8, { seg: 9, flat: true });
  k.cyl('#5a352a', 0, 4.75, -0.6, 1.15, 1.0, 0.4, { seg: 9, flat: true });
  k.cyl('#ffb020', 0, 4.9, -0.6, 0.85, 0.85, 0.1, { seg: 10, mat: 'glow', glow: 1.7 });
  for (const [a, w] of [[0, 0.62], [0.55, 0.3], [-0.6, 0.34]] as const)
    k.tilt(0, 0, -0.6, 0, a, 0, () => {
      k.box('#ff5a10', 0, 2.45, 2.28, w, 5.3, 0.14, { rx: -0.476, mat: 'glow', glow: 1.5, b: 0.3 });
      k.box('#ffc04a', 0, 2.45, 2.34, w * 0.4, 5.2, 0.14, { rx: -0.476, mat: 'glow', glow: 1.6, b: 0.3 });
    });
  for (let i = 0; i < 6; i++) k.rock('#3a2420', -3 + i * 1.2, 0.3, 1.7 + (i % 2) * 0.5, 0.6, 0.55, 0.5, { ry: i });
  smoke(c, k, 0, 5.1, -0.6);
  smoke(c, k, 0.3, 5.3, -0.8);
}
/** The skull of an ancient dragon, jaws open. */
export function dragonSkull(k: Kit, _c: WorldCtx, o: { bone: C; eye: C } = { bone: '#e9dcc3', eye: '#ff6a1a' }): void {
  const b = o.bone;
  const d = tone(b, -0.1);
  k.ball(b, 0, 2.6, -0.9, 1.9, 1.6, 1.6, { seg: 11 });
  k.box(b, 0, 2.15, 0.9, 2.1, 1.1, 2.6, { b: 0.25 });
  k.box(d, 0, 0.45, 0.7, 1.9, 0.5, 2.6, { b: 0.25, rx: 0.1 });
  for (const s of [-1, 1]) {
    k.ball('#1a1210', s * 0.95, 2.85, 0.35, 0.5, 0.5, 0.4, { seg: 9, noAo: true });
    k.ball(o.eye, s * 0.98, 2.85, 0.62, 0.2, 0.22, 0.14, { seg: 8, mat: 'glow', glow: 2 });
    k.ball('#1a1210', s * 0.4, 2.55, 2.12, 0.16, 0.13, 0.14, { seg: 7, noAo: true });
    for (let i = 0; i < 4; i++) {
      k.cone('#fff8ea', s * (0.9 - i * 0.05), 1.4, 2.0 - i * 0.55, 0.16, 0.62 - i * 0.06, { rx: Math.PI, seg: 6 });
      k.cone('#fff8ea', s * 0.8, 0.9, 1.75 - i * 0.55, 0.14, 0.5, { seg: 6 });
    }
    // horns sweeping back and up
    for (let i = 0; i < 4; i++) k.cyl(tone(b, -0.06 - i * 0.03), s * (1.3 + i * 0.5), 3.9 + i * 0.62, -1.3 - i * 0.12, 0.34 - i * 0.08, 0.42 - i * 0.08, 0.95, { rz: -s * 0.7, seg: 7 });
  }
  for (let i = 0; i < 5; i++) k.torus(d, 0, 0.1, -2.0 - i * 0.05, 1.3 + i * 0.5, 0.14, { arc: Math.PI, seg: 12 });
}
/** Two obsidian fangs framing a burning gate. */
export function fireGate(k: Kit, c: WorldCtx, o: { stone: C; glow: C; core: C }): void {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) k.cyl(tone(o.stone, (i % 2) * 0.03), s * (2.3 - i * i * 0.1), 0.6 + i * 1.15, -0.3, 0.72 - i * 0.14, 0.9 - i * 0.14, 1.3, { seg: 6, rz: s * (0.04 + i * 0.09), mat: 'gloss', flat: true });
    k.box(o.glow, s * 2.0, 2.2, 0.38, 0.1, 2.6, 0.06, { rz: s * 0.1, mat: 'glow', glow: 1.7, b: 0.2 });
    k.cone(o.stone, s * 3.4, 1.0, 0.5, 0.55, 2.0, { seg: 5, mat: 'gloss', flat: true });
  }
  k.disc(o.core, 0, 2.3, -0.5, 1.45, { rx: 0, seg: 22, mat: 'glow', glow: 0.8 });
  spin(c, k, 0, 2.3, -0.42, { axis: 'z', speed: 0.9, draw: (kk) => {
    for (let i = 0; i < 3; i++) kk.torus(o.glow, 0, 0, i * 0.02, 1.35 - i * 0.4, 0.08, { arc: 4.2, rz: i * 2, mat: 'glow', glow: 1.9, seg: 16 });
  } });
  k.box(tone(o.stone, 0.05), 0, 0.2, 0.3, 4.6, 0.4, 1.6, { b: 0.2 });
}

// ---------------------------------------------------------------- Emerald Jungle
/** A stepped temple with a stair, a lit door and a serpent's crest. */
export function jungleTemple(k: Kit, _c: WorldCtx, burnt: boolean): void {
  const s = '#c2b48c';
  for (let i = 0; i < 4; i++) {
    const w = 6.6 - i * 1.35;
    k.block(tone(s, (i % 2) * 0.03 - 0.02), 0, i * 1.1, -0.5, w, 1.1, w * 0.62, { b: 0.06 });
    k.block('#5d9e3e', 0, i * 1.1 + 1.02, -0.5, w + 0.12, 0.12, w * 0.62 + 0.12, { b: 0.35 });
    for (const x of [-1, 1]) k.block('#a8562f', x * (w * 0.5 - 0.5), i * 1.1 + 0.3, -0.5 + w * 0.31, 0.5, 0.5, 0.06, { b: 0.2 });
  }
  for (let i = 0; i < 9; i++) k.block(tone(s, 0.05), 0, 0, 2.15 - i * 0.24, 1.3, 0.48 * (i + 1), 0.3, { b: 0.15 });
  k.block(s, 0, 4.4, -0.6, 1.9, 1.35, 1.3, { b: 0.08 });
  k.block('#ffcf6b', 0, 4.4, 0.06, 0.62, 0.95, 0.03, { b: 0.2, mat: burnt ? 'clay' : 'glow', glow: 1.2 });
  k.block('#a8562f', 0, 5.75, -0.6, 2.3, 0.32, 1.7, { b: 0.2 });
  for (let i = 0; i < 5; i++) k.cone(i % 2 ? '#e9b949' : '#2fa08a', -0.8 + i * 0.4, 6.35 - Math.abs(i - 2) * 0.16, -0.5, 0.2, 0.9, { seg: 4, mat: 'gloss' });
}
/** A tall white waterfall from a jungle plateau into a pool. */
export function jungleFalls(k: Kit, c: WorldCtx): void {
  cliff(k, { w: 7.4, h: 6.0, rock: '#8b8468', top: '#5d9e3e', seed: 2, gap: 1.0 });
  fall(c, k, 0, 5.4, 0.15, 1.9, 3.1);
  fall(c, k, 0.2, 2.5, 0.75, 2.4, 2.4);
  k.box('#7b7459', 0, 1.2, -0.05, 3.0, 2.4, 1.3, { b: 0.15 });
  pool(c, k, 0, 0.08, 1.7, 2.6, 1.05);
  for (let i = 0; i < 7; i++) k.ball('#ffffff', -1.0 + i * 0.33, 0.14, 1.2, 0.27, 0.2, 0.22, { seg: 6, noAo: true });
  for (const [x, y, s] of [[-2.9, 3.6, 1], [2.7, 3.9, 1.1], [-1.7, 5.4, 0.85]] as const) k.at(x, y, -0.9, x * 3, s, () => P.palm(k, { leaf: '#3f9a3a' }));
  for (let i = 0; i < 6; i++) k.caps('#4f9f3c', (i < 3 ? -3.1 : 1.8) + (i % 3) * 0.6, 2.4 + hash(i, 1), 0.28, 0.08, 1.3 + hash(i, 2), { seg: 5 });
}
/** A serpent of stone rearing out of the ground, its mouth a gate. */
export function serpentIdol(k: Kit, _c: WorldCtx, o: { stone: C; accent: C; eye: C; moss: C }): void {
  for (let i = 0; i < 4; i++) k.torus(tone(o.stone, (i % 2) * 0.05), (i - 1.5) * 1.75, -0.2, -0.9, 1.0 + (i % 2) * 0.25, 0.45, { arc: Math.PI, seg: 12 });
  for (let i = 0; i < 4; i++) k.cyl(i % 2 ? o.accent : o.stone, 0, 0.55 + i * 0.85, -0.3, 0.86, 0.92, 0.9, { seg: 10 });
  k.box(o.stone, 0, 4.3, 0.35, 2.3, 1.3, 2.5, { b: 0.3 });
  k.box(tone(o.stone, -0.06), 0, 3.35, 0.25, 1.9, 0.4, 2.1, { b: 0.3, rx: 0.18 });
  for (const s of [-1, 1]) {
    k.ball(o.eye, s * 0.78, 4.75, 1.2, 0.34, 0.36, 0.3, { seg: 9, mat: 'glow', glow: 1.3 });
    k.box('#2a2418', s * 0.78, 4.75, 1.49, 0.09, 0.45, 0.04, { b: 0.3, noAo: true });
    k.cone('#fff8ea', s * 0.62, 3.45, 1.45, 0.17, 0.72, { rx: Math.PI, seg: 6 });
    k.ball(o.moss, s * 0.7, 4.98, -0.3, 0.7, 0.14, 0.8, { seg: 8 });
    // the hood
    k.box(o.accent, s * 1.45, 3.9, -0.55, 1.1, 2.3, 0.3, { b: 0.3, rz: s * 0.35 });
  }
  for (let i = 0; i < 5; i++) k.cone(o.accent, 0, 5.15 + (i === 1 ? 0.15 : 0), 0.9 - i * 0.5, 0.2, 0.65, { seg: 4 });
  k.box('#c0392b', 0, 3.6, 1.9, 0.26, 0.08, 1.2, { b: 0.3, rx: 0.25 });
}
