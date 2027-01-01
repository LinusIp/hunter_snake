import { GRID, SIZE, type Dir, type Tile, type Vec } from './types.ts';

/**
 * Level maps are 17 rows of 17 characters, row 0 is the far edge (z = -8), column 0 is x = -8.
 *
 *   .  floor          #  wall            X  pit (falls = death)
 *   ~  ice (no turning while on it)      L  laser (hurts while switched on)
 *   G  gate (wall until every key is taken)
 *   ^ v < >  arrow tiles: the snake is turned that way
 *   1 2 3 4  portals, each digit appears exactly twice
 *   k  key    g  gem    S  snake start (head; the body trails below it)
 */
export interface ParsedMap {
  tiles: Tile[];
  portals: Map<number, number>;
  keys: Vec[];
  gems: Vec[];
  start: Vec;
}

export const idx = (x: number, z: number): number => (z + GRID) * SIZE + (x + GRID);
export const fromIdx = (i: number): Vec => ({ x: (i % SIZE) - GRID, z: Math.floor(i / SIZE) - GRID });
export const inBounds = (x: number, z: number): boolean => x >= -GRID && x <= GRID && z >= -GRID && z <= GRID;

const CHAR_TILE: Record<string, Tile> = {
  '.': 'floor', '#': 'wall', X: 'pit', '~': 'ice', L: 'laser', G: 'gate',
  '^': 'arrowU', v: 'arrowD', '<': 'arrowL', '>': 'arrowR',
  k: 'floor', g: 'floor', S: 'floor',
  '1': 'portal', '2': 'portal', '3': 'portal', '4': 'portal',
};

export function parseMap(map?: string[]): ParsedMap {
  const tiles: Tile[] = new Array(SIZE * SIZE).fill('floor');
  const portals = new Map<number, number>();
  const keys: Vec[] = [];
  const gems: Vec[] = [];
  let start: Vec = { x: 0, z: 0 };
  if (!map) return { tiles, portals, keys, gems, start };
  if (map.length !== SIZE) throw new Error(`map must have ${SIZE} rows, has ${map.length}`);
  const portalSeen = new Map<string, number>();
  map.forEach((row, r) => {
    if (row.length !== SIZE) throw new Error(`map row ${r} must have ${SIZE} chars: "${row}"`);
    for (let c = 0; c < SIZE; c++) {
      const ch = row[c] as string;
      const tile = CHAR_TILE[ch];
      if (!tile) throw new Error(`unknown map char "${ch}" at ${r},${c}`);
      const x = c - GRID;
      const z = r - GRID;
      const i = idx(x, z);
      tiles[i] = tile;
      if (ch === 'k') keys.push({ x, z });
      if (ch === 'g') gems.push({ x, z });
      if (ch === 'S') start = { x, z };
      if (tile === 'portal') {
        const other = portalSeen.get(ch);
        if (other === undefined) portalSeen.set(ch, i);
        else {
          portals.set(i, other);
          portals.set(other, i);
          portalSeen.delete(ch);
        }
      }
    }
  });
  if (portalSeen.size) throw new Error('unpaired portal ' + [...portalSeen.keys()].join(','));
  return { tiles, portals, keys, gems, start };
}

export const DIRS: Dir[] = ['UP', 'RIGHT', 'DOWN', 'LEFT'];
export const DELTA: Record<Dir, Vec> = { UP: { x: 0, z: -1 }, DOWN: { x: 0, z: 1 }, LEFT: { x: -1, z: 0 }, RIGHT: { x: 1, z: 0 } };
export const OPPOSITE: Record<Dir, Dir> = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };
export const ARROW_DIR: Partial<Record<Tile, Dir>> = { arrowU: 'UP', arrowD: 'DOWN', arrowL: 'LEFT', arrowR: 'RIGHT' };
export const rotateLeft = (d: Dir): Dir => DIRS[(DIRS.indexOf(d) + 3) % 4] as Dir;
export const rotateRight = (d: Dir): Dir => DIRS[(DIRS.indexOf(d) + 1) % 4] as Dir;
export const manhattan = (a: Vec, b: Vec): number => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
export const same = (a: Vec, b: Vec): boolean => a.x === b.x && a.z === b.z;

/** Cells the snake can stand on (ignoring moving things). */
export function walkable(tile: Tile, gatesOpen: boolean): boolean {
  if (tile === 'wall' || tile === 'pit') return false;
  if (tile === 'gate') return gatesOpen;
  return true;
}

/**
 * Cells reachable from `from` over static tiles, following arrows and portals the way the snake does.
 * Returns a boolean array over all cells.
 */
export function reachable(tiles: Tile[], portals: Map<number, number>, from: Vec, gatesOpen: boolean, radius = GRID): boolean[] {
  const seen = new Array<boolean>(SIZE * SIZE).fill(false);
  const ok = (x: number, z: number) => inBounds(x, z) && Math.max(Math.abs(x), Math.abs(z)) <= radius && walkable(tiles[idx(x, z)] as Tile, gatesOpen);
  const queue: number[] = [];
  const start = idx(from.x, from.z);
  seen[start] = true;
  queue.push(start);
  while (queue.length) {
    const i = queue.shift() as number;
    const p = fromIdx(i);
    const tile = tiles[i] as Tile;
    const forced = ARROW_DIR[tile];
    const dirs = forced ? [forced] : DIRS;
    for (const d of dirs) {
      let nx = p.x + DELTA[d].x;
      let nz = p.z + DELTA[d].z;
      if (!ok(nx, nz)) continue;
      let ni = idx(nx, nz);
      if (!seen[ni]) {
        seen[ni] = true;
        queue.push(ni);
      }
      const partner = portals.get(ni);
      if (partner !== undefined) {
        // stepping on a portal lands on its partner
        ni = partner;
        const q = fromIdx(ni);
        nx = q.x;
        nz = q.z;
        if (!seen[ni]) {
          seen[ni] = true;
          queue.push(ni);
        }
      }
    }
  }
  return seen;
}
