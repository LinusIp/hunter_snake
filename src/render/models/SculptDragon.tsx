/**
 * The sculpted dragons. One chain of clay blocks, sized by the concept sheet's taper, is laid along whatever
 * spine the snake has: packed along the path on the board, or a posed curve (the sheet's stance, the shop's
 * coil). The head carries a jaw and brows that morph, eyelids, and eyes that follow the mood.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SnakeTrail, type SnakeFrame } from '../Snake.tsx';
import type { TrailItem } from '../../shared/catalog.ts';
import { FloatCloud, type CloudPose } from './FloatCloud.tsx';
import { arched, crest, earFans, featherClay, featherWing, gem, gilded, haloMat, leafClay, plumeHalo, tailPlume, wingArm, wingHalo } from './plumage.ts';
import { halo as iceHalo, haloMat as iceHaloMat, iceCrest, iceHorn, iceMat, iceNape, icePlate, iceSpike } from './crystals.ts';
import { frostWeb, snowClay } from './frost.ts';
import type { Dir, Vec } from '../../game/types.ts';
import { damp, shared } from './clay.ts';
import { softDot } from './sprites.ts';
import { Burst } from './Breath.tsx';
import { newReaction, stepReaction } from './react.ts';
import { eyeBall, eyeMaterial, loadSculpt, sculptClay } from './sculpt.ts';
import { DRAGONS, type DragonSpec } from './dragons.ts';
import { KIN, type Kin } from './kin/index.ts';

type Geos = Record<string, THREE.BufferGeometry>;
export interface DragonParts { head: Geos; body: Geos; wing: Geos }
const ready = new Map<string, DragonParts>();

/** The parts of a dragon once they have loaded; null until then (the caller keeps its fallback on screen). */
export function useDragonParts(spec: DragonSpec | undefined): DragonParts | null {
  const [, bump] = useState(0);
  const key = spec?.head ?? '';
  useEffect(() => {
    if (!spec || ready.has(key)) return;
    let live = true;
    Promise.all([loadSculpt(spec.head), loadSculpt('body'), loadSculpt('bat-wing'), spec.block ? loadSculpt(spec.block) : null]).then(
      ([head, body, wing, own]) => {
        ready.set(key, { head, body: { ...body, ...own }, wing });
        if (live) bump((n) => n + 1);
      },
      (e) => console.warn(`sculpt ${key} failed to load; keeping the simple model`, e),
    );
    return () => {
      live = false;
    };
  }, [spec, key]);
  return ready.get(key) ?? null;
}

/** True when a skin draws as it finally will (its sculpted parts are in, or it has none). For one-shot renders. */
export const modelReady = (skin: string): boolean => !DRAGONS[skin] || ready.has(DRAGONS[skin].head);

const MAX = 260;
const FULL = 0.95;
const HEAD = 1.16;
/** Block sizes down the sheet's side view, as fractions of the largest. */
const SHEET = [0.76, 1, 0.97, 0.93, 0.88, 0.79, 0.64, 0.54, 0.43, 0.38, 0.3, 0.22, 0.16];
/** The same taper on the board: distance from the tail's end -> size, measured along the sheet's long row. */
const TAPER: [number, number][] = [[0, 0.16], [0.09, 0.228], [0.29, 0.305], [0.55, 0.38], [0.87, 0.438], [1.23, 0.495], [1.65, 0.557], [2.15, 0.633], [2.75, 0.743], [3.46, 0.843], [4.24, 0.93], [5.1, 1]];
const DIR_ANGLE: Record<Dir, number> = { UP: 0, RIGHT: -Math.PI / 2, DOWN: Math.PI, LEFT: Math.PI / 2 };

/** One block of a traced pose: its middle, length, height and width, and how far the belly climbs its flank. */
export interface SpineBlock { p: [number, number, number]; l: number; h: number; w: number; chest: number; /** how far the block's tail end points below level, and the wedge's half angle; worked out from the neighbours when missing */ tilt?: number; wedge?: number }
export interface WingPose { at: [number, number, number]; turn: [number, number, number] }
/** A posed spine: where the head stands and looks, and the curve the body follows from under it. */
export interface Spine {
  head: [number, number, number];
  /** yaw, pitch, roll of the head */
  look: [number, number, number];
  curve?: THREE.Curve<THREE.Vector3>;
  /** which way the first block's back faces */
  back?: [number, number, number];
  /** instead of a curve: every block where the sheet shows it, the last one the spike's collar, and the spike's tip */
  blocks?: SpineBlock[];
  end?: [number, number, number];
  /** where the wings' shoulders sit and how they are turned (pitch, yaw, roll), as for the right one: both, or right and left */
  wings?: WingPose[];
  /** block lengths and widths from the head (in any one unit), when they differ from the sheet's flat row */
  sizes?: [number, number][];
  /** or every block set by hand: centre, where its back and its tail end face, width, height and length */
  placed?: [p: V3, back: V3, along: V3, w: number, h: number, l: number][];
  /** how far each placed block curves (radians, towards its +x and +y), for the bodies that arch (kin `own`) */
  turns?: [number, number][];
  /** head size (the feathered dragons' default is 1.22) */
  big?: number;
  /** the feathered wings, near (+x) and far: shoulder, turn (x, y, z) and size; and the plume's turn at the tail */
  hung?: [at: V3, turn: V3, size: number][];
  /** embers hung round the pose: x, y, z, size (negative for a spark), tilt */
  embers?: [number, number, number, number, number][];
  plume?: { at: V3; q: [number, number, number, number]; size: number };
}
type V3 = [number, number, number];

