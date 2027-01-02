/** What the jade dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import type { Kin } from './index.ts';
import { geo, merge, paint, shared, ss } from '../clay.ts';
import { sculptClay } from '../sculpt.ts';
import { jadeCrest, jadeEars, jadePlume, jadeWing, onHead } from './jade-leaves.ts';
import { JadeAround } from './jade-around.tsx';
import { JADE_POSE } from './jade-pose.ts';

const GOLD = '#c19c3a';
/** the blocks' seam between back and belly, as in scripts/sculpt/jade-body.mjs */
const SEAM = -0.2;

// ------------------------------------------------------------------ horns
/** The horn on +x: a fat boss on the skull, a groove, then a smooth sweep out and up whose tip curls back in. */
function horn(): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(([[0.27, 0.34, -0.2], [0.35, 0.44, -0.12], [0.42, 0.52, -0.01], [0.49, 0.59, 0.11], [0.565, 0.67, 0.28], [0.61, 0.76, 0.48], [0.615, 0.88, 0.64], [0.59, 1.04, 0.7]] as const).map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const N = 44;
  const RINGS = [14, 25]; // the rows pressed in as grooves
  const M = 16;
  const g = new THREE.TubeGeometry(line, N, 1, M, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  const [gold, pale, deep] = ['#b87a26', '#ffd96e', '#6e3c10'].map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color];
  const k = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    line.getPointAt(u, c);
    const boss = i < RINGS[0]! ? 1 : 0;
    let r = 0.15 * (1 - u) ** 0.54 * (1 + 0.16 * boss * Math.sin((Math.PI * i) / RINGS[0]!));
    const ring = RINGS.includes(i) ? 1 : 0;
    r *= 1 - 0.1 * ring + (RINGS.includes(i - 1) || RINGS.includes(i + 1) ? 0.03 : 0);
    if (i === N) r = 0.004;
    for (let j = 0; j <= M; j++) {
      const q = i * (M + 1) + j;
      v.fromBufferAttribute(pos, q).sub(c);
      pos.setXYZ(q, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
      k.copy(gold).lerp(pale, 0.85 * ss(0.25, 0.55, v.y * 0.75 - v.x * 0.5 - v.z * 0.25)).lerp(deep, Math.max(0.85 * ring, 0.8 * ss(-0.15, 0.75, v.x * 0.45 - v.y * 0.75 + v.z * 0.2))).lerp(pale, 0.5 * ss(0.8, 1, u));
      col.set([k.r, k.g, k.b], q * 3);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  // the small gold bead under the ear
  const bead = paint(new THREE.SphereGeometry(0.042, 10, 8).scale(0.9, 1.15, 0.8).translate(...onHead(75.5, 84, 'z', 0.25).toArray()), '#c8962e');
  return merge([g, bead]);
}

// ------------------------------------------------------------------ the body's gold
/** Colours the sculpted cord gold, cut crisply by height, and the plates mint. */
function clad(m: THREE.MeshStandardMaterial): void {
  const own = m.onBeforeCompile;
  if (m instanceof THREE.MeshPhysicalMaterial) {
    m.sheen = 0;
    m.specularIntensity = 0.45;
  }
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    // the throat is olive, and turns to mint down the chest
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vThroat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvThroat = clamp(1.75 - 0.5 * (float(gl_InstanceID) + position.z), 0.0, 1.0);');
    s.fragmentShader = s.fragmentShader.replaceAll('vRegion.r', 'jBelly').replaceAll('vRegion.g', 'jCord')
      .replace('#include <common>', `#include <common>
        varying float vThroat;
        #define jCord smoothstep(0.085, 0.073, abs(vClayP.y - ${SEAM.toFixed(3)}))
        #define jBelly smoothstep(${(SEAM + 0.01).toFixed(3)}, ${(SEAM - 0.01).toFixed(3)}, vClayP.y)`)
      .replace('vec3 clayC = mix(mix(cTop, cAccent, vRegion.b), cUnder, jBelly)', 'vec3 clayC = mix(mix(cTop, cAccent, vRegion.b), mix(cUnder, vec3(0.17, 0.235, 0.06), vThroat), jBelly);\nclayC *= mix(1.0, 0.3, smoothstep(0.42, 0.485, abs(vClayP.z)))')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.42, 0.36, jCord);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.3, jCord);');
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

export const jade: Kin = {
  horn: () => geo('jade-horn', horn),
  hornMaterial: (low) => shared(`jade-horn-${low}`, () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.4 })),
  crest: jadeCrest,
  ears: jadeEars,
  wing: jadeWing,
  plume: jadePlume,
  Around: JadeAround,
  clad,
  trims: [
    { part: 'chest', material: chestGold, on: (i, _n, posed) => posed && (i === 3 || i === 4) },
    { part: 'ruff', material: (low) => shared(`jade-ruff-${low}`, () => sculptClay({ top: '#0f8a62', accent: '#3fd6a4', under: '#14875f', cavity: '#0b4a36' }, { low, bend: true })), on: (i, n, posed) => i >= n - (posed ? 5 : 6) },
  ],
  pose: JADE_POSE,
};
