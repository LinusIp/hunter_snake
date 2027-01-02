/**
 * Wall pieces with different silhouettes. Every piece fills its cell (so what you see is what you crash into), stands
 * on the floor (y = 0) and stays under 1 cell tall, so the chase camera sees over it. Pieces that have a direction
 * follow their neighbours.
 */
import * as THREE from 'three';
import { hash, tone, type Kit, type Mat } from './kit.ts';
import type { Nb, WallPiece } from './island.ts';
import { wallSet, type WallSet } from './tiles.ts';
import * as P from './props.ts';

type C = THREE.ColorRepresentation;
const H = (v: number, i: number, s = 0) => hash(Math.floor(v * 9973), i, s);

/** true when the run goes along z */
const alongZ = (nb: Nb) => (nb.n || nb.s) && !(nb.e || nb.w);
/** Draw in a frame whose x axis follows the run. */
function along(k: Kit, nb: Nb, fn: () => void): void {
  if (alongZ(nb)) k.at(0, 0, 0, Math.PI / 2, 1, fn);
  else fn();
}

/** The world's masonry, low enough for the chase camera. */
export const masonry = (o: WallSet): WallPiece => wallSet({ ...o, height: o.height ?? (o.knob ? 0.56 : 0.68) });

/** A clipped hedge with a lumpy top and a few blossoms. */
export const hedge = (leaf: C, bloom?: C): WallPiece => (k, nb, v) => {
  const x0 = nb.w ? -0.5 : -0.45, x1 = nb.e ? 0.5 : 0.45, z0 = nb.n ? -0.5 : -0.45, z1 = nb.s ? 0.5 : 0.45;
  k.box(tone(leaf, -0.04), (x0 + x1) / 2, 0.32, (z0 + z1) / 2, x1 - x0, 0.64, z1 - z0, { b: 0.22 });
  for (let i = 0; i < 4; i++) {
    const x = (i % 2 ? 0.22 : -0.22) + (H(v, i) - 0.5) * 0.12;
    const z = (i < 2 ? 0.22 : -0.22) + (H(v, i, 1) - 0.5) * 0.12;
    k.ball(tone(leaf, (H(v, i, 2) - 0.4) * 0.08), x, 0.6, z, 0.3, 0.2 + H(v, i, 3) * 0.1, 0.3, { seg: 7 });
  }
  if (bloom) for (let i = 0; i < 4; i++) k.ball(bloom, (H(v, i, 6) - 0.5) * 0.7, 0.8, (H(v, i, 7) - 0.5) * 0.7, 0.055, 0.045, 0.055, { seg: 5, noAo: true });
};

/** A heap of boulders. */
export const boulders = (c: C, moss?: C, mat?: Mat): WallPiece => (k, _nb, v) => {
  k.rock(tone(c, (v - 0.5) * 0.06), -0.1, 0.34, 0.05, 0.46, 0.5, 0.44, { ry: v * 6, mat });
  k.rock(tone(c, -0.04), 0.27, 0.22, -0.2, 0.28, 0.32, 0.28, { ry: v * 9, mat });
  k.rock(tone(c, 0.05), 0.24, 0.18, 0.27, 0.24, 0.26, 0.22, { ry: v * 4, mat });
  k.rock(tone(c, 0.02), -0.3, 0.14, -0.33, 0.18, 0.2, 0.16, { ry: v * 7, mat });
  if (moss) k.ball(moss, -0.1, 0.78, 0.05, 0.27, 0.08, 0.25, { seg: 7 });
};

/** Sharpened stakes, two rows deep, lashed together. */
export const palisade = (wood: C, tip: C): WallPiece => (k, nb, v) => along(k, nb, () => {
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 4; i++) {
      const h = 0.56 + H(v, i, r) * 0.16;
      const x = -0.37 + i * 0.245;
      const z = r ? -0.2 : 0.2;
      k.cyl(tone(wood, (H(v, i, r + 4) - 0.5) * 0.08), x, h / 2, z, 0.115, 0.125, h, { seg: 6 });
      k.cone(tip, x, h + 0.1, z, 0.115, 0.2, { seg: 6 });
    }
  for (const s of [-1, 1]) k.box(tone(wood, -0.12), 0, 0.36, s * 0.33, 0.98, 0.08, 0.05, { b: 0.3 });
});

