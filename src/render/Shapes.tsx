/**
 * Shaped skins: they change the snake's silhouette and add animated parts (wings that flap faster at speed,
 * scarves in the wind, orbiting moons, turning wheels, arcing sparks...). Everything is procedural and
 * instanced. Reduced motion shows a still pose; low quality drops the per-segment animation and extras.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { HatItem, ShapeId, SkinItem, TrailItem } from '../shared/catalog.ts';
import type { Dir, Vec } from '../game/types.ts';
import { gulp, makeSkinMaterials, SnakeTrail, type SnakeFrame } from './Snake.tsx';
import { CuteHead, DragonHead, PhoenixHead } from './Heads.tsx';
import { Kit, METAL, mix, rb, SATIN } from './clay.ts';
import { MECH_JOINT, mechBlock, mechGlow, MechHead, mechTail } from './Mech.tsx';
import { phoenixTail, PhoenixWings } from './Phoenix.tsx';
import { patternTexture } from './textures.ts';
import { HatModel } from './Hats.tsx';
import { DRAGON, dragonPlates, dragonTail, DragonWings } from './Dragon.tsx';

type Seg = 'box' | 'mech' | 'octa' | 'rock' | 'wagon' | 'vertebra';
type Attach = 'plates' | 'ribs' | 'fins' | 'wheels' | 'thorns';
type Extra = 'moons' | 'scarf' | 'sparks' | 'smoke' | 'embers';
interface ShapeDef {
  seg: Seg;
  attach?: Attach;
  wings?: 'dragon' | 'phoenix' | 'insect';
  /** How far back along the body the wings sit, in cells. */
  wingAt?: number;
  /** The underside in its own colour: [colour, share of the height]. */
  belly?: [string, number];
  tail?: 'dragon' | 'phoenix' | 'mech' | 'sting';
  extras?: Extra[];
  /** Every block the same size, no tapering tail. */
  even?: boolean;
  /** Space between blocks, as a share of their size. */
  gap?: number;
  squash?: boolean;
  wobble?: boolean;
  float?: boolean;
  shimmer?: boolean;
  opacity?: number;
}

const CLASSIC_SHAPE: ShapeDef = { seg: 'box' };

export const SHAPES: Record<ShapeId, ShapeDef> = {
  dragon: { seg: 'box', attach: 'plates', belly: [DRAGON.belly, 0.3], wings: 'dragon', wingAt: 1.15, tail: 'dragon', extras: ['embers'] },
  phoenix: { seg: 'box', belly: ['#ffcf4d', 0.5], wings: 'phoenix', wingAt: 1.1, tail: 'phoenix', extras: ['embers'] },
  mech: { seg: 'mech', tail: 'mech', gap: 0.12 },
  crystal: { seg: 'octa', shimmer: true },
  skeleton: { seg: 'vertebra', attach: 'ribs' },
  kraken: { seg: 'box', attach: 'fins', belly: ['#d9f2e6', 0.3] },
  eel: { seg: 'box', extras: ['sparks'], shimmer: true },
  galaxy: { seg: 'box', extras: ['moons'], shimmer: true },
  ninja: { seg: 'box', extras: ['scarf'] },
  train: { seg: 'wagon', attach: 'wheels', extras: ['smoke'], even: true },
  plush: { seg: 'box', squash: true },
  gummy: { seg: 'box', wobble: true, opacity: 0.78 },
  bee: { seg: 'box', wings: 'insect', tail: 'sting' },
  tiger: { seg: 'box', belly: ['#fff1d8', 0.28] },
  ghost: { seg: 'box', float: true, opacity: 0.6, shimmer: true },
  cactus: { seg: 'box', attach: 'thorns' },
  golem: { seg: 'rock', shimmer: true },
  unicorn: { seg: 'box', extras: ['embers'] },
};

// ------------------------------------------------------------------ shared geometry

const SEG_GEO: Record<Exclude<Seg, 'mech'>, THREE.BufferGeometry> = {
  // soft cubes, as in the concept art: a wide radius, but clearly blocks
  box: new RoundedBoxGeometry(0.9, 0.9, 0.9, 5, 0.17),
  octa: new THREE.OctahedronGeometry(0.56, 0),
  rock: new THREE.DodecahedronGeometry(0.5, 0),
  wagon: new RoundedBoxGeometry(0.82, 0.66, 0.9, 2, 0.08),
  vertebra: new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10).rotateX(Math.PI / 2),
};

