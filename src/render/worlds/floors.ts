/**
 * Floor plans: where roads, plazas and patches lie on the board. Two roads cross at a round plaza and run to the four
 * landmarks, so the floor itself tells players which way they are heading.
 */
import { hash, noise2 } from './kit.ts';

export type Spot = 'road' | 'verge' | 'ring' | 'heart' | 'patch' | 'field';

/** What lies on a board cell. `seed` bends the roads; `patch` is how much of the field is broken up (0..1). */
export function plan(x: number, z: number, seed: number, patch = 0.35): Spot {
  const r = Math.hypot(x, z);
  if (r < 0.5) return 'heart';
  if (r < 2.9) return 'ring';
  const a = hash(seed, 1) * 6;
  const b = hash(seed, 2) * 6;
  // the bends fade in from the plaza, so every road starts at its middle
  const fade = (t: number) => Math.min(1, Math.max(0, (Math.abs(t) - 2) / 3));
  const ns = Math.abs(x - Math.sin(z * 0.42 + a) * 1.7 * fade(z));
  const ew = Math.abs(z - Math.sin(x * 0.42 + b) * 1.7 * fade(x));
  const d = Math.min(ns, ew);
  if (d <= 0.95) return 'road';
  if (d <= 1.6 && hash(x, z, seed) < 0.34) return 'verge';
  if (noise2(x * 0.33 + seed, z * 0.33, seed + 4) < patch) return 'patch';
  return 'field';
}
