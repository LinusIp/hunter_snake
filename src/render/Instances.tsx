import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import type { V3 } from './clay.ts';

export interface Spot { p: V3; /** turn around y */ t?: number; s?: number | V3; c?: string }

/** Many copies of one model in a single draw. */
export function Instances({ geometry, material, spots, cast = true, receive = true }: { geometry: THREE.BufferGeometry; material: THREE.Material; spots: Spot[]; cast?: boolean; receive?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Color();
    spots.forEach((o, i) => {
      const s = o.s ?? 1;
      mat.compose(new THREE.Vector3(...o.p), q.setFromAxisAngle(up, o.t ?? 0), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
      m.setMatrixAt(i, mat);
      if (o.c) m.setColorAt(i, c.set(o.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [spots]);
  if (!spots.length) return null;
  return <instancedMesh key={spots.length} ref={ref} args={[geometry, material, spots.length]} castShadow={cast} receiveShadow={receive} />;
}
