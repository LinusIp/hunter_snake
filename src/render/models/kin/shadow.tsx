/** What the shadow dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Kin, View } from './index.ts';
import { Both } from './Both.tsx';
import { gilt } from './gilt.ts';
import { geo, shared } from '../clay.ts';
import { softDot } from '../sprites.ts';
import { arm, feathers, plume, plumeHalo, wingHalo } from './shadow-feathers.ts';
import { coilGeo, coilMat } from './shadow-coil.ts';
import { rimmed } from './shadow-rim.ts';
import { shadowEye } from './shadow-eye.ts';
import { eyeTexture, keeping } from '../sculpt.ts';
import { DRAGONS } from '../dragons.ts';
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
/** The horn's middle line and thickness in head space, solved from both horns of the card together. */
const HORN: [...V, number][] = [[0.285, 0.31, -0.12, 0.17], [0.325, 0.42, -0.155, 0.178], [0.378, 0.515, -0.14, 0.158], [0.43, 0.6, -0.071, 0.138], [0.5, 0.67, 0.106, 0.12], [0.557, 0.735, 0.285, 0.104], [0.585, 0.835, 0.44, 0.083], [0.592, 0.945, 0.527, 0.057], [0.6, 1.055, 0.56, 0.018]];
/** where one ring of horn ends and the next one starts, as fractions of its length */
const RINGS = [0.19, 0.32, 0.455, 0.6];
const DEEP = [0.6, 1, 1, 0.3];
/** On the board they lie back along the neck: from behind, nothing of them may stand before the squares straight ahead. */
const laid = ([x, y, z, r]: [...V, number]): [...V, number] => { const up = Math.max(0, y - 0.38); return [0.285 + (x - 0.285) * 0.85, y - 0.32 * up, z + 0.3 * up, r]; };
const horn = (low: boolean, play: boolean) => geo(`shadow-horn-${low}-${play}`, () => {
  const line = new THREE.CatmullRomCurve3((play ? HORN.map(laid) : HORN).map(v), false, 'centripetal');
  const wide = new THREE.CatmullRomCurve3(HORN.map((h, i) => new THREE.Vector3(i, h[3], 0)), false, 'centripetal');
  const ts = Array.from({ length: low ? 13 : 33 }, (_, i) => i / (low ? 12 : 32)).filter((t) => RINGS.every((r) => Math.abs(r - t) > 0.016));
  for (const r of RINGS) ts.push(...(low ? [-0.01, 0.001, 0.012] : [-0.014, -0.007, -0.0025, 0.001, 0.005, 0.014]).map((d) => r + d));
  ts.sort((a, b) => a - b);
  const M = low ? 9 : 18;
  const [P, C, I]: [number[], number[], number[]] = [[], [], []];
  const [dark, body, edge] = ['#08060e', '#14121d', '#a29cc4'].map((c) => new THREE.Color(c)) as [THREE.Color, THREE.Color, THREE.Color];
  const [c, hue] = [new THREE.Color(), new THREE.Color()];
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  const t3 = new THREE.Vector3();
  ts.forEach((t, i) => {
    const p = line.getPoint(t);
    line.getTangent(t, t3);
    side.set(0, 0, 1).cross(t3).normalize();
    up.crossVectors(t3, side);
    // cut, not swollen: each ring ends in a lit lip, and the next one starts a step lower behind a fine groove
    const next = RINGS.find((r) => r >= t) ?? 1;
    const last = [...RINGS].reverse().find((r) => r < t) ?? 0;
    const k = (t - last) / (next - last);
    const ringed = t < RINGS[3]! + 0.01;
    const deep = DEEP[RINGS.indexOf(next)] ?? 0;
    const groove = RINGS.reduce((m, r, j) => Math.max(m, DEEP[j]! * (1 - Math.abs(r - t) / 0.006)), 0);
    const r = wide.getPoint(t).y * ((ringed ? 1 + 0.025 * deep * k ** 3 : 1) - 0.055 * groove);
    c.copy(body).lerp(edge, ringed ? 0.5 * deep * k ** 6 : 0).lerp(edge, 0.12 * t);
    const shut = groove * 0.9 + 0.35 * Math.max(0, 1 - t / 0.16);
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      const q = p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
      P.push(q.x, q.y, q.z);
      // the light from above, brushed along it in streaks
      const top = THREE.MathUtils.smoothstep(((q.y - p.y) * 0.75 - (q.z - p.z) * 0.66) / r, 0.72, 1) * (0.65 + 0.35 * Math.sin(a * 9 + t * 7) * Math.sin(a * 4 - t * 19));
      hue.copy(c).lerp(edge, 0.62 * top).lerp(dark, Math.min(1, shut));
      C.push(hue.r, hue.g, hue.b);
      if (i < ts.length - 1 && j < M) { const b = i * (M + 1) + j; I.push(b, b + 1, b + M + 1, b + 1, b + M + 2, b + M + 1); }
    }
  });
  // its blunt tip
  const last = (ts.length - 1) * (M + 1);
  P.push(...line.getPoint(1.0).add(line.getTangent(1, t3).multiplyScalar(0.012)).toArray());
  C.push(body.r, body.g, body.b);
  for (let j = 0; j < M; j++) I.push(last + j, last + j + 1, last + M + 1);
  return mesh(P, C, I);
});

