import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Fx } from '../state/session.ts';
import { spriteTexture } from './textures.ts';

const N = 500;

/** Particle bursts, expanding rings and floating text popups (DOM, projected from 3D). */
export function Effects({ drain, popupLayer, reducedMotion }: { drain: () => Fx[]; popupLayer: React.RefObject<HTMLDivElement | null>; reducedMotion: boolean }) {
  const { camera, size } = useThree();
  const data = useMemo(() => {
    const pos = new Float32Array(N * 3).fill(-999);
    const col = new Float32Array(N * 3);
    const vel = new Float32Array(N * 3);
    const life = new Float32Array(N);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { pos, col, vel, life, g, next: 0 };
  }, []);
  const mat = useMemo(() => new THREE.PointsMaterial({ size: 0.22, vertexColors: true, map: spriteTexture('dot'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const rings = useRef<THREE.Mesh[]>([]);
  const ringState = useRef<{ t: number; color: string }[]>(Array.from({ length: 8 }, () => ({ t: 1, color: '#fff' })));
  const popups = useRef<{ el: HTMLDivElement; pos: THREE.Vector3; t: number }[]>([]);
  const c = useMemo(() => new THREE.Color(), []);
  const v = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => () => {
    for (const p of popups.current) p.el.remove();
    popups.current = [];
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    for (const f of drain()) {
      if (f.kind === 'burst') {
        const count = reducedMotion ? Math.ceil((f.count ?? 16) / 3) : (f.count ?? 16);
        c.set(f.color);
        for (let k = 0; k < count; k++) {
          const i = data.next;
          data.next = (data.next + 1) % N;
          data.pos[i * 3] = f.pos.x;
          data.pos[i * 3 + 1] = 0.3;
          data.pos[i * 3 + 2] = f.pos.z;
          const a = Math.random() * Math.PI * 2;
          const sp = 1.5 + Math.random() * 3;
          data.vel[i * 3] = Math.cos(a) * sp;
          data.vel[i * 3 + 1] = 2 + Math.random() * 4;
          data.vel[i * 3 + 2] = Math.sin(a) * sp;
          data.life[i] = 0.7 + Math.random() * 0.4;
          const l = 0.7 + Math.random() * 0.5;
          data.col[i * 3] = c.r * l;
          data.col[i * 3 + 1] = c.g * l;
          data.col[i * 3 + 2] = c.b * l;
        }
      } else if (f.kind === 'ring') {
        const idx = ringState.current.findIndex((r) => r.t >= 1);
        const slot = idx >= 0 ? idx : 0;
        ringState.current[slot] = { t: 0, color: f.color };
        const m = rings.current[slot];
        if (m) {
          m.position.set(f.pos.x, -0.4, f.pos.z);
          (m.material as THREE.MeshBasicMaterial).color.set(f.color);
        }
      } else if (f.kind === 'popup' && popupLayer.current) {
        const el = document.createElement('div');
        el.className = 'popup';
        el.textContent = f.text ?? '';
        el.style.color = f.color;
        popupLayer.current.appendChild(el);
        popups.current.push({ el, pos: new THREE.Vector3(f.pos.x, 1.2, f.pos.z), t: 0 });
      }
    }
    // particles
    for (let i = 0; i < N; i++) {
      if ((data.life[i] as number) <= 0) continue;
      data.life[i] = (data.life[i] as number) - dt;
      data.vel[i * 3 + 1] = (data.vel[i * 3 + 1] as number) - 12 * dt;
      data.pos[i * 3] = (data.pos[i * 3] as number) + (data.vel[i * 3] as number) * dt;
      data.pos[i * 3 + 1] = Math.max(-0.45, (data.pos[i * 3 + 1] as number) + (data.vel[i * 3 + 1] as number) * dt);
      data.pos[i * 3 + 2] = (data.pos[i * 3 + 2] as number) + (data.vel[i * 3 + 2] as number) * dt;
      if ((data.life[i] as number) <= 0) data.pos[i * 3 + 1] = -999;
    }
    (data.g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (data.g.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    // rings
    ringState.current.forEach((r, i) => {
      const m = rings.current[i];
      if (!m) return;
      if (r.t < 1) r.t += dt * 2.2;
      m.visible = r.t < 1;
      const s = 0.3 + r.t * 2.2;
      m.scale.set(s, s, s);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - r.t) * 0.8;
    });
    // popups
    popups.current = popups.current.filter((p) => {
      p.t += dt;
      if (p.t > 1.1) {
        p.el.remove();
        return false;
      }
      v.copy(p.pos);
      v.y += p.t * 1.2;
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      p.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${1 + Math.min(0.3, p.t * 2) - p.t * 0.2})`;
      p.el.style.opacity = String(Math.min(1, (1.1 - p.t) * 3));
      return true;
    });
  });

  return (
    <group>
      <points geometry={data.g} material={mat} frustumCulled={false} />
      {ringState.current.map((_, i) => (
        <mesh key={i} ref={(m) => { if (m) rings.current[i] = m; }} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.42, 0.5, 32]} />
          <meshBasicMaterial transparent opacity={0.8} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
