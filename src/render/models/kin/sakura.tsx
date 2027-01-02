/** What the sakura dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import type { Kin } from './index.ts';
import { shared, taperedTube } from '../clay.ts';
import { softDot } from '../sprites.ts';
import { Air, DRIFT } from './sakura-air.tsx';
import { SAKURA_POSE } from './sakura-pose.ts';
import { bloom, bunch, once, PALE, petal, petalClay, PINK, type Petal, type Tint, type V3 } from './sakura-petals.ts';
import { GLOW_AT, sakuraPlume, sakuraWing, WIDE } from './sakura-plumes.ts';

// ------------------------------------------------------------------ the horns
/** up out of the brow, swept far back and turned up at the tip; placed from both horns in the picture */
const HORN: V3[] = [[0.3, 0.38, -0.02], [0.38, 0.506, 0.11], [0.46, 0.565, 0.24], [0.545, 0.625, 0.466], [0.6, 0.713, 0.685], [0.625, 0.86, 0.835], [0.625, 1.01, 0.94]];
const THICK = [0.15, 0.165, 0.163, 0.143, 0.108, 0.07, 0.024];
const horn = () => once('horn', () => {
  const [N, M] = [44, 16];
  const g = taperedTube(HORN, 1, 1, M, N);
  const line = new THREE.CatmullRomCurve3(HORN.map((v) => new THREE.Vector3(...v)));
  const wide = new THREE.SplineCurve(THICK.map((r, i) => new THREE.Vector2(i, r)));
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  const C: number[] = [];
  const [pale, rose, deep, tip] = ['#ffc9dc', '#e46c97', '#b5386b', '#d5447c'].map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  const col = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    line.getPointAt(u, c);
    const t = line.getUtoTmapping(u, 0);
    // soft swellings, closer together and fainter towards the tip
    const ring = Math.abs(Math.sin(Math.PI * 6.2 * u ** 0.85)) ** 0.7;
    const r = (i === N ? 0.002 : Math.sqrt(Math.min(1, (1 - u) * 22)) * wide.getPoint(t).y) * (0.95 + 0.085 * ring * (1 - u));
    for (let j = 0; j <= M; j++) {
      const k = i * (M + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r);
      const up = v.y / r;
      pos.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z);
      col.copy(rose).lerp(pale, THREE.MathUtils.smoothstep(up, 0.15, 0.65)).lerp(deep, (1 - THREE.MathUtils.smoothstep(up, -0.8, 0.1)) * 0.6);
      col.lerp(tip, THREE.MathUtils.smoothstep(u, 0.5, 0.85) * 0.85).multiplyScalar(1 - 0.34 * (1 - ring) * (1 - 0.5 * u));
      C.push(col.r, col.g, col.b);
    }
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
});
const hornMaterial = (low: boolean) => shared(`sakura-horn-${low}`, () => (low ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, sheen: 0.2, sheenColor: new THREE.Color('#ffd9e4'), specularIntensity: 0.7 })));

