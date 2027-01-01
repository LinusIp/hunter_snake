import { describe, expect, it } from 'vitest';
import { capMigrated } from '../../src/server/handler.ts';
import { newHabit, rollDay, sanitizeHabit } from '../../src/shared/habits.ts';
import { SHARD_COINS, WARM_MS, clutchesWaiting, hatch, nestAction, readyToHatch, setCompanion, useShards, warmClutch, warmTimeLeft, warmth } from '../../src/shared/nest.ts';
import { nextUp } from '../../src/shared/next-up.ts';
import { applyResult, newProgress, sanitize, type Progress } from '../../src/shared/progress.ts';
import { LEVELS } from '../../src/game/levels.ts';
import { clutchHome, eggCount, hatched } from '../../src/story/logic.ts';

const NOW = Date.UTC(2027, 2, 10, 12);
const cleared = (upTo: number, stars = 3, best = 1000): Progress => {
  const p = newProgress();
  for (let i = 1; i <= upTo; i++) p.levels[String(i)] = { stars, best, bestTimeMs: 60_000, clears: 1 };
  return p;
};
const win = (p: Progress, levelId = 1) => applyResult(p, { levelId, won: true, score: 900, timeMs: 60_000, stars: 1, castles: 5, hunted: 0, foes: 0, gems: 0, hitsTaken: 1, maxCombo: 1, steps: 90 }, false, NOW);

describe('the incubator', () => {
  it('needs the whole clutch, and warms one at a time', () => {
    const p = cleared(10, 1);
    expect(warmClutch(p, 1, NOW)).toEqual({ ok: false, error: 'missing' }); // the golden egg takes 3 stars
    p.levels['8']!.stars = 3;
    expect(clutchesWaiting(p)).toEqual([1]);
    expect(warmClutch(p, 1, NOW).ok).toBe(true);
    expect(clutchesWaiting(p)).toEqual([]);
    expect(warmClutch(p, 1, NOW)).toEqual({ ok: false, error: 'busy' });
    for (const bad of [0, 12, 1.5, NaN]) expect(warmClutch(p, bad, NOW).ok).toBe(false);
  });

  it('hatches after four hours, or three clears, or a mix', () => {
    const time = cleared(10), play = cleared(10), mix = cleared(10);
    for (const p of [time, play, mix]) warmClutch(p, 1, NOW);
    expect(hatch(time, NOW + WARM_MS - 1000)).toEqual({ ok: false, error: 'cold' });
    expect(hatch(time, NOW + WARM_MS).ok).toBe(true);
    win(play); win(play);
    expect(readyToHatch(play, NOW)).toBe(false);
    win(play);
    expect(hatch(play, NOW).ok).toBe(true);
    win(mix);
    expect(warmth(mix, NOW + WARM_MS / 3)).toBeCloseTo(2 / 3);
    expect(warmTimeLeft(mix, NOW)).toBeCloseTo((WARM_MS * 2) / 3, -1);
    expect(hatched(time, 1)).toBe(true);
    expect(time.habit.nest).toMatchObject({ warming: null, companion: 1 });
    expect(warmClutch(time, 1, NOW)).toEqual({ ok: false, error: 'hatched' });
  });

  it('a clock set back never goes below cold', () => {
    const p = cleared(10);
    warmClutch(p, 1, NOW);
    expect(warmth(p, NOW - WARM_MS * 5)).toBe(0);
  });

  it('only a hatched one can come along', () => {
    const p = cleared(10);
    expect(setCompanion(p, 1).ok).toBe(false);
    p.habit.nest.hatched = [1];
    expect(setCompanion(p, 1).ok).toBe(true);
    expect(setCompanion(p, 0).ok).toBe(true);
  });
});

