/**
 * Wings. Each wing is built flat in its own plane (x = out from the body, y = up) and then raised, tilted back
 * and flapped as one piece about the body's long axis; the beat follows the snake's speed.
 *  - BatWings (dragon): beige bone struts with round knuckles and claw tips, and a scalloped dark-red membrane.
 *  - FeatherWings (phoenix): three layers of flame feathers hanging from a curved arm.
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SnakeFrame } from '../Snake.tsx';
import { clay, damp, geo, merge, paint, shared, taperedTube } from './clay.ts';
import { featherGeo } from './feathers.ts';

export interface WingPose {
  flap: number;
  f: SnakeFrame | null;
}

type P2 = [number, number];
const S: P2 = [0, 0];
const K: P2 = [0.3, 0.74];
const TIPS: P2[] = [[1.2, 0.08], [0.86, -0.32], [0.44, -0.44]];
const B: P2 = [0.02, -0.22];
const LEAD: P2 = [0.9, 0.78];

const toward = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

function membraneGeo(low: boolean): THREE.BufferGeometry {
  return geo(`bat-membrane-${low}`, () => {
    const s = new THREE.Shape();
    s.moveTo(...S);
    s.lineTo(...K);
    s.quadraticCurveTo(...LEAD, ...(TIPS[0] as P2));
    // scallops hang between the finger tips, pulled in towards the knuckle
    const ends = [...TIPS, B];
    for (let i = 0; i < 3; i++) {
      const a = ends[i] as P2;
      const b = ends[i + 1] as P2;
      const c = toward(toward(a, b, 0.5), K, 0.3);
      s.quadraticCurveTo(c[0], c[1], b[0], b[1]);
    }
    s.lineTo(...S);
    const g = new THREE.ShapeGeometry(s, low ? 6 : 14);
    // let it billow backwards between the struts
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const d = Math.hypot(x - K[0], y - K[1]);
      pos.setZ(i, 0.07 * Math.sin(Math.min(Math.PI, d * 2.6)) * Math.min(1, x * 2.5));
    }
    g.computeVertexNormals();
    return paint(g, '#ffffff');
  });
}

function boneGeo(low: boolean): THREE.BufferGeometry {
  return geo(`bat-bones-${low}`, () => {
    const around = low ? 6 : 10;
    const along = low ? 8 : 14;
    const t3 = (p: P2, z = 0): [number, number, number] => [p[0], p[1], z];
    const lead = Array.from({ length: 7 }, (_, i) => {
      const u = i / 6;
      const a = toward(K, LEAD, u);
      const b = toward(LEAD, TIPS[0] as P2, u);
      return t3(toward(a, b, u));
    });
    const finger = (tip: P2) => [t3(K), t3(toward(toward(K, tip, 0.5), [tip[0], K[1]], 0.08)), t3(tip)];
    const parts = [
      taperedTube([t3(S), t3(toward(S, K, 0.5), 0.02), t3(K)], 0.062, 0.05, around, along),
      taperedTube(lead, 0.05, 0.02, around, along),
      taperedTube(finger(TIPS[1] as P2), 0.036, 0.016, around, along),
      taperedTube(finger(TIPS[2] as P2), 0.036, 0.016, around, along),
      new THREE.SphereGeometry(0.085, around + 4, around).translate(K[0], K[1], 0),
      new THREE.SphereGeometry(0.075, around + 4, around).translate(0, 0, 0),
    ];
    // little claws past each finger tip
    for (const tip of TIPS) {
      const from = tip === TIPS[0] ? LEAD : K;
      const d = new THREE.Vector2(tip[0] - from[0], tip[1] - from[1]).normalize();
      const claw = new THREE.ConeGeometry(0.038, 0.12, around).translate(0, 0.05, 0);
      claw.rotateZ(Math.atan2(d.y, d.x) - Math.PI / 2).translate(tip[0], tip[1], 0);
      parts.push(claw);
    }
    const out = merge(parts.map((p) => p.toNonIndexed()));
    out.deleteAttribute('uv');
    out.computeVertexNormals();
    return out;
  });
}

const membraneMat = (color: string, low: boolean, opacity = 1) =>
  shared(`bat-skin-${color}-${low}-${opacity}`, () => {
    const m = clay({ color, roughness: 0.72, low, sheen: 0.15, transparent: opacity < 1, opacity });
    m.side = THREE.DoubleSide;
    return m;
  });
const boneMat = (color: string, low: boolean) => shared(`bat-bone-${color}-${low}`, () => clay({ color, roughness: 0.55, low }));

export function BatWings({ pose, calm, low, size = 1, membrane = '#86261f', bone = '#d9b68c', lift = 0.3, opacity = 1 }: { pose: React.RefObject<WingPose>; calm?: boolean; low?: boolean; size?: number; membrane?: string; bone?: string; lift?: number; opacity?: number }) {
  const sides = useRef<THREE.Group[]>([]);
  const amp = useRef(0.2);
  useFrame((_, dt) => {
    const P = pose.current;
    if (!P?.f) return;
    const f = P.f;
    const want = f.still ? 0 : calm ? 0.16 : f.fast ? 0.62 : 0.4;
    amp.current = damp(amp.current, want, 4, dt);
    const w = calm ? P.flap * 0.35 : P.flap;
    const a = (f.still ? 0.15 : 0.12) + Math.sin(w) * amp.current;
    // the wings tuck in a little when hit
    const tuck = Math.max(0, 1 - f.hitAge * 2.5) * 0.5;
    sides.current.forEach((g) => {
      if (!g) return;
      g.rotation.z = -0.35 - a + tuck;
      g.rotation.y = -0.42 + Math.cos(w) * amp.current * 0.3;
    });
  });
  return (
    <group position={[0, lift, 0.02]}>
      {[1, -1].map((side, i) => (
        <group key={side} scale={[side * size, size, size]}>
          <group position={[0.3, 0, 0]}>
            <group ref={(g) => { if (g) sides.current[i] = g; }}>
              {/* the wing plane leans back over the body */}
              <group rotation={[0.42, 0, 0]}>
                <mesh geometry={membraneGeo(!!low)} material={membraneMat(membrane, !!low, opacity)} castShadow frustumCulled={false} />
                <mesh geometry={boneGeo(!!low)} material={boneMat(bone, !!low)} castShadow frustumCulled={false} />
              </group>
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------- phoenix

