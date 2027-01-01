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
import { SnakeTube, type TubeStyle } from './Tube.ts';
import { ClayHead, type HeadVariant } from './ClayHead.tsx';
import { patternTexture } from './textures.ts';
import { HatModel } from './Hats.tsx';

type Seg = 'tube' | 'box' | 'sphere' | 'octa' | 'rock' | 'wagon' | 'vertebra' | 'capsule';
type Attach = 'spines' | 'feathers' | 'plates' | 'ribs' | 'fins' | 'wheels' | 'thorns';
type Extra = 'moons' | 'scarf' | 'sparks' | 'smoke' | 'embers';
interface ShapeDef {
  seg: Seg;
  attach?: Attach;
  wings?: { kind: 'bat' | 'feather' | 'insect'; size: number };
  extras?: Extra[];
  squash?: boolean;
  wobble?: boolean;
  float?: boolean;
  shimmer?: boolean;
  opacity?: number;
  tailWag?: boolean;
}

const CLASSIC_SHAPE: ShapeDef = { seg: 'box', attach: 'spines', tailWag: true };
const TUBE_ATTACH = new THREE.Matrix4().makeScale(0.75, 0.75, 0.75).setPosition(0, 0.34, 0);

export const SHAPES: Record<ShapeId, ShapeDef> = {
  dragon: { seg: 'box', attach: 'spines', wings: { kind: 'bat', size: 1.7 }, extras: ['embers'], tailWag: true },
  phoenix: { seg: 'box', attach: 'feathers', wings: { kind: 'feather', size: 1.55 }, extras: ['embers'], shimmer: true },
  mech: { seg: 'wagon', attach: 'plates', shimmer: true },
  crystal: { seg: 'octa', shimmer: true },
  skeleton: { seg: 'vertebra', attach: 'ribs', tailWag: true },
  kraken: { seg: 'box', attach: 'fins', tailWag: true },
  eel: { seg: 'box', extras: ['sparks'], shimmer: true, tailWag: true },
  galaxy: { seg: 'box', extras: ['moons'], shimmer: true },
  ninja: { seg: 'box', extras: ['scarf'], tailWag: true },
  train: { seg: 'wagon', attach: 'wheels', extras: ['smoke'] },
  plush: { seg: 'box', squash: true, tailWag: true },
  gummy: { seg: 'box', wobble: true, opacity: 0.78 },
  bee: { seg: 'box', wings: { kind: 'insect', size: 1.0 }, tailWag: true },
  tiger: { seg: 'box', tailWag: true },
  ghost: { seg: 'box', float: true, opacity: 0.6, shimmer: true },
  cactus: { seg: 'box', attach: 'thorns' },
  golem: { seg: 'rock', shimmer: true },
  unicorn: { seg: 'box', extras: ['embers'], tailWag: true },
};

// ------------------------------------------------------------------ shared geometry

const SEG_GEO: Record<Exclude<Seg, 'tube'>, THREE.BufferGeometry> = {
  box: new RoundedBoxGeometry(0.9, 0.9, 0.9, 4, 0.15),
  sphere: new THREE.SphereGeometry(0.47, 18, 14),
  octa: new THREE.OctahedronGeometry(0.56, 0),
  rock: new THREE.DodecahedronGeometry(0.5, 0),
  wagon: new RoundedBoxGeometry(0.82, 0.66, 0.9, 2, 0.08),
  vertebra: new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10).rotateX(Math.PI / 2),
  capsule: new THREE.CapsuleGeometry(0.36, 0.34, 6, 14).rotateX(Math.PI / 2),
};