/** The crest: a folded flame of glass-like clay, a band of light down its ridge, its tip blue-white; and a leaf each
 *  side that runs down to the same point on the forehead. */
type Station = [...V, half: number];
const BLADE: Station[] = [[0, 0.32, -0.492, 0.006], [0, 0.375, -0.458, 0.05], [0, 0.45, -0.405, 0.112], [0, 0.56, -0.315, 0.155], [0, 0.69, -0.165, 0.15], [0, 0.8, -0.01, 0.095], [0, 0.922, 0.157, 0.003]];
const OUTER: V[] = [[0.004, 0.318, -0.492], [0.07, 0.386, -0.475], [0.13, 0.463, -0.41], [0.19, 0.536, -0.28], [0.23, 0.61, -0.125], [0.25, 0.707, 0.011]];
const INNER: V[] = [[0, 0.328, -0.496], [0.045, 0.4, -0.465], [0.07, 0.498, -0.395], [0.13, 0.631, -0.215], [0.182, 0.722, -0.1], [0.25, 0.712, 0.011]];
const crest = (even = false) => geo(`shadow-crest-${even}`, () => {
  const [P, C, I]: [number[], number[], number[]] = [[], [], []];
  const c = new THREE.Color();
  /** a leaf between two edges, folded along its middle towards `n`; `tone`: outer edge, outer face, ridge, inner face, inner edge */
  const leaf = (at: (t: number) => [THREE.Vector3, THREE.Vector3], steps: number, n: THREE.Vector3, tone: (t: number) => string[]) => {
    const rows = Array.from({ length: steps + 1 }, (_, i) => {
      const [a, b] = at(i / steps);
      const w = a.distanceTo(b) / 2;
      const rise = Math.min(0.055, w * 0.4) + 0.01;
      const p = (s: number, lift: number) => a.clone().lerp(b, (1 - s) / 2).addScaledVector(n, lift);
      return { c: tone(i / steps).map((h) => c.set(h).toArray()), p: [-1, -0.4, -0.07, 0.07, 0.4, 1].map((s) => p(s, (1 - Math.max(0, Math.abs(s) - 0.07) / 0.93) * rise + 0.01)), back: p(0, -Math.min(0.045, w * 0.35) - 0.008) };
    });
    type Row = (typeof rows)[number];
    // one strip to a pleat: smooth along it, a crease between it and the next
    const strip = (from: (r: Row) => THREE.Vector3, to: (r: Row) => THREE.Vector3, ca: number, cb: number) => {
      const base = P.length / 3;
      rows.forEach((r, i) => {
        P.push(...from(r).toArray(), ...to(r).toArray());
        C.push(...r.c[ca]!, ...r.c[cb]!);
        if (i < steps) { const q = base + i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
      });
    };
    for (const [j, ca, cb] of [[0, 0, 1], [1, 1, 2], [2, 2, 2], [3, 2, 3], [4, 3, 4]] as const) strip((r) => r.p[j]!, (r) => r.p[j + 1]!, ca, cb);
    strip((r) => r.p[5]!, (r) => r.back, 4, 4);
    strip((r) => r.back, (r) => r.p[0]!, 0, 0);
  };
  const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), THREE.MathUtils.smoothstep(t, 0, 1)).getHexString()}`;
  const line = new THREE.CatmullRomCurve3(BLADE.map(v), false, 'centripetal');
  const half = new THREE.CatmullRomCurve3(BLADE.map((k, i) => new THREE.Vector3(i, k[3], 0)), false, 'centripetal');
  const n = new THREE.Vector3(0, 0.5, -0.86);
  leaf((t) => {
    const p = line.getPoint(t);
    const across = line.getTangent(t).cross(n).normalize().multiplyScalar(Math.max(0.002, half.getPoint(t).y));
    return [p.clone().add(across), p.clone().sub(across)];
  }, 14, n, (t) => [mix('#7414e0', '#6f86ff', (t - 0.55) * 3), mix('#9422ee', '#9fb0ff', (t - 0.58) * 2.8), mix('#e88cff', '#ffffff', (t - 0.45) * 2), mix('#b53cf4', '#cdb0ff', (t - 0.6) * 2.6), mix('#8a22ea', '#b49cff', (t - 0.62) * 3)]);
  for (const s of [1, -1]) {
    const [o, i] = [OUTER, INNER].map((e) => new THREE.CatmullRomCurve3(e.map(([x, y, z]) => new THREE.Vector3(x * s, y, z)), false, 'centripetal')) as [THREE.CatmullRomCurve3, THREE.CatmullRomCurve3];
    const long = s > 0 || even ? 1 : 0.74; // the far one stays behind the blade
    leaf((t) => [o.getPoint(t * long), i.getPoint(t * long).lerp(o.getPoint(t * long), s > 0 || even ? 0 : t ** 3)], 10, new THREE.Vector3(0.42 * s, 0.5, -0.76), (t) => [mix('#5c10d2', '#7a70ff', (t - 0.72) * 3), mix('#7416ea', '#8478ff', (t - 0.75) * 3), mix('#9c38f4', '#9c8cff', (t - 0.6) * 2.4), mix('#9630f0', '#9484ff', (t - 0.7) * 3), mix('#8426e6', '#9086ff', (t - 0.7) * 3)]);
  }
  return mesh(P, C, I);
});
const crestMat = (low: boolean) => shared(`shadow-crest-${low}`, () => {
  const o = { vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.22 };
  const m = low ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  // it glows in its own colours
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); };
  return m;
});

/** Soft lights that always face the eye: each a middle, a size (or a length and a width, leaning by so many radians) and a colour. */
type Glow = [at: V, size: number | [long: number, wide: number, lean: number], color: string];
const glows = (key: string, list: Glow[]) => geo(key, () => {
  const g = new THREE.BufferGeometry();
  const c = new THREE.Color();
  const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(([p]) => corner.flatMap(() => p)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(list.flatMap(() => corner.flatMap(([x, y]) => [x / 2 + 0.5, y / 2 + 0.5])), 2));
  g.setAttribute('reach', new THREE.Float32BufferAttribute(list.flatMap(([, s]) => {
    const [long, wide, lean] = typeof s === 'number' ? [s, s, 0] : s;
    const [si, co] = [Math.sin(lean), Math.cos(lean)];
    return corner.flatMap(([x, y]) => [(x * wide * co - y * long * si) / 2, (x * wide * si + y * long * co) / 2]);
  }), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap(([, , h]) => corner.flatMap(() => c.set(h).toArray())), 3));
  g.setIndex(list.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + i * 4)));
  return g;
});
/** `add`: added to what is behind it; `dye`: laid over it, so that it stays blue on a pale floor; `core`: the same, and solid
 *  almost to its edge, like a flame seen through haze */
const glowMat = (kind: 'add' | 'dye' | 'core') => shared(`shadow-glow-${kind}`, () => {
  const m = new THREE.MeshBasicMaterial({ map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: kind === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });
  m.onBeforeCompile = (s) => {
    // softer than the dot: no rim
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', kind === 'core' ? 'vec2 gq = abs(vMapUv - 0.5) * 2.0; gq.x /= mix(0.72, 1.0, vMapUv.y); diffuseColor.a *= smoothstep(1.0, 0.62, pow(pow(gq.x, 2.6) + pow(gq.y, 2.6), 0.385));' : 'diffuseColor.a *= pow(max(0.0, 1.0 - 2.0 * length(vMapUv - 0.5)), 1.8);');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 reach;').replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);\nmvPosition.xy += reach;\ngl_Position = projectionMatrix * mvPosition;');
  };
  m.customProgramCacheKey = () => `shadow-glow-${kind}`;
  return m;
});

const hornMat = (low: boolean) => shared(`shadow-horn-${low}`, () => keeping(rimmed<THREE.MeshStandardMaterial>(low ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, color: '#d6cdf0' }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, specularIntensity: 0.25, sheen: 0.12, sheenRoughness: 0.4, sheenColor: new THREE.Color('#8a5cff') }), low ? 0 : 0.5)));
/** On the board the crest lies flat over the crown, and two smaller ones run on down the nape: seen from behind, a violet
 *  flame between the horns that hides nothing in front of the head. */
const laidCrest = () => geo('shadow-crest-laid', () => {
  const flat = crest(true).clone();
  const p = flat.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const up = Math.max(0, p.getY(i) - 0.43);
    p.setXYZ(i, p.getX(i) * (1 + 0.15 * Math.min(1, up / 0.1)), p.getY(i) - 0.76 * up, p.getZ(i) + 0.3 * up);
  }
  const next = (size: number, y: number, z: number, dip: number) => flat.clone().translate(0, -0.42, 0.45).scale(size, size, size).rotateX(dip).translate(0, y, z);
  // the first one's leaves would run through the horns: they keep close to its blade
  const between = flat.clone();
  const q = between.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i); if (Math.abs(x) > 0.15) q.setX(i, Math.sign(x) * (0.15 + (Math.abs(x) - 0.15) * 0.2)); }
  const g = mergeGeometries([between, next(0.72, 0.47, 0.04, 0.35), next(0.5, 0.29, 0.36, 0.3)])!;
  g.computeVertexNormals();
  return g;
});
/** horns and crest; its ears are in the head's sculpt, and fold back on the board (`folding`) */
const Head = ({ low, play }: View) => {
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => {
    const skull = ref.current?.parent?.children.find((m) => m instanceof THREE.Mesh && m.material.userData.fold) as THREE.Mesh<THREE.BufferGeometry, THREE.Material> | undefined;
    if (skull) skull.material.userData.fold.value = play ? 1 : 0;
  });
  return (
    <>
      <Both><mesh geometry={horn(low, play)} material={hornMat(low)} castShadow receiveShadow /></Both>
      <mesh ref={ref} geometry={play ? laidCrest() : crest()} material={crestMat(low)} castShadow />
      {!low && !play && <mesh geometry={glows('shadow-crest-glow', [[[0.04, 0.9, 0.17], 0.72, '#5146ff']])} material={glowMat('dye')} frustumCulled={false} />}
    </>
  );
};
/** lets the ears lie back: `userData.fold` 0..1 turns what stands out of the head's sides towards the tail */
function folding(m: THREE.MeshStandardMaterial): void {
  const own = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  const fold = (m.userData.fold = { value: 0 });
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.uniforms.fold = fold;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float fold;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float earOut = max(0.0, abs(position.x) - 0.43) * smoothstep(0.0, 0.1, position.y) * fold;
      transformed.x -= sign(position.x) * earOut * 0.45; transformed.z += earOut * 0.8; transformed.y -= earOut * 0.25;`);
    // the violet in the hollow of the ears shines through
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\ntotalEmissiveRadiance += vec3(0.048, 0.004, 0.06) * vRegion.r * (1.0 - 0.75 * smoothstep(0.62, 0.78, abs(vClayP.x))) * smoothstep(0.42, 0.47, abs(vClayP.x)) * smoothstep(0.0, 0.05, vClayP.y);');
  };
  m.customProgramCacheKey = () => `${key}-folding`;
}

