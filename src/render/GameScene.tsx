import { Suspense, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Companion } from './Companion.tsx';
import { HEADING, chaseShape, chaseView, evenPace, turnBy, type View } from './chase.ts';
import { PLAY_FOV, PLAY_PITCH, fitBoard } from './fit.ts';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { THEMES } from '../game/themes.ts';
import { powerActive, isInvincible } from '../game/engine.ts';
import { ITEM_BY_ID, type HatItem, type SkinItem, type TrailItem } from '../shared/catalog.ts';
import type { Session } from '../state/session.ts';
import { Board, FogOfWar } from './Board.tsx';
import { EatenSquash, EnemyView, PickupView } from './Actors.tsx';
import { Scenery } from './Scenery.tsx';
import { SnakeBody, type SnakeFrame } from './Snake.tsx';
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { Effects } from './Effects.tsx';

export interface Look { skin: string; hat: string | null; trail: string | null }

export interface SceneProps {
  session: Session;
  look: Look;
  quality: 'high' | 'low';
  reducedMotion: boolean;
  view: number; // camera rotation, quarter turns
  /** Ride behind the snake instead of looking at the whole board. */
  chase?: boolean;
  popupLayer: React.RefObject<HTMLDivElement | null>;
  /** Menu showcase: slow orbit, wider shot. */
  showcase?: boolean;
  /** A panel covers the scene: hold the last picture instead of drawing 60 a second behind it. */
  resting?: boolean;
  /** The story's state of this land (see worlds/mood.ts). */
  damage?: number;
  restored?: boolean;
  /** The hatchling that comes along (its world), or 0. */
  companion?: number;
  /** Called every frame; the menu uses it to run the demo bot. */
  onFrame?: (dtMs: number) => void;
}

/**
 * A soft image-based light from the world's own sky and ground colours (no hard light panels, which showed up
 * as sharp reflections on the flat faces of the blocky snake).
 */
export function SoftEnvironment({ top, horizon, ground, intensity = 0.35 }: { top: string; horizon: string; ground: string; intensity?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    (window as unknown as { __gl?: unknown; __scene?: unknown }).__gl = gl;
    (window as unknown as { __scene?: unknown }).__scene = scene;
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new THREE.Scene();
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uTop: { value: new THREE.Color(top) }, uHorizon: { value: new THREE.Color(horizon) }, uGround: { value: new THREE.Color(ground) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGround; varying vec3 vP; void main(){ vec3 c = vP.y > 0.0 ? mix(uHorizon, uTop, pow(vP.y, 0.6)) * 1.4 : mix(uHorizon, uGround, pow(-vP.y, 0.5)) * 0.8; gl_FragColor = vec4(c, 1.0); }',
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat);
    envScene.add(dome);
    const env = pmrem.fromScene(envScene, 0.02).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      mat.dispose();
      dome.geometry.dispose();
    };
  }, [gl, scene, top, horizon, ground, intensity]);
  return null;
}

function Exposure({ value }: { value: number }) {
  const { gl } = useThree();
  useEffect(() => {
    // Khronos neutral: keeps the painted colours saturated (ACES turned the greens khaki)
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = value;
  }, [gl, value]);
  return null;
}

const tmpCam = new THREE.Vector3();

