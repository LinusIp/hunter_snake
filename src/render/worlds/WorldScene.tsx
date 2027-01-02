/**
 * The world around the board: island, props, backdrop, water, animated pieces, life and the story's mood.
 * Static scenery is merged per material (a handful of draw calls); it rebuilds only when the world or the
 * damage (in tenths) changes.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRID, SIZE } from '../../game/types.ts';
import type { Theme } from '../../game/themes.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, rng, type Built } from './kit.ts';
import { buildIsland, inFront, LAND, sidePos, type FallSpec, type Side, type SideName, lakeGeometry, layoutIsland, type AnimSpec, type LandCell, type WorldCtx, type WorldStyle } from './island.ts';
import { fallMaterial, kitMaterials, rayMaterial, waterMaterial, withClock, worldTime } from './materials.ts';
import { moodKey, useWorldMood } from './mood.ts';
import { styleFor } from './index.ts';
import { Critters, Life, Smoke } from './Life.tsx';

interface BuiltWorld {
  near: Built[];
  big: Built[];
  falls: THREE.BufferGeometry | null;
  pools: THREE.BufferGeometry | null;
  critters: WorldCtx['critters'];
  critter: Built[];
  far: Built[];
  anims: { spec: AnimSpec; built: Built[] }[];
  fires: THREE.Vector3[];
  smokes: THREE.Vector3[];
  lights: WorldCtx['lights'];
  lake: THREE.BufferGeometry | null;
  pool: THREE.BufferGeometry | null;
  fall: THREE.BufferGeometry | null;
}

function seedOf(id: string): number {
  let h = 7;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 10007;
}

export function buildWorld(theme: Theme, style: WorldStyle, low: boolean, damage: number, restored: boolean): BuiltWorld {
  const seed = seedOf(theme.id);
  const { cells, lake } = layoutIsland(style, seed);
  const map = new Map<string, LandCell>();
  for (const c of cells) map.set(`${c.x},${c.z}`, c);
  const k = new Kit();
  const big = new Kit();
  const far = new Kit();
  far.forceMat = 'far';
  far.haze = new THREE.Color(theme.art.skyHorizon);
  far.aoStrength = 0.6;
  const r = rng(seed * 13 + 1);
  const ruin = restored ? 0 : damage;
  const fits = (c: LandCell, size: number, minD: number) => {
    for (let dz = 0; dz < size; dz++)
      for (let dx = 0; dx < size; dx++) {
        const o = map.get(`${c.x + dx},${c.z + dz}`);
        if (!o || o.used || o.water || o.raised || o.top !== c.top || o.d < minD) return false;
      }
    return true;
  };
  const ctx: WorldCtx = {
    k, big, far, falls: [], pools: [], critters: [], r, mood: { damage, restored }, ruin, restored, low, cells,
    take: (minD, maxD, o = {}) => {
      const size = o.size ?? 1;
      // the chase camera can stand just off the board: anything with some height keeps three cells back
      if (style.sides && minD === 2) return ctx.take(3, Math.max(maxD, 4), o);
      const cand = cells.filter((c) => !c.used && !!o.water === c.water && !c.raised && !inFront(c.x, c.z) && c.d >= minD && c.d <= maxD && (!o.back || c.z < -GRID + 1) && fits(c, size, minD));
      if (!cand.length) return o.back ? ctx.take(minD, maxD, { ...o, back: false }) : null;
      const c = cand[Math.floor(r() * cand.length)] as LandCell;
      for (let dz = 0; dz < size; dz++) for (let dx = 0; dx < size; dx++) (map.get(`${c.x + dx},${c.z + dz}`) as LandCell).used = true;
      return c;
    },
    hurt: (i) => ruin > 0 && ((i * 2654435761) >>> 0) / 4294967296 < ruin * 0.85,
    anims: [], fires: [], smokes: [], lights: [],
    lake,
  };
  // the four landmarks first, then the dressing (both reserve cells), then the island under them
  const burntSide = { n: 900, e: 901, s: 902, w: 903 };
  for (const [name, s] of Object.entries(style.sides ?? {}) as [SideName, Side][]) {
    const p = sidePos(name, s.off ?? 0, s.d ?? 6);
    for (const c of cells) if (Math.abs(c.x - p.x) <= 3.6 && Math.abs(c.z - p.z) <= 3.6 && (name === 'n' || name === 's' ? Math.abs(c.z - p.z) <= 2.3 || c.d > (s.d ?? 6) : Math.abs(c.x - p.x) <= 2.3 || c.d > (s.d ?? 6))) {
      c.used = true;
      c.raised = false;
    }
    big.at(p.x, LAND + (s.h ?? 0.5), p.z, p.ry, 1, () => s.draw(big, ctx, ctx.hurt(burntSide[name])));
  }
  if (style.critter) {
    for (let i = 0; i < (low ? Math.ceil(style.critter.n * 0.6) : style.critter.n); i++) {
      const c = ctx.take(1, 4);
      if (c) ctx.critters.push({ x: c.x, y: c.top, z: c.z, ry: r() * Math.PI * 2, s: 0.85 + r() * 0.35 });
    }
  }
  style.dress(ctx);
  style.backdrop(ctx);
  buildIsland(k, style, cells, lake, seed, low);
  const anims = ctx.anims.map((spec) => {
    const kk = new Kit();
    kk.ground = -100;
    spec.draw(kk);
    return { spec, built: kk.build() };
  });
  let fall: THREE.BufferGeometry | null = null;
  if (lake?.lip) {
    const { x, z, dx, dz } = lake.lip;
    const g = new THREE.PlaneGeometry(0.9, 1, 1, 14);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const px = -dz;
    const pz = dx;
    for (let i = 0; i < pos.count; i++) {
      const lat = pos.getX(i);
      const t = 1 - uv.getY(i);
      const out = 0.5 + 0.55 * Math.sqrt(t) + t * 0.3;
      pos.setXYZ(i, x + dx * out + px * lat, lake.level - t * 7 + 0.02, z + dz * out + pz * lat);
    }
    g.computeVertexNormals();
    fall = g;
  }
  const noCast = (m: string) => m === 'ground' || m === 'glow';
  const ck = new Kit();
  ck.ground = 0;
  style.critter?.draw(ck);
  return {
    near: k.build(noCast), big: big.build(() => true), far: far.build(() => true),
    falls: ctx.falls.length ? fallsGeometry(ctx.falls) : null,
    pools: ctx.pools.length ? poolsGeometry(ctx.pools) : null,
    critters: ctx.critters, critter: ck.build(),
    anims, fires: ctx.fires, smokes: ctx.smokes, lights: ctx.lights, lake: lake && lake.cells.length ? lakeGeometry(lake) : null, pool: lake?.pool ? new THREE.CircleGeometry(lake.pool.r, 24).rotateX(-Math.PI / 2).translate(lake.pool.x, lake.pool.y + 0.05, lake.pool.z) : null, fall };
}

/** Ribbons of falling water, bowed a little outwards. */
function fallsGeometry(falls: FallSpec[]): THREE.BufferGeometry {
  const parts = falls.map((f) => {
    const g = new THREE.PlaneGeometry(f.w, f.h, 1, 8);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.35 * Math.sqrt(Math.max(0, 0.5 - pos.getY(i) / f.h)));
    return g.translate(0, -f.h / 2, 0).rotateY(f.ry).translate(f.pos.x, f.pos.y, f.pos.z);
  });
  const g = mergeGeometries(parts) as THREE.BufferGeometry;
  parts.forEach((p) => p.dispose());
  return g;
}

