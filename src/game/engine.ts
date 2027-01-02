/**
 * The game simulation. Pure TypeScript, no DOM, no three.js: the renderer reads the state, the UI
 * feeds inputs, and tests drive it with a bot. Time is in milliseconds since the level started.
 * Everything random comes from the level's seeded Rng, so a level plays out the same for the same inputs.
 */
import { Rng } from './rng.ts';
import {
  ARROW_DIR, DELTA, DIRS, OPPOSITE, idx, fromIdx, inBounds, manhattan, parseMap, reachable, same, walkable,
} from './board.ts';
import {
  GRID, SIZE, type Dir, type Enemy, type EnemyKind, type GameEvent, type LevelDef, type Pickup, type PowerKind,
  type Status, type Tile, type Vec,
} from './types.ts';

export const MAX_HEALTH = 3;
export const INVINCIBLE_MS = 1200;
export const COMBO_WINDOW_MS = 4000;
export const MAX_COMBO = 5;
export const POWER_MS: Record<PowerKind, number> = { speed: 6000, shield: 0, magnet: 8000, slow: 6000, rage: 6000 };
export const POWER_LIFETIME_MS = 9000;
export const RESPAWN_MS = 9000;

export const POINTS = { castle: 100, villager: 150, gem: 60, key: 80, foe: 200, bossHit: 500, heart: 200, second: 10 };

export interface GameState {
  level: LevelDef;
  rng: Rng;
  time: number;
  tiles: Tile[];
  portals: Map<number, number>;
  gatesOpen: boolean;
  keysLeft: number;
  gemsLeft: number;
  gemsTotal: number;
  snake: Vec[];
  prevSnake: Vec[];
  /** Segment indices that jumped through a portal on the last step (don't interpolate them). */
  teleported: boolean;
  dir: Dir;
  queue: Dir[];
  stepMs: number;
  lastStepAt: number;
  nextStepAt: number;
  health: number;
  invUntil: number;
  score: number;
  combo: number;
  maxCombo: number;
  comboUntil: number;
  castles: number;
  hunted: number;
  foes: number;
  hitsTaken: number;
  bossHp: number;
  enemies: Enemy[];
  respawns: { kind: EnemyKind; at: number }[];
  pickups: Pickup[];
  power: { speed: number; magnet: number; slow: number; rage: number; shield: boolean };
  nextPowerAt: number;
  radius: number;
  nextShrinkAt: number;
  status: Status;
  cause: string;
  events: GameEvent[];
  steps: number;
  nextId: number;
  pendingGrowth: number;
  /** The story ability for this run (see src/story): one charge, used by the player. Null = none. */
  ability: AbilityKind | null;
  abilityCharges: number;
  abilitiesUsed: number;
  /** Wing Hop is armed until this time: the next crash into a wall or pit hops over it instead. */
  hopUntil: number;
}

/** Story abilities: each reuses a power-up effect, except the hop. */
export type AbilityKind = 'horn' | 'hiss' | 'hop' | 'fire' | 'roar';
export const HOP_ARM_MS = 3000;

// ---------------------------------------------------------------- setup

