/** Cherry blossom on the wind: single petals and whole flowers, as little clay shapes that tumble as they fall. */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CloudPose } from '../FloatCloud.tsx';
import { blossom, once, petal, petals, PINK, type V3 } from './sakura-petals.ts';
import { card, TOWARDS, UNIT } from './sakura-pose.ts';

/** what hangs in the air on the shop card: x, y, depth and radius in pixels; negative for a single petal */
const HUNG: [number, number, number, number][] = [
  [26.5, 31.5, -0.5, 10.5], [137.5, 122.5, 0.2, 10.5], [17, 92, -0.3, -4.6], [18.5, 137, 0.4, -4], [126, 136, 0.5, -4.4], [128.5, 151.5, 0.3, -5.5], [118.5, 110.5, 0.2, -1.7], [27, 148, -0.6, -2.5],
  // behind the dragon, for whoever walks round it
  [107, 68, -2.6, 8], [108, 84, -2.9, 9], [95, 140, -3, -5], [118, 84, -2.4, -4.5], [90, 125, -2.7, -5],
];
/** the same as the poses list them: x, y, z, size (negative for a petal), turn */
export const DRIFT = HUNG.map(([x, y, d, r], i): [number, number, number, number, number] => [...(card(x, y, d).toArray() as V3), r * UNIT, i * 2.4]);

const flake = () => once('flake', () => petal({ line: [[-1, 0, 0], [-0.3, 0.1, 0], [0.4, 0.08, 0], [1, -0.1, 0]], half: [0.12, 0.6, 0.66, 0.5, 0], face: [0, 1, 0], tint: { run: [[0, '#ee5f92'], [0.4, '#ff8fb8'], [1, '#ffb4d0']], rim: '#ffd3e4' }, thick: 0.1, cup: 0.3, notch: 0.16, blunt: 0.6, rows: 6 }));
const flower = () => once('drifting', () => blossom(PINK, 6, false));
const PETALS = 30;
const FLOWERS = 7;
const SPAN = 2.4; // seconds a falling one lasts
interface Bit { p: THREE.Vector3; v: THREE.Vector3; size: number; turn: number; age: number; /** stays where the picture has it */ hung: boolean }

export const Air = ({ low, cloud }: { low: boolean; cloud: React.RefObject<CloudPose> }) => !low && <Blossom pose={cloud} />;
function Blossom({ pose }: { pose: React.RefObject<CloudPose> }) {
  const meshes = useRef<(THREE.InstancedMesh | null)[]>([null, null]);
  const S = useMemo(() => {
    const row = (n: number): Bit[] => Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), size: 0, turn: 0, age: SPAN, hung: false }));
    return { bits: [row(FLOWERS), row(PETALS)], next: [0, 0], owed: 0, born: 0, set: false, m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() };
  }, []);
  useFrame((_, dt) => {
    const P = pose.current;
    if (!P?.f) return;
    const off = !!P.f.low || P.n < 2 || (!!P.f.still && !P.seed);
    for (const m of meshes.current) if (m) m.visible = !off;
    if (off) return;
    if (!S.set && P.seed) for (const [x, y, z, size, turn] of P.seed) {
      const k = size > 0 ? 0 : 1;
      const b = S.bits[k]![S.next[k]!++]!;
      b.p.set(x, y, z);
      Object.assign(b, { size: Math.abs(size), turn, age: 0, hung: true });
    }
    S.set = true;
    if (!P.f.still) S.owed += dt * (P.seed ? 2.5 : 9);
    while (S.owed >= 1) {
      S.owed--;
      const k = ++S.born % 9 ? 1 : 0;
      const row = S.bits[k]!;
      let b = row[S.next[k]! % row.length]!;
      for (let i = 0; i < row.length && (b.hung || b.age < SPAN); i++) b = row[++S.next[k]! % row.length]!;
      if (b.hung) continue;
      const i = Math.floor(Math.random() * P.n);
      b.p.set(P.x[i]! + (Math.random() - 0.5) * 1.5, P.y[i]! + 0.3 + Math.random() * 1.1, P.z[i]! + (Math.random() - 0.5) * 1.5);
      b.v.set((Math.random() - 0.5) * 0.35, -0.28 - Math.random() * 0.2, (Math.random() - 0.5) * 0.35);
      Object.assign(b, { size: k ? 0.055 + Math.random() * 0.05 : 0.12 + Math.random() * 0.05, turn: Math.random() * 6, age: 0 });
    }
    const t = P.f.still ? 0 : P.t;
    S.bits.forEach((row, k) => {
      const mesh = meshes.current[k];
      if (!mesh) return;
      row.forEach((b, i) => {
        let size = b.size;
        const w = b.turn;
        if (b.hung) {
          S.p.copy(b.p);
          S.p.y += Math.sin(t * 0.8 + w) * 0.05;
          S.p.x += Math.sin(t * 0.5 + w * 2) * 0.05;
          // the flowers keep their faces to the viewer, more or less
          if (k) S.q.setFromEuler(S.e.set(-1.1 + Math.sin(w * 3) * 0.5 + Math.sin(t * 0.7 + w) * 0.4, w + t * 0.25, 0.3, 'XYZ'));
          else S.q.copy(b.p.z > 1.2 ? AWAY : FACE).multiply(ROLL.setFromEuler(S.e.set(Math.sin(t * 0.6 + w) * 0.2 + 0.15, 0.3 + w + t * 0.2, Math.sin(t * 0.5 + w) * 0.2, 'XZY')));
        } else {
          b.age += dt;
          size *= Math.max(0, Math.min(1, b.age * 4, (SPAN - b.age) * 2));
          b.p.addScaledVector(b.v, dt);
          b.p.x += Math.sin(t * 2 + w * 3) * 0.2 * dt;
          S.p.copy(b.p);
          S.q.setFromEuler(S.e.set(t * 1.3 + w, t * 0.9 + w * 2, Math.sin(t * 2 + w) * 0.8, 'XYZ'));
        }
        mesh.setMatrixAt(i, S.m.compose(S.p, S.q, S.s.setScalar(size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  });
  return (
    <>
      <instancedMesh ref={(m) => { meshes.current[0] = m; }} args={[flower(), petals(), FLOWERS]} frustumCulled={false} />
      <instancedMesh ref={(m) => { meshes.current[1] = m; }} args={[flake(), petals(), PETALS]} frustumCulled={false} />
    </>
  );
}
const ROLL = new THREE.Quaternion();
const FACE = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), TOWARDS);
const AWAY = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.3, 0.2, 0.93).normalize());