const ARM = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.45, 0.62, 0.04), new THREE.Vector3(1.05, 0.98, 0.08), new THREE.Vector3(1.7, 0.92, 0.1), new THREE.Vector3(2.05, 0.7, 0.1)]);

function featherWingGeo(low: boolean): THREE.BufferGeometry {
  return geo(`feather-wing-${low}`, () => {
    const rows: { n: number; len: number; w: number; colors: [string, string, string]; from: number; down: number; z: number }[] = [
      { n: low ? 6 : 9, len: 0.95, w: 0.24, colors: ['#d9361a', '#f57a22', '#ffc23d'], from: 0.12, down: 0.0, z: 0.06 },
      { n: low ? 5 : 8, len: 0.66, w: 0.21, colors: ['#e0401c', '#f68a26', '#ffd04f'], from: 0.08, down: 0.05, z: 0.02 },
      { n: low ? 4 : 7, len: 0.42, w: 0.17, colors: ['#e64a1e', '#f59a2e', '#ffdb6a'], from: 0.05, down: 0.08, z: -0.02 },
    ];
    const parts: THREE.BufferGeometry[] = [];
    const p = new THREE.Vector3();
    for (const r of rows) {
      const g0 = featherGeo(r.len, r.w, r.colors);
      for (let i = 0; i < r.n; i++) {
        const u = r.from + (i / (r.n - 1)) * (0.98 - r.from);
        ARM.getPointAt(u, p);
        // feathers hang down near the body and fan outwards towards the tip
        const ang = -Math.PI / 2 - 0.35 + u * 1.55;
        const g = g0.clone();
        g.rotateY(Math.PI); // cup faces the front
        g.rotateZ(ang - Math.PI / 2);
        g.translate(p.x, p.y - r.down, p.z + r.z + i * 0.004);
        parts.push(g.index ? g.toNonIndexed() : g);
      }
    }
    const arm = taperedTube(ARM.points.map((v) => [v.x, v.y, v.z] as [number, number, number]), 0.13, 0.05, low ? 8 : 12, low ? 10 : 20);
    parts.push(paint(arm, '#e2471d'));
    for (const q of parts) if (q.attributes.uv) q.deleteAttribute('uv');
    const out = merge(parts);
    out.computeVertexNormals();
    return out;
  });
}

const featherMat = (low: boolean) =>
  shared(`feather-wing-mat-${low}`, () => {
    const m = clay({ vertexColors: true, roughness: 0.55, emissive: '#ff6a10', emissiveIntensity: 0.16, low });
    m.side = THREE.DoubleSide;
    return m;
  });

export function FeatherWings({ pose, calm, low, size = 1, lift = 0.3 }: { pose: React.RefObject<WingPose>; calm?: boolean; low?: boolean; size?: number; lift?: number }) {
  const sides = useRef<THREE.Group[]>([]);
  const amp = useRef(0.2);
  useFrame((_, dt) => {
    const P = pose.current;
    if (!P?.f) return;
    const f = P.f;
    const want = f.still ? 0 : calm ? 0.14 : f.fast ? 0.5 : 0.3;
    amp.current = damp(amp.current, want, 4, dt);
    const w = calm ? P.flap * 0.3 : P.flap * 0.8;
    const a = 0.05 + Math.sin(w) * amp.current;
    sides.current.forEach((g) => {
      if (!g) return;
      g.rotation.z = -a;
      g.rotation.y = -0.2 + Math.cos(w) * amp.current * 0.3;
    });
  });
  return (
    <group position={[0, lift, 0.05]}>
      {[1, -1].map((side, i) => (
        <group key={side} scale={[side * size, size, size]}>
          <group position={[0.3, 0, 0]}>
            <group ref={(g) => { if (g) sides.current[i] = g; }}>
              <group rotation={[0.3, 0, 0]}>
                <mesh geometry={featherWingGeo(!!low)} material={featherMat(!!low)} castShadow frustumCulled={false} />
              </group>
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}
