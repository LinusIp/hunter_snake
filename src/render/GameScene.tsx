import { Suspense, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { THEMES } from '../game/themes.ts';
import { powerActive, isInvincible } from '../game/engine.ts';
import { ITEM_BY_ID, type HatItem, type SkinItem, type TrailItem } from '../shared/catalog.ts';
import type { Session } from '../state/session.ts';
import { Board, FogOfWar } from './Board.tsx';
import { EnemyView, PickupView } from './Actors.tsx';
import { Scenery } from './Scenery.tsx';
import { SnakeBody, type SnakeFrame } from './Snake.tsx';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { Effects } from './Effects.tsx';

export interface Look { skin: string; hat: string | null; trail: string | null }

export interface SceneProps {
  session: Session;
  look: Look;
  quality: 'high' | 'low';
  reducedMotion: boolean;
  view: number; // camera rotation, quarter turns
  popupLayer: React.RefObject<HTMLDivElement | null>;
  /** Menu showcase: slow orbit, wider shot. */
  showcase?: boolean;
  /** Called every frame; the menu uses it to run the demo bot. */
  onFrame?: (dtMs: number) => void;
}

function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    (window as unknown as { __gl?: unknown }).__gl = gl;
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.2;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Exposure({ value }: { value: number }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = value;
  }, [gl, value]);
  return null;
}

function CameraRig({ session, view, showcase, reducedMotion }: { session: Session; view: number; showcase?: boolean; reducedMotion: boolean }) {
  const { camera, size } = useThree();
  const yaw = useRef(view * (Math.PI / 2));
  const target = useRef(new THREE.Vector3());
  const orbit = useRef(0);
  useFrame((_, delta) => {
    const cam = camera as THREE.PerspectiveCamera;
    const portrait = size.width / size.height < 0.9;
    const desiredFov = portrait ? 55 : 45;
    if (cam.fov !== desiredFov) {
      cam.fov = desiredFov;
      cam.updateProjectionMatrix();
    }
    const goalYaw = view * (Math.PI / 2) + (showcase ? orbit.current : 0);
    if (showcase) orbit.current += delta * (reducedMotion ? 0.02 : 0.08);
    let d = goalYaw - yaw.current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    yaw.current += d * Math.min(1, delta * 6);
    const head = session.state.snake[0] ?? { x: 0, z: 0 };
    const follow = portrait && !showcase;
    const tx = follow ? Math.max(-4, Math.min(4, head.x)) : 0;
    const tz = follow ? Math.max(-4, Math.min(4, head.z)) : 0;
    target.current.lerp(new THREE.Vector3(tx, 0, tz), Math.min(1, delta * 3));
    const dist = showcase ? 21 : portrait ? 21 : 18.5 * Math.max(1, 1.5 / (size.width / size.height));
    const pitch = portrait ? 1.0 : showcase ? 0.62 : 0.8;
    const sh = session.shake * (reducedMotion ? 0 : 0.35);
    cam.position.set(
      target.current.x + Math.sin(yaw.current) * Math.cos(pitch) * dist + (Math.random() - 0.5) * sh,
      Math.sin(pitch) * dist + (Math.random() - 0.5) * sh,
      target.current.z + Math.cos(yaw.current) * Math.cos(pitch) * dist + (Math.random() - 0.5) * sh,
    );
    cam.lookAt(target.current.x, -0.5, target.current.z + (showcase ? 0 : -0.5));
  });
  return null;
}

function Actors({ session }: { session: Session }) {
  useSyncExternalStore(session.subscribe, session.getVersion);
  const s = session.state;
  const theme = THEMES[s.level.theme];
  const get = () => session.state;
  return (
    <group>
      {s.enemies.map((e) => (
        <EnemyView key={e.id} id={e.id} kind={e.kind} state={get} theme={theme} bossIndex={s.level.world} />
      ))}
      {s.pickups.map((p) => (
        <PickupView key={p.id} pickup={p} theme={theme} state={get} />
      ))}
    </group>
  );
}

