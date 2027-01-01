/**
 * Player progress and the rules that change it: level results, coins, achievements, purchases, the
 * daily reward. The same functions run in the browser (playing offline) and on the server (the source
 * of truth once signed in), so both agree on every number.
 */
import {
  BUNDLES, FREE_ITEMS, ITEM_BY_ID, bundlePrice, dailyReward, levelReward, priceToday, type ItemKind,
} from './catalog.ts';
import { CUTSCENE_IDS } from '../story/data.ts';
import { eventProgress, type EventOutcome } from './events.ts';
import { featDone } from '../game/feats.ts';
import { challengeResult, localDay, newHabit, nextStreak, questProgress, sanitizeHabit, type Habit, type HabitOutcome } from './habits.ts';

export interface LevelRecord { stars: number; best: number; bestTimeMs: number; clears: number; /** hidden challenge done (game/feats.ts) */ feat?: boolean }
export interface Stats {
  castles: number; hunted: number; foes: number; gems: number; bossesBeaten: number[]; bestCombo: number;
  flawlessBoss: boolean; runs: number; wins: number; coinsEarned: number; bestScore: number;
}
export interface Equipped { skin: string; hat: string | null; trail: string | null }
export interface Progress {
  v: 2;
  coins: number;
  owned: string[];
  equipped: Equipped;
  levels: Record<string, LevelRecord>;
  stats: Stats;
  achievements: string[];
  daily: { last: string; streak: number };
  /** Story cutscenes already watched (see src/story). Eggs and evolution follow from `levels`. */
  story: { seen: string[] };
  /** Daily quests, streak shields and the daily challenge (see habits.ts). */
  habit: Habit;
}

export interface RunResult {
  levelId: number; won: boolean; score: number; timeMs: number; stars: number;
  castles: number; hunted: number; foes: number; gems: number; hitsTaken: number; maxCombo: number; steps: number;
  /** Story powers used. Older clients don't send it. */
  abilities?: number;
}

export function newProgress(): Progress {
  return {
    v: 2, coins: 200, owned: [...FREE_ITEMS],
    equipped: { skin: 'classic', hat: null, trail: null },
    levels: {},
    stats: { castles: 0, hunted: 0, foes: 0, gems: 0, bossesBeaten: [], bestCombo: 1, flawlessBoss: false, runs: 0, wins: 0, coinsEarned: 0, bestScore: 0 },
    achievements: [],
    daily: { last: '', streak: 0 },
    story: { seen: [] },
    habit: newHabit(),
  };
}

export const totalStars = (p: Progress): number => Object.values(p.levels).reduce((n, l) => n + l.stars, 0);
export const levelsCleared = (p: Progress): number => Object.values(p.levels).filter((l) => l.stars > 0).length;
export const isUnlocked = (p: Progress, levelId: number): boolean => levelId === 1 || (p.levels[String(levelId - 1)]?.stars ?? 0) > 0;

// ------------------------------------------------------------------ achievements

export interface Achievement { id: string; name: string; desc: string; icon: string; coins: number; test: (p: Progress) => boolean }

// ------------------------------------------------------------------ mastery

export type Badge = 'bronze' | 'silver' | 'gold';
const WORLD_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
export const FEAT_COINS = 40;
export const featCount = (p: Progress): number => Object.values(p.levels).filter((l) => l.feat).length;
/** Bronze: every level cleared. Silver: all 30 stars. Gold: all ten hidden challenges too. */
export function worldBadge(p: Progress, world: number): Badge | null {
  const recs = Array.from({ length: 10 }, (_, i) => p.levels[String((world - 1) * 10 + i + 1)]);
  if (recs.some((l) => !l || l.stars < 1)) return null;
  if (recs.some((l) => l!.stars < 3)) return 'bronze';
  return recs.every((l) => l!.feat) ? 'gold' : 'silver';
}