interface Link { p: THREE.Vector3; q: THREE.Quaternion; /** height */ w: number; /** width over height */ wide: number; /** length */ l: number; bx: number; by: number; /** how far the belly climbs the flank */ chest: number; /** the bare collar in front of the spike */ collar: boolean }

export function SculptDragon({ spec, parts, frame, calm, low, spine, trail, children }: { spec: DragonSpec; parts: DragonParts; frame: () => SnakeFrame; calm?: boolean; low?: boolean; spine?: Spine; trail?: TrailItem | null; children?: React.ReactNode }) {
  const kin: Kin | undefined = spec.kin && KIN[spec.kin];
  const own = kin?.own;
  const M = useMemo(() => {
    const clay = sculptClay(spec.clay, spec.feathers ? { low, sheen: 0, glow: spec.glow ?? 0.26 } : { low });
    if (spec.feathers && clay instanceof THREE.MeshPhysicalMaterial) clay.specularIntensity = 0.4;
    const chain = sculptClay(spec.body ?? spec.clay, { low, bend: true });
    if (spec.feathers) gilded(chain, spec.particles === 'embers' ? 0.5 : 0.15, (spec.body ?? spec.clay).cavity);
    if (own) {
      arched(chain);
      for (const m of [clay, chain]) own.clay?.(m, m === chain);
    }
    const lid = new THREE.MeshStandardMaterial({ color: spec.clay.top, roughness: 0.58 });
    const web = spec.ice ? frostWeb(parts.wing.membrane!, parts.wing.bones!, low) : sculptClay(spec.web, { low, roughness: 0.7 });
    web.side = THREE.DoubleSide;
    const mats = {
      feather: featherClay(spec.feathers ?? ['#fff', '#fff', '#fff'], spec.particles === 'embers' ? 0.2 : 0.08, low),
      arm: featherClay([spec.arm?.[0] ?? '#fff', spec.arm?.[0] ?? '#fff', spec.arm?.[1] ?? '#fff'], 0.05, low),
      clay, chain, lid, web,
      halo: haloMat(spec.particles === 'embers' ? '#ffd777' : (spec.feathers?.[2] ?? '#fff'), spec.particles === 'embers' ? 0.75 : 0.35),
      horn: sculptClay(spec.horn, { low, roughness: 0.42, sheen: 0.05 }),
      plate: sculptClay(spec.plate, { low, roughness: 0.38, metalness: 0.35, sheen: 0 }),
      bone: sculptClay(spec.bone, { low }),
      eye: eyeMaterial(spec.eye),
      eye2: spec.eye.look ? eyeMaterial(spec.eye, -1) : null,
      leaf: spec.feathers ? leafClay(spec.crest ?? spec.feathers, 0.03, low) : null,
      ink: sculptClay(spec.ink ?? { top: spec.clay.cavity, under: spec.clay.cavity, cavity: spec.clay.cavity }, { low, roughness: 0.5, sheen: 0 }),
      gem: new THREE.MeshPhysicalMaterial({ vertexColors: true, flatShading: true, roughness: 0.6, specularIntensity: 0.5, emissive: '#ff8a1a', emissiveIntensity: 0.05 }),
    };
    if (spec.ice) {
      for (const m of [mats.clay, mats.chain]) snowClay(m);
      snowClay(mats.bone, spec.clay.under);
      mats.lid.color.set('#ccd5ec');
    }
    return mats;
  }, [spec, low, parts]);
  useEffect(() => () => Object.values(M).forEach((m) => m?.dispose()), [M]);

  // the shared block, with this dragon's own bend per block
  const blockGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setIndex(parts.body.block!.index);
    for (const [k, a] of Object.entries(parts.body.block!.attributes)) g.setAttribute(k, a);
    g.setAttribute('bend', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3));
    return g;
  }, [parts]);
  const blocks = useRef<THREE.InstancedMesh>(null);
  const plates = useRef<THREE.InstancedMesh>(null);
  const glowPlates = useRef<THREE.InstancedMesh>(null);
  const contact = useRef<THREE.InstancedMesh>(null);
  const fire = useRef<THREE.InstancedMesh>(null); // the phoenix's light on the floor
  const tail = useRef(new THREE.Vector3());
  const spike = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const skull = useRef<THREE.Mesh>(null);
  const inked = useRef<THREE.Mesh>(null);
  const lids = useRef<THREE.Group[]>([]);
  const wings = useRef<THREE.Group>(null);
  const sides = useRef<THREE.Group[]>([]);
  const cloud = useRef<CloudPose>({ x: new Float32Array(MAX), y: new Float32Array(MAX), z: new Float32Array(MAX), n: 0, t: 0, f: null });
  const R = useRef(newReaction());
  const S = useRef({ yaw: 0, lean: 0, flap: 0, amp: 0.2, f: null as SnakeFrame | null, first: true });
  const links = useMemo<Link[]>(() => Array.from({ length: MAX }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), w: 1, wide: 1, l: 1, bx: 0, by: 0, chest: 0, collar: false })), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), m2: new THREE.Matrix4(), v: new THREE.Vector3(), s: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), c: new THREE.Color(), px: new Float32Array(MAX), pz: new Float32Array(MAX) }), []);

  useFrame((state, dt) => {
    const f = frame();
    const st = S.current;
    st.f = f;
    const t = state.clock.elapsedTime;
    const still = !!f.still;
    const anim = !still && !f.low;
    const r = stepReaction(R.current, f, t, dt, calm);
    const hit = still ? 0 : Math.max(0, 1 - f.hitAge * 2.5);
    const visible = !f.invincible || Math.floor(t * 12) % 2 === 0;
    let count = 0;
    const gulp = (i: number) => (still || f.eatAge > 1.2 ? 0 : Math.exp(-((i - f.eatAge * 16) ** 2) / 2) * 0.22);

    if (spine) count = layOnSpine(spine, links, tmp, anim ? t : 0);
    else count = layOnPath(f, links, tmp, anim ? t : 0, st, dt, hit, gulp, !spec.feathers);

    const C = cloud.current;
    C.n = count;
    C.t = t;
    C.f = f;
    C.seed = spine?.embers;
    for (let i = 0; i < count; i++) {
      C.x[i] = links[i]!.p.x;
      C.y[i] = links[i]!.p.y;
      C.z[i] = links[i]!.p.z;
    }

    // ---- blocks, plates, spike
    const B = blocks.current;
    const A = plates.current;
    if (!B || !A) return;
    bendBlocks(links, count, tmp, own ? 1.2 : spine?.placed ? 0.82 : 0.7, spine?.blocks);
    if (own) arcs(links, count, spine?.turns);
    const bend = blockGeo.attributes.bend as THREE.InstancedBufferAttribute;
    for (let i = 0; i < count; i++) {
      const k = links[i]!;
      const w = k.w * (1 + gulp(i));
      tmp.m.compose(k.p, k.q, tmp.s.set(w * k.wide, w, k.l * (own ? 1.01 : spec.feathers ? 1.11 : 1.03))); // neighbours press together
      bend.setXYZ(i, k.bx, k.by, own ? 1.45 - 0.45 * i : k.chest); // an arching body wants to know how near the head's shade is
      B.setMatrixAt(i, tmp.m);
      const shade = i % 2 ? 0.93 : 1;
      tmp.c.setRGB(shade + hit * 0.5 * (Math.floor(t * 14) % 2), shade, shade);
      B.setColorAt(i, tmp.c);
      // the plate lies in the clay of the back, and shrinks or stretches with it round a bend
      tmp.v.set(0, (spec.ice ? 0.46 : 0.5) * w, 0).applyQuaternion(k.q).add(k.p);
      if (k.collar) tmp.s.setScalar(0);
      else if (spec.ice) tmp.s.set(k.w, k.w, Math.min(k.w, k.l));
      else tmp.s.set(k.w * Math.min(1, k.wide), k.w * (1 + 0.5 * Math.max(0, 0.75 - k.w)), k.l * (1 + k.by * 0.15));
      if (kin?.trim) {
        if (!kin.trim.on(i, count)) tmp.m.makeScale(0, 0, 0);
        A.setMatrixAt(i, tmp.m);
      } else A.setMatrixAt(i, tmp.m.compose(tmp.v, k.q, tmp.s));
    }
    for (const m of [B, A]) {
      m.count = m === A && spec.feathers && !kin?.trim ? 0 : count;
      m.instanceMatrix.needsUpdate = true;
      m.visible = visible;
    }
    if (glowPlates.current) {
      glowPlates.current.instanceMatrix = A.instanceMatrix;
      glowPlates.current.count = count;
      glowPlates.current.visible = visible;
    }
    bend.needsUpdate = true;
    if (B.instanceColor) B.instanceColor.needsUpdate = true;
    if (contact.current) {
      for (let i = 0; i < count; i++) {
        const k = links[i]!;
        const near = Math.max(0, 1 - (k.p.y + 0.5 - k.w * 0.5) * 2);
        contact.current.setMatrixAt(i, tmp.m.makeScale(k.w * 1.5 * near, 1, k.w * 1.5 * near).setPosition(k.p.x, -0.485, k.p.z));
      }
      contact.current.count = count;
      contact.current.instanceMatrix.needsUpdate = true;
      if (fire.current) {
        for (let i = 0; i < count; i++) {
          const k = links[i]!;
          const r = k.w * 4.2 * Math.max(0, 1 - (k.p.y + 0.5 - k.w * 0.5));
          fire.current.setMatrixAt(i, tmp.m.makeScale(r, 1, r).setPosition(k.p.x, -0.488, k.p.z));
        }
        fire.current.count = count;
        fire.current.instanceMatrix.needsUpdate = true;
      }
    }
    if (count) tail.current.copy(links[count - 1]!.p);
    if (spike.current) {
      const k = links[count - 1];
      spike.current.visible = visible && !!k;
      if (k) {
        tmp.v.set(0, 0, (spec.feathers ? 0.5 : 0.42) * k.l).applyQuaternion(k.q);
        spike.current.position.copy(k.p).add(tmp.v);
        spike.current.quaternion.copy(k.q);
        spike.current.scale.setScalar(spec.feathers ? 0.85 : k.w * (k.collar ? 2.1 : 1.5) * (spec.ice ? 0.9 : 1));
        if (spine?.plume && spec.feathers) {
          spike.current.position.set(...spine.plume.at).addScaledVector(tmp.v.set(0, 0, 1), anim ? Math.sin(t * 1.5) * 0.02 : 0);
          spike.current.quaternion.set(...spine.plume.q);
          spike.current.scale.setScalar(spine.plume.size);
        }
      }
    }

    // ---- head
    const h = headRef.current;
    if (h) {
      const bite = still ? 0 : Math.max(0, 1 - f.eatAge * 5);
      const sway = calm && !still ? 1 : 0;
      if (spine) {
        h.position.set(spine.head[0], spine.head[1] + Math.sin(t * 1.7) * 0.018 * sway, spine.head[2]);
        h.rotation.set(spine.look[1] + Math.sin(t * 1.1) * 0.03 * sway, spine.look[0] + Math.sin(t * 0.7) * 0.08 * sway, spine.look[2] + Math.sin(t * 0.9) * 0.03 * sway, 'YXZ');
      } else {
        h.position.set((tmp.px[0] as number) + Math.sin(t * 70) * 0.08 * hit, 0.22 + (anim ? Math.sin(t * 7) * 0.02 : 0) - (f.alive ? 0 : 0.15), tmp.pz[0] as number);
        h.rotation.set(0.14 - r.open * 0.12, st.yaw + hit * Math.sin(t * 50) * 0.12, st.lean, 'YXZ');
      }
      const big = spine ? (spec.feathers ? spine.big ?? 1.22 : 1) : HEAD; // on the board, seen from high up, the face needs the size
      h.scale.set(big * (1 + bite * 0.1), big * (1 - bite * 0.1), big * (1 + bite * 0.06));
      h.visible = visible;
      const inf = skull.current?.morphTargetInfluences;
      if (inf) {
        inf[0] = r.open * 0.85;
        inf[1] = -r.mood;
      }
      const ink = inked.current?.morphTargetInfluences;
      if (ink) ink[1] = -r.mood;
      lids.current.forEach((l) => {
        if (l) l.rotation.x = LID_OPEN - r.blink * 2.9;
      });
    }

    // ---- wings: swept back at rest as on the sheet, spread and beating on the move
    const W = wings.current;
    const k0 = links[0];
    if (W && k0) {
      const busy = !calm && f.alive;
      st.flap += dt * (still ? 0 : calm ? 2.2 : f.fast ? 19 : 9);
      st.amp = damp(st.amp, still ? 0 : calm ? 0.07 : f.fast ? 0.5 : 0.3, 4, dt);
      const beat = Math.sin(st.flap) * st.amp;
      W.visible = visible;
      if (spec.feathers && !spine?.hung) {
        // the shoulders sit on the neck block's back; the wings themselves stay upright
        tmp.v.set(0, (spine ? 0.46 : 0.3) * k0.w, spine ? 0.12 : 0).applyQuaternion(k0.q);
        W.position.copy(k0.p).add(tmp.v);
        W.rotation.set(0, spine ? spine.look[0] * 0.5 : st.yaw, 0);
      } else if (spine?.wings || spine?.hung) {
        W.position.set(0, 0, 0);
        W.rotation.set(0, 0, 0);
      } else {
        tmp.v.set(0, 0.2 * k0.w, 0.12).applyQuaternion(k0.q);
        W.position.copy(k0.p).add(tmp.v);
        W.rotation.set(0, st.yaw, 0);
      }
      sides.current.forEach((g, i) => {
        if (!g) return;
        const hung = spec.feathers ? spine?.hung?.[i] : undefined;
        if (hung) {
          // each where the pose puts it, in its own plane, rocking about the shoulder
          const m = i ? -1 : 1;
          g.position.set(hung[0][0] * m, hung[0][1], hung[0][2]);
          g.rotation.set(hung[1][0], hung[1][1] * m, hung[1][2] * m + beat, 'YXZ');
          g.scale.setScalar(hung[2]);
        } else if (spec.feathers) g.rotation.set(busy ? 0.35 : 0, busy ? -0.55 - Math.cos(st.flap) * st.amp * 0.4 : -0.5, (busy ? -0.2 : spine ? -0.24 : 0.36) + beat - hit * 0.4, 'YXZ');
        else {
          const pose = spine?.wings && (spine.wings[i] ?? spine.wings[0]);
          if (pose) {
            g.position.set(...pose.at);
            g.rotation.set(pose.turn[0], pose.turn[1], pose.turn[2] + beat, 'YXZ');
          } else {
            g.position.set(0.4, 0, 0.02);
            // in flight the wing lies out flat and beats up and down, so its web shows from above
            if (busy) g.rotation.set(-1.15 + Math.cos(st.flap) * st.amp * 0.5, -0.12, 0.3 + beat - hit * 0.5, 'ZXY');
            else g.rotation.set(0.3, -0.86, 0.5 + beat - hit * 0.4, 'YXZ');
          }
        }
      });
    }
  });

  const E = spec.eyeAt;
  return (
    <group>
      <instancedMesh ref={blocks} args={[blockGeo, M.chain, MAX]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={plates} args={[kin?.trim ? kin.trim.geometry() : spec.ice ? icePlate() : parts.body.plate, kin?.trim ? kin.trim.material(!!low) : spec.ice ? iceMat() : M.plate, MAX]} castShadow receiveShadow frustumCulled={false} />
      {spec.ice && !low && <instancedMesh ref={glowPlates} args={[iceHalo('plate', icePlate, 0.04), iceHaloMat(), MAX]} frustumCulled={false} />}
      <instancedMesh ref={contact} args={[CONTACT, spec.particles === 'embers' ? emberContact() : contactMat(), MAX]} frustumCulled={false} renderOrder={1} />
      {spec.particles === 'embers' && !low && <instancedMesh ref={fire} args={[CONTACT, fireMat(), MAX]} frustumCulled={false} />}
      {trail && <SnakeTrail trail={trail} source={tail} always={calm} />}
      <mesh ref={spike} geometry={own ? own.plume() : spec.feathers ? tailPlume() : spec.ice ? iceSpike() : parts.body.spike} material={own ? own.material(!!low) : spec.feathers ? M.feather : spec.ice ? iceMat() : M.plate} castShadow receiveShadow>
        {spec.feathers && !own && !low && <mesh geometry={plumeHalo()} material={M.halo} renderOrder={2} />}
        {spec.ice && !low && <mesh geometry={iceHalo('spike', iceSpike, 0.08)} material={iceHaloMat()} />}
      </mesh>
      <group ref={headRef}>
        <mesh ref={(m) => { skull.current = m; m?.updateMorphTargets(); }} geometry={parts.head.head} material={M.clay} castShadow receiveShadow />
        {parts.head.lids && <mesh geometry={parts.head.lids} material={M.clay} />}
        {parts.head.ink && <mesh ref={(m) => { inked.current = m; m?.updateMorphTargets(); }} geometry={parts.head.ink} material={M.ink} />}
        {[1, -1].map((s, i) => (
          <group key={s} scale={[s, 1, 1]}>
            {kin ? <mesh geometry={kin.horn()} material={kin.hornMaterial(!!low)} castShadow receiveShadow /> : parts.head.horn && !spec.ice && !spec.feathers && <mesh geometry={parts.head.horn} material={M.horn} castShadow receiveShadow />}
            {/* the eye and its lid share the lens's own axes, so a closed lid lies on it */}
            <group position={E.p} scale={E.r} rotation={[0, E.yaw, 0]}>
              <mesh geometry={eyeBall(!!spec.eye.iris2)} material={(s < 0 && M.eye2) || M.eye} receiveShadow />
              <group ref={(g) => { if (g) lids.current[i] = g; }} rotation={[LID_OPEN, 0, 0]} scale={1.05}>
                <mesh geometry={LID} material={M.lid} />
              </group>
            </group>
          </group>
        ))}
        {spec.feathers && (
          <>
            {!own && <mesh geometry={kin?.crest?.() ?? crest(!!kin)} material={M.leaf!} castShadow receiveShadow />}
            {!own && <mesh geometry={kin?.ears?.() ?? earFans()} material={M.leaf!} castShadow receiveShadow />}
            {!kin && <mesh geometry={gem()} material={M.gem} castShadow receiveShadow />}
            {kin?.Head && <kin.Head low={!!low} />}
          </>
        )}
        {!spec.feathers && <mesh geometry={spec.ice ? icePlate() : parts.body.plate} material={spec.ice ? iceMat() : M.plate} position={[0, -0.03, 0.47]} rotation={[Math.PI / 2, 0, 0]} scale={[0.72, 0.6, 0.72]} castShadow receiveShadow />}
        {spec.ice && ICE.map(([key, make, sides]) => sides.map((s) => (
          <group key={key + s} scale={[s, 1, 1]}>
            <mesh geometry={make()} material={iceMat()} castShadow />
            {!low && <mesh geometry={iceHalo(key, make, 0.028)} material={iceHaloMat()} />}
          </group>
        )))}
        {!low && <Burst frame={() => S.current.f} at={spec.feathers ? [0, -0.22, -0.66] : [0, -0.36, -1.0]} dir={[0, 0.05, -1]} colors={spec.breath} />}
        {children}
      </group>
      {kin?.Air ? !low && <kin.Air pose={cloud} /> : spec.particles && !low && <FloatCloud pose={cloud} kind={spec.particles} />}
      <group ref={wings}>
        {[1, -1].map((s, i) => (
          <group key={s} scale={[s, 1, 1]}>
            <group position={[spec.feathers ? 0.26 : 0.42, spec.feathers ? -0.12 : 0, 0.02]} ref={(g) => { if (g) sides.current[i] = g; }} scale={spec.feathers ? 0.94 : spine ? 1 : 0.85}>
              {!own && <mesh geometry={spec.feathers ? wingArm(i > 0) : parts.wing.bones} material={spec.feathers ? M.arm : M.bone} castShadow receiveShadow />}
              <mesh geometry={own ? own.wing(i > 0) : spec.feathers ? featherWing(i > 0) : parts.wing.membrane} material={own ? own.material(!!low) : spec.feathers ? M.feather : M.web} castShadow receiveShadow />
              {own?.shine && !low && <sprite position={own.shine.at} scale={own.shine.size} material={own.shine.material()} />}
              {spec.feathers && !own && !low && <mesh geometry={wingHalo(i > 0)} material={M.halo} renderOrder={2} />}
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}
/** Glacier's head ice: [name, shape, which sides] */
const ICE: [string, () => THREE.BufferGeometry, number[]][] = [['horn', iceHorn, [1, -1]], ['crest', iceCrest, [1]], ['nape', iceNape, [1]]];
const CONTACT = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const contactMat = () => shared('dragon-contact', () => new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, color: '#1a0e06', opacity: 0.45 }));
const emberContact = () => shared('dragon-contact-ember', () => new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, color: '#7a2c06', opacity: 0.5 }));
const fireMat = () => shared('dragon-fire', () => new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, color: '#ff9a3a', opacity: 0.1 }));
const UP = new THREE.Vector3(0, 1, 0);
const INV = new THREE.Quaternion();
/** How much each block leans into its neighbours, so a turning body closes up into wedges instead of gapping. */
function bendBlocks(links: Link[], n: number, T: Tmp, most: number, traced?: SpineBlock[]): void {
  for (let i = 0; i < n; i++) {
    const k = links[i]!;
    INV.copy(k.q).invert();
    // the spine's turn across this block, in the block's own axes
    const a = T.x.set(0, 0, 1).applyQuaternion(links[Math.max(0, i - 1)]!.q).applyQuaternion(INV);
    const b = T.z.set(0, 0, 1).applyQuaternion(links[Math.min(n - 1, i + 1)]!.q).applyQuaternion(INV);
    const c = (k.w / k.l) * (i === 0 || i === n - 1 ? 0.5 : 0.25);
    if (most > 0.8 && i > n - 7) most = 0.45; // a posed tail keeps its blocks square
    k.bx = Math.max(-most, Math.min(most, (a.x - b.x) * c * 2));
    k.by = Math.max(-most, Math.min(most, (a.y - b.y) * c * 2));
    const w = traced?.[i]?.wedge;
    if (w !== undefined) k.by = (-2 * k.w * Math.tan(w)) / k.l;
  }
}
/** The bodies that arch: given by the pose (radians), or every block a piece of a ring from joint to joint. */
function arcs(links: Link[], n: number, turns?: [number, number][]): void {
  if (turns) {
    for (let i = 0; i < n; i++) [links[i]!.bx, links[i]!.by] = turns[i] ?? [0, 0];
    return;
  }
  while (JOINTS.length <= n) JOINTS.push({ p: new THREE.Vector3(), t: new THREE.Vector3(), c: new THREE.Vector3(), l: 0 });
  // a joint lies between the ends of the blocks it joins
  for (let i = 0; i <= n; i++) {
    const J = JOINTS[i]!;
    const [a, b] = [links[Math.max(0, i - 1)]!, links[Math.min(n - 1, i)]!];
    J.p.copy(a.p).addScaledVector(OUT.set(0, 0, i ? 1 : -1).applyQuaternion(a.q), a.l / 2);
    J.p.lerp(OUT.set(0, 0, i < n ? -1 : 1).applyQuaternion(b.q).multiplyScalar(b.l / 2).add(b.p), 0.5);
  }
  for (let i = 0; i < n; i++) {
    const J = JOINTS[i]!;
    J.c.copy(JOINTS[i + 1]!.p).sub(J.p);
    J.l = J.c.length() || 1e-3;
    J.c.divideScalar(J.l);
  }
  for (let i = 0; i <= n; i++) JOINTS[i]!.t.copy(JOINTS[Math.max(0, i - 1)]!.c).add(JOINTS[Math.min(n - 1, i)]!.c).normalize();
  // a ring meets the next joint at the same angle to its chord as it left the last: lean the joints towards that
  for (let round = 0; round < 3; round++) for (let i = 1; i < n; i++) {
    const [o, J, q] = [JOINTS[i - 1]!, JOINTS[i]!, JOINTS[i + 1]!];
    OUT.copy(o.c).multiplyScalar(2 * o.t.dot(o.c)).sub(o.t).addScaledVector(J.c, 2 * q.t.dot(J.c)).sub(q.t);
    J.t.multiplyScalar(1.5).add(OUT.normalize()).normalize();
  }
  for (let i = 0; i < n; i++) {
    const k = links[i]!;
    const [a, b] = [JOINTS[i]!, JOINTS[i + 1]!];
    const turn = a.t.angleTo(b.t);
    OUT.copy(a.t).sub(b.t).normalize();
    k.q.premultiply(INV.setFromUnitVectors(FORTH.set(0, 0, 1).applyQuaternion(k.q), a.c));
    k.p.copy(a.p).lerp(b.p, 0.5);
    k.l = a.l;
    if (turn > 1e-3) {
      k.p.addScaledVector(OUT, (a.l / 2) * Math.tan(turn / 4));
      k.l = ((a.l / 2) * turn) / Math.sin(turn / 2);
    }
    OUT.applyQuaternion(INV.copy(k.q).invert());
    k.bx = OUT.x * turn;
    k.by = OUT.y * turn;
  }
}
/** the joints of an arching body: place, direction, and the chord to the next (its direction and length) */
const JOINTS: { p: THREE.Vector3; t: THREE.Vector3; c: THREE.Vector3; l: number }[] = [];
const OUT = new THREE.Vector3();
const FORTH = new THREE.Vector3();
/** half a shell: open, it cups the back of the eyeball inside the skull, where no side shows it */
const LID = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const LID_OPEN = Math.PI / 2 + 0.08;

