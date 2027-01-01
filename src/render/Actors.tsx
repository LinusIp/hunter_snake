import { memo, useEffect, useMemo, useRef } from 'react';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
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

// Chunky clay people (ART.md): big heads, stubby limbs, faces with character.
const P_GEO = {
  foot: new THREE.CapsuleGeometry(0.075, 0.08, 4, 10).rotateX(Math.PI / 2),
  leg: new THREE.CapsuleGeometry(0.07, 0.12, 4, 10),
  torso: new THREE.CapsuleGeometry(0.2, 0.16, 6, 16),
  belt: new THREE.TorusGeometry(0.2, 0.035, 8, 24).rotateX(Math.PI / 2),
  arm: new THREE.CapsuleGeometry(0.055, 0.18, 4, 10),
  hand: new THREE.SphereGeometry(0.065, 12, 10),
  head: new THREE.SphereGeometry(0.25, 28, 20),
  eye: new THREE.SphereGeometry(0.042, 14, 10),
  shine: new THREE.SphereGeometry(0.013, 8, 6),
  cheek: new THREE.SphereGeometry(0.04, 10, 8),
  dome: new THREE.SphereGeometry(0.27, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
  brim: new THREE.CylinderGeometry(0.42, 0.42, 0.03, 28),
  crownTop: new THREE.CylinderGeometry(0.15, 0.19, 0.16, 20),
  hood: new THREE.ConeGeometry(0.33, 0.5, 20, 1, true),
  plume: new THREE.CapsuleGeometry(0.05, 0.22, 4, 8).rotateX(Math.PI / 2.4),
  blade: new RoundedBoxGeometry(0.06, 0.5, 0.02, 2, 0.01),
  guard: new RoundedBoxGeometry(0.2, 0.045, 0.06, 2, 0.02),
  shaft: new THREE.CylinderGeometry(0.022, 0.022, 1.0, 8),
  tip: new THREE.ConeGeometry(0.05, 0.16, 8),
  shield: new THREE.CylinderGeometry(0.19, 0.19, 0.05, 24).rotateZ(Math.PI / 2),
  boss: new THREE.SphereGeometry(0.06, 12, 10),
  bow: new THREE.TorusGeometry(0.24, 0.018, 6, 20, Math.PI),
  lantern: new THREE.SphereGeometry(0.07, 12, 10),
};
const eyeMat = new THREE.MeshPhysicalMaterial({ color: '#111018', roughness: 0.1, clearcoat: 1 });
const whiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const cheekMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.9, transparent: true, opacity: 0.55 });
const bootMat = new THREE.MeshStandardMaterial({ color: '#2b2118', roughness: 0.8 });
const steelMat = new THREE.MeshStandardMaterial({ color: '#d6dbe3', metalness: 0.85, roughness: 0.25 });
const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.75 });
const strawMat = new THREE.MeshStandardMaterial({ color: '#e8c15a', roughness: 0.95 });

type Headgear = 'helmet' | 'straw' | 'hood' | 'cap' | 'crown' | 'none';
type Face = 'calm' | 'scared' | 'angry';

