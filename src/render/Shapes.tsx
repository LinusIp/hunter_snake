/**
 * The block bodies of the concept skins (the mech; the dragons and the phoenix until their sculpted parts load) and
 * of the evolution stages: clay blocks with a darker underside, tapering to a tail tip, a head with character, and
 * the model's own parts (see src/render/models). Every other skin is the plain BlockSnake. Procedural and
 * instanced; reduced motion shows a still pose, low quality drops the per-block animation and the particles.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { HatItem, ShapeId, SkinItem, TrailItem } from '../shared/catalog.ts';
import type { Dir, Vec } from '../game/types.ts';
import { gulp, SnakeTrail, type SnakeFrame } from './Snake.tsx';
import { HatModel } from './Hats.tsx';
import { bandMul, clay, geo, gloss, glow as glowMat, matte as matteMat, merge, pillow, wedge } from './models/clay.ts';
import { BLOCK_SHAPES } from './models/BlockSnake.tsx';
import { lookFor, type Look } from './models/looks.ts';
import type { Spine } from './models/SculptDragon.tsx';
import { CuteHead, DragonHead, MechHead, PhoenixHead } from './models/Heads.tsx';
import { BatWings, FeatherWings } from './models/Wings.tsx';
import { blockScrews, chamferBox } from './models/mech.ts';
import { featherGeo } from './models/feathers.ts';
import { MAX_STAGE, stageParts } from './models/stages.ts';
import { Crown, EGG_TOOTH, Frill, LEGS_GEO, Mane } from './models/EvoParts.tsx';
import { GlbHead, GlbWings, PartView, useSkinParts } from './models/Glb.tsx';
import { Burst } from './models/Breath.tsx';
import { emberFlake } from './models/sprites.ts';
import { FloatCloud } from './models/FloatCloud.tsx';

interface ShapeDef {
  plates?: boolean;
  wings?: 'bat' | 'feather';
  tailWag?: boolean;
  shimmer?: boolean;
}

/** An evolution stage of a skin with no shape of its own. */
const PLAIN_SHAPE: ShapeDef = { tailWag: true };
const CONCEPT_SHAPES: Partial<Record<ShapeId, ShapeDef>> = {
  dragon: { plates: true, wings: 'bat', tailWag: true },
  phoenix: { wings: 'feather' },
  mech: { shimmer: true },
};
/** Every shape there is a model for (the catalog test checks each shaped skin against it). */
export const SHAPES = { ...BLOCK_SHAPES, ...CONCEPT_SHAPES };

// ------------------------------------------------------------------ shared geometry

const SPINE_GEO = () =>
  geo('dorsal-spine', () => {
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
  });

// ------------------------------------------------------------------ the snake

const MAX = 220;
const SHRINK = new THREE.Matrix4();
const OFFSET = new THREE.Matrix4();
const BLOB_M = new THREE.Matrix4();
const BLOB_GEO = new THREE.CircleGeometry(0.55, 24).rotateX(-Math.PI / 2);
let blobMat: THREE.MeshBasicMaterial | null = null;
const getBlobMat = () => (blobMat ??= new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, color: '#000000', opacity: 0.32 }));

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

export interface Pose {
  x: Float32Array;
  z: Float32Array;
  y: Float32Array;
  yaw: Float32Array;
  /** per-block scale (the taper and the gulp) */
  s: Float32Array;
  n: number;
  t: number;
  flap: number;
  travel: number;
  f: SnakeFrame | null;
}

