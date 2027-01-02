/** What the jade dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import type { Kin } from './index.ts';
import { geo, shared, ss } from '../clay.ts';
import { sculptClay } from '../sculpt.ts';
import { jadeCrest, jadeEars, jadePlume, jadeWing } from './jade-leaves.ts';
import { JADE_POSE } from './jade-pose.ts';

const GOLD = '#d9982c';
/** the blocks' seam between back and belly, as in scripts/sculpt/jade-body.mjs */
const SEAM = -0.165;

// ------------------------------------------------------------------ horns
/** The horn on +x: a fat boss on the skull, a groove, then a smooth sweep out and up whose tip curls back in. */
function horn(): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(([[0.2, 0.36, -0.1], [0.34, 0.5, -0.08], [0.52, 0.64, -0.03], [0.65, 0.82, 0.03], [0.68, 1.0, 0.05], [0.63, 1.17, 0.02]] as const).map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const N = 54;
  const M = 18;
  const g = new THREE.TubeGeometry(line, N, 1, M, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  const [gold, pale, deep] = ['#e0a032', '#ffd766', '#a9691c'].map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color];
  const k = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    line.getPointAt(u, c);
    const boss = ss(0.34, 0.31, u);
    let r = 0.152 * (1 - u) ** 0.62 * (1 + 0.16 * boss * Math.sin(Math.PI * Math.min(1, u / 0.34)));
    const ring = [0.33, 0.56].reduce((m, s) => Math.max(m, Math.exp(-(((u - s) / 0.012) ** 2))), 0);
    r *= 1 - 0.09 * ring;
    if (i === N) r = 0.004;
    for (let j = 0; j <= M; j++) {
      const q = i * (M + 1) + j;
      v.fromBufferAttribute(pos, q).sub(c);
      pos.setXYZ(q, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
      k.copy(gold).lerp(pale, 0.75 * ss(0.1, 0.9, v.y * 0.7 - v.x * 0.5)).lerp(deep, Math.max(0.75 * ring, 0.55 * ss(0.1, 0.9, v.x * 0.6 - v.y * 0.6))).lerp(pale, 0.5 * ss(0.8, 1, u));
      col.set([k.r, k.g, k.b], q * 3);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ the body's gold
/** Colours the sculpted cord gold, cut crisply by height, and the plates mint. */
function clad(m: THREE.MeshStandardMaterial): void {
  const own = m.onBeforeCompile;
  if (m instanceof THREE.MeshPhysicalMaterial) m.sheen = 0.1;
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replaceAll('vRegion.r', 'jBelly').replaceAll('vRegion.g', 'jCord')
      .replace('#include <common>', `#include <common>
        #define jCord smoothstep(0.072, 0.06, abs(vClayP.y - ${SEAM.toFixed(3)}))
        #define jBelly smoothstep(${(SEAM + 0.01).toFixed(3)}, ${(SEAM - 0.01).toFixed(3)}, vClayP.y)`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor - 0.12 * vRegion.b, 0.36, jCord);')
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
  hornMaterial: (low) => shared(`jade-horn-${low}`, () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.25 })),
  crest: jadeCrest,
  ears: jadeEars,
  wing: jadeWing,
  plume: jadePlume,
  clad,
  trims: [
    { part: 'chest', material: chestGold, on: (i, _n, posed) => posed && (i === 1 || i === 2) },
    { part: 'ruff', material: (low) => shared(`jade-ruff-${low}`, () => sculptClay({ top: '#14875f', accent: '#2fc08a', under: '#14875f', cavity: '#0b4a36' }, { low, bend: true })), on: (i, n, posed) => i >= n - (posed ? 5 : 6) },
  ],
  pose: JADE_POSE,
};
