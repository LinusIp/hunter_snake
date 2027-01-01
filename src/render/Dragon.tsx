/**
 * The flagship dragon's own parts, after docs/concepts/01: a flat gold plate on every block, a dark belly, a spiked
 * tail, and small bat wings with bone struts, round knuckles and a scalloped membrane that bends as it beats.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ball, Kit, model, rb, taper, type V3 } from './clay.ts';
import type { SnakeFrame } from './Snake.tsx';

export const DRAGON = { belly: '#4c1822', gold: '#b08a4a', membrane: '#8c2327', bone: '#dba98d', tip: '#b93631' } as const;

/** A dome-topped gold plate. */
function goldPlate(): THREE.BufferGeometry {
  const g = rb(0.46, 0.16, 0.5, 0.06, 3);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) {
    const k = 1 - 0.16;
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
    pos.setY(i, pos.getY(i) + 0.03 * (1 - Math.min(1, Math.hypot(pos.getX(i), pos.getZ(i)) / 0.3)));
  }
  g.computeVertexNormals();
  return g;
}
export const dragonPlates = (): THREE.BufferGeometry => model('dragon-plates', () => new Kit().add(goldPlate(), DRAGON.gold, { p: [0, 0.47, 0] }).build());

/** A four-sided arrowhead, point backwards. */
export const dragonTail = (): THREE.BufferGeometry => model('dragon-tail', () => {
  const g = new THREE.ConeGeometry(0.3, 0.6, 4, 1).toNonIndexed();
  g.computeVertexNormals();
  return new Kit().add(g, '#8a6434', { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.26], to: '#c49a5c' }).build();
});

// ---------------------------------------------------------------- wings

type P2 = [number, number]; // x = outwards, z = backwards
const SPAN = 1.5;
const ROOT: P2 = [0, -0.22];
const WRIST: P2 = [0.62, -0.5];
const TIPS: P2[] = [[SPAN, 0.0], [1.22, 0.62], [0.68, 0.9]];
const REAR: P2 = [0, 0.5];
const quad = (a: P2, c: P2, b: P2, t: number): P2 => [0, 1].map((k) => (1 - t) ** 2 * a[k]! + 2 * t * (1 - t) * c[k]! + t * t * b[k]!) as P2;

/** Front edge: shoulder, wrist, tip. */
const front = (u: number): P2 => (u < 0.42 ? quad(ROOT, [0.34, -0.52], WRIST, u / 0.42) : quad(WRIST, [1.12, -0.52], TIPS[0]!, (u - 0.42) / 0.58));
/** Back edge: scallops hung between the finger tips. */
const back = (u: number): P2 => {
  const pts: P2[] = [REAR, TIPS[2]!, TIPS[1]!, TIPS[0]!];
  const k = Math.min(2, Math.floor(u * 3));
  const a = pts[k]!;
  const b = pts[k + 1]!;
  const mid: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // pull each scallop in towards the wrist
  const c: P2 = [mid[0] + (WRIST[0] - mid[0]) * 0.5, mid[1] + (WRIST[1] - mid[1]) * 0.5];
  return quad(a, c, b, u * 3 - k);
};

/** Flat rest positions as (x, lift, z); the frame loop bends them along the span. */
interface Flat { geo: THREE.BufferGeometry; rest: Float32Array; /** kept and turned for the bones; the thin skin recomputes its own */ normals?: Float32Array }

