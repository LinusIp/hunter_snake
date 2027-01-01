/**
 * The snake's body for every skin. Soft clay blocks with a darker underside band, tapering to a thin tail that
 * ends in a tip; a head with character; and the skin's own parts (wings that beat with the speed, gold plates,
 * glowing joints, scarves, moons, wheels, sparks...). The dragon, phoenix, mecha and default snake match the
 * concept art in docs/concepts (see src/render/models). Everything is procedural and instanced; reduced motion
 * shows a still pose, low quality drops the per-block animation and the particles.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { HatItem, ShapeId, SkinItem, TrailItem } from '../shared/catalog.ts';
import type { Dir, Vec } from '../game/types.ts';
import { gulp, makeSkinMaterials, SnakeTrail, type SnakeFrame } from './Snake.tsx';
import { ClayHead, type HeadVariant } from './ClayHead.tsx';
import { patternTexture } from './textures.ts';
import { HatModel } from './Hats.tsx';
import { bandMul, clay, geo, gloss, glow as glowMat, matte as matteMat, merge, pillow, wedge, withBand } from './models/clay.ts';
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
import { emberFlake, particleMaterial, softDot } from './models/sprites.ts';

type Seg = 'tube' | 'box' | 'sphere' | 'octa' | 'rock' | 'wagon' | 'vertebra' | 'capsule';
type Attach = 'armour' | 'spines' | 'feathers' | 'plates' | 'ribs' | 'fins' | 'wheels' | 'thorns';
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
const PLAIN_SHAPE: ShapeDef = { seg: 'box', tailWag: true };

export const SHAPES: Record<ShapeId, ShapeDef> = {
  dragon: { seg: 'box', attach: 'armour', wings: { kind: 'bat', size: 1 }, extras: ['embers'], tailWag: true },
  phoenix: { seg: 'box', wings: { kind: 'feather', size: 1.55 }, extras: ['embers'] },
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
    case 'armour': return PLATE_GEO();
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
const OFFSET = new THREE.Matrix4();
const BLOB_M = new THREE.Matrix4();
const AX = new THREE.Vector3();
const AY = new THREE.Vector3();
const AZ = new THREE.Vector3();
const BASIS = new THREE.Matrix4();
const QB = new THREE.Quaternion();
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

/** The concept skins take their colours from their look; the others keep their catalog pattern. */
const CONCEPT = new Set(['dragon', 'phoenix', 'mech']);
const isConcept = (skin: SkinItem) => (skin.shape ? CONCEPT.has(skin.shape) : skin.id === 'classic');

