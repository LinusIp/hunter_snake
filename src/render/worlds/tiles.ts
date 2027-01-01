/**
 * Tile makers and the wall set. A tile's top is at y = 0 in its frame and it is 0.5 deep, like the concept's chunky
 * blocks; the thin gap between tiles shows their dark bevelled sides, so the grid reads without any lines.
 */
import type * as THREE from 'three';
import { hash, tone, type Kit, type Mat } from './kit.ts';
import type { Nb, TileFn } from './island.ts';

type C = THREE.ColorRepresentation;
let T = 0.925;
/** Tile width (the gap between tiles is 1 - width). Worlds set their own before building tiles. */
export function setTileWidth(w = 0.925): void {
  T = w;
}

function specks(k: Kit, c: C, v: number, n: number, r = 0.06, mat: Mat = 'clay') {
  for (let i = 0; i < n; i++) {
    const x = (hash(i, Math.floor(v * 997), 1) - 0.5) * 0.66;
    const z = (hash(i, Math.floor(v * 997), 2) - 0.5) * 0.66;
    const s = r * (0.6 + hash(i, 3, Math.floor(v * 97)) * 0.8);
    k.disc(c, x, 0.003 + i * 0.0004, z, s, { seg: 7, noAo: true, mat });
  }
}

/** Grass (or frosting, or snow) on an earth block: the top layer overhangs a little and drips down the sides. */
export function capTile(body: C, top: C, o: { drip?: boolean; speck?: C; tuft?: C; mat?: Mat } = {}): TileFn {
  return (k, v) => {
    k.box(body, 0, -0.27, 0, T, 0.46, T, { b: 0.09, mat: o.mat });
    k.box(top, 0, -0.07, 0, Math.min(T + 0.05, 0.992), 0.15, Math.min(T + 0.05, 0.992), { b: 0.35, mat: o.mat });
    if (o.drip !== false && !k.lite && !k.noDrip)
      for (let i = 0; i < 3; i++) {
        const side = Math.floor(hash(i, Math.floor(v * 991)) * 4);
        const t = (hash(i, Math.floor(v * 991), 5) - 0.5) * 0.6;
        const a = (side * Math.PI) / 2;
        const px = Math.sin(a) * 0.49 + Math.cos(a) * t;
        const pz = Math.cos(a) * 0.49 - Math.sin(a) * t;
        k.ball(top, px, -0.15, pz, 0.06, 0.08 + hash(i, 9, Math.floor(v * 71)) * 0.05, 0.05, { seg: 5, mat: o.mat, noAo: true });
      }
    if (o.speck && !k.lite) specks(k, o.speck, v, 3, 0.05, o.mat);
    if (o.tuft && !k.lite && hash(Math.floor(v * 1000), 7) < 0.5)
      for (let i = 0; i < 3; i++) k.cone(tone(o.tuft, i * 0.03), 0.22 + i * 0.04, 0.05, -0.18 + (i % 2) * 0.05, 0.03, 0.1, { seg: 4, rz: (i - 1) * 0.4, noAo: true });
  };
}

/** A plain block with a speckled top: stone, sand, regolith, paving. */
export function stoneTile(c: C, speck?: C, o: { mat?: Mat; bevel?: number; n?: number; side?: C } = {}): TileFn {
  return (k, v) => {
    // the top slab in the tile's colour over a darker body, so the gaps read as soft shadow
    k.box(o.side ?? tone(c, -0.14), 0, -0.29, 0, T, 0.42, T, { b: 0.08, mat: o.mat });
    k.box(c, 0, -0.06, 0, T + 0.01, 0.12, T + 0.01, { b: o.bevel ?? 0.35, mat: o.mat });
    if (speck && !k.lite) specks(k, speck, v, o.n ?? 4, 0.07, o.mat);
  };
}

/** Flagstones: the top split into two or four smaller stones. */
export function flagTile(c: C, c2: C, split: 2 | 4 = 4): TileFn {
  return (k, v) => {
    k.box(tone(c, -0.12), 0, -0.3, 0, T, 0.4, T, { b: 0.08 });
    const cells: [number, number, number, number][] = split === 4 ? [[-0.235, -0.235, 0.44, 0.44], [0.235, -0.235, 0.44, 0.44], [-0.235, 0.235, 0.44, 0.44], [0.235, 0.235, 0.44, 0.44]] : [[0, -0.235, 0.92, 0.44], [0, 0.235, 0.92, 0.44]];
    cells.forEach(([x, z, w, d], i) => k.box(hash(i, Math.floor(v * 313)) > 0.5 ? c : c2, x, -0.06, z, w, 0.12, d, { b: 0.25 }));
  };
}

