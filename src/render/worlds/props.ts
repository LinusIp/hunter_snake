/**
 * Hero props and filler, drawn with the kit in a local frame whose origin is the ground under the prop.
 * One cell is 1 unit. Every prop is a chunky bevelled toy, silhouette first (ART.md).
 */
import type * as THREE from 'three';
import { tone, type Kit } from './kit.ts';

type C = THREE.ColorRepresentation;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- plants
export function pine(k: Kit, o: { leaf: C; trunk?: C; snow?: boolean; burnt?: boolean; nest?: 'eggs' | 'empty' | null; tiers?: number } ) {
  const tiers = o.tiers ?? 3;
  if (o.burnt) {
    k.cyl('#2b211b', 0, 0.55, 0, 0.09, 0.16, 1.1, { seg: 7 });
    k.caps('#1f1915', 0.12, 0.9, 0, 0.05, 0.3, { rz: -0.9 });
    k.caps('#1f1915', -0.1, 0.7, 0.02, 0.04, 0.25, { rz: 0.8 });
    k.rock('#3a3330', 0, 0.05, 0, 0.35, 0.08, 0.35);
    return;
  }
  k.cyl(o.trunk ?? '#7a4b2a', 0, 0.3, 0, 0.13, 0.17, 0.6, { seg: 8 });
  for (let i = 0; i < tiers; i++) {
    const r = 0.62 - i * 0.15;
    const y = 0.62 + i * 0.42;
    k.cone(tone(o.leaf, i * 0.035), 0, y + 0.25, 0, r, 0.7, { seg: 8, mat: 'sway' });
    if (o.snow) k.cone('#f4f9ff', 0, y + 0.44, 0, r * 0.62, 0.34, { seg: 8, mat: 'sway' });
  }
  if (o.nest) nest(k, 0.28, 0.75, 0.3, o.nest === 'eggs');
}

export function roundTree(k: Kit, o: { leaf: C; trunk?: C; burnt?: boolean; fruit?: C; nest?: 'eggs' | 'empty' | null }) {
  if (o.burnt) {
    k.cyl('#2b211b', 0, 0.45, 0, 0.1, 0.18, 0.9, { seg: 7 });
    k.caps('#1f1915', -0.15, 0.95, 0, 0.05, 0.35, { rz: 0.7 });
    k.caps('#1f1915', 0.18, 1.0, 0.05, 0.05, 0.35, { rz: -0.6 });
    return;
  }
  k.cyl(o.trunk ?? '#7a4b2a', 0, 0.42, 0, 0.12, 0.17, 0.85, { seg: 8 });
  k.ball(o.leaf, 0, 1.25, 0, 0.58, 0.52, 0.58, { mat: 'sway' });
  k.ball(tone(o.leaf, 0.05), 0.32, 1.05, 0.18, 0.38, 0.34, 0.38, { mat: 'sway' });
  k.ball(tone(o.leaf, -0.03), -0.3, 1.08, -0.1, 0.4, 0.36, 0.4, { mat: 'sway' });
  if (o.fruit) for (let i = 0; i < 4; i++) k.ball(o.fruit, Math.cos(i * 1.7) * 0.45, 1.05 + (i % 2) * 0.3, Math.sin(i * 1.7) * 0.45, 0.07, 0.07, 0.07, { mat: 'gloss', seg: 8 });
  if (o.nest) nest(k, 0, 1.72, 0, o.nest === 'eggs');
}

export function bush(k: Kit, leaf: C, s = 1, berries?: C) {
  k.ball(leaf, 0, 0.26 * s, 0, 0.36 * s, 0.3 * s, 0.36 * s, { mat: 'sway' });
  k.ball(tone(leaf, 0.05), 0.24 * s, 0.2 * s, 0.1 * s, 0.24 * s, 0.2 * s, 0.24 * s, { mat: 'sway' });
  k.ball(tone(leaf, -0.04), -0.22 * s, 0.18 * s, -0.06 * s, 0.22 * s, 0.19 * s, 0.22 * s, { mat: 'sway' });
  if (berries) for (let i = 0; i < 3; i++) k.ball(berries, Math.cos(i * 2.2) * 0.28 * s, 0.34 * s, Math.sin(i * 2.2) * 0.28 * s, 0.05, 0.05, 0.05, { seg: 6 });
}

export function tuft(k: Kit, c: C, s = 1) {
  for (let i = 0; i < 3; i++) k.cone(tone(c, i * 0.03), Math.cos(i * 2.1) * 0.05 * s, 0.09 * s, Math.sin(i * 2.1) * 0.05 * s, 0.045 * s, 0.2 * s, { seg: 4, mat: 'sway', rz: (i - 1) * 0.35, noAo: true });
}

export function flower(k: Kit, petal: C, s = 1, heart: C = '#fcd34d') {
  k.cyl('#4d8a2e', 0, 0.08 * s, 0, 0.012, 0.015, 0.16 * s, { seg: 4, mat: 'sway' });
  for (let i = 0; i < 5; i++) k.ball(petal, Math.cos((i / 5) * TAU) * 0.05 * s, 0.17 * s, Math.sin((i / 5) * TAU) * 0.05 * s, 0.04 * s, 0.015 * s, 0.04 * s, { seg: 6, mat: 'sway', noAo: true });
  k.ball(heart, 0, 0.18 * s, 0, 0.028 * s, 0.02 * s, 0.028 * s, { seg: 6, mat: 'sway', noAo: true });
}

export function lilypad(k: Kit, s = 1, bloom?: C) {
  k.cyl('#5fa83d', 0, 0.01, 0, 0.2 * s, 0.2 * s, 0.025, { seg: 12 });
  if (bloom) k.ball(bloom, 0.04, 0.05, 0.02, 0.06, 0.05, 0.06, { seg: 7 });
}

export function palm(k: Kit, o: { leaf: C; burnt?: boolean; lean?: number; coco?: boolean }) {
  const lean = o.lean ?? 0.18;
  for (let i = 0; i < 6; i++) k.cyl(i % 2 ? '#9a6a3a' : '#87592e', i * lean * 0.16, 0.2 + i * 0.36, 0, 0.11 - i * 0.008, 0.13 - i * 0.008, 0.36, { seg: 7, rz: -lean * 0.5 });
  const tx = 6 * lean * 0.16;
  if (o.burnt) {
    k.caps('#2a221c', tx, 2.2, 0, 0.04, 0.3, { rz: 1.2 });
    return;
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    k.tilt(tx, 2.25, 0, 0, a, 0, () => {
      k.caps(tone(o.leaf, (i % 2) * 0.05), 0.5, -0.12, 0, 0.11, 0.75, { rz: 1.15, mat: 'sway', seg: 6 });
    });
  }
  if (o.coco !== false) for (let i = 0; i < 3; i++) k.ball('#6b4423', tx + Math.cos(i * 2.1) * 0.13, 2.1, Math.sin(i * 2.1) * 0.13, 0.09, 0.09, 0.09, { seg: 8 });
}