function poolsGeometry(pools: WorldCtx['pools']): THREE.BufferGeometry {
  const parts = pools.map((p) => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale(p.rx, 1, p.rz).translate(p.pos.x, p.pos.y, p.pos.z));
  const g = mergeGeometries(parts) as THREE.BufferGeometry;
  parts.forEach((p) => p.dispose());
  return g;
}

function disposeWorld(w: BuiltWorld) {
  for (const b of [...w.near, ...w.big, ...w.far, ...w.critter]) b.geometry.dispose();
  for (const a of w.anims) for (const b of a.built) b.geometry.dispose();
  w.falls?.dispose();
  w.pools?.dispose();
  w.lake?.dispose();
  w.pool?.dispose();
  w.fall?.dispose();
}

function KitMeshes({ built, shadows }: { built: Built[]; shadows: boolean }) {
  const mats = kitMaterials();
  return (
    <>
      {built.map((b) => (
        <mesh key={b.mat} geometry={b.geometry} material={mats[b.mat]} castShadow={shadows && b.mat !== 'glow' && b.mat !== 'far' && b.mat !== 'ground'} receiveShadow={b.mat !== 'glow' && b.mat !== 'far'} />
      ))}
    </>
  );
}

function Anim({ spec, built, still }: { spec: AnimSpec; built: Built[]; still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((st, d) => {
    const g = ref.current;
    if (!g || still) return;
    const ax = spec.axis ?? 'y';
    if (spec.speed) g.rotation[ax] += d * spec.speed;
    if (spec.bob) g.position.y = Math.sin(st.clock.elapsedTime * 0.8 + spec.pos[0]) * spec.bob;
  });
  return (
    <group position={spec.pos} rotation={spec.rot ?? [0, 0, 0]} scale={spec.scale ?? 1}>
      <group ref={ref}>
        <KitMeshes built={built} shadows={!!spec.shadow} />
      </group>
    </group>
  );
}

function FireLight({ pos }: { pos: THREE.Vector3 }) {
  const ref = useRef<THREE.PointLight>(null);
  useFrame((st) => {
    if (ref.current) ref.current.intensity = 2.2 + Math.sin(st.clock.elapsedTime * 17) * 0.4 + Math.sin(st.clock.elapsedTime * 7.3) * 0.5;
  });
  return <pointLight ref={ref} position={[pos.x, pos.y + 0.4, pos.z]} color="#ff9a3c" distance={5} decay={1.6} />;
}

function Rays({ color, count, strength }: { color: string; count: number; strength: number }) {
  const mat = useMemo(() => rayMaterial(color, strength), [color, strength]);
  useEffect(() => () => mat.dispose(), [mat]);
  const rays = useMemo(() => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + 0.4;
    const r = 5 + ((i * 37) % 9);
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, w: 1.2 + ((i * 13) % 5) * 0.4, ry: a };
  }), [count]);
  return (
    <group>
      {rays.map((r, i) => (
        <mesh key={i} position={[r.x, 5, r.z]} rotation={[0, r.ry, 0.35]} material={mat}>
          <planeGeometry args={[r.w, 16]} />
        </mesh>
      ))}
    </group>
  );
}