function attachGeo(a: Attach): THREE.BufferGeometry {
  switch (a) {
    case 'spines': {
      // a chunky bevelled dorsal plate, leaning back a little
      const g = new RoundedBoxGeometry(0.16, 0.44, 0.52, 3, 0.07);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < pos.count; k++) {
        const y = pos.getY(k);
        // taper to a rounded ridge at the top
        const top = (y + 0.22) / 0.44;
        pos.setZ(k, pos.getZ(k) * (1 - top * 0.45) + top * 0.08);
        pos.setX(k, pos.getX(k) * (1 - top * 0.5));
      }
      g.computeVertexNormals();
      return g.translate(0, 0.6, 0.02);
    }
    case 'feathers': return new THREE.ConeGeometry(0.12, 0.6, 5).rotateX(-Math.PI / 2.6).translate(0, 0.45, 0.25);
    case 'plates': return new THREE.BoxGeometry(0.7, 0.1, 0.62).translate(0, 0.4, 0);
    case 'ribs': return new THREE.TorusGeometry(0.42, 0.05, 6, 14, Math.PI).rotateY(Math.PI / 2).rotateZ(0).translate(0, -0.05, 0);
    case 'fins': return new THREE.ConeGeometry(0.22, 0.5, 3).scale(0.25, 1, 1.4).translate(0, 0.55, 0.05);
    case 'wheels': {
      // centred on its axle: the matrix places it under the wagon and spins it
      return new THREE.CylinderGeometry(0.22, 0.22, 0.92, 8).rotateZ(Math.PI / 2);
    }
    case 'thorns': {
      const c = new THREE.ConeGeometry(0.05, 0.2, 4);
      const parts = [0, 1, 2, 3, 4, 5].map((k) => {
        const a = (k / 6) * Math.PI * 2;
        return c.clone().rotateZ(Math.PI / 2).rotateY(a).translate(Math.cos(a) * 0.42, 0.05 + (k % 2) * 0.12, -Math.sin(a) * 0.42);
      });
      return mergeAll(parts);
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

function wingShape(kind: 'bat' | 'feather' | 'insect'): THREE.ShapeGeometry {
  const s = new THREE.Shape();
  if (kind === 'bat') {
    s.moveTo(0, 0);
    s.lineTo(1.1, 0.55);
    s.quadraticCurveTo(1.0, 0.2, 0.85, 0.05);
    s.quadraticCurveTo(0.7, 0.2, 0.55, -0.05);
    s.quadraticCurveTo(0.4, 0.15, 0.25, -0.1);
    s.lineTo(0, 0);
  } else if (kind === 'feather') {
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.5, 0.7, 1.15, 0.45);
    s.lineTo(1.0, 0.25);
    s.lineTo(1.1, 0.12);
    s.lineTo(0.85, 0.02);
    s.lineTo(0.9, -0.12);
    s.quadraticCurveTo(0.4, -0.15, 0, 0);
  } else {
    s.ellipse(0.45, 0.1, 0.45, 0.22, 0, Math.PI * 2, false, 0.3);
  }
  return new THREE.ShapeGeometry(s, 8);
}

// ------------------------------------------------------------------ the snake

const MAX = 220;
const WHEEL_OFFSET = new THREE.Matrix4().makeTranslation(0, -0.33, 0);
const SPIN = new THREE.Matrix4();
const SHRINK = new THREE.Matrix4();
const HULL_SCALE = new THREE.Matrix4().makeScale(1.07, 1.07, 1.07);
const HULL_M = new THREE.Matrix4();
const BLOB_M = new THREE.Matrix4();
const BLOB_GEO = new THREE.CircleGeometry(0.55, 24).rotateX(-Math.PI / 2);
let blobMat: THREE.MeshBasicMaterial | null = null;
const getBlobMat = () => (blobMat ??= new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, color: '#000000', opacity: 0.35 }));

function blobTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const r = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const DIR_ANGLE: Record<Dir, number> = { UP: 0, RIGHT: -Math.PI / 2, DOWN: Math.PI, LEFT: Math.PI / 2 };

interface Pose {
  x: Float32Array;
  z: Float32Array;
  yaw: Float32Array;
  n: number;
  t: number;
  flap: number;
  travel: number;
  f: SnakeFrame | null;
}

const CLAY_HEADS: Partial<Record<ShapeId | 'classic', HeadVariant>> = { classic: 'classic', dragon: 'dragon', ninja: 'ninja', tiger: 'tiger', kraken: 'classic', eel: 'classic', cactus: 'classic', plush: 'classic', gummy: 'classic', bee: 'classic', unicorn: 'classic', galaxy: 'classic', phoenix: 'classic' };

function tubeColor(skin: SkinItem, t: () => number): (u: number, i: number, out: THREE.Color) => THREE.Color {
  const body = new THREE.Color(skin.body);
  const head = new THREE.Color(skin.head);
  const accent = new THREE.Color(skin.accent);
  const textured = !!patternTexture(skin.pattern, skin.body, skin.accent) && skin.pattern !== 'metal' && skin.pattern !== 'ice';
  return (u, i, out) => {
    switch (skin.pattern) {
      case 'bands': {
        // soft bands: body, a lighter body, then a thin accent ring
        const k = (i * 1.2) % 3;
        return k > 2.55 ? out.copy(accent) : k > 1.3 ? out.copy(body).offsetHSL(0, 0, 0.06) : out.copy(body);
      }
      case 'gradient':
        return out.copy(head).lerp(body, Math.min(1, u * 1.6));
      case 'rainbow':
        return out.setHSL(((u * 1.4 - t() * 0.12) % 1 + 1) % 1, 0.78, 0.62);
      case 'holo':
        return out.setHSL(((u * 0.8 + t() * 0.08) % 1 + 1) % 1, 0.55, 0.84);
      default:
        if (textured) return out.setRGB(1, 1, 1);
        return out.copy(body).lerp(head, Math.max(0, 1 - u * 6) * 0.6);
    }
  };
}

