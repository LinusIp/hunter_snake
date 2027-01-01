import { describe, expect, it } from 'vitest';
import { CHALLENGE_ID, challengeDay, challengeIdAt, challengeIdFor, challengeLevel, findLevel } from '../../src/game/challenge.ts';
import { createGame, resultOf } from '../../src/game/engine.ts';
import { autoplay } from '../../src/game/bot.ts';
import { LEVELS } from '../../src/game/levels.ts';
import { checkRun } from '../../src/shared/validate.ts';
import {
  CHALLENGE_COINS, MAX_SHIELDS, QUESTS, QUEST_COINS, localDay, migratedHabit, nextStreak, questDef, questProgress, rerollQuest, rollDay, sanitizeHabit, setTimeZone, untilTomorrow,
  type HabitRun,
} from '../../src/shared/habits.ts';
import { applyChallenge, applyResult, canClaimDaily, claimDaily, newProgress, sanitize, type Progress, type RunResult } from '../../src/shared/progress.ts';

const DAY = 86_400_000;
const NOON = Date.UTC(2027, 2, 10, 12);
const cleared = (upTo: number): Progress => {
  const p = newProgress();
  for (let i = 1; i <= upTo; i++) p.levels[String(i)] = { stars: 2, best: 1000, bestTimeMs: 60_000, clears: 1 };
  return p;
};
const run = (o: Partial<RunResult> = {}): RunResult => ({
  levelId: 1, won: true, score: 1000, timeMs: 60_000, stars: 2, castles: 5, hunted: 0, foes: 0, gems: 0, hitsTaken: 1, maxCombo: 1, steps: 100, abilities: 0, ...o,
});