export function cactus(k: Kit, c: C, s = 1, bloom: C = '#f472b6') {
  k.caps(c, 0, 0.55 * s, 0, 0.2 * s, 0.7 * s, { seg: 10 });
  k.caps(c, 0.27 * s, 0.6 * s, 0, 0.1 * s, 0.25 * s, { seg: 8 });
  k.caps(c, 0.17 * s, 0.45 * s, 0, 0.09 * s, 0.12 * s, { seg: 8, rz: Math.PI / 2 });
  k.caps(c, -0.25 * s, 0.75 * s, 0, 0.09 * s, 0.2 * s, { seg: 8 });
  k.caps(c, -0.16 * s, 0.62 * s, 0, 0.08 * s, 0.1 * s, { seg: 8, rz: Math.PI / 2 });
  k.ball(bloom, 0, 1.13 * s, 0, 0.09 * s, 0.07 * s, 0.09 * s, { seg: 8 });
}

export function barrelCactus(k: Kit, c: C, bloom: C = '#fb7185') {
  k.ball(c, 0, 0.25, 0, 0.3, 0.28, 0.3, { seg: 10 });
  for (let i = 0; i < 4; i++) k.ball(bloom, Math.cos(i * 1.6) * 0.1, 0.52, Math.sin(i * 1.6) * 0.1, 0.05, 0.04, 0.05, { seg: 6 });
}

export function fern(k: Kit, c: C, s = 1) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    k.tilt(0, 0.05, 0, 0, a, 0, () => k.caps(tone(c, (i % 2) * 0.05), 0.28 * s, 0.22 * s, 0, 0.07 * s, 0.45 * s, { rz: 1.0, mat: 'sway', seg: 6 }));
  }
}

export function mushroom(k: Kit, cap: C, s = 1, glow = false) {
  k.cyl('#f3ead7', 0, 0.15 * s, 0, 0.06 * s, 0.08 * s, 0.3 * s, { seg: 8 });
  k.dome(cap, 0, 0.28 * s, 0, 0.2 * s, 0.15 * s, 0.2 * s, glow ? { mat: 'glow', glow: 1.6 } : { mat: 'gloss' });
  if (!glow) for (let i = 0; i < 3; i++) k.ball('#ffffff', Math.cos(i * 2.1) * 0.1 * s, 0.38 * s, Math.sin(i * 2.1) * 0.1 * s, 0.03 * s, 0.015 * s, 0.03 * s, { seg: 6 });
}

export function deadTree(k: Kit, c: C = '#3a302a') {
  k.cyl(c, 0, 0.55, 0, 0.1, 0.2, 1.1, { seg: 7 });
  k.tilt(0.05, 1.0, 0, 0, 0, -0.7, () => k.cyl(c, 0, 0.3, 0, 0.04, 0.08, 0.6, { seg: 6 }));
  k.tilt(-0.05, 0.85, 0, 0, 0.4, 0.8, () => k.cyl(c, 0, 0.28, 0, 0.035, 0.07, 0.55, { seg: 6 }));
  k.tilt(0, 1.08, 0.03, 0.6, 0, 0.1, () => k.cyl(c, 0, 0.22, 0, 0.03, 0.06, 0.45, { seg: 6 }));
  k.tilt(0.32, 1.25, 0, 0, 0, 0.9, () => k.cyl(c, 0, 0.12, 0, 0.02, 0.035, 0.25, { seg: 5 }));
}

export function stump(k: Kit, bark: C = '#7a4b2a', top: C = '#d9b27c') {
  k.cyl(bark, 0, 0.13, 0, 0.19, 0.22, 0.26, { seg: 9 });
  k.cyl(top, 0, 0.265, 0, 0.17, 0.17, 0.01, { seg: 9 });
  k.caps('#c7a06b', 0.1, 0.32, 0, 0.012, 0.12, { rz: 0.4 });
}

export function logs(k: Kit, bark: C = '#7a4b2a', end: C = '#e0bb86') {
  for (const [x, y] of [[-0.2, 0.12], [0.2, 0.12], [0, 0.33]] as const) {
    k.cyl(bark, x, y, 0, 0.12, 0.12, 0.8, { rx: Math.PI / 2, seg: 8 });
    k.cyl(end, x, y, 0.405, 0.1, 0.1, 0.01, { rx: Math.PI / 2, seg: 8 });
  }
}

export function rock(k: Kit, c: C, s = 1) {
  k.rock(c, 0, 0.2 * s, 0, 0.36 * s, 0.26 * s, 0.32 * s);
  k.rock(tone(c, 0.04), 0.3 * s, 0.1 * s, 0.14 * s, 0.17 * s, 0.13 * s, 0.16 * s);
}

export function pebbles(k: Kit, c: C, n = 3) {
  for (let i = 0; i < n; i++) k.ball(tone(c, (i % 3) * 0.04 - 0.03), Math.cos(i * 2.4) * 0.2, 0.03, Math.sin(i * 2.4) * 0.2, 0.07 + (i % 2) * 0.03, 0.045, 0.07, { seg: 7 });
}

// ---------------------------------------------------------------- story props (damage / restored)
/** A dragon egg: fat, glossy, spotted. */
export function egg(k: Kit, x: number, y: number, z: number, c: C, spot: C, s = 1) {
  k.ball(c, x, y + 0.13 * s, z, 0.1 * s, 0.14 * s, 0.1 * s, { mat: 'gloss', seg: 10 });
  k.ball(spot, x + 0.06 * s, y + 0.17 * s, z + 0.06 * s, 0.03 * s, 0.03 * s, 0.03 * s, { mat: 'gloss', seg: 6 });
  k.ball(spot, x - 0.05 * s, y + 0.1 * s, z + 0.07 * s, 0.025 * s, 0.025 * s, 0.025 * s, { mat: 'gloss', seg: 6 });
}

export function nest(k: Kit, x: number, y: number, z: number, eggs: boolean) {
  k.torus('#8a6238', x, y + 0.06, z, 0.2, 0.08, { rx: Math.PI / 2, seg: 10 });
  k.cyl('#6f4e2c', x, y + 0.03, z, 0.17, 0.12, 0.06, { seg: 10 });
  for (let i = 0; i < 6; i++) k.caps('#a27a48', x + Math.cos(i) * 0.22, y + 0.09, z + Math.sin(i) * 0.22, 0.015, 0.12, { rz: 1.3, ry: i });
  if (eggs) {
    egg(k, x - 0.06, y + 0.02, z, '#7dd3a8', '#1f7a55', 0.8);
    egg(k, x + 0.07, y + 0.02, z + 0.03, '#f9a8d4', '#be185d', 0.75);
    egg(k, x, y + 0.02, z - 0.07, '#fcd34d', '#b45309', 0.7);
  }
}