function attachGeo(a: Attach): THREE.BufferGeometry {
  switch (a) {
    case 'plates': return dragonPlates();
    case 'ribs': return new THREE.TorusGeometry(0.42, 0.05, 6, 14, Math.PI).rotateY(Math.PI / 2).translate(0, -0.05, 0);
    case 'fins': return new THREE.ConeGeometry(0.22, 0.5, 3).scale(0.25, 1, 1.4).translate(0, 0.62, 0.05);
    case 'wheels':
      // centred on its axle: the matrix places it under the wagon and spins it
      return new THREE.CylinderGeometry(0.22, 0.22, 0.92, 8).rotateZ(Math.PI / 2);
    case 'thorns': {
      const c = new THREE.ConeGeometry(0.035, 0.14, 5);
      const at: [number, number, number, number, number][] = [[0.2, 0.5, 0.2, 0, 0], [-0.2, 0.5, -0.2, 0, 0], [-0.2, 0.5, 0.22, 0, 0], [0.22, 0.5, -0.2, 0, 0], [0.5, 0.15, 0.2, 0, -1.57], [0.5, -0.1, -0.2, 0, -1.57], [-0.5, 0.15, -0.2, 0, 1.57], [-0.5, -0.1, 0.2, 0, 1.57]];
      return mergeAll(at.map(([x, y, z, rx, rz]) => c.clone().rotateX(rx).rotateZ(rz).translate(x, y, z)));
    }
  }
}

function mergeAll(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // tiny merge for non-indexed + indexed cone geometries
  const geos = parts.map((p) => p.toNonIndexed());
  const total = geos.reduce((n, g) => n + (g.attributes.position as THREE.BufferAttribute).count, 0);
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  let o = 0;
  for (const g of geos) {
    pos.set((g.attributes.position as THREE.BufferAttribute).array as Float32Array, o * 3);
    nor.set((g.attributes.normal as THREE.BufferAttribute).array as Float32Array, o * 3);
    o += (g.attributes.position as THREE.BufferAttribute).count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

const ATTACH_GEO = new Map<Attach, THREE.BufferGeometry>();
const getAttach = (a: Attach) => {
  let g = ATTACH_GEO.get(a);
  if (!g) ATTACH_GEO.set(a, (g = attachGeo(a)));
  return g;
};

const insectWing = (): THREE.ShapeGeometry => {
  const s = new THREE.Shape();
  s.ellipse(0.45, 0.1, 0.45, 0.22, 0, Math.PI * 2, false, 0.3);
  return new THREE.ShapeGeometry(s, 8);
};

// ------------------------------------------------------------------ the snake

const MAX = 280;
const FULL = 0.97; // the width of a full-size block, in cells
const WHEEL_OFFSET = new THREE.Matrix4().makeTranslation(0, -0.33, 0);
const SPIN = new THREE.Matrix4();
const BLOB_M = new THREE.Matrix4();
const BLOB_GEO = new THREE.CircleGeometry(0.6, 24).rotateX(-Math.PI / 2);
let blobMat: THREE.MeshBasicMaterial | null = null;
const getBlobMat = () => (blobMat ??= new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, color: '#1a0e06', opacity: 0.42 }));

function blobTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const r = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.55, 'rgba(255,255,255,0.7)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const DIR_ANGLE: Record<Dir, number> = { UP: 0, RIGHT: -Math.PI / 2, DOWN: Math.PI, LEFT: Math.PI / 2 };

interface Pose {
  /** The cells of the snake, eased between steps. */
  x: Float32Array;
  z: Float32Array;
  n: number;
  t: number;
  flap: number;
  travel: number;
  f: SnakeFrame | null;
}

function segmentColor(skin: SkinItem, t: () => number): (u: number, i: number, out: THREE.Color) => THREE.Color {
  const body = new THREE.Color(skin.body);
  const head = new THREE.Color(skin.head);
  const accent = new THREE.Color(skin.accent);
  // plain skins alternate two shades, block by block
  const other = skin.shape === 'dragon' ? body : skin.shape === 'phoenix' ? new THREE.Color('#ea6a2a') : skin.id === 'classic' ? head : new THREE.Color(mix(skin.body, skin.head, 0.5));
  const textured = !!patternTexture(skin.pattern, skin.body, skin.accent) && skin.pattern !== 'metal' && skin.pattern !== 'ice';
  return (u, i, out) => {
    switch (skin.pattern) {
      case 'bands': {
        const k = i % 3;
        return k === 2 ? out.copy(accent) : k ? out.copy(other) : out.copy(body);
      }
      case 'gradient': return out.copy(head).lerp(body, Math.min(1, u * 1.6));
      case 'rainbow': return out.setHSL(((u * 1.4 - t() * 0.12) % 1 + 1) % 1, 0.78, 0.62);
      case 'holo': return out.setHSL(((u * 0.8 + t() * 0.08) % 1 + 1) % 1, 0.55, 0.84);
      default: return textured ? out.setRGB(1, 1, 1) : out.copy(i % 2 ? other : body);
    }
  };
}

