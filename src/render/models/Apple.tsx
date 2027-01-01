/**
 * The shiny red apple with a leaf, from docs/concepts/02-overall-style.webp. Sits on the floor (y = -0.5 at
 * the cell), about 0.6 across.
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { geo, gradient, shared, taperedTube } from './clay.ts';

const body = () =>
  geo('apple-body', () => {
    const g = new THREE.SphereGeometry(0.3, 48, 32);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const y = v.y / 0.3;
      const r = Math.hypot(v.x, v.z) / 0.3;
      // dimples at the top and bottom, a fuller shoulder, a slightly narrower base
      const dimple = Math.exp(-(r * r) / 0.06) * (y > 0 ? 0.11 : 0.06);
      v.y = v.y * 0.92 - Math.sign(y) * dimple * 0.3;
      const k = 1 + 0.06 * Math.max(0, y) - 0.08 * Math.max(0, -y) ** 2;
      v.x *= k;
      v.z *= k;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return gradient(g, 'y', [[0, '#9c0c14'], [0.45, '#cc1c24'], [0.8, '#e02a2c'], [1, '#c8322a']]);
  });
const stem = () => geo('apple-stem', () => taperedTube([[0, 0.2, 0], [0.01, 0.3, 0], [0.04, 0.38, 0.01]], 0.022, 0.016, 8, 8));
const leaf = () =>
  geo('apple-leaf', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.06, 0.05, 0.16, 0.07, 0.24, 0);
    s.bezierCurveTo(0.16, -0.07, 0.06, -0.05, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 12 });
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + Math.pow(pos.getY(i) / 0.07, 2) * 0.02 - pos.getX(i) * 0.15);
    g.computeVertexNormals();
    return g;
  });

const skinMat = () => shared('apple-skin', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }));
const stemMat = () => shared('apple-stem', () => new THREE.MeshStandardMaterial({ color: '#6b4422', roughness: 0.8 }));
const leafMat = () => shared('apple-leaf', () => new THREE.MeshPhysicalMaterial({ color: '#5cae3a', roughness: 0.4, clearcoat: 0.5, side: THREE.DoubleSide }));

export function Apple({ bob = true }: { bob?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (!g.current || !bob) return;
    const t = s.clock.elapsedTime;
    g.current.rotation.y = Math.sin(t * 0.8) * 0.4;
    g.current.scale.set(1 + Math.sin(t * 3) * 0.015, 1 - Math.sin(t * 3) * 0.015, 1 + Math.sin(t * 3) * 0.015);
  });
  return (
    <group ref={g} position={[0, -0.5 + 0.27, 0]}>
      <mesh geometry={body()} material={skinMat()} castShadow receiveShadow />
      <mesh geometry={stem()} material={stemMat()} position={[0, -0.02, 0]} castShadow />
      <mesh geometry={leaf()} material={leafMat()} position={[0.03, 0.3, 0]} rotation={[0.3, -0.4, 0.35]} castShadow />
    </group>
  );
}
