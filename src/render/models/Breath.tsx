/**
 * Particle bursts in the head's own space: flame breath when the dragon eats, sparks, puffs. Soft round sprites,
 * additive, one draw call; off on low quality and with reduced motion.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SnakeFrame } from '../Snake.tsx';
import { softDot } from './sprites.ts';

export interface BurstProps {
  frame: () => SnakeFrame | null;
  /** where the burst leaves from, and which way it flies (head space) */
  at: [number, number, number];
  dir?: [number, number, number];
  colors?: string[];
  count?: number;
  /** seconds the burst keeps emitting after a meal */
  span?: number;
  size?: number;
  speed?: number;
  spread?: number;
  /** emit all the time at this rate (particles a second), e.g. a smouldering snout */
  idle?: number;
}

export function Burst({ frame, at, dir = [0, 0.15, -1], colors = ['#fff3a0', '#ffc233', '#ff7a1a', '#e0401a'], count = 48, span = 0.55, size = 0.36, speed = 3.2, spread = 0.45, idle = 0 }: BurstProps) {
  const data = useMemo(() => {
    const pos = new Float32Array(count * 3).fill(-99);
    const col = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { pos, col, vel, life, g, next: 0, acc: 0, palette: colors.map((c) => new THREE.Color(c)) };
  }, [count, colors]);
  const mat = useMemo(() => new THREE.PointsMaterial({ size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }), [size]);
  useEffect(() => () => {
    data.g.dispose();
    mat.dispose();
  }, [data, mat]);
  const ref = useRef<THREE.Points>(null);
  const d0 = useMemo(() => new THREE.Vector3(...dir).normalize(), [dir]);
  useFrame((_, dt) => {
    const f = frame();
    const pts = ref.current;
    if (!pts || !f) return;
    const off = !!f.still || !!f.low;
    pts.visible = !off;
    if (off) return;
    const D = data;
    const rate = f.eatAge < span ? count / span : idle;
    D.acc += dt * rate;
    while (D.acc >= 1) {
      D.acc -= 1;
      const i = D.next;
      D.next = (D.next + 1) % count;
      D.pos.set([at[0] + (Math.random() - 0.5) * 0.08, at[1] + (Math.random() - 0.5) * 0.06, at[2]], i * 3);
      const s = speed * (0.7 + Math.random() * 0.6);
      D.vel[i * 3] = (d0.x + (Math.random() - 0.5) * spread) * s;
      D.vel[i * 3 + 1] = (d0.y + (Math.random() - 0.5) * spread * 0.7) * s;
      D.vel[i * 3 + 2] = (d0.z + (Math.random() - 0.5) * spread) * s;
      D.life[i] = 1;
    }
    for (let i = 0; i < count; i++) {
      const l = D.life[i] as number;
      if (l <= 0) continue;
      const nl = l - dt * 2.4;
      D.life[i] = nl;
      for (let k = 0; k < 3; k++) D.pos[i * 3 + k] = (D.pos[i * 3 + k] as number) + (D.vel[i * 3 + k] as number) * dt;
      D.vel[i * 3 + 1] = (D.vel[i * 3 + 1] as number) + dt * 1.6; // heat rises
      for (let k = 0; k < 3; k++) D.vel[i * 3 + k] = (D.vel[i * 3 + k] as number) * (1 - dt * 2.2);
      if (nl <= 0) D.pos[i * 3 + 1] = -99;
      // white-hot, then yellow, orange, red as it cools
      const age = 1 - Math.max(0, nl);
      const p = D.palette;
      const k = Math.min(p.length - 1.001, age * (p.length - 1));
      const a = p[Math.floor(k)] as THREE.Color;
      const b = p[Math.floor(k) + 1] as THREE.Color;
      const fade = Math.max(0, nl) * 1.1;
      const kk = k - Math.floor(k);
      D.col[i * 3] = (a.r + (b.r - a.r) * kk) * fade;
      D.col[i * 3 + 1] = (a.g + (b.g - a.g) * kk) * fade;
      D.col[i * 3 + 2] = (a.b + (b.b - a.b) * kk) * fade;
    }
    (D.g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (D.g.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  });
  return <points ref={ref} geometry={data.g} material={mat} frustumCulled={false} />;
}
