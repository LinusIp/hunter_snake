import { useEffect, useMemo, useRef } from 'react';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Rng } from '../game/rng.ts';
import { spriteTexture } from './textures.ts';
import { GRID, SIZE } from '../game/types.ts';
import type { PropKind, Theme, Weather } from '../game/themes.ts';

const SLAB = new RoundedBoxGeometry(SIZE + 0.2, 0.5, SIZE + 0.2, 3, 0.12);
const SLAB_TRIM = new RoundedBoxGeometry(SIZE + 1.2, 0.5, SIZE + 1.2, 4, 0.22);

/** Two-tone tiles with a soft inset edge, drawn once per world. */
function boardTexture(a: string, b: string, rivets?: string): THREE.CanvasTexture {
  const cell = 64;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE * cell;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  for (let r = 0; r < SIZE; r++) {
    for (let k = 0; k < SIZE; k++) {
      const x = k * cell;
      const y = r * cell;
      // checker, with a little per-tile variation so it doesn't look printed
      const jitter = (((r * 7919 + k * 104729) % 97) / 97 - 0.5) * 0.06;
      g.fillStyle = new THREE.Color((r + k) % 2 ? b : a).offsetHSL(0, 0, jitter).getStyle();
      g.fillRect(x, y, cell, cell);
      // inset bevel: light top-left, dark bottom-right
      g.fillStyle = 'rgba(255,255,255,0.10)';
      g.fillRect(x + 3, y + 3, cell - 6, 3);
      g.fillRect(x + 3, y + 3, 3, cell - 6);
      g.fillStyle = 'rgba(0,0,0,0.10)';
      g.fillRect(x + 3, y + cell - 6, cell - 6, 3);
      g.fillRect(x + cell - 6, y + 3, 3, cell - 6);
      g.strokeStyle = 'rgba(0,0,0,0.12)';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
      if (rivets) {
        for (const [rx, ry] of [[12, 12], [cell - 12, 12], [12, cell - 12], [cell - 12, cell - 12]] as const) {
          g.fillStyle = 'rgba(0,0,0,0.35)';
          g.beginPath();
          g.arc(x + rx + 1, y + ry + 1.5, 4, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = rivets;
          g.beginPath();
          g.arc(x + rx, y + ry, 3.4, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function causticTexture(): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      const v = (y / S) * Math.PI * 2;
      // interfering waves make a net of bright lines, tileable
      const w = Math.sin(u * 3 + Math.sin(v * 2) * 1.5) + Math.sin(v * 3 + Math.sin(u * 2) * 1.5) + Math.sin((u + v) * 2);
      const line = Math.pow(Math.max(0, 1 - Math.abs(w) / 0.6), 3);
      const o = (y * S + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
      img.data[o + 3] = Math.round(line * 255);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

/** Light from the water surface dancing on the floor. */
function Caustics({ color, strength }: { color: string; strength: number }) {
  const [a, b] = useMemo(() => {
    const t1 = causticTexture();
    const t2 = t1.clone();
    t2.repeat.set(2.2, 2.2);
    t2.needsUpdate = true;
    return [t1, t2];
  }, []);
  useEffect(() => () => {
    a.dispose();
    b.dispose();
  }, [a, b]);
  useFrame((_, d) => {
    a.offset.x += d * 0.02;
    a.offset.y += d * 0.013;
    b.offset.x -= d * 0.015;
    b.offset.y += d * 0.018;
  });
  return (
    <group>
      {[a, b].map((t, k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.495 + k * 0.001, 0]} renderOrder={2}>
          <planeGeometry args={[SIZE, SIZE]} />
          <meshBasicMaterial map={t} color={color} transparent opacity={strength} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function SkyDome({ top, horizon }: { top: string; horizon: string }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uTop: { value: new THREE.Color(top) }, uHorizon: { value: new THREE.Color(horizon) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 uTop; uniform vec3 uHorizon; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.6 + 0.05, 0.0, 1.0); gl_FragColor = vec4(mix(uHorizon, uTop, pow(h, 0.8)), 1.0); }',
      }),
    [top, horizon],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[150, 32, 16]} />
    </mesh>
  );
}

export function Scenery({ theme, quality, weather = true }: { theme: Theme; quality: 'high' | 'low'; weather?: boolean }) {
  const props = useMemo(() => {
    const rng = new Rng(theme.id.length * 131 + theme.sky.charCodeAt(2));
    const items: { x: number; z: number; s: number; r: number; k: number }[] = [];
    const n = quality === 'high' ? 26 : 16;
    const safe = GRID + 3;
    for (let i = 0; i < n; i++) {
      const r = safe + rng.next() * (32 - safe);
      const th = rng.next() * Math.PI * 2;
      items.push({ x: r * Math.cos(th), z: r * Math.sin(th), s: 1.1 + rng.next() * 0.6, r: rng.next() * Math.PI * 2, k: i });
    }
    return items;
  }, [theme, quality]);
  const hills = useMemo(() => {
    const rng = new Rng(7 + theme.id.length);
    return Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      const d = 26 + rng.next() * 6;
      return { x: Math.cos(a) * d, z: Math.sin(a) * d, s: [4 + rng.next() * 4, 2 + rng.next() * 2.5, 4 + rng.next() * 4] as [number, number, number] };
    });
  }, [theme]);

  const boardTex = useMemo(() => boardTexture(theme.art.boardA, theme.art.boardB, theme.rivets), [theme]);
  useEffect(() => () => boardTex.dispose(), [boardTex]);
  return (
    <group>
      <color attach="background" args={[theme.art.skyHorizon]} />
      <fog attach="fog" args={[theme.art.skyHorizon, theme.fogNear + 8, theme.fogFar + 10]} />
      <SkyDome top={theme.art.skyTop} horizon={theme.art.skyHorizon} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.05, 0]} receiveShadow>
        <circleGeometry args={[90, 48]} />
        <meshStandardMaterial color={theme.ground} roughness={1} />
      </mesh>
      {/* the board: a bevelled slab on a trim, like a game piece on a table */}
      <mesh position={[0, -1.0, 0]} geometry={SLAB_TRIM} receiveShadow castShadow>
        <meshStandardMaterial color={theme.art.trim} roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.78, 0]} geometry={SLAB} receiveShadow>
        <meshStandardMaterial color={theme.art.boardB} roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.499, 0]} receiveShadow>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial map={boardTex} roughness={0.9} />
      </mesh>
      {(theme.id === 'REEF' || theme.id === 'FROZEN' || theme.id === 'CRYSTAL') && <Caustics color={theme.id === 'REEF' ? '#e0fbff' : '#f5f3ff'} strength={theme.id === 'REEF' ? 0.35 : 0.15} />}
      {hills.map((h, i) => (
        <mesh key={i} position={[h.x, -1, h.z]} scale={h.s}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color={theme.hillColor} />
        </mesh>
      ))}
      <group position={theme.sunPosition}>
        <mesh renderOrder={-1}>
          <sphereGeometry args={[theme.id === 'MOON' ? 7 : 12, 24, 24]} />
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
      {props.map((p) => (
        <group key={p.k} position={[p.x, -1.05, p.z]} scale={p.s} rotation={[0, p.r, 0]}>
          <Prop kind={theme.prop} color={theme.treeColor} i={p.k} />
        </group>
      ))}
      <group position={[0, -1.05, 0]}>
      {theme.landmark === 'windmill' && (
        <group position={theme.windmillPos} rotation={[0, theme.isNight ? Math.PI / 4 : -Math.PI / 4, 0]}>
          <Windmill color={theme.windmillColor} />
        </group>
      )}
      {theme.landmark === 'lighthouse' && (
        <group position={theme.windmillPos}>
          <Lighthouse />
        </group>
      )}
      {theme.landmark === 'tower' && (
        <group position={theme.windmillPos}>
          <Tower color={theme.windmillColor} accent={theme.castleAccent} />
        </group>
      )}
      </group>
    </group>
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

