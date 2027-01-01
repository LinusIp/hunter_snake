// Core types shared by the engine, the renderer, the levels and the server.

export type Dir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
export interface Vec { x: number; z: number }

export const GRID = 8; // board spans -GRID..GRID on both axes (17 x 17 cells)
export const SIZE = GRID * 2 + 1;

export type ThemeId =
  | 'VALLEY' | 'NIGHT' | 'DESERT' | 'FROZEN' | 'VOLCANO'
  | 'JUNGLE' | 'REEF' | 'CRYSTAL' | 'CITY' | 'CANDY'
  | 'HAUNTED' | 'SKY' | 'NEON' | 'CLOCKWORK' | 'MOON';

/** Static tiles. Letters in a level map (see levels/format.ts). */
export type Tile =
  | 'floor' | 'wall' | 'pit' | 'ice' | 'laser' | 'gate'
  | 'arrowU' | 'arrowD' | 'arrowL' | 'arrowR'
  | 'portal';

export type PowerKind = 'speed' | 'shield' | 'magnet' | 'slow' | 'rage';

export type EnemyKind = 'knight' | 'villager' | 'guard' | 'ghost' | 'chaser' | 'boss';

export type Objective =
  | { type: 'castles'; count: number }
  | { type: 'hunt'; count: number }
  | { type: 'gems' }
  | { type: 'survive'; seconds: number }
  | { type: 'boss'; hp: number };

export interface LevelDef {
  id: number; // 1-based, global
  world: number; // 1-based
  index: number; // 1..10 within world
  name: string;
  theme: ThemeId;
  icon: string;
  objective: Objective;
  /** 17 strings of 17 chars. Omitted = open field. */
  map?: string[];
  knights: number;
  villagers: number;
  ghosts: number;
  chasers: number;
  /** Patrol routes for guards: each a list of waypoints walked back and forth. */
  guards: Vec[][];
  boss?: { name: string; hp: number; speedMs: number };
  speed: { start: number; step: number; min: number };
  enemyMoveMs: number;
  timeLimit?: number; // seconds
  powerups: PowerKind[];
  powerupEveryMs: number;
  shrink?: { everyMs: number; minRadius: number };
  fog?: number; // visibility radius in cells
  laser?: { onMs: number; offMs: number };
  /** Short explanation shown when the level introduces something. */
  tip?: string;
  boss_level?: boolean;
  seed: number;
  /** Score thresholds for 2 and 3 stars. */
  stars: [number, number];
  /** Upper bound on a believable score, used by the server. */
  maxScore: number;
  /** Lower bound on a believable clear time in ms, used by the server. */
  minTimeMs: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  pos: Vec;
  prev: Vec;
  facing: Dir;
  /** patrol state for guards */
  route?: Vec[];
  routeIdx?: number;
  routeDir?: 1 | -1;
  hp?: number;
  stunnedUntil?: number;
  nextMoveAt: number;
  movedAt?: number;
}

export interface Pickup {
  id: number;
  kind: 'castle' | 'gem' | 'key' | 'power';
  power?: PowerKind;
  pos: Vec;
  expiresAt?: number;
}

export type GameEvent =
  | { t: 'eat'; pos: Vec; points: number; combo: number }
  | { t: 'gem'; pos: Vec; points: number }
  | { t: 'key'; pos: Vec; left: number }
  | { t: 'gates' }
  | { t: 'hunt'; pos: Vec; points: number; kind: EnemyKind }
  | { t: 'hurt'; pos: Vec; cause: string }
  | { t: 'shield'; pos: Vec }
  | { t: 'power'; pos: Vec; power: PowerKind }
  | { t: 'portal'; from: Vec; to: Vec }
  | { t: 'bossHit'; pos: Vec; hpLeft: number }
  | { t: 'shrink'; radius: number }
  | { t: 'die'; cause: string }
  | { t: 'ability'; ability: 'horn' | 'hiss' | 'hop' | 'fire' | 'roar'; pos: Vec }
  | { t: 'win' };

export type Status = 'playing' | 'won' | 'lost';
