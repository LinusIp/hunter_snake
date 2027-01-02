/** Lab only: a sculpted part framed exactly like its concept crop, for overlaying the two (scripts/fit.mjs). */
import { useEffect, useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { eyeBall, eyeMaterial, loadSculpt, sculptClay } from './sculpt.ts';
import { CRIMSON, DRAGONS } from './dragons.ts';
import { SculptDragon, useDragonParts } from './SculptDragon.tsx';
import { COIL, POSE, ROW, STANCE, STANCE_TURNED, WINGS_LOW } from './ShopPose.tsx';
import type { SnakeFrame } from '../Snake.tsx';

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
    const [yaw, pitch, at, h, fov = 20]: (typeof FRAMES)[string] = free ? [free[0]!, free[1]!, [free[2]!, free[3]!, free[4]!], free[5]!] : (FRAMES[view] ?? FRAMES.front!);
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
  const mat = useMemo(() => sculptClay(CRIMSON.clay), []);
  const horn = useMemo(() => sculptClay(CRIMSON.horn, { roughness: 0.42, sheen: 0.05 }), []);
  const eye = useMemo(() => eyeMaterial(CRIMSON.eye), []);
  let n = 0;
  useFrame(() => {
    if (geo && ++n > 4) (window as unknown as { __ready: boolean }).__ready = true;
  });
  if (!geo) return null;
  const E = CRIMSON.eyeAt;
  return (
    <group>
      {Object.entries(geo).filter(([k]) => k !== 'horn').map(([k, g]) => <mesh key={k} geometry={g} material={mat} castShadow receiveShadow ref={(m) => { m?.updateMorphTargets(); if (m?.morphTargetInfluences) m.morphTargetInfluences[0] = open; }} />)}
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
const SHEET_VIEWS: Record<string, [number, number, [number, number, number], number]> = {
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
  row: [-Math.PI / 2, 0.19, [0, 0.0, 3.13], 8.75],
};
Object.assign(FRAMES, SHEET_VIEWS);
const FRONT = { ...STANCE, wings: WINGS_LOW };
export function FitDragon({ skin, view, q }: { skin: string; view: string; q: URLSearchParams }) {
  const row = view === 'row';
  const spec = DRAGONS[skin] ?? CRIMSON;
  const parts = useDragonParts(spec);
  const frame = useMemo(() => {
    const segs = Array.from({ length: Number(q.get('n') ?? 8) }, (_, i) => ({ x: 0, z: i }));
    const f: SnakeFrame = { segments: segs, prev: segs, t: 1, dir: 'UP', invincible: false, raging: q.get('rage') === '1', shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, still: q.get('live') !== '1', mouth: q.get('mouth') === '1' ? 1 : 0 };
    return () => f;
  }, [q]);
  let n = 0;
  useFrame(() => {
    if (parts && ++n > 6) (window as unknown as { __ready: boolean }).__ready = true;
  });
  const spine = view.startsWith('board') ? undefined
    : row ? (q.get('board') === '1' || spec.feathers ? undefined : ROW)
      : spec.feathers ? (view === 'sheet-phoenix' ? POSE : COIL)
        : view === 'sheet-front' ? FRONT : view === 'sheet-side' ? STANCE : STANCE_TURNED;
  return parts && <SculptDragon spec={spec} parts={parts} frame={frame} calm={q.get('go') !== '1'} spine={spine} />;
}