const PALE = new Set<ShapeId>(['train', 'crystal', 'golem', 'skeleton']);

export function ShapedSnake({ frame, skin, hat, trail, alwaysTrail }: { frame: () => SnakeFrame; skin: SkinItem; hat?: HatItem | null; trail?: TrailItem | null; alwaysTrail?: boolean }) {
  const def = skin.shape ? SHAPES[skin.shape] : CLASSIC_SHAPE;
  const mats = useMemo(() => {
    const m = makeSkinMaterials(skin);
    if (def.opacity) {
      for (const x of [m.body, m.head]) {
        x.transparent = true;
        x.opacity = def.opacity;
        x.depthWrite = false;
      }
    }
    if (skin.shape === 'crystal' || skin.shape === 'golem') {
      m.body.flatShading = true;
      m.head.flatShading = true;
    }
    return m;
  }, [skin, def]);
  const accentMat = useMemo(() => (def.attach === 'plates'
    ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.35 })
    : new THREE.MeshStandardMaterial({ color: def.attach === 'thorns' ? '#fff3cf' : skin.accent, roughness: 0.55, metalness: skin.shape === 'train' ? 0.6 : 0 })), [skin, def]);
  const belly = useMemo(() => {
    if (!def.belly) return null;
    const h = 0.9 * def.belly[1];
    return { geo: rb(0.914, h, 0.88, Math.min(0.15, h * 0.48), 4).translate(0, -0.455 + h / 2, 0), mat: new THREE.MeshStandardMaterial({ color: def.belly[0], roughness: 0.5 }) };
  }, [def]);
  const segColor = useMemo(() => segmentColor(skin, () => pose.current.t), [skin]);
  useEffect(() => () => {
    mats.dispose();
    accentMat.dispose();
    belly?.geo.dispose();
    belly?.mat.dispose();
  }, [mats, accentMat, belly]);

  const pose = useRef<Pose>({ x: new Float32Array(MAX), z: new Float32Array(MAX), n: 0, t: 0, flap: 0, travel: 0, f: null });
  const body = useRef<THREE.InstancedMesh>(null);
  const second = useRef<THREE.InstancedMesh>(null);
  const under = useRef<THREE.InstancedMesh>(null);
  const joints = useRef<THREE.InstancedMesh>(null);
  const att = useRef<THREE.InstancedMesh>(null);
  const blobs = useRef<THREE.InstancedMesh>(null);
  const tip = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Group>(null);
  const neck = useRef<THREE.Group>(null);
  const yawRef = useRef(0);
  const lean = useRef(0);
  const tail = useRef(new THREE.Vector3());
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), e: new THREE.Euler(), c: new THREE.Color() }), []);

  useFrame((state, delta) => {
    const f = frame();
    const P = pose.current;
    P.f = f;
    const t = state.clock.elapsedTime;
    P.t = t;
    mats.animate(t);
    const still = !!f.still;
    const anim = !still && !f.low;
    const n = Math.min(f.segments.length, MAX);
    P.n = n;
    const ease = f.t * f.t * (3 - 2 * f.t);
    for (let i = 0; i < n; i++) {
      const cur = f.segments[i] as Vec;
      const prev = f.prev[i] ?? cur;
      const jump = (i === 0 && f.teleported) || Math.abs(cur.x - prev.x) + Math.abs(cur.z - prev.z) > 1.5;
      P.x[i] = jump ? cur.x : prev.x + (cur.x - prev.x) * ease;
      P.z[i] = jump ? cur.z : prev.z + (cur.z - prev.z) * ease;
    }
    // the head leads the turn, leans into it and settles
    let d = DIR_ANGLE[f.dir] - yawRef.current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    yawRef.current += d * Math.min(1, delta * 16);
    lean.current += ((still ? 0 : Math.max(-0.3, Math.min(0.3, d * 0.5))) - lean.current) * Math.min(1, delta * 10);
    const moving = f.alive && (f.t < 1 || alwaysTrail);
    P.flap += delta * (still ? 0 : f.fast ? 22 : moving ? 11 : 4);
    P.travel += delta * (moving && !still ? (f.fast ? 9 : 5) : 0);
    const visible = !f.invincible || Math.floor(t * 12) % 2 === 0;

    // A point `s` cells behind the head. Corners are rounded, and it never cuts across a portal jump.
    const raw = (s: number, k: 0 | 1): number => {
      const arr = k ? P.z : P.x;
      const a = Math.max(0, Math.min(n - 1, s));
      const i = Math.min(n - 2, Math.floor(a));
      if (i < 0) return arr[0] as number;
      const u = a - i;
      if (Math.abs((P.x[i + 1] as number) - (P.x[i] as number)) + Math.abs((P.z[i + 1] as number) - (P.z[i] as number)) > 1.6) return arr[u < 0.5 ? i : i + 1] as number;
      return (arr[i] as number) * (1 - u) + (arr[i + 1] as number) * u;
    };
    const at = (s: number, k: 0 | 1): number => {
      // past the last cell the tail carries on in a straight line
      const over = Math.max(0, s - (n - 1));
      const end = over ? raw(n - 1, k) + (raw(n - 1, k) - raw(n - 2, k)) * over : 0;
      return over ? end : (raw(s - 0.2, k) + raw(s, k) * 2 + raw(s + 0.2, k)) / 4;
    };

    const L = n - 1;
    const end = L + 0.42; // where the tail ends, just inside its last cell
    const taperLen = def.even ? 0.01 : Math.min(6.5, Math.max(1.3, L * 0.62));
    const width = (s: number) => FULL * (def.even ? 1 : Math.min(1, 0.17 + 0.83 * Math.pow(Math.max(0, end - s) / taperLen, 0.85)));
    const A = body.current;
    const B = second.current;
    if (!A) return;
    let count = 0;
    let na = 0;
    let nb = 0;
    let nj = 0;
    let s = 0.46;
    let lastW = 0.4;
    let lastYaw = yawRef.current;
    const y0 = f.alive ? 0 : -0.06;
    while (n > 1 && s < end - 0.02 && count < MAX) {
      let w = width(s);
      w = width(s + w / 2);
      if (!def.even && w < 0.2) break;
      const mid = s + w / 2;
      const ax = at(mid - 0.28, 0) - at(mid + 0.28, 0);
      const az = at(mid - 0.28, 1) - at(mid + 0.28, 1);
      const len = Math.hypot(ax, az);
      if (len > 1e-3 && len < 1.5) lastYaw = Math.atan2(-ax, -az);
      const yaw = lastYaw;
      // a gentle slither, and a wagging tail
      let side = 0;
      if (anim && L > 1) side = Math.sin(t * 5 - mid * 0.6) * 0.045 * Math.min(1, mid / 3) + Math.sin(t * 7 - mid) * 0.11 * Math.pow(Math.max(0, mid - L * 0.45) / Math.max(1, L * 0.55), 2);
      const g = 1 + gulp(f, mid);
      const size = (w / 0.9) * g;
      const x = at(mid, 0) + Math.cos(yaw) * side;
      const z = at(mid, 1) - Math.sin(yaw) * side;
      let y = y0 - 0.5 + (w * g) / 2;
      if (def.float) y += 0.22 + (anim ? Math.sin(t * 2 - mid * 0.4) * 0.1 : 0);
      tmp.q.setFromEuler(tmp.e.set(0, yaw, 0));
      tmp.p.set(x, y, z);
      const k = anim && (def.squash || def.wobble) ? Math.sin(t * (def.squash ? 7 : 13) - mid * 0.8) * (def.squash ? 0.1 : 0.06) : 0;
      const thin = def.gap ? 1 - def.gap : 1;
      tmp.s.set(size * (1 - k * 0.6), size * (1 + k), size * (1 - k * 0.6) * thin);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      if (B && count % 2) B.setMatrixAt(nb++, tmp.m);
      else A.setMatrixAt(na++, tmp.m);
      if (!B) {
        const c = skin.shape && PALE.has(skin.shape)
          ? tmp.c.set(['solid', 'metal', 'ice', 'glow'].includes(skin.pattern) ? skin.body : '#ffffff')
          : segColor(mid / Math.max(1, L), count, tmp.c);
        if (def.shimmer && anim) c.offsetHSL(Math.sin(t * 2 + mid * 0.5) * 0.03, 0, Math.sin(t * 3 + mid) * 0.05);
        A.setColorAt(count, c);
      }
      under.current?.setMatrixAt(count, tmp.m);
      if (blobs.current) blobs.current.setMatrixAt(count, BLOB_M.makeScale(w * 1.25, 1, w * 1.25).setPosition(x, -0.482, z));
      if (att.current && w > 0.22) {
        if (def.attach === 'wheels') tmp.m.multiply(WHEEL_OFFSET).multiply(SPIN.makeRotationX(P.travel * 2 + count));
        att.current.setMatrixAt(count, tmp.m);
      }
      if (joints.current) {
        tmp.p.set(at(s, 0), y, at(s, 1));
        joints.current.setMatrixAt(nj++, tmp.m.compose(tmp.p, tmp.q, tmp.s.set(size, size, size * 1.8)));
      }
      tail.current.set(x, y, z);
      lastW = w;
      count++;
      s += w * (def.even ? 1.03 : 0.975);
    }
    for (const [m, c] of [[A, B ? na : count], [B, nb], [under.current, count], [blobs.current, count], [att.current, count], [joints.current, nj]] as const) {
      if (!m) continue;
      m.count = c;
      m.instanceMatrix.needsUpdate = true;
      m.visible = visible;
    }
    if (A.instanceColor) A.instanceColor.needsUpdate = true;
    if (tip.current) {
      const k = lastW * 1.55;
      tip.current.position.set(tail.current.x + Math.sin(lastYaw) * lastW * 0.45, tail.current.y, tail.current.z + Math.cos(lastYaw) * lastW * 0.45);
      tip.current.rotation.set(0, lastYaw, anim && def.tail === 'phoenix' ? Math.sin(t * 6) * 0.15 : 0);
      tip.current.scale.setScalar(def.tail === 'phoenix' ? Math.max(0.8, k * 2) : Math.max(0.5, k));
      tip.current.visible = visible && n > 1;
    }

    const h = head.current;
    if (h && n) {
      const bite = still ? 0 : Math.max(0, 1 - f.eatAge * 5);
      const hit = still ? 0 : Math.max(0, 1 - f.hitAge * 2.5);
      h.position.set((P.x[0] as number) + Math.sin(t * 70) * 0.09 * hit, (def.float ? 0.22 : 0) + (anim ? Math.sin(t * 6) * 0.018 + 0.018 : 0) - (f.alive ? 0 : 0.06), P.z[0] as number);
      h.rotation.set(0, yawRef.current, lean.current);
      h.scale.set(1 + bite * 0.16, 1 - bite * 0.12, 1 + bite * 0.1);
      h.visible = visible;
    }
    const nk = neck.current;
    if (nk && n > 1) {
      const w = Math.min(def.wingAt ?? 1, L * 0.6);
      const ax = at(w - 0.3, 0) - at(w + 0.3, 0);
      const az = at(w - 0.3, 1) - at(w + 0.3, 1);
      nk.position.set(at(w, 0), def.float ? 0.2 : 0, at(w, 1));
      if (Math.hypot(ax, az) < 1.5) nk.rotation.y = Math.atan2(-ax, -az);
      nk.visible = visible;
    }
  });

  const getFrame = () => pose.current.f;
  const shape = skin.shape;
  const main = def.seg === 'mech' ? mechBlock(false) : SEG_GEO[def.seg];
  const tipGeo = def.tail === 'dragon' ? dragonTail() : def.tail === 'phoenix' ? phoenixTail() : def.tail === 'mech' ? mechTail() : def.tail === 'sting' ? STING : null;
  return (
    <group>
      <instancedMesh ref={body} args={[main, def.seg === 'mech' ? METAL : mats.body, MAX]} castShadow receiveShadow frustumCulled={false} />
      {def.seg === 'mech' && <instancedMesh ref={second} args={[mechBlock(true), METAL, MAX]} castShadow receiveShadow frustumCulled={false} />}
      {def.seg === 'mech' && <instancedMesh ref={joints} args={[MECH_JOINT, mechGlow, MAX]} frustumCulled={false} />}
      {belly && <instancedMesh ref={under} args={[belly.geo, belly.mat, MAX]} castShadow receiveShadow frustumCulled={false} />}
      <instancedMesh ref={blobs} args={[BLOB_GEO, getBlobMat(), MAX]} frustumCulled={false} renderOrder={1} />
      {def.attach && <instancedMesh ref={att} args={[getAttach(def.attach), accentMat, MAX]} castShadow receiveShadow frustumCulled={false} />}
      {tipGeo && <mesh ref={tip} geometry={tipGeo} material={def.tail === 'dragon' || def.tail === 'mech' ? METAL : SATIN} castShadow frustumCulled={false} />}
      <group ref={head}>
        {shape === 'dragon' ? <DragonHead frame={getFrame} /> : shape === 'phoenix' ? <PhoenixHead frame={getFrame} /> : shape === 'mech' ? <MechHead frame={getFrame} />
          : shape && OWN_HEAD.has(shape) ? <ShapedHead skin={skin} mats={mats} accent={accentMat} pose={pose} /> : <CuteHead skin={skin} material={mats.head} frame={getFrame} />}
        {hat && (
          <group position={[0, HAT_Y[shape ?? 'dragon'] && shape ? HAT_Y[shape]! : 0.44, 0.02]}>
            <HatModel hat={hat} />
          </group>
        )}
        {def.extras?.includes('moons') && <Moons pose={pose} color={skin.accent} />}
        {def.extras?.includes('scarf') && <Scarf pose={pose} color={skin.accent} />}
        {def.extras?.includes('embers') && <Breath pose={pose} color={shape === 'unicorn' ? '#f0abfc' : '#fb923c'} />}
        {def.extras?.includes('smoke') && <Smoke pose={pose} />}
      </group>
      <group ref={neck}>
        {def.wings === 'dragon' && <DragonWings pose={pose} calm={alwaysTrail} />}
        {def.wings === 'phoenix' && <PhoenixWings pose={pose} calm={alwaysTrail} />}
        {def.wings === 'insect' && <InsectWings pose={pose} />}
      </group>
      {def.extras?.includes('sparks') && <Sparks pose={pose} color={skin.accent} />}
      {trail && <SnakeTrail trail={trail} source={tail} always={alwaysTrail} />}
    </group>
  );
}

