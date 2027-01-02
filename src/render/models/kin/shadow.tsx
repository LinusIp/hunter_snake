/** What the shadow dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Kin } from './index.ts';
import { geo, shared } from '../clay.ts';
import { softDot } from '../sprites.ts';
import { arm, feathers, plume, plumeHalo, wingHalo } from './shadow-feathers.ts';
import { coilGeo, coilMat } from './shadow-coil.ts';
import { POSE } from './shadow-pose.ts';

type V = [number, number, number];
const v = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);
const mesh = (P: number[], C: number[], I?: number[]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  if (I) g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
/** in place of the shared crest and ear fans: the crest has a material of its own (Head), the ears are in the head's sculpt */
const none = () => geo('shadow-none', () => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)));

/** The horn's middle line and thickness in head space, solved from both horns of the card together. */
const HORN: [...V, number][] = [[0.285, 0.31, -0.12, 0.15], [0.335, 0.42, -0.16, 0.17], [0.382, 0.51, -0.145, 0.165], [0.43, 0.6, -0.071, 0.145], [0.5, 0.67, 0.106, 0.122], [0.557, 0.735, 0.285, 0.102], [0.585, 0.835, 0.44, 0.075], [0.592, 0.945, 0.527, 0.046], [0.6, 1.065, 0.56, 0.01]];
/** where one ring of horn ends and the next one starts, as fractions of its length */
const RINGS = [0.3, 0.43, 0.56, 0.68];
const DEEP = [1, 1, 0.6, 0.35];
const horn = () => geo('shadow-horn', () => {
  const line = new THREE.CatmullRomCurve3(HORN.map(v), false, 'centripetal');
  const wide = new THREE.CatmullRomCurve3(HORN.map((h, i) => new THREE.Vector3(i, h[3], 0)), false, 'centripetal');
  const ts = Array.from({ length: 33 }, (_, i) => i / 32).filter((t) => RINGS.every((r) => Math.abs(r - t) > 0.018));
  for (const r of RINGS) ts.push(r - 0.016, r - 0.006, r, r + 0.005, r + 0.016);
  ts.sort((a, b) => a - b);
  const M = 18;
  const [P, C, I]: [number[], number[], number[]] = [[], [], []];
  const [dark, body, edge] = ['#121018', '#262636', '#5a5874'].map((c) => new THREE.Color(c)) as [THREE.Color, THREE.Color, THREE.Color];
  const c = new THREE.Color();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  const t3 = new THREE.Vector3();
  ts.forEach((t, i) => {
    const p = line.getPoint(t);
    line.getTangent(t, t3);
    side.set(0, 0, 1).cross(t3).normalize();
    up.crossVectors(t3, side);
    // each ring flares a little to its end, then the next starts from a groove
    const next = RINGS.find((r) => r >= t) ?? 1;
    const last = [...RINGS].reverse().find((r) => r < t) ?? 0;
    const k = (t - last) / (next - last);
    const ringed = t < RINGS[3]! + 0.02;
    const groove = RINGS.reduce((m, r, j) => Math.max(m, DEEP[j]! * (1 - Math.abs(r - t) / 0.007)), 0);
    const r = wide.getPoint(t).y * ((ringed ? 0.98 + 0.03 * k * k : 1) - 0.07 * groove);
    c.copy(body).lerp(edge, ringed ? 0.55 * k ** 4 : 0).lerp(edge, 0.12 * t).lerp(dark, groove * 0.9 + 0.35 * Math.max(0, 1 - t / 0.16));
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      const q = p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
      P.push(q.x, q.y, q.z);
      C.push(c.r, c.g, c.b);
      if (i < ts.length - 1 && j < M) { const b = i * (M + 1) + j; I.push(b, b + 1, b + M + 1, b + 1, b + M + 2, b + M + 1); }
    }
  });
  return mesh(P, C, I);
});

