/** What the sakura dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import type { Kin } from './index.ts';
import { shared, taperedTube } from '../clay.ts';
import { SAKURA_POSE } from './sakura-pose.ts';
import { bloom, bunch, once, PALE, petal, petalClay, PINK, type Petal, type Tint, type V3 } from './sakura-petals.ts';
import { sakuraPlume, sakuraWing } from './sakura-plumes.ts';

// ------------------------------------------------------------------ the horns
/** up out of the brow, swept far back and turned up at the tip; placed from both horns in the picture */
const HORN: V3[] = [[0.3, 0.38, -0.02], [0.38, 0.506, 0.11], [0.46, 0.565, 0.24], [0.545, 0.625, 0.466], [0.6, 0.713, 0.685], [0.625, 0.86, 0.835], [0.625, 1.01, 0.94]];
const THICK = [0.14, 0.148, 0.145, 0.128, 0.098, 0.058, 0.006];
const horn = () => once('horn', () => {
  const [N, M] = [44, 16];
  const g = taperedTube(HORN, 1, 1, M, N);
  const line = new THREE.CatmullRomCurve3(HORN.map((v) => new THREE.Vector3(...v)));
  const wide = new THREE.SplineCurve(THICK.map((r, i) => new THREE.Vector2(i, r)));
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  const C: number[] = [];
  const [pale, rose, deep, tip] = ['#ffd3da', '#e8849c', '#d65f80', '#dd5d82'].map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  const col = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    line.getPointAt(u, c);
    const t = line.getUtoTmapping(u, 0);
    // soft swellings, closer together and fainter towards the tip
    const ring = Math.abs(Math.sin(Math.PI * 5.2 * u ** 0.85)) ** 1.4;
    const r = Math.max(0.004, wide.getPoint(t).y) * (0.955 + 0.07 * ring * (1 - u));
    for (let j = 0; j <= M; j++) {
      const k = i * (M + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r);
      const up = v.y / r;
      pos.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z);
      col.copy(rose).lerp(pale, THREE.MathUtils.smoothstep(up, -0.1, 0.5)).lerp(deep, (1 - THREE.MathUtils.smoothstep(up, -0.9, -0.2)) * 0.5);
      col.lerp(tip, THREE.MathUtils.smoothstep(u, 0.5, 0.85) * 0.85).multiplyScalar(0.86 + 0.14 * ring);
      C.push(col.r, col.g, col.b);
    }
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
});
const hornMaterial = (low: boolean) => shared(`sakura-horn-${low}`, () => (low ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, sheen: 0.2, sheenColor: new THREE.Color('#ffd9e4'), specularIntensity: 0.7 })));

// ------------------------------------------------------------------ the crest, the blossoms and the leaf at each horn's foot
const WHITE: Tint = { run: [[0, '#e6e2da'], [0.4, '#efece6'], [1, '#fffaf8']], rim: '#ffffff', rib: -0.06 };
const LEAF: Tint = { run: [[0, '#dd5a88'], [0.45, '#f48fb2'], [1, '#ffc4d8']], rim: '#ffe2ec' };
const BACK: Tint = { run: [[0, '#cf4a7a'], [0.5, '#e2749c'], [1, '#f6a6c2']], rim: '#f9bfd2' };
const CUFF: Tint = { run: [[0, '#c94a72'], [0.5, '#ee83ab'], [1, '#ffaecb']], rim: '#ffc3d8', rib: 0.25 };
const flip = ([x, y, z]: V3): V3 => [-x, y, z];
const both = (...list: Petal[]): Petal[] => list.flatMap((p) => [p, { ...p, line: p.line.map(flip), face: flip(p.face) }]);
const CREST: Petal[] = [
  { line: [[0, 0.325, -0.445], [0, 0.48, -0.325], [0, 0.68, -0.12], [0, 0.86, 0.04]], half: [0, 0.1, 0.125, 0], face: [0, 0.6, -0.8], tint: WHITE, thick: 0.035, cup: -0.35, rows: 14 },
  ...both(
    { line: [[0.012, 0.34, -0.42], [0.085, 0.49, -0.28], [0.16, 0.62, -0.1], [0.2, 0.72, 0.06]], half: [0, 0.095, 0.09, 0], face: [0.45, 0.6, -0.6], tint: WHITE, cup: -0.2, rows: 12 },
    { line: [[0.1, 0.43, -0.26], [0.2, 0.58, 0], [0.25, 0.69, 0.18], [0.262, 0.785, 0.345]], half: [0.05, 0.1, 0.085, 0], face: [0.7, 0.6, -0.3], tint: LEAF, rows: 12 },
    // behind, out of the picture's sight: they close the crest from the back
    { line: [[0.09, 0.4, 0.06], [0.16, 0.55, 0.24], [0.2, 0.68, 0.42], [0.2, 0.76, 0.58]], half: [0.05, 0.11, 0.09, 0], face: [0.5, 0.7, 0.2], tint: BACK },
  ),
  { line: [[0, 0.44, -0.1], [0, 0.64, 0.06], [0, 0.83, 0.26], [0, 0.985, 0.44]], half: [0.1, 0.155, 0.125, 0], face: [0, 0.7, -0.6], tint: LEAF, rows: 12 },
  { line: [[0, 0.36, 0.14], [0, 0.54, 0.32], [0, 0.62, 0.5], [0, 0.63, 0.66]], half: [0.06, 0.12, 0.1, 0], face: [0, 0.8, 0.5], tint: BACK },
];
/** a leaf folded round the foot of each horn, pointing in along the brow */
const FEET = both(
  { line: [[0.53, 0.46, 0.13], [0.45, 0.5, -0.03], [0.34, 0.49, -0.14], [0.225, 0.465, -0.23]], half: [0.05, 0.12, 0.09, 0], face: [0.45, 0.75, -0.5], tint: CUFF, cup: -0.5, thick: 0.03 },
  { line: [[0.44, 0.52, 0.12], [0.4, 0.66, 0.0], [0.33, 0.66, -0.1], [0.25, 0.56, -0.2]], half: [0.05, 0.1, 0.09, 0], face: [0.3, 0.5, -0.8], tint: LEAF, cup: -0.2 },
);
const dressing = () => once('dressing', () => bunch([
  ...[...CREST, ...FEET].map(petal),
  // the near side, as the picture shows it: a big blossom for an ear, another half hidden under it
  bloom([0.69, 0.3, 0.02], [0.75, 0.15, -0.6], 0.3, 0.3),
  bloom([0.56, 0.02, 0.14], [0.85, -0.25, -0.1], 0.24, 0.9, PINK, 6),
  // the far side: two at the foot of the horn, and the ear's own
  bloom([-0.54, 0.56, 0.1], [-0.45, 0.35, -0.8], 0.25, 0.2),
  bloom([-0.3, 0.63, -0.1], [-0.1, 0.4, -0.9], 0.17, 0.7, PALE, 6),
  bloom([-0.6, 0.18, 0.1], [-0.85, 0, -0.4], 0.26, 0.5),
]));

function Head({ low }: { low: boolean }) {
  return <mesh geometry={dressing()} material={petalClay(low)} castShadow receiveShadow />;
}

export const sakura: Kin = {
  horn,
  hornMaterial,
  own: { wing: sakuraWing, plume: sakuraPlume, material: petalClay },
  Head,
  pose: SAKURA_POSE,
};