export function createGame(level: LevelDef, seedOverride?: number): GameState {
  const parsed = parseMap(level.map);
  const rng = new Rng(seedOverride ?? level.seed);
  const start = parsed.start;
  const snake = [start, { x: start.x, z: start.z + 1 }, { x: start.x, z: start.z + 2 }];
  const s: GameState = {
    level, rng, time: 0,
    tiles: parsed.tiles, portals: parsed.portals,
    gatesOpen: parsed.keys.length === 0,
    keysLeft: parsed.keys.length,
    gemsLeft: parsed.gems.length,
    gemsTotal: parsed.gems.length,
    snake, prevSnake: snake.map((p) => ({ ...p })), teleported: false,
    dir: 'UP', queue: [],
    stepMs: level.speed.start, lastStepAt: 0, nextStepAt: level.speed.start,
    health: MAX_HEALTH, invUntil: 0,
    score: 0, combo: 1, maxCombo: 1, comboUntil: 0,
    castles: 0, hunted: 0, foes: 0, hitsTaken: 0,
    bossHp: level.boss?.hp ?? 0,
    enemies: [], respawns: [], pickups: [],
    power: { speed: 0, magnet: 0, slow: 0, rage: 0, shield: false },
    nextPowerAt: level.powerups.length ? Math.min(level.powerupEveryMs, 5000) : Infinity,
    radius: GRID,
    nextShrinkAt: level.shrink ? level.shrink.everyMs : Infinity,
    status: 'playing', cause: '', events: [], steps: 0, nextId: 1, pendingGrowth: 0,
    ability: null, abilityCharges: 0, abilitiesUsed: 0, hopUntil: 0,
  };
  for (const k of parsed.keys) s.pickups.push({ id: s.nextId++, kind: 'key', pos: k });
  for (const g of parsed.gems) s.pickups.push({ id: s.nextId++, kind: 'gem', pos: g });
  spawnCastle(s);
  for (let i = 0; i < level.knights; i++) spawnEnemy(s, 'knight');
  for (let i = 0; i < level.villagers; i++) spawnEnemy(s, 'villager');
  for (let i = 0; i < level.ghosts; i++) spawnEnemy(s, 'ghost');
  for (let i = 0; i < level.chasers; i++) spawnEnemy(s, 'chaser');
  for (const route of level.guards) spawnGuard(s, route);
  if (level.boss) spawnEnemy(s, 'boss');
  return s;
}

// ---------------------------------------------------------------- queries

export const tileAt = (s: GameState, p: Vec): Tile => (inBounds(p.x, p.z) ? (s.tiles[idx(p.x, p.z)] as Tile) : 'wall');
export const insideArena = (s: GameState, p: Vec): boolean => Math.max(Math.abs(p.x), Math.abs(p.z)) <= s.radius;
export const laserOn = (s: GameState, t = s.time): boolean => {
  const l = s.level.laser;
  if (!l) return true;
  return t % (l.onMs + l.offMs) < l.onMs;
};
export const isInvincible = (s: GameState): boolean => s.time < s.invUntil;
export const powerActive = (s: GameState, p: Exclude<PowerKind, 'shield'>): boolean => s.time < s.power[p];

function solidForSnake(s: GameState, p: Vec): boolean {
  if (!inBounds(p.x, p.z) || !insideArena(s, p)) return true;
  return !walkable(tileAt(s, p), s.gatesOpen);
}

function occupiedBy(s: GameState, p: Vec): 'snake' | 'enemy' | 'pickup' | null {
  if (s.snake.some((q) => same(q, p))) return 'snake';
  if (s.enemies.some((e) => same(e.pos, p))) return 'enemy';
  if (s.pickups.some((q) => same(q.pos, p))) return 'pickup';
  return null;
}

/** A random free cell the snake can reach, preferring cells at least `minDist` from the head. */
function freeReachableCell(s: GameState, minDist: number, requireReach = true): Vec | null {
  const head = s.snake[0] as Vec;
  const reach = requireReach ? reachable(s.tiles, s.portals, head, s.gatesOpen, s.radius) : null;
  const candidates: Vec[] = [];
  const fallback: Vec[] = [];
  for (let i = 0; i < SIZE * SIZE; i++) {
    const p = fromIdx(i);
    if (reach && !reach[i]) continue;
    if (solidForSnake(s, p)) continue;
    const t = s.tiles[i] as Tile;
    if (t !== 'floor' && t !== 'ice') continue; // keep special tiles clear of items
    if (occupiedBy(s, p)) continue;
    if (manhattan(p, head) >= minDist) candidates.push(p);
    else fallback.push(p);
  }
  const pool = candidates.length ? candidates : fallback;
  return pool.length ? s.rng.pick(pool) : null;
}

function spawnCastle(s: GameState): void {
  const p = freeReachableCell(s, 4);
  if (p) s.pickups.push({ id: s.nextId++, kind: 'castle', pos: p });
}

function spawnEnemy(s: GameState, kind: EnemyKind): void {
  const reach = kind === 'villager' || kind === 'boss' || kind === 'chaser';
  const p = freeReachableCell(s, kind === 'boss' ? 7 : 5, reach);
  if (!p) return;
  const interval = enemyInterval(s, kind);
  s.enemies.push({
    id: s.nextId++, kind, pos: p, prev: { ...p }, facing: 'DOWN',
    nextMoveAt: s.time + interval + s.rng.int(0, 400),
    hp: kind === 'boss' ? s.level.boss?.hp : undefined,
  });
}

