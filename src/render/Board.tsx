import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { fromIdx } from '../game/board.ts';
import { GRID, SIZE, type Tile, type Vec } from '../game/types.ts';
import type { Theme } from '../game/themes.ts';
import { laserOn, type GameState } from '../game/engine.ts';
import { arrowTexture, patternTexture } from './textures.ts';
import { Kit, hash, noise2, type Built } from './worlds/kit.ts';
import { kitMaterials, waterMaterial, withClock } from './worlds/materials.ts';
import { styleFor } from './worlds/index.ts';
import { useWorldMood } from './worlds/mood.ts';
import { iceTile, setTileWidth } from './worlds/tiles.ts';
import type { WallPiece, WorldStyle } from './worlds/island.ts';

const PORTAL_COLORS = ['#22d3ee', '#f0abfc', '#fde047', '#86efac'];

function useCells(tiles: Tile[], kind: Tile | Tile[]): Vec[] {
  return useMemo(() => {
    const kinds = Array.isArray(kind) ? kind : [kind];
    const out: Vec[] = [];
    tiles.forEach((t, i) => {
      if (kinds.includes(t)) out.push(fromIdx(i));
    });
    return out;
  }, [tiles, kind]);
}

function Instanced({ cells, geometry, material, y = 0, scaleY = 1, cast = true }: { cells: Vec[]; geometry: THREE.BufferGeometry; material: THREE.Material; y?: number; scaleY?: number; cast?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    cells.forEach((c, i) => {
      mat.makeScale(1, scaleY, 1).setPosition(c.x, y, c.z);
      m.setMatrixAt(i, mat);
    });
    m.count = cells.length;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [cells, y, scaleY]);
  if (!cells.length) return null;
  return <instancedMesh ref={ref} args={[geometry, material, cells.length]} castShadow={cast} receiveShadow />;
}

/** What fills a hole in the board: water in most lands, lava in the Volcano, chocolate, or the sky below. The rest drop into the dark. */
const LIQUID: Partial<Record<Theme['id'], { deep: string; shallow: string; glow: number }>> = {
  VALLEY: { deep: '#1f7fc4', shallow: '#58c3ee', glow: 0 },
  NIGHT: { deep: '#1b2f86', shallow: '#4f7be0', glow: 0.15 },
  DESERT: { deep: '#128f9c', shallow: '#4fd6cf', glow: 0 },
  FROZEN: { deep: '#1c6ea6', shallow: '#9ee2fb', glow: 0 },
  JUNGLE: { deep: '#149a8e', shallow: '#6fe3c4', glow: 0.1 },
  REEF: { deep: '#0a3f78', shallow: '#1b78b8', glow: 0 },
  CRYSTAL: { deep: '#1446b0', shallow: '#4fb4ff', glow: 0.2 },
  CANDY: { deep: '#7d3d17', shallow: '#bd7438', glow: 0.1 },
  // open sky, deep enough to stand out from the pale tiles
  SKY: { deep: '#1668c8', shallow: '#4fa8f2', glow: 0 },
  VOLCANO: { deep: '#c4260b', shallow: '#ffb52e', glow: 0.9 },
};

