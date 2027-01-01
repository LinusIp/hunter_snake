/**
 * A simple autopilot. Tests use it to prove every level can be won; the title screen uses it for the
 * attract-mode demo. It path-finds to the current goal and avoids walls, its own body, hunters and
 * lit lasers, and falls back to the move with the most room when no path is safe.
 */
import { ARROW_DIR, DELTA, DIRS, OPPOSITE, fromIdx, idx, inBounds, walkable } from './board.ts';
import { insideArena, laserOn, powerActive, pushDirection, tileAt, update, type GameState } from './engine.ts';
import { SIZE, type Dir, type Vec } from './types.ts';

function blockedSet(s: GameState, avoidFoes: boolean): Uint8Array {
  const b = new Uint8Array(SIZE * SIZE);
  // body except the tail end (it moves away)
  s.snake.slice(0, -1).forEach((p) => (b[idx(p.x, p.z)] = 1));
  const raging = powerActive(s, 'rage');
  const soonLaser = s.level.laser ? laserOn(s, s.time + s.stepMs) || laserOn(s, s.time) : true;
  for (let i = 0; i < SIZE * SIZE; i++) {
    const p = fromIdx(i);
    const t = s.tiles[i];
    if (!insideArena(s, p) || !walkable(t as never, s.gatesOpen)) b[i] = 1;
    if (s.nextShrinkAt - s.time < 3000 && Math.max(Math.abs(p.x), Math.abs(p.z)) >= s.radius) b[i] = 1;
    if (t === 'laser' && soonLaser) b[i] = 1;
  }
  if (avoidFoes) {
    for (const e of s.enemies) {
      if (e.kind === 'villager') continue;
      if (raging && e.kind !== 'boss') continue;
      if (raging && e.kind === 'boss') continue;
      b[idx(e.pos.x, e.pos.z)] = 1;
      if (e.kind !== 'knight') {
        for (const d of DIRS) {
          const q = { x: e.pos.x + DELTA[d].x, z: e.pos.z + DELTA[d].z };
          if (inBounds(q.x, q.z)) b[idx(q.x, q.z)] = 1;
        }
      }
    }
  }
  return b;
}

/** Where the head ends up after stepping from `p` in direction `d` (portals applied). */
function stepFrom(s: GameState, p: Vec, d: Dir): Vec | null {
  const q = { x: p.x + DELTA[d].x, z: p.z + DELTA[d].z };
  if (!inBounds(q.x, q.z)) return null;
  const partner = s.portals.get(idx(q.x, q.z));
  return partner !== undefined ? fromIdx(partner) : q;
}

function firstMoves(s: GameState): Dir[] {
  const head = s.snake[0] as Vec;
  const t = tileAt(s, head);
  if (t === 'ice') return [s.dir];
  return DIRS.filter((d) => d !== OPPOSITE[s.dir]);
}

/** BFS over cells; returns the first direction of a shortest path to any goal. */
function pathTo(s: GameState, goals: Vec[], blocked: Uint8Array): Dir | null {
  if (!goals.length) return null;
  const goalSet = new Set(goals.map((g) => idx(g.x, g.z)));
  const head = s.snake[0] as Vec;
  const first = new Int8Array(SIZE * SIZE).fill(-1);
  const queue: number[] = [];
  for (const d of firstMoves(s)) {
    const q = stepFrom(s, head, d);
    if (!q) continue;
    const qi = idx(q.x, q.z);
    const via = { x: head.x + DELTA[d].x, z: head.z + DELTA[d].z };
    if (blocked[qi] || blocked[idx(via.x, via.z)]) continue;
    if (first[qi] !== -1) continue;
    first[qi] = DIRS.indexOf(d);
    queue.push(qi);
  }
  while (queue.length) {
    const i = queue.shift() as number;
    if (goalSet.has(i)) return DIRS[first[i] as number] as Dir;
    const p = fromIdx(i);
    const forced = ARROW_DIR[s.tiles[i] as never] as Dir | undefined;
    const dirs = forced ? [forced] : DIRS;
    for (const d of dirs) {
      const q = stepFrom(s, p, d);
      if (!q) continue;
      const qi = idx(q.x, q.z);
      const via = { x: p.x + DELTA[d].x, z: p.z + DELTA[d].z };
      if (blocked[qi] || blocked[idx(via.x, via.z)] || first[qi] !== -1) continue;
      first[qi] = first[i] as number;
      queue.push(qi);
    }
  }
  return null;
}