/** Expand guard waypoints into a cell path, walking straight lines between them. */
function expandRoute(points: Vec[]): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i] as Vec;
    const b = points[i + 1];
    out.push({ ...a });
    if (!b) break;
    let { x, z } = a;
    while (x !== b.x || z !== b.z) {
      if (x !== b.x) x += Math.sign(b.x - x);
      else z += Math.sign(b.z - z);
      if (x !== b.x || z !== b.z) out.push({ x, z });
    }
  }
  return out;
}

function spawnGuard(s: GameState, waypoints: Vec[]): void {
  const route = expandRoute(waypoints);
  const startPos = route[0];
  if (!startPos) return;
  s.enemies.push({
    id: s.nextId++, kind: 'guard', pos: { ...startPos }, prev: { ...startPos }, facing: 'DOWN',
    route, routeIdx: 0, routeDir: 1, nextMoveAt: s.time + enemyInterval(s, 'guard'),
  });
}

function enemyInterval(s: GameState, kind: EnemyKind): number {
  const base = s.level.enemyMoveMs;
  const k = { knight: 1, villager: 0.8, guard: 0.6, ghost: 1.5, chaser: 1.15, boss: 1 }[kind];
  let ms = kind === 'boss' ? (s.level.boss?.speedMs ?? base) : base * k;
  if (powerActive(s, 'slow')) ms *= 2;
  return Math.round(ms);
}

// ---------------------------------------------------------------- input

/** Queue an absolute direction. Reversal is ignored. */
export function pushDirection(s: GameState, d: Dir): void {
  const last = s.queue.length ? (s.queue[s.queue.length - 1] as Dir) : s.dir;
  if (d === last || d === OPPOSITE[last]) return;
  if (s.queue.length < 3) s.queue.push(d);
}

/** What the hole in the board is, land by land. */
function fallText(theme: string): string {
  if (theme === 'VOLCANO') return 'You fell into the lava!';
  if (theme === 'CANDY') return 'You fell into the chocolate!';
  return ['CRYSTAL', 'VALLEY', 'NIGHT', 'DESERT', 'FROZEN', 'JUNGLE', 'REEF'].includes(theme) ? 'You fell into deep water!' : 'You fell into the void!';
}

/** Queue a turn relative to the current heading. */
export function pushTurn(s: GameState, turn: 'left' | 'right'): void {
  const last = s.queue.length ? (s.queue[s.queue.length - 1] as Dir) : s.dir;
  const i = DIRS.indexOf(last);
  const d = DIRS[(i + (turn === 'left' ? 3 : 1)) % 4] as Dir;
  if (s.queue.length < 3) s.queue.push(d);
}

// ---------------------------------------------------------------- update loop

function emit(s: GameState, e: GameEvent): void {
  s.events.push(e);
}

/** Give this run a story ability with one charge (call before play starts). */
export function setAbility(s: GameState, a: AbilityKind | null, charges = 1): void {
  s.ability = a;
  s.abilityCharges = a ? charges : 0;
}

/** The player uses their ability. Returns false when there's no charge left (or the hop is already armed). */
export function useAbility(s: GameState): boolean {
  const a = s.ability;
  if (!a || s.abilityCharges <= 0 || s.status !== 'playing') return false;
  const head = s.snake[0] as Vec;
  if (a === 'hop') {
    // armed now, spent only when a hop happens
    if (s.time < s.hopUntil) return false;
    s.hopUntil = s.time + HOP_ARM_MS;
    emit(s, { t: 'ability', ability: a, pos: head });
    return true;
  }
  s.abilityCharges--;
  s.abilitiesUsed++;
  if (a === 'horn' || a === 'roar') s.power.shield = true;
  if (a === 'hiss' || a === 'roar') {
    s.power.slow = s.time + POWER_MS.slow;
    for (const e of s.enemies) e.nextMoveAt += enemyInterval(s, e.kind);
  }
  if (a === 'fire') s.power.rage = s.time + POWER_MS.rage;
  emit(s, { t: 'ability', ability: a, pos: head });
  return true;
}