describe('daily quests', () => {
  it('deals one easy, one medium and one hard quest, the same ones for the same day', () => {
    const a = cleared(20), b = cleared(20);
    rollDay(a, NOON); rollDay(b, NOON + 3_600_000);
    expect(a.habit.quests).toEqual(b.habit.quests);
    expect(a.habit.quests.map((q) => questDef(q.id)!.slot)).toEqual([0, 1, 2]);
  });

  it('never repeats a kind within a day, and only asks for what the player can do', () => {
    for (const levels of [0, 1, 3, 6, 12, 40, 110]) {
      const p = cleared(levels);
      for (let d = 0; d < 60; d++) {
        expect(rollDay(p, NOON + d * DAY)).toBe(true);
        const defs = p.habit.quests.map((q) => questDef(q.id)!);
        expect(defs.every((q) => q.after <= levels)).toBe(true);
        expect(new Set(defs.map((q) => q.kind)).size).toBe(3);
        if (levels === 110) expect(defs.some((q) => q.kind === 'fresh')).toBe(false);
      }
    }
  });

  it('every quest comes up over time', () => {
    const p = cleared(60), seen = new Set<string>();
    for (let d = 0; d < 400; d++) { rollDay(p, NOON + d * DAY); p.habit.quests.forEach((q) => seen.add(q.id)); }
    expect([...seen].sort()).toEqual(QUESTS.map((q) => q.id).sort());
  });

  it('rolls over at local midnight, and never backwards', () => {
    const p = cleared(5);
    setTimeZone(p, -120); // two hours ahead of UTC
    const late = Date.UTC(2027, 2, 10, 21, 59);
    rollDay(p, late);
    expect(p.habit.day).toBe('2027-03-10');
    expect(untilTomorrow(late, -120)).toBe(60_000);
    expect(rollDay(p, late + 60_000)).toBe(true);
    expect(p.habit.day).toBe('2027-03-11');
    setTimeZone(p, 600);
    expect(rollDay(p, late + 120_000)).toBe(false);
    setTimeZone(p, 5000);
    expect(p.habit.tz).toBe(600);
  });

  it('pays once, and the hard one gives an egg shard', () => {
    const p = cleared(5);
    rollDay(p, NOON);
    p.habit.quests = [{ id: 'castles10', n: 0, done: false }, { id: 'combo3', n: 0, done: false }, { id: 'flawless1', n: 0, done: false }];
    const r: HabitRun = run({ castles: 6, maxCombo: 3, hitsTaken: 0 });
    const before = p.coins;
    const a = questProgress(p, r, { fresh: false, challenge: false }, NOON);
    expect(a.quests.map((q) => q.id)).toEqual(['combo3', 'flawless1']);
    expect(p.habit.shards).toBe(1);
    const b = questProgress(p, r, { fresh: false, challenge: false }, NOON);
    expect(b).toMatchObject({ fullDay: true, quests: [{ id: 'castles10' }] });
    expect(p.coins - before).toBe(QUEST_COINS[0] + QUEST_COINS[1] + QUEST_COINS[2]);
    expect(questProgress(p, r, { fresh: false, challenge: false }, NOON).quests).toEqual([]);
  });

  it('a lost run still counts for what was eaten, not for clears', () => {
    const p = cleared(5);
    rollDay(p, NOON);
    p.habit.quests = [{ id: 'castles10', n: 0, done: false }, { id: 'wins4', n: 0, done: false }, { id: 'flawless1', n: 0, done: false }];
    applyResult(p, run({ won: false, castles: 4, hitsTaken: 0 }), false, NOON);
    expect(p.habit.quests.map((q) => q.n)).toEqual([4, 0, 0]);
  });

  it('every third full day earns a shield, up to the limit', () => {
    const p = cleared(5);
    let earned = 0;
    for (let d = 0; d < 12; d++) {
      rollDay(p, NOON + d * DAY);
      p.habit.quests = [{ id: 'combo3', n: 1, done: true }, { id: 'castles10', n: 10, done: true }, { id: 'flawless1', n: 0, done: false }];
      if (questProgress(p, run({ hitsTaken: 0 }), { fresh: false, challenge: false }, NOON + d * DAY).shield) earned++;
    }
    expect(earned).toBe(MAX_SHIELDS);
    expect(p.habit.shields).toBe(MAX_SHIELDS);
    expect(p.habit.fullDays).toBe(12);
  });

  it('swaps one unfinished quest a day for a different one of the same size', () => {
    const p = cleared(20);
    rollDay(p, NOON);
    const old = p.habit.quests[1]!;
    expect(rerollQuest(p, 1, NOON)).toBe(true);
    expect(p.habit.quests[1]!.id).not.toBe(old.id);
    expect(questDef(p.habit.quests[1]!.id)!.slot).toBe(1);
    expect(rerollQuest(p, 0, NOON)).toBe(false);
    expect(rerollQuest(p, 0, NOON + DAY)).toBe(true);
    const fresh = newProgress();
    for (const i of [0, 1, 2]) { fresh.habit.rerolled = false; expect(rerollQuest(fresh, i, NOON)).toBe(true); }
    p.habit.rerolled = false;
    p.habit.quests[2]!.done = true;
    expect(rerollQuest(p, 2, NOON + DAY)).toBe(false);
    for (const bad of [-1, 3, 0.5, NaN]) expect(rerollQuest(p, bad, NOON + DAY)).toBe(false);
  });
});

describe('the streak', () => {
  it('a missed day costs one step, not the streak', () => {
    expect(nextStreak('', 0, 0, '2027-03-10')).toEqual({ streak: 1, shieldsUsed: 0 });
    expect(nextStreak('2027-03-09', 4, 0, '2027-03-10').streak).toBe(5);
    expect(nextStreak('2027-03-08', 4, 0, '2027-03-10').streak).toBe(4);
    expect(nextStreak('2027-03-07', 4, 0, '2027-03-10').streak).toBe(3);
    expect(nextStreak('2027-01-01', 4, 0, '2027-03-10').streak).toBe(1);
  });

  it('a shield covers a missed day', () => {
    expect(nextStreak('2027-03-08', 9, 2, '2027-03-10')).toEqual({ streak: 10, shieldsUsed: 1 });
    expect(nextStreak('2027-03-06', 5, 1, '2027-03-10')).toEqual({ streak: 4, shieldsUsed: 1 });
  });

  it('claims once per local day and spends shields', () => {
    const p = newProgress();
    p.habit.shields = 1;
    expect(claimDaily(p, NOON)).toMatchObject({ ok: true, streak: 1 });
    expect(canClaimDaily(p, NOON + 3_600_000)).toBe(false);
    expect(claimDaily(p, NOON + 2 * DAY)).toMatchObject({ ok: true, streak: 2, shieldsUsed: 1 });
    expect(p.habit.shields).toBe(0);
    setTimeZone(p, 840);
    expect(claimDaily(p, NOON + 2 * DAY).ok).toBe(false);
  });
});