export function plankTile(wood: C, under: C = '#5b3d22'): TileFn {
  return (k, v) => {
    k.box(under, 0, -0.3, 0, T, 0.4, T, { b: 0.08 });
    for (let i = 0; i < 3; i++) {
      k.box(tone(wood, (hash(i, Math.floor(v * 57)) - 0.5) * 0.08), -0.31 + i * 0.31, -0.06, 0, 0.29, 0.12, T, { b: 0.25 });
      k.disc('#3b2a1e', -0.31 + i * 0.31, 0.002, 0.38, 0.018, { seg: 5, noAo: true });
      k.disc('#3b2a1e', -0.31 + i * 0.31, 0.002, -0.38, 0.018, { seg: 5, noAo: true });
    }
  };
}

/** Riveted iron plate (Clockwork, Lunar deck). */
export function plateTile(c: C, rivet: C, o: { brass?: C } = {}): TileFn {
  return (k) => {
    k.box(tone(c, -0.1), 0, -0.27, 0, T, 0.46, T, { b: 0.06, mat: 'metal' });
    k.box(o.brass ?? c, 0, -0.04, 0, T - 0.02, 0.08, T - 0.02, { b: 0.4, mat: 'metal' });
    for (const [x, z] of [[-0.37, -0.37], [0.37, -0.37], [-0.37, 0.37], [0.37, 0.37]] as const) k.dome(rivet, x, 0, z, 0.04, 0.025, 0.04, { seg: 7, mat: 'metal', noAo: true });
    if (o.brass) {
      k.cyl(tone(o.brass, -0.2), 0, 0.005, 0, 0.18, 0.18, 0.01, { seg: 14, mat: 'metal' });
      k.cyl(tone(o.brass, 0.1), 0, 0.012, 0, 0.08, 0.08, 0.01, { seg: 12, mat: 'metal' });
    }
  };
}

/** Glassy water tile (Reef): a deep body with a lighter, glossy top. */
export function glassTile(body: C, top: C): TileFn {
  return (k) => {
    k.box(body, 0, -0.27, 0, T, 0.46, T, { b: 0.1, mat: 'gloss' });
    k.box(top, 0, -0.06, 0, T - 0.01, 0.12, T - 0.01, { b: 0.45, mat: 'gloss' });
  };
}

/** Dark panel with glowing edges (Neon). */
export function panelTile(body: C, edge: C, glow = 1.6): TileFn {
  return (k) => {
    k.box(body, 0, -0.25, 0, T, 0.5, T, { b: 0.06, mat: 'gloss' });
    const e = 0.03;
    for (const s of [-1, 1]) {
      k.box(edge, s * (T / 2 - 0.02), 0.001, 0, e, 0.006, T - 0.06, { mat: 'glow', glow, b: 0.1 });
      k.box(edge, 0, 0.001, s * (T / 2 - 0.02), T - 0.06, 0.006, e, { mat: 'glow', glow, b: 0.1 });
    }
  };
}

/** Basalt with glowing cracks (Volcano). */
export function lavaTile(basalt: C, crack: C, cracks = 2, glow = 1.8): TileFn {
  return (k, v) => {
    k.box(basalt, 0, -0.25, 0, T, 0.5, T, { b: 0.1, flat: true });
    for (let i = 0; i < cracks; i++) {
      const a = hash(i, Math.floor(v * 401)) * Math.PI;
      k.box(crack, (hash(i, 5, Math.floor(v * 77)) - 0.5) * 0.4, 0.002, (hash(i, 6, Math.floor(v * 77)) - 0.5) * 0.4, 0.5, 0.004, 0.035, { ry: a, mat: glow > 0 ? 'glow' : 'clay', glow, b: 0.1 });
    }
  };
}

/** Ice: a pale, glossy block with a frosty rim. */
export function iceTile(c: C): TileFn {
  return (k, v) => {
    k.box(tone(c, -0.08), 0, -0.27, 0, T, 0.46, T, { b: 0.1, mat: 'gloss' });
    k.box(c, 0, -0.05, 0, T - 0.02, 0.1, T - 0.02, { b: 0.45, mat: 'gloss' });
    specks(k, '#ffffff', v, 2, 0.08, 'gloss');
  };
}

// ---------------------------------------------------------------- walls
export interface WallSet {
  body: C;
  cap: C;
  post?: C;
  knob?: C;
  /** 'stone' adds block seams, 'panel' adds rivets, 'brick' adds courses */
  look?: 'stone' | 'panel' | 'brick' | 'plain' | 'glass';
  mat?: Mat;
  capMat?: Mat;
  knobMat?: Mat;
  height?: number;
  /** drips down from the cap (grass, frosting, snow) */
  drip?: boolean;
  extra?: (k: Kit, nb: Nb, v: number) => void;
}

