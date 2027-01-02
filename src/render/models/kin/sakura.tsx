/** What the sakura dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import type { Kin, View } from './index.ts';
import { gilt } from './gilt.ts';
import { shared, taperedTube } from '../clay.ts';
import { leafClay, mane } from '../plumage.ts';
import { keeping } from '../sculpt.ts';
import { softDot } from '../sprites.ts';
import { Air, DRIFT } from './sakura-air.tsx';
import { CARD, SAKURA_POSE } from './sakura-pose.ts';
import { bloom, bunch, once, DEEP, PALE, PINK, petal, petalClay, petals, type Petal, type Tint, type V3 } from './sakura-petals.ts';
import { GLOW_AT, sakuraPlume, sakuraWing, WIDE } from './sakura-plumes.ts';

// ------------------------------------------------------------------ the horns
/** up out of the brow, swept far back and turned up at the tip; placed from both horns in the picture */
const HORN: V3[] = [[0.3, 0.38, -0.02], [0.38, 0.506, 0.11], [0.46, 0.565, 0.24], [0.545, 0.625, 0.466], [0.6, 0.713, 0.685], [0.625, 0.86, 0.835], [0.625, 1.01, 0.94]];
const THICK = [0.12, 0.16, 0.163, 0.143, 0.108, 0.07, 0.024];
const horn = (low: boolean) => once(`horn-${low}`, () => {
  const [N, M] = low ? [20, 8] : [60, 24];
  const g = taperedTube(HORN, 1, 1, M, N);
  const line = new THREE.CatmullRomCurve3(HORN.map((v) => new THREE.Vector3(...v)));
  const wide = new THREE.SplineCurve(THICK.map((r, i) => new THREE.Vector2(i, r)));
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  const C: number[] = [];
  const [pale, rose, deep, tip, moss, dusk] = ['#ffd2de', '#c65a84', '#a83a66', '#ec6a92', '#86642e', '#8f5466'].map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  const col = new THREE.Color();
  const S = THREE.MathUtils.smoothstep;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    line.getPointAt(u, c);
    const t = line.getUtoTmapping(u, 0);
    // soft swellings, closer together and fainter towards the tip, that show most along its upper edge
    const ring = Math.abs(Math.sin(Math.PI * 6.2 * u ** 0.85)) ** 0.7;
    const r0 = (i === N ? 0.002 : Math.sqrt(Math.min(1, (1 - u) * 22)) * wide.getPoint(t).y);
    for (let j = 0; j <= M; j++) {
      const k = i * (M + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c);
      // the light comes from above, and from within where the horn stands up
      const lit = v.y * 0.8 - v.x * 0.42 - v.z * 0.42;
      const r = r0 * (0.95 + (0.07 + 0.09 * S(lit, 0, 0.8)) * ring * (1 - u));
      v.multiplyScalar(r);
      pos.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z);
      // a pale band along the top, its edge scalloped ring by ring, over a deep rose flank that goes brown in the middle
      const edge = 0.34 - 0.26 * (ring - 0.5) * (1 - u) + 0.26 * S(u, 0.55, 0.8);
      col.copy(rose).lerp(dusk, Math.exp(-(((u - 0.4) / 0.17) ** 2)) * 0.85).lerp(deep, (1 - S(lit, -0.9, -0.1)) * 0.7);
      col.lerp(tip, S(u, 0.5, 0.72)).lerp(moss, S(-lit, 0.0, 0.3) * (1 - S(Math.abs(u - 0.15), 0.02, 0.07)) * 0.85);
      col.lerp(pale, S(lit, edge - 0.14, edge + 0.16)).multiplyScalar(1 - 0.24 * (1 - ring) * (1 - u));
      C.push(col.r, col.g, col.b);
    }
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
});
const SHADE = '#a8527c';
/** `far`: on its card the far horn stands in the shade */
const hornMaterial = (low: boolean, far = false) => shared(`sakura-horn-${low}-${far}`, () => keeping(low ? new THREE.MeshStandardMaterial({ vertexColors: true, color: far ? SHADE : '#ffffff', roughness: 0.45 }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, color: far ? SHADE : '#ffffff', roughness: 0.42, sheen: 0.2, sheenColor: new THREE.Color('#ffd9e4'), specularIntensity: 0.7 })));

