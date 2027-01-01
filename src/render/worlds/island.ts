/**
 * The floating island: the board's ring of rim tiles, the irregular land around it (terraces, a lake that spills off
 * the edge as a waterfall), the cliff under the edge and the rocky underside hanging in the void.
 */
import * as THREE from 'three';
import { GRID } from '../../game/types.ts';
import { hash, Kit, noise2, tone } from './kit.ts';
import type { WorldMood } from './mood.ts';

export type TileFn = (k: Kit, v: number) => void;
/** Neighbours of a wall cell that are walls too. */
export interface Nb { n: boolean; s: boolean; e: boolean; w: boolean }

export interface LandCell {
  x: number; z: number;
  /** top of the tile */
  top: number;
  /** cells from the board (1 = rim) */
  d: number;
  edge: boolean;
  water: boolean;
  used: boolean;
  /** a raised boulder block sits on it */
  raised: boolean;
}

export interface AnimSpec {
  pos: [number, number, number];
  /** fixed rotation of the pivot frame */
  rot?: [number, number, number];
  axis?: 'x' | 'y' | 'z';
  speed?: number;
  /** up-down float amplitude */
  bob?: number;
  draw: (k: Kit) => void;
  shadow?: boolean;
}

export interface LifeSpec {
  kind: 'bird' | 'butterfly' | 'fish' | 'bat' | 'wisp' | 'pigeon' | 'leaf' | 'spark';
  count: number;
  colors: string[];
  /** orbit radius range and height range */
  r: [number, number];
  y: [number, number];
  speed?: number;
}

export interface WorldCtx {
  k: Kit;
  far: Kit;
  r: () => number;
  mood: WorldMood;
  /** 0..1, 0 when restored */
  ruin: number;
  restored: boolean;
  low: boolean;
  cells: LandCell[];
  /** reserve a free land cell between minD and maxD cells from the board */
  take: (minD: number, maxD: number, o?: { size?: number; back?: boolean; water?: boolean }) => LandCell | null;
  /** seeded damage lottery: true if prop #i is damaged at the current damage level */
  hurt: (i: number) => boolean;
  anims: AnimSpec[];
  fires: THREE.Vector3[];
  smokes: THREE.Vector3[];
  lights: { pos: THREE.Vector3; color: string; intensity: number }[];
  lake: LakeInfo | null;
}

export interface LakeInfo {
  cells: LandCell[];
  level: number;
  lip: { x: number; z: number; dx: number; dz: number } | null;
}

export interface WorldStyle {
  /** board tile variants; `pick` chooses one per cell */
  tiles: TileFn[];
  pick: (x: number, z: number) => number;
  /** the variants that scorch when damaged, and the tint they take */
  scorch?: { tint: string; variants: number[] };
  /** rim and outer land */
  land: TileFn;
  /** an alternative tile for some outer cells (path, sand...) */
  land2?: TileFn;
  /** a boulder block placed on some rim / land cells */
  boulder: (k: Kit, v: number) => void;
  raised: number;
  cliff: [string, string];
  under: 'rock' | 'roots' | 'cloud' | 'girder' | 'crystal' | 'ring' | 'ice' | 'candy';
  reach: number;
  wobble: number;
  lake?: { deep: string; shallow: string; fall: string; bed: string; glow?: number; opacity?: number; dry?: string };
  /** a wall in a cell, ground at 0, nothing above ~1.05 */
  wall: (k: Kit, nb: Nb, v: number) => void;
  dress: (c: WorldCtx) => void;
  backdrop: (c: WorldCtx) => void;
  life: LifeSpec[];
  /** board tiles use glossy / metal material (otherwise clay) */
  tileMat?: 'clay' | 'gloss' | 'metal';
  /** floor overlay caustics strength (reef etc.) */
  caustics?: number;
  /** a built border on the rim ring (Clockwork's brass wall, Neon's rail...), drawn instead of boulders there */
  rimWall?: (k: Kit, o: { along: 'x' | 'z'; corner: boolean; post: boolean }, v: number) => void;
  /** light shafts from above (reef, caverns) */
  rays?: { color: string; count: number; strength?: number };
}

const SUPER = 6;
/** top of the land around the board (the board's tiles top out at -0.5) */
export const LAND = -0.2;

