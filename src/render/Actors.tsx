import { memo, useRef } from 'react';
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

// ---------------------------------------------------------------- people

function Person({ body, head, accent, helmet, weapon, hat, scale = 1, glowEyes }: {
  body: string; head: string; accent: string; helmet?: string; weapon?: 'sword' | 'spear' | 'bow' | 'pitchfork' | 'none'; hat?: 'straw' | 'none'; scale?: number; glowEyes?: string;
}) {
  const arm = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (arm.current) arm.current.rotation.x = Math.PI / 6 + Math.sin(s.clock.elapsedTime * 4) * 0.3;
  });
  return (
    <group scale={scale}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.35, 0.55, 0.25]} />
        <meshStandardMaterial color={body} />
      </mesh>
      <mesh position={[0, 0.62, 0.131]}>
        <boxGeometry args={[0.36, 0.06, 0.01]} />
        <meshStandardMaterial color={accent} />
      </mesh>
      <mesh position={[0, 0.9, 0]} castShadow>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshStandardMaterial color={head} />
      </mesh>
      {/* eyes */}
      {[0.06, -0.06].map((x) => (
        <mesh key={x} position={[x, 0.93, 0.145]}>
          <sphereGeometry args={[0.025, 6, 6]} />
          {glowEyes ? <meshBasicMaterial color={glowEyes} /> : <meshBasicMaterial color="#111" />}
        </mesh>
      ))}
      {helmet && (
        <>
          <mesh position={[0, 1, 0]}>
            <sphereGeometry args={[0.18, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={helmet} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.18, 0]}>
            <coneGeometry args={[0.05, 0.15, 6]} />
            <meshStandardMaterial color={accent} metalness={0.5} />
          </mesh>
        </>
      )}
      {hat === 'straw' && (
        <group position={[0, 1.02, 0]}>
          <mesh>
            <cylinderGeometry args={[0.3, 0.3, 0.03, 14]} />
            <meshStandardMaterial color="#eab308" roughness={1} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.12, 0.15, 0.14, 12]} />
            <meshStandardMaterial color="#eab308" roughness={1} />
          </mesh>
        </group>
      )}
      <mesh position={[-0.25, 0.5, 0]} castShadow>
        <boxGeometry args={[0.1, 0.4, 0.12]} />
        <meshStandardMaterial color={body} />
      </mesh>
      {[0.1, -0.1].map((x) => (
        <mesh key={x} position={[x, 0.12, 0]} castShadow>
          <boxGeometry args={[0.12, 0.25, 0.12]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
      ))}
      <group ref={arm} position={[0.27, 0.68, 0.02]}>
        <mesh position={[0, -0.15, 0]}>
          <boxGeometry args={[0.1, 0.4, 0.12]} />
          <meshStandardMaterial color={body} />
        </mesh>
        {weapon === 'sword' && (
          <group position={[0.08, -0.1, 0.1]}>
            <mesh castShadow>
              <boxGeometry args={[0.05, 0.5, 0.05]} />
              <meshStandardMaterial color="#e5e7eb" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, -0.3, 0]}>
              <boxGeometry args={[0.15, 0.08, 0.08]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          </group>
        )}
        {weapon === 'spear' && (
          <group position={[0.06, 0, 0.1]}>
            <mesh>
              <cylinderGeometry args={[0.02, 0.02, 1.0, 6]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0, 0.55, 0]}>
              <coneGeometry args={[0.05, 0.16, 4]} />
              <meshStandardMaterial color="#e5e7eb" metalness={0.8} />
            </mesh>
          </group>
        )}
        {weapon === 'pitchfork' && (
          <group position={[0.06, 0, 0.1]}>
            <mesh>
              <cylinderGeometry args={[0.02, 0.02, 0.9, 6]} />
              <meshStandardMaterial color="#a16207" />
            </mesh>
            {[-0.05, 0, 0.05].map((x) => (
              <mesh key={x} position={[x, 0.5, 0]}>
                <boxGeometry args={[0.015, 0.14, 0.015]} />
                <meshStandardMaterial color="#9ca3af" />
              </mesh>
            ))}
          </group>
        )}
        {weapon === 'bow' && (
          <mesh position={[0.08, -0.1, 0.1]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.25, 0.02, 6, 16, Math.PI]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
        )}
      </group>
      {weapon === 'sword' && helmet && (
        <mesh position={[-0.3, 0.5, 0.05]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.06, 8]} />
          <meshStandardMaterial color={helmet} metalness={0.5} roughness={0.4} />
        </mesh>
      )}
    </group>
  );
}