// ------------------------------------------------------------------ the crest, the blossoms and the leaf at each horn's foot
const WHITE: Tint = { run: [[0, '#dfe2da'], [0.5, '#eef0ea'], [1, '#ffffff']], rim: '#ffffff', rib: 0.1, streak: 0.12 };
const PALER: Tint = { run: [[0, '#b9c2b6'], [0.45, '#d6dcd3'], [1, '#fbf8f8']], rim: '#fbfaf8', rib: 0.16, streak: 0.16 };
const GREY: Tint = { run: [[0, '#a9b3a6'], [0.45, '#c2cbc0'], [1, '#f2efee']], rim: '#f6f5f2', rib: 0.2, streak: 0.2 };
const LEAF: Tint = { run: [[0, '#d9557f'], [0.35, '#ec7ea6'], [0.75, '#f9a9c8'], [1, '#ffdbe8']], rim: '#fff0f5', rib: 0.1 };
const BACK: Tint = { run: [[0, '#cf4a7a'], [0.5, '#e2749c'], [1, '#f6a6c2']], rim: '#f9bfd2' };
const CUFF: Tint = { run: [[0, '#a82c56'], [0.5, '#d04a76'], [1, '#e66a94']], rim: '#e06a92', rib: 0.2 };
const FOLD: Tint = { run: [[0, '#f7b4cf'], [0.4, '#ff9ecb'], [0.8, '#fb82b2'], [1, '#f07aa6']], rim: '#ffc4dc', rib: 0.16 };
const flip = ([x, y, z]: V3): V3 => [-x, y, z];
const both = (...list: Petal[]): Petal[] => list.flatMap((p) => [p, { ...p, line: p.line.map(flip), face: flip(p.face) }]);
/** the white leaves fan out of one point on the brow; pink ones stand behind them */
const CREST: Petal[] = [
  { line: [[0.03, 0.35, -0.475], [0.12, 0.48, -0.38], [0.19, 0.56, -0.305], [0.25, 0.628, -0.235]], half: [0, 0.08, 0.085, 0], face: [0.3, 0.5, -0.8], tint: GREY, cup: -0.06, rows: 12 },
  { line: [[0.02, 0.347, -0.465], [0.075, 0.5, -0.365], [0.11, 0.625, -0.27], [0.125, 0.745, -0.17]], half: [0, 0.088, 0.092, 0], face: [0.3, 0.5, -0.8], tint: PALER, cup: -0.08, rows: 12 },
  { line: [[0, 0.345, -0.455], [0, 0.52, -0.35], [-0.003, 0.7, -0.24], [0, 0.86, -0.145]], half: [0, 0.075, 0.085, 0], face: [0.3, 0.5, -0.8], tint: WHITE, cup: -0.12, rows: 12 },
  // the far side's, which the ridge half hides
  { line: [[-0.01, 0.345, -0.45], [-0.055, 0.5, -0.345], [-0.095, 0.63, -0.25], [-0.12, 0.735, -0.16]], half: [0, 0.08, 0.085, 0], face: [0.3, 0.5, -0.8], tint: WHITE, cup: -0.08, rows: 12 },
  ...both({ line: [[0.1, 0.475, -0.23], [0.18, 0.58, -0.14], [0.262, 0.67, -0.03], [0.369, 0.789, 0.12]], half: [0.07, 0.105, 0.105, 0], face: [0.5, 0.5, -0.7], tint: LEAF, rows: 12 }),
  { line: [[0.01, 0.5, -0.05], [0.01, 0.675, 0.105], [0.03, 0.812, 0.25], [0.05, 0.973, 0.34]], half: [0.07, 0.11, 0.105, 0], face: [0.35, 0.55, -0.72], tint: LEAF, rows: 12 },
];
/** two leaves laid over the foot of each horn, pointing in along the brow: a deep one below, a bright one above */
const FEET = both(
  { line: [[0.55, 0.375, 0.02], [0.475, 0.455, -0.1], [0.381, 0.487, -0.18], [0.27, 0.472, -0.21]], half: [0.045, 0.085, 0.07, 0], face: [0.5, 0.35, -0.75], tint: CUFF, cup: -0.25, thick: 0.03, rows: 12 },
  { line: [[0.469, 0.712, -0.05], [0.47, 0.627, -0.12], [0.395, 0.55, -0.2], [0.278, 0.479, -0.235]], half: [0.045, 0.085, 0.07, 0], face: [0.5, 0.4, -0.75], tint: FOLD, cup: -0.6, thick: 0.035, rows: 12 },
);
/** In play the camera looks along its back: there the crest lies down over the crown, tips to the nape, and hides nothing of the way ahead. */
const LYING: Petal[] = [
  { line: [[0, 0.36, -0.46], [0, 0.45, -0.3], [0, 0.5, -0.1], [0, 0.505, 0.1]], half: [0, 0.1, 0.1, 0], face: [0, 1, -0.2], tint: WHITE, cup: -0.2 },
  ...both(
    { line: [[0.02, 0.36, -0.45], [0.1, 0.44, -0.3], [0.16, 0.475, -0.12], [0.18, 0.48, 0.06]], half: [0, 0.09, 0.1, 0], face: [0.3, 1, -0.2], tint: GREY, cup: -0.2 },
    { line: [[0.14, 0.42, -0.2], [0.24, 0.47, 0.0], [0.29, 0.475, 0.2], [0.28, 0.43, 0.4]], half: [0.05, 0.12, 0.11, 0], face: [0.4, 1, 0], tint: LEAF },
  ),
  { line: [[0, 0.43, -0.1], [0, 0.5, 0.1], [0, 0.51, 0.32], [0, 0.44, 0.54]], half: [0.08, 0.15, 0.14, 0], face: [0, 1, 0.1], tint: LEAF },
  ...both({ line: [[0.1, 0.4, 0.14], [0.17, 0.43, 0.3], [0.2, 0.38, 0.47], [0.2, 0.26, 0.6]], half: [0.07, 0.12, 0.11, 0], face: [0.3, 1, 0.4], tint: BACK }),
];
const dressing = (low: boolean, play: boolean) => once(`dressing-${low}-${play}`, () => bunch([
  ...[...(play ? LYING : CREST), ...FEET].map((p) => petal(p, low)),
  // the near side, as the picture shows it: a big blossom for an ear, another half hidden under it
  bloom([0.668, 0.272, 0.13], [0.77, 0.15, -0.57], 0.27, 1.15, PINK, 9, low),
  bloom([0.37, -0.09, 0.36], [0.75, -0.15, -0.5], 0.3, 0.75, DEEP, 7, low),
  // the far side: the ear's own, seen aslant, and a small pale one at the foot of the horn
  bloom([-0.35, 0.571, -0.15], [-0.5, 0.25, -0.8], 0.25, 0.2, PINK, 9, low),
  bloom([-0.365, 0.72, 0.09], [-0.1, 0.35, -0.9], 0.18, 0.9, PALE, 7, low),
  ...(play ? [bloom([-0.55, 0.18, 0.1], [-0.85, 0, -0.4], 0.26, 0.5, PINK, 9, low)] : []), // (the card does not show it)
]));