/** Shared block geometry for a look: soft pillowy clay blocks, or chamfered armour for the mech. */
function blockGeo(look: Look): THREE.BufferGeometry {
  const [w, h, l] = look.block;
  if (look.face === 'mech') return geo(`blk-mech-${w}-${h}-${l}`, () => chamferBox(w, h, l, 0.15, 0.04));
  // crisp bevelled cubes, as in the original game (the user's rule: the snake stays blocky)
  return geo(`blk-${w}-${h}-${l}`, () => new RoundedBoxGeometry(w, h, l, 4, 0.17));
}
function jointGeo(look: Look): THREE.BufferGeometry {
  const [w, h] = look.block;
  if (look.face === 'mech') return geo(`jnt-mech-${h}`, () => new THREE.CylinderGeometry(h * 0.36, h * 0.36, 0.6, 20).rotateX(Math.PI / 2));
  return geo(`jnt-${w}-${h}`, () => new RoundedBoxGeometry(w * 0.62, h * 0.62, 0.6, 3, 0.1));
}
const PLATE_GEO = () => geo('gold-plate', () => pillow(new RoundedBoxGeometry(0.54, 0.17, 0.5, 4, 0.065), 0.14).translate(0, 0.03, 0));
const RING_GEO = () => geo('mech-ring', () => new THREE.TorusGeometry(0.3, 0.045, 10, 36));
const SPIKE_GEO = () =>
  geo('tail-spike', () => {
    const cone = new THREE.ConeGeometry(0.26, 0.62, 24, 1).rotateX(Math.PI / 2).translate(0, 0, 0.36);
    const collar = new THREE.TorusGeometry(0.22, 0.06, 10, 24).translate(0, 0, 0.06);
    return merge([cone.toNonIndexed(), collar.toNonIndexed()]);
  });
const NUB_GEO = () => geo('tail-nub', () => new THREE.SphereGeometry(0.3, 20, 14).scale(1, 0.85, 1.3).translate(0, 0, 0.18));
const MECH_TIP_GEO = () => geo('tail-mech', () => wedge(0.5, 0.36, 0.56, 0.06, 0.55, 0.45, 2).rotateY(Math.PI).translate(0, 0, 0.3));
const MECH_TIP_GLOW = () => geo('tail-mech-glow', () => new THREE.BoxGeometry(0.16, 0.1, 0.06).translate(0, 0.02, 0.58));

export interface ShapedProps {
  frame: () => SnakeFrame;
  skin: SkinItem;
  hat?: HatItem | null;
  trail?: TrailItem | null;
  alwaysTrail?: boolean;
  /** Evolution stage 0..6 (see models/stages.ts: hatchling snake .. oasis guardian). Leave out for the skin as sold. */
  stage?: number;
  /** A pose off the board for the sculpted dragons (the shop's stance). */
  spine?: Spine;
  /** Override the skin's look (the evolution palette). */
  look?: Look;
}