/** Stacked logs, cut ends showing. */
export const logPile = (bark: C, end: C): WallPiece => (k, nb, v) => along(k, nb, () => {
  for (const [z, y] of [[-0.3, 0.17], [0, 0.17], [0.3, 0.17], [-0.15, 0.43], [0.15, 0.43], [0, 0.68]] as const) {
    const l = 0.92 + H(v, y * 100 + z * 10) * 0.06;
    k.cyl(tone(bark, (H(v, z * 30 + y * 7) - 0.5) * 0.08), 0, y, z, 0.16, 0.16, l, { rz: Math.PI / 2, seg: 7 });
    for (const s of [-1, 1]) k.cyl(end, s * l * 0.5, y, z, 0.12, 0.12, 0.012, { rz: Math.PI / 2, seg: 7 });
  }
});

/** Broken columns on a plinth. */
export const columns = (c: C, moss?: C, mat?: Mat): WallPiece => (k, _nb, v) => {
  k.box(tone(c, -0.05), 0, 0.08, 0, 0.94, 0.16, 0.94, { b: 0.2, mat });
  const spots: [number, number, number][] = [[-0.22, -0.2, 0.5 + v * 0.3], [0.23, 0.18, 0.3 + H(v, 1) * 0.3]];
  for (const [x, z, h] of spots) {
    k.cyl(c, x, 0.16 + h / 2, z, 0.19, 0.2, h, { seg: 9, mat });
    k.cyl(tone(c, 0.05), x, 0.19, z, 0.25, 0.25, 0.07, { seg: 9, mat });
    k.cyl(tone(c, 0.05), x, 0.16 + h * 0.96, z, 0.24, 0.2, 0.08, { seg: 9, mat });
  }
  k.cyl(tone(c, -0.03), 0.2, 0.31, -0.25, 0.15, 0.15, 0.36, { rz: 1.5, ry: 0.5 + v, seg: 8, mat });
  if (moss) k.ball(moss, -0.25, 0.17, 0.28, 0.2, 0.07, 0.18, { seg: 7 });
};

/** Two or three crates, stacked askew. */
export const crates = (wood: C): WallPiece => (k, _nb, v) => {
  k.at(-0.13, 0, 0.1, (v - 0.5) * 0.3, 0.98, () => P.crate(k, wood, 1));
  k.at(0.27, 0, -0.27, v, 0.62, () => P.crate(k, tone(wood, 0.05), 1));
  k.at(-0.1, 0.57, 0.08, v * 2, 0.6, () => P.crate(k, tone(wood, 0.03), 1));
};

/** Jars, big and small. */
export const jars = (a: C, b: C): WallPiece => (k, _nb, v) => {
  const jar = (c: C, x: number, z: number, s: number) => {
    k.ball(c, x, 0.3 * s, z, 0.28 * s, 0.3 * s, 0.28 * s, { seg: 9 });
    k.cyl(c, x, 0.62 * s, z, 0.15 * s, 0.12 * s, 0.16 * s, { seg: 9 });
    k.cyl('#3b2a1e', x, 0.705 * s, z, 0.11 * s, 0.11 * s, 0.01, { seg: 9 });
    k.torus(b, x, 0.36 * s, z, 0.275 * s, 0.025, { rx: Math.PI / 2, seg: 10 });
  };
  jar(a, -0.16, -0.12, 1.2);
  jar(tone(a, 0.05), 0.27, 0.2, 0.85);
  jar(tone(a, -0.05), -0.2, 0.33, 0.55 + v * 0.1);
  jar(tone(a, 0.02), 0.28, -0.3, 0.6);
};

/** Sharp shards leaning apart: ice, obsidian or crystal. */
export const shards = (c: C, c2: C, mat: Mat = 'gloss', glow = 1): WallPiece => (k, _nb, v) => {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283 + v * 5;
    const r = i === 0 ? 0 : 0.26;
    const h = i === 0 ? 0.92 : 0.5 + H(v, i) * 0.28;
    k.tilt(Math.cos(a) * r, 0, Math.sin(a) * r, Math.sin(a) * 0.28 * Math.sign(r), 0, -Math.cos(a) * 0.28 * Math.sign(r), () =>
      k.cone(i % 2 ? c : c2, 0, h / 2, 0, 0.21, h, { seg: 5, flat: true, mat, glow }));
  }
  k.rock(tone(c, -0.12), 0, 0.06, 0, 0.44, 0.12, 0.42, { mat: mat === 'glow' ? 'clay' : mat });
};