/** Shared block geometry for a look: soft pillowy clay blocks, or chamfered armour for the mech. */
function blockGeo(look: Look, seg: Seg): THREE.BufferGeometry {
  const [w, h, l] = look.block;
  if (look.face === 'mech') return geo(`blk-mech-${w}-${h}-${l}`, () => chamferBox(w, h, l, 0.15, 0.04));
  if (seg !== 'box' && seg !== 'wagon') return SEG_GEO[seg as Exclude<Seg, 'tube'>];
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
  // the default snake is plain cubes, as in the concept art; the other classic skins keep their spines
  const def = skin.shape ? SHAPES[skin.shape] : skin.id === 'classic' ? PLAIN_SHAPE : CLASSIC_SHAPE;
  const look = useMemo(() => lookProp ?? lookFor(skin), [lookProp, skin]);
  const concept = isConcept(skin) || !!lookProp;
  const evo = stage !== undefined ? Math.max(0, Math.min(MAX_STAGE, stage)) : null;
  const EP = useMemo(() => (evo === null ? null : stageParts(evo)), [evo]);
  const face = EP ? EP.face : look.face;
  const low = frame().low ?? false;
  const calm = !!alwaysTrail;
  const [bw, bh, bl] = look.block;
  const bandAt = -bh / 2 + bh * (look.face === 'phoenix' ? 0.5 : 0.36);

  const mats = useMemo(() => {
    const m = makeSkinMaterials(skin);
    const mul = bandMul(look.top, look.band);
    if (concept) {
      // plain clay in the look's colours (the block colours come per instance)
      m.body.dispose();
      m.head.dispose();
      m.body = clay({ color: '#ffffff', low, band: mul, bandAt, roughness: look.face === 'mech' ? 0.42 : 0.62, metalness: look.face === 'mech' ? 0.55 : 0, sheen: look.face === 'mech' ? 0 : 0.55 });
      const headBand = face === 'cute' || face === 'phoenix';
      m.head = clay({ color: look.head, low, band: headBand ? bandMul(look.head, look.band) : null, bandAt: face === 'cute' ? -0.2 : -0.1, roughness: look.face === 'mech' ? 0.42 : 0.62, metalness: look.face === 'mech' ? 0.45 : 0 });
    } else {
      withBand(m.body, mul, bandAt, 0.035);
      if (face === 'cute') withBand(m.head, bandMul(look.head, look.band), -0.2, 0.035);
    }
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
  }, [skin, def, look, concept, low, bandAt, face]);
  const accentMat = useMemo(() => {
    const glowing = skin.shape === 'mech' || skin.shape === 'eel';
    if (def.attach === 'armour') return clay({ color: look.plate ?? '#c39a45', roughness: 0.42, metalness: 0.35, sheen: 0.3, low });
    const plates = def.attach === 'spines';
    return new THREE.MeshStandardMaterial({ color: plates ? new THREE.Color(skin.body).lerp(new THREE.Color(skin.accent), 0.35).offsetHSL(0, 0, -0.04) : skin.accent, roughness: 0.55, metalness: skin.shape === 'train' || skin.shape === 'mech' ? 0.6 : 0, emissive: glowing ? skin.accent : '#000000', emissiveIntensity: glowing ? 0.8 : 0 });
  }, [skin, def, look, low]);
  const tailMat = useMemo(() => {
    if (look.tail === 'spike') return clay({ color: look.tailColor, roughness: 0.42, metalness: 0.35, low });
    if (look.tail === 'mech') return clay({ color: look.tailColor, roughness: 0.42, metalness: 0.5, low });
    if (look.tail === 'round') return clay({ color: look.top, low, band: bandMul(look.top, look.band), bandAt: -0.06 });
    return null;
  }, [look, low]);
  const jointMat = useMemo(() => (look.face === 'mech' && concept ? clay({ color: '#1f2226', roughness: 0.4, metalness: 0.6, low }) : null), [look, concept, low]);
  const segColor = useMemo(() => tubeColor(skin, () => pose.current.t), [skin]);
  useEffect(() => () => {
    mats.dispose();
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
  const mech = look.face === 'mech' && concept;
  // sculpted parts (Tripo), when this skin has them and they have loaded; not for evolution stages
  const glb = useSkinParts(stage === undefined && !lookProp ? skin.id : '');
  const glbBlocks = useRef<THREE.InstancedMesh[]>([]);
  const plates = def.attach === 'armour' && (!EP || EP.plates > 0);
  const crest = !!EP?.crest;
  const legs = useRef<THREE.InstancedMesh>(null);
  const legAt = (i: number, n: number) => !!EP?.legs && n > 4 && (i === 1 || i === 3);

  useFrame((state, delta) => {
    const f = frame();
    const P = pose.current;
    P.f = f;
    const t = state.clock.elapsedTime;
    P.t = t;
    mats.animate(t);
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
    const posed = f.pose3 && f.pose3.length >= n ? f.pose3 : null;
    if (posed) for (let i = 0; i < n; i++) {
      P.x[i] = (posed[i] as { x: number }).x;
      P.z[i] = (posed[i] as { z: number }).z;
    }
    for (let i = 1; i < n; i++) {
      const dx = (P.x[i - 1] as number) - (P.x[i] as number);
      const dz = (P.z[i - 1] as number) - (P.z[i] as number);
      P.yaw[i] = Math.abs(dx) + Math.abs(dz) > 1e-3 && (posed || Math.abs(dx) + Math.abs(dz) < 1.5) ? Math.atan2(-dx, -dz) : (P.yaw[i - 1] as number);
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
      const y = posed
        ? (posed[i] as { y: number }).y + wave * s * 0.5
        : -0.5 + (bh / 2) * s + 0.02 + wave * s + (f.alive ? 0 : -0.1) + (def.float ? 0.22 + (anim ? Math.sin(t * 2 - i * 0.4) * 0.1 : 0) : 0);
      P.y[i] = y;
      if (posed) {
        // along the curve, towards the block in front, upright blocks included
        const a0 = posed[i - 1] as { x: number; y: number; z: number };
        const b0 = posed[i] as { x: number; y: number; z: number };
        tmp.p.set(a0.x - b0.x, a0.y - b0.y, a0.z - b0.z).normalize();
        // the block's top faces up on the floor and turns to the back as the body rises, so the belly faces front
        const rise = Math.abs(tmp.p.y);
        AZ.copy(tmp.p).negate();
        AY.set(0, 1 - rise, rise).normalize();
        AX.crossVectors(AY, AZ).normalize();
        AY.crossVectors(AZ, AX);
        tmp.q.setFromRotationMatrix(BASIS.makeBasis(AX, AY, AZ));
      } else {
        tmp.e.set(anim && !calm ? Math.cos(t * 8 - i * 0.7) * 0.05 : 0, yaw, 0);
        tmp.q.setFromEuler(tmp.e);
      }
      const blockQ = QB.copy(tmp.q);
      tmp.p.set(P.x[i] as number, y, P.z[i] as number);
      if (anim && (def.squash || def.wobble)) {
        const k = Math.sin(t * (def.squash ? 7 : 13) - i * 0.8) * (def.squash ? 0.12 : 0.07);
        tmp.s.set(s * (1 - k * 0.6), s * (1 + k), s * (1 - k * 0.6));
      } else tmp.s.set(s, s, s);
      // small tail blocks stay long enough to keep the chain closed on the grid
      tmp.s.z = tmp.s.z + (1 - Math.min(1, tmp.s.z)) * 0.55;
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      mesh.setMatrixAt(i - 1, tmp.m);
      if (legs.current && legAt(i, n)) legs.current.setMatrixAt(i === 1 ? 0 : 1, tmp.m);
      const c = concept
        ? tmp.c.copy(i % 2 ? tmp.alt : tmp.top)
        : skin.shape === 'train' || skin.shape === 'crystal' || skin.shape === 'golem' || skin.shape === 'skeleton'
          ? tmp.c.set(skin.pattern === 'solid' || skin.pattern === 'metal' || skin.pattern === 'ice' || skin.pattern === 'glow' ? skin.body : '#ffffff')
          : segColor(i / Math.max(1, n - 1), i, tmp.c);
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
        if (posed) tmp.q.copy(blockQ);
        else {
          tmp.e.set(0, Math.atan2(-gx, -gz), 0);
          tmp.q.setFromEuler(tmp.e);
        }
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
      if (am && def.attach && (i < n - 1 || def.attach === 'armour')) {
        if (def.attach === 'armour' && crest) {
          // the horned snake's scaly crest: a small spine on every other block
          if (i % 2 === 0 || i === n - 1) continue;
          tmp.m.multiply(SHRINK.makeScale(0.7, 0.7 * (1 - (i / Math.max(2, n)) * 0.35), 0.7));
        } else if (def.attach === 'armour') {
          if (!plates) continue;
          // one flat gold plate on each block, shrinking towards the tail
          const u = i / Math.max(2, n - 1);
          const ps = (EP ? EP.plates : 1) * (1 - u * 0.2);
          tmp.m.multiply(OFFSET.compose(tmp.p.set(0, bh / 2 - 0.01, -0.02), tmp.q.identity(), tmp.s.set(ps, 1, ps)));
        }
        if (def.attach === 'spines') tmp.m.multiply(SHRINK.makeScale(1, 1 - (i / Math.max(2, n)) * 0.35, 1 - (i / Math.max(2, n)) * 0.2));
        if (def.attach === 'wheels') tmp.m.multiply(WHEEL_OFFSET).multiply(SPIN.makeRotationX(P.travel * 2 + i));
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
        posed ? (posed[0] as { y: number }).y + idle * 0.05 : (def.float ? 0.22 : 0) + (anim ? Math.sin(t * (calm ? 2.2 : 8)) * 0.025 : 0) - (f.alive ? 0 : 0.12) + (calm ? 0.1 + idle * 0.05 : 0) + (concept ? 0.04 : 0),
        P.z[0] as number,
      );
      h.rotation.set(calm ? -0.12 + idle * 0.05 : 0, (posed ? 0 : yawRef.current) + (calm ? Math.sin(t * 0.8) * 0.18 : 0) + hit * Math.sin(t * 50) * 0.12, lean.current + (calm ? Math.sin(t * 1.1) * 0.05 : 0));
      h.scale.set(1 + bite * 0.16, 1 - bite * 0.12, 1 + bite * 0.1);
      h.visible = visible;
    }
    const nk = neck.current;
    if (nk && n > 1) {
      const at = def.wings?.kind === 'bat' && !concept && n > 3 ? 2 : 1;
      nk.position.set(P.x[at] as number, (P.y[at] as number) ?? 0, P.z[at] as number);
      nk.rotation.y = posed ? 0 : (P.yaw[at] as number);
      nk.scale.setScalar(P.s[at] as number);
      nk.visible = visible;
    }
  });

  const getFrame = () => pose.current.f;
  const clayHead = CLAY_HEADS[(skin.shape ?? 'classic') as ShapeId | 'classic'];
  const wingSize = EP ? EP.wings : 1;
  const headTopY = face === 'dragon' ? 0.62 : face === 'phoenix' ? 0.72 : face === 'mech' ? 0.58 : face === 'cute' ? 0.5 : 0.36 + headTop(skin.shape as ShapeId);
  const segGeo = blockGeo(look, def.seg);
  return (
    <group>
      <instancedMesh ref={body} args={[segGeo, mats.body, MAX]} castShadow receiveShadow frustumCulled={false} />
      {glb.block?.batches.map((b, i) => (
        <instancedMesh key={i} ref={(m) => { if (m) glbBlocks.current[i] = m; }} args={[b.geometry, b.material, MAX]} castShadow receiveShadow frustumCulled={false} />
      ))}
      {(def.seg === 'box' || mech) && !def.opacity && !glb.block && <instancedMesh ref={joints} args={[jointGeo(look), jointMat ?? mats.body, MAX]} receiveShadow frustumCulled={false} />}
      {mech && <instancedMesh ref={rings} args={[RING_GEO(), glowMat(look.iris, 2.2), MAX]} frustumCulled={false} />}
      {mech && <instancedMesh ref={screws} args={[geo(`mech-screws-${bw}`, () => blockScrews(bw, bh, bl)), matteMat('#24272a', 0.35, 0.8), MAX]} frustumCulled={false} />}
      <instancedMesh ref={blobs} args={[BLOB_GEO, getBlobMat(), MAX]} frustumCulled={false} renderOrder={1} />
      {def.attach && !mech && !glb.block && <instancedMesh key={crest ? 'crest' : 'att'} ref={att} args={[crest ? getAttach('spines') : def.attach === 'armour' ? PLATE_GEO() : getAttach(def.attach), accentMat, MAX]} castShadow frustumCulled={false} />}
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
        {face === 'cute' && skin.shape && <CuteExtras shape={skin.shape} mat={mats.head} pose={pose} />}
        {EP?.eggTooth && <mesh geometry={EGG_TOOTH()} material={gloss('#fffaf0')} position={[0, 0.2, -0.5]} />}
        {!!EP?.frill && <Frill color={look.band} rib={look.plate ?? '#c39a45'} frame={getFrame} />}
        {EP?.crown && <Crown />}
        {!!EP?.mane && <Mane frame={getFrame} />}
        {!glb.head && face === 'phoenix' && <PhoenixHead frame={getFrame} look={look} mat={mats.head} calm={calm} low={low} />}
        {!glb.head && face === 'mech' && <MechHead frame={getFrame} look={look} mat={mats.head} calm={calm} low={low} />}
        {face === 'keep' && (clayHead ? <ClayHead skin={skin} material={mats.head} frame={getFrame} variant={clayHead} blocky /> : <ShapedHead skin={skin} mats={mats} accent={accentMat} pose={pose} />)}
        {hat && (
          <group position={[0, headTopY, 0.02]}>
            <HatModel hat={hat} />
          </group>
        )}
        {def.extras?.includes('moons') && <Moons pose={pose} color={skin.accent} />}
        {def.extras?.includes('scarf') && <Scarf pose={pose} color={skin.accent} />}
        {def.extras?.includes('embers') && face !== 'dragon' && face !== 'phoenix' && <Breath pose={pose} color={skin.shape === 'unicorn' ? '#f0abfc' : '#fb923c'} />}
        {def.extras?.includes('smoke') && <Smoke pose={pose} />}
      </group>
      <group ref={neck}>
        {glb.wing && <GlbWings part={glb.wing} pose={pose} calm={calm} />}
        {!glb.wing && def.wings && wingSize > 0.01 && (def.wings.kind === 'bat'
          ? <BatWings pose={pose} calm={calm} low={low} size={wingSize} membrane={look.membrane} bone={look.bone} opacity={look.wingOpacity} />
          : def.wings.kind === 'feather'
            ? <FeatherWings pose={pose} calm={calm} low={low} size={calm ? 1 : 0.72} />
            : <Wings pose={pose} kind={def.wings.kind} size={def.wings.size} color={skin.accent} color2={skin.body} />)}
      </group>
      {skin.shape === 'phoenix' && <EmberCloud pose={pose} />}
      {look.particles && <FloatCloud pose={pose} kind={look.particles} />}
      {def.extras?.includes('sparks') && <Sparks pose={pose} color={skin.accent} />}
      {trail && <SnakeTrail trail={trail} source={tail} always={alwaysTrail} />}
    </group>
  );
}

/** What a shaped skin adds on top of the cute cube head: a unicorn's horn and mane, a bee's antennae, plush ears, a cactus flower. */
function CuteExtras({ shape, mat, pose }: { shape: ShapeId; mat: THREE.Material; pose: React.RefObject<Pose> }) {
  switch (shape) {
    case 'unicorn':
      return (
        <group position={[0, 0.5, 0]}>
          <mesh position={[0, 0.2, -0.22]} rotation={[-0.35, 0, 0]} castShadow>
            <coneGeometry args={[0.09, 0.5, 16]} />
            <meshStandardMaterial color="#fde68a" emissive="#f0abfc" emissiveIntensity={0.35} roughness={0.35} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[0, 0.02 - i * 0.05, 0.02 + i * 0.13]} rotation={[0.9, 0, 0]} castShadow>
              <capsuleGeometry args={[0.07, 0.2, 4, 10]} />
              <meshStandardMaterial color={`hsl(${i * 60}, 80%, 70%)`} roughness={0.6} />
            </mesh>
          ))}
        </group>
      );
    case 'bee':
      return (
        <group position={[0, 0.12, 0]}>
          <Antennae pose={pose} />
        </group>
      );
    case 'plush':
      return (
        <>
          {[1, -1].map((k) => (
            <mesh key={k} position={[0.3 * k, 0.5, 0.08]} scale={[1, 0.8, 0.6]} material={mat} castShadow>
              <sphereGeometry args={[0.17, 16, 12]} />
            </mesh>
          ))}
        </>
      );
    case 'cactus':
      return (
        <group position={[0.18, 0.52, 0.05]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.26) * 0.1, 0, Math.sin(i * 1.26) * 0.1]} scale={[1, 0.45, 1]}>
              <sphereGeometry args={[0.09, 10, 8]} />
              <meshStandardMaterial color="#f472b6" roughness={0.6} />
            </mesh>
          ))}
          <mesh>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshStandardMaterial color="#fde047" roughness={0.5} />
          </mesh>
        </group>
      );
    default:
      return null;
  }
}

