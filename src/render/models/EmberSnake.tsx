/**
 * Ember the hatchling, the default snake: docs/concepts/11-evo-1-hatchling-sheet.webp, sculpted in
 * scripts/sculpt/ember.mjs. A very big round head under a cracked eggshell, and a chain of pillow blocks with a
 * cream belly slab, packed along the board path or set in one of the sheet's poses.
 * The blush, the eyes with their lids, and the shell's speckles are painted in the shaders, from the same
 * measurements as the sculpt, so they stay crisp at any size.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SnakeTrail, type SnakeFrame } from '../Snake.tsx';
import type { TrailItem } from '../../shared/catalog.ts';
import type { Dir, Vec } from '../../game/types.ts';
import { damp, shared } from './clay.ts';
import { softDot } from './sprites.ts';
import { newReaction, stepReaction } from './react.ts';
import { loadSculpt } from './sculpt.ts';
import { EMBER_POSES, K, type EmberLink, type EmberPose } from './emberPoses.ts';

type Geos = Record<string, THREE.BufferGeometry>;
export interface EmberParts { head: Geos; body: Geos; bits: Geos }
let parts: EmberParts | null = null;

/** Ember's parts once they have loaded; null until then (the caller keeps the block snake on screen). */
export function useEmberParts(want: boolean): EmberParts | null {
  const [, bump] = useState(0);
  useEffect(() => {
    if (!want || parts) return;
    let live = true;
    Promise.all([loadSculpt('ember-head'), loadSculpt('ember-body'), loadSculpt('ember-bits')]).then(
      ([head, body, bits]) => {
        parts = { head, body, bits };
        if (live) bump((n) => n + 1);
      },
      (e) => console.warn('sculpt ember failed to load; keeping the simple model', e),
    );
    return () => {
      live = false;
    };
  }, [want]);
  return want ? parts : null;
}
export const emberReady = (): boolean => !!parts;

// ------------------------------------------------------------------ colours, sampled off the sheet
const LIME = { top: '#afc43e', side: '#97ad2c', under: '#a8b044' };
const CREAM = { top: '#e2db98', side: '#d3ca84' };

const num = (n: number) => n.toFixed(4);
/** the socket round the eyeball, as in scripts/sculpt/ember.mjs: 0 on its wall */
const SOCKET = /* glsl */ `
float socketAt(vec3 p) {
  vec3 e = vec3(p.x * 0.76604 + p.z * 0.64279 - 6.7, p.y - 2.3, p.x * 0.64279 - p.z * 0.76604 - 68.3);
  return (length(e / vec3(37.3, 36.8, 25.0)) - 1.0) * 32.0;
}
// the line of the smile, as smileY in the sculpt
float smileY(float x) { float q = x * x; return -50.0 - 0.00997 * q + 9.3e-6 * q * q; }`;

