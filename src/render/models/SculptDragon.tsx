/**
 * The sculpted dragons. One chain of clay blocks, sized by the concept sheet's taper, is laid along whatever
 * spine the snake has: packed along the path on the board, or a posed curve (the sheet's stance, the shop's
 * coil). The head carries a jaw and brows that morph, eyelids, and eyes that follow the mood.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SnakeTrail, type SnakeFrame } from '../Snake.tsx';
import type { TrailItem } from '../../shared/catalog.ts';
import { FloatCloud, type CloudPose } from './FloatCloud.tsx';
import { crest, earFans, earsBehind, embered, featherClay, featherWing, gem, gemClay, gilded, haloMat, leafClay, mane, raised, plumeHalo, tailPlume, wingArm, wingHalo } from './plumage.ts';
import { halo as iceHalo, haloMat as iceHaloMat, iceCrest, iceHorn, iceMat, iceNape, icePlate, iceSpike } from './crystals.ts';
import { frostWeb, snowClay } from './frost.ts';
import type { Dir } from '../../game/types.ts';
import { damp, geo, shared } from './clay.ts';
import { softDot } from './sprites.ts';
import { Burst } from './Breath.tsx';
import { newReaction, stepReaction } from './react.ts';
import { loadPaint } from './paint.ts';
import { eyeBall, eyeMaterial, loadSculpt, sculptClay } from './sculpt.ts';
import { LID_OPEN, LID_TURN, lidClay, shutting } from './lids.ts';
import { DRAGONS, type DragonSpec } from './dragons.ts';
import { BoardPath, wrap, type Spot } from './path.ts';
import { fingers, flapping, newFlap, turning, withTurns } from './bends.ts';
import { KIN, type Clay, type Kin } from './kin/index.ts';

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
    Promise.all([loadSculpt(spec.head), loadSculpt('body'), loadSculpt('bat-wing'), spec.block ? loadSculpt(spec.block) : null, spec.feathers ? loadPaint() : null]).then(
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

/** The same parts with every mesh that has a lighter twin (`name-low`) swapped for it. */
const light = (p: DragonParts): DragonParts => Object.fromEntries(Object.entries(p).map(([k, g]: [string, Geos]) => [k, Object.fromEntries(Object.keys(g).map((n) => [n, g[`${n}-low`] ?? g[n]!]))])) as unknown as DragonParts;

/** True when a skin draws as it finally will (its sculpted parts are in, or it has none). For one-shot renders. */
export const modelReady = (skin: string): boolean => !DRAGONS[skin] || ready.has(DRAGONS[skin].head);

/** the finish of Crimson's and Glacier's clay, head and body alike: satin, deeper where it turns away */
const SATIN = { roughness: 0.48, sheen: 0, gloss: 0.5, rim: 0.3 };
const MAX = 260;
const FULL = 0.95;
/** the head's width on the board, in cells: wide enough to read from high up, narrow enough to clear the walls */
const HEAD = 1.15;
/** Block sizes down the sheet's side view, as fractions of the largest. */
const SHEET = [0.76, 1, 0.97, 0.93, 0.88, 0.79, 0.64, 0.54, 0.43, 0.38, 0.3, 0.22, 0.16];
/** The same taper on the board: distance from the tail's end -> size, measured along the sheet's long row. */
const TAPER: [number, number][] = [[0, 0.16], [0.09, 0.228], [0.29, 0.305], [0.55, 0.38], [0.87, 0.438], [1.23, 0.495], [1.65, 0.557], [2.15, 0.633], [2.75, 0.743], [3.46, 0.843], [4.24, 0.93], [5.1, 1]];
const DIR_ANGLE: Record<Dir, number> = { UP: 0, RIGHT: -Math.PI / 2, DOWN: Math.PI, LEFT: Math.PI / 2 };

/** One block of a traced pose: its middle, length, height and width, and how far the belly climbs its flank. */
export interface SpineBlock { p: [number, number, number]; l: number; h: number; w: number; chest: number; /** how much narrower the belly is than usual (0) */ slim?: number; /** how far the block's tail end points below level, and the wedge's half angle; worked out from the neighbours when missing */ tilt?: number; wedge?: number }
export interface WingPose { at: [number, number, number]; turn: [number, number, number]; /** 1 */ size?: number }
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
  /** how far each placed block curves (radians, towards its +x and +y): it is then a piece of a ring, and meets its neighbours squarely */
  turns?: [number, number][];
  /** the Phoenix's blocks are two pillows each, its back and its belly: centre, turn, width, height, length, and how
   *  much longer it grows across its width and up its height (a wedge) */
  pillows?: Pillow[][];
  /** head size (the feathered dragons' default is 1.22) */
  big?: number;
  /** the feathered wings, near (+x) and far: shoulder, turn (x, y, z) and size; and the plume's turn at the tail */
  hung?: [at: V3, turn: V3, size: number][];
  /** how far the far ice horn is turned about its root (x, y, z), as the sheet draws it */
  splay?: V3;
  /** embers hung round the pose: x, y, z, size (negative for a spark), tilt */
  embers?: [number, number, number, number, number][];
  plume?: { at: V3; q: [number, number, number, number]; size: number };
}
type V3 = [number, number, number];
export type Pillow = [x: number, y: number, z: number, qx: number, qy: number, qz: number, qw: number, w: number, h: number, l: number, wedgeX: number, wedgeY: number];

interface Link { p: THREE.Vector3; q: THREE.Quaternion; /** height */ w: number; /** width over height */ wide: number; /** length */ l: number; bx: number; by: number; /** how far the belly climbs the flank */ chest: number; /** how much narrower it is */ slim: number; /** the bare collar in front of the spike */ collar: boolean; /** on the board: which way the path runs here, and how far it turns to the block's head end and to its tail end */ yaw: number; a: number; b: number }