/** A slatted crate with a stolen egg peeking out. */
export function eggCrate(k: Kit, wood: C = '#a8743f', egged = true) {
  k.block(wood, 0, 0, 0, 0.55, 0.42, 0.55, { b: 0.08 });
  const dark = tone(wood, -0.12);
  for (const y of [0.1, 0.32]) {
    k.box(dark, 0, y, 0.28, 0.58, 0.06, 0.02, { b: 0.2 });
    k.box(dark, 0, y, -0.28, 0.58, 0.06, 0.02, { b: 0.2 });
  }
  k.box(dark, 0, 0.21, 0.285, 0.05, 0.42, 0.02, { rz: 0.75, b: 0.2 });
  k.block('#e8d9a8', 0, 0.42, 0, 0.5, 0.05, 0.5, { b: 0.3 });
  if (egged) egg(k, 0.05, 0.38, 0.02, '#7dd3a8', '#1f7a55', 1.15);
}

export function tent(k: Kit, cloth: C, stripe: C) {
  k.tilt(0, 0.38, -0.24, 0.62, 0, 0, () => k.box(cloth, 0, 0, 0, 1.0, 0.9, 0.05, { b: 0.3 }));
  k.tilt(0, 0.38, 0.24, -0.62, 0, 0, () => k.box(cloth, 0, 0, 0, 1.0, 0.9, 0.05, { b: 0.3 }));
  k.tilt(0, 0.38, -0.245, 0.62, 0, 0, () => k.box(stripe, 0, 0, 0.03, 0.2, 0.9, 0.02, { b: 0.3 }));
  k.tilt(0, 0.38, 0.245, -0.62, 0, 0, () => k.box(stripe, 0, 0, -0.03, 0.2, 0.9, 0.02, { b: 0.3 }));
  k.cyl('#6b4423', 0, 0.42, 0, 0.025, 0.025, 0.84, { seg: 5, rz: Math.PI / 2 });
  k.quad('#3b2a1e', 0.5, 0.2, 0, 0.35, 0.32, { ry: Math.PI / 2 });
}

/** Stones, logs and a flame; the caller adds smoke and light at (0, 0.3, 0). */
export function campfire(k: Kit) {
  for (let i = 0; i < 7; i++) k.rock('#8b8580', Math.cos((i / 7) * TAU) * 0.26, 0.05, Math.sin((i / 7) * TAU) * 0.26, 0.09, 0.07, 0.09);
  k.cyl('#6b4423', 0, 0.07, 0, 0.05, 0.05, 0.42, { rz: Math.PI / 2, ry: 0.5, seg: 6 });
  k.cyl('#6b4423', 0, 0.07, 0, 0.05, 0.05, 0.42, { rz: Math.PI / 2, ry: -0.6, seg: 6 });
  k.cone('#ff7a1a', 0, 0.24, 0, 0.14, 0.34, { mat: 'glow', glow: 2.2, seg: 7 });
  k.cone('#ffd24a', 0, 0.2, 0, 0.08, 0.22, { mat: 'glow', glow: 2.6, seg: 7 });
}

export function cart(k: Kit, wood: C = '#9a6a3a', load: 'eggs' | 'logs' | 'crystals' | 'sacks' = 'eggs') {
  k.block(wood, 0, 0.22, 0, 0.9, 0.3, 0.55, { b: 0.1 });
  k.block(tone(wood, -0.1), 0, 0.5, 0.26, 0.9, 0.08, 0.04, { b: 0.3 });
  k.block(tone(wood, -0.1), 0, 0.5, -0.26, 0.9, 0.08, 0.04, { b: 0.3 });
  for (const sx of [-0.28, 0.28])
    for (const sz of [-0.31, 0.31]) {
      k.cyl('#5b3d22', sx, 0.17, sz, 0.17, 0.17, 0.06, { rx: Math.PI / 2, seg: 10 });
      k.cyl('#c9a36a', sx, 0.17, sz + Math.sign(sz) * 0.035, 0.05, 0.05, 0.02, { rx: Math.PI / 2, seg: 6 });
    }
  k.cyl('#6b4423', 0.62, 0.3, 0, 0.025, 0.025, 0.5, { rz: 1.3, seg: 5 });
  if (load === 'eggs') {
    egg(k, -0.2, 0.5, 0.05, '#7dd3a8', '#1f7a55', 1.1);
    egg(k, 0.15, 0.5, -0.08, '#f9a8d4', '#be185d', 1.1);
    egg(k, 0.05, 0.5, 0.12, '#fcd34d', '#b45309', 1);
  } else if (load === 'logs') {
    for (let i = 0; i < 3; i++) k.cyl('#7a4b2a', 0, 0.56 + (i === 2 ? 0.14 : 0), (i === 2 ? 0 : i ? 0.12 : -0.12), 0.08, 0.08, 0.9, { rz: Math.PI / 2, seg: 7 });
  } else if (load === 'crystals') {
    for (let i = 0; i < 4; i++) k.gem(i % 2 ? '#67e8f9' : '#f0abfc', -0.25 + i * 0.17, 0.62, (i % 2) * 0.1 - 0.05, 0.1, 0.2, 0.1, { mat: 'glow', glow: 1.3 });
  } else {
    for (let i = 0; i < 3; i++) k.ball('#d9c08a', -0.22 + i * 0.22, 0.58, 0, 0.16, 0.14, 0.16, { seg: 8 });
  }
}

export function crate(k: Kit, wood: C = '#a8743f', s = 1) {
  k.block(wood, 0, 0, 0, 0.6 * s, 0.6 * s, 0.6 * s, { b: 0.08 });
  const d = tone(wood, -0.14);
  for (const sgn of [-1, 1]) {
    k.box(d, 0, 0.3 * s, sgn * 0.305 * s, 0.07 * s, 0.78 * s, 0.02, { rz: 0.78, b: 0.2 });
    k.box(d, sgn * 0.305 * s, 0.3 * s, 0, 0.02, 0.78 * s, 0.07 * s, { rx: 0.78, b: 0.2 });
  }
}

export function barrel(k: Kit, wood: C = '#9a6a3a', band: C = '#4b5563') {
  k.cyl(wood, 0, 0.3, 0, 0.2, 0.2, 0.6, { seg: 10 });
  k.ball(wood, 0, 0.3, 0, 0.23, 0.26, 0.23, { seg: 10 });
  for (const y of [0.1, 0.5]) k.torus(band, 0, y, 0, 0.215, 0.018, { rx: Math.PI / 2, seg: 12, mat: 'metal' });
}

export function fence(k: Kit, wood: C, len = 1, broken = false) {
  const n = Math.max(2, Math.round(len * 2) + 1);
  for (let i = 0; i < n; i++) {
    if (broken && i % 3 === 1) continue;
    k.block(wood, -len / 2 + (i / (n - 1)) * len, 0, 0, 0.07, 0.42, 0.07, { b: 0.2, rz: broken && i % 2 ? 0.3 : 0 });
  }
  k.box(tone(wood, -0.05), 0, 0.3, 0, broken ? len * 0.55 : len, 0.05, 0.04, { b: 0.3, rz: broken ? 0.12 : 0 });
  if (!broken) k.box(tone(wood, -0.05), 0, 0.14, 0, len, 0.05, 0.04, { b: 0.3 });
}

