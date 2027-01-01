import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fromIdx } from '../game/board.ts';
import { GRID, SIZE, type Tile, type Vec } from '../game/types.ts';
import type { Theme } from '../game/themes.ts';
import { laserOn, type GameState } from '../game/engine.ts';
import { arrowTexture, patternTexture } from './textures.ts';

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

const boxGeo = new RoundedBoxGeometry(0.96, 1, 0.96, 3, 0.1);
const capGeo = new RoundedBoxGeometry(0.9, 0.2, 0.9, 3, 0.08);
const planeGeo = new THREE.PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2);

export function Board({ state, theme }: { state: () => GameState; theme: Theme }) {
  const s0 = state();
  const tiles = s0.tiles;
  const walls = useCells(tiles, 'wall');
  const pits = useCells(tiles, 'pit');
  const ice = useCells(tiles, 'ice');
  const lasers = useCells(tiles, 'laser');
  const gates = useCells(tiles, 'gate');
  const arrows = useCells(tiles, ['arrowU', 'arrowD', 'arrowL', 'arrowR']);
  const portals = useCells(tiles, 'portal');

  const mats = useMemo(() => ({
    wall: new THREE.MeshStandardMaterial({ color: new THREE.Color(theme.wall).lerp(new THREE.Color(theme.art.boardB), theme.metal ? 0 : 0.25), roughness: theme.metal ? 0.38 : 0.8, metalness: theme.metal ? 0.25 : 0 }),
    cap: new THREE.MeshStandardMaterial({ color: new THREE.Color(theme.wallTop).lerp(new THREE.Color(theme.wall), theme.metal ? 0 : 0.35), roughness: theme.metal ? 0.45 : 0.7, metalness: theme.metal ? 0.15 : 0 }),
    pit: new THREE.MeshBasicMaterial({ color: theme.id === 'SKY' ? '#38bdf8' : '#05030a' }),
    ice: new THREE.MeshPhysicalMaterial({ color: '#7dd3fc', emissive: '#0ea5e9', emissiveIntensity: 0.25, roughness: 0.05, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.8, map: patternTexture('ice', '#bae6fd', '#ffffff') }),
  }), [theme]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  return (
    <group>
      <Instanced cells={walls} geometry={boxGeo} material={mats.wall} y={-0.05} scaleY={0.9} />
      <Instanced cells={walls} geometry={capGeo} material={mats.cap} y={0.47} />
      <Instanced cells={pits} geometry={planeGeo} material={mats.pit} y={-0.485} cast={false} />
      <Instanced cells={ice} geometry={planeGeo} material={mats.ice} y={-0.47} cast={false} />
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
      {/* a sunken whirlpool: bevelled stone rim, a spinning spiral, motes drawn into it */}
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.38, 0.08, 12, 32]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.065, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.38, 0.03, 8, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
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
        fragmentShader: 'uniform vec2 uHead; uniform float uR; varying vec2 vP; void main(){ float d = distance(vP, uHead); float a = smoothstep(uR, uR + 2.5, d); gl_FragColor = vec4(0.01,0.01,0.03, a * 0.93); }',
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
