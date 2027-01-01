import { memo, useMemo, useRef, useState } from 'react';
import { PersonModel, type Act, type PersonKind } from './models/People.tsx';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Theme } from '../game/themes.ts';
import type { Enemy, EnemyKind, Pickup, PowerKind } from '../game/types.ts';
import type { GameState } from '../game/engine.ts';

const corners: [number, number][] = [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]];

// ---------------------------------------------------------------- the castle (original design, 5 styles)

export function CastleModel({ theme }: { theme: Theme }) {
  const style = theme.castleStyle;
  const isIce = style === 'ice';
  const base = isIce
    ? { color: theme.castleBase, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85 }
    : { color: theme.castleBase, roughness: 0.8, metalness: 0.1 };
  const roof = isIce
    ? { color: theme.castleRoof, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85 }
    : { color: theme.castleRoof, roughness: 0.6, metalness: 0.1 };
  const glowMat = (i: number) => <meshStandardMaterial color={theme.castleAccent} emissive={theme.castleAccent} emissiveIntensity={i} />;
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshStandardMaterial {...base} />
      </mesh>
      {/* door and windows */}
      <mesh position={[0, -0.15, 0.351]}>
        <planeGeometry args={[0.2, 0.3]} />
        <meshStandardMaterial color="#1f1305" />
      </mesh>
      {style === 'classic' && (
        <>
          {corners.map(([x, z], i) => (
            <group key={i} position={[x, 0.2, z]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.17, 0.17, 0.9, 8]} />
                <meshStandardMaterial {...roof} />
              </mesh>
              <mesh position={[0, 0.55, 0]}>
                <coneGeometry args={[0.22, 0.45, 8]} />
                <meshStandardMaterial {...roof} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.85, 0]}>
            <boxGeometry args={[0.05, 0.7, 0.05]} />
            <meshStandardMaterial color="#fff" />
          </mesh>
          <Flag color={theme.castleRoof} />
          <mesh position={[0, 1.3, 0]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            {glowMat(1)}
          </mesh>
        </>
      )}
      {style === 'gothic' && (
        <>
          {corners.map(([x, z], i) => (
            <group key={i} position={[x, 0.3, z]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.13, 0.13, 1.1, 6]} />
                <meshStandardMaterial {...base} />
              </mesh>
              <mesh position={[0, 0.75, 0]}>
                <coneGeometry args={[0.2, 0.6, 6]} />
                <meshStandardMaterial {...roof} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.6, 0]}>
            <coneGeometry args={[0.3, 0.9, 4]} />
            <meshStandardMaterial {...roof} />
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <sphereGeometry args={[0.12, 16, 16]} />
            {glowMat(1.5)}
          </mesh>
        </>
      )}
      {style === 'arabian' && (
        <>
          {corners.map(([x, z], i) => (
            <group key={i} position={[x, 0.15, z]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.17, 0.17, 0.8, 8]} />
                <meshStandardMaterial {...base} />
              </mesh>
              <mesh position={[0, 0.55, 0]}>
                <sphereGeometry args={[0.22, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial {...roof} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.4, 0]}>
            <sphereGeometry args={[0.35, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial {...roof} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <coneGeometry args={[0.05, 0.3, 6]} />
            <meshStandardMaterial color={theme.castleAccent} />
          </mesh>
          <mesh position={[0, 1.05, 0]}>
            <sphereGeometry args={[0.06, 16, 16]} />
            {glowMat(1.5)}
          </mesh>
        </>
      )}
      {style === 'ice' && (
        <>
          {corners.map(([x, z], i) => (
            <mesh key={i} position={[x, 0.4, z]} castShadow>
              <octahedronGeometry args={[0.3, 0]} />
              <meshStandardMaterial {...roof} flatShading />
            </mesh>
          ))}
          <mesh position={[0, 0.5, 0]} castShadow>
            <coneGeometry args={[0.4, 1.1, 4]} />
            <meshStandardMaterial {...roof} flatShading />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color={theme.castleAccent} emissive={theme.castleAccent} emissiveIntensity={1.5} transparent opacity={0.8} />
          </mesh>
        </>
      )}
      {style === 'volcanic' && (
        <>
          {corners.map(([x, z], i) => (
            <group key={i} position={[x, 0.15, z]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.2, 0.15, 0.7, 5]} />
                <meshStandardMaterial {...base} flatShading />
              </mesh>
              <mesh position={[0, 0.45, 0]}>
                <coneGeometry args={[0.25, 0.5, 4]} />
                <meshStandardMaterial {...roof} flatShading />
              </mesh>
              <mesh position={[0, 0.7, 0]}>
                <sphereGeometry args={[0.07, 8, 8]} />
                {glowMat(2)}
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.3, 0]} castShadow>
            <coneGeometry args={[0.4, 0.8, 4]} />
            <meshStandardMaterial {...base} flatShading />
          </mesh>
          <mesh position={[0, 0.7, 0]}>
            <sphereGeometry args={[0.12, 16, 16]} />
            {glowMat(2)}
          </mesh>
        </>
      )}
      <pointLight position={[0, 1, 0]} intensity={0.6} color={theme.castleAccent} distance={5} />
    </group>
  );
}

function Flag({ color }: { color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = Math.sin(s.clock.elapsedTime * 4) * 0.25;
  });
  return (
    <mesh ref={ref} position={[0.2, 1.1, 0]}>
      <planeGeometry args={[0.35, 0.25]} />
      <meshStandardMaterial color={color} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ---------------------------------------------------------------- people (see models/People.tsx)

function GhostModel({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (ref.current) {
      ref.current.position.y = 0.45 + Math.sin(s.clock.elapsedTime * 3) * 0.1;
      ref.current.rotation.z = Math.sin(s.clock.elapsedTime * 2) * 0.08;
    }
  });
  return (
    <group ref={ref}>
      <mesh scale={[1, 1.15, 1]}>
        <sphereGeometry args={[0.34, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshPhysicalMaterial color="#f8fafc" emissive={color} emissiveIntensity={0.35} transparent opacity={0.85} roughness={0.3} clearcoat={0.5} />
      </mesh>
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.32, 0.36, 0.3, 24, 1, true]} />
        <meshPhysicalMaterial color="#f8fafc" emissive={color} emissiveIntensity={0.3} transparent opacity={0.7} side={THREE.DoubleSide} roughness={0.3} />
      </mesh>
      {[0.12, -0.12].map((x) => (
        <mesh key={x} position={[x, 0.08, 0.29]} scale={[1, 1.4, 0.6]}>
          <sphereGeometry args={[0.055, 12, 10]} />
          <meshBasicMaterial color="#1e1b4b" />
        </mesh>
      ))}
      <mesh position={[0, -0.04, 0.31]} scale={[1, 1.4, 0.5]}>
        <sphereGeometry args={[0.035, 10, 8]} />
        <meshBasicMaterial color="#1e1b4b" />
      </mesh>
    </group>
  );
}

const VILLAGERS: PersonKind[] = ['farmer', 'woman', 'beret', 'traveller'];

/** What a person is doing, read every frame from the game state (no re-render). */
function personAct(st: GameState, e: Enemy, kind: EnemyKind, x: number, z: number): Act {
  const head = st.snake[0];
  const dist = head ? Math.hypot(head.x - x, head.z - z) : 99;
  const afraid = kind === 'villager' || (st.time < st.power.rage && kind !== 'boss');
  if (afraid && dist < 1.8) return 'cower';
  if (afraid && dist < 4.5) return 'flee';
  return st.time - (e.movedAt ?? -1000) < 420 ? 'walk' : 'idle';
}

export const EnemyView = memo(function EnemyView({ id, kind, state, theme, bossIndex }: { id: number; kind: EnemyKind; state: () => GameState; theme: Theme; bossIndex: number }) {
  const ref = useRef<THREE.Group>(null);
  const yaw = useRef(0);
  const act = useRef<Act>('idle');
  useFrame((s, delta) => {
    const g = ref.current;
    const st = state();
    const e = st.enemies.find((x) => x.id === id) as Enemy | undefined;
    if (!g || !e) return;
    const since = st.time - (e.movedAt ?? -1000);
    const k = Math.min(1, since / 220);
    const x = e.prev.x + (e.pos.x - e.prev.x) * k;
    const z = e.prev.z + (e.pos.z - e.prev.z) * k;
    const t = s.clock.elapsedTime;
    act.current = kind === 'ghost' ? 'idle' : personAct(st, e, kind, x, z);
    const hop = kind === 'ghost' ? 0 : act.current === 'walk' ? Math.abs(Math.sin(t * 5 + id * 1.7)) * 0.05 : 0;
    g.position.set(x, hop - 0.5, z);
    const head = st.snake[0];
    let target = yaw.current;
    if ((act.current === 'flee' || act.current === 'cower') && head) target = Math.atan2(x - head.x, z - head.z) + (act.current === 'cower' ? Math.PI : 0);
    else if (head && (kind === 'chaser' || kind === 'boss' || kind === 'ghost')) target = Math.atan2(head.x - x, head.z - z);
    else target = { UP: Math.PI, DOWN: 0, LEFT: -Math.PI / 2, RIGHT: Math.PI / 2 }[e.facing];
    let d = target - yaw.current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    yaw.current += d * Math.min(1, delta * 8);
    g.rotation.y = yaw.current;
    const stunned = e.stunnedUntil !== undefined && e.stunnedUntil > st.time;
    g.rotation.z = stunned ? Math.sin(t * 20) * 0.15 : 0;
  });
  const getAct = useMemo(() => () => act.current, []);
  return (
    <group ref={ref}>
      {kind === 'knight' && <PersonModel kind="knight" act={getAct} seed={id} tunic={theme.humanBody} />}
      {kind === 'villager' && <PersonModel kind={VILLAGERS[id % VILLAGERS.length] as PersonKind} act={getAct} seed={id} />}
      {kind === 'guard' && <PersonModel kind="guard" act={getAct} seed={id} />}
      {kind === 'chaser' && <PersonModel kind="traveller" act={getAct} seed={id} angry glowEyes="#f87171" />}
      {kind === 'ghost' && <GhostModel color={theme.glow ?? '#a7f3d0'} />}
      {kind === 'boss' && (
        <group scale={1.7}>
          <PersonModel kind={bossIndex % 2 ? 'guard' : 'knight'} act={getAct} seed={id} angry crown tunic={theme.humanBody} />
        </group>
      )}
      {(kind === 'chaser' || kind === 'guard') && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.46, 24]} />
          <meshBasicMaterial color={kind === 'chaser' ? '#ef4444' : '#fde047'} transparent opacity={0.6} />
        </mesh>
      )}
    </group>
  );
});

/**
 * When the snake eats a person, they don't just vanish: a clay copy squashes flat under the snake for half a
 * second. Mount once next to the enemies.
 */
export function EatenSquash({ state }: { state: () => GameState }) {
  const seen = useRef(new Map<number, { kind: EnemyKind; x: number; z: number }>());
  const [gone, setGone] = useState<{ key: number; kind: EnemyKind; x: number; z: number; at: number }[]>([]);
  useFrame(() => {
    const st = state();
    const now = performance.now();
    const alive = new Set<number>();
    let changed = false;
    const add: typeof gone = [];
    for (const e of st.enemies) {
      alive.add(e.id);
      seen.current.set(e.id, { kind: e.kind, x: e.pos.x, z: e.pos.z });
    }
    const head = st.snake[0];
    for (const [id, v] of seen.current) {
      if (alive.has(id)) continue;
      seen.current.delete(id);
      // only when the snake is on top of them (not a level reset or a despawn far away)
      if (v.kind !== 'ghost' && head && Math.abs(head.x - v.x) + Math.abs(head.z - v.z) <= 1) add.push({ key: id, ...v, at: now });
    }
    const keep = gone.filter((g) => now - g.at < 650);
    if (keep.length !== gone.length) changed = true;
    if (add.length || changed) setGone([...keep, ...add]);
  });
  return (
    <>
      {gone.map((g) => (
        <group key={g.key} position={[g.x, -0.5, g.z]}>
          <PersonModel kind={g.kind === 'villager' ? (VILLAGERS[g.key % VILLAGERS.length] as PersonKind) : g.kind === 'chaser' ? 'traveller' : g.kind === 'guard' ? 'guard' : 'knight'} act="squash" squashAge={() => (performance.now() - g.at) / 1000} />
        </group>
      ))}
    </>
  );
}

// ---------------------------------------------------------------- pickups

const POWER_COLORS: Record<PowerKind, string> = { speed: '#fde047', shield: '#60a5fa', magnet: '#f87171', slow: '#5eead4', rage: '#f97316' };

function PowerModel({ power }: { power: PowerKind }) {
  const c = POWER_COLORS[power];
  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[0.28, 1]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.7} roughness={0.2} transparent opacity={0.9} />
      </mesh>
      {power === 'speed' && (
        <mesh position={[0, 0, 0.29]} rotation={[0, 0, 0.5]}>
          <boxGeometry args={[0.08, 0.3, 0.04]} />
          <meshBasicMaterial color="#fff" />
        </mesh>
      )}
      {power === 'shield' && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.4, 0.03, 6, 24]} />
          <meshBasicMaterial color="#bfdbfe" />
        </mesh>
      )}
      {power === 'magnet' && (
        <mesh position={[0, 0.05, 0.2]}>
          <torusGeometry args={[0.12, 0.05, 6, 12, Math.PI]} />
          <meshBasicMaterial color="#fff" />
        </mesh>
      )}
      {power === 'slow' && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.025, 6, 24]} />
          <meshBasicMaterial color="#e9d5ff" />
        </mesh>
      )}
      {power === 'rage' && (
        <mesh position={[0, 0.3, 0]}>
          <coneGeometry args={[0.14, 0.3, 6]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      )}
      <pointLight intensity={0.8} color={c} distance={3} />
    </group>
  );
}