export function banner(k: Kit, cloth: C, pole: C = '#6b4423', h = 1.4) {
  k.cyl(pole, 0, h / 2, 0, 0.03, 0.035, h, { seg: 6 });
  k.ball('#fcd34d', 0, h + 0.03, 0, 0.05, 0.05, 0.05, { seg: 6, mat: 'gloss' });
  k.box(cloth, 0.2, h - 0.2, 0, 0.36, 0.3, 0.02, { b: 0.2, mat: 'sway' });
}

export function lanternPost(k: Kit, pole: C, light: C, h = 1.1) {
  k.cyl(pole, 0, h / 2, 0, 0.035, 0.05, h, { seg: 6 });
  k.box(pole, 0.13, h - 0.02, 0, 0.3, 0.04, 0.04, { b: 0.3 });
  k.box(pole, 0.24, h - 0.12, 0, 0.13, 0.03, 0.13, { b: 0.2 });
  k.box(light, 0.24, h - 0.22, 0, 0.1, 0.15, 0.1, { mat: 'glow', glow: 2, b: 0.2 });
  k.cone(pole, 0.24, h - 0.05, 0, 0.1, 0.08, { seg: 4, ry: Math.PI / 4 });
}

// ---------------------------------------------------------------- buildings
/** The toy castle from the concept: pale stone, orange cone roofs, a banner and a glowing door. */
export function castle(k: Kit, o: { wall: C; roof: C; banner: C; burnt?: boolean; door?: C }) {
  const w = o.wall;
  const dk = tone(w, -0.07);
  k.block(w, 0, 0, 0, 1.6, 1.1, 1.0, { b: 0.06 });
  for (let i = 0; i < 5; i++) k.block(dk, -0.64 + i * 0.32, 1.1, 0.42, 0.2, 0.18, 0.16, { b: 0.15 });
  k.block(o.door ?? '#ffb347', 0, 0, 0.5, 0.36, 0.5, 0.03, { b: 0.3, mat: o.burnt ? 'clay' : 'glow', glow: 1.4 });
  k.cyl(dk, 0, 0.5, 0.51, 0.18, 0.18, 0.03, { rx: Math.PI / 2, seg: 10 });
  for (const [x, z, h] of [[-0.8, -0.1, 1.6], [0.8, 0.1, 1.9], [0.2, -0.45, 2.3]] as const) {
    k.cyl(w, x, h / 2, z, 0.3, 0.32, h, { seg: 10 });
    k.cyl(dk, x, h + 0.06, z, 0.36, 0.34, 0.12, { seg: 10 });
    if (o.burnt) {
      k.cone('#2a2420', x, h + 0.25, z, 0.3, 0.35, { seg: 10 });
    } else {
      k.cone(o.roof, x, h + 0.42, z, 0.42, 0.72, { seg: 10 });
      k.box('#3b2a1e', x, h - 0.4, z + 0.3, 0.1, 0.18, 0.02, { b: 0.3 });
    }
  }
  if (!o.burnt) banner(k, o.banner, '#6b4423', 0.6);
  if (!o.burnt) {
    k.at(0.2, 2.3 + 0.72, -0.45, 0, 1, () => banner(k, o.banner, '#4b3a2a', 0.5));
    k.box(o.banner, 0, 0.78, 0.515, 0.34, 0.4, 0.02, { b: 0.2 });
    k.ball('#fcd34d', 0, 0.8, 0.53, 0.07, 0.07, 0.02, { seg: 6 });
  }
}

export function cottage(k: Kit, wall: C, roof: C, burnt = false) {
  k.block(wall, 0, 0, 0, 0.9, 0.6, 0.75, { b: 0.08 });
  if (burnt) {
    k.block('#2a2420', 0, 0.6, 0, 0.92, 0.08, 0.77, { b: 0.2 });
    k.rock('#3a3330', 0.3, 0.75, 0.1, 0.2, 0.12, 0.18);
  } else {
    k.tilt(0, 0.82, -0.2, 0.75, 0, 0, () => k.box(roof, 0, 0, 0, 1.05, 0.62, 0.07, { b: 0.3 }));
    k.tilt(0, 0.82, 0.2, -0.75, 0, 0, () => k.box(roof, 0, 0, 0, 1.05, 0.62, 0.07, { b: 0.3 }));
    k.block('#e2e8f0', 0.28, 0.7, -0.15, 0.14, 0.35, 0.14, { b: 0.2 });
  }
  k.block('#6b4423', -0.15, 0, 0.38, 0.2, 0.36, 0.02, { b: 0.3 });
  k.box('#fde68a', 0.2, 0.35, 0.38, 0.18, 0.16, 0.02, { mat: burnt ? 'clay' : 'glow', glow: 1.2, b: 0.2 });
}

export function windmillBody(k: Kit, wall: C, roof: C) {
  k.cyl(wall, 0, 0.9, 0, 0.42, 0.6, 1.8, { seg: 8 });
  k.cone(roof, 0, 2.05, 0, 0.55, 0.6, { seg: 8 });
  k.block('#6b4423', 0, 0, 0.5, 0.26, 0.42, 0.05, { b: 0.3 });
  k.box('#fde68a', 0, 1.2, 0.47, 0.16, 0.2, 0.03, { b: 0.2 });
}