const STING = new Kit().add(new THREE.ConeGeometry(0.2, 0.6, 10), '#2b2118', { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.25] }).build();
/** Shapes with a head of their own; the rest wear the cute cube. */
const OWN_HEAD = new Set<ShapeId>(['crystal', 'skeleton', 'train', 'golem']);
const HAT_Y: Partial<Record<ShapeId, number>> = { train: 0.71, dragon: 0.58, phoenix: 0.48, mech: 0.52, crystal: 0.36, skeleton: 0.38, golem: 0.4 };

// ------------------------------------------------------------------ heads

function Eyes({ color, x = 0.27, y = 0.24, z = -0.3, r = 0.17, pupil = 'round', pose }: { color: string; x?: number; y?: number; z?: number; r?: number; pupil?: 'round' | 'slit' | 'button' | 'hollow'; pose: React.RefObject<Pose> }) {
  const lids = useRef<THREE.Group>(null);
  useFrame(() => {
    const P = pose.current;
    if (lids.current && P) lids.current.scale.y = !P.f?.still && P.t % 3.7 < 0.12 ? 0.1 : 1;
  });
  return (
    <group ref={lids}>
      {[x, -x].map((ex) => (
        <group key={ex} position={[ex, y, z]}>
          {pupil === 'button' ? (
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[r * 0.8, r * 0.8, 0.06, 16]} />
              <meshStandardMaterial color="#111827" roughness={0.3} />
            </mesh>
          ) : pupil === 'hollow' ? (
            <mesh>
              <sphereGeometry args={[r, 12, 12]} />
              <meshBasicMaterial color={color} />
            </mesh>
          ) : (
            <>
              <mesh>
                <sphereGeometry args={[r, 16, 16]} />
                <meshStandardMaterial color="#ffffff" roughness={0.2} />
              </mesh>
              <mesh position={[0, 0, -r * 0.7]} scale={pupil === 'slit' ? [0.35, 1.3, 0.6] : [0.7, 1.15, 0.7]}>
                <sphereGeometry args={[r * 0.55, 12, 12]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}


function ShapedHead({ skin, mats, accent, pose }: { skin: SkinItem; mats: { head: THREE.Material }; accent: THREE.Material; pose: React.RefObject<Pose> }) {
  const s = skin.shape as ShapeId;
  const H = mats.head;
  const std = (c: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => <meshStandardMaterial color={c} roughness={0.5} {...extra} />;
  switch (s) {
    case 'crystal':
      return (
        <group>
          <mesh material={H} scale={[1, 0.85, 1.25]} castShadow>
            <octahedronGeometry args={[0.6, 0]} />
          </mesh>
          <mesh position={[0, 0.45, 0.1]}>
            <octahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color={skin.accent} emissive={skin.accent} emissiveIntensity={0.9} flatShading />
          </mesh>
          <Eyes color={skin.eye} pupil="hollow" pose={pose} y={0.12} z={-0.45} r={0.08} x={0.2} />
        </group>
      );
    case 'skeleton':
      return (
        <group>
          <mesh material={H} castShadow scale={[1, 0.9, 1.05]}>
            <sphereGeometry args={[0.5, 18, 14]} />
          </mesh>
          <mesh material={H} position={[0, -0.25, -0.35]}>
            <boxGeometry args={[0.6, 0.18, 0.45]} />
          </mesh>
          {[-0.2, -0.07, 0.07, 0.2].map((x) => (
            <mesh key={x} position={[x, -0.3, -0.58]}>
              <boxGeometry args={[0.08, 0.1, 0.04]} />
              {std('#fafaf9')}
            </mesh>
          ))}
          {[0.2, -0.2].map((x) => (
            <mesh key={x} position={[x, 0.08, -0.4]}>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshBasicMaterial color="#0c0a09" />
            </mesh>
          ))}
          {[0.2, -0.2].map((x) => (
            <mesh key={'g' + x} position={[x, 0.08, -0.5]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshBasicMaterial color={skin.eye} />
            </mesh>
          ))}
        </group>
      );
    case 'train':
      return (
        <group>
          <mesh material={H} position={[0, 0, -0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.4, 0.95, 18]} />
          </mesh>
          <mesh material={accent} position={[0, 0, -0.53]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.08, 18]} />
          </mesh>
          <mesh position={[0, 0.05, -0.58]}>
            <sphereGeometry args={[0.12, 12, 12]} />
            <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={1.5} />
          </mesh>
          <mesh material={accent} position={[0, 0.55, -0.25]}>
            <cylinderGeometry args={[0.1, 0.14, 0.35, 10]} />
          </mesh>
          <mesh material={H} position={[0, 0.35, 0.35]}>
            <boxGeometry args={[0.7, 0.5, 0.35]} />
          </mesh>
          <mesh position={[0, -0.3, -0.62]} rotation={[0.6, 0, 0]} material={accent}>
            <boxGeometry args={[0.7, 0.3, 0.05]} />
          </mesh>
        </group>
      );
    case 'golem':
      return (
        <group>
          <mesh material={H} castShadow>
            <dodecahedronGeometry args={[0.55, 0]} />
          </mesh>
          {[0.2, -0.2].map((x) => (
            <mesh key={x} position={[x, 0.1, -0.48]}>
              <boxGeometry args={[0.16, 0.08, 0.05]} />
              <meshBasicMaterial color={skin.eye} />
            </mesh>
          ))}
          <mesh position={[0, -0.2, -0.47]}>
            <boxGeometry args={[0.36, 0.05, 0.05]} />
            <meshBasicMaterial color={skin.accent} />
          </mesh>
        </group>
      );
  }
}

// ------------------------------------------------------------------ animated parts

function InsectWings({ pose }: { pose: React.RefObject<Pose> }) {
  const geo = useMemo(insectWing, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8f6ff', side: THREE.DoubleSide, transparent: true, opacity: 0.62, roughness: 0.25 }), []);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  const sides = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const P = pose.current;
    if (!P) return;
    const a = P.f?.still ? 0.2 : Math.sin(P.flap * 2) * 0.5 + 0.25;
    for (const g of sides.current) if (g) g.rotation.z = a;
  });
  return (
    <group position={[0, 0.46, 0]} scale={1.15}>
      {[1, -1].map((side, i) => (
        <group key={side} scale={[side, 1, 1]}>
          <group ref={(g) => { sides.current[i] = g; }} position={[0.1, 0, 0]}>
            <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} />
            <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, -0.7]} scale={0.75} />
          </group>
        </group>
      ))}
    </group>
  );
}

function Moons({ pose, color }: { pose: React.RefObject<Pose>; color: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const P = pose.current;
    if (g.current && P && !P.f?.still) {
      g.current.children.forEach((m, i) => {
        const a = P.t * (1.5 + i * 0.6) + i * 2;
        m.position.set(Math.cos(a) * (0.85 + i * 0.2), 0.2 + Math.sin(a * 1.3) * 0.2, Math.sin(a) * (0.85 + i * 0.2));
      });
    }
  });
  return (
    <group ref={g}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.9, 0.2, 0]}>
          <sphereGeometry args={[0.1 - i * 0.02, 12, 12]} />
          <meshStandardMaterial color={i === 1 ? color : '#e2e8f0'} emissive={i === 1 ? color : '#94a3b8'} emissiveIntensity={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function Scarf({ pose, color }: { pose: React.RefObject<Pose>; color: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const P = pose.current;
    if (!g.current || !P) return;
    const still = P.f?.still;
    g.current.children.forEach((m, i) => {
      if (i === 0) return;
      const wave = still ? 0 : Math.sin(P.t * 10 - i * 0.9) * 0.12 * i * 0.4;
      m.position.set(0.25 + wave, 0.25 + i * 0.02, 0.45 + i * 0.22);
      m.rotation.set(0, wave, 0);
    });
  });
  return (
    <group ref={g}>
      <mesh position={[0, 0.0, 0.2]}>
        <torusGeometry args={[0.42, 0.08, 6, 18]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {[1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[0.25, 0.25, 0.45 + i * 0.22]}>
          <boxGeometry args={[0.2, 0.04, 0.24]} />
          <meshStandardMaterial color={color} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}



/** Flame breath / sparkles from the mouth right after eating. */
function Breath({ pose, color }: { pose: React.RefObject<Pose>; color: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const P = pose.current;
    if (!g.current || !P?.f) return;
    const age = P.f.eatAge;
    const on = !P.f.still && age < 0.6;
    g.current.visible = on;
    if (!on) return;
    g.current.children.forEach((m, i) => {
      const k = (age * 3 + i * 0.13) % 1;
      m.position.set(Math.sin(i * 7.1) * 0.2 * k, Math.cos(i * 3.3) * 0.15 * k, -0.7 - k * 1.2);
      m.scale.setScalar((1 - k) * 1.2 + 0.2);
    });
  });
  return (
    <group ref={g} visible={false}>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.09, 6, 6]} />
          <meshBasicMaterial color={i % 3 ? color : '#fde047'} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function Smoke({ pose }: { pose: React.RefObject<Pose> }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const P = pose.current;
    if (!g.current || !P) return;
    g.current.visible = !P.f?.still && !P.f?.low;
    g.current.children.forEach((m, i) => {
      const k = (P.t * 0.7 + i / 6) % 1;
      m.position.set(Math.sin(i * 2) * 0.1 * k, 0.8 + k * 1.2, -0.25 + k * 0.6);
      m.scale.setScalar(0.5 + k * 1.5);
      ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.6;
    });
  });
  return (
    <group ref={g}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshBasicMaterial color="#e5e7eb" transparent opacity={0.5} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Electric arcs jumping between body segments. */
function Sparks({ pose, color }: { pose: React.RefObject<Pose>; color: string }) {
  const N = 24;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3 * 3), 3));
    return g;
  }, []);
  const ref = useRef<THREE.LineSegments>(null);
  useFrame(() => {
    const P = pose.current;
    const l = ref.current;
    if (!P || !l) return;
    l.visible = !P.f?.still && !P.f?.low;
    const arr = (geo.attributes.position as THREE.BufferAttribute).array as Float32Array;
    let o = 0;
    const flick = Math.floor(P.t * 20);
    for (let i = 1; i < Math.min(P.n, N); i++) {
      const on = (flick + i * 7) % 3 !== 0;
      const ax = P.x[i - 1] as number;
      const az = P.z[i - 1] as number;
      const bx = P.x[i] as number;
      const bz = P.z[i] as number;
      const mx = (ax + bx) / 2 + (Math.sin(flick * 1.7 + i) * 0.25);
      const mz = (az + bz) / 2 + (Math.cos(flick * 2.3 + i) * 0.25);
      const my = 0.45 + Math.sin(flick + i) * 0.15;
      const pts = on ? [ax, 0.4, az, mx, my, mz, mx, my, mz, bx, 0.4, bz] : [0, -99, 0, 0, -99, 0, 0, -99, 0, 0, -99, 0];
      arr.set(pts, o);
      o += 12;
    }
    arr.fill(0, o);
    (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });
  return (
    <lineSegments ref={ref} geometry={geo} frustumCulled={false}>
      <lineBasicMaterial color={color} transparent opacity={0.9} blending={THREE.AdditiveBlending} />
    </lineSegments>
  );
}