export function ShapedSnake({ frame, skin, hat, trail, alwaysTrail, stage, look: lookProp }: ShapedProps) {
  const def = (skin.shape && CONCEPT_SHAPES[skin.shape]) || PLAIN_SHAPE;
  const look = useMemo(() => lookProp ?? lookFor(skin), [lookProp, skin]);
  const evo = stage !== undefined ? Math.max(0, Math.min(MAX_STAGE, stage)) : null;
  const EP = useMemo(() => (evo === null ? null : stageParts(evo)), [evo]);
  const face = EP ? EP.face : look.face;
  const low = frame().low ?? false;
  const calm = !!alwaysTrail;
  const [bw, bh, bl] = look.block;
  const bandAt = -bh / 2 + bh * (look.face === 'phoenix' ? 0.5 : 0.36);

  const mats = useMemo(() => {
    // plain clay in the look's colours (the block colours come per instance)
    const metal = look.face === 'mech';
    const banded = face === 'cute' || face === 'phoenix';
    return {
      body: clay({ color: '#ffffff', low, band: bandMul(look.top, look.band), bandAt, roughness: metal ? 0.42 : 0.62, metalness: metal ? 0.55 : 0, sheen: metal ? 0 : 0.55 }),
      head: clay({ color: look.head, low, band: banded ? bandMul(look.head, look.band) : null, bandAt: face === 'cute' ? -0.2 : -0.1, roughness: metal ? 0.42 : 0.62, metalness: metal ? 0.45 : 0 }),
    };
  }, [look, low, bandAt, face]);
  const accentMat = useMemo(() => clay({ color: look.plate ?? '#c39a45', roughness: 0.42, metalness: 0.35, sheen: 0.3, low }), [look, low]);
  const tailMat = useMemo(() => {
    if (look.tail === 'spike') return clay({ color: look.tailColor, roughness: 0.42, metalness: 0.35, low });
    if (look.tail === 'mech') return clay({ color: look.tailColor, roughness: 0.42, metalness: 0.5, low });
    if (look.tail === 'round') return clay({ color: look.top, low, band: bandMul(look.top, look.band), bandAt: -0.06 });
    return null;
  }, [look, low]);
  const jointMat = useMemo(() => (look.face === 'mech' ? clay({ color: '#1f2226', roughness: 0.4, metalness: 0.6, low }) : null), [look, low]);
  useEffect(() => () => {
    mats.body.dispose();
    mats.head.dispose();
    accentMat.dispose();
    tailMat?.dispose();
    jointMat?.dispose();
  }, [mats, accentMat, tailMat, jointMat]);

  const pose = useRef<Pose>({ x: new Float32Array(MAX), z: new Float32Array(MAX), y: new Float32Array(MAX), yaw: new Float32Array(MAX), s: new Float32Array(MAX), n: 0, t: 0, flap: 0, travel: 0, f: null });
  const body = useRef<THREE.InstancedMesh>(null);
  const att = useRef<THREE.InstancedMesh>(null);
  const blobs = useRef<THREE.InstancedMesh>(null);
  const joints = useRef<THREE.InstancedMesh>(null);
  const rings = useRef<THREE.InstancedMesh>(null);
  const screws = useRef<THREE.InstancedMesh>(null);
  const tailTip = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const neck = useRef<THREE.Group>(null);
  const yawRef = useRef(0);
  const lean = useRef(0);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), e: new THREE.Euler(), c: new THREE.Color(), top: new THREE.Color(look.top), alt: new THREE.Color(look.alt), red: new THREE.Color('#ff3b2f') }), [look]);
  const tail = useRef(new THREE.Vector3());
  const mech = look.face === 'mech';
  // sculpted parts (Tripo), when this skin has them and they have loaded; not for evolution stages
  const glb = useSkinParts(stage === undefined && !lookProp ? skin.id : '');
  const glbBlocks = useRef<THREE.InstancedMesh[]>([]);
  const plates = !!def.plates && (!EP || EP.plates > 0 || !!EP.crest);
  const crest = !!EP?.crest;
  const legs = useRef<THREE.InstancedMesh>(null);
  const legAt = (i: number, n: number) => !!EP?.legs && n > 4 && (i === 1 || i === 3);

  useFrame((state, delta) => {
    const f = frame();
    const P = pose.current;
    P.f = f;
    const t = state.clock.elapsedTime;
    P.t = t;
    const bandU = (mats.body.userData.band as { uBandGlow?: { value: THREE.Color } } | undefined)?.uBandGlow;
    if (bandU) bandU.value.setRGB(1, 0.42, 0.08).multiplyScalar(EP?.bellyGlow ? 0.55 + (f.still ? 0 : Math.sin(t * 3) * 0.15) : 0);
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
    P.yaw[0] = n > 1 && calm ? (P.yaw[1] as number) : yawRef.current;
    const moving = f.alive && (f.t < 1 || calm);
    P.flap += delta * (still ? 0 : f.fast ? 20 : moving ? 10 : 4);
    P.travel += delta * (moving && !still ? (f.fast ? 9 : 5) : 0);
    const visible = !f.invincible || Math.floor(t * 12) % 2 === 0;
    const hit = still ? 0 : Math.max(0, 1 - f.hitAge * 2.5);

    // the taper: full-size blocks, then a smooth run down to a thin tail
    const thin = look.thin + (1 - look.thin) * Math.max(0, (6 - n) / 10);
    const tailLen = Math.min(11, Math.max(2, (n - 1) * 0.72));
    for (let i = 1; i < n; i++) {
      const k = n - 1 - i;
      P.s[i] = (thin + (1 - thin) * Math.pow(Math.min(1, k / tailLen), 0.85)) * (1 + gulp(f, i));
    }

    // body wave: a sideways slither and a soft rise and fall that runs down the body; on the pedestal, a slow sway
    if (!still && n > 2) {
      for (let i = 1; i < n; i++) {
        const yaw = P.yaw[i] as number;
        const k = Math.min(1, i / 3);
        let side = f.low ? 0 : calm ? Math.sin(t * 1.6 - i * 0.5) * 0.09 * k : Math.sin(t * 5 - i * 0.55) * 0.07 * k;
        if (def.tailWag !== false && i >= n - 3 && !f.low) side += Math.sin(t * (calm ? 3 : 8)) * 0.1 * (i - (n - 4));
        side += hit * Math.sin(t * 60 + i) * 0.06;
        P.x[i] = (P.x[i] as number) + Math.cos(yaw) * side;
        P.z[i] = (P.z[i] as number) - Math.sin(yaw) * side;
      }
    }

    const mesh = body.current;
    if (!mesh) return;
    const am = att.current;
    let a = 0;
    for (let i = 1; i < n; i++) {
      const yaw = P.yaw[i] as number;
      const s = P.s[i] as number;
      const wave = anim ? Math.sin(t * (calm ? 2.2 : 8) - i * 0.7) * (calm ? 0.04 : 0.025) : 0;
      const y = -0.5 + (bh / 2) * s + 0.02 + wave * s + (f.alive ? 0 : -0.1);
      P.y[i] = y;
      tmp.e.set(anim && !calm ? Math.cos(t * 8 - i * 0.7) * 0.05 : 0, yaw, 0);
      tmp.q.setFromEuler(tmp.e);
      tmp.p.set(P.x[i] as number, y, P.z[i] as number);
      tmp.s.set(s, s, s);
      // small tail blocks stay long enough to keep the chain closed on the grid
      tmp.s.z = tmp.s.z + (1 - Math.min(1, tmp.s.z)) * 0.55;
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      mesh.setMatrixAt(i - 1, tmp.m);
      if (legs.current && legAt(i, n)) legs.current.setMatrixAt(i === 1 ? 0 : 1, tmp.m);
      const c = tmp.c.copy(i % 2 ? tmp.alt : tmp.top);
      if (def.shimmer && anim) c.offsetHSL(Math.sin(t * 2 + i * 0.5) * 0.03, 0, Math.sin(t * 3 + i) * 0.05);
      if (hit > 0) c.lerp(tmp.red, hit * 0.45 * (Math.floor(t * 14) % 2));
      mesh.setColorAt(i - 1, c);
      if (joints.current) {
        // a smaller block bridges the gap to the one in front, so the body is one chain
        const gx = (P.x[i - 1] as number) - (P.x[i] as number);
        const gz = (P.z[i - 1] as number) - (P.z[i] as number);
        const js = i === 1 ? s : ((P.s[i - 1] as number) + s) / 2;
        const k = Math.hypot(gx, gz) < 1.5 ? js : 0;
        const jy = i === 1 ? y : ((P.y[i - 1] as number) + y) / 2;
        tmp.p.set((P.x[i] as number) + gx / 2, jy, (P.z[i] as number) + gz / 2);
        tmp.e.set(0, Math.atan2(-gx, -gz), 0);
        tmp.q.setFromEuler(tmp.e);
        OFFSET.compose(tmp.p, tmp.q, tmp.s.set(k, k, k && 1));
        joints.current.setMatrixAt(i - 1, OFFSET);
        joints.current.setColorAt(i - 1, c);
        if (rings.current) {
          rings.current.setMatrixAt(i - 1, OFFSET);
        }
      }
      if (screws.current) screws.current.setMatrixAt(i - 1, tmp.m);
      if (blobs.current) {
        const lift = Math.max(0, y - (-0.5 + (bh / 2) * s));
        const bs = lift > 0.6 ? 0 : s * 1.15;
        BLOB_M.makeScale(bs, 1, bs).setPosition(P.x[i] as number, -0.485, P.z[i] as number);
        blobs.current.setMatrixAt(i - 1, BLOB_M);
      }
      if (am && plates) {
        if (crest) {
          // the horned snake's scaly crest: a small spine on every other block
          if (i % 2 === 0 || i === n - 1) continue;
          tmp.m.multiply(SHRINK.makeScale(0.7, 0.7 * (1 - (i / Math.max(2, n)) * 0.35), 0.7));
        } else {
          // one flat gold plate on each block, shrinking towards the tail
          const u = i / Math.max(2, n - 1);
          const ps = (EP ? EP.plates : 1) * (1 - u * 0.2);
          tmp.m.multiply(OFFSET.compose(tmp.p.set(0, bh / 2 - 0.01, -0.02), tmp.q.identity(), tmp.s.set(ps, 1, ps)));
        }
        am.setMatrixAt(a++, tmp.m);
      }
    }
    // the tail tip sits behind the last block
    const tt = tailTip.current;
    if (tt) {
      tt.visible = visible && n > 1;
      if (n > 1) {
        const j = n - 1;
        const s = P.s[j] as number;
        const yaw = P.yaw[j] as number;
        tt.position.set((P.x[j] as number) + Math.sin(yaw) * (bl / 2) * s, P.y[j] as number, (P.z[j] as number) + Math.cos(yaw) * (bl / 2) * s);
        tt.rotation.set(0, yaw + (anim ? Math.sin(t * (calm ? 3 : 8)) * 0.25 : 0), 0);
        tt.scale.setScalar(s * (EP && look.tail === 'spike' ? EP.tail : 1));
        tail.current.set(tt.position.x, tt.position.y + 0.1, tt.position.z);
      }
    } else if (n > 1) tail.current.set(P.x[n - 1] as number, 0.1, P.z[n - 1] as number);
    if (legs.current) {
      legs.current.count = n > 4 ? 2 : 0;
      legs.current.instanceMatrix.needsUpdate = true;
      for (let k = 0; k < 2; k++) legs.current.setColorAt(k, tmp.c.copy(tmp.top));
      if (legs.current.instanceColor) legs.current.instanceColor.needsUpdate = true;
      legs.current.visible = visible;
    }
    const count = Math.max(0, n - 1);
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.visible = visible && !glb.block;
    // sculpted blocks take the procedural blocks' places
    for (const gm of glbBlocks.current) {
      if (!gm) continue;
      gm.instanceMatrix.array.set(mesh.instanceMatrix.array.subarray(0, count * 16));
      gm.count = count;
      gm.instanceMatrix.needsUpdate = true;
      gm.visible = visible;
    }
    for (const r of [blobs.current, joints.current, rings.current, screws.current]) {
      if (!r) continue;
      r.count = count;
      r.instanceMatrix.needsUpdate = true;
      if (r.instanceColor) r.instanceColor.needsUpdate = true;
      r.visible = visible;
    }
    if (am) {
      am.count = a;
      am.instanceMatrix.needsUpdate = true;
      am.visible = visible;
    }

    // head and neck anchors
    const h = head.current;
    if (h && n) {
      const bite = still ? 0 : Math.max(0, 1 - f.eatAge * 5);
      const idle = calm && !still ? Math.sin(t * 1.3) : 0;
      h.position.set(
        (P.x[0] as number) + Math.sin(t * 70) * 0.08 * hit,
        (anim ? Math.sin(t * (calm ? 2.2 : 8)) * 0.025 : 0) - (f.alive ? 0 : 0.12) + (calm ? 0.1 + idle * 0.05 : 0) + 0.04,
        P.z[0] as number,
      );
      h.rotation.set(calm ? -0.12 + idle * 0.05 : 0, yawRef.current + (calm ? Math.sin(t * 0.8) * 0.18 : 0) + hit * Math.sin(t * 50) * 0.12, lean.current + (calm ? Math.sin(t * 1.1) * 0.05 : 0));
      h.scale.set(1 + bite * 0.16, 1 - bite * 0.12, 1 + bite * 0.1);
      h.visible = visible;
    }
    const nk = neck.current;
    if (nk && n > 1) {
      nk.position.set(P.x[1] as number, (P.y[1] as number) ?? 0, P.z[1] as number);
      nk.rotation.y = P.yaw[1] as number;
      nk.scale.setScalar(P.s[1] as number);
      nk.visible = visible;
    }
  });

  const getFrame = () => pose.current.f;
  const wingSize = EP ? EP.wings : 1;
  const headTopY = face === 'dragon' ? 0.62 : face === 'phoenix' ? 0.72 : face === 'mech' ? 0.58 : 0.5;
  return (
    <group>
      <instancedMesh ref={body} args={[blockGeo(look), mats.body, MAX]} castShadow receiveShadow frustumCulled={false} />
      {glb.block?.batches.map((b, i) => (
        <instancedMesh key={i} ref={(m) => { if (m) glbBlocks.current[i] = m; }} args={[b.geometry, b.material, MAX]} castShadow receiveShadow frustumCulled={false} />
      ))}
      {!glb.block && <instancedMesh ref={joints} args={[jointGeo(look), jointMat ?? mats.body, MAX]} receiveShadow frustumCulled={false} />}
      {mech && <instancedMesh ref={rings} args={[RING_GEO(), glowMat(look.iris, 2.2), MAX]} frustumCulled={false} />}
      {mech && <instancedMesh ref={screws} args={[geo(`mech-screws-${bw}`, () => blockScrews(bw, bh, bl)), matteMat('#24272a', 0.35, 0.8), MAX]} frustumCulled={false} />}
      <instancedMesh ref={blobs} args={[BLOB_GEO, getBlobMat(), MAX]} frustumCulled={false} renderOrder={1} />
      {plates && !glb.block && <instancedMesh key={crest ? 'crest' : 'att'} ref={att} args={[crest ? SPINE_GEO() : PLATE_GEO(), accentMat, MAX]} castShadow frustumCulled={false} />}
      {!!EP?.legs && <instancedMesh ref={legs} args={[LEGS_GEO(), mats.body, 4]} castShadow frustumCulled={false} />}
      {look.tail !== 'none' && (
        <group ref={tailTip}>
          {glb.tail && <PartView part={glb.tail} />}
          {look.tail === 'spike' && tailMat && !glb.tail && <mesh geometry={SPIKE_GEO()} material={tailMat} castShadow />}
          {look.tail === 'round' && tailMat && <mesh geometry={NUB_GEO()} material={tailMat} castShadow />}
          {look.tail === 'mech' && tailMat && (
            <>
              <mesh geometry={MECH_TIP_GEO()} material={tailMat} castShadow />
              <mesh geometry={MECH_TIP_GLOW()} material={glowMat(look.iris, 2.4)} />
            </>
          )}
          {look.tail === 'flame' && <FlameTail frame={getFrame} low={low} />}
        </group>
      )}
      <group ref={head}>
        {glb.head && (
          <>
            <GlbHead part={glb.head} frame={getFrame} />
            {face === 'dragon' && <Burst frame={getFrame} at={[0, 0.0, -1.15]} dir={[0, 0.12, -1]} />}
          </>
        )}
        {!glb.head && face === 'dragon' && <DragonHead frame={getFrame} look={look} mat={mats.head} calm={calm} low={low} horns={EP ? EP.horns : 1} fierce={EP ? EP.fierce : 1} goldHorns={EP?.goldHorns} smoke={EP?.smoke} />}
        {!glb.head && face === 'cute' && <CuteHead frame={getFrame} look={look} mat={mats.head} calm={calm} low={low} nubs={EP ? EP.nubs : 0} brows={!!EP?.brows} />}
        {EP?.eggTooth && <mesh geometry={EGG_TOOTH()} material={gloss('#fffaf0')} position={[0, 0.2, -0.5]} />}
        {!!EP?.frill && <Frill color={look.band} rib={look.plate ?? '#c39a45'} frame={getFrame} />}
        {EP?.crown && <Crown />}
        {!!EP?.mane && <Mane frame={getFrame} />}
        {!glb.head && face === 'phoenix' && <PhoenixHead frame={getFrame} look={look} mat={mats.head} calm={calm} low={low} />}
        {!glb.head && face === 'mech' && <MechHead frame={getFrame} look={look} mat={mats.head} calm={calm} low={low} />}
        {hat && (
          <group position={[0, headTopY, 0.02]}>
            <HatModel hat={hat} />
          </group>
        )}
      </group>
      <group ref={neck}>
        {glb.wing && <GlbWings part={glb.wing} pose={pose} calm={calm} />}
        {!glb.wing && def.wings === 'bat' && wingSize > 0.01 && <BatWings pose={pose} calm={calm} low={low} size={wingSize} membrane={look.membrane} bone={look.bone} opacity={look.wingOpacity} />}
        {!glb.wing && def.wings === 'feather' && <FeatherWings pose={pose} calm={calm} low={low} size={calm ? 1 : 0.72} />}
      </group>
      {skin.shape === 'phoenix' && <EmberCloud pose={pose} />}
      {look.particles && <FloatCloud pose={pose} kind={look.particles} />}
      {trail && <SnakeTrail trail={trail} source={tail} always={alwaysTrail} />}
    </group>
  );
}