/** A round snowdrift or dune over something buried. */
export const drift = (c: C, buried: C): WallPiece => (k, _nb, v) => {
  k.ball(c, 0, 0.12, 0, 0.49, 0.5, 0.47, { seg: 10 });
  k.ball(tone(c, -0.02), 0.22, 0.08, 0.2, 0.28, 0.32, 0.27, { seg: 8 });
  k.tilt(-0.08, 0.5, 0, 0.2, v * 6, 0.35, () => {
    k.cyl(buried, 0, 0.12, 0, 0.05, 0.06, 0.5, { seg: 6 });
    k.box(buried, 0, 0.26, 0, 0.34, 0.1, 0.06, { b: 0.2 });
  });
};

/** A carved idol head, squat and staring. */
export const idolHead = (c: C, eye: C, moss?: C): WallPiece => (k, _nb, v) => k.at(0, 0, 0, Math.floor(v * 4) * (Math.PI / 2), 1, () => {
  k.box(tone(c, -0.05), 0, 0.09, 0, 0.94, 0.18, 0.94, { b: 0.2 });
  k.box(c, 0, 0.5, 0, 0.74, 0.66, 0.74, { b: 0.14 });
  k.box(tone(c, 0.05), 0, 0.87, 0, 0.84, 0.14, 0.84, { b: 0.3 });
  for (const s of [-1, 1]) {
    for (const x of [-0.17, 0.17]) k.box(eye, x, 0.6, s * 0.375, 0.13, 0.1, 0.02, { b: 0.3, noAo: true });
    k.box(tone(c, 0.06), 0, 0.47, s * 0.4, 0.12, 0.24, 0.1, { b: 0.3 });
    k.box(tone(c, -0.2), 0, 0.28, s * 0.375, 0.4, 0.07, 0.02, { b: 0.3 });
    k.box(tone(c, 0.03), s * 0.41, 0.5, 0, 0.1, 0.34, 0.24, { b: 0.3 });
  }
  if (moss) k.ball(moss, 0.2, 0.93, -0.1, 0.24, 0.05, 0.24, { seg: 7 });
});

/** Roots arching over each other out of the ground. */
export const roots = (bark: C, leaf: C): WallPiece => (k, _nb, v) => {
  for (let i = 0; i < 3; i++)
    k.torus(tone(bark, (i - 1) * 0.04), (i - 1) * 0.06, 0.02, (i - 1) * 0.14, 0.3 + i * 0.07, 0.1 - i * 0.012, { arc: Math.PI, ry: v * 3 + i * 1.05, seg: 9 });
  k.ball(tone(bark, -0.03), 0, 0.24, 0, 0.27, 0.34, 0.27, { seg: 7 });
  for (let i = 0; i < 3; i++) k.ball(leaf, Math.cos(i * 2.1 + v) * 0.24, 0.5 + H(v, i) * 0.16, Math.sin(i * 2.1 + v) * 0.24, 0.18, 0.1, 0.18, { seg: 6 });
};

/** A clump of fat mushrooms. */
export const toadstools = (cap: C, cap2: C, glow = 0): WallPiece => (k, _nb, v) => {
  const o = glow ? { mat: 'glow' as const, glow } : { mat: 'gloss' as const };
  for (const [x, z, s, i] of [[-0.12, -0.08, 1, 0], [0.28, 0.22, 0.66, 1], [-0.28, 0.3, 0.5, 2], [0.27, -0.28, 0.56, 3]] as const) {
    const h = (0.58 + H(v, i) * 0.1) * s;
    k.cyl('#efe4d2', x, h / 2, z, 0.12 * s, 0.17 * s, h, { seg: 7 });
    k.dome(i % 2 ? cap2 : cap, x, h * 0.92, z, 0.38 * s, 0.3 * s, 0.38 * s, { seg: 10, ...o });
  }
};