function membrane(): Flat {
  const U = 42;
  const V = 9;
  const rest = new Float32Array((U + 1) * (V + 1) * 3);
  const index: number[] = [];
  for (let i = 0; i <= U; i++) {
    const f = front(i / U);
    const b = back(i / U);
    for (let j = 0; j <= V; j++) {
      const v = j / V;
      const s = f[0] + (b[0] - f[0]) * v;
      const o = (i * (V + 1) + j) * 3;
      rest[o] = s;
      rest[o + 1] = 0.13 * Math.sin(Math.PI * v) * Math.sin(Math.PI * Math.min(1, i / U + 0.1)); // it billows
      rest[o + 2] = f[1] + (b[1] - f[1]) * v;
      if (i < U && j < V) {
        const a = i * (V + 1) + j;
        index.push(a, a + 1, a + V + 1, a + 1, a + V + 2, a + V + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(rest.slice(), 3));
  geo.setIndex(index);
  return { geo, rest };
}

function fingers(): Flat {
  const line = (f: (t: number) => P2, r0: number, r1: number) => taper(Array.from({ length: 9 }, (_, i) => { const p = f(i / 8); return [p[0], 0.03, p[1]] as V3; }), r0, r1, 8);
  const to = (tip: P2) => (t: number): P2 => quad(WRIST, [(WRIST[0] + tip[0]) / 2 + 0.06, (WRIST[1] + tip[1]) / 2 - 0.02], tip, t * 0.98);
  const k = new Kit()
    .add(line((t) => front(t * 0.42), 0.085, 0.07), DRAGON.bone)
    .add(line((t) => front(0.42 + t * 0.58), 0.065, 0.035), DRAGON.bone, { axis: 'x', to: '#cf7a66' })
    .add(line(to(TIPS[1]!), 0.058, 0.032), DRAGON.bone)
    .add(line(to(TIPS[2]!), 0.058, 0.032), DRAGON.bone)
    .add(ball(0.115, 16, 12), DRAGON.bone, { p: [WRIST[0], 0.03, WRIST[1]] })
    .add(ball(0.15, 14, 10), DRAGON.tip, { p: [0, 0, ROOT[1]] });
  for (const t of TIPS) k.add(ball(0.046, 10, 8), DRAGON.tip, { p: [t[0] * 0.985, 0.03, t[1]], s: [1, 1, 1.3] });
  const geo = k.build();
  return { geo, rest: ((geo.attributes.position as THREE.BufferAttribute).array as Float32Array).slice(), normals: ((geo.attributes.normal as THREE.BufferAttribute).array as Float32Array).slice() };
}

/** Bends a flat wing into an arc: `a` is the angle at the shoulder, `b` how much it changes by the tip. */
function bend(w: Flat, a: number, b: number): void {
  const pos = w.geo.attributes.position as THREE.BufferAttribute;
  const out = pos.array as Float32Array;
  const k = Math.abs(b) < 1e-3 ? 1e-3 : b;
  const r = SPAN / k;
  for (let i = 0; i < w.rest.length; i += 3) {
    const th = a + (k * w.rest[i]!) / SPAN;
    const lift = w.rest[i + 1]!;
    out[i] = r * (Math.sin(th) - Math.sin(a)) - lift * Math.sin(th);
    out[i + 1] = r * (Math.cos(a) - Math.cos(th)) + lift * Math.cos(th);
    out[i + 2] = w.rest[i + 2]!;
    if (w.normals) {
      const nor = (w.geo.attributes.normal as THREE.BufferAttribute).array as Float32Array;
      nor[i] = w.normals[i]! * Math.cos(th) - w.normals[i + 1]! * Math.sin(th);
      nor[i + 1] = w.normals[i]! * Math.sin(th) + w.normals[i + 1]! * Math.cos(th);
    }
  }
  pos.needsUpdate = true;
  if (w.normals) w.geo.attributes.normal!.needsUpdate = true;
  else w.geo.computeVertexNormals();
}

interface WingPose { flap: number; f: SnakeFrame | null }

export function DragonWings({ pose, calm }: { pose: React.RefObject<WingPose>; calm?: boolean }) {
  const parts = useMemo(() => ({ skin: membrane(), bone: fingers() }), []);
  const mats = useMemo(() => ({
    skin: new THREE.MeshStandardMaterial({ color: DRAGON.membrane, roughness: 0.6, side: THREE.DoubleSide, emissive: '#6a1014', emissiveIntensity: 0.25 }),
    bone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }),
  }), []);
  useEffect(() => () => {
    parts.skin.geo.dispose();
    parts.bone.geo.dispose();
    mats.skin.dispose();
    mats.bone.dispose();
  }, [parts, mats]);
  const amp = useRef(0.12);
  useFrame((_, delta) => {
    const P = pose.current;
    if (!P?.f) return;
    const want = P.f.still ? 0 : calm ? 0.13 : P.f.fast ? 0.5 : 0.34;
    amp.current += (want - amp.current) * Math.min(1, delta * 4);
    const w = calm ? P.flap * 0.3 : P.flap;
    // the outer half lags behind the shoulder
    const a = 1.1 + Math.sin(w) * amp.current;
    const b = -1.3 + Math.sin(w - 1) * amp.current * 1.1;
    bend(parts.skin, a, b);
    bend(parts.bone, a, b);
  });
  return (
    <group position={[0, 0.22, 0.05]}>
      {[1, -1].map((side) => (
        <group key={side} scale={[side, 1, 1]}>
          <group position={[0.38, 0, 0]} rotation={[0.15, -0.35, 0]}>
            <mesh geometry={parts.skin.geo} material={mats.skin} castShadow frustumCulled={false} />
            <mesh geometry={parts.bone.geo} material={mats.bone} castShadow frustumCulled={false} />
          </group>
        </group>
      ))}
    </group>
  );
}