interface Tmp { v: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; z: THREE.Vector3; m: THREE.Matrix4; q: THREE.Quaternion; e: THREE.Euler; px: Float32Array; pz: Float32Array }

/** Lays the sheet's 13 blocks along a curve, carrying the back's direction down the spine. */
function layOnSpine(S: Spine, links: Link[], T: Tmp, t: number): number {
  if (S.blocks) return layTraced(S.blocks, S.end!, links, T, t);
  if (S.placed) {
    S.placed.forEach(([p, back, along, w, h, l], i) => {
      const k = links[i]!;
      k.p.set(...p);
      T.z.set(...along);
      T.y.set(...back);
      T.x.crossVectors(T.y, T.z).normalize();
      T.y.crossVectors(T.z, T.x).normalize();
      k.q.setFromRotationMatrix(T.m.makeBasis(T.x, T.y, T.z));
      k.w = h;
      k.wide = w / h;
      k.l = l;
      k.chest = 0;
      k.collar = false;
      if (t) {
        k.p.addScaledVector(T.x, Math.sin(t * 1.5 - i * 0.45) * 0.0015 * i);
        k.p.y += Math.sin(t * 1.7 - i * 0.3) * 0.008 * Math.max(0, 1 - i / 5);
      }
    });
    return S.placed.length;
  }
  const curve = S.curve!;
  const L = curve.getLength();
  const sizes = S.sizes ?? SHEET.map((w) => [w, w] as [number, number]);
  const total = sizes.reduce((a, b) => a + b[0], 0);
  const unit = L / total;
  const back = T.y.set(...S.back!);
  let s = 0;
  sizes.forEach(([w, wide], i) => {
    const k = links[i]!;
    const u = (s + w / 2) / total;
    curve.getPointAt(u, k.p);
    curve.getTangentAt(u, T.z).normalize(); // away from the head = the block's +z
    // where the body lies down, it settles onto its belly
    back.lerp(UP, 0.75 * Math.max(0, 1 - Math.abs(T.z.y) * 1.4));
    T.x.crossVectors(back, T.z).normalize();
    back.crossVectors(T.z, T.x).normalize();
    k.q.setFromRotationMatrix(T.m.makeBasis(T.x, back, T.z));
    k.l = w * unit;
    k.w = wide * unit;
    k.wide = 1;
    k.chest = 0;
    k.collar = false;
    if (t) {
      const sway = Math.sin(t * 1.5 - i * 0.45) * 0.006 * i;
      k.p.addScaledVector(T.x, sway);
      k.p.y += Math.sin(t * 1.7 - i * 0.3) * 0.008 * Math.max(0, 1 - i / 5);
    }
    s += w;
  });
  return sizes.length;
}

