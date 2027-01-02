import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { spriteTexture } from './textures.ts';
import type { Theme, Weather } from '../game/themes.ts';
import { WorldScene } from './worlds/WorldScene.tsx';
import { setWorldMood } from './worlds/mood.ts';

/**
 * Everything that isn't the game: the sky, the weather and the world itself (the floating island, its props, the
 * backdrop and life; see src/render/worlds and docs/worlds.md). The board's own tiles and walls are in Board.tsx.
 */
/**
 * `damage` (0..1) and `restored` are the story's world state (see src/story/logic.ts worldRestored). Left out, the
 * scene follows the shared mood from src/render/worlds/mood.ts, which defaults to an untouched world.
 */
export function Scenery({ theme, quality, weather = true, damage, restored }: { theme: Theme; quality: 'high' | 'low'; weather?: boolean; damage?: number; restored?: boolean }) {
  // the board's tiles and walls read the shared mood, so props given here are passed on to it
  useEffect(() => {
    if (damage !== undefined || restored !== undefined) setWorldMood({ damage: damage ?? 0, restored: restored ?? false });
  }, [damage, restored]);
  return (
    <group>
      <Air color={theme.art.skyHorizon} near={theme.fogNear + 14} far={theme.fogFar + 45} />
      <SkyDome top={theme.art.skyTop} horizon={theme.art.skyHorizon} sun={theme.sunPosition} glow={theme.sunColor} />
      <group position={theme.sunPosition}>
        <mesh renderOrder={-1}>
          <sphereGeometry args={[theme.id === 'MOON' ? 7 : 4.5, 24, 24]} />
          <meshBasicMaterial color={theme.sunColor} fog={false} />
        </mesh>
      </group>
      {theme.id === 'MOON' && (
        <mesh position={[-30, 22, -50]}>
          <sphereGeometry args={[9, 24, 24]} />
          <meshStandardMaterial color="#2563eb" emissive="#1d4ed8" emissiveIntensity={0.4} />
        </mesh>
      )}
      {theme.isNight && <Stars radius={80} depth={50} count={quality === 'high' ? 2500 : 1000} factor={4} saturation={0} fade speed={0.5} />}
      {weather && theme.weather.map((w, i) => <WeatherVFX key={i} w={quality === 'high' ? w : { ...w, count: Math.round(w.count * 0.4) }} />)}
      <WorldScene theme={theme} quality={quality} still={!weather} damage={damage} restored={restored} />
    </group>
  );
}

/** Distance haze. Set on the scene itself: `attach` inside the group would put it on the group, where it does nothing. */
function Air({ color, near, far }: { color: string; near: number; far: number }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.background = new THREE.Color(color);
    scene.fog = new THREE.Fog(color, near, far);
    return () => {
      scene.fog = null;
      scene.background = null;
    };
  }, [scene, color, near, far]);
  return null;
}

function SkyDome({ top, horizon, sun, glow }: { top: string; horizon: string; sun: [number, number, number]; glow: string }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uTop: { value: new THREE.Color(top) }, uHorizon: { value: new THREE.Color(horizon) }, uSun: { value: new THREE.Vector3(...sun).normalize() }, uGlow: { value: new THREE.Color(glow) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec3 uGlow; varying vec3 vP; void main(){ float h = clamp(vP.y * 2.1, 0.0, 1.0); vec3 c = mix(uHorizon, uTop, pow(h, 0.75)); float s = max(0.0, dot(normalize(vP), uSun)); c = mix(c, uGlow, pow(s, 24.0) * 0.45 + pow(s, 5.0) * 0.12); gl_FragColor = vec4(c, 1.0); }',
      }),
    [top, horizon, sun, glow],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[150, 32, 16]} />
    </mesh>
  );
}

function WeatherVFX({ w }: { w: Weather }) {
  const ref = useRef<THREE.Points>(null);
  const area = 30;
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(w.count * 3);
    for (let i = 0; i < w.count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * area;
      arr[i * 3 + 1] = Math.random() * area * 0.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * area;
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [w.count]);
  useFrame((state, delta) => {
    const p = ref.current;
    if (!p) return;
    const a = (p.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
    const time = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < w.count; i++) {
      const k = i * 3;
      a[k + 1] = (a[k + 1] as number) - w.speed * dt;
      a[k] = (a[k] as number) + Math.sin(time + i) * w.sway * dt + w.windX * dt;
      a[k + 2] = (a[k + 2] as number) + Math.cos(time + i * 0.5) * w.sway * dt + w.windZ * dt;
      if ((a[k + 1] as number) < -1) {
        a[k + 1] = area / 2;
        a[k] = (Math.random() - 0.5) * area;
        a[k + 2] = (Math.random() - 0.5) * area;
      } else if ((a[k + 1] as number) > area / 2) a[k + 1] = -1;
      if ((a[k] as number) > area / 2) a[k] = (a[k] as number) - area;
      else if ((a[k] as number) < -area / 2) a[k] = (a[k] as number) + area;
      if ((a[k + 2] as number) > area / 2) a[k + 2] = (a[k + 2] as number) - area;
      else if ((a[k + 2] as number) < -area / 2) a[k + 2] = (a[k + 2] as number) + area;
    }
    (p.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geom}>
      <pointsMaterial color={w.color} size={w.size * 1.6} map={spriteTexture(w.shape ?? 'dot')} alphaTest={w.shape ? 0.4 : 0.02} transparent opacity={w.shape ? 1 : 0.85} depthWrite={false} sizeAttenuation blending={w.glow ? THREE.AdditiveBlending : THREE.NormalBlending} />
    </points>
  );
}