function CameraRig({ session, view, chase, showcase, reducedMotion }: { session: Session; view: number; chase?: boolean; showcase?: boolean; reducedMotion: boolean }) {
  const { camera, size } = useThree();
  const yaw = useRef(view * (Math.PI / 2));
  const target = useRef(new THREE.Vector3());
  const orbit = useRef(0);
  const ride = useRef({ id: -1, x: 0, z: 0, yaw: 0, blend: 0 });
  const now = useRef<View>({ x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0 });
  useFrame((_, delta) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const portrait = aspect < 0.9;
    if (showcase) {
      // the menu's key art: low and close, the snake to the right of the controls (above them on a phone)
      if (cam.fov !== 36) {
        cam.fov = 36;
        cam.updateProjectionMatrix();
      }
      orbit.current += Math.min(delta, 0.05);
      const sway = reducedMotion ? 0 : Math.sin(orbit.current * 0.35) * 0.35;
      if (portrait) {
        cam.position.set(-1.2 + sway, 4.6, 14.5);
        cam.lookAt(1.5, -0.75, 2);
      } else {
        const k = Math.max(1, 1.5 / aspect);
        cam.position.set(-3.1 + sway, 2.9 * k, 3 + 9 * k);
        cam.lookAt(-0.9, 0.35, 2);
      }
      return;
    }
    const boardFov = portrait ? 55 : PLAY_FOV;
    const shape = chaseShape(aspect);
    const r = ride.current;
    const st = session.state;
    if (r.id !== session.id) Object.assign(r, { id: session.id, x: st.snake[0]?.x ?? 0, z: st.snake[0]?.z ?? 0, yaw: HEADING[st.dir], blend: 0 });
    // each level opens on the whole board, then the camera drops in behind the snake during the countdown
    const want = chase ? (reducedMotion ? 1 : 1 - Math.max(0, Math.min(1, (session.countdown - 500) / 1700))) : 0;
    r.blend = chase && session.countdown > 0 ? want : r.blend + (want - r.blend) * Math.min(1, delta * 5);
    if (Math.abs(r.blend - want) < 0.001) r.blend = want;
    const b = r.blend * r.blend * (3 - 2 * r.blend);
    const desiredFov = boardFov + (shape.fov - boardFov) * b;
    if (Math.abs(cam.fov - desiredFov) > 0.01) {
      cam.fov = desiredFov;
      cam.updateProjectionMatrix();
    }
    if (b > 0) {
      const h = st.snake[0] ?? { x: 0, z: 0 };
      const from = st.teleported ? h : (st.prevSnake[0] ?? h);
      const t = st.status === 'playing' && session.countdown <= 0 ? Math.max(0, Math.min(1, (st.time - st.lastStepAt) / Math.max(1, st.nextStepAt - st.lastStepAt))) : 1;
      const hx = from.x + (h.x - from.x) * t, hz = from.z + (h.z - from.z) * t;
      const dt = Math.min(delta, 0.1);
      const jump = Math.hypot(hx - r.x, hz - r.z) > 3; // through a portal
      const k = jump ? 1 : 1 - Math.exp(-dt * 14);
      r.x += (hx - r.x) * k;
      r.z += (hz - r.z) * k;
      r.yaw += turnBy(r.yaw, HEADING[st.dir]) * (jump ? 1 : 1 - Math.exp(-dt * (reducedMotion ? 4 : 7)));
      chaseView(r.x, r.z, r.yaw, st.snake.length, shape, now.current);
      if (b >= 1) {
        const v = now.current;
        const sh = session.shake * (reducedMotion ? 0 : 0.12);
        cam.position.set(v.x + (Math.random() - 0.5) * sh, v.y + (Math.random() - 0.5) * sh, v.z + (Math.random() - 0.5) * sh);
        cam.lookAt(v.lx, v.ly, v.lz);
        return;
      }
    }
    const goalYaw = view * (Math.PI / 2);
    let d = goalYaw - yaw.current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    yaw.current += d * Math.min(1, delta * 6);
    const head = session.state.snake[0] ?? { x: 0, z: 0 };
    const follow = portrait;
    // a wide window shows the whole board; a phone held upright follows the snake
    const fit = fitBoard(aspect);
    const tx = follow ? Math.max(-4, Math.min(4, head.x)) : Math.sin(yaw.current) * fit.shift;
    const tz = follow ? Math.max(-4, Math.min(4, head.z)) : Math.cos(yaw.current) * fit.shift;
    target.current.lerp(new THREE.Vector3(tx, 0, tz), Math.min(1, delta * (follow ? 3 : 12)));
    const dist = portrait ? 20 : fit.dist;
    const pitch = portrait ? 1.0 : PLAY_PITCH;
    const sh = session.shake * (reducedMotion ? 0 : 0.35);
    cam.position.set(
      target.current.x + Math.sin(yaw.current) * Math.cos(pitch) * dist + (Math.random() - 0.5) * sh,
      Math.sin(pitch) * dist + (Math.random() - 0.5) * sh,
      target.current.z + Math.cos(yaw.current) * Math.cos(pitch) * dist + (Math.random() - 0.5) * sh,
    );
    const ly = portrait ? -0.5 : 0;
    const lz = target.current.z - (portrait ? 0.5 : 0);
    if (b > 0) {
      const v = now.current;
      cam.position.lerp(tmpCam.set(v.x, v.y, v.z), b);
      cam.lookAt(target.current.x + (v.lx - target.current.x) * b, ly + (v.ly - ly) * b, lz + (v.lz - lz) * b);
    } else cam.lookAt(target.current.x, ly, lz);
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
      <EatenSquash state={get} />
    </group>
  );
}

function World({ session, look, quality, reducedMotion, view, chase, popupLayer, showcase, damage, restored, companion, onFrame }: SceneProps) {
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
      if (chase) f.t = evenPace(f.t);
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
  }, [session, reducedMotion, quality, chase]);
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
      <SoftEnvironment top={theme.art.skyTop} horizon={theme.art.skyHorizon} ground={theme.ground} intensity={0.45} />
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
      <Scenery theme={theme} quality={quality} weather={!reducedMotion || quality === 'high'} damage={damage} restored={restored} />
      <Board key={session.id} state={() => session.state} theme={theme} quality={quality} />
      <Actors session={session} />
      <SnakeBody frame={frame} skin={skin} hat={hat ?? null} trail={trail ?? null} />
      {!!companion && <Companion key={`c${session.id}`} world={companion} frame={frame} showcase={showcase} still={reducedMotion} />}
      {s.level.fog && !showcase && <FogOfWar state={() => session.state} radius={s.level.fog} />}
      <Effects drain={drain} popupLayer={popupLayer} reducedMotion={reducedMotion} />
      <CameraRig session={session} view={view} chase={chase} showcase={showcase} reducedMotion={reducedMotion} />
      <Exposure value={theme.art.exposure} />
      {quality === 'high' && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <N8AO aoRadius={0.9} intensity={1.6} distanceFalloff={0.5} color={theme.art.fillGround} />
          <Bloom mipmapBlur luminanceThreshold={1.0} luminanceSmoothing={0.1} intensity={0.6} />
          <Vignette offset={0.32} darkness={0.3} />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        </EffectComposer>
      )}
    </>
  );
}

export function GameScene(props: SceneProps) {
  return (
    <Canvas
      frameloop={props.resting ? 'demand' : 'always'}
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
