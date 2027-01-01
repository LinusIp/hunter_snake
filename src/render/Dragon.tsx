/**
 * The flagship dragon's own parts: bent, scalloped wings with the fingers inside the membrane, a dorsal plate and
 * belly for every segment, and swept horns. Still blocky underneath; these sit on the shared bevelled cubes.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SnakeFrame } from './Snake.tsx';

export const DRAGON = { horn: '#ecd3a0', belly: '#e0aa62', plate: '#5e130f', groove: '#7a1913', membrane: '#8e3216', finger: '#bd2c1f' } as const;

// ---------------------------------------------------------------- per-segment armour

function painted(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  const n = (out.attributes.position as THREE.BufferAttribute).count;
  const c = new THREE.Color(color);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return out;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const key of ['position', 'normal', 'color']) {
    const all = parts.map((p) => (p.attributes[key] as THREE.BufferAttribute).array as Float32Array);
    const arr = new Float32Array(all.reduce((n, a) => n + a.length, 0));
    let o = 0;
    for (const a of all) {
      arr.set(a, o);
      o += a.length;
    }
    out.setAttribute(key, new THREE.BufferAttribute(arr, 3));
  }
  return out;
}

/** One dorsal plate in its groove, and the belly: vertex-coloured, so it is a single instanced mesh. */
export function dragonArmour(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // a shark-fin profile, leaning back (x = backwards along the body, y = up)
  s.moveTo(-0.36, 0);
  s.quadraticCurveTo(-0.08, 0.16, 0.16, 0.5);
  s.quadraticCurveTo(0.24, 0.56, 0.27, 0.46);
  s.quadraticCurveTo(0.24, 0.2, 0.36, 0);
  s.closePath();
  const fin = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 });
  fin.translate(0, 0, -0.05).rotateY(-Math.PI / 2).translate(0, 0.43, 0);
  const groove = new RoundedBoxGeometry(0.36, 0.08, 0.86, 2, 0.035).translate(0, 0.44, 0);
  const belly = new RoundedBoxGeometry(0.93, 0.26, 0.8, 2, 0.08).translate(0, -0.34, 0);
  return merge([painted(fin, DRAGON.plate), painted(groove, DRAGON.groove), painted(belly, DRAGON.belly)]);
}

// ---------------------------------------------------------------- horns

/** A tube that follows the points and narrows to a tip. */
export function taperedTube(points: [number, number, number][], r0: number, r1: number, around = 10): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const along = 14;
  const g = new THREE.TubeGeometry(curve, along, 1, around, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    curve.getPointAt(i / along, c);
    const r = r0 + (r1 - r0) * Math.pow(i / along, 1.3);
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- wings

type P2 = [number, number]; // x = outwards, z = backwards
const SPAN = 1.72;
const ROOT: P2 = [0, -0.22];
const WRIST: P2 = [0.74, -0.5];
const TIPS: P2[] = [[SPAN, 0.02], [1.38, 0.66], [0.8, 0.98]];
const REAR: P2 = [0, 0.56];
const quad = (a: P2, c: P2, b: P2, t: number): P2 => [0, 1].map((k) => (1 - t) ** 2 * a[k]! + 2 * t * (1 - t) * c[k]! + t * t * b[k]!) as P2;

/** Front edge: shoulder, wrist, tip. */
const front = (u: number): P2 => (u < 0.42 ? quad(ROOT, [0.34, -0.52], WRIST, u / 0.42) : quad(WRIST, [1.3, -0.52], TIPS[0]!, (u - 0.42) / 0.58));
/** Back edge: scallops hung between the finger tips. */
const back = (u: number): P2 => {
  const pts: P2[] = [REAR, TIPS[2]!, TIPS[1]!, TIPS[0]!];
  const k = Math.min(2, Math.floor(u * 3));
  const a = pts[k]!;
  const b = pts[k + 1]!;
  const mid: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // pull each scallop in towards the wrist
  const c: P2 = [mid[0] + (WRIST[0] - mid[0]) * 0.42, mid[1] + (WRIST[1] - mid[1]) * 0.42];
  return quad(a, c, b, u * 3 - k);
};

/** Flat rest positions as (x, lift, z); the frame loop bends them along the span. */
interface Flat { geo: THREE.BufferGeometry; rest: Float32Array }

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
  const line = (f: (t: number) => P2, r0: number, r1: number) =>
    taperedTube(Array.from({ length: 9 }, (_, i) => { const p = f(i / 8); return [p[0], 0.02, p[1]] as [number, number, number]; }), r0, r1, 7);
  const to = (tip: P2) => (t: number): P2 => quad(WRIST, [(WRIST[0] + tip[0]) / 2 + 0.06, (WRIST[1] + tip[1]) / 2 - 0.02], tip, t * 0.96);
  const parts = [line((t) => front(t * 0.42), 0.085, 0.06), line((t) => front(0.42 + t * 0.57), 0.06, 0.018), line(to(TIPS[1]!), 0.048, 0.014), line(to(TIPS[2]!), 0.048, 0.014)];
  const flat = parts.map((p) => (p.toNonIndexed().attributes.position as THREE.BufferAttribute).array as Float32Array);
  const rest = new Float32Array(flat.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of flat) {
    rest.set(a, o);
    o += a.length;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(rest.slice(), 3));
  return { geo, rest };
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
  }
  pos.needsUpdate = true;
  w.geo.computeVertexNormals();
}

interface WingPose { flap: number; f: SnakeFrame | null }

export function DragonWings({ pose, calm }: { pose: React.RefObject<WingPose>; calm?: boolean }) {
  const parts = useMemo(() => ({ skin: membrane(), bone: fingers() }), []);
  const mats = useMemo(() => ({
    skin: new THREE.MeshStandardMaterial({ color: DRAGON.membrane, roughness: 0.7, side: THREE.DoubleSide, emissive: '#7a1c08', emissiveIntensity: 0.25 }),
    bone: new THREE.MeshStandardMaterial({ color: DRAGON.finger, roughness: 0.55 }),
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
    const a = 0.62 + Math.sin(w) * amp.current;
    const b = -0.85 + Math.sin(w - 1) * amp.current * 1.1;
    bend(parts.skin, a, b);
    bend(parts.bone, a, b);
  });
  return (
    <group position={[0, 0.3, 0.05]}>
      {[1, -1].map((side) => (
        <group key={side} scale={[side, 1, 1]}>
          <group position={[0.36, 0, 0]} rotation={[0.1, -0.3, 0]}>
            <mesh geometry={parts.skin.geo} material={mats.skin} castShadow frustumCulled={false} />
            <mesh geometry={parts.bone.geo} material={mats.bone} castShadow frustumCulled={false} />
          </group>
        </group>
      ))}
    </group>
  );
}
