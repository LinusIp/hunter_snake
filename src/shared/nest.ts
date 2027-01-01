/**
 * The incubator. When a world's three eggs are home, its clutch can be warmed: four hours, or three level clears,
 * or some of each. Then the hatchling comes out and can follow the snake. It's for looks only, so the leaderboards
 * stay fair. Nothing expires, and nothing is random: egg shards bring home an egg the player picks.
 */
import { EGGS, HATCHLINGS } from '../story/data.ts';
import { clutchHome, eggFound, hatched } from '../story/logic.ts';
import type { Progress } from './progress.ts';

export const WARM_MS = 4 * 3_600_000;
export const WARM_CLEARS = 3;
export const SHARDS_PER_EGG = 5;
/** What five shards are worth once every egg is home. */
export const SHARD_COINS = 300;

export type NestError = 'unknown' | 'busy' | 'missing' | 'hatched' | 'cold' | 'locked' | 'shards' | 'home';
export const NEST_ERRORS: Record<NestError, string> = {
  unknown: 'Unknown egg',
  busy: 'The nest is already warming a clutch',
  missing: 'Some eggs of this clutch are still missing',
  hatched: 'This one has already hatched',
  cold: 'The eggs need to warm up a little longer',
  locked: 'Visit this world first',
  shards: `You need ${SHARDS_PER_EGG} egg shards`,
  home: 'That egg is already home',
};
type Result = { ok: true } | { ok: false; error: NestError };
const no = (error: NestError): Result => ({ ok: false, error });

/** How warm the clutch in the nest is, 0..1. Hours and clears add up. */
export function warmth(p: Progress, now: number): number {
  const w = p.habit.nest.warming;
  if (!w) return 0;
  return Math.max(0, Math.min(1, Math.max(0, now - w.since) / WARM_MS + w.clears / WARM_CLEARS));
}
export const readyToHatch = (p: Progress, now: number): boolean => warmth(p, now) >= 1 - 1e-9;
/** Milliseconds until it's ready if nobody plays. */
export const warmTimeLeft = (p: Progress, now: number): number => Math.ceil((1 - warmth(p, now)) * WARM_MS);
/** Worlds whose three eggs are home and still to be hatched. */
export const clutchesWaiting = (p: Progress): number[] => HATCHLINGS.map((h) => h.world).filter((w) => clutchHome(p, w) && !hatched(p, w) && p.habit.nest.warming?.world !== w);

export function warmClutch(p: Progress, world: number, now: number): Result {
  if (!HATCHLINGS.some((h) => h.world === world)) return no('unknown');
  if (p.habit.nest.warming) return no('busy');
  if (hatched(p, world)) return no('hatched');
  if (!clutchHome(p, world)) return no('missing');
  p.habit.nest.warming = { world, since: now, clears: 0 };
  return { ok: true };
}

/** Opens the eggs in the nest. The newcomer follows the snake if nobody does yet. */
export function hatch(p: Progress, now: number): Result {
  const w = p.habit.nest.warming;
  if (!w) return no('missing');
  if (!readyToHatch(p, now)) return no('cold');
  p.habit.nest.hatched.push(w.world);
  p.habit.nest.warming = null;
  if (!p.habit.nest.companion) p.habit.nest.companion = w.world;
  return { ok: true };
}

/** Who follows the snake; 0 for nobody. */
export function setCompanion(p: Progress, world: number): Result {
  if (world !== 0 && !hatched(p, world)) return no('missing');
  p.habit.nest.companion = world;
  return { ok: true };
}

export const allEggsHome = (p: Progress): boolean => EGGS.every((e) => eggFound(p, e));

/** Trades five shards for a missing egg of a world the player has reached, or for coins once all eggs are home. */
export function useShards(p: Progress, eggId: string): Result {
  const full = allEggsHome(p);
  const egg = EGGS.find((e) => e.id === eggId);
  if (!full) {
    if (!egg) return no('unknown');
    if (eggFound(p, egg)) return no('home');
    // reached: the world's first level has been cleared
    if (!((p.levels[String((egg.world - 1) * 10 + 1)]?.stars ?? 0) > 0)) return no('locked');
  }
  if (p.habit.shards < SHARDS_PER_EGG) return no('shards');
  p.habit.shards -= SHARDS_PER_EGG;
  if (full) {
    p.coins += SHARD_COINS;
    p.stats.coinsEarned += SHARD_COINS;
  } else if (egg) p.habit.nest.found.push(egg.id);
  return { ok: true };
}

export type NestAction = { do: 'warm'; world: number } | { do: 'hatch' } | { do: 'companion'; world: number } | { do: 'shards'; egg: string };

export function nestAction(p: Progress, a: NestAction, now: number): Result {
  switch (a.do) {
    case 'warm': return warmClutch(p, Number(a.world), now);
    case 'hatch': return hatch(p, now);
    case 'companion': return setCompanion(p, Number(a.world));
    case 'shards': return useShards(p, String(a.egg ?? ''));
    default: return no('unknown');
  }
}