export function layoutIsland(st: WorldStyle, seed: number): { cells: LandCell[]; lake: LakeInfo | null } {
  const R = GRID + st.reach + 3;
  const cells: LandCell[] = [];
  const map = new Map<string, LandCell>();
  const key = (x: number, z: number) => `${x},${z}`;
  for (let z = -R; z <= R; z++)
    for (let x = -R; x <= R; x++) {
      const cheb = Math.max(Math.abs(x), Math.abs(z));
      if (cheb <= GRID) continue;
      const d = cheb - GRID;
      const sd = Math.pow(Math.pow(Math.abs(x), SUPER) + Math.pow(Math.abs(z), SUPER), 1 / SUPER) - GRID;
      const th = Math.atan2(z, x);
      const lim = st.reach + (noise2(Math.cos(th) * 2.2 + 5, Math.sin(th) * 2.2 + 5, seed) - 0.5) * 2 * st.wobble;
      if (d > 1 && sd > lim) continue;
      // the land stands a step above the board, so the play area reads as a sunken field with a kerb
      let top = LAND;
      if (d >= 3 && noise2(x * 0.22, z * 0.22, seed + 7) > 0.64) top = LAND + 0.5;
      else if (d >= 2 && noise2(x * 0.3 + 9, z * 0.3, seed + 3) < 0.26) top = LAND - 0.25;
      const raised = !(d === 1 && st.rimWall) && hash(x, z, seed + 11) < st.raised * (d === 1 ? 1 : 0.6);
      const c: LandCell = { x, z, top, d, edge: false, water: false, used: false, raised };
      cells.push(c);
      map.set(key(x, z), c);
    }
  // the lake: back-left, reaching the island's edge, where it spills off as a waterfall
  let lake: LakeInfo | null = null;
  if (st.lake) {
    const cx = -(GRID + st.reach * 0.55 + 1.2);
    const cz = -(GRID + 1.0);
    const lc = cells.filter((c) => c.d >= 2 && Math.hypot(c.x - cx, c.z - cz) < 2.4);
    for (const c of lc) {
      c.water = true;
      c.raised = false;
      c.top = -1.0;
    }
    // the lip: the lake cell furthest out whose outward neighbour is void
    let lip: LakeInfo['lip'] = null;
    let best = -1;
    for (const c of lc) {
      const dx = Math.abs(c.x) >= Math.abs(c.z) ? Math.sign(c.x) : 0;
      const dz = dx === 0 ? Math.sign(c.z) : 0;
      if (!map.has(key(c.x + dx, c.z + dz))) {
        const score = Math.abs(c.x) + Math.abs(c.z);
        if (score > best) {
          best = score;
          lip = { x: c.x, z: c.z, dx, dz };
        }
      }
    }
    // every other lake cell on the edge becomes a bank, so the water only leaves through the lip
    for (const c of lc) {
      if (lip && c.x === lip.x && c.z === lip.z) continue;
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !map.has(key(c.x + dx!, c.z + dz!)) && Math.max(Math.abs(c.x + dx!), Math.abs(c.z + dz!)) > GRID);
      if (open) {
        c.water = false;
        c.top = LAND;
      }
    }
    lake = { cells: lc.filter((c) => c.water), level: -0.64, lip };
  }
  for (const c of cells) {
    c.edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => {
      const nx = c.x + dx!;
      const nz = c.z + dz!;
      return Math.max(Math.abs(nx), Math.abs(nz)) > GRID && !map.has(key(nx, nz));
    });
  }
  return { cells, lake };
}

