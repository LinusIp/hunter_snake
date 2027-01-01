/**
 * Reasons to come back each day (docs/retention.md): three quests, a forgiving login streak, and the daily
 * challenge. Like progress.ts, the same rules run in the browser and on the server, and the server decides.
 *
 * Days: quests and the streak roll over at the player's own midnight; the challenge is the same for everyone and
 * follows UTC. A day only ever moves forward, so changing the time zone can't replay one.
 */
import { dayKey } from './catalog.ts';
import { EGGS, WORLD_COUNT } from '../story/data.ts';

export type QuestKind = 'castles' | 'villagers' | 'gems' | 'wins' | 'flawless' | 'combo' | 'stars3' | 'score' | 'ability' | 'fresh' | 'challenge';
/** Easy, medium, hard: one of each a day. Only the hard one gives an egg shard. */
export type QuestSlot = 0 | 1 | 2;
export interface QuestDef { id: string; slot: QuestSlot; kind: QuestKind; need: number; text: string; /** needs this level cleared first, so the quest is always possible */ after: number }
export interface Quest { id: string; n: number; done: boolean }
export interface Habit {
  /** Minutes behind UTC, as Date.getTimezoneOffset() gives it. */
  tz: number;
  /** The player's day these quests belong to. */
  day: string;
  quests: Quest[];
  rerolled: boolean;
  /** Days on which all three quests were finished. */
  fullDays: number;
  shards: number;
  shields: number;
  /** The latest daily challenge cleared, and the best result on it. */
  challenge: { day: string; best: number; stars: number };
  challengeWins: number;
  nest: Nest;
  /** Points in this week's event (events.ts). */
  event: { week: number; points: number };
}
/** The incubator (rules in nest.ts). */
export interface Nest {
  warming: { world: number; since: number; clears: number } | null;
  /** Worlds whose hatchling is out, in order. */
  hatched: number[];
  /** Eggs brought home with shards, besides those rescued in levels. */
  found: string[];
  /** The hatchling that follows the snake (its world), or 0. */
  companion: number;
}

export const QUEST_COINS = [40, 60, 90] as const;
export const SHIELD_EVERY = 3; // full quest days for one streak shield
export const MAX_SHIELDS = 2;
export const CHALLENGE_COINS = 80;
export const CHALLENGE_STAR_COINS = 20;
/** The challenge opens once the original five realms are behind you. */
export const CHALLENGE_AFTER = 5;

/** Each size needs at least two with `after: 0`, so a new player can still swap one. */
export const QUESTS: QuestDef[] = [
  { id: 'castles10', slot: 0, kind: 'castles', need: 10, text: 'Eat 10 castles', after: 0 },
  { id: 'score1k', slot: 0, kind: 'score', need: 1000, text: 'Score 1,000 points in total', after: 0 },
  { id: 'castles15', slot: 0, kind: 'castles', need: 15, text: 'Eat 15 castles', after: 2 },
  { id: 'wins2', slot: 0, kind: 'wins', need: 2, text: 'Clear 2 levels', after: 1 },
  { id: 'score3k', slot: 0, kind: 'score', need: 3000, text: 'Score 3,000 points in total', after: 1 },
  { id: 'villagers6', slot: 0, kind: 'villagers', need: 6, text: 'Catch 6 villagers', after: 6 },
  { id: 'castles25', slot: 1, kind: 'castles', need: 25, text: 'Eat 25 castles', after: 0 },
  { id: 'wins4', slot: 1, kind: 'wins', need: 4, text: 'Clear 4 levels', after: 2 },
  { id: 'combo3', slot: 1, kind: 'combo', need: 1, text: 'Reach a 3x combo', after: 0 },
  { id: 'score8k', slot: 1, kind: 'score', need: 8000, text: 'Score 8,000 points in total', after: 3 },
  { id: 'villagers12', slot: 1, kind: 'villagers', need: 12, text: 'Catch 12 villagers', after: 6 },
  { id: 'ability2', slot: 1, kind: 'ability', need: 2, text: 'Use your power twice', after: 10 },
  { id: 'gems12', slot: 1, kind: 'gems', need: 12, text: 'Collect 12 gems', after: 32 },
  { id: 'flawless1', slot: 2, kind: 'flawless', need: 1, text: 'Clear a level without getting hit', after: 0 },
  { id: 'fresh1', slot: 2, kind: 'fresh', need: 1, text: "Clear a level you haven't beaten yet", after: 1 },
  { id: 'starsup', slot: 2, kind: 'stars3', need: 1, text: 'Get 3 stars on any level', after: 0 },
  { id: 'flawless2', slot: 2, kind: 'flawless', need: 2, text: 'Clear 2 levels without getting hit', after: 5 },
  { id: 'challenge1', slot: 2, kind: 'challenge', need: 1, text: "Clear today's challenge", after: CHALLENGE_AFTER },
  { id: 'ability3', slot: 2, kind: 'ability', need: 3, text: 'Use your power 3 times', after: 10 },
];
const BY_ID = new Map(QUESTS.map((q) => [q.id, q]));
export const questDef = (id: string): QuestDef | undefined => BY_ID.get(id);