function causticTexture(): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      const v = (y / S) * Math.PI * 2;
      const w = Math.sin(u * 3 + Math.sin(v * 2) * 1.5) + Math.sin(v * 3 + Math.sin(u * 2) * 1.5) + Math.sin((u + v) * 2);
      const line = Math.pow(Math.max(0, 1 - Math.abs(w) / 0.6), 3);
      const o = (y * S + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
      img.data[o + 3] = Math.round(line * 255);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

/** Light from the water surface dancing on the floor. */
function Caustics({ strength }: { strength: number }) {
  const [a, b] = useMemo(() => {
    const t1 = causticTexture();
    const t2 = t1.clone();
    t2.repeat.set(2.2, 2.2);
    t2.needsUpdate = true;
    return [t1, t2];
  }, []);
  useEffect(() => () => {
    a.dispose();
    b.dispose();
  }, [a, b]);
  useFrame((_, d) => {
    a.offset.x += d * 0.02;
    a.offset.y += d * 0.013;
    b.offset.x -= d * 0.015;
    b.offset.y += d * 0.018;
  });
  return (
    <group>
      {[a, b].map((t, k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.494 + k * 0.001, 0]} renderOrder={2}>
          <planeGeometry args={[SIZE + 4, SIZE + 4]} />
          <meshBasicMaterial map={t} color="#e0fbff" transparent opacity={strength} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

const SPARKLE = { kind: 'spark' as const, count: 24, colors: ['#fde68a', '#ffffff'], r: [8.8, 14] as [number, number], y: [-0.2, 2] as [number, number], speed: 0.6 };

/**
 * `damage` and `restored` override the shared mood (src/render/worlds/mood.ts) when given; the story normally drives
 * the mood with setWorldMood instead.
 */
export function WorldScene({ theme, quality, still = false, damage, restored }: { theme: Theme; quality: 'high' | 'low'; still?: boolean; damage?: number; restored?: boolean }) {
  const shared = useWorldMood();
  const mood = { damage: damage ?? shared.damage, restored: restored ?? shared.restored };
  const mk = moodKey(mood);
  const style = styleFor(theme);
  const low = quality === 'low';
  const world = useMemo(() => buildWorld(theme, style, low, mk < 0 ? 0 : mk / 10, mk < 0), [theme, style, low, mk]);
  useEffect(() => () => disposeWorld(world), [world]);
  const water = useMemo(() => (style.lake ? withClock(waterMaterial(style.lake.deep, mood.damage > 0.6 && style.lake.dry ? style.lake.dry : style.lake.shallow, style.lake.opacity ?? 0.86, style.lake.glow ?? 0)) : null), [style, mood.damage]);
  const fall = useMemo(() => (style.lake ? fallMaterial(style.lake.fall, style.lake.glow ?? 0) : null), [style]);
  useEffect(() => () => {
    water?.dispose();
    fall?.dispose();
  }, [water, fall]);
  useFrame((_, d) => {
    if (!still) worldTime.value += Math.min(d, 0.1);
  });
  const lights: { fire: boolean; pos: THREE.Vector3; color: string; intensity: number }[] = low
    ? []
    : [...world.fires.slice(0, 1).map((p) => ({ fire: true, pos: p, color: '', intensity: 0 })), ...world.lights.slice(0, world.fires.length ? 1 : 2).map((l) => ({ fire: false, ...l }))];
  return (
    <group>
      <KitMeshes built={world.near} shadows />
      <KitMeshes built={world.big} shadows={false} />
      <Critters spots={world.critters} built={world.critter} still={still} />
      {world.falls && fall && <mesh geometry={world.falls} material={fall} renderOrder={1} />}
      {world.pools && water && <mesh geometry={world.pools} material={water} renderOrder={1} />}
      <KitMeshes built={world.far} shadows={false} />
      {world.anims.map((a, i) => (
        <Anim key={`${mk}-${i}`} spec={a.spec} built={a.built} still={still} />
      ))}
      {world.lake && water && <mesh geometry={world.lake} material={water} renderOrder={1} />}
      {world.pool && water && <mesh geometry={world.pool} material={water} renderOrder={1} />}
      {world.fall && fall && <mesh geometry={world.fall} material={fall} renderOrder={1} />}
      {style.caustics ? <Caustics strength={style.caustics} /> : null}
      {style.rays && !low ? <Rays color={style.rays.color} count={style.rays.count} strength={style.rays.strength ?? 0.18} /> : null}
      <Smoke sources={world.smokes} />
      {lights.map((l, i) =>
        l.fire ? <FireLight key={i} pos={l.pos} /> : <pointLight key={i} position={l.pos} color={l.color} intensity={l.intensity} distance={6} decay={1.5} />,
      )}
      <Life specs={mood.restored ? [...style.life, SPARKLE] : style.life} low={low} still={still} extra={mood.restored ? 1.6 : mood.damage > 0.5 ? 0.5 : 1} />
    </group>
  );
}