export function drainEvents(s: GameState): GameEvent[] {
  const out = s.events;
  s.events = [];
  return out;
}

/** Advance the simulation by `dt` milliseconds. */
export function update(s: GameState, dt: number): void {
  const end = s.time + dt;
  let guard = 0;
  while (s.status === 'playing' && guard++ < 10000) {
    const nextEnemy = s.enemies.reduce((m, e) => Math.min(m, e.nextMoveAt), Infinity);
    const nextRespawn = s.respawns.reduce((m, r) => Math.min(m, r.at), Infinity);
    const next = Math.min(s.nextStepAt, nextEnemy, nextRespawn, s.nextPowerAt, s.nextShrinkAt, end);
    s.time = next;
    if (timeUp(s)) break;
    if (s.nextShrinkAt <= s.time) shrink(s);
    if (s.nextPowerAt <= s.time) spawnPower(s);
    for (const r of s.respawns.filter((r) => r.at <= s.time)) {
      s.respawns.splice(s.respawns.indexOf(r), 1);
      spawnEnemy(s, r.kind);
    }
    for (const e of [...s.enemies]) {
      if (s.status !== 'playing') break;
      if (e.nextMoveAt <= s.time && s.enemies.includes(e)) moveEnemy(s, e);
    }
    if (s.status === 'playing' && s.nextStepAt <= s.time) stepSnake(s);
    expirePickups(s);
    if (next >= end) break;
  }
  if (s.status === 'playing') s.time = end;
}

function timeUp(s: GameState): boolean {
  const obj = s.level.objective;
  if (obj.type === 'survive' && s.time >= obj.seconds * 1000) {
    win(s);
    return true;
  }
  if (s.level.timeLimit && s.time >= s.level.timeLimit * 1000) {
    lose(s, 'Out of time!');
    return true;
  }
  return false;
}

function expirePickups(s: GameState): void {
  for (let i = s.pickups.length - 1; i >= 0; i--) {
    const p = s.pickups[i] as Pickup;
    if (p.expiresAt !== undefined && p.expiresAt <= s.time) s.pickups.splice(i, 1);
  }
}

function spawnPower(s: GameState): void {
  s.nextPowerAt = s.time + s.level.powerupEveryMs;
  if (s.pickups.some((p) => p.kind === 'power')) return;
  const p = freeReachableCell(s, 3);
  if (!p) return;
  s.pickups.push({ id: s.nextId++, kind: 'power', power: s.rng.pick(s.level.powerups), pos: p, expiresAt: s.time + POWER_LIFETIME_MS });
}

function shrink(s: GameState): void {
  const sh = s.level.shrink;
  if (!sh) return;
  s.nextShrinkAt = s.time + sh.everyMs;
  if (s.radius <= sh.minRadius) {
    s.nextShrinkAt = Infinity;
    return;
  }
  s.radius--;
  emit(s, { t: 'shrink', radius: s.radius });
  // Things left outside are moved back in.
  for (const p of [...s.pickups]) {
    if (!insideArena(s, p.pos)) {
      s.pickups.splice(s.pickups.indexOf(p), 1);
      if (p.kind === 'castle') spawnCastle(s);
      else if (p.kind !== 'power') {
        const q = freeReachableCell(s, 2);
        if (q) s.pickups.push({ ...p, pos: q });
      }
    }
  }
  for (const e of [...s.enemies]) {
    if (!insideArena(s, e.pos)) {
      if (e.kind === 'guard') {
        s.enemies.splice(s.enemies.indexOf(e), 1);
        continue;
      }
      const q = freeReachableCell(s, 3, false);
      if (q) {
        e.pos = q;
        e.prev = { ...q };
      }
    }
  }
}

// ---------------------------------------------------------------- the snake

