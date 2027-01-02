/**
 * Model lab (dev only, not part of the build): renders one model on a plain studio background so it can be
 * compared with its concept art. Open /src/render/models/lab.html?m=dragon&view=side in `npm run dev`.
 *   m     dragon | lime | phoenix | mech | <any skin id> | people | apple | evo | hatch (world, yaw, hop) | plain (every block skin; from, count)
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
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GlbLab } from './Glb.tsx';
import { Hatchling } from './Hatchling.tsx';
import { ShopSnake } from './ShopPose.tsx';
import { EmberStudio, FitCam, FitDragon, FitEmber, FitModel } from './Fit.tsx';
import { DragonHead } from './Heads.tsx';
import { DRAGON_LOOK } from './looks.ts';
import { clay } from './clay.ts';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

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
    if (m === 'fit') return;
    const c = camera as THREE.PerspectiveCamera;
    const n = num('n', 14);
    if (m === 'shop') {
      const k = (q.get('skins') ?? 'x_dragon').split(',').length;
      c.position.set(0, 3, 8 + k * 7);
      c.lookAt(0, 0.9, 0);
    } else if (m === 'glb' || m === 'part') {
      // one sculpted part, seen as in its concept crop
      const part = q.get('part') ?? 'head';
      const d = part === 'whole' ? 6.5 : part === 'head' ? 3.4 : 2.8;
      const y = part === 'whole' ? 0.7 : 0.1;
      if (view === 'side') c.position.set(-d, y + 0.2, 0);
      else if (view === 'front') c.position.set(0, y + 0.2, -d);
      else c.position.set(-d * 0.62, y + d * 0.3, -d * 0.72);
      c.lookAt(part === 'wing' ? 0.7 : 0, y, 0);
    } else if (m === 'people') {
      c.position.set(0, 1.6, 7.2);
      c.lookAt(0, 0.55, -0.6);
    } else if (m === 'apple') {
      c.position.set(0, 0.9, 2.4);
      c.lookAt(0, -0.1, 0);
    } else if (m === 'hatch') {
      const one = q.has('world');
      c.position.set(0, one ? 0.7 : 2.4, one ? 2.6 : 8.2);
      c.lookAt(0, one ? 0 : -0.1, 0);
    } else if (m === 'plain') {
      c.position.set(0, 17, 23);
      c.lookAt(0, -0.5, 0.6);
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

/** The eleven rescued hatchlings; `world` shows one, `yaw` turns them. */
function Hatchlings() {
  const one = num('world', 0);
  const all = one ? [one] : Array.from({ length: 11 }, (_, i) => i + 1);
  return <group>{all.map((w, i) => <group key={w} position={one ? [0, -0.5, 0] : [((i % 6) - (i < 6 ? 2.5 : 2)) * 1.25, -0.5, i < 6 ? -1 : 0.9]} rotation={[0, Math.PI + num('yaw', 0.35), 0]}><Hatchling world={w} still={flag('still')} hop={num('hop', 0)} /></group>)}</group>;
}

/** Every skin without a sculpted model, in rows (`from` and `count` page through them). */
function PlainGrid() {
  const skins = useMemo(() => [...ITEM_BY_ID.values()].filter((i): i is SkinItem => i.kind === 'skin' && !['dragon', 'phoenix', 'mech'].includes(i.shape ?? '')).slice(num('from', 0), num('from', 0) + num('count', 24)), []);
  return (
    <group>
      {skins.map((s, i) => {
        const segs = [[0, 1], [0, 0], [1, 0], [2, 0], [2, -1], [3, -1]].map(([x, z]) => ({ x: x as number, z: z as number }));
        const f: SnakeFrame = { segments: segs, prev: segs, t: 1, dir: 'DOWN', invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: flag('hit') ? 0.1 : 99, powerAge: 99, fast: false, still: flag('still'), low: flag('low'), mouth: num('open', 0) };
        return <group key={s.id} position={[(i % 6) * 5 - 14, 0, Math.floor(i / 6) * 4 - 6]}><SnakeBody frame={() => f} skin={s} /></group>;
      })}
    </group>
  );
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

/** Dev: exports the whole scene's snake as a binary glTF into window.__glb (base64), to test the GLB pipeline. */
function Exporter() {
  const { scene } = useThree();
  useEffect(() => {
    const id = window.setTimeout(() => {
      const target = scene.getObjectByName('export') ?? scene;
      new GLTFExporter().parse(target, (r) => {
        const b = new Uint8Array(r as ArrayBuffer);
        let bin = '';
        for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
        (window as unknown as { __glb: string }).__glb = btoa(bin);
      }, () => undefined, { binary: true, onlyVisible: true });
    }, 1200);
    return () => window.clearTimeout(id);
  }, [scene]);
  return null;
}

/** Dev: one procedural part on its own, posed as a Tripo export would be (facing +z), to test the GLB pipeline. */
function TestPart({ part }: { part: string }) {
  const f: SnakeFrame = useMemo(() => ({ segments: [], prev: [], t: 1, dir: 'UP', invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, still: true }), []);
  const red = useMemo(() => clay({ color: DRAGON_LOOK.top, low: true }), []);
  const gold = useMemo(() => clay({ color: DRAGON_LOOK.plate, low: true }), []);
  if (part === 'head') return <group rotation={[0, Math.PI, 0]} scale={2}><DragonHead frame={() => f} look={DRAGON_LOOK} mat={red} breath={false} /></group>;
  if (part === 'block') return <group scale={3}><mesh material={red} geometry={new RoundedBoxGeometry(0.9, 0.9, 0.9, 4, 0.17)} /><mesh material={gold} position={[0, 0.47, 0]} geometry={new RoundedBoxGeometry(0.5, 0.12, 0.46, 3, 0.05)} /></group>;
  if (part === 'tail') return <group scale={2}><mesh material={red} geometry={new RoundedBoxGeometry(0.9, 0.9, 0.6, 4, 0.17)} /><mesh material={gold} position={[0, 0, 0.6]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.3, 0.7, 24]} /></mesh></group>;
  return <group><mesh material={red} position={[0.6, 0.3, 0]}><boxGeometry args={[1.2, 0.9, 0.05]} /></mesh></group>;
}

