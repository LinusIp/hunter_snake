/**
 * The edge of a pool, lava crack or drop: a low lip along every side that meets the floor, and a few things floating
 * in the middle. Everything stays inside the pool's own cells and under the floor's top, so the walkable edge is clear.
 */
import type { ThemeId, Vec } from '../../game/types.ts';
import { Kit, hash, tone } from './kit.ts';

/** The liquid's surface, and the top of the floor beside it. */
export const SURFACE = -0.68;
const FLOOR = -0.5;

interface Edge { lip: string; wet: string; float?: (k: Kit, v: number) => void; glow?: [string, string]; puff?: boolean }

const lily = (leaf: string, flower: string) => (k: Kit, v: number): void => {
  if (v > 0.62) return;
  const n = v < 0.25 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const a = v * 40 + i * 2.3, r = 0.16 + (i % 2) * 0.06, s = 0.13 - i * 0.025;
    k.cyl(tone(leaf, (i - 1) * 0.04), Math.cos(a) * r, 0.012, Math.sin(a) * r, s, s * 0.9, 0.014, { seg: 9, noAo: true });
  }
  if (v < 0.3) {
    const x = Math.cos(v * 40) * 0.16, z = Math.sin(v * 40) * 0.16;
    for (let i = 0; i < 5; i++) k.ball(flower, x + Math.cos(i * 1.257) * 0.035, 0.045, z + Math.sin(i * 1.257) * 0.035, 0.032, 0.03, 0.032, { seg: 5, noAo: true });
    k.ball('#fde047', x, 0.06, z, 0.02, 0.018, 0.02, { seg: 5, noAo: true });
  }
};

const floes = (k: Kit, v: number): void => {
  if (v < 0.5) for (let i = 0; i < 2; i++) k.cyl('#ffffff', Math.cos(v * 30 + i * 3) * 0.2, 0.01, Math.sin(v * 30 + i * 3) * 0.2, 0.1, 0.11, 0.03, { seg: 6, noAo: true });
};

const EDGES: Partial<Record<ThemeId, Edge>> = {
  VALLEY: { lip: '#c9bca3', wet: '#8f8571', float: lily('#4f9a34', '#ffd3e6') },
  NIGHT: { lip: '#a29ebf', wet: '#6d698f', float: lily('#4f7a52', '#d8c4ff') },
  DESERT: { lip: '#f3dcb0', wet: '#c08a55', float: lily('#6f9a3a', '#ffffff') },
  FROZEN: { lip: '#ffffff', wet: '#a9bfd3', float: floes },
  JUNGLE: { lip: '#c6b88c', wet: '#7d7350', float: lily('#3f9440', '#ff9db6') },
  REEF: { lip: '#f2dfb0', wet: '#b59a6a' },
  VOLCANO: { lip: '#4a3f49', wet: '#332b35', glow: ['#ffb04a', '#ff5a1c'] },
  CRYSTAL: { lip: '#c9c0ea', wet: '#6a5fa6' },
  CITY: { lip: '#e8d9c2', wet: '#8a8578' },
  CANDY: { lip: '#fff3dd', wet: '#e8b27a' },
  MOON: { lip: '#e6eaf2', wet: '#7f8594', glow: ['#ffd27a', '#e0a040'] },
  SKY: { lip: '#ffffff', wet: '#e6eef8', puff: true },
};

/** Builds the lips and floats for one board. `cells` are its pit cells. */
export function poolKit(id: ThemeId, cells: Vec[], low: boolean): Kit | null {
  const e = EDGES[id];
  if (!e || !cells.length) return null;
  const k = new Kit();
  const has = new Set(cells.map((c) => `${c.x},${c.z}`));
  const open = (x: number, z: number): boolean => has.has(`${x},${z}`);
  for (const c of cells) {
    const v = hash(c.x, c.z, 77);
    // each side is drawn facing +z and turned into place
    for (const [dx, dz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]] as const) {
      if (open(c.x + dx, c.z + dz)) continue;
      const w = hash(c.x * 3 + dx, c.z * 3 + dz, 78);
      k.at(c.x, 0, c.z, ry, 1, () => {
        if (e.puff) {
          for (let i = 0; i < 3; i++) k.ball(i % 2 ? e.wet : e.lip, -0.32 + i * 0.32, FLOOR - 0.24 - ((w * 7 + i) % 1) * 0.06, 0.36, 0.2, 0.14, 0.13, { seg: low ? 6 : 9, noAo: true });
          return;
        }
        // the bank under the floor's edge, then the lip: two stones of unequal length
        k.box(e.wet, 0, FLOOR - 0.24, 0.46, 1, 0.36, 0.08, { b: 0.05, flat: true });
        const split = (w - 0.5) * 0.4, gap = 0.02, top = FLOOR - 0.035;
        for (const [a, b] of [[-0.5, split], [split, 0.5]] as const)
          k.box(tone(e.lip, (hash(a * 10 + c.x, c.z, w * 99) - 0.5) * 0.09), (a + b) / 2, top - 0.06, 0.43, b - a - gap, 0.12, 0.14, { b: 0.3 });
        if (e.glow) {
          // the crust is lit from below: bright where the lava laps at it, dimmer above
          k.box(e.glow[0], 0, SURFACE + 0.006, 0.345, 1, 0.012, 0.035, { mat: 'glow', glow: 1.5, b: 0.1, noAo: true });
          k.box(e.glow[1], 0, SURFACE + 0.05, 0.362, 0.98, 0.07, 0.01, { mat: 'glow', glow: 0.8, b: 0.1, noAo: true });
        }
      });
    }
    if (e.float) k.at(c.x, SURFACE, c.z, 0, 1, () => e.float?.(k, v));
  }
  return k;
}