describe('egg shards', () => {
  it('bring home a chosen egg of a world already reached', () => {
    const p = cleared(10, 1);
    p.habit.shards = 6;
    expect(useShards(p, 'w1-a')).toEqual({ ok: false, error: 'home' });
    expect(useShards(p, 'w3-b')).toEqual({ ok: false, error: 'locked' });
    expect(useShards(p, 'nope')).toEqual({ ok: false, error: 'unknown' });
    expect(useShards(p, 'w1-b').ok).toBe(true);
    expect(p.habit.shards).toBe(1);
    expect(eggCount(p)).toBe(3);
    expect(clutchHome(p, 1)).toBe(true);
    p.levels['11'] = { stars: 1, best: 1, bestTimeMs: 1, clears: 1 };
    expect(useShards(p, 'w2-a')).toEqual({ ok: false, error: 'shards' });
  });

  it('turn into coins once every egg is home', () => {
    const p = cleared(110);
    p.habit.shards = 5;
    const coins = p.coins;
    expect(useShards(p, '').ok).toBe(true);
    expect(p.coins - coins).toBe(SHARD_COINS);
  });

  it('rejects unknown actions', () => {
    for (const bad of [{}, { do: 'steal' }, { do: 'warm' }, { do: 'shards' }]) expect(nestAction(cleared(3), bad as never, NOW).ok).toBe(false);
  });
});

describe('saving the nest', () => {
  it('survives a save, and cleans bad data', () => {
    const p = cleared(10);
    warmClutch(p, 1, NOW);
    expect(sanitize(JSON.parse(JSON.stringify(p)), 110).habit.nest).toEqual(p.habit.nest);
    const bad = sanitizeHabit({ ...newHabit(), nest: { warming: { world: 99, since: 0, clears: 0 }, hatched: [1, 1, 77, 'x'], found: ['w1-a', 'zzz', 'w1-a'], companion: 5 } });
    expect(bad.nest).toEqual({ warming: null, hatched: [1], found: ['w1-a'], companion: 0 });
  });

  it('moving to an account keeps only hatchlings whose eggs are home', () => {
    const p = cleared(10);
    Object.assign(p.habit.nest, { hatched: [1, 9], companion: 9 });
    const moved = capMigrated(p);
    expect(moved.habit.nest).toMatchObject({ hatched: [1], companion: 0 });
  });
});

describe('next up', () => {
  it('always has something, starting with a level to play', () => {
    const fresh = newProgress();
    rollDay(fresh, NOW);
    const g = nextUp(fresh, NOW);
    expect(g.length).toBeGreaterThan(0);
    expect(g.some((x) => x.levelId === 1)).toBe(true);
    for (const n of [1, 5, 9, 10, 29, 69, 109, 110]) {
      const p = cleared(n, 2);
      rollDay(p, NOW);
      const list = nextUp(p, NOW);
      expect(list).toHaveLength(3);
      for (const x of list) expect(x.n <= x.need && x.need > 0 && x.text.length > 0, JSON.stringify(x)).toBe(true);
      if (n < 110) expect(list.some((x) => x.levelId === n + 1)).toBe(true);
    }
  });

  it('asks for the score of the very next star', () => {
    const p = cleared(3, 2), level = LEVELS[1]!;
    rollDay(p, NOW);
    p.levels['2'] = { stars: 1, best: level.stars[0]! - 1, bestTimeMs: 60_000, clears: 1 };
    expect(nextUp(p, NOW).find((g) => g.kind === 'star')).toMatchObject({ levelId: 2, need: level.stars[0], n: level.stars[0]! - 1 });
    p.levels['2'] = { stars: 2, best: level.stars[1]! - 1, bestTimeMs: 60_000, clears: 1 };
    expect(nextUp(p, NOW).find((g) => g.kind === 'star')).toMatchObject({ levelId: 2, need: level.stars[1] });
  });

  it('puts a ready egg first', () => {
    const p = cleared(10);
    expect(nextUp(p, NOW)[0]?.kind).toBe('hatch');
    warmClutch(p, 1, NOW);
    expect(nextUp(p, NOW + WARM_MS)[0]).toMatchObject({ kind: 'hatch', n: 1, need: 1 });
  });

  it('never runs dry for a player who has everything but the last stars', () => {
    const p = cleared(110, 3);
    rollDay(p, NOW);
    expect(nextUp(p, NOW).length).toBeGreaterThan(0);
  });
});
