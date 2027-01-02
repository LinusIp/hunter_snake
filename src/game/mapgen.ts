/**
 * Seeded map generator. Produces 17x17 maps (see board.ts for the legend) that are symmetric, keep the
 * start corridor clear, have no dead-end pockets, keep every open cell connected, and never point an
 * arrow into a wall. Levels use it with a style and a seed; a few levels use hand-drawn maps instead.
 */
import { Rng } from './rng.ts';
import { SIZE } from './types.ts';

export type Grid = string[][];
export type Style = 'open' | 'pillars' | 'rooms' | 'ring' | 'zigzag' | 'notches' | 'arms' | 'islands' | 'lanes' | 'vault' | 'spiral';

export interface GenOptions {
  style: Style;
  density?: number; // 0..1, how much wall
  portals?: number; // pairs
  ice?: number; // patches
  arrows?: number; // arrow runs
  lasers?: number; // laser lines
  gems?: number;
  keys?: number; // keys (needs vault style for gates)
  pits?: number; // pit holes (non-islands styles)
}

const C = 8; // centre row / column

export function emptyGrid(): Grid {
  return Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => '.'));
}

export const toStrings = (g: Grid): string[] => g.map((r) => r.join(''));
export const fromStrings = (rows: string[]): Grid => rows.map((r) => r.split(''));

/** Cells that must stay plain floor: the start corridor. */
function reserved(r: number, c: number): boolean {
  if (c === C && r >= 4 && r <= 11) return true;
  if (Math.abs(c - C) === 1 && r >= 6 && r <= 10) return true;
  return false;
}

function inside(r: number, c: number): boolean {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

/** Set a cell and its mirror images. */
function put(g: Grid, r: number, c: number, ch: string, sym: 'quad' | 'x' | 'rot' | 'none' = 'quad'): void {
  const cells: [number, number][] = [[r, c]];
  if (sym === 'quad') cells.push([r, SIZE - 1 - c], [SIZE - 1 - r, c], [SIZE - 1 - r, SIZE - 1 - c]);
  if (sym === 'x') cells.push([r, SIZE - 1 - c]);
  if (sym === 'rot') cells.push([SIZE - 1 - r, SIZE - 1 - c]);
  for (const [rr, cc] of cells) if (inside(rr, cc) && !reserved(rr, cc)) (g[rr] as string[])[cc] = ch;
}

const get = (g: Grid, r: number, c: number): string => (inside(r, c) ? ((g[r] as string[])[c] as string) : '#');
const solid = (ch: string): boolean => ch === '#' || ch === 'X';
const N4: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function rect(g: Grid, r0: number, c0: number, h: number, w: number, ch: string, sym: 'quad' | 'x' | 'rot' | 'none' = 'quad'): void {
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) put(g, r, c, ch, sym);
}

// ------------------------------------------------------------ styles

function stylePillars(g: Grid, rng: Rng, density: number): void {
  const n = 2 + Math.round(density * 5);
  for (let i = 0; i < n; i++) {
    const r = rng.int(1, 6);
    const c = rng.int(1, 6);
    const big = rng.chance(0.4);
    rect(g, r, c, big ? 2 : 1, big ? 2 : 1, '#');
  }
}

function styleRooms(g: Grid, rng: Rng): void {
  const a = rng.int(4, 5);
  for (let i = 1; i < SIZE - 1; i++) {
    put(g, a, i, '#', 'rot');
    put(g, i, a, '#', 'rot');
  }
  // doors
  const doors = [2, 6, 8, 10, 14];
  for (const d of doors) {
    if (rng.chance(0.7) || d === 8) {
      put(g, a, d, '.', 'quad');
      put(g, d, a, '.', 'quad');
      put(g, a, d + 1 < SIZE ? d + 1 : d, '.', 'quad');
    }
  }
}

function styleRing(g: Grid, rng: Rng): void {
  const rad = rng.int(4, 6);
  for (let i = C - rad; i <= C + rad; i++) {
    put(g, C - rad, i, '#', 'quad');
    put(g, i, C - rad, '#', 'quad');
  }
  // gaps in the middle of each side and near corners
  for (const d of [-1, 0, 1]) {
    put(g, C - rad, C + d, '.', 'quad');
    put(g, C + d, C - rad, '.', 'quad');
  }
  if (rng.chance(0.5)) {
    put(g, C - rad, C - rad, '.', 'quad');
  }
}