const cleared = (p: Progress, id: number) => (p.levels[String(id)]?.stars ?? 0) > 0;
const worldDone = (w: number) => (p: Progress) => cleared(p, w * 10);

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', name: 'First Bite', desc: 'Eat your first castle', icon: '🏰', coins: 50, test: (p) => p.stats.castles >= 1 },
  { id: 'realm1', name: 'Realm Walker', desc: 'Clear the five original realms', icon: '🗺️', coins: 150, test: (p) => [1, 2, 3, 4, 5].every((i) => cleared(p, i)) },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((w) => ({
    id: 'world' + w, name: ['', 'Realm Master', 'Jungle King', 'Reef Ruler', 'Crystal Keeper', 'City Slicker', 'Sugar High', 'Ghostbuster', 'Sky Sovereign', 'Neon Legend', 'Timekeeper', 'Moonwalker'][w] as string,
    desc: 'Defeat the boss of world ' + w, icon: '👑', coins: 200 + w * 30, test: worldDone(w),
  })),
  { id: 'allbosses', name: 'Champion', desc: 'Defeat every world boss', icon: '🏆', coins: 1000, test: (p) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].every((w) => cleared(p, w * 10)) },
  { id: 'star3', name: 'Perfectionist', desc: 'Get 3 stars on a level', icon: '⭐', coins: 75, test: (p) => Object.values(p.levels).some((l) => l.stars >= 3) },
  { id: 'stars30', name: 'Star Catcher', desc: 'Collect 30 stars', icon: '🌟', coins: 150, test: (p) => totalStars(p) >= 30 },
  { id: 'stars100', name: 'Constellation', desc: 'Collect 100 stars', icon: '✨', coins: 400, test: (p) => totalStars(p) >= 100 },
  { id: 'stars150', name: 'Star Hoarder', desc: 'Collect 150 stars', icon: '🌌', coins: 600, test: (p) => totalStars(p) >= 150 },
  { id: 'stars330', name: 'Galaxy Brain', desc: 'Collect all 330 stars', icon: '🪐', coins: 2000, test: (p) => totalStars(p) >= 330 },
  { id: 'castles100', name: 'Hungry', desc: 'Eat 100 castles', icon: '🍽️', coins: 100, test: (p) => p.stats.castles >= 100 },
  { id: 'castles500', name: 'Gourmet', desc: 'Eat 500 castles', icon: '🍰', coins: 300, test: (p) => p.stats.castles >= 500 },
  { id: 'castles2000', name: 'Castle Crusher', desc: 'Eat 2,000 castles', icon: '💥', coins: 800, test: (p) => p.stats.castles >= 2000 },
  { id: 'hunt50', name: 'Predator', desc: 'Catch 50 villagers', icon: '🧑‍🌾', coins: 150, test: (p) => p.stats.hunted >= 50 },
  { id: 'hunt250', name: 'Apex Predator', desc: 'Catch 250 villagers', icon: '🦖', coins: 400, test: (p) => p.stats.hunted >= 250 },
  { id: 'foes25', name: 'Hunter Hunter', desc: 'Eat 25 hunters while raging', icon: '🔥', coins: 200, test: (p) => p.stats.foes >= 25 },
  { id: 'gems100', name: 'Gem Collector', desc: 'Collect 100 gems', icon: '💎', coins: 200, test: (p) => p.stats.gems >= 100 },
  { id: 'feats10', name: 'Show-off', desc: 'Complete 10 hidden challenges', icon: '🎯', coins: 150, test: (p) => featCount(p) >= 10 },
  { id: 'feats50', name: 'Trick Artist', desc: 'Complete 50 hidden challenges', icon: '🎪', coins: 600, test: (p) => featCount(p) >= 50 },
  { id: 'goldbadge', name: 'World Master', desc: 'Earn a gold badge in any world', icon: '🥇', coins: 400, test: (p) => WORLD_IDS.some((w) => worldBadge(p, w) === 'gold') },
  { id: 'combo3', name: 'Combo!', desc: 'Reach a x3 combo', icon: '🔗', coins: 50, test: (p) => p.stats.bestCombo >= 3 },
  { id: 'combo5', name: 'Combo Master', desc: 'Reach a x5 combo', icon: '⛓️', coins: 200, test: (p) => p.stats.bestCombo >= 5 },
  { id: 'flawlessboss', name: 'Untouchable', desc: 'Beat a boss without getting hit', icon: '🛡️', coins: 300, test: (p) => p.stats.flawlessBoss },
  { id: 'score5k', name: 'High Roller', desc: 'Score 5,000 in one level', icon: '💯', coins: 100, test: (p) => p.stats.bestScore >= 5000 },
  { id: 'score20k', name: 'Score Legend', desc: 'Score 20,000 in one level', icon: '🚀', coins: 400, test: (p) => p.stats.bestScore >= 20000 },
  { id: 'wins50', name: 'Veteran', desc: 'Win 50 levels', icon: '🎖️', coins: 250, test: (p) => p.stats.wins >= 50 },
  { id: 'wins200', name: 'Legend', desc: 'Win 200 levels', icon: '🏅', coins: 600, test: (p) => p.stats.wins >= 200 },
  { id: 'owned10', name: 'Collector', desc: 'Own 10 cosmetics', icon: '🎒', coins: 100, test: (p) => p.owned.length >= 10 },
  { id: 'owned30', name: 'Fashionista', desc: 'Own 30 cosmetics', icon: '👗', coins: 300, test: (p) => p.owned.length >= 30 },
  { id: 'owned60', name: 'Wardrobe', desc: 'Own 60 cosmetics', icon: '🧥', coins: 800, test: (p) => p.owned.length >= 60 },
  { id: 'streak3', name: 'Regular', desc: 'Claim the daily reward 3 days in a row', icon: '📅', coins: 100, test: (p) => p.daily.streak >= 3 },
  { id: 'streak7', name: 'Loyal Serpent', desc: 'Claim the daily reward 7 days in a row', icon: '🗓️', coins: 300, test: (p) => p.daily.streak >= 7 },
];