function World({ session, look, quality, reducedMotion, view, popupLayer, showcase, onFrame }: SceneProps) {
  const s = session.state;
  const theme = THEMES[s.level.theme];
  const skin = (ITEM_BY_ID.get(look.skin) ?? ITEM_BY_ID.get('classic')) as SkinItem;
  const hat = look.hat ? (ITEM_BY_ID.get(look.hat) as HatItem | undefined) : null;
  const trail = look.trail ? (ITEM_BY_ID.get(look.trail) as TrailItem | undefined) : null;
  const dark = theme.isNight;
  const frame = useMemo(() => {
    const f: SnakeFrame = { segments: [], prev: [], t: 1, dir: 'UP', invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false };
    return () => {
      const st = session.state;
      f.segments = st.snake;
      f.prev = st.prevSnake;
      const span = Math.max(1, st.nextStepAt - st.lastStepAt);
      f.t = st.status === 'playing' && session.countdown <= 0 ? Math.max(0, Math.min(1, (st.time - st.lastStepAt) / span)) : 1;
      f.dir = st.dir;
      f.invincible = isInvincible(st);
      f.raging = powerActive(st, 'rage');
      f.shielded = st.power.shield;
      f.teleported = st.teleported;
      f.alive = st.status !== 'lost';
      const now = performance.now();
      f.eatAge = (now - session.react.eat) / 1000;
      f.hitAge = (now - session.react.hit) / 1000;
      f.powerAge = (now - session.react.power) / 1000;
      f.fast = powerActive(st, 'speed');
      // open wide when a meal is one or two cells ahead
      const h = st.snake[0];
      let mouth = 0;
      if (h) {
        const d = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] }[st.dir];
        for (let k = 1; k <= 2 && !mouth; k++) {
          const x = h.x + d[0]! * k;
          const z = h.z + d[1]! * k;
          const food = st.pickups.some((p) => p.kind !== 'key' && p.pos.x === x && p.pos.z === z) || st.enemies.some((e) => e.kind === 'villager' && e.pos.x === x && e.pos.z === z);
          if (food) mouth = k === 1 ? 1 : 0.55;
        }
      }
      f.mouth = mouth;
      f.still = reducedMotion;
      f.low = quality === 'low';
      return f;
    };
  }, [session, reducedMotion, quality]);
  const drain = useMemo(() => () => {
    const out = session.fx;
    session.fx = [];
    return out;
  }, [session]);
  useFrame((_, delta) => {
    onFrame?.(delta * 1000);
  });

  return (
    <>
      <Environment />
      <hemisphereLight args={[theme.art.fillSky, theme.art.fillGround, theme.art.fillIntensity]} />
      <directionalLight
        position={[-9, 16, 8]}
        intensity={theme.art.keyIntensity}
        color={theme.art.key}
        castShadow
        shadow-mapSize={quality === 'high' ? [2048, 2048] : [1024, 1024]}
        shadow-radius={quality === 'high' ? 6 : 3}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-13}
        shadow-camera-right={13}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
      />
      <directionalLight position={[6, 7, -14]} intensity={theme.art.rimIntensity} color={theme.art.rim} />
      {dark && theme.glow && <pointLight position={[-10, 5, -10]} intensity={0.8} color={theme.glow} />}
      <Scenery theme={theme} quality={quality} weather={!reducedMotion || quality === 'high'} />
      <Board key={session.id} state={() => session.state} theme={theme} />
      <Actors session={session} />
      <SnakeBody frame={frame} skin={skin} hat={hat ?? null} trail={trail ?? null} />
      {s.level.fog && !showcase && <FogOfWar state={() => session.state} radius={s.level.fog} />}
      <Effects drain={drain} popupLayer={popupLayer} reducedMotion={reducedMotion} />
      <CameraRig session={session} view={view} showcase={showcase} reducedMotion={reducedMotion} />
      <Exposure value={theme.art.exposure} />
      {quality === 'high' && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.2} intensity={0.55} />
          <Vignette offset={0.32} darkness={0.42} />
        </EffectComposer>
      )}
    </>
  );
}

export function GameScene(props: SceneProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={props.quality === 'high' ? [1, 2] : [1, 1.25]}
      camera={{ position: [0, 14, 11], fov: 45, near: 0.5, far: 200 }}
      gl={{ antialias: props.quality === 'high', powerPreference: 'high-performance' }}
      className="block h-full w-full"
    >
      <Suspense fallback={null}>
        <World {...props} />
      </Suspense>
    </Canvas>
  );
}