export function ShapedSnake({ frame, skin, hat, trail, alwaysTrail }: { frame: () => SnakeFrame; skin: SkinItem; hat?: HatItem | null; trail?: TrailItem | null; alwaysTrail?: boolean }) {
  const def = skin.shape ? SHAPES[skin.shape] : CLASSIC_SHAPE;
  const tube = def.seg === 'tube';
  const mats = useMemo(() => {
    const m = makeSkinMaterials(skin);
    if (tube) m.body.vertexColors = true;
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
  }, [skin, def, tube]);
  const accentMat = useMemo(() => {
    const glow = skin.shape === 'mech' || skin.shape === 'phoenix' || skin.shape === 'eel';
    const plates = def.attach === 'spines';
    return new THREE.MeshStandardMaterial({ color: plates ? new THREE.Color(skin.body).lerp(new THREE.Color(skin.accent), 0.35).offsetHSL(0, 0, -0.04) : skin.accent, roughness: 0.55, metalness: skin.shape === 'train' || skin.shape === 'mech' ? 0.6 : 0, emissive: glow ? skin.accent : '#000000', emissiveIntensity: glow ? 0.8 : 0 });
  }, [skin, def]);
  const body3d = useMemo(() => (tube ? new SnakeTube() : null), [tube]);
  const segColor = useMemo(() => tubeColor(skin, () => pose.current.t), [skin]);
  useEffect(() => () => {
    mats.dispose();
    accentMat.dispose();
    body3d?.dispose();
  }, [mats, accentMat, body3d]);

  const pose = useRef<Pose>({ x: new Float32Array(MAX), z: new Float32Array(MAX), yaw: new Float32Array(MAX), n: 0, t: 0, flap: 0, travel: 0, f: null });
  const body = useRef<THREE.InstancedMesh>(null);
  const tubeMesh = useRef<THREE.Mesh>(null);
  const att = useRef<THREE.InstancedMesh>(null);
  const hull = useRef<THREE.InstancedMesh>(null);
  const blobs = useRef<THREE.InstancedMesh>(null);
  const hullMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(skin.body).multiplyScalar(0.25), side: THREE.BackSide }), [skin]);
  useEffect(() => () => hullMat.dispose(), [hullMat]);
  const head = useRef<THREE.Group>(null);
  const neck = useRef<THREE.Group>(null);
  const yawRef = useRef(0);
  const lean = useRef(0);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), e: new THREE.Euler(), c: new THREE.Color() }), []);
  const tail = useRef(new THREE.Vector3());
  const style = useMemo<TubeStyle>(() => {
    const f = () => pose.current.f;
    const bellyBase = new THREE.Color(skin.pattern === 'galaxy' || skin.pattern === 'neon' ? skin.accent : skin.body).lerp(new THREE.Color('#fff4dc'), 0.6);
    return {
      color: tubeColor(skin, () => pose.current.t),
      belly: bellyBase,
      bellyAmount: skin.pattern === 'metal' || skin.pattern === 'galaxy' || skin.pattern === 'holo' ? 0.25 : 0.75,
      radius: 0.4,
      bulge: (i) => {
        const fr = f();
        return fr ? gulp(fr, i) : 0;
      },
      squash: (u) => {
        const fr = f();
        if (!fr || fr.still || fr.low) return 1;
        const t = pose.current.t;
        if (def.squash) return 1 + Math.sin(t * 7 - u * 14) * 0.13;
        if (def.wobble) return 1 + Math.sin(t * 13 - u * 20) * 0.07;
        return 1;
      },
      floor: -0.5,
      lift: (u) => {
        if (!def.float) return 0;
        const fr = f();
        return 0.22 + (fr?.still ? 0 : Math.sin(pose.current.t * 2 - u * 6) * 0.1);
      },
    };
  }, [skin, def]);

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
    for (let i = 1; i < n; i++) {
      const dx = (P.x[i - 1] as number) - (P.x[i] as number);
      const dz = (P.z[i - 1] as number) - (P.z[i] as number);
      P.yaw[i] = Math.abs(dx) + Math.abs(dz) > 1e-3 && Math.abs(dx) + Math.abs(dz) < 1.5 ? Math.atan2(-dx, -dz) : (P.yaw[i - 1] as number);
    }
    // the head leads the turn, leans into it and settles
    let d = DIR_ANGLE[f.dir] - yawRef.current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    yawRef.current += d * Math.min(1, delta * 16);
    lean.current += ((still ? 0 : Math.max(-0.35, Math.min(0.35, d * 0.5))) - lean.current) * Math.min(1, delta * 10);
    P.yaw[0] = yawRef.current;
    const moving = f.alive && (f.t < 1 || alwaysTrail);
    P.flap += delta * (still ? 0 : f.fast ? 22 : moving ? 11 : 4);
    P.travel += delta * (moving && !still ? (f.fast ? 9 : 5) : 0);
    const visible = !f.invincible || Math.floor(t * 12) % 2 === 0;

    // gentle slither: the body sways sideways, the tail wags
    if (anim && n > 2) {
      for (let i = 1; i < n; i++) {
        const yaw = P.yaw[i] as number;
        let side = Math.sin(t * 5 - i * 0.55) * 0.07 * Math.min(1, i / 3);
        if (def.tailWag !== false && i >= n - 3) side += Math.sin(t * 8) * 0.1 * (i - (n - 4));
        P.x[i] = (P.x[i] as number) + Math.cos(yaw) * side;
        P.z[i] = (P.z[i] as number) - Math.sin(yaw) * side;
      }
    }

    const am = att.current;
    let a = 0;
    if (tube && body3d) {
      body3d.update(P.x, P.z, n, style);
      if (tubeMesh.current) tubeMesh.current.visible = visible;
      if (am && def.attach) {
        for (let i = 1; i < n - 1; i++) {
          if (def.attach === 'spines' && i % 2 === 0) continue;
          const base = Math.max(0.5, 0.9 - i * 0.012) * (1 + gulp(f, i));
          tmp.e.set(0, P.yaw[i] as number, 0);
          tmp.q.setFromEuler(tmp.e);
          tmp.p.set(P.x[i] as number, -0.5 + 0.02 + (def.float ? 0.22 : 0), P.z[i] as number);
          tmp.m.compose(tmp.p, tmp.q, tmp.s.set(base, base, base));
          tmp.m.multiply(TUBE_ATTACH);
          am.setMatrixAt(a++, tmp.m);
        }
      }
      if (n > 1) tail.current.set(P.x[n - 1] as number, -0.2, P.z[n - 1] as number);
    } else {
      const mesh = body.current;
      if (!mesh) return;
      for (let i = 1; i < n; i++) {
        const yaw = P.yaw[i] as number;
        const y = f.alive ? 0 : -0.15;
        const base = Math.max(0.58, 0.96 - i * 0.012) * (i === n - 1 ? 0.75 : 1) * (1 + gulp(f, i));
        tmp.e.set(0, yaw, 0);
        tmp.q.setFromEuler(tmp.e);
        tmp.p.set(P.x[i] as number, y + (anim ? Math.sin(t * 8 - i * 0.7) * 0.03 : 0), P.z[i] as number);
        tmp.s.set(base, base, base);
        tmp.m.compose(tmp.p, tmp.q, tmp.s);
        mesh.setMatrixAt(i - 1, tmp.m);
        const c = skin.shape === 'mech' || skin.shape === 'train' || skin.shape === 'crystal' || skin.shape === 'golem' || skin.shape === 'skeleton'
          ? tmp.c.set(skin.pattern === 'solid' || skin.pattern === 'metal' || skin.pattern === 'ice' || skin.pattern === 'glow' ? (i % 2 && skin.shape === 'mech' ? skin.head : skin.body) : '#ffffff')
          : segColor(i / Math.max(1, n - 1), i, tmp.c);
        if (def.float) tmp.p.y += 0.22 + (anim ? Math.sin(t * 2 - i * 0.4) * 0.1 : 0);
        if (anim && (def.squash || def.wobble)) {
          const k = Math.sin(t * (def.squash ? 7 : 13) - i * 0.8) * (def.squash ? 0.12 : 0.07);
          tmp.s.set(base * (1 - k * 0.6), base * (1 + k), base * (1 - k * 0.6));
          tmp.m.compose(tmp.p, tmp.q, tmp.s);
          mesh.setMatrixAt(i - 1, tmp.m);
        } else if (def.float) {
          tmp.m.compose(tmp.p, tmp.q, tmp.s);
          mesh.setMatrixAt(i - 1, tmp.m);
        }
        if (def.shimmer && anim) c.offsetHSL(Math.sin(t * 2 + i * 0.5) * 0.03, 0, Math.sin(t * 3 + i) * 0.05);
        mesh.setColorAt(i - 1, c);
        if (hull.current) {
          HULL_M.copy(tmp.m).multiply(HULL_SCALE);
          hull.current.setMatrixAt(i - 1, HULL_M);
        }
        if (blobs.current) {
          BLOB_M.makeScale(base * 1.15, 1, base * 1.15).setPosition(P.x[i] as number, -0.485, P.z[i] as number);
          blobs.current.setMatrixAt(i - 1, BLOB_M);
        }
        if (am && def.attach && i < n - 1) {
          if (def.attach === 'spines') tmp.m.multiply(SHRINK.makeScale(1, 1 - (i / Math.max(2, n)) * 0.35, 1 - (i / Math.max(2, n)) * 0.2));
          if (def.attach === 'wheels') tmp.m.multiply(WHEEL_OFFSET).multiply(SPIN.makeRotationX(P.travel * 2 + i));
          am.setMatrixAt(a++, tmp.m);
        }
        if (i === n - 1) tail.current.set(P.x[i] as number, y + 0.1, P.z[i] as number);
      }
      mesh.count = Math.max(0, n - 1);
      mesh.instanceMatrix.needsUpdate = true;
      for (const r of [hull.current, blobs.current]) {
        if (!r) continue;
        r.count = mesh.count;
        r.instanceMatrix.needsUpdate = true;
        r.visible = visible;
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.visible = visible;
    }
    if (am) {
      am.count = a;
      am.instanceMatrix.needsUpdate = true;
      am.visible = visible;
    }

    // head + neck anchors
    const h = head.current;
    if (h && n) {
      const bite = still ? 0 : Math.max(0, 1 - f.eatAge * 5);
      const hit = still ? 0 : Math.max(0, 1 - f.hitAge * 2.5);
      h.position.set(
        (P.x[0] as number) + Math.sin(t * 70) * 0.09 * hit,
        (def.float ? 0.22 : 0) + (anim ? Math.sin(t * 8) * 0.025 : 0) - (f.alive ? 0 : 0.12),
        P.z[0] as number,
      );
      h.rotation.set(0, yawRef.current, lean.current);
      h.scale.set(1 + bite * 0.16, 1 - bite * 0.12, 1 + bite * 0.1);
      h.visible = visible;
    }
    const nk = neck.current;
    if (nk && n > 1) {
      nk.position.set(P.x[1] as number, def.float ? 0.2 : tube ? -0.1 : 0, P.z[1] as number);
      nk.rotation.y = P.yaw[1] as number;
      nk.visible = visible;
    }
  });

  const clay = CLAY_HEADS[(skin.shape ?? 'classic') as ShapeId | 'classic'];
  const getFrame = () => pose.current.f;
  return (
    <group>
      {tube && body3d ? (
        <mesh ref={tubeMesh} geometry={body3d.geometry} material={mats.body} castShadow receiveShadow frustumCulled={false} />
      ) : (
        <>
          <instancedMesh ref={body} args={[SEG_GEO[def.seg as Exclude<Seg, 'tube'>], mats.body, MAX]} castShadow receiveShadow frustumCulled={false} />
          {/* a thin dark outline and a soft contact shadow, so the snake pops off the board */}
          {!def.opacity && <instancedMesh ref={hull} args={[SEG_GEO[def.seg as Exclude<Seg, 'tube'>], hullMat, MAX]} frustumCulled={false} />}
          <instancedMesh ref={blobs} args={[BLOB_GEO, getBlobMat(), MAX]} frustumCulled={false} renderOrder={1} />
        </>
      )}
      {def.attach && <instancedMesh ref={att} args={[getAttach(def.attach), accentMat, MAX]} castShadow frustumCulled={false} />}
      <group ref={head}>
        {clay ? <ClayHead skin={skin} material={mats.head} frame={getFrame} variant={clay} blocky={!tube} outline={def.opacity ? undefined : hullMat} /> : <ShapedHead skin={skin} mats={mats} accent={accentMat} pose={pose} />}
        {hat && (
          <group position={[0, 0.36 + headTop(skin.shape as ShapeId), 0.02]}>
            <HatModel hat={hat} />
          </group>
        )}
        {def.extras?.includes('moons') && <Moons pose={pose} color={skin.accent} />}
        {def.extras?.includes('scarf') && <Scarf pose={pose} color={skin.accent} />}
        {def.extras?.includes('embers') && <Breath pose={pose} color={skin.shape === 'unicorn' ? '#f0abfc' : '#fb923c'} />}
        {def.extras?.includes('smoke') && <Smoke pose={pose} />}
      </group>
      <group ref={neck}>{def.wings && (def.wings.kind === 'bat' ? <BatWings pose={pose} size={def.wings.size * 0.8} body={skin.body} bone={skin.accent} /> : <Wings pose={pose} kind={def.wings.kind} size={def.wings.size} color={skin.accent} color2={skin.body} />)}</group>
      {def.extras?.includes('sparks') && <Sparks pose={pose} color={skin.accent} />}
      {trail && <SnakeTrail trail={trail} source={tail} always={alwaysTrail} />}
    </group>
  );
}

