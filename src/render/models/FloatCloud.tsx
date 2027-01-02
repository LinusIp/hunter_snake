import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SnakeFrame } from '../Snake.tsx';
import type { Look } from './looks.ts';
import { emberFlake, particleMaterial, snowFlake, softDot } from './sprites.ts';

/** Where the body is: the particles are born round its blocks. */
export interface CloudPose { x: Float32Array; y: Float32Array; z: Float32Array; n: number; t: number; f: SnakeFrame | null }

const CLOUD: Record<NonNullable<Look['particles']>, { colors: string[]; rise: number; size: number; rate: number }> = {
  snow: { colors: ['#ffffff', '#f2faff', '#e3f3ff'], rise: -0.3, size: 0.27, rate: 9 },
  wisps: { colors: ['#b46cff', '#8a4ee0', '#d6a8ff'], rise: 0.45, size: 0.3, rate: 12 },
  petals: { colors: ['#ffc2d6', '#ffd9e6', '#f7a6c1'], rise: -0.25, size: 0.2, rate: 10 },
  embers: { colors: ['#ffd24a', '#ff9a24', '#ff6a14'], rise: 0.5, size: 0.24, rate: 16 },
  leaves: { colors: ['#58b85e', '#8fd06a', '#e0b24a'], rise: -0.2, size: 0.2, rate: 8 },
};

/** Snow already in the air when the dragon appears (and all there is in a still picture), the same every time. */
function strew(D: { pos: Float32Array; col: Float32Array; alpha: Float32Array; psize: Float32Array; life: Float32Array; vel: Float32Array; g: THREE.BufferGeometry; pal: THREE.Color[]; strewn: boolean }, P: CloudPose): void {
  let seed = 40;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const span = (A: Float32Array): [number, number] => {
    const a = A.subarray(0, P.n);
    return [Math.min(...a), Math.max(...a)];
  };
  const [X, Y, Z] = [span(P.x), span(P.y), span(P.z)];
  for (let i = 0, tries = 0; i < 24 && tries < 2000; tries++) {
    // all round the whole dragon, but not in it, and not across its face
    const at = [X[0] - 1.1 + rnd() * (X[1] - X[0] + 2.2), Y[0] + rnd() * (Y[1] - Y[0] + 1.1), Z[0] - 1 + rnd() * (Z[1] - Z[0] + 1.6)] as const;
    let near = Math.hypot(at[0] - P.x[0]!, at[1] - P.y[0]! - 0.3, at[2] - P.z[0]!) - 0.35;
    for (let k = 0; k < P.n; k++) near = Math.min(near, Math.hypot(at[0] - P.x[k]!, (at[1] - P.y[k]!) * 0.7, at[2] - P.z[k]!));
    if (near < 0.7) continue;
    D.pos.set(at, i * 3);
    D.vel.set([(rnd() - 0.5) * 0.25, -0.2 - rnd() * 0.15, (rnd() - 0.5) * 0.25], i * 3);
    D.life[i] = 0.3 + rnd() * 0.6;
    const c = D.pal[i % D.pal.length]!;
    D.col.set([c.r, c.g, c.b], i * 3);
    D.psize[i] = [1, 0.35, 0.65, 0.3, 0.45][i % 5]! * (0.85 + rnd() * 0.3);
    D.alpha[i] = 0.95;
    i++;
  }
  for (const key of ['position', 'color', 'alpha', 'psize']) (D.g.attributes[key] as THREE.BufferAttribute).needsUpdate = true;
  D.strewn = true;
}

/** Particles drifting round the body: snow, violet wisps, cherry petals, leaves. Off on low quality. */
export function FloatCloud({ pose, kind }: { pose: React.RefObject<CloudPose>; kind: NonNullable<Look['particles']> }) {
  const spec = CLOUD[kind];
  const N = 32;
  const data = useMemo(() => {
    const pos = new Float32Array(N * 3).fill(-99);
    const col = new Float32Array(N * 3);
    const alpha = new Float32Array(N);
    const psize = new Float32Array(N).fill(1);
    const life = new Float32Array(N);
    const vel = new Float32Array(N * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
    g.setAttribute('psize', new THREE.BufferAttribute(psize, 1));
    return { pos, col, alpha, psize, life, vel, g, acc: 0, next: 0, strewn: false, pal: spec.colors.map((c) => new THREE.Color(c)) };
  }, [spec]);
  const mat = useMemo(() => particleMaterial(kind === 'snow' ? snowFlake() : kind === 'wisps' ? softDot() : emberFlake(), spec.size), [kind, spec]);
  useEffect(() => () => {
    data.g.dispose();
    mat.dispose();
  }, [data, mat]);
  const ref = useRef<THREE.Points>(null);
  useFrame((state, dt) => {
    const P = pose.current;
    const pts = ref.current;
    if (!P?.f || !pts) return;
    if (kind === 'snow' && !P.f.low && P.n > 1) {
      // sized as they are in the world, whatever the lens
      mat.uniforms.uScale!.value = state.size.height * state.gl.getPixelRatio() * 0.5 * state.camera.projectionMatrix.elements[5]!;
      if (!data.strewn) strew(data, P);
      if (P.f.still) {
        pts.visible = true;
        return;
      }
    }
    const off = !!P.f.still || !!P.f.low;
    pts.visible = !off;
    if (off || P.n < 2) return;
    if (kind !== 'snow') mat.uniforms.uScale!.value = state.size.height * 0.9;
    const D = data;
    D.acc += dt * spec.rate;
    while (D.acc >= 1) {
      D.acc -= 1;
      const i = D.next;
      D.next = (D.next + 1) % N;
      const k = Math.floor(Math.random() * P.n);
      if (kind === 'snow' && k < 2) continue; // not across the face
      D.pos.set([(P.x[k] as number) + (Math.random() - 0.5) * 1.4, (P.y[k] as number || 0) + 0.2 + Math.random() * (spec.rise < 0 ? 1.2 : 0.3), (P.z[k] as number) + (Math.random() - 0.5) * 1.4], i * 3);
      D.vel.set([(Math.random() - 0.5) * 0.25, spec.rise * (0.6 + Math.random() * 0.6), (Math.random() - 0.5) * 0.25], i * 3);
      D.life[i] = 1;
      const c = D.pal[Math.floor(Math.random() * D.pal.length)] as THREE.Color;
      D.col.set([c.r, c.g, c.b], i * 3);
      D.psize[i] = kind === 'snow' ? 0.35 + Math.random() ** 2 * 0.8 : 0.7 + Math.random() * 0.6;
    }
    for (let i = 0; i < N; i++) {
      const l = D.life[i] as number;
      if (l <= 0) {
        D.alpha[i] = 0;
        continue;
      }
      D.life[i] = l - dt * 0.45;
      D.pos[i * 3] = (D.pos[i * 3] as number) + ((D.vel[i * 3] as number) + Math.sin(P.t * 2 + i) * 0.15) * dt;
      D.pos[i * 3 + 1] = (D.pos[i * 3 + 1] as number) + (D.vel[i * 3 + 1] as number) * dt;
      D.pos[i * 3 + 2] = (D.pos[i * 3 + 2] as number) + (D.vel[i * 3 + 2] as number) * dt;
      D.alpha[i] = Math.min(1, l * 3, (1 - l) * 6) * 0.9;
    }
    for (const key of ['position', 'color', 'alpha', 'psize']) (D.g.attributes[key] as THREE.BufferAttribute).needsUpdate = true;
  });
  return <points ref={ref} geometry={data.g} material={mat} frustumCulled={false} />;
}