/** Rotor at the origin, spinning about z. */
export function windmillRotor(k: Kit, sail: C = '#f8f1e4', frame: C = '#6b4423') {
  k.cyl(frame, 0, 0, 0.05, 0.08, 0.08, 0.15, { rx: Math.PI / 2, seg: 8 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    k.tilt(0, 0, 0.1, 0, 0, a, () => {
      k.box(frame, 0, 0.55, 0, 0.05, 1.1, 0.04, { b: 0.3 });
      k.box(sail, 0.12, 0.62, 0, 0.2, 0.75, 0.02, { b: 0.3 });
    });
  }
}

export function dock(k: Kit, wood: C, len = 2) {
  for (let i = 0; i < len * 3; i++) k.block(tone(wood, (i % 2) * 0.04), 0, 0, -len / 2 + 0.16 + i * 0.333, 0.8, 0.08, 0.3, { b: 0.2 });
  for (const sx of [-0.36, 0.36]) for (let j = 0; j <= len; j++) k.cyl(tone(wood, -0.1), sx, -0.15, -len / 2 + j, 0.07, 0.07, 0.6, { seg: 7 });
}

// ---------------------------------------------------------------- reef
export function branchCoral(k: Kit, c: C, s = 1, bleached = false) {
  const col = bleached ? '#ece7dc' : c;
  const tip = bleached ? '#f7f3ea' : tone(c, 0.1);
  k.caps(col, 0, 0.3 * s, 0, 0.09 * s, 0.35 * s, { seg: 7 });
  const arms: [number, number, number][] = [[0.6, 0, 0.5], [-0.6, 1.2, 0.55], [0.4, 2.4, 0.62], [-0.3, 3.8, 0.45]];
  for (const [rz, ry, h] of arms)
    k.tilt(0, 0.45 * s, 0, 0, ry, rz, () => {
      k.caps(col, 0, h * 0.5 * s, 0, 0.065 * s, h * 0.7 * s, { seg: 6 });
      k.ball(tip, 0, h * s, 0, 0.08 * s, 0.08 * s, 0.08 * s, { seg: 7 });
      k.tilt(0, h * 0.6 * s, 0, 0, 0, -rz * 1.3, () => {
        k.caps(col, 0, 0.16 * s, 0, 0.05 * s, 0.2 * s, { seg: 6 });
        k.ball(tip, 0, 0.3 * s, 0, 0.065 * s, 0.065 * s, 0.065 * s, { seg: 6 });
      });
    });
}

export function fanCoral(k: Kit, c: C, s = 1, bleached = false) {
  const col = bleached ? '#ece7dc' : c;
  k.cyl(tone(col, -0.1), 0, 0.15 * s, 0, 0.04 * s, 0.06 * s, 0.3 * s, { seg: 6 });
  k.fan(col, 0, 0.28 * s, 0, 0.55 * s, { mat: 'sway', seg: 14 });
  k.fan(tone(col, 0.08), 0, 0.29 * s, 0.01, 0.4 * s, { mat: 'sway', seg: 12, ry: Math.PI });
  for (let i = 0; i < 5; i++) k.caps(tone(col, -0.15), Math.cos(0.3 + i * 0.63) * 0.28 * s, 0.28 * s + Math.sin(0.3 + i * 0.63) * 0.28 * s, 0.015, 0.015 * s, 0.5 * s, { rz: 0.3 + i * 0.63 - Math.PI / 2, mat: 'sway', seg: 4 });
}

export function tubeSponge(k: Kit, c: C, s = 1, bleached = false) {
  const col = bleached ? '#e8e2d6' : c;
  for (const [x, z, h] of [[0, 0, 0.55], [0.17, 0.08, 0.4], [-0.14, 0.1, 0.32], [0.05, -0.16, 0.45]] as const) {
    k.cyl(col, x * s, (h / 2) * s, z * s, 0.09 * s, 0.1 * s, h * s, { seg: 10 });
    k.cyl(tone(col, -0.25), x * s, h * s + 0.001, z * s, 0.065 * s, 0.065 * s, 0.01, { seg: 10 });
  }
}

export function anemone(k: Kit, c: C, s = 1, bleached = false) {
  const col = bleached ? '#efe9df' : c;
  k.cyl(bleached ? '#d9d3c6' : '#f3b27a', 0, 0.08 * s, 0, 0.17 * s, 0.2 * s, 0.16 * s, { seg: 10 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    const r = 0.08 + (i % 2) * 0.07;
    k.tilt(Math.cos(a) * r * s, 0.15 * s, Math.sin(a) * r * s, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5, () => {
      k.caps(col, 0, 0.13 * s, 0, 0.03 * s, 0.2 * s, { mat: 'sway', seg: 5 });
    });
  }
}

export function kelp(k: Kit, c: C, h = 2.2) {
  for (let j = 0; j < 3; j++) {
    const ox = (j - 1) * 0.16;
    const hh = h * (0.7 + j * 0.15);
    const n = Math.round(hh / 0.3);
    for (let i = 0; i < n; i++) k.caps(tone(c, (i % 2) * 0.05), ox + Math.sin(i * 0.9 + j) * 0.07, 0.15 + i * 0.3, (j % 2) * 0.1, 0.055, 0.22, { mat: 'sway', seg: 5, rz: Math.sin(i + j) * 0.3 });
  }
}

export function starfish(k: Kit, c: C, s = 1) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    k.caps(c, Math.cos(a) * 0.12 * s, 0.04 * s, Math.sin(a) * 0.12 * s, 0.05 * s, 0.14 * s, { rz: Math.PI / 2, ry: -a, seg: 6 });
  }
  k.ball(c, 0, 0.04 * s, 0, 0.08 * s, 0.04 * s, 0.08 * s, { seg: 8 });
}

export function shell(k: Kit, c: C) {
  k.dome(c, 0, 0, 0, 0.16, 0.12, 0.14, { seg: 10 });
  for (let i = 0; i < 5; i++) k.caps(tone(c, -0.1), -0.1 + i * 0.05, 0.08, 0, 0.012, 0.2, { rx: Math.PI / 2, rz: (i - 2) * 0.25, seg: 4 });
}

export function anchor(k: Kit, c: C = '#4b5563') {
  k.cyl(c, 0, 0.6, 0, 0.05, 0.05, 1.1, { mat: 'metal', seg: 7, rz: 0.5 });
  k.torus(c, -0.1, 0.18, 0, 0.35, 0.05, { arc: Math.PI, rx: Math.PI, rz: 0.5, mat: 'metal', seg: 10 });
  k.torus(c, 0.3, 1.1, 0, 0.1, 0.03, { rz: 0.5, mat: 'metal', seg: 10 });
}

export function net(k: Kit, c: C = '#c8b88a') {
  for (let i = 0; i < 5; i++) k.caps(c, -0.4 + i * 0.2, 0.04, 0, 0.02, 0.9, { rx: Math.PI / 2, ry: 0.1 * i, seg: 4 });
  for (let i = 0; i < 5; i++) k.caps(c, 0, 0.05, -0.4 + i * 0.2, 0.02, 0.9, { rz: Math.PI / 2, seg: 4 });
  for (let i = 0; i < 4; i++) k.ball('#f97316', -0.45 + i * 0.3, 0.06, 0.45, 0.06, 0.06, 0.06, { seg: 6 });
}

// ---------------------------------------------------------------- stone, crystal, tech
export function crystalCluster(k: Kit, a: C, b: C, s = 1, glow = 0.55, shattered = false) {
  const parts: [number, number, number, number, number][] = [[0, 0, 1.2, 0, 0], [0.22, 0.05, 0.75, 0.4, 0.2], [-0.2, -0.04, 0.85, -0.45, -0.1], [0.05, 0.22, 0.55, 0.1, 0.5], [-0.05, -0.22, 0.6, -0.1, -0.5]];
  parts.forEach(([x, z, h, rz, rx], i) => {
    const hh = shattered && i === 0 ? h * 0.35 : h;
    k.tilt(x * s, 0, z * s, rx, i, rz, () => {
      k.cyl(i % 2 ? b : a, 0, (hh / 2) * s, 0, 0.13 * s, 0.15 * s, hh * s, { seg: 6, mat: glow > 0 ? 'glow' : 'gloss', glow: glow + 0.6, flat: true });
      if (!(shattered && i === 0)) k.cone(tone(i % 2 ? b : a, 0.1), 0, (hh + 0.11) * s, 0, 0.13 * s, 0.22 * s, { seg: 6, mat: glow > 0 ? 'glow' : 'gloss', glow: glow + 0.8, flat: true });
    });
  });
  k.rock('#3a3560', 0, 0.06 * s, 0, 0.35 * s, 0.12 * s, 0.3 * s);
}