/** The crest: a pleated flame of glass-like clay, its ridge bright, its tip blue-white, and a smaller leaf each side. */
type Station = [...V, half: number];
const BLADE: Station[] = [[0, 0.265, -0.515, 0.004], [0, 0.36, -0.47, 0.05], [0, 0.46, -0.4, 0.115], [0, 0.55, -0.325, 0.16], [0, 0.66, -0.2, 0.158], [0, 0.79, -0.035, 0.1], [0, 0.94, 0.17, 0.002]];
const LOBE: Station[] = [[0.1, 0.36, -0.33, 0.03], [0.125, 0.46, -0.22, 0.08], [0.155, 0.56, -0.1, 0.085], [0.185, 0.645, 0.01, 0.055], [0.21, 0.715, 0.14, 0.002]];
type Tone = (t: number) => [edge: string, mid: string, ridge: string];
const crest = () => geo('shadow-crest', () => {
  const [P, C, I]: [number[], number[], number[]] = [[], [], []];
  const c = new THREE.Color();
  /** a leaf folded along its middle, its face towards `n` */
  const leaf = (st: Station[], steps: number, n: THREE.Vector3, tone: Tone) => {
    const line = new THREE.CatmullRomCurve3(st.map(v), false, 'centripetal');
    const half = new THREE.CatmullRomCurve3(st.map((k, i) => new THREE.Vector3(i, k[3], 0)), false, 'centripetal');
    const rows = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const p = line.getPoint(t);
      const w = Math.max(0.002, half.getPoint(t).y);
      const across = line.getTangent(t).cross(n).normalize();
      const at = (s: number, lift: number) => p.clone().addScaledVector(across, s * w).addScaledVector(n, lift);
      const rise = Math.min(0.06, w * 0.45) + 0.012;
      return { t, p: [-1, -0.5, 0, 0.5, 1].map((s) => at(s, (1 - Math.abs(s)) * rise + 0.012)), back: at(0, -Math.min(0.05, w * 0.4) - 0.01) };
    });
    // one strip to a pleat: smooth along it, a crease between it and the next
    const strip = (at: (r: (typeof rows)[number]) => THREE.Vector3, to: (r: (typeof rows)[number]) => THREE.Vector3, ca: number, cb: number) => {
      const base = P.length / 3;
      rows.forEach((r, i) => {
        P.push(...at(r).toArray(), ...to(r).toArray());
        for (const k of [ca, cb]) C.push(...c.set(tone(r.t)[k]!).toArray());
        if (i < steps) { const q = base + i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
      });
    };
    for (let j = 0; j < 4; j++) strip((r) => r.p[j]!, (r) => r.p[j + 1]!, 2 - Math.abs(j - 2), 2 - Math.abs(j - 1));
    strip((r) => r.p[4]!, (r) => r.back, 0, 1);
    strip((r) => r.back, (r) => r.p[0]!, 1, 0);
  };
  const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), THREE.MathUtils.smoothstep(t, 0, 1)).getHexString()}`;
  leaf(BLADE, 14, new THREE.Vector3(0, 0.5, -0.86), (t) => [mix('#6c10d0', '#6f86ff', (t - 0.74) * 3.9), mix('#9426ea', '#a8b8ff', (t - 0.72) * 3.6), mix('#e88af8', '#eceaff', (t - 0.68) * 3.2)]);
  for (const s of [1, -1]) leaf(LOBE.map(([x, y, z, w]): Station => [x * s, y, z, w]), 9, new THREE.Vector3(0.42 * s, 0.5, -0.76), (t) => [mix('#4a10b8', '#6c2ce0', t), mix('#6418d6', '#8444f0', t), mix('#8430e8', '#b070fa', t)]);
  return mesh(P, C, I);
});
const crestMat = (low: boolean) => shared(`shadow-crest-${low}`, () => {
  const o = { vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.22 };
  const m = low ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  // it glows in its own colours
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); };
  return m;
});

/** Soft lights that always face the eye: each a middle, a size and a colour. */
const glows = (key: string, list: [at: V, size: number, color: string][]) => geo(key, () => {
  const g = new THREE.BufferGeometry();
  const c = new THREE.Color();
  const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(([p]) => corner.flatMap(() => p)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(list.flatMap(() => corner.flatMap(([x, y]) => [x! / 2 + 0.5, y! / 2 + 0.5])), 2));
  g.setAttribute('size', new THREE.Float32BufferAttribute(list.flatMap(([, s]) => corner.map(() => s)), 1));
  g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap(([, , h]) => corner.flatMap(() => c.set(h).toArray())), 3));
  g.setIndex(list.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + i * 4)));
  return g;
});
const glowMat = () => shared('shadow-glow', () => {
  const m = new THREE.MeshBasicMaterial({ map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float size;').replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);\nmvPosition.xy += (uv - 0.5) * size;\ngl_Position = projectionMatrix * mvPosition;');
  };
  return m;
});

const Head = ({ low }: { low: boolean }) => (
  <>
    <mesh geometry={crest()} material={crestMat(low)} castShadow />
    {!low && <mesh geometry={glows('shadow-crest-glow', [[[0.08, 0.78, 0.14], 0.9, '#131366']])} material={glowMat()} frustumCulled={false} />}
  </>
);

/** What hangs in the air on the card: a bright shard behind the cheek, a star below it, one more out front, and sparks.
 *  [middle, half length, half width, lean (radians, as the card sees it), heart and rim colours] */
const SHARDS: [at: V, long: number, wide: number, lean: number, heart: string, rim: string][] = [
  [[0.444, 2.218, 0.793], 0.27, 0.09, 0.42, '#ffffff', '#c9b6ff'],
  [[0.011, 1.728, 0.449], 0.15, 0.1, 0.3, '#ffffff', '#a99cff'], [[0.04, 1.77, 0.47], 0.11, 0.07, -1.0, '#f4eeff', '#9c86ff'],
  [[-1.124, 0.864, -1.115], 0.14, 0.1, -0.7, '#f2b4ff', '#9a3cf0'], [[-1.18, 0.9, -1.14], 0.12, 0.07, 0.3, '#e49cff', '#8a30e0'], [[-1.06, 0.82, -1.08], 0.08, 0.05, 1.2, '#d884ff', '#7a28d0'],
  [[1.323, 0.264, 1.135], 0.035, 0.018, -0.9, '#ffb0e8', '#d060d0'], [[-0.844, 0.58, -1.024], 0.04, 0.016, -1, '#ff9ce0', '#c050c8'],
];
const shards = () => geo('shadow-shards', () => {
  const [P, C]: [number[], number[]] = [[], []];
  const c = new THREE.Color();
  const right = new THREE.Vector3(-0.878, 0, -0.479); // the card's right and up, in the pose's space
  const up = new THREE.Vector3(-0.091, 0.982, 0.166);
  const out = right.clone().cross(up);
  for (const [at, long, wide, lean, heart, rim] of SHARDS) {
    const axis = up.clone().multiplyScalar(Math.cos(lean)).addScaledVector(right, -Math.sin(lean));
    const side = axis.clone().cross(out);
    const ring = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return v(at).addScaledVector(side, Math.cos(a) * wide).addScaledVector(out, Math.sin(a) * wide).addScaledVector(axis, long * (i % 2 ? 0.3 : -0.15)); });
    for (const end of [1, -1]) for (let i = 0; i < 5; i++) {
      const [a, b] = [ring[i]!, ring[(i + 1) % 5]!];
      const tip = v(at).addScaledVector(axis, long * end);
      P.push(...tip.toArray(), ...(end > 0 ? [a, b] : [b, a]).flatMap((q) => q.toArray()));
      const face = new THREE.Color(heart).lerp(new THREE.Color(rim), [0, 0.5, 0.15, 0.7, 0.3][i]!);
      for (const k of [0.45, 0, 0]) C.push(...c.copy(face).lerp(new THREE.Color(rim), k).toArray());
    }
  }
  return mesh(P, C);
});
const Air = ({ low }: { low: boolean }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.03; });
  return (
    <group ref={ref}>
      <mesh geometry={shards()} material={shared('shadow-shard', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide }))} />
      {!low && <mesh geometry={glows('shadow-air', [[[0.444, 2.218, 0.793], 1.0, '#5a40e8'], [[0.01, 1.74, 0.45], 0.8, '#4c3ce0'], [[-1.12, 0.86, -1.11], 0.55, '#48169a'], [[1.323, 0.264, 1.135], 0.16, '#5a2498'], [[-0.844, 0.58, -1.024], 0.16, '#5a2498']])} material={glowMat()} frustumCulled={false} />}
    </group>
  );
};

const Body = ({ low }: { low: boolean }) => <mesh geometry={coilGeo()} material={coilMat(low)} castShadow receiveShadow />;

export const shadow: Kin = {
  horn,
  hornMaterial: (low) => shared(`shadow-horn-${low}`, () => (low ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, sheen: 0.7, sheenRoughness: 0.4, sheenColor: new THREE.Color('#8a5cff') }))),
  crest: none,
  ears: none,
  Head,
  Body,
  Air,
  wing: { feathers, arm, halo: wingHalo },
  plume: { feathers: plume, halo: plumeHalo },
  pose: POSE,
  card: [0.5, 0.19, 0, 1.56, 0, 4.28],
};