function styleZigzag(g: Grid, rng: Rng): void {
  const off = rng.int(0, 2);
  for (let k = 0; k < 4; k++) {
    const r = 2 + k + off;
    const c = 2 + k;
    put(g, r, c, '#', 'quad');
    put(g, r, c + 1, '#', 'quad');
  }
}

function styleNotches(g: Grid, rng: Rng): void {
  for (let i = 0; i < 3; i++) {
    const pos = rng.int(2, 6);
    const len = rng.int(2, 3);
    for (let k = 0; k < len; k++) {
      put(g, k, pos, '#', 'quad');
      put(g, pos, k, '#', 'quad');
    }
  }
}

function styleArms(g: Grid, rng: Rng): void {
  const len = rng.int(3, 4);
  const at = rng.int(3, 4);
  for (let k = 0; k < len; k++) {
    put(g, at, at + k, '#', 'quad');
    put(g, at + k, at, '#', 'quad');
  }
}

function styleSpiral(g: Grid): void {
  for (let i = 2; i <= 12; i++) put(g, 2, i, '#', 'rot');
  for (let i = 2; i <= 6; i++) put(g, i, 14, '#', 'rot');
  for (let i = 5; i <= 11; i++) put(g, 5, i, '#', 'none');
  for (let i = 5; i <= 11; i++) put(g, 11, i, '#', 'none');
}

function styleIslands(g: Grid, rng: Rng): void {
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) (g[r] as string[])[c] = 'X';
  // central island
  rect(g, 4, 5, 9, 7, '.', 'none');
  // four corner islands
  const s = rng.int(3, 4);
  rect(g, 0, 0, s, s, '.', 'quad');
  rect(g, 0, 7, 3, 3, '.', 'x');
  rect(g, 7, 0, 3, 3, '.', 'x');
  // bridges
  const b = rng.int(1, 2);
  for (let i = 0; i < SIZE; i++) {
    put(g, b, i, '.', 'rot');
    put(g, i, b, '.', 'rot');
  }
  for (let i = 0; i < SIZE; i++) {
    put(g, C, i, '.', 'none');
    put(g, i, C, '.', 'none');
  }
  // reserved corridor is floor
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (reserved(r, c)) (g[r] as string[])[c] = '.';
}

function styleLanes(g: Grid, rng: Rng): void {
  const rows = [3, 13];
  for (const r of rows) {
    for (let c = 1; c < SIZE - 1; c++) if (c < C - 2 || c > C + 2 || rng.chance(0.2)) put(g, r, c, '#', 'none');
  }
  for (let c = 4; c <= 12; c += 8) for (let r = 5; r <= 11; r++) if (r !== C) put(g, r, c, '#', 'none');
}

function styleVault(g: Grid): void {
  // a locked room in the top-left and bottom-right corners with gates
  for (const [r0, c0] of [[1, 1], [11, 11]] as const) {
    for (let i = 0; i < 5; i++) {
      put(g, r0 + i, c0, '#', 'none');
      put(g, r0 + i, c0 + 4, '#', 'none');
      put(g, r0, c0 + i, '#', 'none');
      put(g, r0 + 4, c0 + i, '#', 'none');
    }
    put(g, r0 + 2, c0 + (r0 === 1 ? 4 : 0), 'G', 'none');
    put(g, r0 + (r0 === 1 ? 4 : 0), c0 + 2, 'G', 'none');
  }
}

// ------------------------------------------------------------ overlays

function floorCells(g: Grid, filter: (r: number, c: number) => boolean = () => true): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (get(g, r, c) === '.' && !reserved(r, c) && filter(r, c)) out.push([r, c]);
  return out;
}

const openAround = (g: Grid, r: number, c: number): number => N4.filter(([dr, dc]) => !solid(get(g, r + dr, c + dc)) && get(g, r + dr, c + dc) !== 'G').length;