/** What habits need to know about the player; Progress fits it. */
export interface Player { coins: number; levels: Record<string, { stars: number }>; stats: { coinsEarned: number }; daily: { last: string; streak: number }; habit: Habit }

export const newHabit = (): Habit => ({ tz: 0, day: '', quests: [], rerolled: false, fullDays: 0, shards: 0, shields: 0, challenge: { day: '', best: 0, stars: 0 }, challengeWins: 0, nest: { warming: null, hatched: [], found: [], companion: 0 }, event: { week: 0, points: 0 } });

// ------------------------------------------------------------------ days

const DAY = 86_400_000;
export const MAX_TZ = 14 * 60;
export const localDay = (now: number, tz: number): string => dayKey(now - tz * 60_000);
const dayNumber = (day: string): number => Math.round(Date.parse(day + 'T00:00:00Z') / DAY);
export const daysBetween = (a: string, b: string): number => dayNumber(b) - dayNumber(a);
/** Milliseconds until this player's next midnight. */
export const untilTomorrow = (now: number, tz: number): number => DAY - ((((now - tz * 60_000) % DAY) + DAY) % DAY);

export function setTimeZone(p: Player, tz: unknown): void {
  if (typeof tz === 'number' && Number.isInteger(tz) && Math.abs(tz) <= MAX_TZ) p.habit.tz = tz;
}

// ------------------------------------------------------------------ quests

function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  // mix, so neighbouring days don't look alike
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  return (h ^ (h >>> 12)) >>> 0;
}

function possible(p: Player, q: QuestDef): boolean {
  if (q.after && !((p.levels[String(q.after)]?.stars ?? 0) > 0)) return false;
  // "a level you haven't beaten" needs one to be left
  if (q.kind === 'fresh') return Object.values(p.levels).filter((l) => l.stars > 0).length < 110;
  return true;
}

function pick(p: Player, slot: QuestSlot, day: string, avoid: Quest[], salt = ''): Quest | null {
  const taken = new Set(avoid.map((q) => questDef(q.id)?.kind));
  const ids = new Set(avoid.map((q) => q.id));
  const all = QUESTS.filter((q) => q.slot === slot && possible(p, q) && !ids.has(q.id));
  const fresh = all.filter((q) => !taken.has(q.kind));
  const from = fresh.length ? fresh : all;
  const def = from[hash(`${day}:${slot}${salt}`) % from.length];
  return def ? { id: def.id, n: 0, done: false } : null;
}