function Person({ body, skinTone, accent, headgear, gearColor, weapon, face = 'calm', scale = 1, glowEyes }: {
  body: string; skinTone: string; accent: string; headgear: Headgear; gearColor?: string; weapon: 'sword' | 'spear' | 'bow' | 'pitchfork' | 'none';
  face?: Face; scale?: number; glowEyes?: string;
}) {
  const arm = useRef<THREE.Group>(null);
  const legs = useRef<THREE.Group>(null);
  const mats = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: body, roughness: 0.65 }),
    skin: new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.6 }),
    accent: new THREE.MeshStandardMaterial({ color: accent, roughness: 0.55 }),
    gear: new THREE.MeshStandardMaterial({ color: gearColor ?? accent, roughness: headgear === 'helmet' || headgear === 'crown' ? 0.3 : 0.7, metalness: headgear === 'helmet' || headgear === 'crown' ? 0.7 : 0 }),
    glow: glowEyes ? new THREE.MeshBasicMaterial({ color: glowEyes }) : null,
  }), [body, skinTone, accent, gearColor, headgear, glowEyes]);
  useEffect(() => () => Object.values(mats).forEach((m) => m?.dispose()), [mats]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (arm.current) arm.current.rotation.x = -0.4 + Math.sin(t * 4) * (face === 'scared' ? 0.6 : 0.25);
    if (legs.current) legs.current.children.forEach((l, i) => (l.rotation.x = Math.sin(t * 9 + i * Math.PI) * 0.35));
  });
  const eyeY = 0.84;
  return (
    <group scale={scale}>
      <group ref={legs}>
        {[0.09, -0.09].map((x) => (
          <group key={x} position={[x, 0.2, 0]}>
            <mesh geometry={P_GEO.leg} material={mats.body} position={[0, -0.06, 0]} castShadow />
            <mesh geometry={P_GEO.foot} material={bootMat} position={[0, -0.17, 0.03]} castShadow />
          </group>
        ))}
      </group>
      <mesh geometry={P_GEO.torso} material={mats.body} position={[0, 0.42, 0]} castShadow />
      <mesh geometry={P_GEO.belt} material={mats.accent} position={[0, 0.34, 0]} />
      {/* off arm */}
      <group position={[-0.24, 0.5, 0]} rotation={[0, 0, -0.35]}>
        <mesh geometry={P_GEO.arm} material={mats.body} position={[0, -0.08, 0]} castShadow />
        <mesh geometry={P_GEO.hand} material={mats.skin} position={[0, -0.2, 0]} />
        {weapon === 'sword' && <mesh geometry={P_GEO.shield} material={mats.gear} position={[-0.06, -0.1, 0.05]} castShadow />}
        {weapon === 'spear' && (
          <group position={[0, -0.24, 0.06]}>
            <mesh geometry={P_GEO.lantern}>
              <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={2} />
            </mesh>
          </group>
        )}
      </group>
      {/* weapon arm */}
      <group ref={arm} position={[0.24, 0.5, 0]} rotation={[0, 0, 0.35]}>
        <mesh geometry={P_GEO.arm} material={mats.body} position={[0, -0.08, 0]} castShadow />
        <mesh geometry={P_GEO.hand} material={mats.skin} position={[0, -0.2, 0]} />
        {weapon === 'sword' && (
          <group position={[0, -0.2, 0.06]} rotation={[Math.PI / 2.2, 0, 0]}>
            <mesh geometry={P_GEO.blade} material={steelMat} position={[0, 0.3, 0]} castShadow />
            <mesh geometry={P_GEO.guard} material={mats.accent} position={[0, 0.05, 0]} />
          </group>
        )}
        {(weapon === 'spear' || weapon === 'pitchfork') && (
          <group position={[0, -0.2, 0.05]} rotation={[0.25, 0, -0.35]}>
            <mesh geometry={P_GEO.shaft} material={woodMat} position={[0, 0.3, 0]} />
            {weapon === 'spear' ? (
              <mesh geometry={P_GEO.tip} material={steelMat} position={[0, 0.86, 0]} />
            ) : (
              [-0.05, 0, 0.05].map((x) => <mesh key={x} geometry={P_GEO.tip} material={steelMat} position={[x, 0.84, 0]} scale={[0.4, 0.8, 0.4]} />)
            )}
          </group>
        )}
        {weapon === 'bow' && <mesh geometry={P_GEO.bow} material={woodMat} position={[0, -0.2, 0.05]} rotation={[0, Math.PI / 2, Math.PI / 2]} />}
      </group>
      {/* head and face */}
      <mesh geometry={P_GEO.head} material={mats.skin} position={[0, 0.82, 0]} castShadow />
      {[0.085, -0.085].map((x) => (
        <group key={x} position={[x, eyeY, 0.22]}>
          <mesh geometry={P_GEO.eye} material={mats.glow ?? eyeMat} scale={face === 'scared' ? [1.15, 1.35, 0.7] : [1, 1.25, 0.7]} />
          {!mats.glow && <mesh geometry={P_GEO.shine} material={whiteMat} position={[0.012, 0.02, 0.03]} />}
          {face === 'angry' && (
            <mesh position={[0, 0.07, 0.01]} rotation={[0, 0, x > 0 ? 0.45 : -0.45]}>
              <boxGeometry args={[0.09, 0.02, 0.02]} />
              <meshBasicMaterial color="#1f1408" />
            </mesh>
          )}
        </group>
      ))}
      {[0.15, -0.15].map((x) => (
        <mesh key={x} geometry={P_GEO.cheek} material={cheekMat} position={[x, 0.77, 0.19]} scale={[1, 0.6, 0.4]} />
      ))}
      {face === 'scared' && (
        <mesh position={[0, 0.74, 0.235]} scale={[1, 1.3, 0.5]}>
          <sphereGeometry args={[0.028, 10, 8]} />
          <meshBasicMaterial color="#3b0a0a" />
        </mesh>
      )}
      {headgear === 'helmet' && (
        <group position={[0, 0.86, 0]}>
          <mesh geometry={P_GEO.dome} material={mats.gear} scale={[1.02, 1, 1.02]} castShadow />
          <mesh position={[0, 0.02, 0.2]} material={mats.gear}>
            <boxGeometry args={[0.36, 0.04, 0.12]} />
          </mesh>
          <mesh geometry={P_GEO.plume} material={mats.accent} position={[0, 0.3, -0.05]} />
        </group>
      )}
      {headgear === 'cap' && (
        <group position={[0, 0.9, 0]}>
          <mesh material={mats.gear} castShadow>
            <cylinderGeometry args={[0.21, 0.26, 0.34, 20]} />
          </mesh>
          <mesh material={mats.accent} position={[0, -0.12, 0.2]} rotation={[0.3, 0, 0]}>
            <boxGeometry args={[0.24, 0.03, 0.14]} />
          </mesh>
        </group>
      )}
      {headgear === 'straw' && (
        <group position={[0, 0.98, 0]}>
          <mesh geometry={P_GEO.brim} material={strawMat} castShadow />
          <mesh geometry={P_GEO.crownTop} material={strawMat} position={[0, 0.08, 0]} />
          <mesh position={[0, 0.03, 0]} material={mats.accent}>
            <cylinderGeometry args={[0.195, 0.195, 0.04, 20]} />
          </mesh>
        </group>
      )}
      {headgear === 'hood' && <mesh geometry={P_GEO.hood} material={mats.gear} position={[0, 0.98, -0.04]} castShadow />}
      {headgear === 'crown' && (
        <group position={[0, 1.08, 0]}>
          <mesh material={mats.gear}>
            <cylinderGeometry args={[0.18, 0.2, 0.12, 20, 1, true]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} geometry={P_GEO.boss} material={mats.gear} position={[Math.cos((i / 5) * Math.PI * 2) * 0.18, 0.1, Math.sin((i / 5) * Math.PI * 2) * 0.18]} />
          ))}
        </group>
      )}
    </group>
  );
}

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