function stepSnake(s: GameState): void {
  const head = s.snake[0] as Vec;
  const onIce = tileAt(s, head) === 'ice';
  if (!onIce && s.queue.length) s.dir = s.queue.shift() as Dir;
  const d = DELTA[s.dir];
  let next: Vec = { x: head.x + d.x, z: head.z + d.z };
  s.teleported = false;

  s.prevSnake = s.snake.map((p) => ({ ...p }));
  s.steps++;
  s.lastStepAt = s.time;
  const interval = powerActive(s, 'speed') ? Math.round(s.stepMs * 0.65) : s.stepMs;
  s.nextStepAt = s.time + interval;

  if (solidForSnake(s, next) && s.time < s.hopUntil) {
    // Wing Hop: over one wall or pit, onto a safe square beyond
    const t = tileAt(s, next);
    const land = { x: next.x + d.x, z: next.z + d.z };
    const body = s.snake.slice(0, -1);
    if ((t === 'wall' || t === 'pit') && inBounds(next.x, next.z) && !solidForSnake(s, land) && !body.some((q) => same(q, land)) && !s.portals.has(idx(land.x, land.z))) {
      s.hopUntil = 0;
      s.abilityCharges = Math.max(0, s.abilityCharges - 1);
      s.abilitiesUsed++;
      emit(s, { t: 'ability', ability: 'hop', pos: next });
      next = land;
    }
  }
  if (solidForSnake(s, next)) {
    const t = tileAt(s, next);
    lose(s, t === 'pit' ? fallText(s.level.theme) : t === 'gate' ? 'The gate is locked. Find the keys!' : 'You crashed into a wall!');
    return;
  }
  const partner = s.portals.get(idx(next.x, next.z));
  if (partner !== undefined) {
    const to = fromIdx(partner);
    emit(s, { t: 'portal', from: next, to });
    next = to;
    s.teleported = true;
  }

  const willGrow = s.pendingGrowth > 0 || s.pickups.some((p) => p.kind === 'castle' && same(p.pos, next));
  const body = willGrow ? s.snake : s.snake.slice(0, -1);
  if (body.some((q) => same(q, next))) {
    lose(s, 'You bit your own tail!');
    return;
  }

  s.snake = [next, ...s.snake];
  if (s.pendingGrowth > 0) s.pendingGrowth--;
  else if (!willGrow) s.snake.pop();

  const tile = tileAt(s, next);
  const arrow = ARROW_DIR[tile];
  // an arrow turns the snake, but never straight back into its own neck
  if (arrow && arrow !== OPPOSITE[s.dir]) {
    s.dir = arrow;
    s.queue = [];
  }
  if (tile === 'laser' && laserOn(s)) hurt(s, next, 'laser');
  if (s.status !== 'playing') return;

  // enemies on the head cell
  const foe = s.enemies.find((e) => same(e.pos, next));
  if (foe) contact(s, foe);
  if (s.status !== 'playing') return;

  collectAt(s, next, true);
  if (powerActive(s, 'magnet')) {
    for (const p of [...s.pickups]) {
      if (p.kind !== 'key' && manhattan(p.pos, next) <= 2 && !same(p.pos, next)) collectAt(s, p.pos, false);
    }
  }
  checkWin(s);
}

function bumpCombo(s: GameState): number {
  s.combo = s.time <= s.comboUntil ? Math.min(MAX_COMBO, s.combo + 1) : 1;
  s.comboUntil = s.time + COMBO_WINDOW_MS;
  s.maxCombo = Math.max(s.maxCombo, s.combo);
  return s.combo;
}

function addPoints(s: GameState, base: number, combo: number): number {
  const pts = Math.round(base * combo * (powerActive(s, 'speed') ? 1.5 : 1));
  s.score += pts;
  return pts;
}

function collectAt(s: GameState, at: Vec, byHead: boolean): void {
  const i = s.pickups.findIndex((p) => same(p.pos, at));
  if (i < 0) return;
  const p = s.pickups[i] as Pickup;
  s.pickups.splice(i, 1);
  switch (p.kind) {
    case 'castle': {
      const combo = bumpCombo(s);
      const pts = addPoints(s, POINTS.castle, combo);
      s.castles++;
      if (!byHead) s.pendingGrowth++;
      s.stepMs = Math.max(s.level.speed.min, s.stepMs - s.level.speed.step);
      emit(s, { t: 'eat', pos: at, points: pts, combo });
      spawnCastle(s);
      break;
    }
    case 'gem': {
      const combo = bumpCombo(s);
      const pts = addPoints(s, POINTS.gem, combo);
      s.gemsLeft--;
      emit(s, { t: 'gem', pos: at, points: pts });
      break;
    }
    case 'key': {
      s.keysLeft--;
      addPoints(s, POINTS.key, 1);
      emit(s, { t: 'key', pos: at, left: s.keysLeft });
      if (s.keysLeft <= 0 && !s.gatesOpen) {
        s.gatesOpen = true;
        emit(s, { t: 'gates' });
      }
      break;
    }
    case 'power': {
      const power = p.power as PowerKind;
      if (power === 'shield') s.power.shield = true;
      else s.power[power] = s.time + POWER_MS[power];
      if (power === 'slow') for (const e of s.enemies) e.nextMoveAt += enemyInterval(s, e.kind);
      emit(s, { t: 'power', pos: at, power });
      break;
    }
  }
}