function Scene() {
  return (
    <>
      {m === 'fit' && view.startsWith('ember') ? <EmberStudio view={view} /> : m === 'fit' ? (
        <>
          {/* the concept sheets' studio: a big soft key from the upper left, lots of fill, a faint rim */}
          <SoftEnvironment top="#fff8f0" horizon="#efe6dd" ground="#b5a79c" intensity={0.6} />
          <hemisphereLight args={['#fff4ea', '#b09a8e', 0.8]} />
          <directionalLight position={view === 'sheet-side' || view === 'side' || view === 'row' ? [-7, 9, -2] : [3.5, 9, -7]} intensity={1.15} color="#fff2e4" castShadow shadow-mapSize={[1024, 1024]} shadow-radius={9} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
        </>
      ) : (
        <>
        <SoftEnvironment top="#fffaf2" horizon="#f1e9de" ground="#b9ab98" intensity={0.55} />
          <hemisphereLight args={['#fff6ea', '#b8a894', 0.75]} />
          <directionalLight position={[-5, 9, 7]} intensity={2.1} color="#fff3e2" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={8} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
          <directionalLight position={[4, 4, -8]} intensity={0.7} color="#e8eeff" />
        </>
      )}
      <Cam />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial opacity={q.get('skin') === 'x_phoenix' && view.startsWith('sheet') ? 0 : 0.18} />{/* the phoenix's picture has no cast shadow, only the one under its coil */}
      </mesh>
      {m === 'hatch' ? <Hatchlings /> : m === 'plain' ? <PlainGrid /> : m === 'fit' ? <><FitCam view={view} />{view.startsWith('ember') ? <FitEmber view={view} q={q} /> : /^(sheet|row|back|board|chase)/.test(view) ? <FitDragon skin={q.get('skin') ?? 'x_dragon'} view={view} q={q} /> : <FitModel name={q.get('part') ?? 'crimson-head'} open={num('open', 0)} />}</> : m === 'people' ? <People /> : m === 'apple' ? <Apple /> : m === 'evo' ? <EvolutionLineup /> : m === 'shop' ? <group position={[0, 0, 0]}>{(q.get('skins') ?? 'x_dragon').split(',').map((id, i, all) => <group key={id} position={[(i - (all.length - 1) / 2) * 5, 0, 0]}><ShopSnake skin={ITEM_BY_ID.get(id) as SkinItem} /></group>)}</group> : m === 'part' ? <group name="export"><TestPart part={q.get('part') ?? 'head'} /></group> : m === 'glb' ? <GlbLab skin={q.get('skin') ?? 'x_dragon'} part={q.get('part') ?? 'head'} /> : <group name="export"><Snake /></group>}
      {flag('export') && <Exporter />}
    </>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <Canvas shadows="percentage" dpr={1} camera={{ fov: 32, near: 0.1, far: 200 }} gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, preserveDrawingBuffer: true }}>
    <color attach="background" args={[q.has('bg') ? `#${q.get('bg')}` : m === 'fit' ? (q.get('skin') === 'x_phoenix' && view.startsWith('sheet') ? '#cbb8ab' : '#d3cbc5') : '#e8e3dc']} />
    <Scene />
  </Canvas>,
);