const headTop = (s: ShapeId): number => (s === 'train' ? 0.35 : s === 'mech' ? 0.05 : s === 'dragon' ? 0.05 : 0);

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

const CLOUD: Record<NonNullable<Look['particles']>, { colors: string[]; rise: number; size: number; rate: number }> = {
  snow: { colors: ['#ffffff', '#e3f4ff', '#cbe9fb'], rise: -0.35, size: 0.16, rate: 14 },
  wisps: { colors: ['#b46cff', '#8a4ee0', '#d6a8ff'], rise: 0.45, size: 0.3, rate: 12 },
  petals: { colors: ['#ffc2d6', '#ffd9e6', '#f7a6c1'], rise: -0.25, size: 0.2, rate: 10 },
  leaves: { colors: ['#58b85e', '#8fd06a', '#e0b24a'], rise: -0.2, size: 0.2, rate: 8 },
};

/** Particles drifting round the body: snow, violet wisps, cherry petals, leaves. Off on low quality. */
function FloatCloud({ pose, kind }: { pose: React.RefObject<Pose>; kind: NonNullable<Look['particles']> }) {
  const spec = CLOUD[kind];
  const N = 32;
  const data = useMemo(() => {
    const pos = new Float32Array(N * 3).fill(-99);
    const col = new Float32Array(N * 3);
    const alpha = new Float32Array(N);
    const psize = new Float32Array(N).fill(1);
    const life = new Float32Array(N);
    const vel = new Float32Array(N * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
    g.setAttribute('psize', new THREE.BufferAttribute(psize, 1));
    return { pos, col, alpha, psize, life, vel, g, acc: 0, next: 0, pal: spec.colors.map((c) => new THREE.Color(c)) };
  }, [spec]);
  const mat = useMemo(() => particleMaterial(kind === 'wisps' ? softDot() : emberFlake(), spec.size), [kind, spec]);
  useEffect(() => () => {
    data.g.dispose();
    mat.dispose();
  }, [data, mat]);
  const ref = useRef<THREE.Points>(null);
  useFrame((state, dt) => {
    const P = pose.current;
    const pts = ref.current;
    if (!P?.f || !pts) return;
    const off = !!P.f.still || !!P.f.low;
    pts.visible = !off;
    if (off || P.n < 2) return;
    mat.uniforms.uScale!.value = state.size.height * 0.9;
    const D = data;
    D.acc += dt * spec.rate;
    while (D.acc >= 1) {
      D.acc -= 1;
      const i = D.next;
      D.next = (D.next + 1) % N;
      const k = Math.floor(Math.random() * P.n);
      D.pos.set([(P.x[k] as number) + (Math.random() - 0.5) * 1.4, (P.y[k] as number || 0) + 0.2 + Math.random() * (spec.rise < 0 ? 1.2 : 0.3), (P.z[k] as number) + (Math.random() - 0.5) * 1.4], i * 3);
      D.vel.set([(Math.random() - 0.5) * 0.25, spec.rise * (0.6 + Math.random() * 0.6), (Math.random() - 0.5) * 0.25], i * 3);
      D.life[i] = 1;
      const c = D.pal[Math.floor(Math.random() * D.pal.length)] as THREE.Color;
      D.col.set([c.r, c.g, c.b], i * 3);
      D.psize[i] = 0.7 + Math.random() * 0.6;
    }
    for (let i = 0; i < N; i++) {
      const l = D.life[i] as number;
      if (l <= 0) {
        D.alpha[i] = 0;
        continue;
      }
      D.life[i] = l - dt * 0.45;
      D.pos[i * 3] = (D.pos[i * 3] as number) + ((D.vel[i * 3] as number) + Math.sin(P.t * 2 + i) * 0.15) * dt;
      D.pos[i * 3 + 1] = (D.pos[i * 3 + 1] as number) + (D.vel[i * 3 + 1] as number) * dt;
      D.pos[i * 3 + 2] = (D.pos[i * 3 + 2] as number) + (D.vel[i * 3 + 2] as number) * dt;
      D.alpha[i] = Math.min(1, l * 3, (1 - l) * 6) * 0.9;
    }
    for (const key of ['position', 'color', 'alpha', 'psize']) (D.g.attributes[key] as THREE.BufferAttribute).needsUpdate = true;
  });
  return <points ref={ref} geometry={data.g} material={mat} frustumCulled={false} />;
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