function GhostModel({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (ref.current) ref.current.position.y = 0.35 + Math.sin(s.clock.elapsedTime * 3) * 0.12;
  });
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.6]} />
        <meshStandardMaterial color="#f8fafc" emissive={color} emissiveIntensity={0.5} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, -0.18, 0]}>
        <coneGeometry args={[0.33, 0.5, 12, 1, true]} />
        <meshStandardMaterial color="#f8fafc" emissive={color} emissiveIntensity={0.4} transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
      {[0.12, -0.12].map((x) => (
        <mesh key={x} position={[x, 0.08, 0.3]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshBasicMaterial color="#111827" />
        </mesh>
      ))}
    </group>
  );
}

function BossModel({ theme, kind }: { theme: Theme; kind: number }) {
  const body = theme.humanBody;
  return (
    <group>
      <Person body={body} head={theme.humanHead} accent={theme.castleAccent} helmet={theme.castleBase} weapon={kind % 2 ? 'spear' : 'sword'} scale={1.75} glowEyes="#ef4444" />
      {/* crown */}
      <group position={[0, 1.95, 0]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.cos((i / 5) * Math.PI * 2) * 0.2, 0, Math.sin((i / 5) * Math.PI * 2) * 0.2]}>
            <coneGeometry args={[0.06, 0.2, 4]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} emissive="#b45309" emissiveIntensity={0.4} />
          </mesh>
        ))}
      </group>
      {/* cape */}
      <mesh position={[0, 0.95, -0.28]} rotation={[0.15, 0, 0]}>
        <planeGeometry args={[0.75, 1.2]} />
        <meshStandardMaterial color={theme.castleRoof} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------- live enemies

export const EnemyView = memo(function EnemyView({ id, kind, state, theme, bossIndex }: { id: number; kind: EnemyKind; state: () => GameState; theme: Theme; bossIndex: number }) {
  const ref = useRef<THREE.Group>(null);
  const yaw = useRef(0);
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
    const hop = kind === 'ghost' ? 0 : Math.abs(Math.sin(t * 5 + id * 1.7)) * 0.12 * (kind === 'boss' ? 0.5 : 1);
    g.position.set(x, hop - 0.5, z);
    const head = st.snake[0];
    let target = yaw.current;
    if (kind === 'villager' && head) target = Math.atan2(x - head.x, z - head.z);
    else if (head && (kind === 'chaser' || kind === 'boss' || kind === 'ghost')) target = Math.atan2(head.x - x, head.z - z);
    else target = { UP: Math.PI, DOWN: 0, LEFT: -Math.PI / 2, RIGHT: Math.PI / 2 }[e.facing];
    let d = target - yaw.current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    yaw.current += d * Math.min(1, delta * 8);
    g.rotation.y = yaw.current + (kind === 'knight' ? Math.sin(t * 0.8 + id) * 0.3 : 0);
    const stunned = e.stunnedUntil !== undefined && e.stunnedUntil > st.time;
    g.rotation.z = stunned ? Math.sin(t * 20) * 0.15 : 0;
    const raging = st.time < st.power.rage && kind !== 'villager';
    g.scale.setScalar(raging && kind !== 'boss' ? 0.9 + Math.sin(t * 10) * 0.05 : 1);
  });
  return (
    <group ref={ref}>
      {kind === 'knight' && <Person body={theme.humanBody} head={theme.humanHead} accent={theme.humanAccent} helmet={theme.castleBase} weapon="sword" />}
      {kind === 'villager' && <Person body="#a3e635" head={theme.humanHead} accent="#78350f" weapon="pitchfork" hat="straw" scale={0.85} />}
      {kind === 'guard' && <Person body="#1e40af" head={theme.humanHead} accent="#fde047" helmet="#9ca3af" weapon="spear" />}
      {kind === 'chaser' && <Person body="#7f1d1d" head={theme.humanHead} accent="#111827" weapon="bow" glowEyes="#f87171" />}
      {kind === 'ghost' && <GhostModel color={theme.glow ?? '#a7f3d0'} />}
      {kind === 'boss' && <BossModel theme={theme} kind={bossIndex} />}
      {(kind === 'chaser' || kind === 'guard') && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.46, 24]} />
          <meshBasicMaterial color={kind === 'chaser' ? '#ef4444' : '#fde047'} transparent opacity={0.6} />
        </mesh>
      )}
    </group>
  );
});

// ---------------------------------------------------------------- pickups

const POWER_COLORS: Record<PowerKind, string> = { speed: '#fde047', shield: '#60a5fa', magnet: '#f87171', slow: '#c084fc', rage: '#f97316' };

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
