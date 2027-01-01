import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Hatchling } from './models/Hatchling.tsx';
import type { SnakeFrame } from './Snake.tsx';

/**
 * The hatchling the player takes along. In play it flutters just above the cell the tail has left, so it never looks
 * like part of the snake or something to run into. On the menu it stands next to the snake's head.
 */
export function Companion({ world, frame, showcase, still }: { world: number; frame: () => SnakeFrame; showcase?: boolean; still?: boolean }) {
  const g = useRef<THREE.Group>(null);
  const to = useMemo(() => new THREE.Vector3(), []);
  const placed = useRef(false);
  const angle = useRef(0);
  const clock = useRef(0);
  const moving = useRef(0);
  useFrame((state, delta) => {
    const o = g.current;
    const f = frame();
    const n = f.segments.length;
    if (!o || !n) return;
    const dt = Math.min(delta, 0.1);
    clock.current += dt;
    if (showcase) {
      const h = f.segments[0]!;
      const upright = state.size.width < state.size.height * 0.9;
      // beside the head; on a phone held upright, riding on it, since the panels hide the floor there
      if (upright) o.position.set(h.x, 0.48, h.z);
      else o.position.set(h.x - 1.35, -0.5, h.z + 0.55);
      o.rotation.y = Math.PI + 0.25; // it faces -z; turn it to the camera
      o.scale.setScalar(0.85);
      return;
    }
    const tail = f.segments[n - 1]!;
    const was = f.prev[f.prev.length - 1] ?? tail;
    to.set(was.x, 0, was.z);
    const far = o.position.distanceTo(to) > 4; // a portal: appear on the other side
    const before = { x: o.position.x, z: o.position.z };
    if (!placed.current || far) {
      o.position.set(to.x, 0, to.z);
      placed.current = true;
    } else {
      const k = 1 - Math.exp(-dt * 7);
      o.position.x += (to.x - o.position.x) * k;
      o.position.z += (to.z - o.position.z) * k;
    }
    o.position.y = 0.12 + (still ? 0 : Math.sin(clock.current * 5) * 0.06);
    const dx = tail.x - o.position.x, dz = tail.z - o.position.z;
    if (Math.hypot(dx, dz) > 0.1) {
      let d = Math.atan2(-dx, -dz) - angle.current;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      angle.current += d * (1 - Math.exp(-dt * 9));
    }
    o.rotation.y = angle.current;
    o.scale.setScalar(0.62);
    const speed = Math.hypot(o.position.x - before.x, o.position.z - before.z) / Math.max(dt, 0.001);
    moving.current += (Math.min(1, speed / 3) - moving.current) * Math.min(1, dt * 6);
    o.visible = f.alive;
  });
  return <group ref={g}><Hatchling world={world} still={still} hop={() => moving.current} /></group>;
}