/** petals down the back of its head, which only the player sees */
const maneMat = (low: boolean) => shared(`sakura-mane-${low}`, () => leafClay(['#ffe2ee', '#ee7aa8', '#f7a6c6'], 0.12, low));
const Head = ({ low, play }: View) => (
  <>
    {[1, -1].map((s) => (
      <group key={s} scale={[s, 1, 1]} position={[play || s > 0 ? 0 : -0.04, 0, 0]} rotation={[0, 0, play || s > 0 ? 0 : -0.03]}>
        <mesh geometry={horn(low)} material={hornMaterial(low, !play && s < 0)} castShadow receiveShadow />
      </group>
    ))}
    <mesh geometry={dressing(low, play)} material={petals(low)} castShadow receiveShadow />
    {play && <mesh geometry={mane(true, low, true)} material={maneMat(low)} castShadow receiveShadow />}
  </>
);

/** the light round the shining petal at each wing's tip */
const shine = () => new THREE.SpriteMaterial({ map: softDot(), color: '#ff3f86', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });

/** The card's light falls from above: under cheek, chin and neck the cream goes to a dusky rose, and the pink deepens. */
const dusk = (m: THREE.MeshStandardMaterial, body: boolean) => {
  const own = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float skyward = dot(normal, viewMatrix[1].xyz); float creamy = smoothstep(0.3, 0.7, diffuseColor.g);
      diffuseColor.rgb *= mix(vec3(1.03, 1.0, 1.07), vec3(1.0, 1.0, ${body ? '0.985' : '1.01'}), creamy) * mix(mix(vec3(0.74, 0.62, 0.7), vec3(0.76, 0.58, 0.68), creamy), vec3(1.0), smoothstep(-0.6, 0.55, skyward));
      ${body ? 'diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0, 1.35, 1.25), smoothstep(0.25, 0.9, skyward) * (1.0 - creamy)); // the back pales towards the sky' : 'diffuseColor.rgb *= mix(vec3(0.9, 0.82, 0.86), vec3(1.0), smoothstep(-0.95, 0.0, normal.x)); // and the key light stands on the right'}`)
      // a pale pink light runs round every outline
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(0.62, 0.34, 0.45) * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0) * (0.35 + 0.65 * smoothstep(-0.4, 0.6, skyward)) * smoothstep(0.5, 0.95, vRegion.a);`);
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-dusk-${body}`;
};

/** The body's own shading: no dust on its plain belly, a soft crease instead of a line of light, and the head's shade on the throat. */
function throat(m: THREE.MeshStandardMaterial): void {
  const own = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUnder; varying float vCurl; varying float vCoral; varying float vAlong;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n// on its card the last blocks are one smooth curl, with a coral light on its end\nfloat nth = float(gl_InstanceID) * step(0.001, dot(abs(bend.xy), vec2(1.0))); vCurl = smoothstep(7.5, 8.5, nth); vCoral = smoothstep(8.6, 9.6, nth); vAlong = nth + position.z;\nvUnder = clamp(1.35 - 0.32 * (float(gl_InstanceID) + position.z), 0.0, 1.0);');
    s.fragmentShader = s.fragmentShader.replace('float fine = ', 'float fine = 0.0 * ')
      .replace('smoothstep(-0.160, -0.170, vClayP.y)', 'smoothstep(-0.148, -0.188, vClayP.y)')
      .replace('(smoothstep(0.03, 0.0, abs(vClayP.y + 0.165)) * 0.8)', '(smoothstep(0.03, 0.0, abs(vClayP.y + 0.165)) * 0.35)')
      .replace('abs(vClayP.y + 0.165)) * 0.85', 'abs(vClayP.y + 0.165)) * 0.0')
      .replace('#include <common>', '#include <common>\nvarying float vUnder; varying float vCurl; varying float vCoral; varying float vAlong;')
      .replaceAll('gBelly', '(gBelly * (1.0 - vCoral))').replaceAll('#define (gBelly * (1.0 - vCoral))', '#define gBelly')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\ndiffuseColor.rgb *= mix(vec3(1.0), vec3(0.9, 0.86, 0.95) * (1.0 + 0.045 * sin(atan(vClayP.y, vClayP.x) * 23.0) + 0.04 * sin(atan(vClayP.y, vClayP.x) * 9.0 + 2.0)), vCurl * (1.0 - gBelly));\ndiffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.44, 0.47), vUnder * gBelly * smoothstep(-0.95, -0.2, dot(normal, viewMatrix[1].xyz)));')
      .replace('#include <opaque_fragment>', 'outgoingLight *= mix(mix(vec3(0.66, 0.42, 0.52), vec3(0.8, 0.7, 0.68), gBelly), vec3(1.0), max(vCurl * 0.85, smoothstep(0.4, 0.9, vRegion.a)));\n#include <opaque_fragment>')
      .replace('vRegion.b * vec3(0.22, 0.3, 0.26)', 'vRegion.b * (1.0 - vCurl) * mix(vec3(0.24, 0.55, 0.45), vec3(0.1), gBelly)')
      .replace('rim * 1.1)', 'rim * vRegion.a * vRegion.a) + vec3(0.4, 0.07, 0.08) * vCoral * smoothstep(1.0, 0.55, length(vec2((vAlong - 10.15) / 0.56, (normal.y - 0.05) / 0.62))) * step(0.0, normal.z)');
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-throat5`;
}

export const sakura: Kin = {
  Head,
  feathers: { wing: sakuraWing, plume: sakuraPlume, clay: petalClay, shine: { at: GLOW_AT, size: 0.46 * WIDE, material: shine } },
  finish: (clay, m) => {
    if (clay === 'head') dusk(m, false);
    if (clay === 'body') {
      gilt(m, 0.15, '#c9587f');
      throat(m);
      dusk(m, true);
    }
  },
  press: 1.01,
  pose: { ...SAKURA_POSE, embers: DRIFT, hung: SAKURA_POSE.hung!.map(([at, turn]) => [at, turn, 1 / WIDE]) },
  card: CARD,
  Air,
};