/** One flat sheet with a square per cell: the water shader works in world space and knows nothing of instances. */
function Liquid({ cells, material }: { cells: Vec[]; material: THREE.Material }) {
  const geo = useMemo(() => {
    const pos: number[] = [], at: number[] = [], r = 0.51;
    cells.forEach((c, i) => {
      pos.push(c.x - r, 0, c.z - r, c.x - r, 0, c.z + r, c.x + r, 0, c.z + r, c.x + r, 0, c.z - r);
      const o = i * 4;
      at.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(at);
    return g;
  }, [cells]);
  useEffect(() => () => geo.dispose(), [geo]);
  return cells.length ? <mesh geometry={geo} material={material} position={[0, -0.68, 0]} /> : null;
}

const planeGeo = new THREE.PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2);

export function Board({ state, theme, quality = 'high' }: { state: () => GameState; theme: Theme; quality?: 'high' | 'low' }) {
  const s0 = state();
  const tiles = s0.tiles;
  const pits = useCells(tiles, 'pit');
  const ice = useCells(tiles, 'ice');
  const lasers = useCells(tiles, 'laser');
  const gates = useCells(tiles, 'gate');
  const arrows = useCells(tiles, ['arrowU', 'arrowD', 'arrowL', 'arrowR']);
  const portals = useCells(tiles, 'portal');

  const mats = useMemo(() => ({
    pit: LIQUID[theme.id] ? withClock(waterMaterial(LIQUID[theme.id]!.deep, LIQUID[theme.id]!.shallow, 1, LIQUID[theme.id]!.glow)) : new THREE.MeshBasicMaterial({ color: '#05030a' }),
    ice: new THREE.MeshPhysicalMaterial({ color: '#f6f2ff', emissive: '#b9a8e8', emissiveIntensity: 0.15, roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.45, map: patternTexture('ice', '#ece6fb', '#ffffff'), depthWrite: false }),
  }), [theme]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  return (
    <group>
      <Floor tiles={tiles} theme={theme} low={quality === 'low'} />
      <Litter tiles={tiles} theme={theme} low={quality === 'low'} />
      <Walls tiles={tiles} theme={theme} />
      {LIQUID[theme.id] ? <Liquid cells={pits} material={mats.pit} /> : <Instanced cells={pits} geometry={planeGeo} material={mats.pit} y={-1.0} cast={false} />}
      <Instanced cells={ice} geometry={planeGeo} material={mats.ice} y={-0.495} cast={false} />
      {lasers.length > 0 && <Lasers cells={lasers} state={state} />}
      {arrows.map((c) => (
        <ArrowTile key={`${c.x},${c.z}`} pos={c} tile={tiles[(c.z + GRID) * SIZE + (c.x + GRID)] as Tile} theme={theme} />
      ))}
      {portals.map((c, i) => (
        <PortalTile key={`${c.x},${c.z}`} pos={c} color={PORTAL_COLORS[portalPairIndex(state(), c, i)] ?? '#22d3ee'} />
      ))}
      {gates.map((c) => (
        <GateTile key={`${c.x},${c.z}`} pos={c} state={state} color={theme.wallTop} />
      ))}
      {s0.level.shrink && <ShrinkRing state={state} />}
    </group>
  );
}

const ICE_TILE = iceTile('#d6f1ff');

/**
 * The board's floor: one chunky bevelled block per cell, instanced per tile variant. Each instance gets a seeded
 * tint, and the story's damage scorches some of them. Pits have no tile: the hole shows the blocks' sides.
 */
function Floor({ tiles, theme, low }: { tiles: Tile[]; theme: Theme; low: boolean }) {
  const style = styleFor(theme);
  const mood = useWorldMood();
  const scorch = mood.restored ? 0 : Math.round(mood.damage * 10) / 10;
  const groups = useMemo(() => {
    const byVariant = new Map<number, Vec[]>();
    tiles.forEach((t, i) => {
      if (t === 'pit') return;
      const c = fromIdx(i);
      const v = t === 'ice' ? -1 : style.pick(c.x, c.z);
      let list = byVariant.get(v);
      if (!list) byVariant.set(v, (list = []));
      list.push(c);
    });
    return [...byVariant.entries()].map(([v, cells]) => {
      const k = new Kit();
      k.ground = -0.5;
      k.lite = low;
      setTileWidth(style.tileW);
      // what's buried is never seen, unless a pit opens beside it
      if (!tiles.includes('pit')) k.clipY = -0.2;
      (v < 0 ? ICE_TILE : (style.tiles[v] ?? style.tiles[0]!))(k, hash(v + 1, 17) * 0.999);
      return { v, cells, built: k.build((m) => m !== 'sway') };
    });
  }, [tiles, style, low]);
  useEffect(() => () => groups.forEach((g) => g.built.forEach((b) => b.geometry.dispose())), [groups]);
  return (
    <group>
      {groups.map((g) => (
        <TileGroup key={g.v} cells={g.cells} built={g.built} scorch={style.scorch && style.scorch.variants.includes(g.v) ? { tint: style.scorch.tint, amount: scorch } : null} />
      ))}
    </group>
  );
}

/** multiplies a scorched tile: green goes dry and olive, brightness stays above ~75% */
const SINGE = new THREE.Color(0.92, 0.8, 0.62);

function TileGroup({ cells, built, scorch }: { cells: Vec[]; built: Built[]; scorch: { tint: string; amount: number } | null }) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const mats = kitMaterials();
  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const one = new THREE.Vector3(1, 1, 1);
    const p = new THREE.Vector3();
    const col = new THREE.Color();
    for (const mesh of refs.current) {
      if (!mesh) continue;
      cells.forEach((c, i) => {
        // a quarter turn per cell hides the repeat; tops stay exactly at -0.5
        q.setFromAxisAngle(up, Math.floor(hash(c.x, c.z, 3) * 4) * (Math.PI / 2));
        m.compose(p.set(c.x, -0.5, c.z), q, one);
        mesh.setMatrixAt(i, m);
        // light and warmth drift across the floor in big soft areas, so it never reads as one flat sheet
        const big = noise2(c.x * 0.21 + 30, c.z * 0.21, 6) - 0.5;
        const j = 1 + (hash(c.x, c.z, 9) - 0.5) * 0.08 + big * 0.26;
        col.setRGB(j * (1 + big * 0.1), j, j * (1 - big * 0.14));
        // burnt grass creeps in from the board's edges only, and stays sparse
        const edge = Math.max(Math.abs(c.x), Math.abs(c.z)) / GRID;
        // a light singe: drier and a little darker, never below ~75% of the tile, so it can't be mistaken for a pit
        if (scorch && scorch.amount > 0 && edge > 0.72 && hash(c.x, c.z, 21) < scorch.amount * 0.35) col.multiply(SINGE);
        mesh.setColorAt(i, col);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [cells, built, scorch?.amount, scorch?.tint]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {built.map((b, i) => (
        <instancedMesh key={b.mat} ref={(r) => { refs.current[i] = r; }} args={[b.geometry, mats[b.mat === 'clay' ? 'ground' : b.mat], cells.length]} receiveShadow={b.mat !== 'glow'} />
      ))}
    </>
  );
}

/** Ground detail on the floor: tufts, pebbles, leaves. All of it low and quiet, and none where something else lies. */
function Litter({ tiles, theme, low }: { tiles: Tile[]; theme: Theme; low: boolean }) {
  const style = styleFor(theme);
  const built = useMemo(() => {
    const k = new Kit();
    if (style.litter)
      tiles.forEach((t, i) => {
        if (t !== 'floor') return;
        const c = fromIdx(i);
        const v = hash(c.x, c.z, 51);
        if (low && v > 0.6) return;
        k.at(c.x, -0.5, c.z, 0, 1, () => style.litter?.(k, style.pick(c.x, c.z), v));
      });
    return k.build();
  }, [tiles, style, low]);
  useEffect(() => () => built.forEach((b) => b.geometry.dispose()), [built]);
  const mats = kitMaterials();
  return <>{built.map((b) => <mesh key={b.mat} geometry={b.geometry} material={mats[b.mat]} receiveShadow />)}</>;
}

/**
 * Which piece each wall cell gets. Cells that touch share a piece, so a run reads as one wall; lone cells and about one
 * in five along a run get an accent with another silhouette.
 */
function wallPieces(tiles: Tile[], style: WorldStyle): Map<number, WallPiece> {
  const out = new Map<number, WallPiece>();
  const set = style.walls;
  if (!set) return out;
  let group = 0;
  tiles.forEach((t, start) => {
    if (t !== 'wall' || out.has(start)) return;
    const cells = [start];
    const seen = new Set(cells);
    for (let q = 0; q < cells.length; q++) {
      const i = cells[q] as number;
      const x = i % SIZE;
      for (const j of [x > 0 ? i - 1 : -1, x < SIZE - 1 ? i + 1 : -1, i - SIZE, i + SIZE])
        if (j >= 0 && j < tiles.length && tiles[j] === 'wall' && !seen.has(j)) {
          seen.add(j);
          cells.push(j);
        }
    }
    const main = set.run[group++ % set.run.length] as WallPiece;
    cells.forEach((i, n) => {
      const accent = cells.length === 1 || hash(i, 13) < 0.2;
      out.set(i, accent ? (set.solo[Math.floor(hash(i, n, 29) * set.solo.length)] as WallPiece) : main);
    });
  });
  return out;
}

/** Walls, built from the world's wall set, joined into runs with their neighbours, merged into a few meshes. */
function Walls({ tiles, theme }: { tiles: Tile[]; theme: Theme }) {
  const style: WorldStyle = styleFor(theme);
  const mood = useWorldMood();
  const broken = mood.restored ? 0 : Math.round(mood.damage * 10) / 10;
  const built = useMemo(() => {
    const isWall = (x: number, z: number) => Math.abs(x) <= GRID && Math.abs(z) <= GRID && tiles[(z + GRID) * SIZE + (x + GRID)] === 'wall';
    const k = new Kit();
    let n = 0;
    const pieces = wallPieces(tiles, style);
    tiles.forEach((t, i) => {
      if (t !== 'wall') return;
      const c = fromIdx(i);
      n++;
      k.at(c.x, -0.5, c.z, 0, 1, () => {
        (pieces.get(i) ?? style.wall)(k, { n: isWall(c.x, c.z - 1), s: isWall(c.x, c.z + 1), e: isWall(c.x + 1, c.z), w: isWall(c.x - 1, c.z) }, hash(c.x, c.z, 5));
        // the story's damage: soot, a crack and rubble, all inside the wall's own cell
        if (broken > 0 && hash(c.x, c.z, 41) < broken * 0.55) {
          if (!style.walls) k.disc('#1f1a17', (hash(c.x, c.z, 42) - 0.5) * 0.3, 0.98, (hash(c.x, c.z, 43) - 0.5) * 0.3, 0.2, { seg: 9, noAo: true });
          if (!style.walls) k.box('#1f1a17', 0, 0.45, 0.415, 0.04, 0.5, 0.01, { rz: 0.5, b: 0.2 });
          if (!style.walls) k.box('#1f1a17', 0.08, 0.3, 0.415, 0.03, 0.3, 0.01, { rz: -0.6, b: 0.2 });
          for (let i = 0; i < 3; i++) k.rock('#8a8078', (hash(i, c.x, 44) - 0.5) * 0.7, 0.05, 0.38 + hash(i, c.z) * 0.06, 0.08, 0.06, 0.07);
        }
      });
    });
    return n ? k.build() : [];
  }, [tiles, style, broken]);
  useEffect(() => () => built.forEach((b) => b.geometry.dispose()), [built]);
  const mats = kitMaterials();
  return (
    <>
      {built.map((b) => (
        <mesh key={b.mat} geometry={b.geometry} material={mats[b.mat]} castShadow={b.mat !== 'glow'} receiveShadow />
      ))}
    </>
  );
}

function portalPairIndex(s: GameState, c: Vec, fallback: number): number {
  // pairs are numbered in map order: find the lowest index of the pair
  const i = (c.z + GRID) * SIZE + (c.x + GRID);
  const j = s.portals.get(i) ?? i;
  const keys = [...new Set([...s.portals.keys()].map((k) => Math.min(k, s.portals.get(k) ?? k)))].sort((a, b) => a - b);
  const idx = keys.indexOf(Math.min(i, j));
  return idx >= 0 ? idx : fallback;
}

function ArrowTile({ pos, tile, theme }: { pos: Vec; tile: Tile; theme: Theme }) {
  const tex = useMemo(() => {
    const t = arrowTexture(theme.id === 'CLOCKWORK' ? '#fbbf24' : theme.id === 'SKY' ? '#ffffff' : '#e0f2fe').clone();
    t.needsUpdate = true;
    return t;
  }, [theme]);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((_, d) => {
    tex.offset.y -= d * 1.2;
  });
  const rot = { arrowU: 0, arrowD: Math.PI, arrowL: Math.PI / 2, arrowR: -Math.PI / 2 }[tile as 'arrowU'] ?? 0;
  return (
    <group position={[pos.x, -0.47, pos.z]} rotation={[0, rot, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.94, 0.94]} />
        <meshStandardMaterial color={theme.id === 'CLOCKWORK' ? '#78350f' : '#0ea5e9'} transparent opacity={0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function PortalTile({ pos, color }: { pos: Vec; color: string }) {
  const swirl = useRef<THREE.Mesh>(null);
  const motes = useRef<THREE.Group>(null);
  const tex = useMemo(() => spiralTexture(color), [color]);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (swirl.current) swirl.current.rotation.z = -t * 2.2;
    if (motes.current)
      motes.current.children.forEach((m, i) => {
        const k = ((t * 0.6 + i / 6) % 1);
        const a = t * 3 + i * 1.05;
        const r = 0.4 * (1 - k);
        m.position.set(Math.cos(a) * r, 0.05 + k * 0.5, Math.sin(a) * r);
        m.scale.setScalar(1 - k);
      });
  });
  return (
    <group position={[pos.x, -0.5, pos.z]}>
      {/* a whirlpool in a ring of stones, with motes drawn into it */}
      <mesh geometry={stoneRing()} material={kitMaterials().clay} castShadow receiveShadow />
      <mesh position={[0, 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.36, 0.022, 8, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
      </mesh>
      <mesh ref={swirl} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.34, 32]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
      <group ref={motes}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.035, 8, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
      </group>
      <pointLight position={[0, 0.5, 0]} intensity={0.6} color={color} distance={2.5} />
    </group>
  );
}

let ringGeo: THREE.BufferGeometry | null = null;
/** Thirteen rounded stones around the whirlpool (concept 06), built once. */
function stoneRing(): THREE.BufferGeometry {
  if (ringGeo) return ringGeo;
  const k = new Kit();
  k.ground = 0;
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    k.rock(i % 3 ? '#9aa2a6' : '#7f8a8c', Math.cos(a) * 0.42, 0.03, Math.sin(a) * 0.42, 0.1 + hash(i, 1) * 0.03, 0.07, 0.085, { ry: -a, seg: 1 });
  }
  ringGeo = (k.build()[0] as Built).geometry;
  return ringGeo;
}

function spiralTexture(color: string): THREE.CanvasTexture {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const grd = g.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  grd.addColorStop(0, '#0b1020');
  grd.addColorStop(1, color);
  g.fillStyle = grd;
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineCap = 'round';
  for (let arm = 0; arm < 3; arm++) {
    g.lineWidth = 5;
    g.beginPath();
    for (let k = 0; k < 60; k++) {
      const a = arm * ((Math.PI * 2) / 3) + k * 0.12;
      const r = k * 1.0;
      const x = S / 2 + Math.cos(a) * r;
      const y = S / 2 + Math.sin(a) * r;
      if (k === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function GateTile({ pos, state, color }: { pos: Vec; state: () => GameState; color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    const g = ref.current;
    if (!g) return;
    const target = state().gatesOpen ? -1.1 : 0;
    g.position.y += (target - g.position.y) * Math.min(1, d * 4);
  });
  return (
    <group position={[pos.x, 0, pos.z]}>
      <group ref={ref}>
        {[-0.3, -0.1, 0.1, 0.3].map((x) => (
          <mesh key={x} position={[x, 0, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 0.95, 6]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[0.9, 0.1, 0.12]} />
          <meshStandardMaterial color={color} metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

function Lasers({ cells, state }: { cells: Vec[]; state: () => GameState }) {
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const floor = useRef<THREE.MeshBasicMaterial>(null);
  const beamRef = useRef<THREE.InstancedMesh>(null);
  const floorRef = useRef<THREE.InstancedMesh>(null);
  const postRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Matrix4();
    cells.forEach((c, i) => {
      m.makeTranslation(c.x, 0.05, c.z);
      beamRef.current?.setMatrixAt(i, m);
      m.makeTranslation(c.x, -0.475, c.z);
      floorRef.current?.setMatrixAt(i, m);
      m.makeTranslation(c.x + 0.4, -0.25, c.z + 0.4);
      postRef.current?.setMatrixAt(i, m);
    });
    for (const r of [beamRef, floorRef, postRef]) if (r.current) r.current.instanceMatrix.needsUpdate = true;
  }, [cells]);
  useFrame((s) => {
    const st = state();
    const on = laserOn(st);
    const l = st.level.laser;
    const warn = l && !on && (st.time % (l.onMs + l.offMs)) > l.onMs + l.offMs - 500;
    if (beam.current) beam.current.opacity = on ? 0.55 + Math.sin(s.clock.elapsedTime * 30) * 0.15 : warn ? 0.2 : 0;
    if (floor.current) floor.current.color.set(on ? '#ef4444' : warn ? '#f59e0b' : '#3f1d1d');
  });
  return (
    <group>
      <instancedMesh ref={beamRef} args={[undefined, undefined, cells.length]}>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
        <meshBasicMaterial ref={beam} color="#f43f5e" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
      </instancedMesh>
      <instancedMesh ref={floorRef} args={[undefined, undefined, cells.length]}>
        <planeGeometry args={[0.94, 0.94]} />
        <meshBasicMaterial ref={floor} color="#ef4444" side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={postRef} args={[undefined, undefined, cells.length]}>
        <cylinderGeometry args={[0.05, 0.05, 0.5, 6]} />
        <meshStandardMaterial color="#1f2937" metalness={0.7} />
      </instancedMesh>
    </group>
  );
}

/** Cells outside the arena radius darken; the next ring flashes before it closes. */
function ShrinkRing({ state }: { state: () => GameState }) {
  const closedRef = useRef<THREE.InstancedMesh>(null);
  const warnRef = useRef<THREE.InstancedMesh>(null);
  const warnMat = useRef<THREE.MeshBasicMaterial>(null);
  const lastRadius = useRef(-1);
  const max = SIZE * SIZE;
  useFrame((s) => {
    const st = state();
    const closed = closedRef.current;
    const warn = warnRef.current;
    if (!closed || !warn) return;
    if (lastRadius.current !== st.radius) {
      lastRadius.current = st.radius;
      const m = new THREE.Matrix4();
      let a = 0;
      let b = 0;
      for (let z = -GRID; z <= GRID; z++) {
        for (let x = -GRID; x <= GRID; x++) {
          const d = Math.max(Math.abs(x), Math.abs(z));
          m.makeTranslation(x, d > st.radius ? 0 : -0.46, z);
          if (d > st.radius) closed.setMatrixAt(a++, m);
          else if (d === st.radius) warn.setMatrixAt(b++, m);
        }
      }
      closed.count = a;
      warn.count = b;
      closed.instanceMatrix.needsUpdate = true;
      warn.instanceMatrix.needsUpdate = true;
    }
    const soon = st.nextShrinkAt - st.time < 2500;
    if (warnMat.current) warnMat.current.opacity = soon ? 0.35 + Math.sin(s.clock.elapsedTime * 14) * 0.25 : 0;
  });
  return (
    <group>
      <instancedMesh ref={closedRef} args={[undefined, undefined, max]} castShadow receiveShadow>
        <boxGeometry args={[0.98, 0.9, 0.98]} />
        <meshStandardMaterial color="#44403c" roughness={0.6} metalness={0.4} />
      </instancedMesh>
      <instancedMesh ref={warnRef} args={[undefined, undefined, max]}>
        <boxGeometry args={[0.96, 0.04, 0.96]} />
        <meshBasicMaterial ref={warnMat} color="#ef4444" transparent opacity={0} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

/** Darkness everywhere but a circle around the head. */
export function FogOfWar({ state, radius }: { state: () => GameState; radius: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uHead: { value: new THREE.Vector2() }, uR: { value: radius } },
        vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform vec2 uHead; uniform float uR; varying vec2 vP; void main(){ float d = distance(vP, uHead); float a = smoothstep(uR, uR + 3.5, d); a *= 1.0 - smoothstep(12.0, 24.0, length(vP)); gl_FragColor = vec4(0.04,0.03,0.1, a * 0.82); }',
      }),
    [radius],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const pos = useRef(new THREE.Vector2());
  useFrame((_, d) => {
    const h = state().snake[0];
    if (!h) return;
    pos.current.lerp(new THREE.Vector2(h.x, h.z), Math.min(1, d * 10));
    mat.uniforms.uHead!.value.copy(pos.current);
  });
  return (
    <mesh position={[0, 1.0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat} renderOrder={10}>
      <planeGeometry args={[60, 60]} />
    </mesh>
  );
}