function roomAfter(s: GameState, d: Dir, blocked: Uint8Array): number {
  const head = s.snake[0] as Vec;
  const q = stepFrom(s, head, d);
  if (!q) return -1;
  const via = { x: head.x + DELTA[d].x, z: head.z + DELTA[d].z };
  if (blocked[idx(q.x, q.z)] || blocked[idx(via.x, via.z)]) return -1;
  const seen = new Uint8Array(SIZE * SIZE);
  const stack = [idx(q.x, q.z)];
  seen[stack[0] as number] = 1;
  let n = 0;
  while (stack.length && n < 200) {
    const i = stack.pop() as number;
    n++;
    const p = fromIdx(i);
    for (const dd of DIRS) {
      const r = { x: p.x + DELTA[dd].x, z: p.z + DELTA[dd].z };
      if (!inBounds(r.x, r.z)) continue;
      const ri = idx(r.x, r.z);
      if (seen[ri] || blocked[ri]) continue;
      seen[ri] = 1;
      stack.push(ri);
    }
  }
  return n;
}

function goalsFor(s: GameState): Vec[] {
  const o = s.level.objective;
  const castles = s.pickups.filter((p) => p.kind === 'castle').map((p) => p.pos);
  const powers = s.pickups.filter((p) => p.kind === 'power').map((p) => p.pos);
  const keys = s.pickups.filter((p) => p.kind === 'key').map((p) => p.pos);
  const gems = s.pickups.filter((p) => p.kind === 'gem').map((p) => p.pos);
  const villagers = s.enemies.filter((e) => e.kind === 'villager').map((e) => e.pos);
  const boss = s.enemies.find((e) => e.kind === 'boss');
  if (o.type === 'boss' && boss) {
    if (powerActive(s, 'rage') && !(boss.stunnedUntil && boss.stunnedUntil > s.time)) return [boss.pos];
    const rage = s.pickups.filter((p) => p.kind === 'power' && p.power === 'rage').map((p) => p.pos);
    if (rage.length) return rage;
    return s.snake.length < 8 ? castles : [];
  }
  if (o.type === 'gems') return keys.length && !s.gatesOpen ? keys : gems.length ? gems : castles;
  if (o.type === 'hunt') return villagers.length ? villagers : castles;
  if (o.type === 'survive') return s.snake.length < 6 ? castles : powers;
  if (powers.length && s.snake.length < 12) return [...castles, ...powers];
  return castles;
}

/** Decide and queue the next direction. Call once per snake step. */
export function botDecide(s: GameState): void {
  if (s.queue.length) return;
  const goals = goalsFor(s);
  const strict = blockedSet(s, true);
  let d = pathTo(s, goals, strict);
  const need = Math.min(s.snake.length + 2, 40);
  if (d && roomAfter(s, d, strict) < need) d = null;
  if (!d) {
    // take the roomiest safe move
    const loose = blockedSet(s, false);
    let best: Dir | null = null;
    let bestRoom = -1;
    for (const c of firstMoves(s)) {
      const room = Math.max(roomAfter(s, c, strict), roomAfter(s, c, loose) - 50);
      if (room > bestRoom) {
        bestRoom = room;
        best = c;
      }
    }
    d = best;
  }
  if (d && d !== s.dir) pushDirection(s, d);
}

/** Play a level to the end with the bot. Returns the final state. */
export function autoplay(s: GameState, maxMs = 240_000): GameState {
  while (s.status === 'playing' && s.time < maxMs) {
    botDecide(s);
    const dt = Math.max(1, s.nextStepAt - s.time);
    update(s, dt);
  }
  return s;
}