const headTop = (s: ShapeId): number => (s === 'train' ? 0.35 : s === 'mech' ? 0.05 : s === 'dragon' ? 0.05 : 0);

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

const headBox = new RoundedBoxGeometry(0.98, 0.82, 1.0, 4, 0.26);
const snoutBox = new RoundedBoxGeometry(0.78, 0.5, 0.42, 3, 0.16);

function ShapedHead({ skin, mats, accent, pose }: { skin: SkinItem; mats: { head: THREE.Material }; accent: THREE.Material; pose: React.RefObject<Pose> }) {
  const s = skin.shape as ShapeId;
  const H = mats.head;
  const std = (c: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => <meshStandardMaterial color={c} roughness={0.5} {...extra} />;
  switch (s) {
    case 'dragon':
      return (
        <group>
          <mesh geometry={headBox} material={H} castShadow />
          <mesh material={H} position={[0, -0.08, -0.62]} scale={[1, 0.9, 1.35]} castShadow>
            <primitive object={snoutBox} attach="geometry" />
          </mesh>
          {[1, -1].map((k) => (
            <group key={k}>
              <mesh position={[0.3 * k, 0.5, 0.25]} rotation={[0.9, 0, -0.35 * k]} material={accent}>
                <coneGeometry args={[0.09, 0.55, 6]} />
              </mesh>
              <mesh position={[0.22 * k, 0.4, -0.42]} rotation={[0.4, 0, 0.2 * k]} material={accent}>
                <boxGeometry args={[0.26, 0.06, 0.12]} />
              </mesh>
              <mesh position={[0.16 * k, 0.0, -0.9]}>
                <sphereGeometry args={[0.04, 8, 8]} />
                <meshBasicMaterial color="#fb923c" />
              </mesh>
            </group>
          ))}
          <Eyes color={skin.eye} pupil="slit" pose={pose} y={0.27} />
        </group>
      );
    case 'phoenix':
      return (
        <group>
          <mesh material={H} castShadow>
            <sphereGeometry args={[0.5, 20, 16]} />
          </mesh>
          <mesh position={[0, -0.05, -0.6]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.14, 0.42, 8]} />
            {std('#fbbf24')}
          </mesh>
          {[-0.2, 0, 0.2].map((x, i) => (
            <mesh key={x} position={[x, 0.55, 0.05 + Math.abs(x)]} rotation={[-0.5, 0, x * 1.5]} material={accent}>
              <coneGeometry args={[0.07, 0.5 - i * 0.05, 5]} />
            </mesh>
          ))}
          <Eyes color={skin.eye} pose={pose} y={0.15} z={-0.32} r={0.13} />
        </group>
      );
    case 'mech':
      return (
        <group>
          <mesh material={H} castShadow>
            <boxGeometry args={[0.95, 0.75, 1.05]} />
          </mesh>
          <mesh position={[0, 0.12, -0.53]}>
            <boxGeometry args={[0.8, 0.18, 0.04]} />
            <meshStandardMaterial color={skin.eye} emissive={skin.eye} emissiveIntensity={1.4} />
          </mesh>
          <mesh position={[0, -0.2, -0.53]} material={accent}>
            <boxGeometry args={[0.6, 0.06, 0.03]} />
          </mesh>
          <mesh position={[0.3, 0.55, 0.2]} material={accent}>
            <cylinderGeometry args={[0.02, 0.02, 0.35, 6]} />
          </mesh>
          <mesh position={[0.3, 0.75, 0.2]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          {[1, -1].map((k) => (
            <mesh key={k} position={[0.49 * k, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={accent}>
              <cylinderGeometry args={[0.18, 0.18, 0.06, 12]} />
            </mesh>
          ))}
        </group>
      );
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
    case 'kraken':
      return (
        <group>
          <mesh material={H} scale={[1, 0.85, 1.15]} castShadow>
            <sphereGeometry args={[0.52, 18, 14]} />
          </mesh>
          <mesh position={[0, 0.5, 0.1]} material={accent} scale={[0.25, 1, 1.5]}>
            <coneGeometry args={[0.25, 0.5, 3]} />
          </mesh>
          <Whiskers pose={pose} color={skin.accent} />
          <Eyes color={skin.eye} pupil="slit" pose={pose} y={0.2} z={-0.35} r={0.15} />
        </group>
      );
    case 'eel':
      return (
        <group>
          <mesh material={H} scale={[0.9, 0.7, 1.35]} castShadow>
            <sphereGeometry args={[0.5, 18, 14]} />
          </mesh>
          {[0.15, -0.15, 0.3, -0.3].map((x, i) => (
            <mesh key={x} position={[x, 0.3 - i * 0.02, 0.1 + i * 0.08]}>
              <sphereGeometry args={[0.05, 8, 8]} />
              <meshBasicMaterial color={skin.accent} />
            </mesh>
          ))}
          <Eyes color={skin.eye} pose={pose} y={0.16} z={-0.42} r={0.11} x={0.22} />
        </group>
      );
    case 'galaxy':
    case 'gummy':
    case 'bee':
    case 'plush':
    case 'ghost':
    case 'unicorn':
      return (
        <group>
          <mesh material={H} castShadow scale={s === 'plush' ? [1.05, 0.95, 1] : [1, 0.92, 1.08]}>
            <sphereGeometry args={[0.53, 22, 16]} />
          </mesh>
          {s === 'bee' && <Antennae pose={pose} />}
          {s === 'plush' &&
            [1, -1].map((k) => (
              <mesh key={k} position={[0.32 * k, 0.45, 0.05]} material={H}>
                <sphereGeometry args={[0.16, 12, 10]} />
              </mesh>
            ))}
          {s === 'plush' && (
            <mesh position={[0, -0.12, -0.5]}>
              <torusGeometry args={[0.09, 0.02, 6, 16, Math.PI]} />
              {std('#1f2937')}
            </mesh>
          )}
          {s === 'unicorn' && (
            <>
              <mesh position={[0, 0.55, -0.2]} rotation={[-0.4, 0, 0]}>
                <coneGeometry args={[0.08, 0.55, 12]} />
                <meshStandardMaterial color="#fde68a" emissive="#f0abfc" emissiveIntensity={0.5} />
              </mesh>
              {[0, 1, 2, 3, 4].map((i) => (
                <mesh key={i} position={[0, 0.42 - i * 0.03, 0.05 + i * 0.12]} rotation={[0.8, 0, 0]}>
                  <coneGeometry args={[0.09, 0.32, 6]} />
                  <meshStandardMaterial color={`hsl(${i * 60}, 85%, 65%)`} />
                </mesh>
              ))}
            </>
          )}
          <Eyes color={skin.eye} pupil={s === 'plush' ? 'button' : s === 'ghost' ? 'hollow' : 'round'} pose={pose} y={0.16} z={-0.38} r={s === 'plush' ? 0.1 : 0.15} />
        </group>
      );
    case 'ninja':
      return (
        <group>
          <mesh geometry={headBox} material={H} castShadow />
          <mesh geometry={snoutBox} material={H} position={[0, -0.1, -0.56]} />
          <mesh position={[0, 0.22, 0]} material={accent}>
            <boxGeometry args={[1.02, 0.18, 1.04]} />
          </mesh>
          {[1, -1].map((k) => (
            <mesh key={k} position={[0.24 * k, 0.24, -0.52]} rotation={[0, 0, 0.25 * k]}>
              <boxGeometry args={[0.22, 0.06, 0.02]} />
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
    case 'tiger':
      return (
        <group>
          <mesh geometry={headBox} material={H} castShadow />
          <mesh geometry={snoutBox} material={H} position={[0, -0.1, -0.56]} />
          {[1, -1].map((k) => (
            <group key={k}>
              <mesh position={[0.3 * k, 0.5, 0.1]} material={H}>
                <coneGeometry args={[0.14, 0.3, 4]} />
              </mesh>
              {[-0.06, 0.04].map((y) => (
                <mesh key={y} position={[0.45 * k, y - 0.08, -0.65]} rotation={[0, 0, 0.1 * k]}>
                  <boxGeometry args={[0.4, 0.015, 0.015]} />
                  {std('#f5f5f4')}
                </mesh>
              ))}
            </group>
          ))}
          <mesh position={[0, 0, -0.78]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            {std('#f472b6')}
          </mesh>
          <Eyes color={skin.eye} pupil="slit" pose={pose} />
        </group>
      );
    case 'cactus':
      return (
        <group>
          <mesh material={H} castShadow scale={[1, 1.05, 1.1]}>
            <capsuleGeometry args={[0.42, 0.25, 6, 14]} />
          </mesh>
          <group position={[0, 0.62, 0]}>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh key={i} position={[Math.cos(i * 1.26) * 0.12, 0, Math.sin(i * 1.26) * 0.12]} scale={[1, 0.4, 1]}>
                <sphereGeometry args={[0.1, 8, 8]} />
                {std('#f472b6')}
              </mesh>
            ))}
            <mesh>
              <sphereGeometry args={[0.07, 8, 8]} />
              {std('#fde047')}
            </mesh>
          </group>
          <Eyes color={skin.eye} pupil="button" pose={pose} y={0.15} z={-0.42} r={0.08} x={0.18} />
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

function Wings({ pose, kind, size, color, color2 }: { pose: React.RefObject<Pose>; kind: 'bat' | 'feather' | 'insect'; size: number; color: string; color2: string }) {
  const geo = useMemo(() => wingShape(kind), [kind]);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: kind === 'insect' ? '#e0f2fe' : kind === 'bat' ? new THREE.Color(color2).lerp(new THREE.Color(color), 0.35) : color,
        emissive: kind === 'feather' ? color : '#000000',
        emissiveIntensity: kind === 'feather' ? 0.7 : 0,
        side: THREE.DoubleSide,
        transparent: kind === 'insect',
        opacity: kind === 'insect' ? 0.55 : 1,
        roughness: 0.6,
      }),
    [kind, color],
  );
  const bone = useMemo(() => new THREE.MeshStandardMaterial({ color: color2 }), [color2]);
  useEffect(() => () => {
    mat.dispose();
    bone.dispose();
  }, [mat, bone]);
  useFrame(() => {
    const P = pose.current;
    if (!P) return;
    const amp = kind === 'insect' ? 0.5 : 0.55;
    const a = P.f?.still ? 0.2 : Math.sin(P.flap) * amp + 0.25;
    if (left.current) left.current.rotation.z = a;
    if (right.current) right.current.rotation.z = a; // mirrored by its scale
  });
  const y = kind === 'insect' ? 0.42 : 0.3;
  return (
    <group position={[0, y, 0]} scale={size}>
      <group ref={left} position={[0.25, 0, 0]}>
        <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} castShadow />
        {kind === 'bat' && (
          <mesh material={bone} position={[0.55, 0, -0.28]} rotation={[0, 0.46, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 1.2, 5]} />
          </mesh>
        )}
      </group>
      <group ref={right} position={[-0.25, 0, 0]} scale={[-1, 1, 1]}>
        <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} castShadow />
        {kind === 'bat' && (
          <mesh material={bone} position={[0.55, 0, -0.28]} rotation={[0, 0.46, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 1.2, 5]} />
          </mesh>
        )}
      </group>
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

function Whiskers({ pose, color }: { pose: React.RefObject<Pose>; color: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const P = pose.current;
    if (!g.current || !P) return;
    g.current.children.forEach((w, k) => {
      (w as THREE.Group).children.forEach((b, i) => {
        const sway = P.f?.still ? 0 : Math.sin(P.t * 4 - i * 0.7 + k) * 0.05 * i;
        b.position.set((k % 2 ? 1 : -1) * (0.2 + i * 0.05) + sway, -0.25 - i * 0.07, -0.45 - i * 0.1);
      });
    });
  });
  return (
    <group ref={g}>
      {[0, 1].map((k) => (
        <group key={k}>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.06 - i * 0.008, 8, 8]} />
              <meshStandardMaterial color={color} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Antennae({ pose }: { pose: React.RefObject<Pose> }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const P = pose.current;
    if (g.current && P) g.current.rotation.z = P.f?.still ? 0 : Math.sin(P.t * 6) * 0.15;
  });
  return (
    <group ref={g}>
      {[1, -1].map((k) => (
        <group key={k} position={[0.18 * k, 0.4, -0.1]} rotation={[0.3, 0, -0.35 * k]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.4, 6]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
        </group>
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

// ------------------------------------------------------------------ dragon wings: membrane between finger bones

function membrane(points: [number, number][], scallop: boolean): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  sh.moveTo(points[0]![0], points[0]![1]);
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i]!;
    const [px, py] = points[i - 1]!;
    if (scallop && i > 1) {
      // a curved scallop between finger tips, pulled toward the wing root
      sh.quadraticCurveTo((x + px) / 2 - 0.08, (y + py) / 2 - 0.02, x, y);
    } else sh.lineTo(x, y);
  }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 8 });
  return g.rotateX(Math.PI / 2).translate(0, 0.015, 0);
}

function bone(from: [number, number], to: [number, number]): { pos: [number, number, number]; rot: [number, number, number]; len: number } {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  return { pos: [(from[0] + to[0]) / 2, 0.02, (from[1] + to[1]) / 2], rot: [0, -Math.atan2(dz, dx), Math.PI / 2], len };
}

const WING = {
  // inner panel: root to wrist (x outward, z backward)
  inner: [[0, -0.05], [0.62, -0.1], [0.62, 0.22], [0.2, 0.42], [0, 0.3]] as [number, number][],
  // outer panel from the wrist: finger tips
  tips: [[0.55, -0.22], [0.62, 0.22], [0.32, 0.58]] as [number, number][],
};

function BatWings({ pose, size, body, bone: boneColor }: { pose: React.RefObject<Pose>; size: number; body: string; bone: string }) {
  const geos = useMemo(() => {
    const inner = membrane(WING.inner, false);
    const outer = membrane([[0, -0.1], ...WING.tips, [-0.42, 0.42], [0, 0.22]], true);
    return { inner, outer };
  }, []);
  const mats = useMemo(() => ({
    skin: new THREE.MeshStandardMaterial({ color: new THREE.Color(body).lerp(new THREE.Color('#1a0f0f'), 0.35), roughness: 0.75, side: THREE.DoubleSide }),
    bone: new THREE.MeshStandardMaterial({ color: new THREE.Color(boneColor).lerp(new THREE.Color(body), 0.45), roughness: 0.5 }),
  }), [body, boneColor]);
  useEffect(() => () => {
    geos.inner.dispose();
    geos.outer.dispose();
    mats.skin.dispose();
    mats.bone.dispose();
  }, [geos, mats]);
  const roots = useRef<THREE.Group[]>([]);
  const tipsRef = useRef<THREE.Group[]>([]);
  useFrame(() => {
    const P = pose.current;
    if (!P) return;
    const still = P.f?.still;
    const a = still ? 0.35 : Math.sin(P.flap) * 0.6 + 0.3;
    // the outer wing lags behind and curls: follow-through
    const b = still ? -0.2 : Math.sin(P.flap - 0.9) * 0.55 - 0.1;
    for (const r of roots.current) if (r) r.rotation.z = a;
    for (const t of tipsRef.current) if (t) t.rotation.set(0, still ? 0 : Math.sin(P.flap - 0.9) * 0.12, b);
  });
  const boneGeo = useMemo(() => new THREE.CapsuleGeometry(0.024, 1, 4, 8), []);
  const bones = (list: [number, number][], origin: [number, number]) =>
    list.map((tip, i) => {
      const b = bone(origin, tip);
      return <mesh key={i} geometry={boneGeo} material={mats.bone} position={b.pos} rotation={b.rot} scale={[1, b.len, 1]} castShadow />;
    });
  return (
    <group position={[0, 0.42, 0.18]} scale={size}>
      {[1, -1].map((side, i) => (
        <group key={side} scale={[side, 1, 1]}>
          <group ref={(g) => { if (g) roots.current[i] = g; }} position={[0.22, 0, 0]}>
            <mesh geometry={geos.inner} material={mats.skin} castShadow />
            {bones([[0.62, -0.1]], [0, -0.05])}
            <group ref={(g) => { if (g) tipsRef.current[i] = g; }} position={[0.62, 0, -0.1]}>
              <mesh geometry={geos.outer} material={mats.skin} castShadow />
              {bones(WING.tips, [0, 0])}
              <mesh geometry={boneGeo} material={mats.bone} position={[0, 0.02, 0]} scale={[1.4, 0.08, 1.4]} />
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}