export function gearShape(k: Kit, c: C, r: number, teeth: number, t = 0.16, hub: C = c) {
  k.cyl(c, 0, 0, 0, r * 0.82, r * 0.82, t, { mat: 'metal', seg: Math.max(12, teeth * 2) });
  k.cyl(hub, 0, 0, 0, r * 0.25, r * 0.25, t * 1.6, { mat: 'metal', seg: 10 });
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU;
    k.box(c, Math.cos(a) * r * 0.9, 0, Math.sin(a) * r * 0.9, r * 0.22, t, (TAU * r) / teeth / 2.1, { ry: -a, mat: 'metal', b: 0.15 });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    k.box(tone(c, -0.08), Math.cos(a) * r * 0.5, t * 0.55, Math.sin(a) * r * 0.5, r * 0.5, t * 0.2, r * 0.12, { ry: -a, mat: 'metal', b: 0.3 });
  }
}

export function lampPost(k: Kit, pole: C, light: C, h = 1.5) {
  k.cyl(pole, 0, h / 2, 0, 0.035, 0.06, h, { seg: 8, mat: 'metal' });
  k.cyl(pole, 0, 0.05, 0, 0.1, 0.12, 0.1, { seg: 8, mat: 'metal' });
  k.ball(light, 0, h + 0.08, 0, 0.11, 0.13, 0.11, { mat: 'glow', glow: 2, seg: 10 });
  k.cone(pole, 0, h + 0.24, 0, 0.13, 0.1, { seg: 8, mat: 'metal' });
}

export function building(k: Kit, body: C, roof: C, floors: number, lit: C, seed: number) {
  const h = 0.55 * floors + 0.2;
  k.block(body, 0, 0, 0, 0.95, h, 0.95, { b: 0.05 });
  k.block(roof, 0, h, 0, 1.02, 0.1, 1.02, { b: 0.3 });
  k.block(tone(roof, -0.05), 0.2, h + 0.1, -0.1, 0.3, 0.2, 0.3, { b: 0.2 });
  for (let f = 0; f < floors; f++)
    for (const side of [0, 1, 2, 3])
      for (const wx of [-0.22, 0.22]) {
        const on = ((seed + f * 3 + side * 5 + (wx > 0 ? 1 : 0)) % 4) !== 0;
        const a = (side * Math.PI) / 2;
        const y = 0.35 + f * 0.55;
        const px = Math.sin(a) * 0.48 + Math.cos(a) * wx;
        const pz = Math.cos(a) * 0.48 - Math.sin(a) * wx;
        k.box(on ? lit : '#475569', px, y, pz, 0.18, 0.24, 0.02, { ry: a, mat: on ? 'glow' : 'clay', glow: 1.1, b: 0.2 });
      }
}

export function cone(k: Kit) {
  k.block('#f97316', 0, 0, 0, 0.3, 0.04, 0.3, { b: 0.3 });
  k.cone('#f97316', 0, 0.2, 0, 0.1, 0.36, { seg: 10 });
  k.cyl('#f8fafc', 0, 0.2, 0, 0.068, 0.078, 0.07, { seg: 10 });
}

export function dome(k: Kit, body: C, glass: C, lit: boolean) {
  k.cyl(body, 0, 0.1, 0, 0.75, 0.78, 0.2, { seg: 16 });
  k.dome(glass, 0, 0.2, 0, 0.7, 0.62, 0.7, { seg: 16, mat: lit ? 'glow' : 'gloss', glow: 0.9 });
  for (let i = 0; i < 4; i++) k.torus(body, 0, 0.2, 0, 0.705, 0.025, { arc: Math.PI, rx: 0, ry: (i / 4) * Math.PI, mat: 'metal', seg: 14 });
  k.block(body, 0, 0, 0.72, 0.36, 0.42, 0.3, { b: 0.2 });
}

export function dish(k: Kit, c: C) {
  k.cyl(c, 0, 0.35, 0, 0.05, 0.08, 0.7, { seg: 8, mat: 'metal' });
  k.tilt(0, 0.78, 0, -0.7, 0, 0, () => {
    k.dome(c, 0, 0, 0, 0.5, 0.18, 0.5, { seg: 14, rx: Math.PI, mat: 'gloss' });
    k.cyl('#64748b', 0, -0.2, 0, 0.02, 0.02, 0.4, { seg: 5 });
    k.ball('#ef4444', 0, -0.42, 0, 0.05, 0.05, 0.05, { mat: 'glow', glow: 2, seg: 6 });
  });
}

export function lollipop(k: Kit, c: C, s = 1) {
  k.cyl('#fafafa', 0, 0.6 * s, 0, 0.035 * s, 0.035 * s, 1.2 * s, { seg: 6 });
  k.cyl(c, 0, 1.3 * s, 0, 0.36 * s, 0.36 * s, 0.13 * s, { rx: Math.PI / 2, seg: 18, mat: 'gloss' });
  k.torus('#ffffff', 0, 1.3 * s, 0.07 * s, 0.2 * s, 0.045 * s, { seg: 16, mat: 'gloss' });
  k.torus(tone(c, 0.15), 0, 1.3 * s, 0.07 * s, 0.31 * s, 0.03 * s, { seg: 16, mat: 'gloss' });
}

export function candyCane(k: Kit, s = 1, broken = false) {
  const n = broken ? 3 : 6;
  for (let i = 0; i < n; i++) k.cyl(i % 2 ? '#ef4444' : '#fafafa', 0, 0.12 * s + i * 0.2 * s, 0, 0.07 * s, 0.07 * s, 0.2 * s, { seg: 8, mat: 'gloss' });
  if (!broken) {
    k.torus('#ef4444', 0.2 * s, 1.2 * s, 0, 0.2 * s, 0.07 * s, { arc: Math.PI, seg: 10, mat: 'gloss' });
    k.cyl('#fafafa', 0.4 * s, 1.1 * s, 0, 0.07 * s, 0.07 * s, 0.2 * s, { seg: 8, mat: 'gloss' });
  }
}

export function gumdrop(k: Kit, c: C, s = 1) {
  k.dome(c, 0, 0, 0, 0.26 * s, 0.32 * s, 0.26 * s, { seg: 12, mat: 'gloss' });
  for (let i = 0; i < 5; i++) k.ball('#ffffff', Math.cos(i * 1.3) * 0.14 * s, 0.14 * s + (i % 2) * 0.08 * s, Math.sin(i * 1.3) * 0.14 * s, 0.025 * s, 0.025 * s, 0.025 * s, { seg: 5 });
}