function BossModel({ theme, kind }: { theme: Theme; kind: number }) {
  return (
    <group>
      <Person body={theme.humanBody} skinTone={theme.humanHead} accent={theme.castleAccent} headgear="crown" gearColor="#fbbf24" weapon={kind % 2 ? 'spear' : 'sword'} face="angry" scale={1.7} glowEyes="#f43f5e" />
      <mesh position={[0, 0.95, -0.3]} rotation={[0.18, 0, 0]}>
        <planeGeometry args={[0.75, 1.15, 1, 4]} />
        <meshStandardMaterial color={theme.castleRoof} side={THREE.DoubleSide} roughness={0.7} />
      </mesh>
    </group>
  );
}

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
      {kind === 'knight' && <Person body={theme.humanBody} skinTone="#f2c7a0" accent={theme.humanAccent === '#000000' ? '#b91c1c' : theme.humanAccent} headgear="helmet" gearColor="#c7ccd6" weapon="sword" face="angry" />}
      {kind === 'villager' && <Person body="#4d7c0f" skinTone="#f4cfa8" accent="#92400e" headgear="straw" weapon="pitchfork" face="scared" scale={0.9} />}
      {kind === 'guard' && <Person body="#1e3a8a" skinTone="#e8b98f" accent="#facc15" headgear="cap" gearColor="#172554" weapon="spear" face="calm" />}
      {kind === 'chaser' && <Person body="#7f1d1d" skinTone="#d9a27a" accent="#1c1917" headgear="hood" gearColor="#450a0a" weapon="bow" face="angry" glowEyes="#f87171" />}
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