const UNLOCK_BY_ACHIEVEMENT = new Map<string, string>();
const UNLOCK_BY_LEVEL = new Map<number, string>();
for (const item of ITEM_BY_ID.values()) {
  if (item.unlock?.type === 'achievement') UNLOCK_BY_ACHIEVEMENT.set(item.unlock.id, item.id);
  if (item.unlock?.type === 'level') UNLOCK_BY_LEVEL.set(item.unlock.level, item.id);
}

/** Award any achievements now met, with their coins and unlocks. Returns the new ones. */
export function checkAchievements(p: Progress): Achievement[] {
  const earned: Achievement[] = [];
  // loop: an achievement's unlock can complete another (e.g. owning items)
  for (let round = 0; round < 3; round++) {
    let any = false;
    for (const a of ACHIEVEMENTS) {
      if (p.achievements.includes(a.id) || !a.test(p)) continue;
      p.achievements.push(a.id);
      p.coins += a.coins;
      p.stats.coinsEarned += a.coins;
      const unlock = UNLOCK_BY_ACHIEVEMENT.get(a.id);
      if (unlock && !p.owned.includes(unlock)) p.owned.push(unlock);
      earned.push(a);
      any = true;
    }
    if (!any) break;
  }
  return earned;
}

// ------------------------------------------------------------------ level results

export interface ResultOutcome { coins: number; newBest: boolean; prevStars: number; achievements: Achievement[]; unlocked: string[]; habits: HabitOutcome; /** the level's hidden challenge, done for the first time */ feat: boolean; /** this week's event, when the level was cleared */ event: EventOutcome | null }

export function applyResult(p: Progress, r: RunResult, bossLevel: boolean, now: number): ResultOutcome {
  const key = String(r.levelId);
  const prev = p.levels[key];
  const prevStars = prev?.stars ?? 0;
  countRun(p, r);
  const unlocked: string[] = [];
  let coins = 0;
  let newBest = false;
  const feat = !prev?.feat && featDone(r.levelId, r);
  if (r.won) {
    p.stats.wins++;
    p.stats.bestScore = Math.max(p.stats.bestScore, r.score);
    if (bossLevel && !p.stats.bossesBeaten.includes(r.levelId)) p.stats.bossesBeaten.push(r.levelId);
    if (bossLevel && r.hitsTaken === 0) p.stats.flawlessBoss = true;
    newBest = !prev || r.score > prev.best;
    p.levels[key] = {
      stars: Math.max(prevStars, r.stars),
      best: Math.max(prev?.best ?? 0, r.score),
      bestTimeMs: prev?.bestTimeMs ? Math.min(prev.bestTimeMs, r.timeMs) : r.timeMs,
      clears: (prev?.clears ?? 0) + 1,
      ...(prev?.feat || feat ? { feat: true } : {}),
    };
    coins = levelReward(r.stars, prevStars, true, bossLevel) + (feat ? FEAT_COINS : 0);
    p.coins += coins;
    p.stats.coinsEarned += coins;
    const item = UNLOCK_BY_LEVEL.get(r.levelId);
    if (item && !p.owned.includes(item)) {
      p.owned.push(item);
      unlocked.push(item);
    }
  }
  const event = r.won ? eventProgress(p, Math.ceil(r.levelId / 10), coins, now) : null;
  if (event) for (const e of event.rewards) if (e.item) unlocked.push(e.item);
  const habits = questProgress(p, r, { fresh: prevStars === 0, challenge: false }, now);
  const achievements = checkAchievements(p);
  for (const a of achievements) {
    const u = UNLOCK_BY_ACHIEVEMENT.get(a.id);
    if (u) unlocked.push(u);
  }
  return { coins, newBest, prevStars, achievements, unlocked, habits, feat, event };
}