export function SculptDragon({ spec, parts: all, frame, calm, low, spine, trail, children }: { spec: DragonSpec; parts: DragonParts; frame: () => SnakeFrame; calm?: boolean; low?: boolean; spine?: Spine; trail?: TrailItem | null; children?: React.ReactNode }) {
  const kin: Kin | undefined = spec.kin && KIN[spec.kin];
  const parts = useMemo(() => low ? light(all) : all, [all, low]);
  const M = useMemo(() => {
    const clay = sculptClay(spec.clay, spec.feathers ? { low, sheen: 0, glow: spec.glow ?? 0.26, finished: !!kin } : { low, ...SATIN });
    const lash = spec.feathers ? clay : sculptClay(spec.clay, { low, ...SATIN, line: true });
    if (spec.feathers && clay instanceof THREE.MeshPhysicalMaterial) clay.specularIntensity = 0.4;
    if (spec.particles === 'embers') embered(clay);
    const chain = sculptClay(spec.body ?? spec.clay, spec.feathers ? { low, bend: kin?.pose.turns ? 'ring' : true, finished: !!kin } : { low, bend: true, ...SATIN });
    if (spec.feathers && !kin) gilded(chain);
    const shut = { value: 0 };
    const lid = lidClay(spec.lid ?? [spec.clay.top, spec.clay.top], spec.ink?.top ?? spec.clay.cavity, spec.particles === 'embers');
    const last = <T extends THREE.Material>(part: Clay, m: T): T => { if (m instanceof THREE.MeshStandardMaterial) kin?.finish?.(part, m, !!low); return m; };
    last('head', clay);
    last('body', chain);
    const plume = () => kin?.feathers.clay?.(!!low) ?? last('feather', featherClay(spec.feathers ?? ['#fff', '#fff', '#fff'], spec.particles === 'embers' ? 0.2 : 0.08, low));
    const shine = () => haloMat(spec.particles === 'embers' ? '#ffd777' : (spec.feathers?.[2] ?? '#fff'), spec.particles === 'embers' ? 0.75 : 0.35);
    // each wing has a shape of its own: shut, they follow the body round a bend
    const wings = [1, -1].map(() => {
      const flap = spec.feathers ? newFlap([1.11, 1.545], 0.3, 2.3) : newFlap([1, 0], 0.25, 1.45);
      const limb = spec.feathers
        ? last('arm', featherClay([spec.arm?.[0] ?? '#fff', spec.arm?.[0] ?? '#fff', spec.arm?.[1] ?? '#fff'], 0.05, low)) : sculptClay(spec.bone, { low, ...SATIN });
      if (spec.ice) snowClay(limb, spec.clay.under);
      const skin = spec.feathers ? plume() : spec.ice ? frostWeb(all.wing.membrane!, all.wing.bones!, low) : sculptClay(spec.web, { low, roughness: 0.7, sheen: 0, gloss: 0.5 });
      if (!kin?.feathers.clay) skin.side = THREE.DoubleSide;
      const [a, b] = spec.feathers ? ['arm', 'fan'] as const : ['bat', 'bat'] as const;
      return { flap, limb: flapping(limb, flap, a), skin: flapping(skin, flap, b), limbShade: flapping(new THREE.MeshDepthMaterial(), flap, a), skinShade: flapping(new THREE.MeshDepthMaterial(), flap, b), halo: flapping(shine(), flap, b), glint: kin?.feathers.shine?.material() };
    });
    const mats = {
      feather: plume(),
      clay, chain, lid, lash,
      halo: shine(),
      horn: sculptClay(spec.horn, { low, roughness: 0.42, metalness: 0.1, sheen: 0, gloss: 0.6, rim: 0.5 }),
      plate: sculptClay(spec.plate, { low, roughness: 0.4, metalness: 0.5, sheen: 0, rim: 0.25 }),
      spike: sculptClay(spec.spike ?? spec.plate, { low, roughness: 0.4, metalness: 0.2, sheen: 0, rim: 0.3 }),
      eye: last('eye', eyeMaterial(spec.eye)),
      eye2: spec.eye.look ? last('eye', eyeMaterial(spec.eye, -1)) : null,
      leaf: spec.feathers && !kin ? leafClay(spec.crest ?? spec.feathers, 0.03, low, true) : null,
      ink: last('ink', sculptClay(spec.ink ?? { top: spec.clay.cavity, under: spec.clay.cavity, cavity: spec.clay.cavity }, { low, roughness: kin ? 0.5 : 0.85, sheen: 0 })),
      gem: gemClay(),
    };
    if (spec.ice) {
      snowClay(mats.clay, undefined, 0.34);
      snowClay(mats.lash, undefined, 0.34);
      snowClay(mats.chain);
    }
    if (spec.feathers) shutting(mats.ink, spec.eyeAt, shut);
    else shutting(mats.lash, spec.eyeAt, shut, true);
    turning(chain);
    turning(mats.plate);
    return { ...mats, wings, shut };
  }, [spec, kin, low, all]);
  useEffect(() => () => [...Object.values(M), ...M.wings.flatMap((w) => Object.values(w))].forEach((m) => m instanceof THREE.Material && m.dispose()), [M]);
  const batGeo = useMemo(() => spec.feathers ? null : { bones: fingers(parts.wing.bones!, false), skin: fingers(parts.wing.membrane!, true) }, [spec, parts]);

  // the shared block and plate, with this dragon's own bends per block
  const [blockGeo, plateGeo, glowGeo, turns] = useMemo(() => {
    const g = pliable(parts.body.block!);
    const turns = g.attributes.turn as THREE.InstancedBufferAttribute;
    return [g, withTurns(spec.ice ? icePlate() : parts.body.plate!, turns), spec.ice && !low ? withTurns(iceHalo('plate', icePlate, 0.04), turns) : null, turns];
  }, [parts, spec, low]);
  const trims = useMemo(() => (kin?.trims ?? []).map((u) => ({ ...u, shape: pliable(parts.body[u.part]!), clay: turning(u.material(!!low)) })), [kin, parts, low]);
  const trimmed = useRef<(THREE.InstancedMesh | null)[]>([]);
  // the Phoenix's crest and the mane behind it, as one mesh
  const play = !spine;
  const [crestGeo, earGeo] = useMemo(() => {
    if (!spec.feathers || kin) return [null, null];
    const head = geo(`dragon-crest-${!!low}-${play}`, () => {
      const front = crest(low, play);
      const back = mane(false, low, play);
      return mergeGeometries(play ? [raised(front), back] : [front, back]);
    });
    return [head, play ? earsBehind(low) : earFans(low)];
  }, [spec, kin, low, play]);
  // a posed Phoenix: every pillow of its blocks where the concept shows it, the backs in one mesh and the bellies in another
  const cushions = useMemo(() => spine?.pillows && parts.body.back && parts.body.belly ? [parts.body.back, parts.body.belly].map((src, side) => cushion(src, side, M.chain, spine.pillows!.map((b) => b[side]).filter((p) => !!p))) : null, [spine, parts, M]);
  useEffect(() => () => cushions?.forEach((c) => c.geometry.dispose()), [cushions]);
  const plateMat = useMemo(() => turning(spec.ice ? iceMat() : M.plate), [spec, M]);
  const headSize = useMemo(() => {
    const g = parts.head.head!;
    if (kin) {
      // across the cheeks: some have ears in their sculpt
      const p = g.attributes.position!;
      let wide = 0;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) wide = Math.max(wide, Math.abs(p.getX(i)));
      return HEAD / (2 * wide);
    }
    g.computeBoundingBox();
    return HEAD / (g.boundingBox!.max.x - g.boundingBox!.min.x);
  }, [parts, kin]);
  // a relative's longer wings shrink as they shut, so that their tips stay within the same width
  const shutSize = useMemo(() => {
    if (!kin) return 1;
    const p = kin.feathers.wing(false, !!low).attributes.position!;
    let reach = 0;
    for (let i = 0; i < p.count; i++) reach = Math.max(reach, Math.hypot(p.getX(i), p.getY(i)));
    return Math.min(1, SHUT_REACH / reach);
  }, [kin, low]);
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
  const glows = useRef<(THREE.Mesh | null)[]>([]);
  const cloud = useRef<CloudPose>({ x: new Float32Array(MAX), y: new Float32Array(MAX), z: new Float32Array(MAX), n: 0, t: 0, f: null });
  const R = useRef(newReaction());
  const S = useRef({ yaw: 0, lean: 0, flap: 0, amp: 0.2, rate: 9, up: 1, tail: 0, open: 0, f: null as SnakeFrame | null, first: true });
  const links = useMemo<Link[]>(() => Array.from({ length: MAX }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), w: 1, wide: 1, l: 1, bx: 0, by: 0, chest: 0, slim: 0, collar: false, yaw: 0, a: 0, b: 0 })), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), m2: new THREE.Matrix4(), v: new THREE.Vector3(), s: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), c: new THREE.Color(), spots: { p: { x: 0, z: 0, yaw: 0 }, a: { x: 0, z: 0, yaw: 0 }, b: { x: 0, z: 0, yaw: 0 } } }), []);
  const path = useMemo(() => new BoardPath(MAX), []);

  useFrame((state, delta) => {
    const f = frame();
    const dt = Math.min(delta, 0.1); // a slow frame must not throw anything out of place
    const st = S.current;
    st.f = f;
    const t = state.clock.elapsedTime;
    const still = !!f.still;
    const anim = !still && !f.low;
    const r = stepReaction(R.current, f, t, dt, calm);
    const hit = still ? 0 : Math.max(0, 1 - f.hitAge * 2.5);
    const visible = !f.invincible || Math.floor(t * 12) % 2 === 0;
    let count = 0;
    const gulp = (i: number) => (still || f.eatAge > 3 ? 0 : Math.exp(-((i + 1 - f.eatAge * 14) ** 2) / 2.4) * 0.24);

    if (spine) count = layOnSpine(spine, links, tmp, anim ? t : 0);
    else {
      const d = wrap(DIR_ANGLE[f.dir] - st.yaw);
      st.yaw += st.first ? d : d * (1 - Math.exp(-16 * dt));
      st.lean = damp(st.lean, still ? 0 : Math.max(-0.3, Math.min(0.3, d * 0.5)), 10, dt);
      if (path.set(f)) count = layOnPath(f, path, links, tmp, still ? 0 : t, hit, gulp, !spec.feathers);
    }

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

    if (spec.particles === 'embers' && !f.low) {
      // the tail burns: a haze of light round its last blocks and the plume, and in the pose under the coil too
      const G = (C.glow ??= []);
      let g = 0;
      const shine = (x: number, y: number, z: number, size: number, a: number) => { if (visible) for (const v of [x, y, z, size, a]) G[g++] = v; };
      const first = spine ? 6 : Math.max(0, count - 4);
      for (let i = first; i < count; i++) {
        const k = links[i]!;
        const near = spine ? Math.min(1, 0.45 + (i - first) * 0.12) : (i - first + 1) / 4;
        shine(k.p.x, k.p.y - (spine ? 0.06 : 0), k.p.z, 0.55 + k.w * 0.9, near * (spine ? 0.42 : 0.3));
      }
      const e = links[count - 1];
      if (spine?.plume) {
        tmp.q.set(...spine.plume.q);
        for (const [d, size, a] of PLUME_HAZE) {
          tmp.v.set(0, 0, d).applyQuaternion(tmp.q);
          shine(spine.plume.at[0] + tmp.v.x, spine.plume.at[1] + tmp.v.y, spine.plume.at[2] + tmp.v.z, size, a);
        }
      } else if (e) {
        tmp.v.set(0, 0, 0.4).applyQuaternion(e.q);
        shine(e.p.x + tmp.v.x, e.p.y + tmp.v.y, e.p.z + tmp.v.z, 1, 0.3);
      }
      G.length = g;
    }

    // ---- blocks, plates, spike
    const B = blocks.current;
    const A = plates.current;
    if (!B || !A) return;
    if (spine?.turns) spine.turns.forEach(([x, y], i) => { links[i]!.bx = x; links[i]!.by = y; });
    else if (spine) bendBlocks(links, count, tmp, kin ? 0.82 : spine.placed ? 0.55 : 0.7, spine.blocks);
    const bend = blockGeo.attributes.bend as THREE.InstancedBufferAttribute;
    for (let i = 0; i < count; i++) {
      const k = links[i]!;
      const w = k.w * (1 + gulp(i));
      // neighbours press together; behind pillows that are placed one by one there is only a dark core, seen in the gaps between them
      if (cushions) tmp.m.compose(k.p, k.q, tmp.s.setScalar(w * (i < 8 ? 0.72 : 0)));
      else tmp.m.compose(k.p, k.q, tmp.s.set(w * k.wide, w, k.l * (kin?.press ?? (spec.feathers ? 1.11 : 1.03))));
      bend.setXYZW(i, k.bx, k.by, k.chest, k.slim);
      turns.setXYZ(i, k.a, k.b, k.l);
      B.setMatrixAt(i, tmp.m);
      trims.forEach((u, j) => {
        const m = trimmed.current[j];
        if (!m) return;
        if (!i) m.count = 0;
        if (!u.on(i, count, play)) return;
        m.setMatrixAt(m.count, tmp.m);
        (u.shape.attributes.bend as THREE.InstancedBufferAttribute).setXYZW(m.count, k.bx, k.by, k.chest, k.slim);
        (u.shape.attributes.turn as THREE.InstancedBufferAttribute).setXYZ(m.count++, k.a, k.b, k.l);
      });
      const shade = i % 2 ? 0.93 : 1;
      tmp.c.setRGB(shade + hit * 0.5 * (Math.floor(t * 14) % 2), shade, shade);
      if (cushions) tmp.c.setRGB(0.55, 0.4, 0.3);
      B.setColorAt(i, tmp.c);
      // the plate lies in the clay of the back, and shrinks or stretches with it round a bend
      tmp.v.set(0, (spec.ice ? 0.46 : 0.5) * w, 0).applyQuaternion(k.q).add(k.p);
      if (k.collar) tmp.s.setScalar(0);
      else if (spec.ice) tmp.s.set(k.w, k.w, Math.min(k.w, k.l));
      else tmp.s.set(k.w * Math.min(1, k.wide), k.w * (1 + 0.5 * Math.max(0, 0.75 - k.w)), k.l * (1 + k.by * 0.15));
      A.setMatrixAt(i, tmp.m.compose(tmp.v, k.q, tmp.s));
    }
    cushions?.forEach((c, side) => {
      spine!.pillows!.forEach((b, i) => {
        const p = b[side];
        const k = links[i];
        const at = spine!.placed?.[i]?.[0];
        if (!p || !k || !at) return;
        // it goes along with the sway of its block
        tmp.v.set(p[0] + k.p.x - at[0], p[1] + k.p.y - at[1], p[2] + k.p.z - at[2]);
        c.setMatrixAt(i, tmp.m.compose(tmp.v, tmp.q.set(p[3], p[4], p[5], p[6]), tmp.s.set(p[7] * SNUG, p[8] * SNUG, p[9] * SNUG)));
      });
      c.instanceMatrix.needsUpdate = true;
      c.visible = visible;
    });
    for (const m of trimmed.current) {
      if (!m) continue;
      for (const a of [m.instanceMatrix, m.geometry.attributes.bend!, m.geometry.attributes.turn!]) a.needsUpdate = true;
      m.visible = visible && m.count > 0;
    }
    for (const m of [B, A]) {
      m.count = (m === A && spec.feathers) || (spine && kin?.Body) ? 0 : count;
      m.instanceMatrix.needsUpdate = true;
      m.visible = visible;
    }
    if (glowPlates.current) {
      glowPlates.current.instanceMatrix = A.instanceMatrix;
      glowPlates.current.count = count;
      glowPlates.current.visible = visible;
    }
    bend.needsUpdate = turns.needsUpdate = true;
    if (B.instanceColor) B.instanceColor.needsUpdate = true;
    if (contact.current) {
      for (let i = 0; i < count; i++) {
        const k = links[i]!;
        const near = Math.max(0, 1 - (k.p.y + 0.5 - k.w * 0.5) * 2.2);
        const wide = k.w * (cushions ? 2.1 * (i < 12 ? 1 : 0) : 1.5) * near;
        contact.current.setMatrixAt(i, tmp.m.makeScale(wide, 1, wide).setPosition(k.p.x, -0.485, k.p.z));
      }
      contact.current.count = count;
      contact.current.instanceMatrix.needsUpdate = true;
      if (fire.current) {
        for (let i = 0; i < count; i++) {
          const k = links[i]!;
          const r = k.w * (cushions ? 5.5 : 4.2) * Math.max(0, 1 - (k.p.y + 0.5 - k.w * 0.5));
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
        spike.current.scale.setScalar(spec.feathers ? 0.85 : k.w * (k.collar ? 2.1 : 1.5) * (spec.ice ? 1.08 : 1));
        if (!spine) {
          // it swings out where the tail turns, and catches up a moment later
          const yaw = tmp.spots.b.yaw;
          const swing = still || st.first ? 0 : Math.max(-0.7, Math.min(0.7, wrap(st.tail - yaw) * Math.exp(-(spec.feathers ? 7 : 12) * dt)));
          st.tail = yaw + swing;
          tmp.v.set(0, 0, 0.47 * k.l).applyQuaternion(k.q);
          spike.current.position.copy(k.p).add(tmp.v);
          spike.current.quaternion.setFromEuler(tmp.e.set(spec.feathers ? -0.12 : 0, st.tail, 0, 'YXZ'));
        }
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
        h.position.set(path.headX + Math.sin(t * 70) * 0.08 * hit, 0.22 - st.up * 0.02 - (f.alive ? 0 : 0.15), path.headZ);
        h.rotation.set(0.14 - r.open * 0.12, st.yaw + hit * Math.sin(t * 50) * 0.12, st.lean, 'YXZ');
      }
      const big = spine ? spine.big ?? (spec.feathers ? 1.22 : 1) : headSize;
      h.scale.set(big * (1 + bite * 0.1), big * (1 - bite * 0.1), big * (1 + bite * 0.06));
      h.visible = visible;
      const inf = skull.current?.morphTargetInfluences;
      if (inf) {
        inf[0] = r.open * 0.85;
        inf[1] = -r.mood;
      }
      const ink = inked.current?.morphTargetInfluences;
      if (ink) ink[1] = -r.mood;
      M.shut.value = r.blink;
      lids.current.forEach((l) => {
        if (!l) return;
        l.rotation.x = LID_OPEN - r.blink * LID_TURN;
        l.visible = r.blink > 0.01; // open, it is hidden inside the skull
      });
    }

    // ---- wings
    const W = wings.current;
    const k0 = links[0];
    if (W && k0) {
      W.visible = visible && count > 0;
      st.rate = damp(st.rate, calm ? 2.2 : f.fast ? 19 : 9, 5, dt);
      st.flap += still ? 0 : Math.min(0.8, dt * st.rate);
      st.amp = damp(st.amp, still ? 0 : calm ? 0.07 : !f.alive ? 0.02 : f.fast ? 0.34 : 0.24, 4, dt);
      const beat = stroke(st.flap / (Math.PI * 2));
      // in play the wings lie shut along the back, out of the way of the cells beside the head; they open to show joy or rage
      const spread = calm || spine || (f.alive && !still && (f.raging || f.eatAge < 0.8)) ? 1 : 0;
      st.open = st.first ? spread : damp(st.open, spread, spread ? 9 : 4, dt);
      const open = st.open * st.open * (3 - 2 * st.open);
      st.up = (beat * st.amp * open) / 0.24;
      // the tips trail behind the shoulder, and the wing folds a little on its way up
      const late = stroke(st.flap / (Math.PI * 2) - 0.16);
      const rising = Math.max(0, beat - late);
      const K = spec.feathers ? FLIGHT.feather : FLIGHT.bat;
      const Z = !spec.feathers ? SHUT.bat : kin ? SHUT.feather : SHUT.phoenix;
      const at = (k: keyof typeof K) => Z[k] + (K[k] - Z[k]) * open;
      if (spine) {
        if (spec.feathers && !spine.hung) {
          // the shoulders sit on the neck block's back; the wings themselves stay upright
          tmp.v.set(0, 0.46 * k0.w, 0.12).applyQuaternion(k0.q);
          W.position.copy(k0.p).add(tmp.v);
          W.rotation.set(0, spine.look[0] * 0.5, 0);
        } else {
          W.position.set(0, 0, 0);
          W.rotation.set(0, 0, 0);
        }
      } else {
        tmp.v.set(0, at('up') * k0.w, at('back')).applyQuaternion(k0.q);
        W.position.copy(k0.p).add(tmp.v);
        W.rotation.set(at('dip'), tmp.e.setFromQuaternion(k0.q, 'YXZ').y, st.lean * open, 'YXZ');
      }
      // how far the body turns under the shut wings
      const bend = spine ? 0 : wrap(links[Math.min(2, count - 1)]!.yaw - k0.yaw) * 0.7 * (1 - open);
      sides.current.forEach((g, i) => {
        if (!g) return;
        const { wBend, wFold } = M.wings[i]!.flap;
        wFold.value = 1 - open;
        const rock = Math.sin(st.flap) * st.amp;
        const hung = spec.feathers ? spine?.hung?.[i] : undefined;
        wBend.value.set(0, 0);
        if (!spine) {
          const side = i ? -1 : 1;
          const ruffle = (1 - open) * beat * st.amp * 0.3;
          wBend.value.set((0.1 + late * st.amp * 1.9) * open * (spec.feathers ? -1 : 1), -rising * st.amp * 1.1 * open);
          const roof = at('lift');
          // in the wing's own plane, and out of it; on the outside of the bend it rides up rather than sink into the back
          const out = bend * side;
          wBend.value.x += out * Math.sin(roof) * (spec.feathers ? 1 : -1) * (out > 0 ? 1 : 0.2);
          wBend.value.y += out * Math.cos(roof);
          g.position.set(at('side'), 0, 0);
          // about the body's length it beats, swept back; then it lies down in the air, its leading edge up
          g.quaternion.setFromEuler(tmp.e.set(at('pitch'), -at('sweep') - (f.alive ? 0 : 0.5 * open) - rising * st.amp * 0.5 * open + ruffle, roof + beat * st.amp * open + ruffle - hit * 0.3 - (f.alive ? 0 : 0.35 * open), 'ZYX')).multiply(tmp.q.setFromAxisAngle(FORE, at('turn')));
          const size = at('size') * (calm && spec.feathers ? 1.4 : 1) * (shutSize + (1 - shutSize) * open); // in play they stay small, out of the camera's way
          g.scale.set(size, size, size * (spec.feathers ? -1 : 1)); // the feathers' painted side up
        } else if (hung) {
          // each where the pose puts it, in its own plane, rocking about the shoulder
          const m = i ? -1 : 1;
          g.position.set(hung[0][0] * m, hung[0][1], hung[0][2]);
          g.rotation.set(hung[1][0], hung[1][1] * m, hung[1][2] * m + rock, 'YXZ');
          g.scale.setScalar(hung[2]);
        } else if (spec.feathers) g.rotation.set(0, -0.5, -0.24 + rock, 'YXZ');
        else {
          const pose = spine.wings?.[i] ?? spine.wings?.[0];
          if (pose) {
            g.position.set(...pose.at);
            g.rotation.set(pose.turn[0], pose.turn[1], pose.turn[2] + rock, 'YXZ');
            g.scale.setScalar(pose.size ?? 1);
          }
        }
      });
      glows.current.forEach((m, i) => {
        if (!m) return;
        m.visible = open > 0.02;
        M.wings[i]!.halo.opacity = M.halo.opacity * open;
      });
      M.wings.forEach((w) => { if (w.glint) w.glint.opacity = (w.glint.userData.full ??= w.glint.opacity) * open; });
    }
    st.first = false;
  });

  const E = spec.eyeAt;
  return (
    <group>
      <instancedMesh ref={blocks} args={[blockGeo, M.chain, MAX]} customDepthMaterial={turnShade()} castShadow receiveShadow frustumCulled={false} />
      {cushions?.map((c, i) => <primitive key={i} object={c} />)}
      <instancedMesh ref={plates} args={[plateGeo, plateMat, MAX]} customDepthMaterial={turnShade()} castShadow receiveShadow frustumCulled={false} />
      {glowGeo && <instancedMesh ref={glowPlates} args={[glowGeo, turning(iceHaloMat()), MAX]} frustumCulled={false} />}
      <instancedMesh ref={contact} args={[CONTACT, spec.particles === 'embers' ? emberContact() : contactMat(), MAX]} frustumCulled={false} renderOrder={1} />
      {trims.map((u, j) => <instancedMesh key={u.part} ref={(m) => { trimmed.current[j] = m; }} args={[u.shape, u.clay, MAX]} receiveShadow frustumCulled={false} />)}
      {spec.particles === 'embers' && !low && <instancedMesh ref={fire} args={[CONTACT, fireMat(!!spine), MAX]} frustumCulled={false} />}
      {trail && <SnakeTrail trail={trail} source={tail} always={calm} />}
      <mesh ref={spike} geometry={kin ? kin.feathers.plume(!!low) : spec.feathers ? tailPlume(low) : spec.ice ? iceSpike() : parts.body.spike} material={spec.feathers ? M.feather : spec.ice ? iceMat() : M.spike} castShadow receiveShadow>
        {spec.feathers && !low && (!kin || kin.feathers.halo) && <mesh geometry={kin?.feathers.halo?.plume() ?? plumeHalo()} material={M.halo} renderOrder={2} />}
        {spec.ice && !low && <mesh geometry={iceHalo('spike', iceSpike, 0.08)} material={iceHaloMat()} />}
      </mesh>
      <group ref={headRef}>
        <mesh ref={(m) => { skull.current = m; m?.updateMorphTargets(); }} geometry={parts.head.head} material={M.clay} castShadow receiveShadow />
        {parts.head.lids && <mesh geometry={parts.head.lids} material={M.lash} />}
        {parts.head.ink && <mesh ref={(m) => { inked.current = m; m?.updateMorphTargets(); }} geometry={parts.head.ink} material={M.ink} />}
        {[1, -1].map((s, i) => (
          <group key={s} scale={[s, 1, 1]}>
            {parts.head.horn && !spec.ice && !spec.feathers && <mesh geometry={parts.head.horn} material={M.horn} castShadow receiveShadow />}
            {/* the eye and its lid share the lens's own axes, so a closed lid lies on it */}
            <group position={E.p} scale={E.r} rotation={[0, E.yaw, 0]}>
              <mesh geometry={eyeBall(!!spec.eye.iris2, low)} material={(s < 0 && M.eye2) || M.eye} receiveShadow />
              <group ref={(g) => { if (g) lids.current[i] = g; }} rotation={[LID_OPEN, 0, 0]} scale={1.05}>
                <mesh geometry={low ? LID_LOW : LID} material={M.lid} />
              </group>
            </group>
          </group>
        ))}
        {kin ? <kin.Head low={!!low} play={play} /> : spec.feathers && (
          <>
            <mesh geometry={crestGeo!} material={M.leaf!} castShadow receiveShadow />
            <mesh geometry={earGeo!} material={M.leaf!} castShadow receiveShadow />
            <mesh geometry={gem()} material={M.gem} castShadow receiveShadow />
          </>
        )}
        {!spec.feathers && !spec.ice && <mesh geometry={parts.body.plate} material={M.plate} position={[0, -0.1, 0.465]} rotation={[Math.PI / 2, 0, 0]} scale={[0.68, 0.7, 0.67]} castShadow={!low} receiveShadow />}
        {spec.ice && ICE.map(([key, make, sides]) => sides.map((s) => (
          <group key={key + s} scale={[s, 1, 1]}>
            <group position={HORN_ROOT} rotation={key === 'horn' && s < 0 && spine?.splay ? [...spine.splay, 'YXZ'] : [0, 0, 0]}>
              <group position={HORN_ROOT.clone().negate()}>
                <mesh geometry={make()} material={iceMat()} castShadow={!low} />
                {!low && <mesh geometry={iceHalo(key, make, 0.028)} material={iceHaloMat()} />}
              </group>
            </group>
          </group>
        )))}
        {!low && <Burst frame={() => S.current.f} at={spec.feathers ? [0, -0.22, -0.66] : [0, -0.36, -1.0]} dir={[0, 0.05, -1]} colors={spec.breath} />}
        {children}
      </group>
      {spec.particles && !low && <FloatCloud pose={cloud} kind={spec.particles} />}
      {spine && kin?.Body && <kin.Body low={!!low} play={play} />}
      {kin?.Air && <kin.Air low={!!low} play={play} cloud={cloud} />}
      <group ref={wings}>
        {[1, -1].map((s, i) => (
          <group key={s} scale={[s, 1, 1]}>
            <group position={[spec.feathers ? 0.26 : 0.42, spec.feathers ? -0.12 : 0, 0.02]} ref={(g) => { if (g) sides.current[i] = g; }} scale={spec.feathers ? 0.94 : spine ? 1 : 0.85}>
              {(!kin || kin.feathers.arm) && <mesh geometry={batGeo?.bones ?? kin?.feathers.arm?.(i > 0, !!low) ?? wingArm(i > 0, low)} material={M.wings[i]!.limb} customDepthMaterial={M.wings[i]!.limbShade} castShadow={!low} receiveShadow />}
              <mesh geometry={batGeo?.skin ?? kin?.feathers.wing(i > 0, !!low) ?? featherWing(i > 0, low)} material={M.wings[i]!.skin} customDepthMaterial={M.wings[i]!.skinShade} castShadow receiveShadow />
              {spec.feathers && !low && (!kin || kin.feathers.halo) && <mesh ref={(m) => { glows.current[i] = m; }} geometry={kin?.feathers.halo?.wing(i > 0) ?? wingHalo(i > 0)} material={M.wings[i]!.halo} renderOrder={2} />}
              {kin?.feathers.shine && !low && <sprite position={kin.feathers.shine.at} scale={kin.feathers.shine.size} material={M.wings[i]!.glint} />}
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}
/** A block's mesh, or an ornament's, that wedges and turns as each of its instances wants. */
function pliable(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = withTurns(src, new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3));
  return g.setAttribute('bend', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4));
}
/** Where the plume's own light hangs: how far along it, how wide, how strong. */
const PLUME_HAZE = [[0.05, 0.75, 0.65], [0.35, 1.15, 0.4], [0.75, 1.3, 0.36]] as const;
const SNUG = 1.0; // the pillows give a little where they press together
/** The pillows of one side of the posed blocks, as an instanced mesh, tinted along the body. */
function cushion(src: THREE.BufferGeometry, side: number, mat: THREE.Material, list: Pillow[]): THREE.InstancedMesh {
  const n = list.length;
  const g = withTurns(src, new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((p) => [0, 0, p[9]])), 3));
  g.setAttribute('bend', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((p) => [p[10], p[11], 0, 0])), 4));
  const m = new THREE.InstancedMesh(g, mat, n);
  m.customDepthMaterial = turnShade();
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const near = THREE.MathUtils.smoothstep(i, 8.5, 12); // the tail's own fire lights the last blocks
    const under = side ? [0.55, 0.6, 0.45][i] ?? 0 : [0.8, 0.3, 0][i] ?? 0; // and the first lie in the head's shade
    if (side) c.setRGB(1 - 0.16 * under, 1 - 0.56 * under, 1 - 0.9 * under);
    else c.setRGB(1 + 0.1 * near - 0.2 * under, 1 + 0.4 * near - 0.42 * under, 1 + 0.5 * near);
    m.setColorAt(i, c);
  }
  return m;
}
/** One wing beat over x = 0..1, 1 at the top: a quick strong stroke down, a slower one up. */
const stroke = (x: number): number => {
  const u = x - Math.floor(x);
  return Math.cos(Math.PI * 2 * (u < 0.4 ? u / 0.8 : 0.5 + (u - 0.4) / 1.2));
};
const FORE = new THREE.Vector3(0, 0, 1);
/** How wings lie in the air on the board: where the shoulder sits on the neck block (sideways; up, in block heights;
 *  back), how far the wing is turned within its own plane, laid forward, swept back and raised, and its size. */
