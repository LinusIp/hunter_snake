/**
 * The world's story state, for the story agent to drive:
 *   setWorldMood({ damage: 0.7 })   // people have been here: burnt trees, camps, stolen-egg crates
 *   setWorldMood({ restored: true }) // the level is won: everything regrows, the nests hold eggs again
 * `restored` wins over `damage`. The URL can preset it for previews: ?damage=0.8 or ?restored.
 */
import { useSyncExternalStore } from 'react';

export interface WorldMood {
  /** 0 = untouched, 1 = ransacked */
  damage: number;
  /** the level was won: lush, lit, eggs back in the nests */
  restored: boolean;
}

function fromUrl(): WorldMood {
  if (typeof location === 'undefined') return { damage: 0, restored: false };
  const q = new URLSearchParams(location.search);
  const d = Number(q.get('damage') ?? 0);
  return { damage: Number.isFinite(d) ? Math.max(0, Math.min(1, d)) : 0, restored: q.has('restored') };
}

let mood: WorldMood = fromUrl();
const subs = new Set<() => void>();

export function setWorldMood(next: Partial<WorldMood>): void {
  const damage = next.damage === undefined ? mood.damage : Math.max(0, Math.min(1, next.damage));
  const restored = next.restored ?? mood.restored;
  if (damage === mood.damage && restored === mood.restored) return;
  mood = { damage, restored };
  for (const f of subs) f();
}

export function getWorldMood(): WorldMood {
  return mood;
}

function subscribe(f: () => void): () => void {
  subs.add(f);
  return () => subs.delete(f);
}

export function useWorldMood(): WorldMood {
  return useSyncExternalStore(subscribe, getWorldMood, getWorldMood);
}

/** Damage in tenths, so the static scene rebuilds only when it visibly changes. */
export function moodKey(m: WorldMood): number {
  return m.restored ? -1 : Math.round(m.damage * 10);
}