function countRun(p: Progress, r: RunResult): void {
  p.stats.runs++;
  p.stats.castles += r.castles;
  p.stats.hunted += r.hunted;
  p.stats.foes += r.foes;
  p.stats.gems += r.gems;
  p.stats.bestCombo = Math.max(p.stats.bestCombo, r.maxCombo);
}

/** A run of the daily challenge: it feeds stats and quests, but opens no levels and gives no campaign stars. */
export function applyChallenge(p: Progress, r: RunResult, day: string, now: number): ResultOutcome {
  const before = p.habit.challenge;
  const prevStars = before.day === day ? before.stars : 0;
  countRun(p, r);
  if (r.won) {
    p.stats.wins++;
    p.stats.bestScore = Math.max(p.stats.bestScore, r.score);
  }
  const c = challengeResult(p, day, r);
  const event = r.won ? eventProgress(p, 0, 0, now) : null;
  const habits = questProgress(p, r, { fresh: false, challenge: true }, now);
  const achievements = checkAchievements(p);
  const unlocked = [...(event?.rewards.flatMap((e) => e.item ?? []) ?? []), ...achievements.flatMap((a) => UNLOCK_BY_ACHIEVEMENT.get(a.id) ?? [])];
  return { coins: c.coins, newBest: c.newBest, prevStars, achievements, unlocked, habits, feat: false, event };
}

// ------------------------------------------------------------------ market

export type BuyError = 'unknown' | 'not_for_sale' | 'owned' | 'coins';

export function buyItem(p: Progress, id: string, now: number): { ok: true; price: number; achievements: Achievement[] } | { ok: false; error: BuyError } {
  const item = ITEM_BY_ID.get(id);
  if (!item) return { ok: false, error: 'unknown' };
  if (p.owned.includes(id)) return { ok: false, error: 'owned' };
  const price = priceToday(id, now);
  if (price === null) return { ok: false, error: 'not_for_sale' };
  if (p.coins < price) return { ok: false, error: 'coins' };
  p.coins -= price;
  p.owned.push(id);
  return { ok: true, price, achievements: checkAchievements(p) };
}

export function buyBundle(p: Progress, bundleId: string): { ok: true; price: number; achievements: Achievement[] } | { ok: false; error: BuyError } {
  const b = BUNDLES.find((x) => x.id === bundleId);
  if (!b) return { ok: false, error: 'unknown' };
  const missing = b.items.filter((id) => !p.owned.includes(id));
  if (!missing.length) return { ok: false, error: 'owned' };
  // pay for what you don't have yet, at the bundle discount
  const full = bundlePrice(b);
  const sum = b.items.reduce((n, id) => n + (ITEM_BY_ID.get(id)?.price ?? 0), 0);
  const missingSum = missing.reduce((n, id) => n + (ITEM_BY_ID.get(id)?.price ?? 0), 0);
  const price = Math.round((full * (missingSum / sum)) / 10) * 10;
  if (p.coins < price) return { ok: false, error: 'coins' };
  p.coins -= price;
  p.owned.push(...missing);
  return { ok: true, price, achievements: checkAchievements(p) };
}

export function bundleCostFor(p: Progress, bundleId: string): number {
  const b = BUNDLES.find((x) => x.id === bundleId);
  if (!b) return 0;
  const sum = b.items.reduce((n, id) => n + (ITEM_BY_ID.get(id)?.price ?? 0), 0);
  const missingSum = b.items.filter((id) => !p.owned.includes(id)).reduce((n, id) => n + (ITEM_BY_ID.get(id)?.price ?? 0), 0);
  return Math.round((bundlePrice(b) * (missingSum / sum)) / 10) * 10;
}

export function equip(p: Progress, kind: ItemKind, id: string | null): boolean {
  if (id !== null) {
    const item = ITEM_BY_ID.get(id);
    if (!item || item.kind !== kind || !p.owned.includes(id)) return false;
  } else if (kind === 'skin') return false;
  if (kind === 'skin') p.equipped.skin = id as string;
  else p.equipped[kind] = id;
  return true;
}

// ------------------------------------------------------------------ daily reward

