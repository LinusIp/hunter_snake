/**
 * The daily challenge: one level a day, the same for everyone, made from the date. Abilities are off and the random
 * seed is fixed, so the leaderboard compares like with like.
 */
import { completeLevel, levelById, WORLDS, type RawLevel } from './levels.ts';
import { generateMap, type GenOptions, type Style } from './mapgen.ts';
import { Rng } from './rng.ts';
import type { LevelDef, Objective, PowerKind } from './types.ts';

export const CHALLENGE_ID = 100_000;
const DAY = 86_400_000;
const EPOCH = Date.UTC(2027, 0, 1);

export const isChallenge = (levelId: number): boolean => levelId >= CHALLENGE_ID;
export const challengeDay = (levelId: number): string => new Date(EPOCH + (levelId - CHALLENGE_ID) * DAY).toISOString().slice(0, 10);
export const challengeIdFor = (day: string): number => CHALLENGE_ID + Math.round((Date.parse(day + 'T00:00:00Z') - EPOCH) / DAY);
/** Today's challenge (UTC). */
export const challengeIdAt = (now: number): number => challengeIdFor(new Date(now).toISOString().slice(0, 10));

const FIRST = ['Amber', 'Crooked', 'Silent', 'Lucky', 'Hidden', 'Roaring', 'Sunken', 'Golden', 'Restless', 'Frosted', 'Painted', 'Hollow', 'Winding', 'Copper'];
const SECOND = ['Maze', 'Market', 'Garden', 'Crossing', 'Hunt', 'Yard', 'Gauntlet', 'Courtyard', 'Passage', 'Feast', 'Ruins', 'Harvest', 'Steps', 'Circuit'];
const STYLES: Style[] = ['pillars', 'rooms', 'ring', 'notches', 'arms', 'lanes', 'zigzag'];
/** Each day has one twist, which also keeps every map different. */
const TWISTS: Partial<GenOptions>[] = [{ portals: 2 }, { ice: 2 }, { arrows: 3 }, { portals: 1, ice: 1 }, { portals: 3 }];

const cache = new Map<number, LevelDef>();

export function challengeLevel(levelId: number): LevelDef | undefined {
  if (!Number.isInteger(levelId) || levelId < CHALLENGE_ID || levelId > CHALLENGE_ID + 36_500) return undefined;
  const hit = cache.get(levelId);
  if (hit) return hit;
  const n = levelId - CHALLENGE_ID;
  const seed = (n + 1) * 104_729 + 7;
  const rng = new Rng(seed);
  rng.next();
  // worlds take turns; the rest is drawn from the date
  const world = WORLDS[(n * 4 + 2) % WORLDS.length]!;
  const objective: Objective = n % 3 === 1 ? { type: 'hunt', count: rng.int(6, 9) } : { type: 'castles', count: rng.int(9, 13) };
  const style = rng.pick(STYLES);
  const powers: PowerKind[] = rng.pick([['speed', 'magnet'], ['shield', 'slow'], ['rage', 'magnet'], ['speed', 'shield', 'rage']] as PowerKind[][]);
  // the twist can fail to fit a map; try again until it does, or days would repeat
  const twist = rng.pick(TWISTS);
  let map = generateMap(seed, { style, density: 0.5, ...twist });
  for (let k = 1; k < 20 && !/[~^v<>1]/.test(map.join('')); k++) map = generateMap(seed + k * 31, { style, density: 0.5, ...twist });
  const raw: RawLevel = {
    id: levelId, world: world.id, index: 0,
    name: `${FIRST[(n * 5 + 3) % FIRST.length]} ${SECOND[(n * 3 + Math.floor(n / 14)) % SECOND.length]}`,
    theme: world.theme, icon: world.icon, objective,
    map,
    knights: rng.int(1, 3), villagers: objective.type === 'hunt' ? 4 : 1, ghosts: world.id === 7 ? 1 : 0, chasers: 0, guards: [],
    speed: { start: 250, step: 10, min: 90 }, enemyMoveMs: 1150,
    powerups: powers, powerupEveryMs: 9000,
    tip: 'One challenge for everyone today. No powers: just you and the board.',
    boss_level: false, seed,
  };
  const level = completeLevel(raw);
  cache.set(levelId, level);
  return level;
}

/** Any playable level: one of the 110, or a daily challenge. */
export const findLevel = (id: number): LevelDef | undefined => (isChallenge(id) ? challengeLevel(id) : levelById(id));