function hurt(s: GameState, at: Vec, cause: string): boolean {
  if (isInvincible(s)) return false;
  if (s.power.shield) {
    s.power.shield = false;
    s.invUntil = s.time + INVINCIBLE_MS;
    emit(s, { t: 'shield', pos: at });
    return false;
  }
  s.health--;
  s.hitsTaken++;
  s.invUntil = s.time + INVINCIBLE_MS;
  s.combo = 1;
  s.comboUntil = 0;
  emit(s, { t: 'hurt', pos: at, cause });
  if (s.health <= 0) lose(s, cause === 'laser' ? 'Zapped by a laser!' : 'The hunters have slain you!');
  return true;
}

/** The snake's head and an enemy meet (either one moved). */
function contact(s: GameState, e: Enemy): void {
  const at = { ...e.pos };
  if (e.kind === 'villager') {
    removeEnemy(s, e, true);
    const combo = bumpCombo(s);
    const pts = addPoints(s, POINTS.villager, combo);
    s.hunted++;
    s.pendingGrowth++;
    emit(s, { t: 'hunt', pos: at, points: pts, kind: e.kind });
    checkWin(s);
    return;
  }
  if (e.kind === 'boss') {
    if (e.stunnedUntil && e.stunnedUntil > s.time) return;
    if (powerActive(s, 'rage')) {
      s.bossHp = Math.max(0, s.bossHp - 1);
      e.hp = s.bossHp;
      s.power.rage = 0;
      addPoints(s, POINTS.bossHit, 1);
      emit(s, { t: 'bossHit', pos: at, hpLeft: s.bossHp });
      if (s.bossHp <= 0) {
        removeEnemy(s, e, false);
        checkWin(s);
        return;
      }
      e.stunnedUntil = s.time + 2500;
      const q = freeReachableCell(s, 7, false);
      if (q) {
        e.pos = q;
        e.prev = { ...q };
      }
      e.nextMoveAt = s.time + 2500;
      return;
    }
    hurt(s, at, e.kind);
    return;
  }
  // hostile foes
  if (powerActive(s, 'rage')) {
    removeEnemy(s, e, true);
    const combo = bumpCombo(s);
    const pts = addPoints(s, POINTS.foe, combo);
    s.foes++;
    emit(s, { t: 'hunt', pos: at, points: pts, kind: e.kind });
    return;
  }
  if (isInvincible(s)) return;
  const hit = hurt(s, at, e.kind);
  if (hit && e.kind !== 'guard') removeEnemy(s, e, true);
}

function removeEnemy(s: GameState, e: Enemy, respawn: boolean): void {
  const i = s.enemies.indexOf(e);
  if (i >= 0) s.enemies.splice(i, 1);
  if (respawn && e.kind !== 'guard' && e.kind !== 'boss' && (e.kind === 'villager' || s.level.world > 1)) s.respawns.push({ kind: e.kind, at: s.time + RESPAWN_MS });
}

function checkWin(s: GameState): void {
  if (s.status !== 'playing') return;
  const o = s.level.objective;
  const done =
    (o.type === 'castles' && s.castles >= o.count) ||
    (o.type === 'hunt' && s.hunted >= o.count) ||
    (o.type === 'gems' && s.gemsLeft <= 0) ||
    (o.type === 'boss' && s.bossHp <= 0);
  if (done) win(s);
}

function win(s: GameState): void {
  s.status = 'won';
  s.score += s.health * POINTS.heart;
  if (s.level.timeLimit) s.score += Math.max(0, Math.floor(s.level.timeLimit - s.time / 1000)) * POINTS.second;
  emit(s, { t: 'win' });
}

