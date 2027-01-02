/** What the sakura dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import type { Kin } from './index.ts';
import { shared, taperedTube } from '../clay.ts';
import { softDot } from '../sprites.ts';
import { Air, DRIFT } from './sakura-air.tsx';
import { SAKURA_POSE } from './sakura-pose.ts';
import { bloom, bunch, once, DEEP, PALE, petal, petalClay, type Petal, type Tint, type V3 } from './sakura-petals.ts';
import { GLOW_AT, sakuraPlume, sakuraWing, WIDE } from './sakura-plumes.ts';

// ------------------------------------------------------------------ the horns
/** up out of the brow, swept far back and turned up at the tip; placed from both horns in the picture */
const HORN: V3[] = [[0.3, 0.38, -0.02], [0.38, 0.506, 0.11], [0.46, 0.565, 0.24], [0.545, 0.625, 0.466], [0.6, 0.713, 0.685], [0.625, 0.86, 0.835], [0.625, 1.01, 0.94]];
const THICK = [0.12, 0.16, 0.163, 0.143, 0.108, 0.07, 0.024];
const horn = () => once('horn', () => {
  const [N, M] = [44, 16];
  const g = taperedTube(HORN, 1, 1, M, N);
  const line = new THREE.CatmullRomCurve3(HORN.map((v) => new THREE.Vector3(...v)));
  const wide = new THREE.SplineCurve(THICK.map((r, i) => new THREE.Vector2(i, r)));
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  const C: number[] = [];
  const [pale, rose, deep, tip, moss] = ['#ffd0da', '#dc649a', '#b5386b', '#e0609a', '#9a7a3a'].map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color, THREE.Color];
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
      col.copy(rose).lerp(pale, THREE.MathUtils.smoothstep(up, 0.02, 0.45)).lerp(deep, (1 - THREE.MathUtils.smoothstep(up, -0.8, 0.1)) * 0.6);
      // a touch of moss under the foot; the inner side lies in shade
      col.lerp(moss, THREE.MathUtils.smoothstep(-up, -0.15, 0.3) * (1 - THREE.MathUtils.smoothstep(Math.abs(u - 0.16), 0.02, 0.07)) * 0.85);
      col.lerp(tip, THREE.MathUtils.smoothstep(u, 0.5, 0.85) * 0.85).lerp(deep, THREE.MathUtils.smoothstep(-v.x / r, -0.3, 0.6) * 0.8).multiplyScalar(1 - 0.34 * (1 - ring) * (1 - 0.5 * u));
      C.push(col.r, col.g, col.b);
    }
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
});
const hornMaterial = (low: boolean) => shared(`sakura-horn-${low}`, () => (low ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, sheen: 0.2, sheenColor: new THREE.Color('#ffd9e4'), specularIntensity: 0.7 })));