/** Tiles, cliff and underside into the kit. */
export function buildIsland(k: Kit, st: WorldStyle, cells: LandCell[], lake: LakeInfo | null, seed: number, low: boolean): void {
  const [cliffA, cliffB] = st.cliff;
  // flat land and cliffs only receive shadows
  k.defMat = 'ground';
  k.lite = low;
  // land tiles
  for (const c of cells) {
    const v = hash(c.x, c.z, seed);
    k.at(c.x, c.top, c.z, 0, 1, () => {
      if (c.water) {
        k.block(st.lake?.bed ?? '#c2a77a', 0, -0.5, 0, 0.96, 0.5, 0.96, { b: 0.1 });
        return;
      }
      k.ground = c.top - 0.5;
      k.noDrip = !c.edge && c.d > 1 && c.top === LAND;
      const alt = st.land2 && c.d >= 2 && noise2(c.x * 0.4 + 3, c.z * 0.4, seed + 5) < 0.3;
      (alt ? (st.land2 as TileFn) : st.land)(k, v);
      if (c.d === 1 && st.rimWall) {
        const corner = Math.abs(c.x) === GRID + 1 && Math.abs(c.z) === GRID + 1;
        const along: 'x' | 'z' = Math.abs(c.z) === GRID + 1 ? 'x' : 'z';
        const post = corner || (along === 'x' ? c.x : c.z) % 4 === 0;
        k.defMat = 'clay';
        st.rimWall(k, { along, corner, post }, v);
        k.defMat = 'ground';
      } else if (c.raised) {
        k.defMat = 'clay';
        k.at(0, 0, 0, 0, 1, () => st.boulder(k, v));
        k.defMat = 'ground';
      }
    });
    // the column under the tile: short inside, deep at the edge
    const bottomTop = c.top - 0.5;
    if (c.edge) {
      const depth = 1.0 + (c.d <= 2 ? 1.2 : 0.6) + hash(c.x, c.z, seed + 2) * 0.9;
      k.ground = bottomTop - depth;
      k.box(cliffA, c.x, bottomTop - 0.35, c.z, 0.98, 0.7, 0.98, { b: 0.08, noAo: true });
      k.box(cliffB, c.x, bottomTop - 0.7 - (depth - 0.7) / 2, c.z, 0.92 - hash(c.x, c.z, 4) * 0.1, depth - 0.7, 0.92 - hash(c.z, c.x, 4) * 0.1, { b: 0.1 });
    } else {
      k.ground = bottomTop - 1;
      k.box(cliffA, c.x, bottomTop - 0.3, c.z, 0.98, 0.6, 0.98, { b: 0.06, noAo: true });
    }
  }
  k.lite = false;
  k.noDrip = false;
  // the board's own base, under its tiles
  k.ground = -3;
  k.box(cliffA, 0, -1.35, 0, GRID * 2 + 1.0, 0.7, GRID * 2 + 1.0, { b: 0.05, noAo: true });
  k.box(cliffB, 0, -2.2, 0, GRID * 2 + 2.5, 1.1, GRID * 2 + 2.5, { b: 0.06 });
  // underside: rocks hanging in an inverted cone
  const R = GRID + st.reach;
  const n = low ? 26 : 48;
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed, 1) * Math.PI * 2;
    const rr = Math.sqrt(hash(i, seed, 2)) * R * 0.95;
    const depth = (1 - rr / R) * 5 + 1.5;
    const y = -2.6 - depth * 0.55;
    const s = 0.9 + (1 - rr / R) * 2.2;
    k.ground = y - s;
    const col = hash(i, seed, 3) > 0.5 ? cliffB : tone(cliffB, -0.05).getStyle();
    if (st.under === 'cloud') {
      k.ball('#ffffff', Math.cos(a) * rr, y + 1.2, Math.sin(a) * rr, s * 0.9, s * 0.55, s * 0.9, { seg: 10, noAo: true });
    } else if (st.under === 'girder') {
      k.box(tone(cliffB, -0.05), Math.cos(a) * rr, y + 0.6, Math.sin(a) * rr, s * 0.7, depth * 0.7, s * 0.7, { b: 0.1, mat: 'metal' });
    } else if (st.under === 'candy') {
      k.cone(i % 2 ? '#f9a8d4' : '#fde68a', Math.cos(a) * rr, y, Math.sin(a) * rr, s * 0.7, depth * 0.9, { seg: 8, rx: Math.PI, mat: 'gloss' });
    } else {
      k.cone(col, Math.cos(a) * rr, y, Math.sin(a) * rr, s * 0.75, depth * 1.1, { seg: 6, rx: Math.PI, flat: true, ry: a });
    }
    if (st.under === 'roots' && i % 2 === 0) k.caps('#5b4228', Math.cos(a) * rr * 1.05, y - depth * 0.6, Math.sin(a) * rr * 1.05, 0.06, depth * 0.9, { seg: 5, mat: 'sway' });
    if (st.under === 'crystal' && i % 3 === 0) k.cone(i % 2 ? '#67e8f9' : '#f0abfc', Math.cos(a) * rr, y - depth * 0.7, Math.sin(a) * rr, 0.25, 1.2, { seg: 6, rx: Math.PI, mat: 'glow', glow: 1.2, flat: true });
    if (st.under === 'ice' && i % 3 === 0) k.cone('#cdeaff', Math.cos(a) * rr, y - depth * 0.6, Math.sin(a) * rr, 0.2, 1.0, { seg: 6, rx: Math.PI, mat: 'gloss', flat: true });
  }
  if (st.under === 'roots')
    for (const c of cells)
      if (c.edge && hash(c.x, c.z, 77) < 0.35) {
        k.ground = c.top - 3;
        k.caps('#5b4228', c.x + Math.sign(c.x) * 0.5, c.top - 1.4, c.z + Math.sign(c.z) * 0.5, 0.045, 1.4 + hash(c.z, c.x) * 1.2, { seg: 5, mat: 'sway', rz: 0.1 });
      }
  k.defMat = 'clay';
  if (lake?.lip) {
    // foam where the water tips over
    const { x, z, dx, dz } = lake.lip;
    for (let i = 0; i < 4; i++)
      k.ball('#ffffff', x + dx * 0.45 + (dz ? (i - 1.5) * 0.22 : 0), lake.level + 0.02, z + dz * 0.45 + (dx ? (i - 1.5) * 0.22 : 0), 0.13, 0.06, 0.13, { seg: 7, noAo: true, mat: st.lake?.glow ? 'glow' : 'clay', glow: 1.4 });
  }
}

/** Geometry for the flat water of the lake: one quad per cell, merged. */
export function lakeGeometry(lake: LakeInfo): THREE.BufferGeometry {
  const quads = lake.cells.map((c) => new THREE.PlaneGeometry(1.02, 1.02).rotateX(-Math.PI / 2).translate(c.x, lake.level, c.z));
  const pos: number[] = [];
  for (const q of quads) {
    const nq = q.toNonIndexed();
    pos.push(...(nq.attributes.position!.array as Float32Array));
    nq.dispose();
    q.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