/** The phoenix's tail: a fan of flame feathers that flickers. */
function FlameTail({ frame, low }: { frame: () => SnakeFrame | null; low: boolean }) {
  const g = useRef<THREE.Group>(null);
  const geoA = useMemo(() => featherGeo(0.75, 0.24, ['#e0401c', '#f57a22', '#ffd04f']), []);
  const geoB = useMemo(() => featherGeo(0.6, 0.2, ['#f06020', '#ffa534', '#fff0a0']), []);
  const mat = useMemo(() => {
    const m = clay({ vertexColors: true, emissive: '#ff7a1a', emissiveIntensity: 0.3, low });
    m.side = THREE.DoubleSide;
    return m;
  }, [low]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((s) => {
    const f = frame();
    if (!g.current || f?.still) return;
    const t = s.clock.elapsedTime;
    g.current.children.forEach((c, i) => {
      c.rotation.z = (i - 2) * 0.42 + Math.sin(t * 9 + i * 1.7) * 0.08;
    });
  });
  return (
    <group ref={g} position={[0, 0.05, 0.1]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} geometry={i % 2 ? geoB : geoA} material={mat} rotation={[0, 0, (i - 2) * 0.42]} />
      ))}
    </group>
  );
}

/** Embers drifting up off the phoenix's back. */
function EmberCloud({ pose }: { pose: React.RefObject<Pose> }) {
  const N = 40;
  const data = useMemo(() => {
    const pos = new Float32Array(N * 3).fill(-99);
    const col = new Float32Array(N * 3);
    const life = new Float32Array(N);
    const vel = new Float32Array(N * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { pos, col, life, vel, g, acc: 0, next: 0 };
  }, []);
  const mat = useMemo(() => new THREE.PointsMaterial({ size: 0.3, map: emberFlake(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useEffect(() => () => {
    data.g.dispose();
    mat.dispose();
  }, [data, mat]);
  const ref = useRef<THREE.Points>(null);
  const c = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    const P = pose.current;
    const pts = ref.current;
    if (!P?.f || !pts) return;
    const off = !!P.f.still || !!P.f.low;
    pts.visible = !off;
    if (off || P.n < 2) return;
    const D = data;
    D.acc += dt * 26;
    while (D.acc >= 1) {
      D.acc -= 1;
      const i = D.next;
      D.next = (D.next + 1) % N;
      const k = 1 + Math.floor(Math.random() * (P.n - 1));
      D.pos.set([(P.x[k] as number) + (Math.random() - 0.5) * 0.9, (P.y[k] as number) + 0.2 + Math.random() * 0.3, (P.z[k] as number) + (Math.random() - 0.5) * 0.9], i * 3);
      D.vel.set([(Math.random() - 0.5) * 0.3, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 0.3], i * 3);
      D.life[i] = 1;
      c.setHSL(0.05 + Math.random() * 0.06, 1, 0.5);
      D.col.set([c.r, c.g, c.b], i * 3);
    }
    for (let i = 0; i < N; i++) {
      const l = D.life[i] as number;
      if (l <= 0) continue;
      D.life[i] = l - dt * 0.8;
      for (let k = 0; k < 3; k++) D.pos[i * 3 + k] = (D.pos[i * 3 + k] as number) + (D.vel[i * 3 + k] as number) * dt;
      D.pos[i * 3] = (D.pos[i * 3] as number) + Math.sin(P.t * 3 + i) * dt * 0.2;
      for (let k = 0; k < 3; k++) D.col[i * 3 + k] = (D.col[i * 3 + k] as number) * (1 - dt * 1.1);
      if ((D.life[i] as number) <= 0) D.pos[i * 3 + 1] = -99;
    }
    (D.g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (D.g.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  });
  return <points ref={ref} geometry={data.g} material={mat} frustumCulled={false} />;
}