/** Starts a new day if the player's date has moved on. Returns true when it did. */
export function rollDay(p: Player, now: number): boolean {
  const today = localDay(now, p.habit.tz);
  if (p.habit.day && today <= p.habit.day) return false;
  const quests: Quest[] = [];
  for (const slot of [0, 1, 2] as const) {
    const q = pick(p, slot, today, quests);
    if (q) quests.push(q);
  }
  p.habit.day = today;
  p.habit.quests = quests;
  p.habit.rerolled = false;
  return true;
}

/** Swap one unfinished quest for another of the same size, once a day. */
export function rerollQuest(p: Player, index: number, now: number): boolean {
  rollDay(p, now);
  const q = p.habit.quests[index];
  if (!q || q.done || p.habit.rerolled) return false;
  const slot = questDef(q.id)!.slot;
  const next = pick(p, slot, p.habit.day, p.habit.quests, ':again');
  if (!next) return false;
  p.habit.quests[index] = next;
  p.habit.rerolled = true;
  return true;
}

export interface HabitRun { won: boolean; score: number; stars: number; castles: number; hunted: number; gems: number; hitsTaken: number; maxCombo: number; abilities?: number }
export interface QuestReward { id: string; text: string; coins: number; shard: boolean }
export interface HabitOutcome { quests: QuestReward[]; /** all three just finished */ fullDay: boolean; /** and that earned a streak shield */ shield: boolean }

const gained = (kind: QuestKind, r: HabitRun, ctx: { fresh: boolean; challenge: boolean }): number => {
  switch (kind) {
    case 'castles': return r.castles;
    case 'villagers': return r.hunted;
    case 'gems': return r.gems;
    case 'score': return r.won ? r.score : 0;
    case 'wins': return r.won ? 1 : 0;
    case 'flawless': return r.won && r.hitsTaken === 0 ? 1 : 0;
    case 'combo': return r.maxCombo >= 3 ? 1 : 0;
    case 'stars3': return r.won && r.stars >= 3 ? 1 : 0;
    case 'ability': return r.abilities ?? 0;
    case 'fresh': return r.won && ctx.fresh ? 1 : 0;
    case 'challenge': return r.won && ctx.challenge ? 1 : 0;
  }
};

function pay(p: Player, coins: number): void {
  p.coins += coins;
  p.stats.coinsEarned += coins;
}

/** Counts a run towards today's quests. Rewards are paid at once: nothing to claim, so nothing to lose. */
export function questProgress(p: Player, r: HabitRun, ctx: { fresh: boolean; challenge: boolean }, now: number): HabitOutcome {
  rollDay(p, now);
  if (r.won && p.habit.nest.warming) p.habit.nest.warming.clears++;
  const out: HabitOutcome = { quests: [], fullDay: false, shield: false };
  for (const q of p.habit.quests) {
    const def = questDef(q.id);
    if (!def || q.done) continue;
    q.n = Math.min(def.need, q.n + gained(def.kind, r, ctx));
    if (q.n < def.need) continue;
    q.done = true;
    const coins = QUEST_COINS[def.slot];
    const shard = def.slot === 2;
    pay(p, coins);
    if (shard) p.habit.shards++;
    out.quests.push({ id: def.id, text: def.text, coins, shard });
  }
  if (out.quests.length && p.habit.quests.every((q) => q.done)) {
    out.fullDay = true;
    p.habit.fullDays++;
    if (p.habit.fullDays % SHIELD_EVERY === 0 && p.habit.shields < MAX_SHIELDS) {
      p.habit.shields++;
      out.shield = true;
    }
  }
  return out;
}

// ------------------------------------------------------------------ the login streak

/**
 * The streak after claiming today. A missed day is covered by a shield if there is one; otherwise it costs one step
 * of the seven-day track. It never falls back to nothing.
 */