function GemModel() {
  return (
    <mesh castShadow>
      <octahedronGeometry args={[0.28, 0]} />
      <meshStandardMaterial color="#67e8f9" emissive="#0891b2" emissiveIntensity={0.6} roughness={0.05} metalness={0.3} flatShading />
    </mesh>
  );
}

function KeyModel() {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh position={[0, 0.18, 0]}>
        <torusGeometry args={[0.12, 0.05, 8, 16]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} emissive="#92400e" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, -0.08, 0]}>
        <boxGeometry args={[0.06, 0.36, 0.06]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0.07, -0.2, 0]}>
        <boxGeometry args={[0.1, 0.06, 0.06]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

export const PickupView = memo(function PickupView({ pickup, theme, state }: { pickup: Pickup; theme: Theme; state: () => GameState }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    const g = ref.current;
    if (!g) return;
    const t = s.clock.elapsedTime;
    if (pickup.kind === 'castle') {
      g.position.y = Math.sin(t * 3) * 0.2 + 0.0;
      g.rotation.y += 0.01;
    } else {
      g.position.y = 0.1 + Math.sin(t * 3 + pickup.id) * 0.12;
      g.rotation.y = t * 1.6;
    }
    if (pickup.expiresAt !== undefined) {
      const left = pickup.expiresAt - state().time;
      g.visible = left > 2500 || Math.floor(t * 8) % 2 === 0;
    }
  });
  return (
    <group position={[pickup.pos.x, 0, pickup.pos.z]}>
      <group ref={ref}>
        {pickup.kind === 'castle' && <CastleModel theme={theme} />}
        {pickup.kind === 'gem' && <GemModel />}
        {pickup.kind === 'key' && <KeyModel />}
        {pickup.kind === 'power' && pickup.power && <PowerModel power={pickup.power} />}
      </group>
      <mesh position={[0, -0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.35, 16]} />
        <meshBasicMaterial color="#000" transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </group>
  );
});
