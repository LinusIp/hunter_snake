/** Development only (npm run dev, then /gallery.html?skin=x_dragon or ?people): models on a studio backdrop. */
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ITEM_BY_ID, type SkinItem } from '../shared/catalog.ts';
import { SnakeBody, type SnakeFrame } from '../render/Snake.tsx';
import { SoftEnvironment } from '../render/GameScene.tsx';
import { Person, type Role } from '../render/People.tsx';
import { CastleModel } from '../render/Actors.tsx';
import { THEMES } from '../game/themes.ts';
import { Scenery } from '../render/Scenery.tsx';
import { Board } from '../render/Board.tsx';
import { LEVELS } from '../game/levels.ts';
import { parseMap } from '../game/board.ts';
import { makeHero } from '../state/session.ts';
import type { Vec } from '../game/types.ts';

const ROLES: Role[] = ['knight', 'farmer', 'guard', 'woman', 'traveller', 'beret', 'king'];
const MAIN: Partial<Record<Role, string>> = { guard: '#3f74ad', traveller: '#7a4a30', king: '#7a2f2f' };
const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => Number(q.get(k) ?? d);
const PATHS: Record<string, Vec[]> = {
  line: Array.from({ length: num('n', 11) }, (_, i) => ({ x: 0, z: i - 5 })),
  curl: [[0, -3], [0, -2], [0, -1], [1, -1], [2, -1], [2, 0], [2, 1], [1, 1], [0, 1], [-1, 1], [-2, 1], [-2, 0], [-2, -1], [-3, -1]].map(([x, z]) => ({ x: x!, z: z! })),
};
const path = PATHS[q.get('path') ?? 'curl']!;
const f: SnakeFrame = { segments: path, prev: path, t: 1, dir: 'UP', invincible: false, raging: q.has('rage'), shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, mouth: num('mouth', 0) };

const level = q.has('level') ? LEVELS.find((l) => l.id === num('level', 1))! : null;
const hero = level && makeHero(level);
/** A whole world, seen from any angle: ?level=1&from=... */
function World() {
  const theme = THEMES[level!.theme];
  const st = hero!.state;
  if (!q.has('empty')) st.tiles = parseMap(level!.map).tiles;
  const a = theme.art;
  const hf: SnakeFrame = { ...f, segments: st.snake, prev: st.snake, dir: 'DOWN' };
  return (
    <>
      <SoftEnvironment top={a.skyTop} horizon={a.skyHorizon} ground={theme.ground} intensity={0.45} />
      <hemisphereLight args={[a.fillSky, a.fillGround, a.fillIntensity]} />
      <directionalLight position={[-9, 16, 8]} intensity={a.keyIntensity} color={a.key} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={6} shadow-normalBias={0.025} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
      <directionalLight position={[6, 7, -14]} intensity={a.rimIntensity} color={a.rim} />
      <Scenery theme={theme} quality="high" />
      <Board state={() => st} theme={theme} quality="high" />
      {!q.has('nosnake') && <SnakeBody frame={() => hf} skin={ITEM_BY_ID.get(q.get('skin') ?? 'classic') as SkinItem} hat={null} trail={null} />}
    </>
  );
}

function App() {
  const skin = ITEM_BY_ID.get(q.get('skin') ?? 'classic') as SkinItem;
  const target = (q.get('at') ?? '0,0,0').split(',').map(Number) as [number, number, number];
  const pos = (q.get('from') ?? '-5,4,-9').split(',').map(Number) as [number, number, number];
  return (
    <Canvas shadows="percentage" camera={{ position: pos, fov: num('fov', 30) }} gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping }} onCreated={({ camera }) => camera.lookAt(...target)}>
      {level ? <World /> : <Studio skin={skin} />}
    </Canvas>
  );
}

function Studio({ skin }: { skin: SkinItem }) {
  return (
    <>
      <color attach="background" args={['#d3cdc5']} />
      <SoftEnvironment top="#fff8e8" horizon="#efe6da" ground="#b9a58a" intensity={0.6} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[-5, 9, -6]} intensity={2} color="#fff4e2" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={6} shadow-normalBias={0.03} />
      {q.has('people') && ROLES.map((r, i) => <group key={r} position={[(i % 4) * 1.5 - 2.25, -0.5, Math.floor(i / 4) * 1.7]} rotation={[0, Math.PI + num('turn', 0), 0]}><Person role={r} mood={(q.get('mood') as 'calm') ?? 'calm'} main={MAIN[r] ?? '#4a7fb5'} accent={r === 'guard' ? '#3f74ad' : '#c8403a'} /></group>)}
      {q.has('people') && <group position={[2.25, -0.08, 1.7]} rotation={[0, Math.PI - 0.5, 0]}><CastleModel theme={THEMES.VALLEY} /></group>}
      {!q.has('people') && <SnakeBody frame={() => f} skin={skin} hat={null} trail={null} alwaysTrail />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color="#d3cdc5" /></mesh>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