// ------------------------------------------------------------------ the crest, the blossoms and the leaf at each horn's foot
const WHITE: Tint = { run: [[0, '#e6e6de'], [0.5, '#e2e5de'], [1, '#f4f2f0']], rim: '#f6f6f4', rib: -0.12, streak: 0.06 };
const GREY: Tint = { run: [[0, '#b9c2b2'], [0.45, '#c6cfc2'], [1, '#eeece8']], rim: '#eef0ea', rib: -0.2, streak: 0.16 };
const LEAF: Tint = { run: [[0, '#dd5a88'], [0.45, '#f48fb2'], [1, '#ffc4d8']], rim: '#ffe2ec' };
const BACK: Tint = { run: [[0, '#cf4a7a'], [0.5, '#e2749c'], [1, '#f6a6c2']], rim: '#f9bfd2' };
const CUFF: Tint = { run: [[0, '#b0345e'], [0.5, '#cf4874'], [1, '#e46a94']], rim: '#e67ea2', rib: 0.25 };
const FOLD: Tint = { run: [[0, '#e26a9c'], [0.45, '#ff9cc6'], [1, '#ffc6de']], rim: '#ffd6e8' };
const flip = ([x, y, z]: V3): V3 => [-x, y, z];
const both = (...list: Petal[]): Petal[] => list.flatMap((p) => [p, { ...p, line: p.line.map(flip), face: flip(p.face) }]);
const CREST: Petal[] = [
  // the white leaves: one to each side, meeting in a ridge, and a wide one behind
  { line: [[0, 0.335, -0.485], [0, 0.52, -0.3], [0, 0.71, -0.1], [0, 0.87, 0.04]], half: [0, 0.1, 0.125, 0], face: [0, 0.6, -0.8], tint: WHITE, cup: -0.2, rows: 10 },
  ...both(
    { line: [[0, 0.335, -0.485], [0.08, 0.475, -0.335], [0.11, 0.64, -0.21], [0.075, 0.84, -0.075]], half: [0, 0.1, 0.115, 0], face: [0.4, 0.45, -0.78], tint: GREY, cup: -0.3, rows: 11 },
    { line: [[0.13, 0.42, -0.28], [0.19, 0.57, -0.07], [0.245, 0.69, 0.11], [0.28, 0.785, 0.3]], half: [0.05, 0.1, 0.095, 0.035], blunt: 0.85, face: [0.6, 0.45, -0.65], tint: LEAF, rows: 10 },
    // behind, out of the picture's sight: they close the crest from the back
    { line: [[0.09, 0.4, 0.06], [0.16, 0.55, 0.24], [0.19, 0.64, 0.42], [0.19, 0.68, 0.58]], half: [0.05, 0.11, 0.09, 0], face: [0.5, 0.7, 0.2], tint: BACK },
  ),
  { line: [[0, 0.46, -0.06], [0, 0.66, 0.09], [0, 0.83, 0.26], [0, 0.98, 0.43]], half: [0.08, 0.125, 0.115, 0], face: [0.15, 0.6, -0.7], tint: LEAF, rows: 10 },
  { line: [[0, 0.34, 0.12], [0, 0.54, 0.23], [0, 0.7, 0.38], [0, 0.82, 0.56]], half: [0.07, 0.13, 0.11, 0], face: [0, 0.5, 0.8], tint: BACK },
];
/** two leaves laid over the foot of each horn, pointing in along the brow: a deep one below, a bright one above */
const FEET = both(
  { line: [[0.5, 0.39, 0.1], [0.46, 0.44, -0.06], [0.34, 0.475, -0.19], [0.215, 0.452, -0.27]], half: [0.05, 0.085, 0.07, 0], face: [0.5, 0.35, -0.75], tint: CUFF, cup: -0.25, thick: 0.03 },
  { line: [[0.43, 0.71, -0.03], [0.435, 0.655, -0.13], [0.37, 0.575, -0.215], [0.225, 0.452, -0.295]], half: [0.05, 0.1, 0.09, 0], face: [0.5, 0.4, -0.75], tint: FOLD, cup: -0.35, thick: 0.035 },
);
const dressing = () => once('dressing', () => bunch([
  ...[...CREST, ...FEET].map(petal),
  // the near side, as the picture shows it: a big blossom for an ear, another half hidden under it
  bloom([0.668, 0.272, 0.13], [0.77, 0.15, -0.57], 0.27, 1.15),
  bloom([0.37, -0.09, 0.36], [0.75, -0.15, -0.5], 0.3, 0.75, DEEP, 7),
  // the far side: two at the foot of the horn, and the ear's own
  bloom([-0.43, 0.58, -0.15], [-0.15, 0.25, -0.9], 0.235, 0.35),
  bloom([-0.42, 0.665, 0.12], [-0.1, 0.4, -0.9], 0.18, 0.7, PALE, 7),
  bloom([-0.55, 0.18, 0.1], [-0.85, 0, -0.4], 0.26, 0.5),
]));

function Head({ low }: { low: boolean }) {
  return <mesh geometry={dressing()} material={petalClay(low)} castShadow receiveShadow />;
}

/** the light round the shining petal at each wing's tip */
const shine = () => shared('sakura-shine', () => new THREE.SpriteMaterial({ map: softDot(), color: '#ff6fae', transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));

/** The card's light falls from above: under cheek, chin and neck the cream goes to a dusky rose, and the pink deepens. */
const dusk = (m: THREE.MeshStandardMaterial, body: boolean) => {
  const own = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float skyward = dot(normal, viewMatrix[1].xyz); float creamy = smoothstep(0.3, 0.7, diffuseColor.g);
      diffuseColor.rgb *= mix(mix(vec3(0.72, 0.6, 0.68), vec3(0.7, 0.5, 0.58), creamy), vec3(1.0), smoothstep(-0.6, 0.55, skyward));
      ${body ? 'diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0, 1.6, 1.45), smoothstep(0.25, 0.9, skyward) * (1.0 - creamy)); // the back pales towards the sky' : 'diffuseColor.rgb *= mix(vec3(0.84, 0.72, 0.76), vec3(1.0), smoothstep(-0.95, 0.0, normal.x)); // and the key light stands on the right'}`);
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-dusk-${body}`;
};

export const sakura: Kin = {
  horn,
  hornMaterial,
  own: { wing: sakuraWing, plume: sakuraPlume, material: petalClay, clay: dusk, shine: { at: GLOW_AT, size: 0.5 * WIDE, material: shine } },
  Head,
  Air,
  pose: { ...SAKURA_POSE, embers: DRIFT, hung: SAKURA_POSE.hung!.map(([at, turn]) => [at, turn, 1 / WIDE]) },
};