/** Ember's satin clay. region: r = belly cream, g = dark hollows, b = inside the mouth, a = baked occlusion. */
/** the slab pressed into each block, as in the sculpt: middle height, half sizes, squareness */
const SLAB = { block: [-0.315, 0.516, 0.202, 0.455, 4.6], inset: [-0.25, 0.34, 0.295, 0.47, 4] };
function emberClay(o: { low?: boolean; head?: boolean; blocks?: 'block' | 'inset' | 'tail' }): THREE.MeshStandardMaterial {
  const m = o.low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ sheen: 0.18, sheenRoughness: 0.5, sheenColor: new THREE.Color('#f2ffc0') });
  m.roughness = 0.5;
  m.envMapIntensity = 0.8;
  const col = (c: string) => ({ value: new THREE.Color(c) });
  const u = { cTop: col(LIME.top), cSide: col(LIME.side), cUnder: col(LIME.under), cBelly: col(CREAM.top), cBellyLow: col(CREAM.side), uCream: { value: o.blocks === 'inset' ? 1 : 0.84 }, cBlush: col('#ee6f78') };
  const B = SLAB[o.blocks === 'inset' ? 'inset' : 'block'];
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 region; ${o.blocks ? 'attribute vec2 bend;' : ''}
        varying vec4 vRegion; varying vec3 vP; varying float vUp; varying float vFloor; varying float vNeck;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        ${o.blocks ? `float bk = 1.0 + dot(bend, position.xy);
        objectNormal = normalize(vec3(objectNormal.xy - bend * position.z * objectNormal.z / bk, objectNormal.z / bk));` : ''}
        vec3 upN = objectNormal;
        #ifdef USE_INSTANCING
          upN = mat3(instanceMatrix) * (upN / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)));
        #endif
        vUp = normalize(mat3(modelMatrix) * upN).y;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRegion = region; vP = position;
        ${o.blocks ? `transformed.z *= 1.0 + dot(bend, position.xy); vFloor = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y + 0.5; vNeck = ${o.blocks === 'tail' ? 'false' : 'gl_InstanceID == 0'} ? smoothstep(-0.55, 0.05, position.z) : 1.0;` : 'vFloor = 1.0; vNeck = 1.0;'}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vRegion; varying vec3 vP; varying float vUp; varying float vFloor; varying float vNeck;
        uniform vec3 cTop; uniform vec3 cSide; uniform vec3 cUnder; uniform vec3 cBelly; uniform vec3 cBellyLow; uniform vec3 cBlush; uniform float uCream;
        ${o.head ? SOCKET : ''}
        ${o.blocks ? `vec3 square(vec3 p) {
          ${o.blocks === 'tail' ? 'float t = clamp(p.z + 0.5, 0.0, 1.0); float top = mix(0.5, 0.4, t); float bot = mix(-0.5, -0.27, t); p = vec3(p.x / mix(1.0, 0.62, t), (p.y - (top + bot) * 0.5) / (top - bot), p.z);' : ''}
          return p;
        }
        float slabAt(vec3 p) {
          vec3 u = pow(abs(vec3(p.x, p.y - ${num(B[0]!)}, p.z)) / vec3(${num(B[1]!)}, ${num(B[2]!)}, ${num(B[3]!)}), vec3(${num(B[4]!)}));
          return (pow(u.x + u.y + u.z, ${num(1 / B[4]!)}) - 1.0) * ${num(Math.min(B[1]!, B[2]!, B[3]!) * 0.9)};
        }
        float greenAt(vec3 p) { vec3 u = pow(abs(p) / 0.5, vec3(4.8)); return (pow(u.x + u.y + u.z, 0.20833) - 1.0) * 0.45; }` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 clay = mix(cSide, cTop, smoothstep(-0.2, 0.85, vUp));
        clay = mix(clay, cUnder * ${o.head ? '1.6' : '1.1'}, smoothstep(-0.15, -0.75, vUp));
        clay = mix(clay, mix(cBellyLow, cBelly, smoothstep(-0.7, 0.3, vUp)) * uCream, step(0.5, vRegion.r));
        float occ = vRegion.a;
        clay *= mix(0.66, 1.0, smoothstep(0.0, 0.36, vFloor));
        ${o.head ? 'clay *= 1.03;' : ''}
        ${o.blocks ? 'vec3 sq = square(vP); occ = mix(0.22, 1.0, smoothstep(-0.006, 0.024, vRegion.r > 0.5 ? greenAt(sq) * 1.6 : slabAt(sq))) * mix(0.5, 1.0, smoothstep(0.5, 0.42, abs(vP.z))); clay *= mix(0.6, 1.0, vNeck);' : ''}
        ${o.head ? `
        vec3 p = vec3(abs(vP.x), vP.y, vP.z) / ${num(K)};
        // airbrushed cheeks
        float cheek = length((p - vec3(84.0, -42.0, -45.0)) * vec3(0.9, 1.0, 0.85));
        clay = mix(clay, cBlush, smoothstep(26.0, 9.0, cheek) * 0.95);
        // a little warmth round the lips
        clay = mix(clay, vec3(0.78, 0.36, 0.2), 0.16 * smoothstep(14.0, 3.0, length((p - vec3(0.0, -50.0, -100.0)) * vec3(0.7, 1.0, 1.0))));
        // thin clay at the lips lets light through
        clay *= 1.0 + 0.3 * smoothstep(34.0, 8.0, length((p - vec3(0.0, -50.0, -96.0)) * vec3(0.6, 1.0, 0.8)));
        float lip = length(vec2(max(0.0, p.x - 38.0), p.y - smileY(p.x))) + step(-45.0, p.z) * 99.0;
        clay *= 1.0 - 0.3 * smoothstep(5.0, 0.5, lip);
        clay = mix(clay, vec3(0.03, 0.03, 0.004), smoothstep(1.3, 0.5, lip) * 0.9);
        clay = mix(clay, clay * 0.35, smoothstep(4.0, 1.0, length(p.xy - vec2(38.0, -44.5))) * step(p.z, -45.0));
        float socket = smoothstep(1.4, 0.4, socketAt(p));
        clay = mix(clay, vec3(0.006, 0.005, 0.003), socket);
        clay = mix(clay, vec3(0.03, 0.03, 0.006), smoothstep(0.1, 0.8, vRegion.g) * (1.0 - socket));
        clay = mix(clay, vec3(0.22, 0.025, 0.03), vRegion.b);` : ''}
        // light bouncing inside a crease keeps the clay's own colour
        clay *= mix(clay * 0.7 + 0.1, vec3(1.0), smoothstep(0.05, 0.8, occ));
        diffuseColor.rgb *= clay;`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        ${o.head ? 'material.specularColor *= 1.0 - socket; material.specularF90 *= 1.0 - socket;\n#ifdef USE_SHEEN\nmaterial.sheenColor *= 1.0 - socket;\n#endif' : ''}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(0.4, 1.0, occ); reflectedLight.indirectSpecular *= occ;');
  };
  m.customProgramCacheKey = () => `ember-clay-${!!o.head}-${o.blocks}`;
  return m;
}

/** brown speckles: direction from the shell's middle, size, stretch and slant */
const SPOTS: [number, number, number, number, number, number][] = [
  // azimuth, height (degrees), size, stretch, slant, strength
  [20, 62, 0.085, 1.5, 0.4, 1], [60, 68, 0.14, 1.9, 0.2, 0.9], [22, 38, 0.1, 1.2, 1, 0.45], [62, 30, 0.1, 1.7, 1.2, 1], [78, 27, 0.07, 1.6, 1.3, 0.9],
  [-20, 62, 0.07, 1.3, 0, 0.5], [110, 48, 0.09, 1.5, 0.5, 0.9], [135, 30, 0.13, 1.6, 1.5, 0.9], [118, 12, 0.06, 1.2, 0, 0.6], [165, 45, 0.12, 1.5, 0.3, 0.8], [190, 20, 0.09, 1.3, 1, 0.9], [230, 45, 0.11, 1.5, 0.7, 0.8], [88, 2, 0.05, 1.3, 1, 0.5], [45, 8, 0.06, 1.4, 0.8, 0.5],
];
function shellMat(low?: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const R = Math.PI / 180;
  const dir = SPOTS.map(([a, e, s]) => new THREE.Vector4(-Math.sin(a * R) * Math.cos(e * R), Math.sin(e * R), -Math.cos(a * R) * Math.cos(e * R), s));
  const form = SPOTS.map(([, , , st, sl, k]) => new THREE.Vector3(st, sl, k));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDir: { value: dir }, uForm: { value: form } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 region; varying float vIn; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = region.a; vP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vIn; varying vec3 vP; uniform vec4 uDir[${SPOTS.length}]; uniform vec3 uForm[${SPOTS.length}];`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 d = normalize(vP);
        float spot = 0.0;
        for (int i = 0; i < ${SPOTS.length}; i++) {
          vec3 c = uDir[i].xyz;
          vec3 a = normalize(cross(vec3(0.0, 1.0, 0.01), c)); vec3 b = cross(c, a);
          vec2 q = vec2(dot(d, a), dot(d, b));
          float cs = cos(uForm[i].y), sn = sin(uForm[i].y);
          q = mat2(cs, -sn, sn, cs) * q / uDir[i].w;
          q.x /= uForm[i].x;
          float r = length(q) * (1.0 + 0.13 * sin(atan(q.y, q.x) * 3.0 + float(i) * 2.1));
          spot = max(spot, step(0.0, dot(d, c)) * uForm[i].z * smoothstep(1.06, 0.88, r));
        }
        vec3 egg = mix(vec3(0.765, 0.675, 0.555), vec3(0.53, 0.38, 0.27), spot * 0.72);
        diffuseColor.rgb *= egg * mix(0.5, 1.0, smoothstep(0.4, 0.9, vIn));`);
  };
  void low;
  return m;
}

interface EyeU { uLook: { value: THREE.Vector2 }; uHl: { value: THREE.Vector2 }; uWide: { value: number }; uLid: { value: number }; uMood: { value: number } }
/**
 * The painted eye on a unit ball looking down -z: pale yellow, an amber ring, a big black pupil, one catch
 * light. The lid is painted too: it slides down over the ball, so it can never clip or cover the open eye.
 */
function eyeMat(low?: boolean): { mat: THREE.MeshStandardMaterial; u: EyeU } {
  const u: EyeU = { uLook: { value: new THREE.Vector2() }, uHl: { value: new THREE.Vector2() }, uWide: { value: 0 }, uLid: { value: 0 }, uMood: { value: 0 } };
  const mat = low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ specularIntensity: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  mat.roughness = 0.35;
  mat.envMapIntensity = 0.35;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { cTop: { value: new THREE.Color(LIME.top) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vE; uniform vec2 uLook; uniform vec2 uHl; uniform float uWide; uniform float uLid; uniform float uMood; uniform vec3 cTop;
        float disc(float r) { float w = fwidth(r) * 0.8; return smoothstep(1.0 + w, 1.0 - w, r); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 n = normalize(vE); // +x towards the temple, -z out of the face
        vec2 q = n.xy - uLook;
        // the ball: pale yellow, warmer towards its lower half
        vec3 c = mix(vec3(1.0, 0.74, 0.22), vec3(1.0, 0.62, 0.13), smoothstep(0.3, -0.9, n.y));
        vec3 amber = mix(vec3(0.40, 0.15, 0.004), vec3(0.83, 0.39, 0.004), smoothstep(0.62, -0.55, q.y));
        c = mix(c, amber, disc(length(q / vec2(0.72, 0.83))));
        float pr = length(q / (vec2(0.505, 0.66) * (1.0 + 0.1 * uWide)));
        c = mix(c, mix(vec3(0.006, 0.004, 0.003), vec3(0.022, 0.011, 0.005), smoothstep(0.1, -0.6, q.y)), disc(pr));
        float hl = disc(length((q - uHl) / vec2(0.14, 0.148)));
        c = mix(c, vec3(1.0), hl);
        // shade under the upper rim
        c *= mix(1.0, 0.4, smoothstep(0.66, 0.95, n.y) * (1.0 - hl));
        // the lid: a level edge that slides down; furious, it drops towards the nose
        float edge = min(mix(1.3, -0.62, uLid), 1.3 + uMood * (0.72 - 0.34 * n.x));
        float e = n.y - edge - 0.1 * (1.0 - n.x * n.x) * mix(1.0, -1.0, uLid);
        float lidK = smoothstep(-0.015, 0.015, e);
        float lash = smoothstep(0.1, 0.07, abs(e - 0.0)) * step(0.02, uLid - uMood);
        c = mix(c, cTop, lidK);
        c = mix(c, vec3(0.012, 0.01, 0.005), lash);
        diffuseColor.rgb *= c;
        float glow = (1.0 - lidK) * (1.0 - lash);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.55, lidK);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1.0 - lidK;\n#endif')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += c * glow * 0.42 + vec3(0.5) * hl * glow;');
  };
  mat.customProgramCacheKey = () => 'ember-eye';
  return { mat, u };
}
let ballGeo: THREE.BufferGeometry | null = null;
const ball = () => (ballGeo ??= new THREE.SphereGeometry(1, 48, 32));
const CONTACT = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const contactMat = () => shared('ember-contact', () => new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, color: '#14160a', opacity: 0.5 }));

// ------------------------------------------------------------------ the snake
const MAX = 260;
const DIR_ANGLE: Record<Dir, number> = { UP: 0, RIGHT: -Math.PI / 2, DOWN: Math.PI, LEFT: Math.PI / 2 };
/** the eye, as EYE in the sculpt: a flattened ball facing 40 degrees outward */
const YAW = (40 * Math.PI) / 180;
const EYE = (() => {
  const [out, along, sn, cs] = [68.3, 6.4, Math.sin(YAW), Math.cos(YAW)];
  return { p: [(out * sn + along * cs) * K, -0.5 * K, (along * sn - out * cs) * K] as [number, number, number], r: [35.5 * K, 34.6 * K, 22 * K] as [number, number, number] };
})();
const clampN = (v: number, a: number) => Math.max(-a, Math.min(a, v));

export function EmberSnake({ parts: G, frame, calm, low, pose, trail, children }: { parts: EmberParts; frame: () => SnakeFrame; calm?: boolean; low?: boolean; /** set in a pose of the sheet instead of along the board path */ pose?: EmberPose; trail?: TrailItem | null; /** a hat: worn instead of the eggshell */ children?: React.ReactNode }) {
  const M = useMemo(() => {
    return { skin: emberClay({ low, head: true }), chain: emberClay({ low, blocks: pose?.inset ? 'inset' : 'block' }), end: emberClay({ low, blocks: 'tail' }), egg: shellMat(low), tongue: new THREE.MeshStandardMaterial({ color: '#ec5f6c', roughness: 0.38 }), eyes: [eyeMat(low), eyeMat(low)] as const };
  }, [low, pose?.inset]);
  useEffect(() => () => {
    for (const m of [M.skin, M.chain, M.end, M.egg, M.tongue, M.eyes[0].mat, M.eyes[1].mat]) m.dispose();
  }, [M]);
  // one geometry per instanced mesh, with its own bend per block
  const geo = useMemo(() => [pose?.inset ? G.body.inset! : G.body.block!, G.body.tail!].map((src, i) => {
    const g = new THREE.BufferGeometry();
    g.setIndex(src.index);
    for (const [k, a] of Object.entries(src.attributes)) g.setAttribute(k, a);
    g.setAttribute('bend', new THREE.InstancedBufferAttribute(new Float32Array((i ? 1 : MAX) * 2), 2));
    return g;
  }), [G, pose?.inset]);

  const blocks = useRef<THREE.InstancedMesh>(null);
  const tail = useRef<THREE.InstancedMesh>(null);
  const contact = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const skull = useRef<THREE.Mesh>(null);
  const tongue = useRef<THREE.Group>(null);
  const balls = useRef<(THREE.Mesh | null)[]>([]);
  const end = useRef(new THREE.Vector3());
  const R = useRef(newReaction());
  const S = useRef({ yaw: 0, lean: 0, first: true, wide: 0 });
  const links = useMemo<EmberLink[]>(() => Array.from({ length: MAX }, () => ({ p: [0, 0, 0], yaw: 0, pitch: 0, w: 1, h: 1, l: 1, bx: 0, by: 0 })), []);
  const T = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ'), s: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color(), X: new Float32Array(MAX), Z: new Float32Array(MAX) }), []);

  useFrame((state, dt) => {
    const f = frame();
    const st = S.current;
    const t = state.clock.elapsedTime;
    const still = !!f.still;
    const r = stepReaction(R.current, f, t, dt, calm);
    const hit = still ? 0 : Math.max(0, 1 - f.hitAge * 2.5);
    const visible = !f.invincible || Math.floor(t * 12) % 2 === 0;
    const gulp = (i: number) => (still || f.eatAge > 1.2 ? 0 : Math.exp(-((i - f.eatAge * 14) ** 2) / 1.6) * 0.2);
    const sway = calm && !still ? 1 : 0;

    const count = pose ? layPose(pose, links, sway ? t : 0) : layPath(f, links, T, still || f.low ? 0 : t, st, dt, hit);
    const set = (m: THREE.InstancedMesh | null, j: number, i: number) => {
      const k = links[i];
      if (!m || !k) return;
      const g = 1 + gulp(i);
      T.v.set(...k.p);
      if (g > 1) T.v.y += (k.h * (g - 1)) / 2;
      T.m.compose(T.v, T.q.setFromEuler(T.e.set(k.pitch, k.yaw, 0)), T.s.set(k.w * g, k.h * g, k.l));
      m.setMatrixAt(j, T.m);
      (m.geometry.attributes.bend as THREE.InstancedBufferAttribute).setXY(j, k.bx, k.by);
      const flash = hit * 0.5 * (Math.floor(t * 14) % 2);
      const shade = i % 2 ? 0.88 : 1;
      m.setColorAt(j, T.c.setRGB(shade + flash, shade, shade));
    };
    for (let i = 0; i < count - 1; i++) set(blocks.current, i, i);
    if (count) set(tail.current, 0, count - 1);
    for (const [m, n] of [[blocks.current, count - 1], [tail.current, count ? 1 : 0]] as const) {
      if (!m) continue;
      m.count = Math.max(0, n);
      m.visible = visible;
      m.instanceMatrix.needsUpdate = true;
      m.geometry.attributes.bend!.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    if (contact.current) {
      for (let i = 0; i < count; i++) {
        const k = links[i]!;
        const near = Math.max(0, 1 - (k.p[1] + 0.5 - k.h * 0.5) * 2.2);
        contact.current.setMatrixAt(i, T.m.makeScale(k.w * 1.5 * near, 1, k.l * 1.5 * near).setPosition(k.p[0], -0.487, k.p[2]));
      }
      contact.current.count = count;
      contact.current.instanceMatrix.needsUpdate = true;
    }
    if (count) end.current.set(...links[count - 1]!.p);

    // ---- head
    const h = headRef.current;
    if (!h) return;
    const bite = still ? 0 : Math.max(0, 1 - f.eatAge * 5);
    if (pose) {
      h.position.set(pose.head[0], pose.head[1] + Math.sin(t * 1.7) * 0.016 * sway, pose.head[2]);
      h.rotation.set(pose.look[1] + Math.sin(t * 1.1) * 0.03 * sway, pose.look[0] + Math.sin(t * 0.7) * 0.07 * sway, pose.look[2] + Math.sin(t * 0.9) * 0.05 * sway, 'YXZ');
    } else {
      h.position.set(T.X[0]! + Math.sin(t * 70) * 0.07 * hit, 0.2 + (still || f.low ? 0 : Math.sin(t * 7) * 0.02) - (f.alive ? 0 : 0.14), T.Z[0]!);
      h.rotation.set(-r.open * 0.1, st.yaw + hit * Math.sin(t * 50) * 0.12, st.lean, 'YXZ');
    }
    h.scale.set(1 + bite * 0.1, 1 - bite * 0.12, 1 + bite * 0.08);
    h.visible = visible;
    const inf = skull.current?.morphTargetInfluences;
    // food near: the eyes go wide as the jaw drops
    st.wide = damp(st.wide, still ? 0 : Math.max(r.open * (f.raging ? 0 : 1), r.hurt ? 0.8 : 0), 12, dt);
    if (inf) {
      inf[0] = r.open;
      inf[1] = f.raging ? r.mood * 0.9 : st.wide;
    }
    const tg = tongue.current;
    if (tg) {
      // a flick every few seconds; laid down on the open jaw
      const c = (t + R.current.seed) % 3.4;
      const flick = still || c > 0.55 ? 0 : Math.sin((c / 0.55) * Math.PI);
      tg.rotation.set(-0.35 * flick + 0.18 * r.open + Math.sin(t * 38) * 0.1 * flick, Math.sin(t * 1.3) * 0.04 * (still ? 0 : 1), 0);
      tg.position.set(0, TONGUE[1] - 15 * K * r.open, TONGUE[2] + 3 * K * r.open);
      tg.scale.set(1, 1, 1 + 0.35 * flick);
    }
    const gaze = pose?.gaze ?? GAZE;
    M.eyes.forEach((eye, i) => {
      const u = eye.u;
      const wander = still ? 0 : Math.sin(t * 0.6 + Math.sin(t * 0.37) * 2) * 0.07;
      u.uLook.value.set(gaze[i]! + wander * (i ? -1 : 1), gaze[2] + (still ? 0 : Math.sin(t * 0.43) * 0.03));
      u.uHl.value.set(...(pose?.shine?.[i] ?? SHINE[i]!));
      u.uWide.value = st.wide;
      u.uLid.value = r.blink;
      u.uMood.value = Math.min(0, r.mood);
      const b = balls.current[i];
      if (b) b.scale.set(EYE.r[0] * (1 + 0.04 * st.wide), EYE.r[1] * (1 + 0.07 * st.wide), EYE.r[2] * (1 + 0.04 * st.wide));
    });
  });

  const egg = pose?.shell ?? EMBER_POSES.board.shell;
  return (
    <group>
      <instancedMesh ref={blocks} args={[geo[0], M.chain, MAX]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={tail} args={[geo[1], M.end, 1]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={contact} args={[CONTACT, contactMat(), MAX]} frustumCulled={false} renderOrder={1} />
      {trail && <SnakeTrail trail={trail} source={end} always={calm} />}
      <group ref={headRef}>
        <mesh ref={(m) => { skull.current = m; m?.updateMorphTargets(); }} geometry={G.head.head} material={M.skin} castShadow receiveShadow />
        {[1, -1].map((s, i) => (
          <group key={s} scale={[s, 1, 1]}>
            <mesh ref={(m) => { balls.current[i] = m; }} geometry={ball()} material={M.eyes[i]!.mat} position={EYE.p} rotation={[0, -YAW, 0]} scale={EYE.r} receiveShadow />
          </group>
        ))}
        <group ref={tongue} position={TONGUE}>
          <mesh geometry={G.bits.tongue} material={M.tongue} position={[0, -TONGUE[1], -TONGUE[2]]} castShadow receiveShadow />
        </group>
        {children ?? <mesh geometry={G.bits.shell} material={M.egg} position={egg.at} rotation={egg.turn} castShadow receiveShadow />}
      </group>
    </group>
  );
}
/** where the tongue hinges, in the mouth */
const TONGUE: [number, number, number] = [0, -51 * K, -78 * K];
/** default gaze: where the pupil sits on each ball (right eye, left eye: outward; then up); and the catch light's place on each ball */
const GAZE: [number, number, number] = [-0.44, -0.42, -0.02];
const SHINE: [[number, number], [number, number]] = [[-0.04, 0.38], [0.12, 0.38]];

/** One of the sheet's poses, breathing softly. */
function layPose(P: EmberPose, links: EmberLink[], t: number): number {
  P.blocks.forEach((b, i) => {
    const k = links[i]!;
    Object.assign(k, b);
    k.p = [b.p[0] + (t ? Math.sin(t * 1.5 - i * 0.6) * 0.008 * i : 0), b.p[1] + (t ? Math.sin(t * 1.7 - i * 0.3) * 0.006 * Math.max(0, 1 - i / 3) : 0), b.p[2]];
  });
  return P.blocks.length;
}

const SIDE = 0.86;
/** the row's taper, tail first */
const TAPER = [0.64, 0.8, 0.89];
/** Packs whole blocks nose to tail along the board path; their lengths stretch a little so the tail ends where the snake does. */
function layPath(f: SnakeFrame, links: EmberLink[], T: { X: Float32Array; Z: Float32Array }, t: number, st: { yaw: number; lean: number; first: boolean }, dt: number, hit: number): number {
  const { X, Z } = T;
  const n = Math.min(f.segments.length, MAX);
  const ease = f.t * f.t * (3 - 2 * f.t);
  for (let i = 0; i < n; i++) {
    const cur = f.segments[i] as Vec;
    const prev = f.prev[i] ?? cur;
    const jump = (i === 0 && f.teleported) || Math.abs(cur.x - prev.x) + Math.abs(cur.z - prev.z) > 1.5;
    X[i] = jump ? cur.x : prev.x + (cur.x - prev.x) * ease;
    Z[i] = jump ? cur.z : prev.z + (cur.z - prev.z) * ease;
  }
  let d = DIR_ANGLE[f.dir] - st.yaw;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  st.yaw += st.first ? d : d * Math.min(1, dt * 16);
  st.first = false;
  st.lean += ((f.still ? 0 : clampN(d * 0.5, 0.25)) - st.lean) * Math.min(1, dt * 10);
  if (n < 2) return 0;
  const raw = (s: number, A: Float32Array): number => {
    const a = Math.max(0, Math.min(n - 1, s));
    const i = Math.min(n - 2, Math.floor(a));
    const u = a - i;
    if (Math.abs(X[i + 1]! - X[i]!) + Math.abs(Z[i + 1]! - Z[i]!) > 1.6) return A[u < 0.5 ? i : i + 1]!;
    return A[i]! * (1 - u) + A[i + 1]! * u;
  };
  const at = (s: number, A: Float32Array): number => {
    const over = s - (n - 1);
    if (over > 0) return raw(n - 1, A) + (raw(n - 1, A) - raw(n - 2, A)) * over;
    return (raw(s - 0.24, A) + raw(s, A) * 2 + raw(s + 0.24, A)) / 4;
  };
  const from = 0.52;
  const room = n - 1 + 0.42 - from;
  let c = 0;
  let sum = 0;
  while (c < 2 || (sum < room / SIDE - 0.3 && c < MAX)) sum += TAPER[c++] ?? 1;
  const fit = room / sum;
  let s = from;
  let yaw = st.yaw;
  for (let i = 0; i < c; i++) {
    const size = TAPER[c - 1 - i] ?? 1;
    const k = links[i]!;
    k.l = size * fit;
    k.w = k.h = size * SIDE;
    const mid = s + k.l / 2;
    const ax = at(mid - 0.3, X) - at(mid + 0.3, X);
    const az = at(mid - 0.3, Z) - at(mid + 0.3, Z);
    const len = Math.hypot(ax, az);
    if (len > 1e-3 && len < 1.5) yaw = Math.atan2(-ax, -az);
    let side = hit * Math.sin(t * 60 + i) * 0.05;
    if (t && n > 2) side += Math.sin(t * 5 - mid * 0.6) * 0.04 * Math.min(1, mid / 3) + Math.sin(t * 7 - mid) * 0.09 * Math.max(0, (mid - n * 0.45) / (n * 0.55)) ** 2;
    k.p = [at(mid, X) + Math.cos(yaw) * side, -0.5 + k.h / 2 + (f.alive ? 0 : -0.05), at(mid, Z) - Math.sin(yaw) * side];
    k.yaw = yaw;
    k.pitch = 0;
    k.by = 0;
    s += k.l;
  }
  // blocks close up into wedges round a bend
  for (let i = 0; i < c; i++) {
    const turn = Math.sin(links[Math.min(c - 1, i + 1)]!.yaw - links[Math.max(0, i - 1)]!.yaw);
    links[i]!.bx = clampN(turn * (links[i]!.w / links[i]!.l) * (i && i < c - 1 ? 0.5 : 0.9), 0.7);
  }
  return c;
}