describe('the daily challenge', () => {
  it('maps days to levels and back', () => {
    expect(challengeIdFor('2027-01-01')).toBe(CHALLENGE_ID);
    for (const d of ['2027-03-10', '2028-02-29', '2029-12-31']) expect(challengeDay(challengeIdFor(d))).toBe(d);
    expect(challengeIdAt(NOON)).toBe(challengeIdFor(localDay(NOON, 0)));
    expect(findLevel(7)).toBe(LEVELS[6]);
    for (const bad of [CHALLENGE_ID - 1, CHALLENGE_ID + 0.5, CHALLENGE_ID + 99_999]) expect(challengeLevel(bad)).toBeUndefined();
  });

  it('60 days in a row are different, winnable, and pass the server check', () => {
    const maps = new Set<string>();
    for (let n = 0; n < 60; n++) {
      const level = challengeLevel(CHALLENGE_ID + n)!;
      maps.add(level.map!.join('\n'));
      let won = false;
      // try other seeds only to cover bot mistakes; the player's seed is fixed
      for (let k = 0; k < 8 && !won; k++) {
        const r = resultOf(autoplay(createGame(level, level.seed + k * 101)));
        won = r.won;
        if (won) expect(checkRun(level, r), level.name).toBeNull();
      }
      expect(won, `${challengeDay(level.id)} ${level.name}`).toBe(true);
    }
    expect(maps.size).toBe(60);
  });

  it('pays the first clear and each new star once, and leaves the campaign alone', () => {
    const p = cleared(6);
    p.habit.quests = [];
    const day = localDay(NOON, 0), id = challengeIdAt(NOON), stars = Object.keys(p.levels).length;
    rollDay(p, NOON);
    p.habit.quests = [];
    expect(applyChallenge(p, run({ levelId: id, stars: 1, score: 500 }), day, NOON)).toMatchObject({ coins: CHALLENGE_COINS + 20, newBest: true });
    expect(applyChallenge(p, run({ levelId: id, stars: 1, score: 400 }), day, NOON)).toMatchObject({ coins: 0, newBest: false });
    expect(applyChallenge(p, run({ levelId: id, stars: 3, score: 900 }), day, NOON)).toMatchObject({ coins: 40, newBest: true });
    expect(applyChallenge(p, run({ levelId: id, won: false }), day, NOON)).toMatchObject({ coins: 0 });
    expect(p.habit.challenge).toEqual({ day, best: 900, stars: 3 });
    expect(p.habit.challengeWins).toBe(1);
    expect(Object.keys(p.levels)).toHaveLength(stars);
  });
});

describe('saved habits', () => {
  it('old saves get an empty habit, and bad data is cleaned', () => {
    const old = newProgress() as Partial<Progress>;
    delete old.habit;
    expect(sanitize(old, 110).habit.quests).toEqual([]);
    const h = sanitizeHabit({ tz: 9999, day: '2027-03-10', quests: [{ id: 'nope', n: 1, done: true }], shields: 50, shards: -3, challenge: { day: 'x', best: 1, stars: 9 } });
    expect(h).toMatchObject({ tz: 0, day: '', quests: [], shields: MAX_SHIELDS, shards: 0, challenge: { day: '', best: 0 } });
    const p = cleared(5);
    rollDay(p, NOON);
    expect(sanitize(JSON.parse(JSON.stringify(p)), 110).habit).toEqual(p.habit);
  });

  it("a guest's own record can't bring a pile of rewards into an account", () => {
    const p = cleared(5);
    rollDay(p, NOON);
    Object.assign(p.habit, { shards: 900, shields: 2, fullDays: 50 });
    expect(migratedHabit(p.habit)).toMatchObject({ shards: 5, shields: 1, fullDays: 0, day: '' });
  });
});