const FLIGHT = {
  bat: { side: 0.39, up: 0.2, back: 0.26, turn: 0.1, pitch: -1.2, sweep: 0.78, dip: 0, lift: 0.12, size: 0.85 },
  feather: { side: 0.26, up: 0.2, back: 0.2, turn: -1.2, pitch: -1.05, sweep: 0.3, dip: 0, lift: 0.16, size: 0.6 },
};
/** And how they lie shut in play: along the top of the back like a resting bird's, tips to the tail. */
const SHUT: typeof FLIGHT & { phoenix: (typeof FLIGHT)['bat'] } = {
  bat: { side: 0.36, up: 0.42, back: 0.2, turn: 0, pitch: -1.5, sweep: 0.1, dip: 0, lift: -0.7, size: 0.75 },
  feather: { side: 0.33, up: 0.6, back: 0.02, turn: -1.2, pitch: -1.5, sweep: 1.2, dip: -0.13, lift: -0.55, size: 0.62 },
  // the phoenix's lie lower, down its flanks, as the bats' do
  phoenix: { side: 0.46, up: 0.45, back: 0.05, turn: -1.2, pitch: -1.5, sweep: 1.45, dip: 0, lift: -0.97, size: 0.55 },
};
const SHUT_REACH = 2.1; // from shoulder to tip, before `size`
const HORN_ROOT = new THREE.Vector3(0.31, 0.45, 0);
/** Glacier's head ice: [name, shape, which sides] */
const ICE: [string, () => THREE.BufferGeometry, number[]][] = [['horn', iceHorn, [1, -1]], ['crest', iceCrest, [1]], ['nape', iceNape, [1]]];
const turnShade = () => shared('turn-shade', () => turning(new THREE.MeshDepthMaterial()));
const CONTACT = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const contactMat = () => shared('dragon-contact', () => new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, color: '#1a0e06', opacity: 0.45 }));
const emberContact = () => shared('dragon-contact-ember', () => new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, color: '#8a3a08', opacity: 0.4 }));
const fireMat = (posed: boolean) => shared(`dragon-fire-${posed}`, () => new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, color: '#ff9a3a', opacity: posed ? 0.17 : 0.1 }));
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
    if (traced === undefined && most < 0.6 && i > n - 7) most = 0.45; // a posed tail keeps its blocks square
    k.bx = Math.max(-most, Math.min(most, (a.x - b.x) * c * 2));
    k.by = Math.max(-most, Math.min(most, (a.y - b.y) * c * 2));
    const w = traced?.[i]?.wedge;
    if (w !== undefined) k.by = (-2 * k.w * Math.tan(w)) / k.l;
  }
}
/** half a shell: open, it cups the back of the eyeball inside the skull, where no side shows it */
const LID = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const LID_LOW = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);

