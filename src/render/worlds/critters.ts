/** Small harmless animals for the land around the board, drawn facing +z, about half a cell tall. */
import * as THREE from 'three';
import { tone, type Kit } from './kit.ts';

type C = THREE.ColorRepresentation;
const eyes = (k: Kit, x: number, y: number, z: number, r = 0.035) => {
  for (const s of [-1, 1]) k.ball('#1f1a17', s * x, y, z, r, r, r, { seg: 6, mat: 'gloss', noAo: true });
};

export const sheep = (k: Kit) => {
  for (const [x, y, z, r] of [[0, 0.34, -0.05, 0.25], [0.13, 0.4, 0.06, 0.17], [-0.13, 0.4, 0.06, 0.17], [0, 0.46, -0.1, 0.17], [0, 0.33, -0.24, 0.16]] as const) k.ball('#fbf7ee', x, y, z, r, r * 0.9, r, { seg: 7 });
  k.ball('#4a3b35', 0, 0.42, 0.27, 0.12, 0.13, 0.13, { seg: 8 });
  for (const s of [-1, 1]) {
    k.ball('#4a3b35', s * 0.14, 0.45, 0.24, 0.07, 0.035, 0.04, { seg: 6 });
    for (const z of [-0.18, 0.12]) k.cyl('#4a3b35', s * 0.12, 0.09, z, 0.035, 0.035, 0.18, { seg: 5 });
  }
  for (const s of [-1, 1]) k.ball('#ffffff', s * 0.05, 0.46, 0.38, 0.03, 0.03, 0.02, { seg: 5, noAo: true });
};
export const owl = (k: Kit) => {
  k.ball('#8a7bb8', 0, 0.28, 0, 0.2, 0.27, 0.18, { seg: 9 });
  k.ball('#d8cef2', 0, 0.22, 0.09, 0.13, 0.17, 0.11, { seg: 8 });
  for (const s of [-1, 1]) {
    k.ball('#fff3c4', s * 0.08, 0.4, 0.14, 0.075, 0.075, 0.04, { seg: 8, mat: 'glow', glow: 1.1 });
    k.ball('#1f1a2a', s * 0.08, 0.4, 0.175, 0.035, 0.035, 0.02, { seg: 6, noAo: true });
    k.cone('#6d5fa0', s * 0.12, 0.56, 0, 0.05, 0.14, { seg: 4, rz: -s * 0.3 });
    k.ball('#6d5fa0', s * 0.2, 0.26, -0.02, 0.05, 0.17, 0.12, { seg: 6 });
  }
  k.cone('#f5b942', 0, 0.35, 0.19, 0.03, 0.07, { seg: 4, rx: 2.2 });
};
export const meerkat = (k: Kit) => {
  k.caps('#d9a566', 0, 0.28, 0, 0.1, 0.26, { seg: 7 });
  k.ball('#f0d2a0', 0, 0.26, 0.05, 0.075, 0.17, 0.07, { seg: 7 });
  k.ball('#d9a566', 0, 0.54, 0.02, 0.11, 0.1, 0.11, { seg: 8 });
  k.cone('#c08d52', 0, 0.52, 0.14, 0.05, 0.1, { seg: 6, rx: Math.PI / 2 });
  for (const s of [-1, 1]) {
    k.ball('#5b3d22', s * 0.06, 0.56, 0.09, 0.035, 0.035, 0.025, { seg: 6, noAo: true });
    k.ball('#a87845', s * 0.1, 0.62, -0.01, 0.035, 0.035, 0.02, { seg: 5 });
    k.caps('#c9955a', s * 0.1, 0.3, 0.07, 0.025, 0.1, { seg: 5, rx: 0.5 });
  }
  k.caps('#c08d52', 0, 0.07, -0.16, 0.03, 0.24, { seg: 5, rx: 1.3 });
};
export const penguin = (k: Kit) => {
  k.ball('#26324a', 0, 0.27, 0, 0.18, 0.27, 0.17, { seg: 9 });
  k.ball('#ffffff', 0, 0.24, 0.07, 0.13, 0.2, 0.12, { seg: 8 });
  k.ball('#26324a', 0, 0.5, 0.01, 0.13, 0.12, 0.13, { seg: 8 });
  k.cone('#f59e0b', 0, 0.48, 0.17, 0.04, 0.11, { seg: 6, rx: Math.PI / 2 });
  for (const s of [-1, 1]) {
    k.ball('#ffffff', s * 0.055, 0.53, 0.105, 0.035, 0.035, 0.02, { seg: 6, noAo: true });
    k.ball('#26324a', s * 0.19, 0.28, 0, 0.035, 0.16, 0.08, { seg: 6, rz: s * 0.3 });
    k.ball('#f59e0b', s * 0.08, 0.025, 0.07, 0.06, 0.025, 0.09, { seg: 6 });
  }
  eyes(k, 0.055, 0.53, 0.125, 0.018);
};
/** A lizard: salamander, newt or gecko by colour. */
export const lizard = (body: C, spot: C, glow = false) => (k: Kit) => {
  k.caps(body, 0, 0.12, 0, 0.095, 0.24, { seg: 7, rx: Math.PI / 2 });
  k.ball(body, 0, 0.16, 0.25, 0.12, 0.09, 0.13, { seg: 8 });
  k.cone(body, 0, 0.1, -0.34, 0.07, 0.36, { seg: 6, rx: -Math.PI / 2 });
  for (let i = 0; i < 4; i++) k.ball(spot, (i % 2 ? 0.04 : -0.04), 0.205, 0.12 - i * 0.1, 0.035, 0.02, 0.035, { seg: 5, mat: glow ? 'glow' : 'clay', glow: 1.6 });
  for (const s of [-1, 1]) for (const z of [-0.12, 0.13]) k.caps(tone(body, -0.05), s * 0.13, 0.06, z, 0.03, 0.1, { seg: 5, rz: s * 0.9 });
  eyes(k, 0.075, 0.22, 0.29, 0.03);
};
export const frog = (body: C, belly: C) => (k: Kit) => {
  k.ball(body, 0, 0.16, 0, 0.19, 0.15, 0.2, { seg: 9 });
  k.ball(belly, 0, 0.12, 0.07, 0.15, 0.1, 0.15, { seg: 8 });
  for (const s of [-1, 1]) {
    k.ball(body, s * 0.1, 0.3, 0.07, 0.07, 0.07, 0.07, { seg: 7 });
    k.ball('#ffffff', s * 0.11, 0.315, 0.115, 0.045, 0.05, 0.035, { seg: 6, noAo: true });
    k.ball('#1f1a17', s * 0.115, 0.315, 0.145, 0.022, 0.03, 0.015, { seg: 5, noAo: true });
    k.ball(tone(body, -0.05), s * 0.19, 0.09, -0.06, 0.07, 0.08, 0.13, { seg: 7 });
    k.ball(tone(body, -0.05), s * 0.15, 0.025, 0.16, 0.06, 0.025, 0.07, { seg: 6 });
  }
};
export const crab = (shell: C) => (k: Kit) => {
  k.ball(shell, 0, 0.15, 0, 0.21, 0.11, 0.16, { seg: 9 });
  for (const s of [-1, 1]) {
    k.cyl(shell, s * 0.07, 0.28, 0.08, 0.018, 0.018, 0.12, { seg: 4 });
    k.ball('#ffffff', s * 0.07, 0.35, 0.09, 0.04, 0.045, 0.04, { seg: 6, noAo: true });
    k.ball('#1f1a17', s * 0.07, 0.355, 0.125, 0.02, 0.025, 0.012, { seg: 5, noAo: true });
    k.ball(tone(shell, 0.04), s * 0.28, 0.2, 0.13, 0.09, 0.07, 0.08, { seg: 7 });
    for (let i = 0; i < 3; i++) k.caps(tone(shell, -0.06), s * 0.23, 0.07, -0.1 + i * 0.08, 0.02, 0.13, { seg: 4, rz: s * 0.8 });
  }
};
export const cat = (fur: C, belly: C) => (k: Kit) => {
  k.ball(fur, 0, 0.2, -0.05, 0.15, 0.2, 0.18, { seg: 8 });
  k.ball(belly, 0, 0.19, 0.06, 0.09, 0.14, 0.09, { seg: 7 });
  k.ball(fur, 0, 0.44, 0.06, 0.15, 0.13, 0.13, { seg: 9 });
  for (const s of [-1, 1]) k.cone(fur, s * 0.1, 0.58, 0.04, 0.055, 0.12, { seg: 4 });
  k.caps(fur, 0.12, 0.3, -0.24, 0.03, 0.34, { seg: 5, rz: -0.4, rx: -0.3 });
  eyes(k, 0.06, 0.46, 0.175, 0.026);
};
/** A little round robot; `light` is its eye. */
export const bot = (shell: C, trim: C, light: C) => (k: Kit) => {
  k.ball(shell, 0, 0.25, 0, 0.19, 0.19, 0.18, { seg: 10, mat: 'metal' });
  k.torus(trim, 0, 0.25, 0, 0.19, 0.022, { rx: Math.PI / 2, seg: 12, mat: 'metal' });
  k.ball(light, 0, 0.29, 0.155, 0.065, 0.065, 0.035, { seg: 8, mat: 'glow', glow: 2 });
  for (const s of [-1, 1]) k.cyl(trim, s * 0.09, 0.04, 0, 0.045, 0.055, 0.08, { seg: 7, mat: 'metal' });
  k.cyl(trim, 0, 0.5, 0, 0.012, 0.012, 0.14, { seg: 4, mat: 'metal' });
  k.ball(light, 0, 0.58, 0, 0.03, 0.03, 0.03, { seg: 6, mat: 'glow', glow: 2 });
};