export function canClaimDaily(p: Progress, now: number): boolean {
  return localDay(now, p.habit.tz) > p.daily.last;
}

export function claimDaily(p: Progress, now: number): { ok: boolean; coins: number; streak: number; shieldsUsed: number; achievements: Achievement[] } {
  if (!canClaimDaily(p, now)) return { ok: false, coins: 0, streak: p.daily.streak, shieldsUsed: 0, achievements: [] };
  const today = localDay(now, p.habit.tz);
  const next = nextStreak(p.daily.last, p.daily.streak, p.habit.shields, today);
  p.habit.shields -= next.shieldsUsed;
  p.daily = { last: today, streak: next.streak };
  const coins = dailyReward(p.daily.streak);
  p.coins += coins;
  p.stats.coinsEarned += coins;
  return { ok: true, coins, streak: p.daily.streak, shieldsUsed: next.shieldsUsed, achievements: checkAchievements(p) };
}

// ------------------------------------------------------------------ sanitising (for storage and migration)

const num = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);

/** Accept anything that looks like Progress, keep only what's valid. */
export function sanitize(input: unknown, maxLevel: number): Progress {
  const p = newProgress();
  if (!input || typeof input !== 'object') return p;
  const o = input as Partial<Progress>;
  p.coins = num(o.coins, 10_000_000);
  if (Array.isArray(o.owned)) for (const id of o.owned) if (typeof id === 'string' && ITEM_BY_ID.has(id) && !p.owned.includes(id)) p.owned.push(id);
  if (o.levels && typeof o.levels === 'object') {
    for (const [k, l] of Object.entries(o.levels)) {
      const id = Number(k);
      if (!Number.isInteger(id) || id < 1 || id > maxLevel || !l || typeof l !== 'object') continue;
      p.levels[String(id)] = { stars: num(l.stars, 3), best: num(l.best, 10_000_000), bestTimeMs: num(l.bestTimeMs, 86_400_000), clears: num(l.clears, 1_000_000), ...(l.feat === true ? { feat: true } : {}) };
    }
  }
  if (o.stats && typeof o.stats === 'object') {
    const s = o.stats;
    p.stats = {
      castles: num(s.castles, 1e9), hunted: num(s.hunted, 1e9), foes: num(s.foes, 1e9), gems: num(s.gems, 1e9),
      bossesBeaten: Array.isArray(s.bossesBeaten) ? s.bossesBeaten.filter((n) => Number.isInteger(n) && n >= 1 && n <= maxLevel) : [],
      bestCombo: Math.max(1, num(s.bestCombo, 5)), flawlessBoss: s.flawlessBoss === true,
      runs: num(s.runs, 1e9), wins: num(s.wins, 1e9), coinsEarned: num(s.coinsEarned, 1e10), bestScore: num(s.bestScore, 1e8),
    };
  }
  if (Array.isArray(o.achievements)) p.achievements = o.achievements.filter((a) => typeof a === 'string' && ACHIEVEMENTS.some((x) => x.id === a));
  if (o.daily && typeof o.daily === 'object') p.daily = { last: typeof o.daily.last === 'string' ? o.daily.last.slice(0, 10) : '', streak: num(o.daily.streak, 10000) };
  if (o.story && typeof o.story === 'object' && Array.isArray(o.story.seen)) p.story.seen = sanitizeSeen(o.story.seen);
  p.habit = sanitizeHabit(o.habit);
  if (o.equipped && typeof o.equipped === 'object') {
    const e = o.equipped;
    if (typeof e.skin === 'string' && p.owned.includes(e.skin)) p.equipped.skin = e.skin;
    if (typeof e.hat === 'string' && p.owned.includes(e.hat)) p.equipped.hat = e.hat;
    if (typeof e.trail === 'string' && p.owned.includes(e.trail)) p.equipped.trail = e.trail;
  }
  return p;
}

// ------------------------------------------------------------------ story

/** Known cutscene ids only, no duplicates. */
export function sanitizeSeen(ids: unknown[]): string[] {
  const out: string[] = [];
  for (const id of ids) if (typeof id === 'string' && CUTSCENE_IDS.includes(id) && !out.includes(id)) out.push(id);
  return out;
}

/** Record cutscenes as watched. Returns false when nothing changed. */
export function markSeen(p: Progress, ids: unknown[]): boolean {
  const add = sanitizeSeen(ids).filter((id) => !p.story.seen.includes(id));
  if (!add.length) return false;
  p.story.seen.push(...add);
  return true;
}
