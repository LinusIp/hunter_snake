/** Lab only: a sculpted part framed exactly like its concept crop, for overlaying the two (scripts/fit.mjs). */
import { useEffect, useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { eyeBall, eyeMaterial, loadSculpt, OWN, sculptClay } from './sculpt.ts';
import { CRIMSON, DRAGONS } from './dragons.ts';
import { KIN } from './kin/index.ts';
import { SculptDragon, useDragonParts, type Spine } from './SculptDragon.tsx';
import { POSE, ROW, STANCE, STANCE_TURNED, WINGS_LOW } from './poses.ts';
import { standing } from './ShopPose.tsx';
import { SoftEnvironment } from '../GameScene.tsx';
import type { SnakeFrame } from '../Snake.tsx';
import { EmberSnake, useEmberParts } from './EmberSnake.tsx';
import { EMBER_POSES, type EmberPose } from './emberPoses.ts';

if (/[?&]m=fit/.test(location.search)) OWN.value = 0; // colours are matched in neutral light

/** view -> [yaw from the front, pitch, centre, world height of the frame, field of view in degrees] */
export const FRAMES: Record<string, [number, number, [number, number, number], number, number?]> = {
  // the head crops' cameras, solved together from ten landmarks seen in all of them (scripts/sculpt/crimson-head.mjs)
  front: [0, 0.06, [0, 0.228, -0.239], 1.645, 8],
  side: [-1.379, -0.035, [-0.007, 0.218, -0.245], 1.729, 8],
  three: [0.553, 0.168, [0.141, 0.341, -0.105], 1.957, 8],
  close: [0.649, 0.206, [0.004, 0.037, -0.264], 1.329, 12],
  // not in the concept: to check the far sides
  top: [0, 1.45, [0, 0, -0.1], 2.4],
  back: [2.5, 0.35, [0, 0.2, -0.1], 2.4],
};
export function FitCam({ view }: { view: string }) {
  const { camera } = useThree();
  useEffect(() => {
    // &cam=yaw,pitch,x,y,z,height looks from anywhere else: the top, the back, a close-up
    const free = new URLSearchParams(location.search).get('cam')?.split(',').map(Number);
    // a relative of the Phoenix was traced through its card's own camera
    const card = view === 'sheet-card' && DRAGONS[new URLSearchParams(location.search).get('skin') ?? '']?.kin;
    const [yaw, pitch, at, h, fov = 20]: (typeof FRAMES)[string] = free ? [free[0]!, free[1]!, [free[2]!, free[3]!, free[4]!], free[5]!] : card ? [0.5, 0.19, [0, KIN[card].card.look, 0], KIN[card].card.tall] : (FRAMES[view] ?? FRAMES.front!);
    const c = camera as THREE.PerspectiveCamera;
    c.fov = fov;
    const d = h / 2 / Math.tan((fov * Math.PI) / 360);
    c.position.set(at[0] + Math.sin(yaw) * Math.cos(pitch) * d, at[1] + Math.sin(pitch) * d, at[2] - Math.cos(yaw) * Math.cos(pitch) * d);
    c.lookAt(...at);
    if (view === 'sheet-phead') c.setViewOffset(1024, 1024, 420, 20, 460, 460);
    c.updateProjectionMatrix();
  }, [camera, view]);
  return null;
}
export function FitModel({ name, open }: { name: string; open: number }) {
  const [geo, setGeo] = useState<Record<string, THREE.BufferGeometry> | null>(null);
  useEffect(() => void loadSculpt(name).then(setGeo), [name]);
  const mat = useMemo(() => sculptClay(CRIMSON.clay, { roughness: 0.48, sheen: 0, gloss: 0.5, rim: 0.3 }), []);
  const lash = useMemo(() => sculptClay(CRIMSON.clay, { roughness: 0.48, sheen: 0, gloss: 0.5, rim: 0.3, line: true }), []);
  const horn = useMemo(() => sculptClay(CRIMSON.horn, { roughness: 0.42, metalness: 0.1, sheen: 0, gloss: 0.6, rim: 0.5 }), []);
  const eye = useMemo(() => eyeMaterial(CRIMSON.eye), []);
  let n = 0;
  useFrame(() => {
    if (geo && ++n > 4) (window as unknown as { __ready: boolean }).__ready = true;
  });
  if (!geo) return null;
  const E = CRIMSON.eyeAt;
  return (
    <group>
      {Object.entries(geo).filter(([k]) => !/^horn|-low$/.test(k)).map(([k, g]) => <mesh key={k} geometry={g} material={k === 'lids' ? lash : mat} castShadow receiveShadow ref={(m) => { m?.updateMorphTargets(); if (m?.morphTargetInfluences) m.morphTargetInfluences[0] = open; }} />)}
      {[1, -1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          {geo.horn && <mesh geometry={geo.horn} material={horn} castShadow receiveShadow />}
          <mesh geometry={eyeBall(!!CRIMSON.eye.iris2)} material={eye} position={E.p} scale={E.r} rotation={[0, E.yaw, 0]} receiveShadow />
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ the whole dragon, posed as on its sheet
/** A camera `back` cells behind the head and `up` above the floor, aimed `ahead` in front of it. */
const behind = (back: number, up: number, ahead: number, fov: number): (typeof FRAMES)[string] =>
  [Math.PI, Math.atan2(up, back + ahead), [0, 0, -ahead], 2 * Math.hypot(up, back + ahead) * Math.tan((fov * Math.PI) / 360), fov];
const SHEET_VIEWS: typeof FRAMES = {
  'sheet-front': [0, 0.085, [0, 1.4, 0], 4.28],
  'sheet-side': [-Math.PI / 2, 0.05, [0, 1.35, 0.7], 4.3],
  'sheet-three': [0.5, 0.18, [-0.15, 1.52, 0.2], 4.4],
  'sheet-card': [0.5, 0.05, [0.42, 1.5, 0.3], 5.0],
  'sheet-phoenix': [0.5, 0.2, [0, 1.35, 0], 4.9],
  // the phoenix's head alone: a crop of the same picture
  'sheet-phead': [0.5, 0.2, [0, 1.35, 0], 4.9],
  // not on the sheet: from behind, above and the front, to see that nothing is broken there
  back: [Math.PI - 0.5, 0.35, [0, 1.3, 0.7], 5],
  'board-back': [Math.PI - 0.25, 0.95, [0, 0, 2.5], 8],
  'board-front': [0.35, 0.8, [0, 0, 1], 5],
  // the game's third-person camera (add go=1, live=1, and turn=1): on a landscape screen, on an upright phone, and as
  // close as it comes at the board's edge
  chase: behind(4.7, 2.8, 4, 60),
  'chase-phone': behind(5.2, 3.5, 3.4, 74),
  'chase-edge': behind(2, 2, 3, 60),
  'chase-near': [Math.PI - 0.35, 0.34, [0, 0.5, 1.2], 4.6, 50],
  row: [-Math.PI / 2, 0.19, [0, 0.0, 3.13], 8.75],
};
Object.assign(FRAMES, SHEET_VIEWS);
const S_BEND = [[1, 1], [1, 2], [0, 2], [0, 3], [1, 3], [2, 3], [2, 4], [2, 5], [1, 5], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [0, 10]].map(([x, z]) => ({ x: x!, z: z! }));
/** &walk=1: round and round a loop of corners, as in the game, to watch it move. */
const LOOP = (['UP', 'UP', 'RIGHT', 'UP', 'RIGHT', 'RIGHT', 'DOWN', 'RIGHT', 'DOWN', 'DOWN', 'LEFT', 'LEFT', 'DOWN', 'LEFT', 'LEFT', 'UP'] as const);
function walk(f: SnakeFrame, s: number, n: number): SnakeFrame {
  const k = s * (f.fast ? 9 : 5);
  const at = (i: number) => {
    const c = { x: -2, z: 2 };
    const m = ((i % LOOP.length) + LOOP.length) % LOOP.length;
    for (let j = 0; j < m; j++) { const d = LOOP[j]; if (d === 'UP') c.z--; else if (d === 'DOWN') c.z++; else if (d === 'LEFT') c.x--; else c.x++; }
    return c;
  };
  const i = Math.floor(k);
  f.segments = Array.from({ length: n }, (_, j) => at(i + 1 - j));
  f.prev = Array.from({ length: n }, (_, j) => at(i - j));
  f.t = k - i;
  f.dir = LOOP[((i % LOOP.length) + LOOP.length) % LOOP.length]!;
  f.eatAge = s % 4;
  return f;
}
// drawn from the front, the sheet's lowest blocks show more of their red flanks
const FRONT: Spine = { ...STANCE, look: [0, -0.06, 0], wings: WINGS_LOW, blocks: STANCE.blocks!.map((b, i) => (i === 3 ? { ...b, chest: -0.3 } : i === 4 ? { ...b, chest: -0.6, p: [b.p[0], b.p[1] - 0.1, b.p[2]] } : b)) };
const FRONT_ICE: Spine = { ...FRONT, head: [0, FRONT.head[1] - 0.05, FRONT.head[2]], look: [0, -0.015, 0] }; // its sheet has the head a little lower
export function FitDragon({ skin, view, q }: { skin: string; view: string; q: URLSearchParams }) {
  const row = view === 'row';
  const spec = DRAGONS[skin] ?? CRIMSON;
  const parts = useDragonParts(spec);
  const frame = useMemo(() => {
    // &turn=1 bends the body twice, &turn=2 is a tight S; &t=0..1 is how far into the next step, &fast=1, &eaten=seconds since a meal
    const n = Number(q.get('n') ?? 8);
    const turn = q.get('turn');
    const path = Array.from({ length: n + 1 }, (_, i) => (turn === '1' && i > 2 ? { x: Math.min(i - 2, 3), z: 2 + Math.max(0, i - 5) } : turn === '2' && i > 1 ? S_BEND[Math.min(i, S_BEND.length + 1) - 2]! : { x: 0, z: i }));
    const t = Number(q.get('t') ?? 1);
    const at = performance.now() / 1000;
    const f: SnakeFrame = { segments: path.slice(0, n), prev: t < 1 ? path.slice(1) : path.slice(0, n), t, dir: 'UP', invincible: false, raging: q.get('rage') === '1', shielded: false, teleported: false, alive: q.get('dead') !== '1', eatAge: Number(q.get('eaten') ?? 99), hitAge: 99, powerAge: 99, fast: q.get('fast') === '1', still: q.get('live') !== '1', low: q.get('low') === '1', mouth: q.get('mouth') === '1' ? 1 : 0, shut: q.has('shut') ? Number(q.get('shut')) : undefined };
    if (q.get('walk') === '1') return () => walk(f, performance.now() / 1000 - at, n);
    return () => f;
  }, [q]);
  let n = 0;
  useFrame(() => {
    if (parts && ++n > 6) (window as unknown as { __ready: boolean }).__ready = true;
  });
  const spine = /^(board|chase)/.test(view) ? undefined
    : row ? (q.get('board') === '1' || spec.feathers ? undefined : ROW)
      : spec.feathers ? (view === 'sheet-phoenix' || view === 'sheet-phead' ? POSE : standing(skin))
        : view === 'sheet-front' ? (spec.ice ? FRONT_ICE : FRONT) : view === 'sheet-side' ? STANCE : STANCE_TURNED;
  return parts && <SculptDragon spec={spec} parts={parts} frame={frame} calm={q.get('go') !== '1'} low={q.get('low') === '1'} spine={spine} />;
}

// ------------------------------------------------------------------ Ember, in the poses of the hatchling sheet
Object.assign(FRAMES, {
  'ember-front': [0.01, 0.02, [0, 0.6, 0], 2.64],
  'ember-side': [-Math.PI / 2, 0.02, [0, 0.6, 0.34], 2.64],
  'ember-three': [0.367, -0.03, [0.117, 0.619, 0.045], 2.63],
  'ember-row': [-Math.PI / 2, 0.08, [0, 0.118, 1.2], 4.28],
  'ember-face': [0.253, 0.02, [-0.0735, 1.003, -0.019], 1.685],
  'ember-top': [Math.PI + 0.4, 1.0, [0, 0.4, 0.5], 3.6],
  'ember-back': [Math.PI - 0.5, 0.35, [0, 0.6, 0.4], 3.2],
} satisfies typeof FRAMES);
/** the hatchling sheet's studio: one very big soft light above and a little to the left, and lots of bounce */
export function EmberStudio({ view }: { view: string }) {
  const side = view === 'ember-side' || view === 'ember-row';
  return (
    <>
      <SoftEnvironment top="#fff8f0" horizon="#efe6dd" ground="#b5a79c" intensity={0.6} />
      <hemisphereLight args={['#fff6ec', '#b8a494', 0.9]} />
      <directionalLight position={side ? [-9, 2, -2] : [1, 2, -9]} intensity={0.45} color="#fff4e6" />
      <directionalLight position={side ? [-4, 11, -2] : [2, 11, -4]} intensity={1.1} color="#fff4e6" castShadow shadow-intensity={0.4} shadow-mapSize={[1024, 1024]} shadow-radius={14} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} />
    </>
  );
}
export function FitEmber({ view, q }: { view: string; q: URLSearchParams }) {
  const parts = useEmberParts(true);
  const on = (k: string) => q.get(k) === '1';
  const frame = useMemo(() => {
    const segs = Array.from({ length: Number(q.get('n') ?? 5) }, (_, i) => ({ x: 0, z: i }));
    const f: SnakeFrame = { segments: segs, prev: segs, t: 1, dir: 'UP', invincible: false, raging: on('rage'), shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, still: !on('live'), mouth: on('mouth') ? 1 : 0 };
    return () => f;
  }, [q]);
  let n = 0;
  useFrame(() => {
    if (parts && ++n > 6) (window as unknown as { __ready: boolean }).__ready = true;
  });
  const key = q.get('pose') ?? view.slice(6);
  const pose = (EMBER_POSES as Record<string, EmberPose>)[key === 'top' || key === 'back' ? 'side' : key];
  return parts && <EmberSnake parts={parts} frame={frame} calm pose={key === 'board' ? undefined : pose} />;
}
