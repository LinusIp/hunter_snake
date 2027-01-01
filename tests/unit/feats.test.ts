import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/game/levels.ts';
import { featDone, featOf } from '../../src/game/feats.ts';
import { createGame, resultOf } from '../../src/game/engine.ts';
import { autoplay } from '../../src/game/bot.ts';
import { FEAT_COINS, applyResult, featCount, newProgress, sanitize, worldBadge, type RunResult } from '../../src/shared/progress.ts';

const NOW = Date.UTC(2027, 2, 10, 12);
const run = (o: Partial<RunResult> = {}): RunResult => ({ levelId: 2, won: true, score: 500, timeMs: 60_000, stars: 1, castles: 5, hunted: 0, foes: 0, gems: 0, hitsTaken: 1, maxCombo: 1, steps: 90, ...o });

describe('hidden challenges', () => {
  it('every level has one the bot can do', () => {
    const never: string[] = [];
    for (const l of LEVELS) {
      let done = false;
      for (let k = 0; k < 24 && !done; k++) done = featDone(l.id, resultOf(autoplay(createGame(l, l.seed + k * 131))));
      if (!done) never.push(`${l.id}: ${featOf(l.id)?.text}`);
    }
    expect(never).toEqual([]);
  }, 60_000);

  it('a lost run never counts, nor a level that is not ours', () => {
    expect(featDone(2, run({ won: false, hitsTaken: 0, timeMs: 1, maxCombo: 5 }))).toBe(false);
    expect(featOf(0)).toBeNull();
    expect(featOf(100_000)).toBeNull();
  });

  it('pays once and is kept', () => {
    const p = newProgress();
    expect(featOf(2)?.kind).toBe('untouched');
    expect(applyResult(p, run(), false, NOW).feat).toBe(false);
    const before = applyResult(structuredClone(p), run(), false, NOW).coins;
    const got = applyResult(p, run({ hitsTaken: 0 }), false, NOW);
    expect(got).toMatchObject({ feat: true, coins: before + FEAT_COINS });
    expect(applyResult(p, run({ hitsTaken: 0 }), false, NOW).feat).toBe(false);
    applyResult(p, run(), false, NOW);
    expect(featCount(p)).toBe(1);
    expect(sanitize(JSON.parse(JSON.stringify(p)), 110).levels['2']?.feat).toBe(true);
  });
});

describe('world badges', () => {
  it('bronze, silver, gold', () => {
    const p = newProgress();
    expect(worldBadge(p, 1)).toBeNull();
    for (let i = 11; i <= 20; i++) p.levels[String(i)] = { stars: 1, best: 1, bestTimeMs: 1, clears: 1 };
    expect(worldBadge(p, 1)).toBeNull();
    expect(worldBadge(p, 2)).toBe('bronze');
    for (let i = 11; i <= 20; i++) p.levels[String(i)]!.stars = 3;
    expect(worldBadge(p, 2)).toBe('silver');
    for (let i = 11; i <= 20; i++) p.levels[String(i)]!.feat = true;
    expect(worldBadge(p, 2)).toBe('gold');
  });
});
