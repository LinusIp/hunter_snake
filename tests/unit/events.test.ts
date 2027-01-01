import { describe, expect, it } from 'vitest';
import { capMigrated } from '../../src/server/handler.ts';
import { ITEM_BY_ID, isForSale } from '../../src/shared/catalog.ts';
import { EVENTS, EVENT_GOAL, eventAt, eventPoints, nextRun, weekNumber } from '../../src/shared/events.ts';
import { applyChallenge, applyResult, newProgress, sanitize, type RunResult } from '../../src/shared/progress.ts';

const DAY = 86_400_000;
const MONDAY = Date.UTC(2027, 0, 4);
const run = (levelId: number, o: Partial<RunResult> = {}): RunResult => ({ levelId, won: true, score: 500, timeMs: 60_000, stars: 1, castles: 1, hunted: 0, foes: 0, gems: 0, hitsTaken: 1, maxCombo: 1, steps: 90, ...o });

describe('weekly events', () => {
  it('run Monday to Sunday and take turns', () => {
    expect(weekNumber(MONDAY - 1)).toBe(weekNumber(MONDAY) - 1);
    expect(weekNumber(MONDAY + 7 * DAY - 1)).toBe(weekNumber(MONDAY));
    const ids = EVENTS.map((_, i) => eventAt(MONDAY + i * 7 * DAY).id);
    expect(new Set(ids).size).toBe(EVENTS.length);
    expect(eventAt(MONDAY + EVENTS.length * 7 * DAY).id).toBe(ids[0]);
    for (const e of EVENTS) {
      const start = nextRun(e.id, MONDAY + 3 * DAY);
      expect(eventAt(start).id).toBe(e.id);
      expect(new Date(start).getUTCDay()).toBe(1);
      expect(start).toBeLessThan(MONDAY + EVENTS.length * 7 * DAY);
    }
  });

  it('each ends in a skin that exists and is not for sale', () => {
    for (const e of EVENTS) {
      const skin = ITEM_BY_ID.get(e.skin);
      expect(skin?.kind, e.skin).toBe('skin');
      expect(isForSale(skin!)).toBe(false);
      expect(e.rewards.at(-1)).toEqual({ at: EVENT_GOAL, item: e.skin });
      expect(e.world).toBeGreaterThan(0);
    }
  });

  it('the spotlight world pays double and gives two points, others one', () => {
    const e = eventAt(MONDAY), p = newProgress();
    const away = applyResult(p, run(e.world === 1 ? 11 : 1), false, MONDAY);
    expect(away.event).toMatchObject({ points: 1, bonus: 0 });
    const home = applyResult(p, run((e.world - 1) * 10 + 1), false, MONDAY);
    expect(home.event).toMatchObject({ points: 3, bonus: home.coins });
    expect(home.event!.rewards.map((r) => r.at)).toEqual([2]);
    expect(applyResult(p, run(1, { won: false }), false, MONDAY).event).toBeNull();
    expect(applyChallenge(p, run(100_003), '2027-01-04', MONDAY).event).toMatchObject({ points: 4, bonus: 0 });
  });

  it('can be finished without ever reaching the spotlight world, once', () => {
    const e = eventAt(MONDAY), p = newProgress();
    const got: string[] = [];
    for (let i = 0; i < 30; i++) got.push(...applyResult(p, run(1), false, MONDAY + i * 1000).unlocked);
    expect(got.filter((x) => x === e.skin)).toHaveLength(1);
    expect(p.owned).toContain(e.skin);
    expect(p.habit.shards).toBe(1 + (p.habit.quests[2]?.done ? 1 : 0));
    // a new week starts from nothing
    expect(eventPoints(p, MONDAY + 7 * DAY)).toBe(0);
    expect(applyResult(p, run(1), false, MONDAY + 7 * DAY).event?.points).toBe(1);
  });

  it('saves, and moves to an account with at most this one skin', () => {
    const e = eventAt(MONDAY), other = EVENTS.find((x) => x.id !== e.id)!, p = newProgress();
    for (let i = 0; i < 20; i++) applyResult(p, run(1), false, MONDAY);
    expect(sanitize(JSON.parse(JSON.stringify(p)), 110).habit.event).toEqual(p.habit.event);
    p.owned.push(other.skin);
    const moved = capMigrated(p);
    expect(moved.owned).toContain(e.skin);
    expect(moved.owned).not.toContain(other.skin);
    p.habit.event.points = 3;
    expect(capMigrated(p).owned).not.toContain(e.skin);
  });
});
