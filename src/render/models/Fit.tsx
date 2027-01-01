/** Lab only: a sculpted part framed exactly like its concept crop, for overlaying the two (scripts/fit.mjs). */
import { useEffect, useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { eyeBall, eyeTexture, loadSculpt, sculptClay } from './sculpt.ts';
import { CRIMSON, DRAGONS } from './dragons.ts';
import { SculptDragon, useDragonParts } from './SculptDragon.tsx';
import { SoftEnvironment } from '../GameScene.tsx';
import { COIL, STANCE } from './ShopPose.tsx';
import type { SnakeFrame } from '../Snake.tsx';
import { EmberSnake, useEmberParts } from './EmberSnake.tsx';
import { EMBER_POSES, type EmberPose } from './emberPoses.ts';

/** view -> [yaw from the front, pitch, centre, world height of the frame] */
export const FRAMES: Record<string, [number, number, [number, number, number], number]> = {
  front: [0, 0, [0, 0.228, 0], 1.645],
  side: [-Math.PI / 2, 0, [0, 0.2125, -0.255], 1.75],
  three: [0.66, 0.02, [0.12, 0.33, -0.2], 1.86],
};
export function FitCam({ view }: { view: string }) {
  const { camera } = useThree();
  useEffect(() => {
    const [yaw, pitch, at, h] = FRAMES[view] ?? FRAMES.front!;
    const c = camera as THREE.PerspectiveCamera;
    c.fov = 20;
    const d = h / 2 / Math.tan((10 * Math.PI) / 180);
    c.position.set(at[0] + Math.sin(yaw) * Math.cos(pitch) * d, at[1] + Math.sin(pitch) * d, at[2] - Math.cos(yaw) * Math.cos(pitch) * d);
    c.lookAt(...at);
    c.updateProjectionMatrix();
  }, [camera, view]);
  return null;
}
export function FitModel({ name, open }: { name: string; open: number }) {
  const [geo, setGeo] = useState<Record<string, THREE.BufferGeometry> | null>(null);
  useEffect(() => void loadSculpt(name).then(setGeo), [name]);
  const mat = useMemo(() => sculptClay(CRIMSON.clay), []);
  const horn = useMemo(() => sculptClay(CRIMSON.horn, { roughness: 0.42 }), []);
  const eye = useMemo(() => new THREE.MeshPhysicalMaterial({ map: eyeTexture(CRIMSON.eye), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#ffffff', emissiveMap: eyeTexture(CRIMSON.eye), emissiveIntensity: 0.18 }), []);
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
          <mesh geometry={eyeBall()} material={eye} position={E.p} scale={E.r} rotation={[0, E.yaw, 0]} receiveShadow />
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ the whole dragon, posed as on its sheet
const SHEET_VIEWS: Record<string, [number, number, [number, number, number], number]> = {
  'sheet-front': [0, 0.03, [0, 1.35, 0], 4.3],
  'sheet-side': [-Math.PI / 2, 0.0, [0, 1.35, 0.7], 4.3],
  'sheet-three': [0.58, 0.04, [-0.17, 1.5, 0.2], 4.42],
  'sheet-card': [0.5, 0.05, [0.42, 1.5, 0.3], 5.0],
  'sheet-phoenix': [0.42, 0.06, [0.5, 1.55, 0.3], 5.1],
  row: [-Math.PI / 2, 0.0, [0, 0.0, 3.13], 8.75],
};
Object.assign(FRAMES, SHEET_VIEWS);
export function FitDragon({ skin, row, q }: { skin: string; row: boolean; q: URLSearchParams }) {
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
  return parts && <SculptDragon spec={spec} parts={parts} frame={frame} calm spine={row ? undefined : spec.feathers ? COIL : STANCE} />;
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
