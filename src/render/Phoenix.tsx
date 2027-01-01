/** The phoenix's flame feathers: layered wings, and a burning tail (docs/concepts/03-phoenix). */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { cut, Kit, model, SATIN, taper } from './clay.ts';
import type { SnakeFrame } from './Snake.tsx';

/** One curved feather: root at the origin, 1 long, tip up and bending sideways. */
export function feather(width = 0.3): THREE.BufferGeometry {
  return cut((s) => {
    s.moveTo(0, 0);
    s.bezierCurveTo(width * 0.9, 0.18, width * 0.85, 0.62, width * 0.5, 1);
    s.bezierCurveTo(width * 0.15, 0.86, -width * 0.62, 0.55, 0, 0);
  }, 0.03, 0.022, 10);
}

/** A wing spread to +x: a muscled leading edge, then three overlapping rows of feathers. */
function wing(): THREE.BufferGeometry {
  const k = new Kit();
  const arm = (u: number): [number, number] => [u * 1.25, 0.1 + Math.sin(u * 1.9) * 0.42];
  k.add(taper([0, 0.25, 0.5, 0.75, 1].map((u) => [arm(u)[0], arm(u)[1], 0]), 0.13, 0.05, 10, 20, 5), '#e8632a', { to: '#d3281a', axis: 'x' });
  const rows: [number, number, number, number, string[], string][] = [
    // count, length at the root, length at the tip, layer, colours, tip colour
    [9, 0.5, 1.12, 0.05, ['#d3281a', '#ff8a1f', '#e8431e'], '#ffd23e'],
    [8, 0.36, 0.7, 0.0, ['#ff9a1f', '#f4702a'], '#ffc23a'],
    [7, 0.24, 0.42, -0.05, ['#ef5a24', '#ff9a2e'], '#ffb648'],
  ];
  for (const [n, a, b, z, cols, tip] of rows)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.4) / n;
      const [x, y] = arm(u);
      const len = a + (b - a) * u * u;
      // feathers hang down at the shoulder and sweep out to point past the tip
      const ang = Math.PI + 0.35 + u * 1.55;
      k.add(feather(0.34), cols[i % cols.length]!, { p: [x, y, z], r: [0, 0, ang], s: [-Math.max(0.55, len * 0.95), len, 1], to: i % 2 ? tip : '#ff7a24' });
    }
  return k.build().rotateX(-Math.PI / 2 + 0.75);
}

function plume(): THREE.BufferGeometry {
  const k = new Kit();
  const cols = ['#ffd23e', '#ff8a1f', '#e8431e', '#ff9a1f', '#d3281a', '#ffb52e', '#e8431e'];
  cols.forEach((c, i) => {
    const a = (i - 3) * 0.34;
    k.add(feather(0.36), c, { p: [Math.sin(a) * 0.06, 0.02 + (i % 2) * 0.05, 0], r: [Math.PI / 2 - 0.25 - (i % 2) * 0.25, 0, a], s: [0.8, 0.95 - Math.abs(i - 3) * 0.1, 1], to: i % 2 ? '#ffe27a' : '#ff9a1f' });
  });
  return k.build();
}

interface P { flap: number; t: number; f: SnakeFrame | null }

export function PhoenixWings({ pose, calm }: { pose: React.RefObject<P>; calm?: boolean }) {
  const roots = useRef<(THREE.Group | null)[]>([]);
  const geo = model('phoenix-wing', wing);
  useFrame(() => {
    const p = pose.current;
    if (!p) return;
    const amp = p.f?.still ? 0 : calm ? 0.12 : 0.34;
    for (const r of roots.current) if (r) r.rotation.z = 0.42 + Math.sin(calm ? p.flap * 0.3 : p.flap) * amp;
  });
  return (
    <group position={[0, 0.28, 0]}>
      {[1, -1].map((side, i) => (
        <group key={side} scale={[side, 1, 1]}>
          <group ref={(g) => { roots.current[i] = g; }} position={[0.34, 0, 0]}>
            <mesh geometry={geo} material={SATIN} castShadow />
          </group>
        </group>
      ))}
    </group>
  );
}

export const phoenixTail = (): THREE.BufferGeometry => model('phoenix-tail', plume);