function lose(s: GameState, cause: string): void {
  s.status = 'lost';
  s.cause = cause;
  emit(s, { t: 'die', cause });
}

// ---------------------------------------------------------------- enemies

function enemyBlocked(s: GameState, e: Enemy, p: Vec): boolean {
  if (!inBounds(p.x, p.z) || !insideArena(s, p)) return true;
  const t = tileAt(s, p);
  if (e.kind === 'ghost') {
    if (t === 'pit') return true;
  } else if (!walkable(t, s.gatesOpen) || t === 'portal' || (t === 'laser' && e.kind !== 'boss')) return true;
  if (s.enemies.some((o) => o !== e && same(o.pos, p))) return true;
  if (s.pickups.some((q) => same(q.pos, p) && q.kind !== 'power')) return true;
  const head = s.snake[0] as Vec;
  if (s.snake.some((q) => same(q, p) && !same(q, head))) return true;
  return false;
}

const AGGRESSIVE: EnemyKind[] = ['guard', 'ghost', 'chaser', 'boss'];

function moveTo(s: GameState, e: Enemy, p: Vec): void {
  const head = s.snake[0] as Vec;
  if (same(p, head)) {
    if (AGGRESSIVE.includes(e.kind) || (e.kind === 'knight' && powerActive(s, 'rage'))) {
      // attack: the enemy steps onto the head
      e.prev = { ...e.pos };
      e.pos = { ...p };
      contact(s, e);
    }
    return;
  }
  const dx = p.x - e.pos.x;
  const dz = p.z - e.pos.z;
  if (dx || dz) e.facing = dx > 0 ? 'RIGHT' : dx < 0 ? 'LEFT' : dz > 0 ? 'DOWN' : 'UP';
  e.prev = { ...e.pos };
  e.pos = { ...p };
  e.movedAt = s.time;
}

/** Next cell on a shortest path from `from` toward `to`, avoiding blocked cells. */
function pathStep(s: GameState, e: Enemy, to: Vec): Vec | null {
  const start = idx(e.pos.x, e.pos.z);
  const goal = idx(to.x, to.z);
  const prev = new Int32Array(SIZE * SIZE).fill(-1);
  prev[start] = start;
  const queue = [start];
  while (queue.length) {
    const i = queue.shift() as number;
    if (i === goal) break;
    const p = fromIdx(i);
    for (const d of DIRS) {
      const q = { x: p.x + DELTA[d].x, z: p.z + DELTA[d].z };
      if (!inBounds(q.x, q.z)) continue;
      const qi = idx(q.x, q.z);
      if (prev[qi] !== -1) continue;
      if (qi !== goal && enemyBlocked(s, e, q)) continue;
      prev[qi] = i;
      queue.push(qi);
    }
  }
  if (prev[goal] === -1) return null;
  let cur = goal;
  while (prev[cur] !== start) cur = prev[cur] as number;
  return fromIdx(cur);
}