export function nextStreak(last: string, streak: number, shields: number, today: string): { streak: number; shieldsUsed: number } {
  if (!last || streak <= 0) return { streak: 1, shieldsUsed: 0 };
  const missed = Math.max(0, daysBetween(last, today) - 1);
  const shieldsUsed = Math.min(shields, missed);
  const left = missed - shieldsUsed;
  if (!left) return { streak: streak + 1, shieldsUsed };
  return { streak: Math.max(1, Math.min(7, streak) + 1 - left), shieldsUsed };
}

// ------------------------------------------------------------------ the daily challenge

/** Records a challenge clear. The first clear of a day pays, and each star the first time it's earned that day. */
export function challengeResult(p: Player, day: string, r: { won: boolean; score: number; stars: number }): { coins: number; first: boolean; newBest: boolean } {
  if (!r.won) return { coins: 0, first: false, newBest: false };
  const c = p.habit.challenge;
  const first = c.day !== day;
  if (first) p.habit.challenge = { day, best: 0, stars: 0 };
  const now = p.habit.challenge;
  const coins = (first ? CHALLENGE_COINS : 0) + Math.max(0, r.stars - now.stars) * CHALLENGE_STAR_COINS;
  const newBest = r.score > now.best;
  now.best = Math.max(now.best, r.score);
  now.stars = Math.max(now.stars, r.stars);
  if (first) p.habit.challengeWins++;
  pay(p, coins);
  return { coins, first, newBest };
}

// ------------------------------------------------------------------ storage

const int = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v));

export function sanitizeHabit(input: unknown): Habit {
  const h = newHabit();
  if (!input || typeof input !== 'object') return h;
  const o = input as Partial<Habit>;
  if (typeof o.tz === 'number' && Number.isInteger(o.tz) && Math.abs(o.tz) <= MAX_TZ) h.tz = o.tz;
  const quests = Array.isArray(o.quests) ? o.quests.filter((q): q is Quest => !!q && typeof q === 'object' && typeof q.id === 'string' && BY_ID.has(q.id)) : [];
  // a broken list simply starts the day again
  if (isDay(o.day) && quests.length === 3 && new Set(quests.map((q) => q.id)).size === 3) {
    h.day = o.day;
    h.quests = quests.map((q) => ({ id: q.id, n: int(q.n, questDef(q.id)!.need), done: q.done === true }));
    h.rerolled = o.rerolled === true;
  }
  h.fullDays = int(o.fullDays, 100_000);
  h.shards = int(o.shards, 100_000);
  h.shields = int(o.shields, MAX_SHIELDS);
  h.challengeWins = int(o.challengeWins, 100_000);
  const c = o.challenge;
  if (c && typeof c === 'object' && isDay(c.day)) h.challenge = { day: c.day, best: int(c.best, 10_000_000), stars: int(c.stars, 3) };
  const ev = o.event;
  if (ev && typeof ev === 'object') h.event = { week: int(ev.week, 100_000), points: int(ev.points, 100_000) };
  const n = o.nest;
  if (n && typeof n === 'object') {
    const world = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= WORLD_COUNT;
    if (Array.isArray(n.hatched)) h.nest.hatched = [...new Set(n.hatched.filter(world))];
    if (Array.isArray(n.found)) h.nest.found = [...new Set(n.found)].filter((id) => EGGS.some((e) => e.id === id));
    if (world(n.companion) && h.nest.hatched.includes(n.companion)) h.nest.companion = n.companion;
    const w = n.warming;
    if (w && typeof w === 'object' && world(w.world) && !h.nest.hatched.includes(w.world) && typeof w.since === 'number' && Number.isFinite(w.since)) {
      h.nest.warming = { world: w.world, since: w.since, clears: int(w.clears, 1000) };
    }
  }
  return h;
}

/** A browser's own record can't be trusted with rewards when it moves to an account: start the day afresh. */
export const migratedHabit = (local: Habit): Habit => ({ ...newHabit(), tz: local.tz, shards: Math.min(local.shards, 5), shields: Math.min(local.shields, 1), nest: { ...structuredClone(local.nest), found: local.nest.found.slice(0, 6) } });
