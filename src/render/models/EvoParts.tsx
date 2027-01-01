/** Parts that only the evolution stages wear: egg-tooth, neck frill, stubby legs, a crown and a palm-frond mane. */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SnakeFrame } from '../Snake.tsx';
import { clay, geo, gloss, merge, pillow, shared } from './clay.ts';
import { featherGeo } from './feathers.ts';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const EGG_TOOTH = () => geo('evo-egg-tooth', () => new THREE.ConeGeometry(0.045, 0.1, 12).rotateX(-Math.PI / 2));

/** A scalloped fan behind the head, facing forward (head space). */
export function Frill({ color, rib, frame }: { color: string; rib: string; frame: () => SnakeFrame | null }) {
  const g = useRef<THREE.Group>(null);
  const membrane = geo('evo-frill', () => {
    const s = new THREE.Shape();
    const N = 5;
    const R = 0.62;
    s.moveTo(0, 0);
    for (let i = 0; i <= N; i++) {
      const a = Math.PI * (0.05 + (0.9 * i) / N);
      const tip = new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R);
      if (i === 0) s.lineTo(tip.x, tip.y);
      else {
        const m = Math.PI * (0.05 + (0.9 * (i - 0.5)) / N);
        s.quadraticCurveTo(Math.cos(m) * R * 0.72, Math.sin(m) * R * 0.72, tip.x, tip.y);
      }
    }
    s.lineTo(0, 0);
    return new THREE.ShapeGeometry(s, 8);
  });
  const ribs = geo('evo-frill-ribs', () => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i <= 5; i++) {
      const a = Math.PI * (0.05 + (0.9 * i) / 5);
      parts.push(new THREE.CylinderGeometry(0.02, 0.035, 0.6, 6).translate(0, 0.3, 0).rotateZ(a - Math.PI / 2).toNonIndexed());
    }
    const out = merge(parts);
    out.deleteAttribute('uv');
    return out;
  });
  const skin = shared(`frill-${color}`, () => {
    const m = clay({ color, roughness: 0.6 });
    m.side = THREE.DoubleSide;
    return m;
  });
  useFrame((s) => {
    const f = frame();
    if (!g.current) return;
    // it flares when angry or eating
    const flare = f && !f.still ? (f.raging || (f.mouth ?? 0) > 0.5 ? 1.15 : 1) + Math.sin(s.clock.elapsedTime * 3) * 0.02 : 1;
    g.current.scale.setScalar(flare);
  });
  return (
    <group ref={g} position={[0, 0.05, 0.38]} rotation={[-0.25, 0, 0]}>
      <mesh geometry={membrane} material={skin} castShadow />
      <mesh geometry={ribs} material={shared(`frill-rib-${rib}`, () => clay({ color: rib, roughness: 0.55 }))} />
    </group>
  );
}

/** Two stubby legs with round feet, for one block (block space; the body material colours them). */
export const LEGS_GEO = () =>
  geo('evo-legs', () => {
    const parts: THREE.BufferGeometry[] = [];
    for (const s of [1, -1]) {
      parts.push(new THREE.CapsuleGeometry(0.12, 0.16, 4, 12).rotateZ(s * 0.5).translate(s * 0.5, -0.26, 0).toNonIndexed());
      parts.push(pillow(new RoundedBoxGeometry(0.24, 0.12, 0.3, 3, 0.05), 0.12).translate(s * 0.58, -0.4, -0.04).toNonIndexed());
    }
    const out = merge(parts);
    out.deleteAttribute('uv');
    return out;
  });

const gold = () => shared('evo-gold', () => clay({ color: '#e0b04a', roughness: 0.3, metalness: 0.75, sheen: 0 }));

/** A little gold crown with gems (head space, sits between the horns). */
export function Crown() {
  const ring = geo('evo-crown-ring', () => new THREE.CylinderGeometry(0.26, 0.28, 0.16, 28, 1, true));
  const point = geo('evo-crown-point', () => new THREE.ConeGeometry(0.06, 0.16, 10));
  const gem = geo('evo-crown-gem', () => new THREE.OctahedronGeometry(0.045, 0));
  const gems = ['#e0343a', '#2a9d8f', '#3a6fd8', '#e0343a', '#2a9d8f'];
  return (
    <group position={[0, 0.86, 0.06]}>
      <mesh geometry={ring} material={shared('evo-gold-ds', () => Object.assign(clay({ color: '#e0b04a', roughness: 0.3, metalness: 0.75, sheen: 0 }), { side: THREE.DoubleSide }))} castShadow />
      {gems.map((c, i) => {
        const a = (i / gems.length) * Math.PI * 2 + Math.PI / 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27]}>
            <mesh geometry={point} material={gold()} position={[0, 0.15, 0]} />
            <mesh geometry={gem} material={gloss(c)} position={[Math.cos(a) * 0.01, 0.0, Math.sin(a) * 0.01]} />
          </group>
        );
      })}
    </group>
  );
}

/** Palm fronds fanned round the neck (head space), swaying. */
export function Mane({ frame }: { frame: () => SnakeFrame | null }) {
  const g = useRef<THREE.Group>(null);
  const frond = featherGeo(1.05, 0.26, ['#2f7a36', '#4ea443', '#8cc95a']);
  const mat = shared('evo-frond', () => {
    const m = clay({ vertexColors: true, roughness: 0.5 });
    m.side = THREE.DoubleSide;
    return m;
  });
  useFrame((s) => {
    const f = frame();
    if (!g.current || f?.still) return;
    const t = s.clock.elapsedTime;
    g.current.children.forEach((c, i) => {
      const inner = c.children[0];
      if (inner) inner.rotation.x = 0.75 + Math.sin(t * 2.2 + i) * 0.08;
    });
  });
  const N = 9;
  return (
    <group position={[0, 0.3, 0.3]}>
      <group ref={g}>
        {Array.from({ length: N }, (_, i) => {
          const a = -Math.PI * 0.85 + (i / (N - 1)) * Math.PI * 1.7;
          return (
            <group key={i} rotation={[0, 0, a]}>
              <group rotation={[0.75, 0, 0]}>
                <mesh geometry={frond} material={mat} position={[0, 0.1, 0]} castShadow />
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}
