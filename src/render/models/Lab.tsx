/**
 * Model lab (dev only, not part of the build): renders one model on a plain studio background so it can be
 * compared with its concept art. Open /src/render/models/lab.html?m=dragon&view=side in `npm run dev`.
 *   m     dragon | lime | phoenix | mech | <any skin id> | people | apple | evo
 *   view  side | front | three | top
 *   pose  line | curl
 *   n     number of blocks
 *   eat, mouth, rage, hit, fast, calm, still, low = 1 to show a reaction
 *   stage 0..3 for the evolution
 */
import { createRoot } from 'react-dom/client';
import { useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ITEM_BY_ID, type SkinItem } from '../../shared/catalog.ts';
import { SnakeBody, type SnakeFrame } from '../Snake.tsx';
import { SoftEnvironment } from '../GameScene.tsx';
import type { Dir, Vec } from '../../game/types.ts';
import { Person, type Act, type Role } from '../People.tsx';
import { Apple } from './Apple.tsx';
import { EvolutionLineup } from './Evolution.tsx';

const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d);
const flag = (k: string) => q.get(k) === '1';
const m = q.get('m') ?? 'dragon';
const view = q.get('view') ?? 'side';
const poseKind = q.get('pose') ?? (view === 'side' ? 'line' : view === 'front' ? 'front' : 'curl');

const SKIN_ID: Record<string, string> = { dragon: 'x_dragon', lime: 'classic', phoenix: 'x_phoenix', mech: 'x_mech' };

function path(kind: string, n: number): { segs: Vec[]; dir: Dir } {
  if (kind === 'line') return { segs: Array.from({ length: n }, (_, i) => ({ x: i, z: 0 })), dir: 'LEFT' };
  if (kind === 'front') return { segs: Array.from({ length: n }, (_, i) => ({ x: 0, z: i })), dir: 'UP' };
  // a curl: the body comes towards the viewer and wraps round behind the head
  const pts: Vec[] = [{ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 3, z: 1 }, { x: 3, z: 0 }, { x: 3, z: -1 }, { x: 4, z: -1 }, { x: 5, z: -1 }, { x: 5, z: 0 }, { x: 5, z: 1 }, { x: 5, z: 2 }, { x: 6, z: 2 }, { x: 7, z: 2 }];
  return { segs: pts.slice(0, n), dir: 'UP' };
}

function Cam() {
  const { camera } = useThree();
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    const n = num('n', 14);
    if (m === 'people') {
      c.position.set(0, 1.6, 7.2);
      c.lookAt(0, 0.55, -0.6);
    } else if (m === 'apple') {
      c.position.set(0, 0.9, 2.4);
      c.lookAt(0, -0.1, 0);
    } else if (m === 'evo') {
      c.position.set(0, 9, 19);
      c.lookAt(0, -0.3, 0.5);
    } else if (view === 'side') {
      const cx = (n - 2) / 2;
      c.position.set(cx, 1.4, Math.max(7, n * 1.75));
      c.lookAt(cx, -0.05, 0);
    } else if (view === 'front') {
      c.position.set(0, 0.9, -4.2);
      c.lookAt(0, 0.15, 0);
    } else if (view === 'top') {
      c.position.set(2.5, 9, 4);
      c.lookAt(2.5, 0, 0.5);
    } else {
      c.position.set(-3.4, 3.1, -5.0);
      c.lookAt(1.6, -0.1, 0.8);
    }
    c.updateProjectionMatrix();
  }, [camera]);
  return null;
}

function Snake() {
  const skin = (ITEM_BY_ID.get(SKIN_ID[m] ?? m) ?? ITEM_BY_ID.get('x_dragon')) as SkinItem;
  const { segs, dir } = path(poseKind, num('n', 14));
  const frame = useMemo(() => {
    const start = performance.now();
    const f: SnakeFrame = { segments: segs, prev: segs, t: 1, dir, invincible: false, raging: flag('rage'), shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: flag('fast'), still: flag('still'), low: flag('low'), mouth: flag('mouth') ? 1 : 0 };
    return () => {
      const age = (performance.now() - start) / 1000;
      if (flag('eat')) f.eatAge = age % 1.2 + num('eatAt', 0.15);
      if (flag('hit')) f.hitAge = (age % 1.5) * 0.2;
      return f;
    };
  }, [segs, dir]);
  const stage = q.has('stage') ? num('stage', 3) : undefined;
  return <SnakeBody frame={frame} skin={skin} alwaysTrail={flag('calm')} stage={stage} />;
}

const PEOPLE: Role[] = ['knight', 'farmer', 'guard', 'woman', 'traveller', 'beret'];
function People() {
  const kinds = (q.get('who')?.split(',') as Role[] | undefined) ?? PEOPLE;
  const act = (q.get('act') ?? 'idle') as Act;
  const get = useMemo(() => () => act, [act]);
  return (
    <group>
      {kinds.map((k, i) => (
        <group key={k} position={[((i % 3) - 1) * 1.5, -0.5 + (i < 3 ? 1.35 : 0), i < 3 ? -1.2 : 0]} rotation={[0, num('yaw', -0.3), 0]}>
          <Person role={k} act={get} phase={i} />
        </group>
      ))}
    </group>
  );
}

function Scene() {
  return (
    <>
      <SoftEnvironment top="#fffaf2" horizon="#f1e9de" ground="#b9ab98" intensity={0.55} />
      <hemisphereLight args={['#fff6ea', '#b8a894', 0.75]} />
      <directionalLight position={[-5, 9, 7]} intensity={2.1} color="#fff3e2" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={8} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
      <directionalLight position={[4, 4, -8]} intensity={0.7} color="#e8eeff" />
      <Cam />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial opacity={0.18} />
      </mesh>
      {m === 'people' ? <People /> : m === 'apple' ? <Apple /> : m === 'evo' ? <EvolutionLineup /> : <Snake />}
    </>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <Canvas shadows="percentage" dpr={1} camera={{ fov: 32, near: 0.1, far: 200 }} gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, preserveDrawingBuffer: true }}>
    <color attach="background" args={['#e8e3dc']} />
    <Scene />
  </Canvas>,
);