function addPortals(g: Grid, rng: Rng, pairs: number): void {
  for (let p = 0; p < pairs; p++) {
    const cells = floorCells(g, (r, c) => openAround(g, r, c) === 4 && Math.abs(r - C) + Math.abs(c - C) >= 4);
    if (cells.length < 2) return;
    const [r, c] = rng.pick(cells);
    const mr = SIZE - 1 - r;
    const mc = SIZE - 1 - c;
    if (get(g, mr, mc) !== '.' || reserved(mr, mc) || (mr === r && mc === c)) continue;
    (g[r] as string[])[c] = String(p + 1);
    (g[mr] as string[])[mc] = String(p + 1);
  }
}

function addIce(g: Grid, rng: Rng, patches: number): void {
  for (let i = 0; i < patches; i++) {
    const cells = floorCells(g);
    if (!cells.length) return;
    const [r, c] = rng.pick(cells);
    const h = rng.int(2, 3);
    const w = rng.int(2, 4);
    for (let rr = r; rr < r + h; rr++) for (let cc = c; cc < c + w; cc++) if (get(g, rr, cc) === '.' && !reserved(rr, cc)) (g[rr] as string[])[cc] = '~';
  }
}

const ARROWS: Record<string, [number, number]> = { '^': [-1, 0], v: [1, 0], '<': [0, -1], '>': [0, 1] };

function addArrows(g: Grid, rng: Rng, runs: number): void {
  for (let i = 0; i < runs; i++) {
    const ch = rng.pick(['^', 'v', '<', '>']);
    const [dr, dc] = ARROWS[ch] as [number, number];
    const cells = floorCells(g);
    if (!cells.length) return;
    const [r, c] = rng.pick(cells);
    const len = rng.int(2, 3);
    for (let k = 0; k < len; k++) {
      const rr = r + dr * k;
      const cc = c + dc * k;
      if (get(g, rr, cc) === '.' && !reserved(rr, cc)) (g[rr] as string[])[cc] = ch;
    }
  }
}

function addLasers(g: Grid, rng: Rng, lines: number): void {
  for (let i = 0; i < lines; i++) {
    const horizontal = rng.chance(0.5);
    const at = rng.pick([2, 3, 5, 11, 13, 14]);
    const from = rng.int(1, 6);
    const len = rng.int(3, 6);
    for (let k = 0; k < len; k++) {
      const r = horizontal ? at : from + k;
      const c = horizontal ? from + k : at;
      if (get(g, r, c) === '.' && !reserved(r, c)) (g[r] as string[])[c] = 'L';
      const mr = SIZE - 1 - r;
      const mc = SIZE - 1 - c;
      if (get(g, mr, mc) === '.' && !reserved(mr, mc)) (g[mr] as string[])[mc] = 'L';
    }
  }
}

function addPits(g: Grid, rng: Rng, holes: number): void {
  for (let i = 0; i < holes; i++) {
    const cells = floorCells(g, (r, c) => Math.abs(r - C) + Math.abs(c - C) >= 3);
    if (!cells.length) return;
    const [r, c] = rng.pick(cells);
    const big = rng.chance(0.5);
    rect(g, r, c, big ? 2 : 1, big ? 2 : 1, 'X', 'rot');
  }
}

function scatter(g: Grid, rng: Rng, ch: string, n: number, filter?: (r: number, c: number) => boolean): void {
  for (let i = 0; i < n; i++) {
    const cells = floorCells(g, filter);
    if (!cells.length) return;
    const [r, c] = rng.pick(cells);
    (g[r] as string[])[c] = ch;
  }
}

// ------------------------------------------------------------ repair & validation

/** Turn dead-end pockets (floor with 3+ solid sides) into walls, repeatedly. */
function fillDeadEnds(g: Grid): void {
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const ch = get(g, r, c);
        if (ch !== '.' || reserved(r, c)) continue;
        // the board edge counts as open-ish only if it's not surrounded
        const closed = N4.filter(([dr, dc]) => {
          const n = get(g, r + dr, c + dc);
          return solid(n) || (n === 'G');
        }).length;
        if (closed >= 3) {
          (g[r] as string[])[c] = get(g, r, c - 1) === 'X' || get(g, r - 1, c) === 'X' ? 'X' : '#';
          changed = true;
        }
      }
    }
  }
}

