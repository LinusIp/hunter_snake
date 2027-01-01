/**
 * Particle bursts in the head's own space: flame breath when the dragon eats, sparks, puffs. Soft round sprites
 * with per-particle colour, fade and size, one draw call; off on low quality and with reduced motion.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SnakeFrame } from '../Snake.tsx';
import { particleMaterial, softDot } from './sprites.ts';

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
  /** particles a second all the time (a smouldering snout) */
  idle?: number;
}

export function Burst({ frame, at, dir = [0, 0.15, -1], colors = ['#fff6b8', '#ffc233', '#ff7a1a', '#d8361a', '#6b2a1a'], count = 64, span = 0.6, size = 0.34, speed = 2.8, spread = 0.38, idle = 0 }: BurstProps) {
  const data = useMemo(() => {
    const pos = new Float32Array(count * 3).fill(-99);
    const col = new Float32Array(count * 3);
    const alpha = new Float32Array(count);
    const psize = new Float32Array(count);
    const vel = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
    g.setAttribute('psize', new THREE.BufferAttribute(psize, 1));
    return { pos, col, alpha, psize, vel, life, g, next: 0, acc: 0, palette: colors.map((c) => new THREE.Color(c)) };
  }, [count, colors]);
  const mat = useMemo(() => particleMaterial(softDot(), size), [size]);
  useEffect(() => () => {
    data.g.dispose();
    mat.dispose();
  }, [data, mat]);
  const ref = useRef<THREE.Points>(null);
  const d0 = useMemo(() => new THREE.Vector3(...dir).normalize(), [dir]);
  useFrame((state, dt) => {
    const f = frame();
    const pts = ref.current;
    if (!pts || !f) return;
    const off = !!f.still || !!f.low;
    pts.visible = !off;
    if (off) return;
    mat.uniforms.uScale!.value = state.size.height * 0.9;
    const D = data;
    D.acc += dt * (f.eatAge < span ? count / span : idle);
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
    const p = D.palette;
    for (let i = 0; i < count; i++) {
      const l = D.life[i] as number;
      if (l <= 0) {
        D.alpha[i] = 0;
        continue;
      }
      const nl = l - dt * 2.2;
      D.life[i] = nl;
      for (let k = 0; k < 3; k++) D.pos[i * 3 + k] = (D.pos[i * 3 + k] as number) + (D.vel[i * 3 + k] as number) * dt;
      D.vel[i * 3 + 1] = (D.vel[i * 3 + 1] as number) + dt * 1.8; // heat rises
      for (let k = 0; k < 3; k++) D.vel[i * 3 + k] = (D.vel[i * 3 + k] as number) * (1 - dt * 2.2);
      // white-hot, then yellow, orange, red and a wisp of smoke as it cools and grows
      const age = Math.min(0.999, 1 - Math.max(0, nl));
      const k = age * (p.length - 1);
      const a = p[Math.floor(k)] as THREE.Color;
      const b = p[Math.floor(k) + 1] as THREE.Color;
      const kk = k - Math.floor(k);
      D.col[i * 3] = a.r + (b.r - a.r) * kk;
      D.col[i * 3 + 1] = a.g + (b.g - a.g) * kk;
      D.col[i * 3 + 2] = a.b + (b.b - a.b) * kk;
      D.alpha[i] = Math.min(1, Math.max(0, nl) * 2.5) * 0.95;
      D.psize[i] = 0.5 + age * 1.1;
    }
    for (const key of ['position', 'color', 'alpha', 'psize']) (D.g.attributes[key] as THREE.BufferAttribute).needsUpdate = true;
  });
  return <points ref={ref} geometry={data.g} material={mat} frustumCulled={false} renderOrder={3} />;
}
