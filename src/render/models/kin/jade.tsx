/** What the jade dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import type { Kin, View } from './index.ts';
import { Both } from './Both.tsx';
import { geo, merge, paint, shared, ss } from '../clay.ts';
import { keeping, sculptClay } from '../sculpt.ts';
import { jadeArm, jadeCrest, jadeEars, jadePlume, jadeWing, onHead } from './jade-leaves.ts';
import { JadeAir } from './jade-around.tsx';
import { CARD, JADE_POSE } from './jade-pose.ts';

const GOLD = '#d0b048';

// ------------------------------------------------------------------ horns
/** The horn on +x, each station where both of the card's horns cross in head space, and its radius: a boss like a cup on the skull, a groove, then a thick sweep out and up. */
const HORN: [number, number, number, number][] = [
  [0.374, 0.394, -0.166, 0.142], [0.392, 0.43, -0.129, 0.142], [0.433, 0.5, -0.027, 0.157], [0.468, 0.566, 0.093, 0.122], [0.534, 0.59, 0.284, 0.123],
  [0.571, 0.633, 0.437, 0.117], [0.591, 0.729, 0.573, 0.1], [0.594, 0.885, 0.651, 0.062], [0.594, 0.97, 0.668, 0.036], [0.594, 1.03, 0.675, 0.012],
];
function horn(low: boolean): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(HORN.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
  const last = HORN.length - 1;
  const all = [0, 0.05, 0.2, 0.45, 0.7, 1, 1.35, 1.7, 2, 2.3, 2.6, 2.8, 2.88, 2.95, 3.02, 3.1, 3.22, 3.5, 3.8, 4.1, 4.4, 4.7, 4.86, 4.94, 5.02, 5.15, 5.4, 5.7, 6, 6.3, 6.6, 7, 7.35, 7.7, 8, 8.35, 8.7, 8.9, 9];
  const ks = low ? all.filter((_, i) => i % 2 === 0) : all;
  const near = (k: number, at: number, w: number) => Math.exp(-(((k - at) / w) ** 2));
  const M = low ? 9 : 20;
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const [gold, pale, deep, jadeish] = ['#9a5a0c', '#ffc94c', '#5e2e08', '#0b7a48'].map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  const c = new THREE.Color();
  const [p, t, u, v, n] = Array.from({ length: 5 }, () => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  ks.forEach((k, i) => {
    line.getPoint(k / last, p);
    line.getTangent(k / last, t);
    u.set(0, 1, 0).addScaledVector(t, -t.y).addScaledVector(v.set(0, 0, -1).addScaledVector(t, t.z), Math.max(0, t.y)).normalize();
    v.crossVectors(t, u);
    const q = Math.min(last - 1, Math.floor(k));
    const groove = near(k, 3.02, 0.08);
    const notch = near(k, 4.98, 0.06);
    let r = THREE.MathUtils.lerp(HORN[q]![3], HORN[q + 1]![3], k - q) * (1 - 0.13 * groove - 0.05 * notch + 0.05 * near(k, 2.78, 0.16) + 0.03 * near(k, 3.25, 0.12));
    if (k < 1) r *= Math.sqrt(1 - (1 - k) ** 2) + 0.01;
    if (k > 8.5) r *= Math.sqrt(1 - ((k - 8.5) / 0.5) ** 2) + 0.01;
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      n.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      P.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r);
      // two planes: lit above and in front, umber below; the far one's inner side mirrors the jade beside it
      c.copy(gold).lerp(pale, ss(0.3, 0.42, n.y * 0.75 - n.z * 0.5 - n.x * 0.25)).lerp(deep, 0.6 * ss(0.15, 0.8, n.x * 0.3 - n.y * 0.85 + n.z * 0.3));
      c.lerp(jadeish, ss(0.7, 0.8, -n.x) * ss(3.3, 3.9, k) * ss(8.6, 7.6, k));
      c.lerp(deep, Math.max(0.8 * groove, 0.35 * notch)).lerp(pale, 0.5 * near(k, 2.72, 0.16) + 0.4 * ss(8, 9, k));
      C.push(c.r, c.g, c.b);
      if (i && j) I.push((i - 1) * (M + 1) + j - 1, (i - 1) * (M + 1) + j, i * (M + 1) + j - 1, (i - 1) * (M + 1) + j, i * (M + 1) + j, i * (M + 1) + j - 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  smooth(g, ks.length, M + 1);
  // the gold bead under the ear
  const bead = paint(new THREE.SphereGeometry(0.045, 10, 8).scale(0.85, 1.15, 0.8).translate(...onHead(74.6, 85.6, 'z', 0.25).toArray()), '#94782a').toNonIndexed();
  return merge([g.toNonIndexed(), bead]);
}
/** normals of a closed tube of rows, without a seam where its ends meet */
function smooth(g: THREE.BufferGeometry, rows: number, m: number): void {
  g.computeVertexNormals();
  const N = g.attributes.normal as THREE.BufferAttribute;
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < rows; i++) {
    a.fromBufferAttribute(N, i * m).add(b.fromBufferAttribute(N, i * m + m - 1)).normalize();
    for (const j of [0, m - 1]) N.setXYZ(i * m + j, a.x, a.y, a.z);
  }
}

// ------------------------------------------------------------------ the body's gold
/** Glazes the body: gold cords, mint plates turning olive at the throat, edges that catch the light and dark joints. */
function clad(m: THREE.MeshStandardMaterial): void {
  const own = m.onBeforeCompile;
  if (m instanceof THREE.MeshPhysicalMaterial) {
    m.sheen = 0;
    m.specularIntensity = 0.28;
    m.clearcoat = 0.12;
    m.clearcoatRoughness = 0.28;
  }
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vThroat;\nvarying float vNape;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNape = clamp(2.0 - float(gl_InstanceID) - position.z, 0.0, 1.0);\nvThroat = clamp(5.0 - 2.0 * (float(gl_InstanceID) + position.z), 0.0, 1.0) * (gl_InstanceID < 2 ? 1.0 : 0.75) + (gl_InstanceID > 4 ? 0.5 : 0.0);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vThroat; varying float vNape;`)
      .replace('vec3 clayC = mix(mix(cTop, cAccent, vRegion.b), cUnder, vRegion.r)', `vec3 clayC = mix(cTop * (1.0 - 0.3 * vNape), mix(cUnder, vec3(0.17, 0.2, 0.05), vThroat), vRegion.r);
        clayC = mix(clayC, clayC * vec3(1.5, 1.3, 1.2) + 0.01, vRegion.b * (1.0 - vRegion.g))`)
      .replace('diffuseColor.rgb *= clayC;', 'clayC *= mix(0.25, 1.0, smoothstep(0.05, 0.7, occ));\ndiffuseColor.rgb *= clayC;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.4, 0.34, vRegion.g);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.35, vRegion.g);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float jRim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
        totalEmissiveRadiance += clayC * jRim * 0.3 * occ;`);
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-jade`;
}
/** Both chest ornaments lie in one mesh; the first block that wears it shows the collar, the second the other. */
function chestGold(low: boolean): THREE.Material {
  return shared(`jade-chest-${low}`, () => {
    const m = sculptClay({ top: GOLD, accent: GOLD, under: '#7fdc9a', cavity: '#8a5a18' }, { low, bend: true, roughness: 0.36, metalness: 0.2, sheen: 0 });
    const own = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      own.call(m, s, r);
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif (int(region.b + 0.5) != gl_InstanceID) transformed *= 0.0;');
    };
    const key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => `${key}-chest`;
    return m;
  });
}

/** The tail's leaves pale towards the plume: the blocks that wear them are counted from the first one. */
const tailLeaves = (low: boolean): THREE.Material => shared(`jade-ruff-${low}`, () => {
  const m = sculptClay({ top: '#067a55', accent: '#25b88a', under: '#14875f', cavity: '#86702a' }, { low, bend: true, sheen: 0, roughness: 0.75 });
  const own = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPale;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPale = smoothstep(2.9, 5.0, float(gl_InstanceID) + position.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPale;').replace('clayC = mix(clayC, cCavity, vRegion.g);', 'clayC = mix(mix(clayC, vec3(0.4, 0.62, 0.24), vPale), cCavity, vRegion.g);');
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-tail`;
  return m;
});

