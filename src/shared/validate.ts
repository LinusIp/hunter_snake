/**
 * Server-side plausibility checks for a submitted run, and display-name rules. Not a full replay, but
 * enough that a leaderboard can't be topped by posting made-up numbers: the score must be reachable
 * from the counts, the counts from the time played, and a win must meet the level's objective.
 */
import { POINTS, MAX_COMBO, starsFor } from '../game/engine.ts';
import { parseMap } from '../game/board.ts';
import type { LevelDef } from '../game/types.ts';
import type { RunResult } from './progress.ts';

const MIN_STEP_MS = 50; // fastest possible snake step (80ms at top speed, x0.65 with the speed power)

const isCount = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;

export function readRun(body: unknown): RunResult | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const r = {
    levelId: b.levelId, won: b.won, score: b.score, timeMs: b.timeMs, stars: b.stars, castles: b.castles, hunted: b.hunted,
    foes: b.foes, gems: b.gems, hitsTaken: b.hitsTaken, maxCombo: b.maxCombo, steps: b.steps,
    abilities: b.abilities ?? 0,
  };
  if (typeof r.won !== 'boolean') return null;
  if (!isCount(r.levelId, 1_000_000) || !isCount(r.score, 100_000_000) || !isCount(r.timeMs, 3_600_000)) return null;
  for (const k of ['castles', 'hunted', 'foes', 'gems', 'hitsTaken', 'maxCombo', 'steps', 'stars', 'abilities'] as const) if (!isCount(r[k], 1_000_000)) return null;
  return r as RunResult;
}

/** Returns why the run is not believable, or null if it is. */
export function checkRun(level: LevelDef, r: RunResult): string | null {
  const map = parseMap(level.map);
  if (r.timeMs > 60 * 60_000) return 'run too long';
  const maxSteps = Math.floor(r.timeMs / MIN_STEP_MS) + 5;
  if (r.steps > maxSteps) return 'too many steps for the time';
  if (r.castles + r.hunted + r.foes + r.gems > r.steps + 3) return 'more items than steps';
  if (r.maxCombo < 1 || r.maxCombo > MAX_COMBO) return 'bad combo';
  if ((r.abilities ?? 0) > 1) return 'too many powers used';
  if (r.gems > map.gems.length) return 'too many gems';
  if (r.hitsTaken > 3 || (r.won && r.hitsTaken > 2)) return 'too many hits';
  const bossHits = level.boss?.hp ?? 0;
  const keysPts = map.keys.length * POINTS.key;
  const mult = MAX_COMBO * 1.5;
  const bound =
    (r.castles * POINTS.castle + r.hunted * POINTS.villager + r.foes * POINTS.foe + r.gems * POINTS.gem) * mult +
    keysPts + bossHits * POINTS.bossHit + 3 * POINTS.heart + (level.timeLimit ?? 0) * POINTS.second + 1;
  if (r.score > bound) return 'score higher than possible';
  if (r.score > level.maxScore) return 'score over the level maximum';
  if (r.won) {
    if (r.timeMs < level.minTimeMs) return 'cleared too fast';
    if (level.timeLimit && r.timeMs > level.timeLimit * 1000 + 1000) return 'over the time limit';
    const o = level.objective;
    if (o.type === 'castles' && r.castles < o.count) return 'objective not met';
    if (o.type === 'hunt' && r.hunted < o.count) return 'objective not met';
    if (o.type === 'gems' && r.gems < map.gems.length) return 'objective not met';
    if (o.type === 'survive' && r.timeMs < o.seconds * 1000 - 200) return 'objective not met';
    if (o.type === 'boss' && r.timeMs < o.hp * 2000) return 'objective not met';
    // the score must at least include the heart bonus of a survivor
    if (r.score < POINTS.heart) return 'score too low for a win';
  }
  return null;
}

/** The stars the server awards, whatever the client claimed. */
export const serverStars = (level: LevelDef, r: RunResult): number => starsFor(level, r.score, r.won);

// ------------------------------------------------------------------ display names

const BLOCKED = [
  'fuck', 'shit', 'cunt', 'bitch', 'nigg', 'nigga', 'fag', 'faggot', 'retard', 'whore', 'slut', 'pussy', 'penis',
  'vagina', 'nazi', 'hitler', 'porn', 'asshole', 'bastard', 'wank', 'twat', 'kike', 'chink', 'tranny',
  'admin', 'moderator', 'official', 'anthropic', 'claude',
];
// Only as whole words (they hide inside harmless words like "grape" or "spicy").
const BLOCKED_WORDS = ['rape', 'spic', 'sex', 'dick', 'cock', 'dicks', 'kkk', 'ass', 'tit', 'tits', 'cum', 'hoe'];

function normalize(s: string): string {
  return leet(s).replace(/(.)\1+/g, '$1');
}

function leet(s: string): string {
  return s
    .toLowerCase()
    .replace(/[0@]/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5|\$/g, 's')
    .replace(/7/g, 't')
    .replace(/[^a-z]/g, '');
}

export function checkName(raw: string): { ok: true; name: string } | { ok: false; error: string } {
  const name = raw.replace(/\s+/g, ' ').trim();
  if (name.length < 3 || name.length > 16) return { ok: false, error: 'Names are 3 to 16 characters.' };
  if (!/^[A-Za-z0-9 _-]+$/.test(name)) return { ok: false, error: 'Use letters, numbers, spaces, - or _ only.' };
  const n = normalize(name);
  const squashed = name.toLowerCase().replace(/[^a-z]/g, '');
  const words = name.toLowerCase().split(/[\s_-]+/).map(leet);
  if (BLOCKED.some((w) => n.includes(normalize(w)) || squashed.includes(w)) || words.some((w) => BLOCKED_WORDS.includes(w)))
    return { ok: false, error: 'Please pick a different name.' };
  return { ok: true, name };
}

export function defaultName(uid: string): string {
  let h = 0;
  for (let i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0;
  const adj = ['Swift', 'Sly', 'Brave', 'Hungry', 'Sneaky', 'Mighty', 'Lucky', 'Wild', 'Royal', 'Cosmic', 'Shadow', 'Golden'];
  return `${adj[h % adj.length]}Snake${String(h % 10000).padStart(4, '0')}`;
}
