/**
 * The Hunter Snake API, run as a Cloudflare Pages Function at /api/*. D1 holds each player's progress
 * (the source of truth for coins, purchases and stars once signed in) and the leaderboards.
 */
import { verifyIdToken, type Account } from './auth.ts';
import { LEVELS, levelById } from '../game/levels.ts';
import { ITEM_BY_ID, type ItemKind } from '../shared/catalog.ts';
import {
  ACHIEVEMENTS, applyChallenge, applyResult, buyBundle, buyItem, checkAchievements, claimDaily, equip, isUnlocked, markSeen, newProgress, sanitize, totalStars,
  type Achievement, type Progress,
} from '../shared/progress.ts';
import { challengeDay, challengeIdFor, challengeLevel, isChallenge } from '../game/challenge.ts';
import { CHALLENGE_AFTER, migratedHabit, rerollQuest, rollDay, setTimeZone } from '../shared/habits.ts';
import { NEST_ERRORS, nestAction, type NestAction } from '../shared/nest.ts';
import { EVENT_GOAL, eventOfWeek } from '../shared/events.ts';
import { clutchHome } from '../story/logic.ts';
import { dayKey } from '../shared/catalog.ts';
import { checkName, checkRun, defaultName, readRun, serverStars } from '../shared/validate.ts';