export function cupcakeHouse(k: Kit, wrap: C, frost: C, cherry: C = '#e11d48') {
  k.cyl(wrap, 0, 0.35, 0, 0.6, 0.48, 0.7, { seg: 14 });
  for (let i = 0; i < 14; i++) k.box(tone(wrap, -0.08), Math.cos((i / 14) * TAU) * 0.55, 0.35, Math.sin((i / 14) * TAU) * 0.55, 0.05, 0.68, 0.04, { ry: -(i / 14) * TAU, b: 0.3, rz: 0.1 });
  k.ball(frost, 0, 0.85, 0, 0.68, 0.32, 0.68, { seg: 14, mat: 'gloss' });
  k.ball(frost, 0, 1.1, 0, 0.45, 0.25, 0.45, { seg: 12, mat: 'gloss' });
  k.ball(cherry, 0, 1.42, 0, 0.13, 0.13, 0.13, { seg: 10, mat: 'gloss' });
  k.block('#7c2d12', 0, 0, 0.5, 0.24, 0.38, 0.04, { b: 0.3 });
  k.box('#fde68a', 0.3, 0.5, 0.45, 0.14, 0.14, 0.03, { mat: 'glow', glow: 1.2, b: 0.3, ry: 0.5 });
}

export function donut(k: Kit, dough: C, icing: C) {
  k.torus(dough, 0, 0.2, 0, 0.32, 0.17, { rx: Math.PI / 2, seg: 16 });
  k.torus(icing, 0, 0.26, 0, 0.32, 0.14, { rx: Math.PI / 2, seg: 16, mat: 'gloss' });
  for (let i = 0; i < 8; i++) k.box(['#f472b6', '#60a5fa', '#facc15', '#34d399'][i % 4] as string, Math.cos(i * 0.8) * 0.32, 0.41, Math.sin(i * 0.8) * 0.32, 0.08, 0.02, 0.02, { ry: i, b: 0.4 });
}

export function tombstone(k: Kit, c: C, v = 0) {
  if (v % 2) {
    k.block(c, 0, 0, 0, 0.12, 0.7, 0.1, { b: 0.2 });
    k.box(c, 0, 0.5, 0, 0.42, 0.1, 0.1, { b: 0.2 });
  } else {
    k.block(c, 0, 0, 0, 0.42, 0.45, 0.12, { b: 0.15, rz: 0.06 });
    k.cyl(c, 0, 0.45, 0, 0.21, 0.21, 0.12, { rx: Math.PI / 2, seg: 10 });
    k.box(tone(c, -0.12), 0, 0.38, 0.065, 0.2, 0.04, 0.01, { b: 0.3 });
  }
  k.block('#4a4038', 0, 0, 0.25, 0.42, 0.06, 0.35, { b: 0.3 });
}

export function pumpkin(k: Kit, c: C = '#f97316', lit = true) {
  for (let i = 0; i < 6; i++) k.ball(c, Math.cos((i / 6) * TAU) * 0.08, 0.17, Math.sin((i / 6) * TAU) * 0.08, 0.14, 0.15, 0.14, { seg: 8 });
  k.cyl('#3f6212', 0, 0.35, 0, 0.025, 0.035, 0.1, { seg: 5 });
  if (lit) {
    k.box('#ffd24a', -0.07, 0.2, 0.2, 0.06, 0.06, 0.02, { mat: 'glow', glow: 2.5, rz: 0.78, b: 0.2 });
    k.box('#ffd24a', 0.07, 0.2, 0.2, 0.06, 0.06, 0.02, { mat: 'glow', glow: 2.5, rz: 0.78, b: 0.2 });
    k.box('#ffd24a', 0, 0.1, 0.205, 0.16, 0.04, 0.02, { mat: 'glow', glow: 2.5, b: 0.2 });
  }
}

export function balloon(k: Kit, a: C, b: C) {
  for (let i = 0; i < 8; i++) k.ball(i % 2 ? a : b, 0, 1.3, 0, 0.55, 0.65, 0.55, { seg: 16, ry: (i / 8) * TAU });
  k.ball(a, 0, 1.3, 0, 0.56, 0.66, 0.56, { seg: 8 });
  for (let i = 0; i < 4; i++) k.cyl('#6b4423', Math.cos(i * 1.57) * 0.16, 0.55, Math.sin(i * 1.57) * 0.16, 0.01, 0.01, 0.4, { seg: 4 });
  k.block('#a8743f', 0, 0.15, 0, 0.35, 0.25, 0.35, { b: 0.2 });
}

export function neonPalm(k: Kit, a: C, b: C) {
  for (let i = 0; i < 6; i++) k.cyl('#1e1b4b', i * 0.03, 0.2 + i * 0.36, 0, 0.08, 0.1, 0.36, { seg: 7 });
  for (let i = 0; i < 6; i++) k.torus(a, i * 0.03, 0.38 + i * 0.36, 0, 0.1, 0.012, { rx: Math.PI / 2, mat: 'glow', glow: 2.2, seg: 10 });
  for (let i = 0; i < 6; i++) {
    const an = (i / 6) * TAU;
    k.tilt(0.18, 2.25, 0, 0, an, 0, () => k.caps(b, 0.45, -0.1, 0, 0.035, 0.75, { rz: 1.2, mat: 'glow', glow: 2, seg: 5 }));
  }
}

export function pyramidHolo(k: Kit, c: C, s = 1) {
  k.cone(c, 0, 0.5 * s, 0, 0.6 * s, 1.0 * s, { seg: 4, mat: 'glow', glow: 0.6, flat: true });
  k.block('#1e1b4b', 0, 0, 0, 1.0 * s, 0.08, 1.0 * s, { b: 0.3 });
}

export function speaker(k: Kit, c: C, glow: C) {
  k.block(c, 0, 0, 0, 0.6, 1.0, 0.5, { b: 0.08 });
  for (const y of [0.3, 0.72]) {
    k.cyl('#0b0b16', 0, y, 0.26, 0.19 - (y > 0.5 ? 0.07 : 0), 0.19 - (y > 0.5 ? 0.07 : 0), 0.03, { rx: Math.PI / 2, seg: 14 });
    k.torus(glow, 0, y, 0.27, 0.19 - (y > 0.5 ? 0.07 : 0), 0.015, { mat: 'glow', glow: 2, seg: 16 });
  }
}

export function rover(k: Kit, body: C) {
  k.block(body, 0, 0.18, 0, 0.8, 0.22, 0.5, { b: 0.15 });
  k.block('#1e293b', 0.15, 0.4, 0, 0.3, 0.16, 0.4, { b: 0.2 });
  for (const x of [-0.3, 0, 0.3]) for (const z of [-0.3, 0.3]) k.cyl('#374151', x, 0.12, z, 0.11, 0.11, 0.08, { rx: Math.PI / 2, seg: 10 });
  k.cyl('#94a3b8', -0.3, 0.6, 0, 0.012, 0.012, 0.4, { seg: 4 });
  k.dome('#e5e7eb', -0.3, 0.8, 0, 0.12, 0.04, 0.12, { seg: 10 });
}