const hornMat = (low: boolean) => shared(`jade-horn-${low}`, () => keeping(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25 })));
const leafMat = (low: boolean) => shared(`jade-leaf-${low}`, () => keeping(new THREE[low ? 'MeshStandardMaterial' : 'MeshPhysicalMaterial']({ vertexColors: true, roughness: 0.5, ...(low ? {} : { specularIntensity: 0.3 }) })));
/** horns, crest and ear leaves */
const Head = ({ low, play }: View) => (
  <>
    <Both><mesh geometry={geo(`jade-horn-${low}`, () => horn(low))} material={hornMat(low)} castShadow receiveShadow /></Both>
    <mesh geometry={jadeCrest(low, play)} material={leafMat(low)} castShadow receiveShadow />
    <mesh geometry={jadeEars(low)} material={leafMat(low)} castShadow receiveShadow />
  </>
);

export const jade: Kin = {
  Head,
  feathers: { wing: jadeWing, arm: jadeArm, plume: jadePlume },
  finish: (clay, m) => { if (clay === 'body') clad(m); },
  trims: [
    { part: 'chest', material: chestGold, on: (i, _n, play) => !play && (i === 3 || i === 4) },
    { part: 'ruff', material: tailLeaves, on: (i, n, play) => i >= n - (play ? 6 : 5) },
  ],
  pose: JADE_POSE,
  card: CARD,
  Air: JadeAir,
};