export interface D1Like {
  prepare(sql: string): D1Stmt;
  batch(statements: D1Stmt[]): Promise<unknown[]>;
}
export interface D1Stmt {
  bind(...values: unknown[]): D1Stmt;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
export interface Env {
  DB: D1Like;
  FIREBASE_PROJECT_ID?: string;
}
export interface Deps {
  verify?: (header: string | null) => Promise<{ ok: true; account: Account } | { ok: false; status: number; message: string }>;
  now?: () => number;
}

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS players (
    uid TEXT PRIMARY KEY, name TEXT NOT NULL, guest INTEGER NOT NULL, progress TEXT NOT NULL,
    stars INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL DEFAULT 0, migrated INTEGER NOT NULL DEFAULT 0,
    last_result_at INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL DEFAULT '', day_results INTEGER NOT NULL DEFAULT 0,
    created INTEGER NOT NULL, updated INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS players_stars ON players(stars DESC, score DESC)`,
  `CREATE INDEX IF NOT EXISTS players_score ON players(score DESC)`,
  `CREATE TABLE IF NOT EXISTS level_scores (level INTEGER NOT NULL, uid TEXT NOT NULL, score INTEGER NOT NULL, time_ms INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (level, uid))`,
  `CREATE INDEX IF NOT EXISTS level_scores_rank ON level_scores(level, score DESC)`,
  `CREATE TABLE IF NOT EXISTS weekly (week TEXT NOT NULL, uid TEXT NOT NULL, score INTEGER NOT NULL, PRIMARY KEY (week, uid))`,
  `CREATE INDEX IF NOT EXISTS weekly_rank ON weekly(week, score DESC)`,
  `CREATE TABLE IF NOT EXISTS daily_scores (day TEXT NOT NULL, uid TEXT NOT NULL, score INTEGER NOT NULL, time_ms INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (day, uid))`,
  `CREATE INDEX IF NOT EXISTS daily_scores_rank ON daily_scores(day, score DESC)`,
  `CREATE TABLE IF NOT EXISTS rejected_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, level INTEGER NOT NULL, score INTEGER NOT NULL, reason TEXT NOT NULL, at INTEGER NOT NULL)`,
];

const MAX_RESULTS_PER_DAY = 1500;

let ready: Promise<unknown> | null = null;
let readyDb: D1Like | null = null;
async function init(db: D1Like): Promise<void> {
  if (readyDb !== db) {
    readyDb = db;
    ready = null;
  }
  ready ??= db.batch(SCHEMA.map((s) => db.prepare(s))).catch((e: unknown) => {
    ready = null;
    throw e;
  });
  await ready;
}

const json = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (error: string, status = 400): Response => json({ error }, status);

interface Row { uid: string; name: string; guest: number; progress: string; migrated: number; last_result_at: number; day: string; day_results: number }

function isoWeek(now: number): string {
  const d = new Date(now);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d.getTime() - firstThursday.getTime()) / 86_400_000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

const totalScore = (p: Progress): number => Object.values(p.levels).reduce((n, l) => n + l.best, 0);

async function loadPlayer(db: D1Like, a: Account, now: number): Promise<{ row: Row; progress: Progress }> {
  const row = await db.prepare('SELECT * FROM players WHERE uid = ?').bind(a.uid).first<Row>();
  if (row) {
    const progress = sanitize(JSON.parse(row.progress), LEVELS.length);
    if (row.guest && !a.guest) await db.prepare('UPDATE players SET guest = 0 WHERE uid = ?').bind(a.uid).run();
    return { row, progress };
  }
  const progress = newProgress();
  const fresh: Row = { uid: a.uid, name: defaultName(a.uid), guest: a.guest ? 1 : 0, progress: JSON.stringify(progress), migrated: 0, last_result_at: 0, day: '', day_results: 0 };
  await db
    .prepare('INSERT OR IGNORE INTO players (uid, name, guest, progress, created, updated) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(fresh.uid, fresh.name, fresh.guest, fresh.progress, now, now)
    .run();
  return { row: fresh, progress };
}

/** Another device changed this save between our reading and our writing it. */
class Stale extends Error {}
/** D1 tells the number of changed rows in `meta`. */
const unchanged = (r: unknown): boolean => {
  const o = r as { changes?: number; meta?: { changes?: number } } | null;
  return (o?.meta?.changes ?? o?.changes) === 0;
};

/** Saves over exactly the progress that was read, never over somebody else's newer one. */
async function savePlayer(db: D1Like, row: Row, p: Progress, now: number, extra: Record<string, unknown> = {}): Promise<void> {
  const cols = Object.keys(extra);
  const sets = ['progress = ?', 'stars = ?', 'score = ?', 'updated = ?', ...cols.map((c) => `${c} = ?`)].join(', ');
  const done = await db
    .prepare(`UPDATE players SET ${sets} WHERE uid = ? AND progress = ?`)
    .bind(JSON.stringify(p), totalStars(p), totalScore(p), now, ...cols.map((c) => extra[c]), row.uid, row.progress)
    .run();
  if (unchanged(done)) throw new Stale();
}

const ach = (list: Achievement[]) => list.map(({ id, name, icon, coins }) => ({ id, name, icon, coins }));
const profile = (row: Row, a: Account, migrated: boolean) => ({ uid: a.uid, name: row.name, guest: a.guest === true, migrated });

// ------------------------------------------------------------------ migration of local progress

/** Local progress comes from the browser and can't be trusted: keep it believable. */
export function capMigrated(input: unknown): Progress {
  const local = sanitize(input, LEVELS.length);
  const p = newProgress();
  // levels: only a contiguous run from level 1, scores capped
  for (const l of LEVELS) {
    const rec = local.levels[String(l.id)];
    if (!rec || rec.stars <= 0 || !isUnlocked(p, l.id)) break;
    p.levels[String(l.id)] = { stars: Math.min(3, rec.stars), best: Math.min(rec.best, l.maxScore), bestTimeMs: Math.max(rec.bestTimeMs, l.minTimeMs), clears: Math.min(rec.clears, 500), ...(rec.feat ? { feat: true } : {}) };
  }
  p.stats = { ...local.stats, bestScore: Math.min(local.stats.bestScore, 500_000) };
  p.coins = Math.min(local.coins, 3000);
  // owned items: keep the cheapest purchases up to a believable total
  let budget = 20_000;
  const bought = local.owned
    .map((id) => ITEM_BY_ID.get(id))
    .filter((i): i is NonNullable<typeof i> => !!i && !i.free && !i.unlock)
    .sort((a, b) => a.price - b.price);
  for (const i of bought) {
    if (i.price > budget) break;
    budget -= i.price;
    p.owned.push(i.id);
  }
  p.daily = local.daily;
  p.habit = migratedHabit(local.habit);
  // one event's progress comes along, with its skin if the points are there
  const ev = local.habit.event;
  p.habit.event = { week: ev.week, points: Math.min(ev.points, EVENT_GOAL) };
  const evSkin = eventOfWeek(ev.week).skin;
  if (ev.points >= EVENT_GOAL && local.owned.includes(evSkin)) p.owned.push(evSkin);
  // hatchlings are for looks only, but they need their eggs
  const nest = p.habit.nest;
  nest.hatched = nest.hatched.filter((w) => clutchHome(p, w));
  if (nest.warming && !clutchHome(p, nest.warming.world)) nest.warming = null;
  if (!nest.hatched.includes(nest.companion)) nest.companion = 0;
  p.story = local.story;
  // achievements are re-earned from the capped progress (no coins for re-earning)
  const coins = p.coins;
  checkAchievements(p);
  p.coins = coins;
  // unlock-only items follow from achievements and levels
  for (const i of ITEM_BY_ID.values()) {
    if (i.unlock?.type === 'level' && (p.levels[String(i.unlock.level)]?.stars ?? 0) > 0 && !p.owned.includes(i.id)) p.owned.push(i.id);
  }
  for (const kind of ['skin', 'hat', 'trail'] as const) {
    const id = kind === 'skin' ? local.equipped.skin : local.equipped[kind];
    if (id && p.owned.includes(id)) equip(p, kind, id);
  }
  return p;
}

// ------------------------------------------------------------------ routes

export async function handle(req: Request, env: Env, deps: Deps = {}): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
  const now = deps.now?.() ?? Date.now();
  if (path === 'health') return json({ ok: true, levels: LEVELS.length });
  if (!env.DB) return fail('The database is not connected.', 503);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204 });
  const db = env.DB;
  await init(db);

  if (path === 'leaderboard' && req.method === 'GET') return leaderboard(db, url, req, env, deps, now);

  const verify = deps.verify ?? ((h: string | null) => verifyIdToken(h, env.FIREBASE_PROJECT_ID ?? 'atlas-6680b', { allowGuests: true }));
  const auth = await verify(req.headers.get('authorization'));
  if (!auth.ok) return fail(auth.message, auth.status);
  const a = auth.account;

  let body: Record<string, unknown> = {};
  if (req.method === 'POST') {
    const text = await req.text();
    if (text.length > 200_000) return fail('Request too large', 413);
    try {
      body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      return fail('Bad JSON');
    }
  }

  // two devices on one account: whoever comes second starts again from the newer save
  for (let tries = 0; tries < 5; tries++) {
    try {
      return await act(req, db, path, a, body, now);
    } catch (e) {
      if (!(e instanceof Stale)) throw e;
    }
  }
  return fail('Your save is busy on another device. Try again in a moment.', 503);
}

async function act(req: Request, db: D1Like, path: string, a: Account, body: Record<string, unknown>, now: number): Promise<Response> {
  const { row, progress } = await loadPlayer(db, a, now);
  // the browser says which time zone it's in, so quests and the streak roll over at the player's own midnight
  const tz = req.headers.get('x-tz');
  if (tz !== null && /^-?\d{1,3}$/.test(tz)) setTimeZone(progress, Number(tz));

  switch (`${req.method} ${path}`) {
    case 'GET me':
      if (rollDay(progress, now)) await savePlayer(db, row, progress, now);
      return json({ profile: profile(row, a, row.migrated === 1), progress });

    case 'POST migrate': {
      if (row.migrated === 1) return json({ profile: profile(row, a, true), progress });
      // only a fresh cloud save takes the browser's progress
      const fresh = progress.stats.runs === 0 && progress.owned.length <= newProgress().owned.length;
      const next = fresh ? capMigrated(body.progress) : progress;
      if (fresh) rollDay(next, now);
      await savePlayer(db, row, next, now, { migrated: 1 });
      return json({ profile: profile(row, a, true), progress: next });
    }

    case 'POST result': {
      const run = readRun(body);
      if (!run) return fail('Bad result');
      const challenge = isChallenge(run.levelId);
      const level = challenge ? challengeLevel(run.levelId) : levelById(run.levelId);
      if (!level) return fail('Unknown level');
      const day = dayKey(now);
      if (challenge) {
        if (!((progress.levels[String(CHALLENGE_AFTER)]?.stars ?? 0) > 0)) return fail('The daily challenge is still locked', 403);
        // today's, or the one that was on when this run started
        const started = dayKey(now - run.timeMs - 60_000);
        if (![day, started].includes(challengeDay(run.levelId))) return fail("That challenge is over. Today's is waiting!", 409);
        if (run.abilities) return fail('Powers are off in the daily challenge.', 422);
      } else if (!isUnlocked(progress, level.id)) return fail('That level is still locked', 403);
      const dayResults = row.day === day ? row.day_results : 0;
      if (dayResults >= MAX_RESULTS_PER_DAY) return fail('Too many results today. Take a break!', 429);
      // runs take real time: results can't arrive faster than the levels were played
      const gap = now - row.last_result_at;
      if (gap < run.timeMs * 0.7 - 3000) {
        await db.prepare('INSERT INTO rejected_runs (uid, level, score, reason, at) VALUES (?, ?, ?, ?, ?)').bind(a.uid, level.id, run.score, 'too frequent', now).run();
        return fail('Results are arriving faster than the game can be played.', 429);
      }
      const why = checkRun(level, run);
      if (why) {
        await db.prepare('INSERT INTO rejected_runs (uid, level, score, reason, at) VALUES (?, ?, ?, ?, ?)').bind(a.uid, level.id, run.score, why, now).run();
        return fail(`This result was not accepted (${why}).`, 422);
      }
      run.stars = serverStars(level, run);
      const out = challenge ? applyChallenge(progress, run, challengeDay(run.levelId), now) : applyResult(progress, run, !!level.boss_level, now);
      // one transaction, and every part of it asks for the save as it was read: all of it counts, or none of it
      const mine = `WHERE EXISTS (SELECT 1 FROM players WHERE uid = ? AND progress = ?)`;
      const stmts: D1Stmt[] = [];
      if (run.won) {
        stmts.push(
          challenge
            ? db.prepare(`INSERT INTO daily_scores (day, uid, score, time_ms, at) SELECT ?, ?, ?, ?, ? ${mine}
              ON CONFLICT(day, uid) DO UPDATE SET score = excluded.score, time_ms = excluded.time_ms, at = excluded.at WHERE excluded.score > daily_scores.score`)
              .bind(challengeDay(run.levelId), a.uid, run.score, run.timeMs, now, a.uid, row.progress)
            : db.prepare(`INSERT INTO level_scores (level, uid, score, time_ms, at) SELECT ?, ?, ?, ?, ? ${mine}
            ON CONFLICT(level, uid) DO UPDATE SET score = excluded.score, time_ms = excluded.time_ms, at = excluded.at WHERE excluded.score > level_scores.score`)
            .bind(level.id, a.uid, run.score, run.timeMs, now, a.uid, row.progress),
          db.prepare(`INSERT INTO weekly (week, uid, score) SELECT ?, ?, ? ${mine} ON CONFLICT(week, uid) DO UPDATE SET score = weekly.score + excluded.score`)
            .bind(isoWeek(now), a.uid, run.score, a.uid, row.progress),
        );
      }
      stmts.push(
        db.prepare(`UPDATE players SET progress = ?, stars = ?, score = ?, updated = ?, last_result_at = ?, day = ?, day_results = ? WHERE uid = ? AND progress = ?`)
          .bind(JSON.stringify(progress), totalStars(progress), totalScore(progress), now, now, day, dayResults + 1, a.uid, row.progress),
      );
      if (unchanged((await db.batch(stmts)).at(-1))) throw new Stale();
      return json({ progress, achievements: ach(out.achievements), outcome: { coins: out.coins, stars: run.stars }, habits: out.habits });
    }

    case 'POST buy': {
      if (a.guest) return fail('Sign in with Google to buy and keep your skins.', 403);
      const r = typeof body.bundleId === 'string' ? buyBundle(progress, body.bundleId) : typeof body.itemId === 'string' ? buyItem(progress, body.itemId, now) : null;
      if (!r) return fail('Nothing to buy');
      if (!r.ok) return fail({ coins: 'Not enough coins', owned: 'You already own that', not_for_sale: 'That is not for sale', unknown: 'Unknown item' }[r.error], 409);
      await savePlayer(db, row, progress, now);
      return json({ progress, achievements: ach(r.achievements) });
    }

    case 'POST equip': {
      const kind = body.kind as ItemKind;
      const id = body.id === null ? null : typeof body.id === 'string' ? body.id : undefined;
      if (!['skin', 'hat', 'trail'].includes(kind) || id === undefined) return fail('Bad equip');
      if (!equip(progress, kind, id)) return fail('You do not own that', 403);
      await savePlayer(db, row, progress, now);
      return json({ progress });
    }

    case 'POST daily': {
      const r = claimDaily(progress, now);
      if (!r.ok) return fail('Already claimed today. Come back tomorrow!', 409);
      await savePlayer(db, row, progress, now);
      return json({ progress, achievements: ach(r.achievements) });
    }

    case 'POST reroll': {
      // one free swap a day
      if (!rerollQuest(progress, Number(body.index), now)) return fail("You've already swapped a quest today.", 409);
      await savePlayer(db, row, progress, now);
      return json({ progress });
    }

    case 'POST nest': {
      // warm a clutch, hatch it, pick a companion, or trade shards for an egg
      const r = nestAction(progress, body as unknown as NestAction, now);
      if (!r.ok) return fail(NEST_ERRORS[r.error], 409);
      await savePlayer(db, row, progress, now);
      return json({ progress });
    }

    case 'POST story': {
      // which story cutscenes have been watched: cosmetic, known ids only
      if (!Array.isArray(body.seen) || body.seen.length > 100) return fail('Bad story');
      if (markSeen(progress, body.seen)) await savePlayer(db, row, progress, now);
      return json({ progress });
    }

    case 'POST name': {
      const r = checkName(String(body.name ?? ''));
      if (!r.ok) return fail(r.error);
      await db.prepare('UPDATE players SET name = ?, updated = ? WHERE uid = ?').bind(r.name, now, a.uid).run();
      return json({ profile: { ...profile(row, a, row.migrated === 1), name: r.name }, progress });
    }
  }
  return fail('Not found', 404);
}

async function leaderboard(db: D1Like, url: URL, req: Request, env: Env, deps: Deps, now: number): Promise<Response> {
  const board = url.searchParams.get('board') ?? 'stars';
  // who's asking (optional): to highlight "you"
  let uid: string | null = null;
  if (req.headers.get('authorization')) {
    const verify = deps.verify ?? ((h: string | null) => verifyIdToken(h, env.FIREBASE_PROJECT_ID ?? 'atlas-6680b', { allowGuests: true }));
    const r = await verify(req.headers.get('authorization'));
    if (r.ok) uid = r.account.uid;
  }
  type E = { uid: string; name: string; value: number };
  let rows: E[] = [];
  let me: { rank: number; name: string; value: number; me: true } | null = null;
  let players = 0;
  if (board === 'stars' || board === 'score') {
    const col = board === 'stars' ? 'stars' : 'score';
    const order = board === 'stars' ? 'stars DESC, score DESC' : 'score DESC';
    rows = (await db.prepare(`SELECT uid, name, ${col} AS value FROM players WHERE ${col} > 0 ORDER BY ${order}, updated ASC LIMIT 50`).all<E>()).results;
    players = (await db.prepare(`SELECT COUNT(*) AS n FROM players WHERE ${col} > 0`).first<{ n: number }>())?.n ?? 0;
    if (uid && !rows.some((r) => r.uid === uid)) {
      const mine = await db.prepare(`SELECT name, ${col} AS value, stars, score FROM players WHERE uid = ?`).bind(uid).first<{ name: string; value: number; stars: number; score: number }>();
      if (mine && mine.value > 0) {
        const ahead = board === 'stars'
          ? await db.prepare('SELECT COUNT(*) AS n FROM players WHERE stars > ? OR (stars = ? AND score > ?)').bind(mine.stars, mine.stars, mine.score).first<{ n: number }>()
          : await db.prepare('SELECT COUNT(*) AS n FROM players WHERE score > ?').bind(mine.score).first<{ n: number }>();
        me = { rank: (ahead?.n ?? 0) + 1, name: mine.name, value: mine.value, me: true };
      }
    }
  } else if (board === 'weekly') {
    const week = isoWeek(now);
    rows = (await db.prepare('SELECT w.uid AS uid, p.name AS name, w.score AS value FROM weekly w JOIN players p ON p.uid = w.uid WHERE w.week = ? ORDER BY w.score DESC LIMIT 50').bind(week).all<E>()).results;
    players = (await db.prepare('SELECT COUNT(*) AS n FROM weekly WHERE week = ?').bind(week).first<{ n: number }>())?.n ?? 0;
    if (uid && !rows.some((r) => r.uid === uid)) {
      const mine = await db.prepare('SELECT w.score AS value, p.name AS name FROM weekly w JOIN players p ON p.uid = w.uid WHERE w.week = ? AND w.uid = ?').bind(week, uid).first<{ value: number; name: string }>();
      if (mine) {
        const ahead = await db.prepare('SELECT COUNT(*) AS n FROM weekly WHERE week = ? AND score > ?').bind(week, mine.value).first<{ n: number }>();
        me = { rank: (ahead?.n ?? 0) + 1, name: mine.name, value: mine.value, me: true };
      }
    }
  } else if (board === 'level') {
    const level = Number(url.searchParams.get('level'));
    if (!levelById(level)) return fail('Unknown level');
    rows = (await db.prepare('SELECT s.uid AS uid, p.name AS name, s.score AS value FROM level_scores s JOIN players p ON p.uid = s.uid WHERE s.level = ? ORDER BY s.score DESC, s.time_ms ASC LIMIT 50').bind(level).all<E>()).results;
    players = (await db.prepare('SELECT COUNT(*) AS n FROM level_scores WHERE level = ?').bind(level).first<{ n: number }>())?.n ?? 0;
    if (uid && !rows.some((r) => r.uid === uid)) {
      const mine = await db.prepare('SELECT s.score AS value, p.name AS name FROM level_scores s JOIN players p ON p.uid = s.uid WHERE s.level = ? AND s.uid = ?').bind(level, uid).first<{ value: number; name: string }>();
      if (mine) {
        const ahead = await db.prepare('SELECT COUNT(*) AS n FROM level_scores WHERE level = ? AND score > ?').bind(level, mine.value).first<{ n: number }>();
        me = { rank: (ahead?.n ?? 0) + 1, name: mine.name, value: mine.value, me: true };
      }
    }
  } else if (board === 'daily') {
    const day = url.searchParams.get('day') ?? dayKey(now);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !challengeLevel(challengeIdFor(day)) || day > dayKey(now)) return fail('Unknown day');
    rows = (await db.prepare('SELECT s.uid AS uid, p.name AS name, s.score AS value FROM daily_scores s JOIN players p ON p.uid = s.uid WHERE s.day = ? ORDER BY s.score DESC, s.time_ms ASC LIMIT 50').bind(day).all<E>()).results;
    players = (await db.prepare('SELECT COUNT(*) AS n FROM daily_scores WHERE day = ?').bind(day).first<{ n: number }>())?.n ?? 0;
    if (uid && !rows.some((r) => r.uid === uid)) {
      const mine = await db.prepare('SELECT s.score AS value, p.name AS name FROM daily_scores s JOIN players p ON p.uid = s.uid WHERE s.day = ? AND s.uid = ?').bind(day, uid).first<{ value: number; name: string }>();
      if (mine) {
        const ahead = await db.prepare('SELECT COUNT(*) AS n FROM daily_scores WHERE day = ? AND score > ?').bind(day, mine.value).first<{ n: number }>();
        me = { rank: (ahead?.n ?? 0) + 1, name: mine.name, value: mine.value, me: true };
      }
    }
  } else return fail('Unknown board');
  return json({
    board,
    players,
    entries: rows.map((r, i) => ({ rank: i + 1, name: r.name, value: r.value, me: r.uid === uid || undefined })),
    me,
  });
}

export const _test = { isoWeek, ACHIEVEMENTS };