export function flag(k: Kit, a: C, b: C, h = 1.2) {
  k.cyl('#d1d5db', 0, h / 2, 0, 0.02, 0.025, h, { seg: 6, mat: 'metal' });
  k.box(a, 0.22, h - 0.15, 0, 0.42, 0.26, 0.015, { b: 0.2 });
  k.box(b, 0.12, h - 0.1, 0.01, 0.14, 0.1, 0.015, { b: 0.2 });
}

export function idol(k: Kit, stone: C, moss: C) {
  k.block(stone, 0, 0, 0, 0.9, 0.3, 0.8, { b: 0.1 });
  k.block(stone, 0, 0.3, 0, 0.75, 1.0, 0.65, { b: 0.08 });
  k.block(tone(stone, -0.08), 0, 1.3, 0, 0.85, 0.2, 0.72, { b: 0.15 });
  k.block(tone(stone, -0.18), -0.17, 0.85, 0.33, 0.16, 0.12, 0.02, { b: 0.3 });
  k.block(tone(stone, -0.18), 0.17, 0.85, 0.33, 0.16, 0.12, 0.02, { b: 0.3 });
  k.box(tone(stone, 0.05), 0, 0.7, 0.36, 0.12, 0.22, 0.08, { b: 0.3 });
  k.block(tone(stone, -0.18), 0, 0.45, 0.33, 0.4, 0.08, 0.02, { b: 0.3 });
  k.ball(moss, 0.25, 1.5, 0.1, 0.25, 0.1, 0.25, { seg: 8 });
  k.ball(moss, -0.3, 0.3, 0.3, 0.2, 0.1, 0.2, { seg: 8 });
}

export function rafflesia(k: Kit, c: C = '#dc2626') {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    k.ball(c, Math.cos(a) * 0.26, 0.06, Math.sin(a) * 0.26, 0.22, 0.06, 0.18, { ry: -a, seg: 10 });
    k.ball('#fef3c7', Math.cos(a) * 0.3, 0.115, Math.sin(a) * 0.3, 0.04, 0.01, 0.04, { seg: 5 });
  }
  k.cyl(tone(c, -0.15), 0, 0.12, 0, 0.14, 0.16, 0.14, { seg: 12 });
  k.cyl('#3b0a0a', 0, 0.195, 0, 0.1, 0.1, 0.01, { seg: 12 });
}

export function hydrant(k: Kit) {
  k.cyl('#dc2626', 0, 0.18, 0, 0.09, 0.1, 0.36, { seg: 10, mat: 'gloss' });
  k.dome('#dc2626', 0, 0.36, 0, 0.1, 0.08, 0.1, { seg: 10, mat: 'gloss' });
  k.cyl('#dc2626', 0, 0.24, 0, 0.04, 0.04, 0.28, { rz: Math.PI / 2, seg: 6, mat: 'gloss' });
}

export function bench(k: Kit, wood: C, iron: C = '#374151') {
  for (let i = 0; i < 3; i++) k.block(wood, 0, 0.26, -0.12 + i * 0.12, 0.9, 0.04, 0.09, { b: 0.3 });
  for (let i = 0; i < 2; i++) k.box(wood, 0, 0.45 + i * 0.1, -0.2, 0.9, 0.06, 0.03, { b: 0.3 });
  for (const x of [-0.38, 0.38]) k.block(iron, x, 0, 0, 0.05, 0.28, 0.3, { b: 0.2, mat: 'metal' });
}

export function planterTree(k: Kit, pot: C, leaf: C) {
  k.block(pot, 0, 0, 0, 0.55, 0.3, 0.55, { b: 0.12 });
  k.block('#5b3d22', 0, 0.3, 0, 0.45, 0.02, 0.45, { b: 0.3 });
  k.cyl('#6b4a2b', 0, 0.6, 0, 0.04, 0.06, 0.6, { seg: 6 });
  k.ball(leaf, 0, 1.0, 0, 0.32, 0.3, 0.32, { mat: 'sway' });
  k.ball(tone(leaf, 0.05), 0.15, 0.9, 0.1, 0.2, 0.18, 0.2, { mat: 'sway' });
}

export function igloo(k: Kit) {
  k.dome('#f4f9ff', 0, 0, 0, 0.8, 0.6, 0.8, { seg: 14 });
  for (let i = 1; i < 4; i++) k.torus('#cfe4f5', 0, i * 0.14, 0, Math.sqrt(1 - Math.pow((i * 0.14) / 0.6, 2)) * 0.8, 0.012, { rx: Math.PI / 2, seg: 18 });
  k.cyl('#f4f9ff', 0, 0.2, 0.72, 0.28, 0.28, 0.4, { rx: Math.PI / 2, seg: 10 });
  k.disc('#1e3a5f', 0, 0.2, 0.925, 0.18, { rx: 0 });
}

export function girder(k: Kit, c: C, len: number) {
  k.box(c, 0, 0, 0, len, 0.08, 0.3, { b: 0.2, mat: 'metal' });
  k.box(c, 0, 0.3, 0, len, 0.08, 0.3, { b: 0.2, mat: 'metal' });
  const n = Math.max(2, Math.round(len / 0.5));
  for (let i = 0; i < n; i++) k.box(tone(c, -0.05), -len / 2 + (i + 0.5) * (len / n), 0.15, 0, 0.05, 0.42, 0.05, { rz: i % 2 ? 0.7 : -0.7, mat: 'metal', b: 0.2 });
}

export function pipe(k: Kit, c: C, len: number) {
  k.cyl(c, 0, 0, 0, 0.09, 0.09, len, { rz: Math.PI / 2, seg: 10, mat: 'metal' });
  for (const x of [-len / 2, len / 2]) k.cyl(tone(c, -0.08), x, 0, 0, 0.12, 0.12, 0.06, { rz: Math.PI / 2, seg: 10, mat: 'metal' });
}

export function birdhouse(k: Kit, body: C, roof: C) {
  k.cyl('#8a6238', 0, 0.5, 0, 0.03, 0.035, 1.0, { seg: 6 });
  k.block(body, 0, 1.0, 0, 0.26, 0.26, 0.24, { b: 0.15 });
  k.tilt(0, 1.3, -0.07, 0.75, 0, 0, () => k.box(roof, 0, 0, 0, 0.34, 0.22, 0.03, { b: 0.3 }));
  k.tilt(0, 1.3, 0.07, -0.75, 0, 0, () => k.box(roof, 0, 0, 0, 0.34, 0.22, 0.03, { b: 0.3 }));
  k.disc('#3b2a1e', 0, 1.15, 0.122, 0.05, { rx: 0 });
}
