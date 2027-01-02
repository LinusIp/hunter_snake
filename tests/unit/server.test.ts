import { beforeEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { handle, capMigrated, type D1Like, type D1Stmt, type Deps, type Env } from '../../src/server/handler.ts';
import { LEVELS } from '../../src/game/levels.ts';
import { createGame, resultOf } from '../../src/game/engine.ts';
import { autoplay } from '../../src/game/bot.ts';
import { challengeIdAt, challengeLevel } from '../../src/game/challenge.ts';
import { checkName } from '../../src/shared/validate.ts';
import { newProgress } from '../../src/shared/progress.ts';
import type { RunResult } from '../../src/shared/progress.ts';

/** D1's API over Node's built-in SQLite. */
function fakeD1(): D1Like {
  const db = new DatabaseSync(':memory:');
  const stmt = (sql: string, args: unknown[] = []): D1Stmt => ({
    bind: (...v: unknown[]) => stmt(sql, v),
    first: async <T,>() => (db.prepare(sql).get(...(args as never[])) as T) ?? null,
    all: async <T,>() => ({ results: db.prepare(sql).all(...(args as never[])) as T[] }),
    run: async () => db.prepare(sql).run(...(args as never[])),
  });
  return {
    prepare: (sql) => stmt(sql),
    batch: (list) => Promise.all(list.map((s) => s.run())), // all in one go: D1 runs a batch as one transaction
  };
}

let env: Env;
let clock = Date.UTC(2027, 0, 4, 12);
const as = (uid: string, guest = true): Deps => ({
  verify: async (h) => (h === 'Bearer ok' ? { ok: true, account: { uid, email: '', name: 'x', guest } } : { ok: false, status: 401, message: 'Sign in' }),
  now: () => clock,
});
async function call(uid: string, method: string, path: string, body?: unknown, guest = uid.startsWith('g'), headers: Record<string, string> = {}) {
  const req = new Request('https://hunter-snake.pages.dev/api/' + path, {
    method,
    headers: { authorization: 'Bearer ok', 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await handle(req, env, as(uid, guest));
  return { status: res.status, body: (await res.json()) as any };
}

function winRun(levelId: number): RunResult {
  const level = LEVELS[levelId - 1]!;
  for (let seed = 0; seed < 8; seed++) {
    const r = resultOf(autoplay(createGame(level, level.seed + seed * 101)));
    if (r.won) return r;
  }
  throw new Error('bot could not win ' + levelId);
}

beforeEach(() => {
  env = { DB: fakeD1() };
  clock += 86_400_000;
});

describe('api', () => {
  it('health needs no sign-in', async () => {
    const res = await handle(new Request('https://x/api/health'), env);
    expect(await res.json()).toMatchObject({ ok: true, levels: 110 });
  });

  it('refuses requests without a valid token', async () => {
    const res = await handle(new Request('https://x/api/me', { headers: { authorization: 'Bearer nope' } }), env, as('a'));
    expect(res.status).toBe(401);
  });

  it('creates a player with a friendly default name', async () => {
    const r = await call('u1', 'GET', 'me');
    expect(r.status).toBe(200);
    expect(r.body.profile.name).toMatch(/Snake\d{4}$/);
    expect(r.body.progress.coins).toBe(200);
    expect(r.body.profile.migrated).toBe(false);
  });

  it('accepts a real run, pays coins, and ranks it', async () => {
    await call('u1', 'GET', 'me');
    const run = winRun(1);
    clock += run.timeMs + 5000;
    const r = await call('u1', 'POST', 'result', run);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.progress.levels['1'].stars).toBeGreaterThan(0);
    expect(r.body.outcome.coins).toBeGreaterThanOrEqual(50);
    const board = await call('u1', 'GET', 'leaderboard?board=level&level=1');
    expect(board.body.entries[0]).toMatchObject({ rank: 1, me: true, value: run.score });
    const stars = await call('u1', 'GET', 'leaderboard?board=stars');
    expect(stars.body.entries).toHaveLength(1);
  });

  it('rejects made-up scores, locked levels and instant results', async () => {
    await call('u1', 'GET', 'me');
    const run = winRun(1);
    clock += 600_000;
    expect((await call('u1', 'POST', 'result', { ...run, score: 9_999_999 })).status).toBe(422);
    clock += 600_000;
    expect((await call('u1', 'POST', 'result', { ...run, levelId: 50 })).status).toBe(403);
    clock += 600_000;
    expect((await call('u1', 'POST', 'result', { ...run, timeMs: 100, steps: 1 })).status).toBe(422);
    clock += 600_000;
    expect((await call('u1', 'POST', 'result', run)).status).toBe(200);
    // immediately again: faster than the game can be played
    expect((await call('u1', 'POST', 'result', run)).status).toBe(429);
  });

  it('sells items at the listed price and refuses when short of coins', async () => {
    await call('u1', 'GET', 'me');
    const poor = await call('u1', 'POST', 'buy', { itemId: 'galaxy' });
    expect(poor.status).toBe(409);
    const ok = await call('u1', 'POST', 'buy', { itemId: 'moss' });
    expect(ok.status).toBe(200);
    expect(ok.body.progress.owned).toContain('moss');
    expect(ok.body.progress.coins).toBeLessThan(200);
    const eq = await call('u1', 'POST', 'equip', { kind: 'skin', id: 'moss' });
    expect(eq.body.progress.equipped.skin).toBe('moss');
    expect((await call('u1', 'POST', 'equip', { kind: 'skin', id: 'galaxy' })).status).toBe(403);
    expect((await call('u1', 'POST', 'buy', { itemId: 'hunterking' })).status).toBe(409);
  });

  it('two devices at the same moment keep both changes', async () => {
    await call('u1', 'GET', 'me');
    const before = (await call('u1', 'GET', 'me')).body.progress;
    const [result, daily, equip] = await Promise.all([
      call('u1', 'POST', 'result', winRun(1)),
      call('u1', 'POST', 'daily'),
      call('u1', 'POST', 'story', { seen: ['intro'] }),
    ]);
    expect([result.status, daily.status, equip.status]).toEqual([200, 200, 200]);
    const after = (await call('u1', 'GET', 'me')).body.progress;
    expect(after.levels['1'].stars).toBeGreaterThan(0);
    expect(after.daily.streak).toBe(1);
    expect(after.story.seen).toContain('intro');
    expect(after.coins - before.coins).toBe(after.stats.coinsEarned - before.stats.coinsEarned);
  });

  it('two devices buying at once pay once', async () => {
    const coins = (await call('u1', 'GET', 'me')).body.progress.coins;
    const both = await Promise.all([call('u1', 'POST', 'buy', { itemId: 'moss' }), call('u1', 'POST', 'buy', { itemId: 'moss' })]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    const p = (await call('u1', 'GET', 'me')).body.progress;
    expect(p.owned.filter((id: string) => id === 'moss')).toHaveLength(1);
    expect(p.coins).toBeLessThan(coins);
  });

  it('one run sent twice counts once on the weekly board', async () => {
    await call('u1', 'GET', 'me');
    const run = winRun(1);
    const both = await Promise.all([call('u1', 'POST', 'result', run), call('u1', 'POST', 'result', run)]);
    expect(both.filter((r) => r.status === 200)).toHaveLength(1);
    const board = await call('u1', 'GET', 'leaderboard?board=weekly');
    expect(JSON.stringify(board.body)).toContain(`"value":${run.score}`);
  });

  it('guests must sign in with Google to buy', async () => {
    await call('g1', 'GET', 'me', undefined, true);
    const r = await call('g1', 'POST', 'buy', { itemId: 'moss' }, true);
    expect(r.status).toBe(403);
    expect(r.body.error).toMatch(/Google/);
    // after linking (same uid, now a Google account) the purchase goes through and is kept
    const ok = await call('g1', 'POST', 'buy', { itemId: 'moss' }, false);
    expect(ok.status).toBe(200);
    expect((await call('g1', 'GET', 'me', undefined, false)).body.progress.owned).toContain('moss');
  });

  it('pays the daily reward once a day and tracks the streak', async () => {
    const a = await call('u1', 'POST', 'daily', {});
    expect(a.status).toBe(200);
    expect((await call('u1', 'POST', 'daily', {})).status).toBe(409);
    clock += 86_400_000;
    const b = await call('u1', 'POST', 'daily', {});
    expect(b.body.progress.daily.streak).toBe(2);
  });

  it('migrates local progress once, capped', async () => {
    const local = newProgress();
    local.coins = 999_999;
    local.owned.push('cosmos', 'prism', 'moss', 'hunterking');
    local.levels['1'] = { stars: 3, best: 99_999_999, bestTimeMs: 1, clears: 3 };
    local.levels['2'] = { stars: 2, best: 900, bestTimeMs: 20000, clears: 1 };
    local.levels['9'] = { stars: 3, best: 900, bestTimeMs: 20000, clears: 1 }; // gap: dropped
    await call('u2', 'GET', 'me');
    const m = await call('u2', 'POST', 'migrate', { progress: local });
    const p = m.body.progress;
    expect(p.coins).toBeLessThanOrEqual(3000);
    expect(p.levels['1'].best).toBeLessThanOrEqual(LEVELS[0]!.maxScore);
    expect(p.levels['9']).toBeUndefined();
    expect(p.owned).toContain('moss');
    expect(p.owned).not.toContain('hunterking');
    const again = await call('u2', 'POST', 'migrate', { progress: { ...local, coins: 5 } });
    expect(again.body.progress.coins).toBe(p.coins);
    expect(capMigrated(null).coins).toBe(200);
  });

  it('saves which story cutscenes were watched (known ids only) and keeps them through migration', async () => {
    await call('u3', 'GET', 'me');
    const r = await call('u3', 'POST', 'story', { seen: ['intro', 'world:1', 'made-up'] });
    expect(r.status).toBe(200);
    expect(r.body.progress.story.seen).toEqual(['intro', 'world:1']);
    expect((await call('u3', 'GET', 'me')).body.progress.story.seen).toEqual(['intro', 'world:1']);
    expect((await call('u3', 'POST', 'story', { seen: 'intro' })).status).toBe(400);
    expect((await call('u3', 'POST', 'story', { seen: Array(101).fill('intro') })).status).toBe(400);
    const local = newProgress();
    local.story.seen = ['intro', 'evolve:1'];
    expect(capMigrated(local).story.seen).toEqual(['intro', 'evolve:1']);
  });

  it('renames with a filter', async () => {
    await call('u1', 'GET', 'me');
    expect((await call('u1', 'POST', 'name', { name: 'Speedy Sam' })).body.profile.name).toBe('Speedy Sam');
    expect((await call('u1', 'POST', 'name', { name: 'sh1t head' })).status).toBe(400);
    expect((await call('u1', 'POST', 'name', { name: 'x' })).status).toBe(400);
  });
});

describe('names', () => {
  it('allows ordinary names and blocks abuse', () => {
    for (const ok of ['SpicySnake', 'Grape Ape', 'Essex Eel', 'Peacock', 'Class Act']) expect(checkName(ok).ok, ok).toBe(true);
    for (const bad of ['fuuuck', 'N4zi', 'b1tch queen', 'Admin', 'kkk']) expect(checkName(bad).ok, bad).toBe(false);
  });
});

describe('each day', () => {
  const clearFive = async (uid: string) => {
    for (let id = 1; id <= 5; id++) {
      clock += 10 * 60_000;
      expect((await call(uid, 'POST', 'result', winRun(id))).status).toBe(200);
    }
  };
  const challengeRun = (id: number) => {
    const level = challengeLevel(id)!;
    for (let k = 0; k < 8; k++) {
      const r = resultOf(autoplay(createGame(level, level.seed + k * 101)));
      if (r.won) return r;
    }
    throw new Error('not won');
  };

  it('deals quests on the first visit, keeps them, and allows one swap', async () => {
    const a = await call('u1', 'GET', 'me', undefined, false, { 'x-tz': '-120' });
    expect(a.body.progress.habit.quests).toHaveLength(3);
    expect(a.body.progress.habit.tz).toBe(-120);
    expect((await call('u1', 'GET', 'me')).body.progress.habit.quests).toEqual(a.body.progress.habit.quests);
    expect((await call('u1', 'POST', 'reroll', { index: 9 })).status).toBe(409);
    expect((await call('u1', 'POST', 'reroll', { index: 0 })).status).toBe(200);
    expect((await call('u1', 'POST', 'reroll', { index: 1 })).status).toBe(409);
  });

  it('counts an accepted run towards the quests', async () => {
    await call('u1', 'GET', 'me');
    clock += 10 * 60_000;
    const r = await call('u1', 'POST', 'result', winRun(1));
    expect(r.body.habits).toHaveProperty('quests');
    expect(r.body.progress.habit.quests.some((q: { n: number }) => q.n > 0)).toBe(true);
  });

  it('the challenge is locked at first, then takes only the current one, and has its own board', async () => {
    const id = challengeIdAt(clock);
    await call('u1', 'GET', 'me');
    clock += 10 * 60_000;
    expect((await call('u1', 'POST', 'result', challengeRun(id))).status).toBe(403);
    await clearFive('u1');
    clock += 10 * 60_000;
    expect((await call('u1', 'POST', 'result', challengeRun(id - 1))).status).toBe(409);
    expect((await call('u1', 'POST', 'result', { ...challengeRun(id), levelId: id + 1 })).status).toBe(409);
    expect((await call('u1', 'POST', 'result', { ...challengeRun(id), abilities: 1 })).status).toBe(422);
    clock += 10 * 60_000;
    const run = challengeRun(id);
    const ok = await call('u1', 'POST', 'result', run);
    expect(ok.status).toBe(200);
    expect(ok.body.outcome.coins).toBeGreaterThanOrEqual(80);
    expect(ok.body.progress.levels[String(id)]).toBeUndefined();
    const board = await call('u1', 'GET', 'leaderboard?board=daily');
    expect(board.body).toMatchObject({ players: 1, entries: [{ rank: 1, value: run.score, me: true }] });
    expect((await call('u1', 'GET', 'leaderboard?board=daily&day=2999-01-01')).status).toBe(400);
    expect((await call('u1', 'GET', 'leaderboard?board=daily&day=nonsense')).status).toBe(400);
  });

  it('the nest: refuses a clutch that is not home, then warms and hatches by the server clock', async () => {
    await call('u1', 'GET', 'me');
    expect((await call('u1', 'POST', 'nest', { do: 'warm', world: 1 })).status).toBe(409);
    const local = newProgress();
    for (let i = 1; i <= 10; i++) local.levels[String(i)] = { stars: 3, best: 500, bestTimeMs: 60_000, clears: 1 };
    expect((await call('u2', 'POST', 'migrate', { progress: local })).status).toBe(200);
    expect((await call('u2', 'POST', 'nest', { do: 'warm', world: 1 })).status).toBe(200);
    expect((await call('u2', 'POST', 'nest', { do: 'hatch' })).status).toBe(409);
    clock += 4 * 3_600_000;
    const r = await call('u2', 'POST', 'nest', { do: 'hatch' });
    expect(r.body.progress.habit.nest).toEqual({ warming: null, hatched: [1], found: [], companion: 1 });
    expect((await call('u2', 'POST', 'nest', { do: 'junk' })).status).toBe(409);
  });
});