interface Tmp { v: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; z: THREE.Vector3; m: THREE.Matrix4; q: THREE.Quaternion; e: THREE.Euler; spots: Record<'p' | 'a' | 'b', Spot> }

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
      k.chest = k.slim = 0;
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
    k.chest = k.slim = 0;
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
    k.slim = b.slim ?? 0;
    k.collar = last;
    if (t) {
      k.p.addScaledVector(T.x, Math.sin(t * 1.5 - i * 0.45) * 0.006 * i);
      k.p.y += Math.sin(t * 1.7 - i * 0.3) * 0.008 * Math.max(0, 1 - i / 5);
    }
  });
  return B.length;
}

/**
 * Packs blocks nose to tail along the snake's path, shrinking to the tail over its last cells. Each block learns how
 * the path turns within it, and the clay bends to match (bends.ts).
 */
function layOnPath(f: SnakeFrame, path: BoardPath, links: Link[], T: Tmp, t: number, hit: number, gulp: (i: number) => number, collar: boolean): number {
  const end = path.length + 0.3;
  // the sheet's taper: full width until about four blocks from the end, sooner on a short snake
  const short = Math.max(1, 3.4 / Math.max(0.5, path.length));
  const width = (s: number) => {
    const d = Math.max(0, end - s) * short;
    let i = 1;
    while (i < TAPER.length - 1 && d > TAPER[i]![0]) i++;
    const [a, b] = [TAPER[i - 1]!, TAPER[i]!];
    return FULL * Math.min(1, a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]));
  };
  // a slow wave runs down the body, and the tail swings a little wider; steepness is its slope
  const spot = (s: number, out: Spot): Spot => {
    if (!t) return path.at(s, out);
    const near = Math.min(1, s / 3);
    const q = Math.max(0, s - path.length * 0.45) / Math.max(1, path.length * 0.55);
    const wide = 0.045 * near;
    const tail = 0.07 * q * q;
    const a = t * 4.2 - s * 0.75;
    return path.at(s, out, wide * Math.sin(a) + tail * Math.sin(a - 0.5), -0.75 * (wide * Math.cos(a) + tail * Math.cos(a - 0.5)));
  };
  let s = 0.42;
  let c = 0;
  const { p, a, b } = T.spots;
  while (s < end - 0.03 && c < MAX - 1) {
    const w = width(s + width(s) / 2) * (c ? 1 : 0.84);
    const l = Math.min(w * 0.9, (end - s) / 0.99); // the last one grows out of the tail's end
    const k = links[c]!;
    spot(s + l / 2, p);
    spot(s, a);
    spot(s + l, b);
    const shake = hit * Math.sin(t * 60 + c) * 0.05;
    const lift = c === 0 ? 0.07 : 0;
    k.p.set(p.x + Math.cos(p.yaw) * shake, -0.5 + w * (1 + gulp(c)) * 0.5 + lift + (f.alive ? 0 : -0.06), p.z - Math.sin(p.yaw) * shake);
    k.q.setFromEuler(T.e.set(c === 0 ? 0.16 : 0, p.yaw, 0, 'YXZ'));
    k.yaw = p.yaw;
    k.a = wrap(a.yaw - p.yaw);
    k.b = wrap(b.yaw - p.yaw);
    k.w = w;
    k.l = l;
    k.wide = 1.02;
    k.chest = k.slim = 0;
    k.collar = false;
    s += l * 0.99;
    c++;
  }
  if (collar && c) {
    // the bare little collar that carries the spike
    const k = links[c]!;
    k.w = FULL * 0.11;
    k.l = 0.055;
    k.wide = 1;
    k.chest = k.slim = k.a = k.b = 0;
    k.collar = true;
    spot(end + 0.38 * k.l, p);
    k.q.setFromEuler(T.e.set(0, p.yaw, 0));
    k.p.set(p.x, links[c - 1]!.p.y, p.z);
    c++;
  }
  return c;
}
