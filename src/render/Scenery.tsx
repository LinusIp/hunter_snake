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
function boardTexture(a: string, b: string): THREE.CanvasTexture {
  const cell = 64;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE * cell;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  for (let r = 0; r < SIZE; r++) {
    for (let k = 0; k < SIZE; k++) {
      const x = k * cell;
      const y = r * cell;
      g.fillStyle = (r + k) % 2 ? b : a;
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
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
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
    const n = quality === 'high' ? 36 : 22;
    const safe = GRID + 3;
    for (let i = 0; i < n; i++) {
      const r = safe + rng.next() * (32 - safe);
      const th = rng.next() * Math.PI * 2;
      items.push({ x: r * Math.cos(th), z: r * Math.sin(th), s: 0.8 + rng.next() * 0.6, r: rng.next() * Math.PI * 2, k: i });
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

  const boardTex = useMemo(() => boardTexture(theme.art.boardA, theme.art.boardB), [theme]);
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
      <pointsMaterial color={w.color} size={w.size * 1.6} map={spriteTexture('dot')} alphaTest={0.02} transparent opacity={0.85} depthWrite={false} sizeAttenuation blending={w.glow ? THREE.AdditiveBlending : THREE.NormalBlending} />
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

function Prop({ kind, color, i }: { kind: PropKind; color: string; i: number }) {
  switch (kind) {
    case 'tree':
    case 'pine':
      return (
        <group>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.3, 1, 5]} />
            <meshStandardMaterial color="#3f2e18" />
          </mesh>
          <mesh position={[0, 1.5, 0]} castShadow>
            <coneGeometry args={[0.8, 1.5, kind === 'pine' ? 7 : 5]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0, 2.2, 0]} castShadow>
            <coneGeometry args={[0.6, 1.2, kind === 'pine' ? 7 : 5]} />
            <meshStandardMaterial color={kind === 'pine' && i % 2 ? '#f0f9ff' : color} />
          </mesh>
        </group>
      );
    case 'cactus':
      return (
        <group>
          <mesh position={[0, 0.75, 0]} castShadow>
            <boxGeometry args={[0.3, 1.5, 0.3]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0.3, 1, 0]} castShadow>
            <boxGeometry args={[0.5, 0.3, 0.25]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0.55, 1.2, 0]} castShadow>
            <boxGeometry args={[0.2, 0.5, 0.25]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[-0.3, 0.6, 0]} castShadow>
            <boxGeometry args={[0.5, 0.3, 0.25]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[-0.55, 0.8, 0]} castShadow>
            <boxGeometry args={[0.2, 0.5, 0.25]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      );
    case 'palm':
      return (
        <group>
          <mesh position={[0.15, 1.2, 0]} rotation={[0, 0, -0.12]} castShadow>
            <cylinderGeometry args={[0.14, 0.22, 2.4, 6]} />
            <meshStandardMaterial color="#92400e" />
          </mesh>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} position={[0.3, 2.4, 0]} rotation={[0, (k / 5) * Math.PI * 2, 0.9]} castShadow>
              <boxGeometry args={[0.18, 1.5, 0.05]} />
              <meshStandardMaterial color={color} />
            </mesh>
          ))}
        </group>
      );
    case 'coral':
      return (
        <group>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[Math.cos(k * 2) * 0.3, 0.5 + k * 0.2, Math.sin(k * 2) * 0.3]} rotation={[0.3 * k, k, 0.2]} castShadow>
              <cylinderGeometry args={[0.08, 0.15, 1 + k * 0.4, 6]} />
              <meshStandardMaterial color={['#f472b6', '#fb923c', '#a78bfa'][(k + i) % 3]} />
            </mesh>
          ))}
          <mesh position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.35, 8, 6]} />
            <meshStandardMaterial color="#fde68a" />
          </mesh>
        </group>
      );
    case 'crystal':
      return (
        <group>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[Math.cos(k * 2.1) * 0.35, 0.7, Math.sin(k * 2.1) * 0.35]} rotation={[0.25 * Math.cos(k), 0, 0.25 * Math.sin(k)]}>
              <octahedronGeometry args={[0.45 + k * 0.1, 0]} />
              <meshStandardMaterial color={(k + i) % 2 ? color : '#f0abfc'} emissive={(k + i) % 2 ? color : '#c026d3'} emissiveIntensity={0.5} flatShading roughness={0.1} />
            </mesh>
          ))}
        </group>
      );
    case 'building': {
      const h = 2 + ((i * 37) % 5);
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow>
            <boxGeometry args={[1.4, h, 1.4]} />
            <meshStandardMaterial color={['#64748b', '#475569', '#94a3b8'][i % 3]} />
          </mesh>
          {Array.from({ length: Math.floor(h) }, (_, k) => (
            <mesh key={k} position={[0, 0.6 + k, 0.71]}>
              <planeGeometry args={[1, 0.35]} />
              <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={(k + i) % 3 ? 0.6 : 0} />
            </mesh>
          ))}
        </group>
      );
    }
    case 'candy':
      return (
        <group>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 1.6, 6]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 1.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.55, 0.55, 0.15, 20]} />
            <meshStandardMaterial color={['#f472b6', '#a78bfa', '#facc15', '#34d399'][i % 4]} />
          </mesh>
          <mesh position={[0, 1.7, 0.08]}>
            <torusGeometry args={[0.3, 0.06, 6, 20]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </group>
      );
    case 'tomb':
      return (
        <group>
          <mesh position={[0, 0.5, 0]} castShadow>
            <boxGeometry args={[0.7, 1, 0.2]} />
            <meshStandardMaterial color="#57534e" />
          </mesh>
          <mesh position={[0, 1, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 0.2, 12, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#57534e" />
          </mesh>
          {i % 3 === 0 && (
            <mesh position={[0.8, 1.5, 0]}>
              <cylinderGeometry args={[0.06, 0.12, 3, 5]} />
              <meshStandardMaterial color="#27272a" />
            </mesh>
          )}
        </group>
      );
    case 'cloud':
      return (
        <group position={[0, 1 + (i % 3), 0]}>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} position={[k * 0.6 - 0.9, Math.sin(k) * 0.2, 0]}>
              <sphereGeometry args={[0.6 + (k % 2) * 0.2, 10, 8]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          ))}
        </group>
      );
    case 'neon':
      return (
        <group>
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[0.3, 3, 0.3]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[0.34, 3.02, 0.05]} />
            <meshStandardMaterial color={i % 2 ? '#22d3ee' : '#f472b6'} emissive={i % 2 ? '#22d3ee' : '#f472b6'} emissiveIntensity={1.5} />
          </mesh>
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
        <mesh position={[0, 0.3, 0]} castShadow>
          <dodecahedronGeometry args={[0.6 + (i % 3) * 0.2, 0]} />
          <meshStandardMaterial color={color} flatShading />
        </mesh>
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