/** A wall that joins its neighbours into runs; lone ends and corners get a post. */
export function wallSet(w: WallSet) {
  return (k: Kit, nb: Nb, v: number) => {
    const H = w.height ?? 0.82;
    const x0 = nb.w ? -0.5 : -0.44;
    const x1 = nb.e ? 0.5 : 0.44;
    const z0 = nb.n ? -0.5 : -0.44;
    const z1 = nb.s ? 0.5 : 0.44;
    const straightX = nb.e && nb.w && !nb.n && !nb.s;
    const straightZ = nb.n && nb.s && !nb.e && !nb.w;
    const count = +nb.n + +nb.s + +nb.e + +nb.w;
    // the body: a cross of arms towards each neighbour, so corners and tees join cleanly
    const arms: [number, number, number, number][] = [];
    if (straightX || count === 0 || (!nb.n && !nb.s)) arms.push([x0, x1, -0.4, 0.4]);
    else if (straightZ || (!nb.e && !nb.w)) arms.push([-0.4, 0.4, z0, z1]);
    else {
      arms.push([x0, x1, -0.4, 0.4]);
      arms.push([-0.4, 0.4, z0, z1]);
    }
    for (const [a0, a1, b0, b1] of arms) {
      const cx = (a0 + a1) / 2;
      const cz = (b0 + b1) / 2;
      const wx = a1 - a0;
      const wz = b1 - b0;
      k.box(w.body, cx, H / 2, cz, wx, H, wz, { b: 0.06, mat: w.mat });
      k.box(w.cap, cx, H + 0.07, cz, wx + 0.06, 0.14, wz + 0.06, { b: 0.3, mat: w.capMat ?? w.mat });
      if (w.look === 'stone' || w.look === 'brick') {
        const rows = w.look === 'brick' ? 4 : 2;
        for (let r = 0; r < rows; r++) {
          const y = ((r + 0.5) / rows) * H;
          const along = wx > wz;
          const len = along ? wx : wz;
          const n = Math.max(1, Math.round(len / (w.look === 'brick' ? 0.32 : 0.48)));
          for (let i = 0; i < n; i++) {
            const off = -len / 2 + (i + 0.5 + (r % 2) * 0.5) * (len / n);
            if (Math.abs(off) > len / 2 - 0.08) continue;
            const c = tone(w.body, (hash(i, r, Math.floor(v * 100)) - 0.5) * 0.1);
            for (const s of [-1, 1]) {
              const px = along ? cx + off : cx + s * (wx / 2 + 0.005);
              const pz = along ? cz + s * (wz / 2 + 0.005) : cz + off;
              k.box(c, px, y, pz, along ? len / n - 0.05 : 0.03, H / rows - 0.05, along ? 0.03 : len / n - 0.05, { b: 0.3, mat: w.mat });
            }
          }
        }
      }
      if (w.look === 'panel') {
        const along = wx > wz;
        for (const s of [-1, 1])
          for (const t of [-0.32, 0.32])
            for (const y of [0.15, H - 0.12]) {
              const px = along ? cx + t * (wx / 0.88) * 0.88 : cx + s * (wx / 2 + 0.005);
              const pz = along ? cz + s * (wz / 2 + 0.005) : cz + t * (wz / 0.88) * 0.88;
              k.ball(w.knob ?? w.cap, px, y, pz, 0.035, 0.035, 0.035, { seg: 6, mat: 'metal', noAo: true });
            }
      }
      if (w.look === 'glass') {
        for (const s of [-1, 1]) {
          const along = wx > wz;
          k.box(w.cap, along ? cx : cx + s * (wx / 2 - 0.01), H - 0.02, along ? cz + s * (wz / 2 - 0.01) : cz, along ? wx : 0.03, 0.03, along ? 0.03 : wz, { mat: 'glow', glow: 2, b: 0.1 });
          k.box(w.cap, along ? cx : cx + s * (wx / 2 - 0.01), 0.04, along ? cz + s * (wz / 2 - 0.01) : cz, along ? wx : 0.03, 0.03, along ? 0.03 : wz, { mat: 'glow', glow: 1.4, b: 0.1 });
        }
      }
      if (w.drip)
        for (let i = 0; i < 3; i++) {
          const along = wx > wz;
          const t = (hash(i, Math.floor(v * 333)) - 0.5) * (along ? wx : wz) * 0.8;
          const s = hash(i, 4, Math.floor(v * 333)) > 0.5 ? 1 : -1;
          k.caps(w.cap, along ? cx + t : cx + s * (wx / 2 + 0.02), H - 0.06, along ? cz + s * (wz / 2 + 0.02) : cz + t, 0.045, 0.1, { seg: 6, mat: w.capMat ?? w.mat, noAo: true });
        }
    }
    if (w.post && !(straightX || straightZ) || (w.post && (straightX || straightZ) && hash(Math.floor(v * 1000), 3) < 0.25 && w.look === 'panel')) {
      k.box(w.post as C, 0, (H + 0.12) / 2, 0, 0.5, H + 0.12, 0.5, { b: 0.12, mat: w.mat });
      k.box(tone(w.post as C, 0.05), 0, H + 0.16, 0, 0.56, 0.1, 0.56, { b: 0.3, mat: w.mat });
      if (w.knob) k.ball(w.knob, 0, H + 0.3, 0, 0.15, 0.13, 0.15, { seg: 10, mat: w.knobMat ?? 'metal' });
    }
    w.extra?.(k, nb, v);
  };
}
