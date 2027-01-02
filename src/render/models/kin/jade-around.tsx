/** What drifts round Jade on its card: leaves, a nugget of gold, and the light on the wing's knuckle. */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { geo, merge, paint, shared, ss } from '../clay.ts';
import { softDot } from '../sprites.ts';
import { at, PX } from './jade-pose.ts';

/** card x, y, nearness; length and width in pixels, turn on the card, colour */
const LEAVES: [number, number, number, number, number, number, string][] = [
  [144, 122, -6, 10.5, 7, 0.35, '#5f9a3c'], [142.5, 134.5, 0, 9.5, 8, -0.5, '#2f9c68'], [134.5, 141, 6, 9.5, 6.5, 0.75, '#1f9a62'], [27, 104.5, -60, 7.5, 6, 0.6, '#2e9450'],
];
const drift = () => geo('jade-drift', () => {
  const spin = new THREE.Quaternion();
  const facing = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.19, Math.PI - 0.5, 0, 'YXZ')); // +z towards the card's viewer
  const put = (g: THREE.BufferGeometry, x: number, y: number, n: number, turn: number) => g.applyQuaternion(facing.clone().multiply(spin.setFromAxisAngle(new THREE.Vector3(0, 0, 1), turn))).translate(...at(x, y, n));
  const parts = LEAVES.map(([x, y, n, long, wide, turn, color]) => {
    const g = new THREE.SphereGeometry(1, 14, 10);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i);
      const w = 1 - 0.75 * ss(0, 1, u) - 0.35 * ss(-0.5, -1, u);
      p.setXYZ(i, u * long * 0.5 * PX, p.getY(i) * w * wide * 0.5 * PX, (p.getZ(i) * 0.3 * w - 0.25 * u * u) * wide * 0.5 * PX);
    }
    g.computeVertexNormals();
    g.rotateY(0.4);
    return paint(put(g, x, y, n, turn), color);
  });
  const nugget = new THREE.IcosahedronGeometry(6.4 * PX, 0).scale(1.02, 1, 0.8);
  const p = nugget.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = 0.95 + 0.22 * Math.sin(p.getX(i) * 97 + p.getY(i) * 61 + p.getZ(i) * 43); // a rough lump, not a die
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  nugget.computeVertexNormals();
  parts.push(paint(put(nugget, 29, 30, -30, 0.5), '#ece884'));
  return merge(parts);
});

export function JadeAround({ low }: { low: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.position.y = Math.sin(clock.elapsedTime * 0.9) * 0.035;
  });
  return (
    <>
      <group ref={g}>
        <mesh geometry={drift()} material={shared('jade-drift', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }))} />
      </group>
      {!low && <sprite position={at(48, 57, -20)} scale={[0.42, 0.72, 1]} material={shared('jade-glint', () => new THREE.SpriteMaterial({ map: softDot(), color: '#fff0c0', transparent: true, opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending, rotation: 0.35, toneMapped: false }))} />}
    </>
  );
}