/** Arrows must lead somewhere walkable, not into walls, pits or loops. */
function fixArrows(g: Grid): void {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (!ARROWS[get(g, r, c)]) continue;
      let rr = r;
      let cc = c;
      let ok = false;
      for (let k = 0; k < 20; k++) {
        const d = ARROWS[get(g, rr, cc)];
        if (!d) {
          ok = !solid(get(g, rr, cc)) && get(g, rr, cc) !== 'G' && inside(rr, cc);
          break;
        }
        rr += d[0];
        cc += d[1];
        if (!inside(rr, cc)) break;
      }
      if (!ok) (g[r] as string[])[c] = '.';
    }
  }
}

/** A slide across ice must end on solid ground, never in a wall, a pit or off the board. */
function fixIce(g: Grid): void {
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (get(g, r, c) !== '~') continue;
        for (const [dr, dc] of N4) {
          let rr = r;
          let cc = c;
          while (get(g, rr, cc) === '~') {
            rr += dr;
            cc += dc;
          }
          const end = get(g, rr, cc);
          if (!inside(rr, cc) || solid(end) || end === 'G' || ARROWS[end] || end === 'L') {
            (g[r] as string[])[c] = '.';
            changed = true;
            break;
          }
        }
      }
    }
  }
}

/** Make every walkable cell reachable from the centre, by removing cells that are not. */
function keepConnected(g: Grid): void {
  const seen = new Set<number>();
  const q: [number, number][] = [[C, C]];
  seen.add(C * SIZE + C);
  const walk = (ch: string) => !solid(ch);
  while (q.length) {
    const [r, c] = q.shift() as [number, number];
    for (const [dr, dc] of N4) {
      const rr = r + dr;
      const cc = c + dc;
      if (!inside(rr, cc) || seen.has(rr * SIZE + cc)) continue;
      if (!walk(get(g, rr, cc))) continue;
      seen.add(rr * SIZE + cc);
      q.push([rr, cc]);
    }
  }
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (walk(get(g, r, c)) && !seen.has(r * SIZE + c)) (g[r] as string[])[c] = get(g, r, c) === '.' ? '#' : '#';
}

export function generateMap(seed: number, opts: GenOptions): string[] {
  const rng = new Rng(seed);
  const g = emptyGrid();
  const density = opts.density ?? 0.5;
  switch (opts.style) {
    case 'open': break;
    case 'pillars': stylePillars(g, rng, density); break;
    case 'rooms': styleRooms(g, rng); break;
    case 'ring': styleRing(g, rng); break;
    case 'zigzag': styleZigzag(g, rng); break;
    case 'notches': styleNotches(g, rng); break;
    case 'arms': styleArms(g, rng); break;
    case 'islands': styleIslands(g, rng); break;
    case 'lanes': styleLanes(g, rng); break;
    case 'vault': styleVault(g); break;
    case 'spiral': styleSpiral(g); break;
  }
  if (opts.pits) addPits(g, rng, opts.pits);
  fillDeadEnds(g);
  if (opts.ice) addIce(g, rng, opts.ice);
  if (opts.arrows) addArrows(g, rng, opts.arrows);
  if (opts.lasers) addLasers(g, rng, opts.lasers);
  if (opts.portals) addPortals(g, rng, opts.portals);
  fixArrows(g);
  keepConnected(g);
  fixIce(g);
  if (opts.keys) {
    // keys outside vaults
    scatter(g, rng, 'k', opts.keys, (r, c) => !(r >= 1 && r <= 5 && c >= 1 && c <= 5) && !(r >= 11 && r <= 15 && c >= 11 && c <= 15));
  }
  if (opts.gems) {
    const inVault = opts.style === 'vault';
    scatter(g, rng, 'g', opts.gems, inVault ? (r, c) => (r >= 2 && r <= 4 && c >= 2 && c <= 4) || (r >= 12 && r <= 14 && c >= 12 && c <= 14) : undefined);
  }
  return toStrings(g);
}

/** The same repairs for a hand-drawn board: no arrows into walls, no slides into trouble, nothing walled off. */
export function tidy(rows: string[]): string[] {
  const g = fromStrings(rows);
  fixArrows(g);
  keepConnected(g);
  fixIce(g);
  return toStrings(g);
}
