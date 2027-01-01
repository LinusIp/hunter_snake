import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { HatItem } from '../shared/catalog.ts';

/** Accessories built from primitives. Origin = top of the head, -z = forward. */
export function HatModel({ hat }: { hat: HatItem }) {
  const { color: c1, color2: c2 } = hat;
  const spin = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (spin.current) {
      if (hat.model === 'halo') spin.current.rotation.y = s.clock.elapsedTime * 1.2;
      if (hat.model === 'wings') spin.current.children.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(s.clock.elapsedTime * 6) * 0.35)));
      if (hat.model === 'antenna') spin.current.rotation.z = Math.sin(s.clock.elapsedTime * 4) * 0.12;
    }
  });
  const std = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => <meshStandardMaterial color={color} roughness={0.5} {...extra} />;
  switch (hat.model) {
    case 'crown':
      return (
        <group>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.32, 0.3, 0.24, 8, 1, true]} />
            {std(c1, { metalness: 0.9, roughness: 0.2, side: 2 })}
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <mesh key={i} position={[Math.cos((i / 8) * Math.PI * 2) * 0.3, 0.3, Math.sin((i / 8) * Math.PI * 2) * 0.3]}>
              <coneGeometry args={[0.06, 0.16, 4]} />
              {std(c1, { metalness: 0.9, roughness: 0.2 })}
            </mesh>
          ))}
          <mesh position={[0, 0.14, -0.31]}>
            <octahedronGeometry args={[0.07]} />
            {std(c2, { emissive: c2, emissiveIntensity: 0.6 })}
          </mesh>
        </group>
      );
    case 'tiara':
      return (
        <group position={[0, 0.02, -0.1]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.3, 0.03, 8, 24, Math.PI]} />
            {std(c1, { metalness: 0.9, roughness: 0.15 })}
          </mesh>
          <mesh position={[0, 0.14, -0.02]}>
            <octahedronGeometry args={[0.09]} />
            {std(c2, { emissive: c2, emissiveIntensity: 0.7 })}
          </mesh>
        </group>
      );
    case 'horns':
      return (
        <group>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0.28 * s, 0.14, 0.05]} rotation={[0.2, 0, -0.5 * s]}>
              <coneGeometry args={[0.09, 0.42, 8]} />
              {std(c1)}
            </mesh>
          ))}
        </group>
      );
    case 'tophat':
      return (
        <group position={[0, 0, 0.05]}>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.04, 20]} />
            {std(c1)}
          </mesh>
          <mesh position={[0, 0.27, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.48, 20]} />
            {std(c1)}
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.265, 0.265, 0.08, 20]} />
            {std(c2)}
          </mesh>
        </group>
      );
    case 'wizard':
      return (
        <group position={[0, 0, 0.05]}>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.03, 20]} />
            {std(c1)}
          </mesh>
          <mesh position={[0, 0.36, 0.06]} rotation={[0.25, 0, 0]}>
            <coneGeometry args={[0.28, 0.7, 16]} />
            {std(c1)}
          </mesh>
          <mesh position={[0.1, 0.3, -0.12]}>
            <octahedronGeometry args={[0.06]} />
            {std(c2, { emissive: c2, emissiveIntensity: 0.8 })}
          </mesh>
        </group>
      );
    case 'halo':
      return (
        <group ref={spin} position={[0, 0.4, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.3, 0.04, 8, 28]} />
            <meshStandardMaterial color={c1} emissive={c1} emissiveIntensity={1.2} />
          </mesh>
        </group>
      );
    case 'party':
      return (
        <group position={[0.08, 0, 0]} rotation={[0, 0, -0.2]}>
          <mesh position={[0, 0.25, 0]}>
            <coneGeometry args={[0.2, 0.5, 16]} />
            {std(c1)}
          </mesh>
          <mesh position={[0, 0.52, 0]}>
            <sphereGeometry args={[0.07, 10, 10]} />
            {std(c2)}
          </mesh>
        </group>
      );
    case 'viking':
      return (
        <group>
          <mesh position={[0, 0.02, 0]}>
            <sphereGeometry args={[0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {std(c1, { metalness: 0.7, roughness: 0.3 })}
          </mesh>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0.38 * s, 0.2, 0]} rotation={[0, 0, -0.9 * s]}>
              <coneGeometry args={[0.07, 0.36, 8]} />
              {std(c2)}
            </mesh>
          ))}
        </group>
      );
    case 'pirate':
      return (
        <group position={[0, 0.02, 0.02]}>
          <mesh position={[0, 0.1, 0]} scale={[1.6, 0.6, 0.9]}>
            <sphereGeometry args={[0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {std(c1)}
          </mesh>
          <mesh position={[0, 0.16, -0.24]}>
            <boxGeometry args={[0.12, 0.1, 0.02]} />
            {std(c2)}
          </mesh>
        </group>
      );
    case 'cowboy':
      return (
        <group position={[0, 0, 0.04]}>
          <mesh position={[0, 0.02, 0]} scale={[1, 0.25, 1]}>
            <torusGeometry args={[0.38, 0.13, 8, 20]} />
            {std(c1)}
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.22, 0.28, 0.3, 16]} />
            {std(c1)}
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.285, 0.285, 0.05, 16]} />
            {std(c2)}
          </mesh>
        </group>
      );
    case 'antenna':
      return (
        <group ref={spin}>
          {[1, -1].map((s) => (
            <group key={s} position={[0.16 * s, 0, 0]} rotation={[0.2, 0, -0.25 * s]}>
              <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 0.4, 6]} />
                {std('#1f2937')}
              </mesh>
              <mesh position={[0, 0.42, 0]}>
                <sphereGeometry args={[0.07, 10, 10]} />
                <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.9} />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'bow':
      return (
        <group position={[0.18, 0.06, 0.05]} rotation={[0, 0, -0.3]}>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0.13 * s, 0, 0]} rotation={[0, 0, (Math.PI / 2) * s]}>
              <coneGeometry args={[0.12, 0.24, 4]} />
              {std(c1)}
            </mesh>
          ))}
          <mesh>
            <sphereGeometry args={[0.06, 10, 10]} />
            {std(c2)}
          </mesh>
        </group>
      );
    case 'flower':
      return (
        <group position={[0.2, 0.06, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[Math.cos(i) * 0.12, 0.02, Math.sin(i) * 0.12]} scale={[1, 0.3, 1]}>
              <sphereGeometry args={[0.08, 8, 8]} />
              {std(c1)}
            </mesh>
          ))}
          <mesh position={[0, 0.04, 0]}>
            <sphereGeometry args={[0.07, 10, 10]} />
            {std(c2)}
          </mesh>
        </group>
      );
    case 'chef':
      return (
        <group position={[0, 0, 0.04]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.22, 16]} />
            {std(c1)}
          </mesh>
          {[[0, 0.3, 0], [0.13, 0.27, 0], [-0.13, 0.27, 0], [0, 0.27, 0.13], [0, 0.27, -0.13]].map((p, i) => (
            <mesh key={i} position={p as [number, number, number]}>
              <sphereGeometry args={[0.15, 12, 12]} />
              {std(c1)}
            </mesh>
          ))}
        </group>
      );
    case 'beanie':
      return (
        <group position={[0, 0, 0.03]}>
          <mesh position={[0, 0.02, 0]}>
            <sphereGeometry args={[0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {std(c1, { roughness: 0.9 })}
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.37, 0.37, 0.1, 16]} />
            {std(c2, { roughness: 0.9 })}
          </mesh>
          <mesh position={[0, 0.4, 0]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            {std(c2, { roughness: 1 })}
          </mesh>
        </group>
      );
    case 'headphones':
      return (
        <group position={[0, -0.05, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.46, 0.035, 8, 24, Math.PI]} />
            {std(c1)}
          </mesh>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0.47 * s, -0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.14, 0.14, 0.1, 16]} />
              {std(c2, { emissive: c2, emissiveIntensity: 0.4 })}
            </mesh>
          ))}
        </group>
      );
    case 'shades':
      return (
        <group position={[0, -0.17, -0.47]}>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0.25 * s, 0, 0]}>
              <boxGeometry args={[0.3, 0.16, 0.05]} />
              {std(c1, { metalness: 0.6, roughness: 0.1 })}
            </mesh>
          ))}
          <mesh>
            <boxGeometry args={[0.2, 0.03, 0.03]} />
            {std(c1)}
          </mesh>
          {[1, -1].map((s) => (
            <mesh key={'g' + s} position={[0.27 * s, 0.03, -0.028]}>
              <planeGeometry args={[0.2, 0.05]} />
              <meshBasicMaterial color={c2} transparent opacity={0.7} />
            </mesh>
          ))}
        </group>
      );
    case 'mohawk':
      return (
        <group>
          {[-0.25, -0.1, 0.05, 0.2].map((z, i) => (
            <mesh key={i} position={[0, 0.14, z]} rotation={[-0.2, 0, 0]}>
              <coneGeometry args={[0.07, 0.34 - i * 0.03, 4]} />
              {std(i % 2 ? c2 : c1)}
            </mesh>
          ))}
        </group>
      );
    case 'unicorn':
      return (
        <group position={[0, 0, -0.18]} rotation={[-0.35, 0, 0]}>
          <mesh position={[0, 0.26, 0]}>
            <coneGeometry args={[0.08, 0.55, 12]} />
            <meshStandardMaterial color={c1} emissive={c2} emissiveIntensity={0.35} roughness={0.2} />
          </mesh>
        </group>
      );
    case 'wings':
      return (
        <group ref={spin} position={[0, -0.05, 0.25]}>
          {[1, -1].map((s) => (
            <group key={s} position={[0.3 * s, 0, 0]}>
              <mesh position={[0.3 * s, 0.1, 0]} scale={[1, 0.5, 0.15]}>
                <sphereGeometry args={[0.32, 12, 8]} />
                {std(c1, { emissive: c2, emissiveIntensity: 0.15 })}
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'astronaut':
      return (
        <group position={[0, -0.35, -0.02]}>
          <mesh>
            <sphereGeometry args={[0.66, 20, 16]} />
            <meshPhysicalMaterial color={c2} transparent opacity={0.22} roughness={0.05} clearcoat={1} depthWrite={false} />
          </mesh>
          <mesh position={[0, -0.42, 0]}>
            <torusGeometry args={[0.5, 0.07, 8, 24]} />
            {std(c1)}
          </mesh>
        </group>
      );
    case 'pumpkin':
      return (
        <group position={[0, 0.12, 0.02]}>
          <mesh scale={[1.15, 0.8, 1.15]}>
            <sphereGeometry args={[0.24, 14, 10]} />
            {std(c1)}
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.03, 0.04, 0.12, 6]} />
            {std(c2)}
          </mesh>
        </group>
      );
  }
}