function moveEnemy(s: GameState, e: Enemy): void {
  e.nextMoveAt = s.time + enemyInterval(s, e.kind);
  if (e.stunnedUntil && e.stunnedUntil > s.time) return;
  const head = s.snake[0] as Vec;
  const neighbors = DIRS.map((d) => ({ x: e.pos.x + DELTA[d].x, z: e.pos.z + DELTA[d].z }));
  switch (e.kind) {
    case 'knight': {
      const opts = [...neighbors, { ...e.pos }];
      s.rng.shuffle(opts);
      const p = opts.find((q) => same(q, e.pos) || !enemyBlocked(s, e, q));
      e.prev = { ...e.pos };
      if (p && !same(p, e.pos)) moveTo(s, e, p);
      break;
    }
    case 'villager': {
      const opts = neighbors.filter((q) => !enemyBlocked(s, e, q) && !same(q, head));
      if (!opts.length) {
        e.prev = { ...e.pos };
        break;
      }
      // flee: prefer the cell farthest from the head, with a little panic
      opts.sort((a, b) => manhattan(b, head) - manhattan(a, head));
      const panic = s.rng.chance(0.25);
      const p = panic ? s.rng.pick(opts) : (opts[0] as Vec);
      if (manhattan(p, head) < manhattan(e.pos, head) && !panic && manhattan(e.pos, head) > 5) {
        e.prev = { ...e.pos };
        break; // far away: stay put
      }
      moveTo(s, e, p);
      break;
    }
    case 'guard': {
      const route = e.route ?? [];
      if (route.length < 2) break;
      let ni = (e.routeIdx ?? 0) + (e.routeDir ?? 1);
      if (ni >= route.length || ni < 0) {
        e.routeDir = (e.routeDir === 1 ? -1 : 1) as 1 | -1;
        ni = (e.routeIdx ?? 0) + e.routeDir;
      }
      const p = route[ni] as Vec;
      if (same(p, head) || !enemyBlocked(s, e, p)) {
        e.routeIdx = ni;
        moveTo(s, e, p);
      } else e.prev = { ...e.pos };
      break;
    }
    case 'ghost': {
      // drift toward the head through walls, with some wobble
      const opts = neighbors.filter((q) => same(q, head) || !enemyBlocked(s, e, q));
      if (!opts.length) break;
      opts.sort((a, b) => manhattan(a, head) - manhattan(b, head));
      const p = s.rng.chance(0.3) ? s.rng.pick(opts) : (opts[0] as Vec);
      moveTo(s, e, p);
      break;
    }
    case 'chaser':
    case 'boss': {
      if (powerActive(s, 'rage') && e.kind === 'chaser') {
        // run away while the snake is raging
        const opts = neighbors.filter((q) => !enemyBlocked(s, e, q) && !same(q, head));
        opts.sort((a, b) => manhattan(b, head) - manhattan(a, head));
        if (opts[0]) moveTo(s, e, opts[0]);
        break;
      }
      const p = pathStep(s, e, head);
      if (p) moveTo(s, e, p);
      else {
        const opts = neighbors.filter((q) => !enemyBlocked(s, e, q));
        if (opts.length) moveTo(s, e, s.rng.pick(opts));
      }
      break;
    }
  }
}

// ---------------------------------------------------------------- results

export interface LevelResult {
  levelId: number;
  won: boolean;
  score: number;
  timeMs: number;
  stars: number;
  castles: number;
  hunted: number;
  foes: number;
  gems: number;
  hitsTaken: number;
  maxCombo: number;
  steps: number;
  /** Story powers used (at most one a run). */
  abilities: number;
}

export function starsFor(level: LevelDef, score: number, won: boolean): number {
  if (!won) return 0;
  if (score >= level.stars[1]) return 3;
  if (score >= level.stars[0]) return 2;
  return 1;
}

export function resultOf(s: GameState): LevelResult {
  const won = s.status === 'won';
  return {
    levelId: s.level.id, won, score: s.score, timeMs: Math.round(s.time),
    stars: starsFor(s.level, s.score, won),
    castles: s.castles, hunted: s.hunted, foes: s.foes, gems: s.gemsTotal - s.gemsLeft,
    hitsTaken: s.hitsTaken, maxCombo: s.maxCombo, steps: s.steps, abilities: s.abilitiesUsed,
  };
}

/** Short text for the level's goal. */
export function objectiveText(level: LevelDef): string {
  const o = level.objective;
  switch (o.type) {
    case 'castles': return `Eat ${o.count} castles`;
    case 'hunt': return `Hunt ${o.count} villagers`;
    case 'gems': return 'Collect every gem';
    case 'survive': return `Survive ${o.seconds} seconds`;
    case 'boss': return `Defeat ${level.boss?.name ?? 'the boss'}`;
  }
}

export function objectiveProgress(s: GameState): { done: number; total: number } {
  const o = s.level.objective;
  switch (o.type) {
    case 'castles': return { done: s.castles, total: o.count };
    case 'hunt': return { done: s.hunted, total: o.count };
    case 'gems': return { done: s.gemsTotal - s.gemsLeft, total: s.gemsTotal };
    case 'survive': return { done: Math.min(o.seconds, Math.floor(s.time / 1000)), total: o.seconds };
    case 'boss': return { done: (s.level.boss?.hp ?? 0) - s.bossHp, total: s.level.boss?.hp ?? 0 };
  }
}