/** the card's light on the face: pale on the forehead and the muzzle's top, deep on the cheeks and under the jaw */
function modelled(m: THREE.MeshStandardMaterial): void {
  const own = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      diffuseColor.rgb *= mix(1.0, mix(0.62, 1.6, smoothstep(0.48, 0.88, dot(normal, viewMatrix[1].xyz) * 0.5 + 0.5)), smoothstep(0.1, -0.15, vClayP.z));
      // the crisp light on the edges of the brows and the muzzle
      diffuseColor.rgb += vec3(0.2, 0.17, 0.24) * smoothstep(0.5, 0.85, vRegion.b) * (1.0 - vRegion.r);`);
  };
  m.customProgramCacheKey = () => `${key}-modelled`;
}
/** its feathers' quills and shade are violet-black, not the Phoenix's warm brown */
function inky(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const own = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('vec3(0.66, 0.42, 0.34)', 'vec3(0.44, 0.36, 0.56)');
  };
  m.customProgramCacheKey = () => `${key}-inky`;
  return m;
}

/** What hangs in the air on the card: a bright shard behind the cheek, a star below it, one more out front, and sparks.
 *  [middle, half length, half width, lean (radians, as the card sees it), heart and rim colours] */
const SHARDS: [at: V, long: number, wide: number, lean: number, heart: string, rim: string][] = [
  [[0.444, 2.218, 0.793], 0.27, 0.095, 0.42, '#ffffff', '#e2c4ff'],
  [[0.005, 1.7, 0.44], 0.12, 0.06, 0.3, '#ffffff', '#b9a8ff'], [[0.05, 1.79, 0.47], 0.12, 0.045, -0.9, '#f4eeff', '#9c86ff'], [[0.0, 1.75, 0.45], 0.12, 0.05, 1.3, '#fbf6ff', '#a794ff'],
  [[-1.124, 0.864, -1.115], 0.15, 0.055, -0.7, '#dc7cf6', '#8a2ad8'], [[-1.19, 0.9, -1.14], 0.13, 0.05, 0.3, '#c860ee', '#6e20be'], [[-1.06, 0.83, -1.08], 0.12, 0.045, 1.3, '#b44ce0', '#5e1aa8'], [[-1.12, 0.8, -1.1], 0.1, 0.04, -0.1, '#f0a4ff', '#8230d4'],
  [[1.323, 0.264, 1.135], 0.035, 0.018, -0.9, '#ffb0e8', '#d060d0'], [[-0.844, 0.58, -1.024], 0.04, 0.016, -1, '#ff9ce0', '#c050c8'],
];
/** cut crystals; on high quality the big one is a light instead (`Air`) */
const shards = (low: boolean) => geo(`shadow-shards-${low}`, () => {
  const [P, C]: [number[], number[]] = [[], []];
  const c = new THREE.Color();
  const right = new THREE.Vector3(-0.878, 0, -0.479); // the card's right and up, in the pose's space
  const up = new THREE.Vector3(-0.091, 0.982, 0.166);
  const out = right.clone().cross(up);
  for (const [at, long, wide, lean, heart, rim] of low ? SHARDS : SHARDS.slice(1)) {
    const axis = up.clone().multiplyScalar(Math.cos(lean)).addScaledVector(right, -Math.sin(lean));
    const side = axis.clone().cross(out);
    // a cut crystal: a pointed end, five long faces, a pointed end
    const ring = (k: number) => Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return v(at).addScaledVector(side, Math.cos(a) * wide).addScaledVector(out, Math.sin(a) * wide).addScaledVector(axis, long * (k + (i % 2 ? 0.14 : 0))); });
    const [hi, lo] = [ring(0.42), ring(-0.55)];
    const [top, end] = [1, -1].map((k) => v(at).addScaledVector(axis, long * k)) as [THREE.Vector3, THREE.Vector3];
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      const face = new THREE.Color(heart).lerp(new THREE.Color(rim), [0, 0.5, 0.15, 0.7, 0.3][i]!);
      for (const [q, k] of [[top, 0.5], [hi[i]!, 0], [hi[j]!, 0], [hi[i]!, 0], [lo[i]!, 0.1], [hi[j]!, 0], [hi[j]!, 0], [lo[i]!, 0.1], [lo[j]!, 0.1], [lo[i]!, 0.1], [end, 0.8], [lo[j]!, 0.1]] as const) {
        P.push(...q.toArray());
        C.push(...c.copy(face).lerp(new THREE.Color(rim), k).toArray());
      }
    }
  }
  return mesh(P, C);
});
const HAZE: Glow[] = [
  [[0.45, 2.22, 0.81], [1.9, 1.4, 0.42], '#3a20d8'], [[0.45, 2.22, 0.81], [1, 0.6, 0.42], '#7a5cff'], [[0.02, 1.74, 0.46], 1.4, '#3a20d8'], [[0.02, 1.72, 0.44], 0.6, '#8a78ff'], [[0.08, 1.73, 0.29], [0.44, 0.36, 0.3], '#d8ccff'],
  [[-1.12, 0.86, -1.11], 0.8, '#5a1cc0'], [[1.323, 0.264, 1.135], 0.2, '#35185a'], [[-0.844, 0.58, -1.024], 0.2, '#35185a'],
];
const HEARTS: Glow[] = [
  [[0.447, 2.21, 0.79], [0.72, 0.32, 0.42], '#e8a8ff'], [[0.447, 2.21, 0.79], [0.62, 0.25, 0.42], '#ffffff'], [[0.475, 2.28, 0.8], [0.26, 0.22, 0.42], '#ffffff'],
];
const Air = ({ low, play }: View) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.03; });
  return !play && (
    <group ref={ref}>
      <mesh geometry={shards(low)} material={shared('shadow-shard', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide }))} />
      {!low && (
        <>
          <mesh geometry={glows('shadow-air', HAZE)} material={glowMat('add')} frustumCulled={false} renderOrder={1} />
          <mesh geometry={glows('shadow-hearts', HEARTS)} material={glowMat('core')} frustumCulled={false} renderOrder={2} />
        </>
      )}
    </group>
  );
};

const Body = ({ low }: View) => <mesh geometry={coilGeo()} material={coilMat(low)} castShadow receiveShadow />;

export const shadow: Kin = {
  Head,
  feathers: { wing: feathers, arm, plume, halo: { wing: wingHalo, plume: plumeHalo } },
  finish: (clay, m, low) => {
    if (clay === 'head') {
      rimmed(m, low ? 0 : 0.4);
      folding(m);
      modelled(m);
    }
    else if (clay === 'body') {
      gilt(m, 0.15, '#9a58ff');
      rimmed(m, low ? 0 : 0.35);
    } else if (clay === 'arm') rimmed(inky(m), low ? 0 : 0.2);
    else if (clay === 'feather') inky(m);
    else if (clay === 'ink') {
      if (m instanceof THREE.MeshPhysicalMaterial) m.specularIntensity = 0.2;
      // the line of the mouth ends where the cheek turns away: it never stands out against what is behind
      const own = m.onBeforeCompile;
      const key = m.customProgramCacheKey();
      m.onBeforeCompile = (s, r) => {
        own.call(m, s, r);
        s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (vRegion.r > 0.5 && vViewPosition.z > 0.0 && dot(normalize(vNormal), normalize(vViewPosition)) < 0.5) discard;');
      };
      m.customProgramCacheKey = () => `${key}-shadow-ink`; // without it another dragon's mouth could be drawn by this program
    } else if (clay === 'eye') {
      // the pupils stay black: the sky they would mirror is painted on already
      Object.assign(m, { specularIntensity: 0.25, clearcoat: 0, emissiveIntensity: 0.4 });
      // the ball ends at the lids: beyond them it would stand out of the temple
      const own = m.onBeforeCompile;
      const key = m.customProgramCacheKey();
      m.onBeforeCompile = (s, r) => {
        own.call(m, s, r);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBall = position.xy;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBall;').replace('#include <map_fragment>', '#include <map_fragment>\nif (length((vBall + vec2(0.035, 0.0)) / vec2(0.83, 0.84)) > 1.0) discard;');
      };
      m.customProgramCacheKey = () => `${key}-lidded`;
      shadowEye(m.map!, m.map === eyeTexture(DRAGONS.x_shadow!.eye, -1) ? -1 : 1);
    }
  },
  pose: POSE,
  card: { look: 1.56, tall: 4.28, shop: { look: 1.47, tall: 4.5 } },
  Body,
  Air,
};