/** Sets the blocks of a traced pose, each facing along the line through its neighbours. */
function layTraced(B: SpineBlock[], end: [number, number, number], links: Link[], T: Tmp, t: number): number {
  const at = (i: number) => (i >= B.length ? end : B[Math.max(0, i)]!.p);
  B.forEach((b, i) => {
    const k = links[i]!;
    const last = i === B.length - 1;
    T.z.set(...at(i + 1)).sub(T.v.set(...at(last ? i : i - 1))).normalize();
    if (b.tilt !== undefined) T.z.set(0, -Math.sin(b.tilt), Math.cos(b.tilt));
    T.x.set(1, 0, 0).addScaledVector(T.z, -T.z.x).normalize();
    T.y.crossVectors(T.z, T.x);
    k.q.setFromRotationMatrix(T.m.makeBasis(T.x, T.y, T.z));
    k.p.set(...b.p);
    k.l = b.l;
    k.w = b.h;
    k.wide = b.w / b.h;
    k.chest = b.chest;
    k.collar = last;
    if (t) {
      k.p.addScaledVector(T.x, Math.sin(t * 1.5 - i * 0.45) * 0.006 * i);
      k.p.y += Math.sin(t * 1.7 - i * 0.3) * 0.008 * Math.max(0, 1 - i / 5);
    }
  });
  return B.length;
}