// ------------------------------------------------------------------ the crest, the blossoms and the leaf at each horn's foot
const WHITE: Tint = { run: [[0, '#eceae4'], [0.5, '#dfe2da'], [1, '#f6f2ef']], rim: '#fdfbf8', rib: -0.12 };
const GREY: Tint = { run: [[0, '#c9cfc2'], [0.5, '#d9ded4'], [1, '#f1eeea']], rim: '#f8f6f2', rib: -0.1 };
const LEAF: Tint = { run: [[0, '#dd5a88'], [0.45, '#f48fb2'], [1, '#ffc4d8']], rim: '#ffe2ec' };
const BACK: Tint = { run: [[0, '#cf4a7a'], [0.5, '#e2749c'], [1, '#f6a6c2']], rim: '#f9bfd2' };
const CUFF: Tint = { run: [[0, '#b83a68'], [0.5, '#d9588a'], [1, '#ec82aa']], rim: '#f2a0c0', rib: 0.25 };
const FOLD: Tint = { run: [[0, '#d4568a'], [0.5, '#ea74a4'], [1, '#ffa6cc']], rim: '#ffc0da' };
const flip = ([x, y, z]: V3): V3 => [-x, y, z];
const both = (...list: Petal[]): Petal[] => list.flatMap((p) => [p, { ...p, line: p.line.map(flip), face: flip(p.face) }]);
const CREST: Petal[] = [
  { line: [[0, 0.335, -0.488], [0, 0.46, -0.385], [0, 0.63, -0.19], [0, 0.765, 0.0]], half: [0, 0.115, 0.125, 0], face: [0, 0.6, -0.8], tint: WHITE, thick: 0.035, cup: -0.35, rows: 14 },
  ...both(
    { line: [[0.008, 0.345, -0.468], [0.095, 0.46, -0.345], [0.165, 0.56, -0.215], [0.205, 0.645, -0.09]], half: [0, 0.1, 0.085, 0], face: [0.45, 0.6, -0.6], tint: GREY, cup: -0.2, rows: 12 },
    { line: [[0.13, 0.4, -0.24], [0.22, 0.56, -0.03], [0.258, 0.695, 0.14], [0.262, 0.785, 0.345]], half: [0.08, 0.135, 0.11, 0], face: [0.7, 0.6, -0.3], tint: LEAF, rows: 12 },
    // behind, out of the picture's sight: they close the crest from the back
    { line: [[0.09, 0.4, 0.06], [0.16, 0.55, 0.24], [0.2, 0.68, 0.42], [0.2, 0.76, 0.58]], half: [0.05, 0.11, 0.09, 0], face: [0.5, 0.7, 0.2], tint: BACK },
  ),
  { line: [[0, 0.44, -0.1], [0, 0.64, 0.06], [0, 0.83, 0.26], [0, 0.985, 0.44]], half: [0.1, 0.155, 0.125, 0], face: [0, 0.7, -0.6], tint: LEAF, rows: 12 },
  { line: [[0, 0.34, 0.12], [0, 0.54, 0.23], [0, 0.7, 0.38], [0, 0.82, 0.56]], half: [0.07, 0.13, 0.11, 0], face: [0, 0.5, 0.8], tint: BACK },
];
/** a leaf folded round the foot of each horn, pointing in along the brow */
const FEET = both(
  { line: [[0.57, 0.38, 0.08], [0.5, 0.44, -0.09], [0.37, 0.475, -0.18], [0.225, 0.462, -0.255]], half: [0.05, 0.1, 0.085, 0], face: [0.55, 0.55, -0.6], tint: CUFF, cup: -0.25, thick: 0.03 },
  { line: [[0.55, 0.42, 0.02], [0.51, 0.57, -0.06], [0.4, 0.56, -0.14], [0.245, 0.47, -0.24]], half: [0.07, 0.14, 0.08, 0], face: [0.35, 0.45, -0.8], tint: FOLD, cup: -0.2 },
);
const dressing = () => once('dressing', () => bunch([
  ...[...CREST, ...FEET].map(petal),
  // the near side, as the picture shows it: a big blossom for an ear, another half hidden under it
  bloom([0.714, 0.298, 0.03], [0.75, 0.15, -0.6], 0.29, 1.15),
  bloom([0.44, -0.01, 0.2], [0.7, -0.1, -0.6], 0.31, 0.1, PINK, 9),
  // the far side: two at the foot of the horn, and the ear's own
  bloom([-0.54, 0.56, 0.1], [-0.45, 0.35, -0.8], 0.25, 0.2),
  bloom([-0.3, 0.63, -0.1], [-0.1, 0.4, -0.9], 0.17, 0.7, PALE, 9),
  bloom([-0.6, 0.18, 0.1], [-0.85, 0, -0.4], 0.26, 0.5),
]));

function Head({ low }: { low: boolean }) {
  return <mesh geometry={dressing()} material={petalClay(low)} castShadow receiveShadow />;
}

/** the light round the shining petal at each wing's tip */
const shine = () => shared('sakura-shine', () => new THREE.SpriteMaterial({ map: softDot(), color: '#ff6fae', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));

export const sakura: Kin = {
  horn,
  hornMaterial,
  own: { wing: sakuraWing, plume: sakuraPlume, material: petalClay, shine: { at: GLOW_AT, size: 0.5 * WIDE, material: shine } },
  Head,
  Air,
  pose: { ...SAKURA_POSE, embers: DRIFT, hung: SAKURA_POSE.hung!.map(([at, turn]) => [at, turn, 1 / WIDE]) },
};