function Windmill({ color }: { color: string }) {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (rotor.current) rotor.current.rotation.z -= d * 2;
  });
  return (
    <group>
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.8, 1.2, 3, 6]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 3.5, 0]}>
        <coneGeometry args={[1, 1.5, 6]} />
        <meshStandardMaterial color="#444" />
      </mesh>
      <group ref={rotor} position={[0, 2.5, 0.8]}>
        <mesh position={[0, 0, 0.1]}>
          <boxGeometry args={[0.3, 0.3, 0.2]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
            <mesh position={[0, 1.2, 0]}>
              <boxGeometry args={[0.2, 2.4, 0.05]} />
              <meshStandardMaterial color="#ddd" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Lighthouse() {
  const beam = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (beam.current) beam.current.rotation.y = s.clock.elapsedTime;
  });
  return (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.6 + i * 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.9 - i * 0.12, 1 - i * 0.12, 1.1, 12]} />
          <meshStandardMaterial color={i % 2 ? '#ef4444' : '#f8fafc'} />
        </mesh>
      ))}
      <mesh position={[0, 5, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.7, 12]} />
        <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={1} />
      </mesh>
      <mesh position={[0, 5.6, 0]}>
        <coneGeometry args={[0.7, 0.6, 12]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      <group ref={beam} position={[0, 5, 0]}>
        <mesh position={[3, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.8, 6, 12, 1, true]} />
          <meshBasicMaterial color="#fef9c3" transparent opacity={0.15} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

function Tower({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh position={[0, 2.5, 0]} castShadow>
        <cylinderGeometry args={[1, 1.3, 5, 8]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <mesh key={i} position={[Math.cos((i / 8) * Math.PI * 2) * 1, 5.2, Math.sin((i / 8) * Math.PI * 2) * 1]}>
          <boxGeometry args={[0.35, 0.5, 0.35]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
      <mesh position={[0, 5.5, 0]}>
        <sphereGeometry args={[0.35, 12, 12]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1} />
      </mesh>
      <mesh position={[0, 2.8, 1.01]}>
        <planeGeometry args={[0.4, 0.6]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

// Hero props (ART.md): chunky, bevelled, silhouette first. A few designs per world, varied by `i`.
const PG = {
  trunk: new THREE.CylinderGeometry(0.16, 0.24, 1, 10),
  tier: new THREE.ConeGeometry(0.9, 1.1, 14),
  puff: new THREE.SphereGeometry(0.6, 18, 14),
  cap: new THREE.CapsuleGeometry(0.16, 0.6, 6, 12),
  capThin: new THREE.CapsuleGeometry(0.07, 0.5, 4, 10),
  leaf: new THREE.CapsuleGeometry(0.12, 0.9, 4, 10),
  rock: new THREE.DodecahedronGeometry(0.6, 1),
  prism: new THREE.CylinderGeometry(0.22, 0.26, 1, 6),
  prismTip: new THREE.ConeGeometry(0.22, 0.35, 6),
  fan: new THREE.CircleGeometry(0.7, 20, 0, Math.PI),
  ring: new THREE.TorusGeometry(0.5, 0.05, 8, 24, Math.PI),
  block: new RoundedBoxGeometry(1.3, 1, 1.3, 3, 0.12),
  stone: new RoundedBoxGeometry(0.6, 0.8, 0.2, 3, 0.08),
  disc: new THREE.CylinderGeometry(0.55, 0.55, 0.16, 24),
};
const std = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => <meshStandardMaterial color={color} roughness={0.7} {...extra} />;

function Sway({ children, speed = 1.2, amount = 0.12, phase = 0 }: { children: React.ReactNode; speed?: number; amount?: number; phase?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((st) => {
    if (ref.current) {
      ref.current.rotation.z = Math.sin(st.clock.elapsedTime * speed + phase) * amount;
      ref.current.rotation.x = Math.cos(st.clock.elapsedTime * speed * 0.8 + phase) * amount * 0.5;
    }
  });
  return <group ref={ref}>{children}</group>;
}

function Prop({ kind, color, i }: { kind: PropKind; color: string; i: number }) {
  const v = i % 4;
  switch (kind) {
    case 'tree':
    case 'pine':
      if (kind === 'tree' && v % 2 === 1)
        return (
          <group>
            <mesh geometry={PG.trunk} position={[0, 0.5, 0]} castShadow>{std('#6b4a2b')}</mesh>
            {[[0, 1.45, 0, 1], [0.35, 1.2, 0.15, 0.7], [-0.3, 1.25, -0.1, 0.75]].map(([x, y, z, sc], k) => (
              <mesh key={k} geometry={PG.puff} position={[x!, y!, z!]} scale={sc} castShadow>{std(k ? new THREE.Color(color).offsetHSL(0, 0, 0.06).getStyle() : color)}</mesh>
            ))}
          </group>
        );
      return (
        <group>
          <mesh geometry={PG.trunk} position={[0, 0.4, 0]} scale={[1, 0.8, 1]} castShadow>{std('#5b3d22')}</mesh>
          {[0, 1, 2].map((k) => (
            <mesh key={k} geometry={PG.tier} position={[0, 1.0 + k * 0.6, 0]} scale={1 - k * 0.25} castShadow>
              {std(kind === 'pine' && k === 2 ? '#f0f9ff' : new THREE.Color(color).offsetHSL(0, 0, k * 0.04).getStyle())}
            </mesh>
          ))}
        </group>
      );
    case 'cactus':
      return (
        <group>
          <mesh geometry={PG.cap} position={[0, 0.55, 0]} scale={[1.3, 1.4, 1.3]} castShadow>{std(color)}</mesh>
          {[1, -1].map((sd) => (
            <group key={sd} position={[0.28 * sd, 0.6 + (sd > 0 ? 0.15 : 0), 0]}>
              <mesh geometry={PG.capThin} position={[0.12 * sd, 0, 0]} rotation={[0, 0, (Math.PI / 2) * sd]} scale={[1.4, 0.5, 1.4]}>{std(color)}</mesh>
              <mesh geometry={PG.capThin} position={[0.28 * sd, 0.22, 0]} scale={[1.4, 0.9, 1.4]} castShadow>{std(color)}</mesh>
            </group>
          ))}
          <mesh position={[0, 1.22, 0]}><sphereGeometry args={[0.12, 12, 10]} />{std('#f472b6')}</mesh>
        </group>
      );
    case 'palm':
      return (
        <group>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} geometry={PG.trunk} position={[k * 0.08, 0.3 + k * 0.45, 0]} rotation={[0, 0, -0.12]} scale={[1 - k * 0.08, 0.48, 1 - k * 0.08]} castShadow>{std(k % 2 ? '#8a5a2b' : '#7a4a22')}</mesh>
          ))}
          <Sway amount={0.06} phase={i}>
            <group position={[0.38, 2.5, 0]}>
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <mesh key={k} geometry={PG.leaf} rotation={[0, (k / 6) * Math.PI * 2, 1.15]} position={[Math.cos((k / 6) * Math.PI * 2) * 0.35, -0.12, -Math.sin((k / 6) * Math.PI * 2) * 0.35]} scale={[1.2, 1, 0.35]} castShadow>{std(color)}</mesh>
              ))}
              {[0, 1, 2].map((k) => (
                <mesh key={'c' + k} position={[Math.cos(k * 2.1) * 0.12, -0.2, Math.sin(k * 2.1) * 0.12]}><sphereGeometry args={[0.1, 10, 8]} />{std('#6b4423')}</mesh>
              ))}
            </group>
          </Sway>
        </group>
      );
    case 'coral': {
      const pal = ['#fb7185', '#fb923c', '#a78bfa', '#f472b6', '#2dd4bf'];
      const c = pal[i % pal.length] as string;
      if (v === 0)
        // branching coral: rounded capsules that fork twice
        return (
          <group>
            <mesh geometry={PG.rock} position={[0, 0.1, 0]} scale={[0.7, 0.35, 0.7]}>{std('#d6c8a6')}</mesh>
            {[-0.5, 0.1, 0.6].map((r, k) => (
              <group key={k} rotation={[0, k * 2.1, r]} position={[0, 0.25, 0]}>
                <mesh geometry={PG.cap} position={[0, 0.45, 0]} castShadow>{std(c)}</mesh>
                {[0.6, -0.5].map((r2, j) => (
                  <group key={j} position={[0, 0.75, 0]} rotation={[0, 0, r2]}>
                    <mesh geometry={PG.capThin} position={[0, 0.3, 0]} scale={[1.5, 1, 1.5]} castShadow>{std(c)}</mesh>
                    <mesh position={[0, 0.6, 0]}><sphereGeometry args={[0.11, 10, 8]} />{std(new THREE.Color(c).offsetHSL(0, 0, 0.12).getStyle())}</mesh>
                  </group>
                ))}
              </group>
            ))}
          </group>
        );
      if (v === 1)
        // fan coral on a rock
        return (
          <group>
            <mesh geometry={PG.rock} position={[0, 0.2, 0]} scale={[0.8, 0.45, 0.8]} castShadow>{std('#8b9bb0')}</mesh>
            <Sway amount={0.05} speed={0.9} phase={i}>
              <group position={[0, 0.45, 0]} scale={1.4}>
                <mesh geometry={PG.fan} rotation={[0, 0, 0]}>{std(c, { side: THREE.DoubleSide, roughness: 0.8 })}</mesh>
                <mesh geometry={PG.ring} position={[0, 0, 0.01]}>{std(new THREE.Color(c).offsetHSL(0, 0, -0.12).getStyle())}</mesh>
                <mesh geometry={PG.ring} scale={0.6} position={[0, 0, 0.01]}>{std(new THREE.Color(c).offsetHSL(0, 0, -0.12).getStyle())}</mesh>
              </group>
            </Sway>
          </group>
        );
      if (v === 2)
        // anemone: a soft dome with swaying tentacles
        return (
          <group>
            <mesh position={[0, 0.2, 0]} scale={[1, 0.6, 1]} castShadow><sphereGeometry args={[0.45, 20, 14]} />{std('#fde68a')}</mesh>
            {Array.from({ length: 10 }, (_, k) => (
              <group key={k} position={[Math.cos(k * 0.63) * 0.28, 0.4, Math.sin(k * 0.63) * 0.28]}>
                <Sway amount={0.35} speed={1.6} phase={k}>
                  <mesh geometry={PG.capThin} position={[0, 0.25, 0]}>{std(c)}</mesh>
                </Sway>
              </group>
            ))}
          </group>
        );
      // kelp and a shell rock
      return (
        <group>
          {[0, 1, 2].map((k) => (
            <group key={k} position={[k * 0.35 - 0.35, 0, (k % 2) * 0.2]}>
              <Sway amount={0.12} speed={0.8} phase={k + i}>
                {[0, 1, 2, 3, 4].map((j) => (
                  <mesh key={j} geometry={PG.leaf} position={[Math.sin(j) * 0.05, 0.45 + j * 0.75, 0]} scale={[0.9, 0.85, 0.3]} castShadow>{std(j % 2 ? '#15803d' : '#16a34a')}</mesh>
                ))}
              </Sway>
            </group>
          ))}
          <mesh geometry={PG.rock} position={[0.5, 0.15, 0.4]} scale={0.45}>{std('#8b9bb0')}</mesh>
        </group>
      );
    }
    case 'crystal':
      return (
        <group>
          {[[0, 0, 0, 1.3, 0], [0.35, 0, 0.1, 0.9, 0.3], [-0.3, 0, -0.1, 0.8, -0.35], [0.05, 0, 0.35, 0.6, 0.2]].map(([x, , z, h, t], k) => (
            <group key={k} position={[x!, 0, z!]} rotation={[t! * 0.5, 0, t!]}>
              <mesh geometry={PG.prism} position={[0, h! / 2, 0]} scale={[1, h!, 1]} castShadow>{std(k % 2 ? '#f0abfc' : color, { emissive: k % 2 ? '#c026d3' : color, emissiveIntensity: 0.35, roughness: 0.15, flatShading: true })}</mesh>
              <mesh geometry={PG.prismTip} position={[0, h! + 0.17, 0]}>{std(k % 2 ? '#f0abfc' : color, { emissive: k % 2 ? '#c026d3' : color, emissiveIntensity: 0.35, roughness: 0.15, flatShading: true })}</mesh>
            </group>
          ))}
        </group>
      );
    case 'building': {
      const h = 2 + ((i * 37) % 4);
      const tone = ['#7c8aa5', '#64748b', '#9aa6bd'][i % 3] as string;
      return (
        <group>
          <mesh geometry={PG.block} position={[0, h / 2, 0]} scale={[1, h, 1]} castShadow>{std(tone)}</mesh>
          <mesh geometry={PG.block} position={[0, h + 0.08, 0]} scale={[1.08, 0.16, 1.08]}>{std('#334155')}</mesh>
          {Array.from({ length: Math.floor(h) }, (_, k) => (
            <group key={k}>
              {[-0.3, 0.3].map((x) => (
                <mesh key={x} position={[x, 0.55 + k, 0.66]}>
                  <planeGeometry args={[0.36, 0.42]} />
                  <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={(k + i + (x > 0 ? 1 : 0)) % 3 ? 0.55 : 0} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      );
    }
    case 'candy':
      return v % 2 ? (
        <group>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[Math.cos(k * 2.1) * 0.35, 0.25, Math.sin(k * 2.1) * 0.35]} scale={[1, 0.9, 1]} castShadow>
              <sphereGeometry args={[0.32, 18, 12, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
              {std(['#f472b6', '#a3e635', '#fbbf24'][k] as string, { roughness: 0.25 })}
            </mesh>
          ))}
        </group>
      ) : (
        <group>
          <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.06, 0.06, 1.6, 8]} />{std('#ffffff')}</mesh>
          <mesh geometry={PG.disc} position={[0, 1.7, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>{std(['#f472b6', '#a78bfa', '#facc15', '#34d399'][i % 4] as string, { roughness: 0.25 })}</mesh>
          <mesh position={[0, 1.7, 0.09]}><torusGeometry args={[0.32, 0.06, 8, 24]} />{std('#ffffff', { roughness: 0.25 })}</mesh>
        </group>
      );
    case 'tomb':
      return v % 2 ? (
        <group>
          <mesh geometry={PG.stone} position={[0, 0.4, 0]} rotation={[0, 0, (i % 3) * 0.06 - 0.06]} castShadow>{std('#6b6761')}</mesh>
          <mesh position={[0, 0.82, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.2, 16, 1, false, 0, Math.PI]} />{std('#6b6761')}</mesh>
        </group>
      ) : (
        <group>
          <mesh geometry={PG.capThin} position={[0, 0.7, 0]} scale={[2, 2.6, 2]} castShadow>{std('#2a2421')}</mesh>
          {[0.7, -0.6, 0.4].map((r, k) => (
            <mesh key={k} geometry={PG.capThin} position={[Math.sign(r) * 0.25, 1.2 + k * 0.25, 0]} rotation={[0, k, r]} scale={[1.2, 1.2, 1.2]}>{std('#2a2421')}</mesh>
          ))}
        </group>
      );
    case 'cloud':
      return (
        <group position={[0, 1 + (i % 3), 0]}>
          {[[-0.7, 0, 0, 0.8], [0, 0.25, 0, 1.1], [0.75, 0, 0.1, 0.85], [0.2, -0.1, 0.4, 0.7]].map(([x, y, z, sc], k) => (
            <mesh key={k} geometry={PG.puff} position={[x!, y!, z!]} scale={sc}>{std('#ffffff', { roughness: 0.9 })}</mesh>
          ))}
        </group>
      );
    case 'neon':
      return (
        <group>
          <mesh geometry={PG.block} position={[0, 1.5, 0]} scale={[0.3, 3, 0.3]}>{std('#0f172a')}</mesh>
          {[0.6, 1.5, 2.4].map((y) => (
            <mesh key={y} position={[0, y, 0]}><torusGeometry args={[0.32, 0.04, 8, 24]} /><meshStandardMaterial color={i % 2 ? '#22d3ee' : '#f472b6'} emissive={i % 2 ? '#22d3ee' : '#f472b6'} emissiveIntensity={2.2} /></mesh>
          ))}
        </group>
      );
    case 'gear':
      return (
        <group position={[0, 1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <GearSpin color={color} speed={(i % 2 ? 1 : -1) * 0.6} />
        </group>
      );
    case 'rock':
      return (
        <group>
          <mesh geometry={PG.rock} position={[0, 0.35, 0]} scale={[1, 0.75, 1]} castShadow>{std(color, { flatShading: true })}</mesh>
          <mesh geometry={PG.rock} position={[0.6, 0.18, 0.2]} scale={0.45} castShadow>{std(color, { flatShading: true })}</mesh>
        </group>
      );
  }
}

function GearSpin({ color, speed }: { color: string; speed: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * speed;
  });
  return (
    <group ref={ref}>
      <mesh>
        <cylinderGeometry args={[0.9, 0.9, 0.25, 16]} />
        <meshStandardMaterial color={color} metalness={0.7} roughness={0.3} />
      </mesh>
      {Array.from({ length: 10 }, (_, k) => (
        <mesh key={k} position={[Math.cos((k / 10) * Math.PI * 2) * 1, 0, Math.sin((k / 10) * Math.PI * 2) * 1]} rotation={[0, -(k / 10) * Math.PI * 2, 0]}>
          <boxGeometry args={[0.3, 0.25, 0.25]} />
          <meshStandardMaterial color={color} metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}
