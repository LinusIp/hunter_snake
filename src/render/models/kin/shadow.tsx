/** What the shadow dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import type { Kin } from './index.ts';
import { geo, shared } from '../clay.ts';
import { softDot } from '../sprites.ts';
import { arm, feathers, plume, plumeHalo, wingHalo } from './shadow-feathers.ts';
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
/** worn instead of the shared crest and ear fans: both are made here */
const none = () => geo('shadow-none', () => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)));

/** The horn's middle line and thickness in head space, solved from both horns of the card together. */
const HORN: [...V, number][] = [[0.335, 0.4, -0.26, 0.17], [0.374, 0.5, -0.19, 0.165], [0.43, 0.6, -0.071, 0.145], [0.5, 0.67, 0.106, 0.122], [0.557, 0.735, 0.285, 0.102], [0.585, 0.835, 0.44, 0.075], [0.592, 0.945, 0.527, 0.046], [0.6, 1.065, 0.56, 0.01]];
/** where one ring of horn ends and the next one starts, as fractions of its length */
const RINGS = [0.22, 0.375, 0.52, 0.645];
const horn = () => geo('shadow-horn', () => {
  const line = new THREE.CatmullRomCurve3(HORN.map(v), false, 'centripetal');
  const wide = new THREE.CatmullRomCurve3(HORN.map((h, i) => new THREE.Vector3(i, h[3], 0)), false, 'centripetal');
  const ts = Array.from({ length: 33 }, (_, i) => i / 32).filter((t) => RINGS.every((r) => Math.abs(r - t) > 0.018));
  for (const r of RINGS) ts.push(r - 0.016, r - 0.006, r, r + 0.005, r + 0.016);
  ts.sort((a, b) => a - b);
  const M = 18;
  const [P, C, I]: [number[], number[], number[]] = [[], [], []];
  const [dark, body, edge] = ['#17151d', '#34323f', '#5a5768'].map((c) => new THREE.Color(c)) as [THREE.Color, THREE.Color, THREE.Color];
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
    const groove = RINGS.reduce((m, r) => Math.max(m, 1 - Math.abs(r - t) / 0.007), 0);
    const r = wide.getPoint(t).y * ((ringed ? 0.965 + 0.06 * k * k : 1) - 0.1 * groove);
    c.copy(body).lerp(edge, ringed ? 0.55 * k ** 4 : 0).lerp(edge, 0.35 * t).lerp(dark, groove * 0.9 + 0.35 * Math.max(0, 1 - t / 0.16));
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
type Station = [y: number, z: number, half: number];
const BLADE: Station[] = [[0.27, -0.475, 0.004], [0.36, -0.44, 0.052], [0.46, -0.385, 0.115], [0.55, -0.325, 0.165], [0.66, -0.2, 0.165], [0.79, -0.035, 0.112], [0.94, 0.17, 0.002]];
const crest = () => geo('shadow-crest', () => {
  const [P, C]: [number[], number[]] = [[], []];
  const c = new THREE.Color();
  const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, ...hex: [string, string, string]) => {
    P.push(...a.toArray(), ...b.toArray(), ...d.toArray());
    for (const h of hex) C.push(...c.set(h).toArray());
  };
  /** a leaf folded along its middle: stations from root to tip, `at` places (across, up, back, lift) */
  const leaf = (st: Station[], at: (x: number, y: number, z: number, lift: number) => THREE.Vector3, tone: (t: number) => [edge: string, mid: string, ridge: string]) => {
    const rows = st.map(([y, z, w], i) => {
      const t = i / (st.length - 1);
      const rise = Math.min(0.06, w * 0.45) + 0.012;
      return { t, p: [-1, -0.5, 0, 0.5, 1].map((s) => at(s * w, y, z, (1 - Math.abs(s)) * rise + 0.012)), back: [-1, 0, 1].map((s) => at(s * w, y, z, s ? 0 : -Math.min(0.05, w * 0.4) - 0.01)) };
    });
    const col = (t: number, j: number) => { const [e, m, r] = tone(t); return [e, m, r, m, e][j]!; };
    for (let i = 0; i < rows.length - 1; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!];
      for (let j = 0; j < 4; j++) {
        tri(a.p[j]!, b.p[j]!, a.p[j + 1]!, col(a.t, j), col(b.t, j), col(a.t, j + 1));
        tri(a.p[j + 1]!, b.p[j]!, b.p[j + 1]!, col(a.t, j + 1), col(b.t, j), col(b.t, j + 1));
      }
      const [A, B] = [[a.p[0]!, a.back[1]!, a.p[4]!], [b.p[0]!, b.back[1]!, b.p[4]!]];
      for (let j = 0; j < 2; j++) {
        tri(A[j]!, A[j + 1]!, B[j]!, tone(a.t)[0], tone(a.t)[1], tone(b.t)[0]);
        tri(A[j + 1]!, B[j + 1]!, B[j]!, tone(a.t)[1], tone(b.t)[1], tone(b.t)[0]);
      }
    }
  };
  const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), THREE.MathUtils.smoothstep(t, 0, 1)).getHexString()}`;
  const n = new THREE.Vector3(0, 0.5, -0.86); // out of the blade's face
  // the spline through the stations keeps the outline round
  const smooth = (st: Station[], k: number): Station[] => { const s = new THREE.CatmullRomCurve3(st.map(v), false, 'centripetal'); return Array.from({ length: k + 1 }, (_, i) => { const p = s.getPoint(i / k); return [p.x, p.y, Math.max(0.002, p.z)]; }); };
  leaf(smooth(BLADE, 14), (x, y, z, h) => new THREE.Vector3(x, y, z).addScaledVector(n, h), (t) => [mix('#8a2fe8', '#8fa0ff', (t - 0.6) * 3), mix('#b352f4', '#c9d2ff', (t - 0.55) * 2.6), mix('#f3b4ff', '#ffffff', (t - 0.4) * 2)]);
  for (const s of [1, -1]) leaf(smooth([[0.36, -0.42, 0.02], [0.46, -0.3, 0.06], [0.57, -0.15, 0.075], [0.66, 0, 0.05], [0.715, 0.13, 0.002]], 8), (x, y, z, h) => new THREE.Vector3(s * (0.03 + 0.19 * Math.min(1, (y - 0.36) / 0.34)) + x * 0.85, y - s * x * 0.6, z + 0.02).addScaledVector(n, h), (t) => [mix('#6a22d0', '#9a4af0', t), mix('#8a35ea', '#b070ff', t), mix('#a655f4', '#d8a0ff', t)]);
  return mesh(P, C);
});
const crestMat = (low: boolean) => shared(`shadow-crest-${low}`, () => {
  const o = { vertexColors: true, roughness: 0.35, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.34 };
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
    {!low && <mesh geometry={glows('shadow-crest-glow', [[[0.06, 0.8, 0.12], 0.75, '#3a3cff']])} material={glowMat()} frustumCulled={false} />}
  </>
);

/** What hangs in the air on the card: a bright shard behind the cheek, a star below it, one more out front, and sparks. */
const Air = () => null;

export const shadow: Kin = {
  horn,
  hornMaterial: (low) => shared(`shadow-horn-${low}`, () => (low ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.48, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color('#a58cff') }))),
  crest: none,
  ears: none,
  Head,
  Air,
  wing: { feathers, arm, halo: wingHalo },
  plume: { feathers: plume, halo: plumeHalo },
  pose: POSE,
  card: [0.5, 0.19, 0, 1.56, 0, 4.28],
};