/** Packs blocks nose to tail along the snake's path, shrinking to the tail over its last cells. */
function layOnPath(f: SnakeFrame, links: Link[], T: Tmp, t: number, st: { yaw: number; lean: number; first: boolean }, dt: number, hit: number, gulp: (i: number) => number, collar: boolean): number {
  const X = T.px;
  const Z = T.pz;
  const n = Math.min(f.segments.length, MAX);
  const ease = f.t * f.t * (3 - 2 * f.t);
  for (let i = 0; i < n; i++) {
    const cur = f.segments[i] as Vec;
    const prev = f.prev[i] ?? cur;
    const jump = (i === 0 && f.teleported) || Math.abs(cur.x - prev.x) + Math.abs(cur.z - prev.z) > 1.5;
    X[i] = jump ? cur.x : prev.x + (cur.x - prev.x) * ease;
    Z[i] = jump ? cur.z : prev.z + (cur.z - prev.z) * ease;
  }
  let d = DIR_ANGLE[f.dir] - st.yaw;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  st.yaw += st.first ? d : d * Math.min(1, dt * 16);
  st.first = false;
  st.lean += ((f.still ? 0 : Math.max(-0.3, Math.min(0.3, d * 0.5))) - st.lean) * Math.min(1, dt * 10);
  if (n < 2) return 0;
  const raw = (s: number, A: Float32Array): number => {
    const a = Math.max(0, Math.min(n - 1, s));
    const i = Math.min(n - 2, Math.floor(a));
    const u = a - i;
    if (Math.abs(X[i + 1]! - X[i]!) + Math.abs(Z[i + 1]! - Z[i]!) > 1.6) return A[u < 0.5 ? i : i + 1]!;
    return A[i]! * (1 - u) + A[i + 1]! * u;
  };
  const at = (s: number, A: Float32Array): number => {
    const over = s - (n - 1);
    if (over > 0) return raw(n - 1, A) + (raw(n - 1, A) - raw(n - 2, A)) * over;
    return (raw(s - 0.22, A) + raw(s, A) * 2 + raw(s + 0.22, A)) / 4;
  };
  const end = n - 1 + 0.3;
  // the sheet's taper: full width until about four blocks from the end, sooner on a short snake
  const short = Math.max(1, 3.4 / (n - 1));
  const width = (s: number) => {
    const d = Math.max(0, end - s) * short;
    let i = 1;
    while (i < TAPER.length - 1 && d > TAPER[i]![0]) i++;
    const [a, b] = [TAPER[i - 1]!, TAPER[i]!];
    return FULL * Math.min(1, a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]));
  };
  let s = 0.42;
  let yaw = st.yaw;
  let c = 0;
  while (s < end - 0.04 && c < MAX) {
    let w = width(s);
    w = width(s + w / 2) * (c ? 1 : 0.84);
    if (w < 0.11) break;
    const mid = s + w / 2;
    const ax = at(mid - 0.3, X) - at(mid + 0.3, X);
    const az = at(mid - 0.3, Z) - at(mid + 0.3, Z);
    const len = Math.hypot(ax, az);
    if (len > 1e-3 && len < 1.5) yaw = Math.atan2(-ax, -az);
    let side = hit * Math.sin(t * 60 + c) * 0.05;
    if (t && n > 2) side += Math.sin(t * 5 - mid * 0.6) * 0.045 * Math.min(1, mid / 3) + Math.sin(t * 7 - mid) * 0.1 * Math.pow(Math.max(0, mid - n * 0.45) / Math.max(1, n * 0.55), 2);
    const k = links[c]!;
    const lift = c === 0 ? 0.07 : 0;
    k.p.set(at(mid, X) + Math.cos(yaw) * side, -0.5 + w * (1 + gulp(c)) * 0.5 + lift + (f.alive ? 0 : -0.06), at(mid, Z) - Math.sin(yaw) * side);
    k.q.setFromEuler(T.e.set(c === 0 ? 0.16 : 0, yaw, 0, 'YXZ'));
    k.w = w;
    k.l = w * 0.9;
    k.wide = 1.02;
    k.chest = 0;
    k.collar = false;
    s += k.l * 0.99;
    c++;
  }
  if (collar && c && c < MAX) {
    // the bare little collar that carries the spike
    const a = links[c - 1]!;
    const k = links[c]!;
    k.w = a.w * 0.62;
    k.l = a.w * 0.34;
    k.wide = 1;
    k.chest = 0;
    k.collar = true;
    k.q.copy(a.q);
    k.p.set(0, 0, 0.5 * a.l + 0.38 * k.l).applyQuaternion(a.q).add(a.p);
    c++;
  }
  return c;
}