/** Glowing cracks through a dark block. */
export const emberRock = (c: C, glow: C): WallPiece => (k, _nb, v) => {
  k.box(c, 0, 0.36, 0, 0.94, 0.72, 0.94, { b: 0.2, flat: true });
  k.rock(tone(c, 0.04), 0.1, 0.72, -0.05, 0.36, 0.2, 0.34, { ry: v * 6 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    k.at(0, 0, 0, a, 1, () => {
      k.box(glow, (H(v, i) - 0.5) * 0.3, 0.36, 0.472, 0.05, 0.46, 0.01, { rz: 0.5, mat: 'glow', glow: 1.7, b: 0.1 });
      k.box(glow, (H(v, i) - 0.5) * 0.3 + 0.13, 0.3, 0.472, 0.04, 0.24, 0.01, { rz: -0.7, mat: 'glow', glow: 1.7, b: 0.1 });
    });
  }
};

/** Coral fingers crowding up from a rounded stone. */
export const coral = (c: C, c2: C): WallPiece => (k, _nb, v) => {
  k.box('#97a5b0', 0, 0.14, 0, 0.94, 0.28, 0.94, { b: 0.4 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + v * 5;
    const r = i ? 0.27 : 0;
    const h = i ? 0.3 + H(v, i) * 0.22 : 0.46;
    const col = i % 2 ? c : c2;
    k.tilt(Math.cos(a) * r, 0.26, Math.sin(a) * r, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3, () => {
      k.caps(col, 0, h * 0.4, 0, 0.085, h * 0.7, { seg: 6 });
      k.ball(tone(col, 0.1), 0, h * 0.95, 0, 0.11, 0.1, 0.11, { seg: 7 });
    });
  }
};
/** Fat tubes of sponge. */
export const sponge = (c: C, mouth: C): WallPiece => (k, _nb, v) => {
  for (const [x, z, r, i] of [[-0.2, -0.16, 0.25, 0], [0.24, -0.22, 0.19, 1], [0.2, 0.22, 0.23, 2], [-0.25, 0.27, 0.17, 3]] as const) {
    const h = 0.5 + H(v, i) * 0.38;
    k.cyl(tone(c, (i - 1.5) * 0.03), x, h / 2, z, r, r * 0.82, h, { seg: 9 });
    k.torus(tone(c, 0.08), x, h, z, r * 0.9, 0.045, { rx: Math.PI / 2, seg: 10 });
    k.cyl(mouth, x, h + 0.004, z, r * 0.8, r * 0.8, 0.012, { seg: 9 });
  }
};
/** A pile of round things: gumdrops, pumpkins, cannonballs. */
export const heap = (cs: C[], o: { mat?: Mat; stem?: C; squash?: number } = {}): WallPiece => (k, _nb, v) => {
  const q = o.squash ?? 0.85;
  const put = (x: number, y: number, z: number, r: number, i: number) => {
    k.ball(cs[Math.floor(H(v, i) * cs.length)] as C, x, y + r * q, z, r, r * q, r, { seg: 9, mat: o.mat });
    if (o.stem) k.cyl(o.stem, x, y + r * q * 2, z, 0.03, 0.045, 0.1, { seg: 5, rz: 0.2 });
  };
  put(-0.22, 0, -0.2, 0.27, 1);
  put(0.24, 0, -0.18, 0.24, 2);
  put(0.02, 0, 0.24, 0.26, 3);
  put(0, 0.36, -0.03, 0.25, 4);
};
/** Stacked round biscuits or coins with filling between. */
export const stack = (c: C, fill: C): WallPiece => (k, _nb, v) => {
  for (let i = 0; i < 4; i++) {
    const x = (H(v, i) - 0.5) * 0.08;
    k.cyl(tone(c, (i % 2) * 0.03), x, 0.1 + i * 0.22, 0, 0.45, 0.45, 0.15, { seg: 14 });
    if (i < 3) k.cyl(fill, x, 0.21 + i * 0.22, 0, 0.42, 0.42, 0.08, { seg: 14 });
  }
  for (let i = 0; i < 5; i++) k.ball(tone(c, -0.2), Math.cos(i * 1.3) * 0.25, 0.845, Math.sin(i * 1.3) * 0.25, 0.05, 0.025, 0.05, { seg: 5, noAo: true });
};
/** A striped candy stick lying in a cradle of cream. */
export const candyLog = (a: C, b: C): WallPiece => (k, nb, v) => along(k, nb, () => {
  k.box('#fffaf2', 0, 0.12, 0, 0.98, 0.24, 0.84, { b: 0.45 });
  for (let i = 0; i < 6; i++) k.cyl(i % 2 ? a : b, -0.415 + i * 0.166, 0.46, 0, 0.32, 0.32, 0.168, { rz: Math.PI / 2, seg: 12, mat: 'gloss' });
  void v;
});
/** A toy car, parked along the run. */
export const car = (cs: C[]): WallPiece => (k, nb, v) => along(k, nb, () => {
  const c = cs[Math.floor(H(v, 1) * cs.length)] as C;
  k.box(c, 0, 0.32, 0, 0.94, 0.3, 0.62, { b: 0.25, mat: 'gloss' });
  k.box(tone(c, 0.05), -0.04, 0.58, 0, 0.52, 0.28, 0.54, { b: 0.25, mat: 'gloss' });
  k.box('#1f2b3d', -0.04, 0.58, 0, 0.535, 0.16, 0.46, { b: 0.2, mat: 'gloss' });
  k.box('#1f2b3d', -0.04, 0.58, 0, 0.42, 0.16, 0.555, { b: 0.2, mat: 'gloss' });
  for (const x of [-0.28, 0.28]) for (const z of [-0.31, 0.31]) {
    k.cyl('#1f2328', x, 0.17, z, 0.17, 0.17, 0.14, { rx: Math.PI / 2, seg: 10 });
    k.cyl('#cbd5e1', x, 0.17, z + Math.sign(z) * 0.073, 0.08, 0.08, 0.01, { rx: Math.PI / 2, seg: 8 });
  }
  for (const z of [-0.2, 0.2]) k.box('#fff4c9', 0.47, 0.34, z, 0.02, 0.09, 0.12, { b: 0.3 });
});
/** A low concrete barrier with warning stripes. */
export const barrier = (c: C, s1: C, s2: C): WallPiece => (k, nb) => along(k, nb, () => {
  k.box(tone(c, -0.04), 0, 0.1, 0, 0.99, 0.2, 0.74, { b: 0.2 });
  k.box(c, 0, 0.42, 0, 0.99, 0.56, 0.42, { b: 0.15 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(i % 2 ? s1 : s2, -0.38 + i * 0.19, 0.48, s * 0.212, 0.12, 0.22, 0.01, { rz: 0.45, b: 0.1, noAo: true });
});
/** A market stall or bench with a planter: wood box overflowing with green. */
export const planter = (box: C, leaf: C, bloom: C): WallPiece => (k, _nb, v) => {
  k.box(box, 0, 0.22, 0, 0.92, 0.44, 0.92, { b: 0.12 });
  k.box(tone(box, 0.08), 0, 0.43, 0, 0.98, 0.09, 0.98, { b: 0.3 });
  for (let i = 0; i < 5; i++) k.ball(tone(leaf, (i % 3) * 0.03), i ? Math.cos(i * 1.57 + 0.78) * 0.24 : 0, 0.56 + (i ? 0 : 0.1), i ? Math.sin(i * 1.57 + 0.78) * 0.24 : 0, 0.26, 0.24, 0.26, { seg: 7 });
  for (let i = 0; i < 4; i++) k.ball(bloom, (H(v, i) - 0.5) * 0.6, 0.8, (H(v, i, 1) - 0.5) * 0.6, 0.06, 0.05, 0.06, { seg: 5, noAo: true });
};
/** Gravestones leaning together on a mound. */
export const graves = (c: C, earth: C): WallPiece => (k, nb, v) => along(k, nb, () => {
  k.ball(earth, 0, 0.02, 0, 0.49, 0.18, 0.46, { seg: 9 });
  for (const [x, z, h, i] of [[-0.24, -0.1, 0.62, 1], [0.22, 0.06, 0.46, 2], [0, 0.3, 0.3, 3]] as const) {
    k.tilt(x, 0.05, z, (H(v, i) - 0.5) * 0.3, (H(v, i, 2) - 0.5) * 0.5, (H(v, i, 1) - 0.5) * 0.3, () => {
      k.box(tone(c, i * 0.03), 0, h / 2, 0, 0.38, h, 0.15, { b: 0.15 });
      k.cyl(tone(c, i * 0.03), 0, h, 0, 0.19, 0.19, 0.15, { rx: Math.PI / 2, seg: 10 });
      k.box(tone(c, -0.15), 0, h * 0.75, 0.078, 0.05, 0.22, 0.01, { b: 0.2 });
      k.box(tone(c, -0.15), 0, h * 0.82, 0.078, 0.16, 0.05, 0.01, { b: 0.2 });
    });
  }
});
/** Puffs of cloud. */
export const puff = (c: C): WallPiece => (k, _nb, v) => {
  for (const [x, y, z, r, i] of [[0, 0.42, 0, 0.44, 0], [-0.24, 0.28, 0.2, 0.3, 1], [0.25, 0.27, 0.16, 0.29, 2], [0.14, 0.3, -0.25, 0.31, 3], [-0.22, 0.34, -0.2, 0.29, 4]] as const) k.ball(tone(c, (H(v, i) - 0.5) * 0.03), x, y, z, r, r * 0.95, r, { seg: 9 });
};
/** A stack of machine cubes with lit seams. */
export const cubes = (c: C, light: C): WallPiece => (k, _nb, v) => {
  for (const [x, y, z, s, i] of [[-0.14, 0, 0.1, 0.62, 1], [0.27, 0, -0.27, 0.4, 2], [-0.08, 0.64, 0.05, 0.32, 3]] as const) k.at(x, y, z, (H(v, i) - 0.5) * 0.5, 1, () => {
    k.box(c, 0, s / 2, 0, s, s, s, { b: 0.08, mat: 'gloss' });
    for (const f of [0.04, 0.96]) for (const [w, d, px, pz] of [[s, 0.02, 0, s / 2], [s, 0.02, 0, -s / 2], [0.02, s, s / 2, 0], [0.02, s, -s / 2, 0]] as const) k.box(light, px, s * f, pz, w, 0.022, d, { mat: 'glow', glow: 1.3, b: 0.1 });
  });
};
/** Gears leaning against each other. */
export const gears = (a: C, b: C): WallPiece => (k, _nb, v) => {
  k.at(0, 0.07, 0, v * 3, 1, () => P.gearShape(k, b, 0.48, 9, 0.14));
  k.tilt(-0.05, 0.5, -0.12, Math.PI / 2 - 0.25, 0, v, () => P.gearShape(k, a, 0.42, 9, 0.14));
  k.tilt(0.2, 0.34, 0.2, Math.PI / 2 - 0.4, 0, v * 2, () => P.gearShape(k, tone(a, 0.06), 0.25, 7, 0.1));
};
/** Pipes running along, with a valve wheel. */
export const pipes = (c: C, valve: C): WallPiece => (k, nb, v) => along(k, nb, () => {
  for (const [y, z] of [[0.2, -0.24], [0.2, 0.24], [0.56, 0]] as const) {
    k.cyl(c, 0, y, z, 0.19, 0.19, 0.99, { rz: Math.PI / 2, seg: 10, mat: 'metal' });
    for (const x of [-0.36, 0.36]) k.cyl(tone(c, 0.07), x, y, z, 0.22, 0.22, 0.08, { rz: Math.PI / 2, seg: 10, mat: 'metal' });
  }
  if (v > 0.4) {
    k.torus(valve, 0, 0.88, 0, 0.17, 0.035, { rx: Math.PI / 2, seg: 12 });
    k.cyl(valve, 0, 0.8, 0, 0.03, 0.03, 0.16, { seg: 5 });
  }
});
/** Upright tanks with bands. */
export const tanks = (c: C, band: C): WallPiece => (k, _nb, v) => {
  for (const [x, z, r, i] of [[-0.21, -0.2, 0.25, 1], [0.25, -0.22, 0.2, 2], [0.1, 0.24, 0.23, 3]] as const) {
    const h = 0.5 + H(v, i) * 0.2;
    k.cyl(c, x, h / 2, z, r, r, h, { seg: 10, mat: 'metal' });
    k.dome(tone(c, 0.05), x, h, z, r, r * 0.6, r, { seg: 10, mat: 'metal' });
    k.cyl(band, x, h * 0.62, z, r + 0.012, r + 0.012, 0.09, { seg: 10 });
  }
};
/** A tilted solar panel on a stand. */
export const solar = (cell: C, frame: C): WallPiece => (k, nb) => along(k, nb, () => {
  k.box(frame, 0, 0.1, 0, 0.9, 0.2, 0.8, { b: 0.2, mat: 'metal' });
  k.tilt(0, 0.5, 0, 0.62, 0, 0, () => {
    k.box(frame, 0, 0, 0, 0.98, 0.07, 0.9, { b: 0.2, mat: 'metal' });
    for (const x of [-0.31, 0, 0.31]) for (const z of [-0.2, 0.2]) k.box(cell, x, 0.045, z, 0.27, 0.02, 0.36, { b: 0.1, mat: 'gloss' });
  });
});
