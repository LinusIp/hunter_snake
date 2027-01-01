/** Layered flame feathers, traced from docs/concepts/03-phoenix.webp: the wings, crest, ear fans and tail plume. */
import * as THREE from 'three';
import { geo } from './clay.ts';

type V = [number, number, number];
/** One feather: quill, tip, how far its middle bows aside, width, and its tones (0 quill colour .. 1 tip colour). */
interface F { a: V; b: V; bow?: number; w: number; t0: number; t1: number; z?: number }

/** A cupped leaf with a raised rim of light, a midrib and a hooked point; `n` is the side it faces. */
function feather(f: F, n: THREE.Vector3): { p: number[]; c: number[]; i: number[] } {
  const A = new THREE.Vector3(...f.a);
  const B = new THREE.Vector3(...f.b);
  const dir = B.clone().sub(A);
  const len = dir.length();
  dir.normalize();
  const side = new THREE.Vector3().crossVectors(n, dir).normalize();
  const N = 12;
  const M = 6;
  const p: number[] = [];
  const c: number[] = [];
  const i: number[] = [];
  const v = new THREE.Vector3();
  for (const face of [1, -1]) {
    const base = p.length / 3;
    for (let u = 0; u <= N; u++) {
      const t = u / N;
      const wide = f.w * 1.32 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9) ** 0.8), 0.8) * (1 - t ** 9);
      for (let k = 0; k <= M; k++) {
        const s = (k / M) * 2 - 1;
        v.copy(A).addScaledVector(dir, t * len).addScaledVector(side, s * wide * 0.5 + (f.bow ?? 0) * len * (4 * t * (1 - t) - (t > 0.75 ? (t - 0.75) * 1.2 : 0)));
        const puff = 0.022 * (1 - s * s) * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.004;
        v.addScaledVector(n, face * (puff - (Math.abs(s) < 0.1 ? 0.008 : 0)) + (f.z ?? 0) - s * s * wide * 0.12);
        p.push(v.x, v.y, v.z);
        // tone along the feather; a darker rib; a lit rim
        c.push(f.t0 + (f.t1 - f.t0) * t ** 0.8, Math.abs(s) < 0.1 && t > 0.06 && t < 0.92 ? 1 : 0, Math.abs(s) > 0.9 ? 1 : 0);
      }
    }
    const w = M + 1;
    for (let u = 0; u < N; u++) for (let k = 0; k < M; k++) {
      const q = base + u * w + k;
      if (face > 0) i.push(q, q + 1, q + w, q + 1, q + w + 1, q + w);
      else i.push(q, q + w, q + 1, q + 1, q + w, q + w + 1);
    }
  }
  return { p, c, i };
}
function plume(fs: F[], n: V | ((f: F) => V)): THREE.BufferGeometry {
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  for (const f of fs) {
    const r = feather(f, new THREE.Vector3(...(typeof n === 'function' ? n(f) : n)).normalize());
    const o = P.length / 3;
    P.push(...r.p);
    C.push(...r.c);
    I.push(...r.i.map((x) => x + o));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** The right wing in its own plane (x out, y up), shoulder at the origin; three layers, longest at the back. */
export const featherWing = () => geo('plumage-wing', () => {
  const row = (z: number, list: [number, number, number, number, number, number, number, number?][]): F[] => list.map(([x0, y0, x1, y1, w, t0, t1, bow], i) => ({ a: [x0, y0, 0], b: [x1, y1, 0], w, t0, t1, bow: bow ?? 0.05, z: z + i * 0.006 }));
  return plume([
    ...row(-0.05, [[1.05, 1.2, 1.64, 2.16, 0.42, 0.75, 1, 0.1], [0.98, 1.05, 2.06, 1.98, 0.42, 0, 0.35, 0.09], [0.9, 0.9, 2.08, 1.08, 0.38, 0.55, 1, 0.08], [0.85, 0.72, 1.84, 0.36, 0.36, 0.5, 1, 0.07], [0.72, 0.5, 1.45, -0.06, 0.32, 0.2, 0.75, 0.06], [0.58, 0.32, 1.09, -0.34, 0.29, 0.15, 0.6, 0.05], [0.4, 0.18, 0.74, -0.46, 0.26, 0.1, 0.55, 0.04], [0.22, 0.08, 0.38, -0.5, 0.23, 0.05, 0.45, 0.03]]),
    ...row(0.02, [[0.98, 1.3, 1.5, 1.42, 0.3, 0.1, 0.5], [0.9, 1.1, 1.66, 1.17, 0.32, 0.5, 0.95], [0.82, 0.9, 1.38, 0.6, 0.3, 0.45, 0.9], [0.7, 0.68, 1.1, 0.2, 0.27, 0.4, 0.85], [0.54, 0.46, 0.8, -0.06, 0.24, 0.3, 0.7], [0.36, 0.28, 0.52, -0.18, 0.2, 0.2, 0.55]]),
    ...row(0.08, [[0.84, 1.18, 1.28, 1.02, 0.23, 0.35, 0.8], [0.74, 0.98, 1.08, 0.64, 0.22, 0.35, 0.8], [0.62, 0.76, 0.86, 0.36, 0.2, 0.3, 0.7], [0.46, 0.54, 0.6, 0.14, 0.18, 0.2, 0.6]]),
  ], [0, 0, 1]);
});
/** The arm along the wing's leading edge: thick at the shoulder, sweeping up to a point. */
export const wingArm = () => geo('plumage-arm', () => {
  const path = new THREE.CatmullRomCurve3([[0, 0, 0.03], [0.3, 0.2, 0.06], [0.58, 0.62, 0.08], [0.78, 1.15, 0.08], [1.0, 1.52, 0.05], [1.2, 1.72, 0]].map((v) => new THREE.Vector3(...(v as V))));
  const N = 54;
  const g = new THREE.TubeGeometry(path, N, 1, 12, false);
  const p = g.attributes.position as THREE.BufferAttribute;
  const tone = new Float32Array(p.count * 3);
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    path.getPointAt(t, c);
    const ring = Math.exp(-((((t * 9) % 1) - 0.5) ** 2) / 0.004) * (t < 0.62 ? 1 : 0);
    const r = (0.165 * (1 - t) ** 0.62 + 0.012) * (1 - ring * 0.07);
    for (let j = 0; j <= 12; j++) {
      const k = i * 13 + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
      tone.set([t, ring, 0], k * 3);
    }
  }
  g.setAttribute('tone', new THREE.BufferAttribute(tone, 3));
  g.computeVertexNormals();
  return g;
});
/** The crest: a tall flame swept up and back, leaves fanning to each side; head space. */
export const crest = (horned: boolean) => geo(`plumage-crest-${horned}`, () => {
  const L = (s: number): F[] => horned
    ? [{ a: [0.07 * s, 0.5, -0.2], b: [0.2 * s, 0.86, 0.1], w: 0.24, t0: 0.15, t1: 0.7, bow: 0.06 * s }, { a: [0.1 * s, 0.5, 0], b: [0.24 * s, 0.76, 0.36], w: 0.22, t0: 0.05, t1: 0.5, bow: 0.05 * s }]
    : [
        { a: [0.08 * s, 0.5, -0.22], b: [0.3 * s, 1.16, 0.1], w: 0.28, t0: 0.5, t1: 0.95, bow: 0.1 * s },
        { a: [0.16 * s, 0.5, -0.16], b: [0.6 * s, 1.2, 0.2], w: 0.32, t0: 0, t1: 0.35, bow: 0.14 * s },
        { a: [0.24 * s, 0.48, -0.16], b: [0.72 * s, 0.84, 0.16], w: 0.27, t0: 0, t1: 0.3, bow: 0.12 * s },
        { a: [0.12 * s, 0.5, 0.05], b: [0.34 * s, 1.0, 0.45], w: 0.3, t0: 0.2, t1: 0.6, bow: 0.1 * s },
      ];
  return plume([
    { a: [0, 0.5, -0.3], b: [0, horned ? 0.98 : 1.3, horned ? 0.05 : -0.02], w: horned ? 0.3 : 0.34, t0: 0.6, t1: 1, z: 0.05 },
    { a: [0, 0.5, -0.1], b: [0, horned ? 0.88 : 1.1, 0.35], w: 0.3, t0: 0.3, t1: 0.8 },
    { a: [0, 0.48, 0.15], b: [0, 0.78, 0.66], w: 0.28, t0: 0.1, t1: 0.6 },
    ...L(1), ...L(-1),
  ], (f) => [f.a[0] * 1.5, 0.35, -1]);
});
/** A fan of small feathers behind each cheek. */
export const earFans = () => geo('plumage-ears', () => plume([1, -1].flatMap((s) => [[0.95, 0.62, 0.3, 0.26], [1.05, 0.34, 0.36, 0.24], [1.02, 0.1, 0.36, 0.21], [0.92, -0.08, 0.32, 0.18]].map(([x, y, z, w], i): F => ({ a: [0.54 * s, 0.16 - i * 0.05, 0.2], b: [x! * s, y!, z!], w: w!, t0: 0, t1: 0.4, bow: 0.07 * s, z: -i * 0.01 }))), [0, 0.1, -1]));
/** The plume at the end of the tail, pointing back along +z. */
export const tailPlume = () => geo('plumage-tail', () => plume([[-0.5, 0.25, 0.95, 0.4, 0.9], [0.5, 0.25, 0.95, 0.4, 0.9], [-0.3, 0.5, 1.15, 0, 0.6], [0.3, 0.5, 1.15, 0, 0.6], [0, 0.62, 1.05, 0.1, 0.8], [-0.2, 0.1, 1.3, 0.5, 1], [0.2, 0.1, 1.3, 0.5, 1], [0, 0.3, 1.45, 0.2, 0.9]].map(([x, y, z, t0, t1], i): F => ({ a: [x! * 0.2, 0, 0], b: [x!, y!, z!], w: 0.34, t0: t0!, t1: t1!, bow: 0.08 * Math.sign(x!), z: i * 0.008 })), [0, 1, -0.2]));

/** Feather clay: quill, middle and tip colours along each feather, a shaded rib, and a glowing rim. */
export function featherClay(c: [string, string, string], glow = 0.12, low = false): THREE.MeshStandardMaterial {
  const m = low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ sheen: 0.3, sheenRoughness: 0.5 });
  m.roughness = 0.5;
  m.side = THREE.DoubleSide;
  const u = { f0: { value: new THREE.Color(c[0]) }, f1: { value: new THREE.Color(c[1]) }, f2: { value: new THREE.Color(c[2]) }, fGlow: { value: glow } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tone;\nvarying vec3 vTone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = tone;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTone;\nuniform vec3 f0; uniform vec3 f1; uniform vec3 f2; uniform float fGlow;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 fc = mix(mix(f0, f1, smoothstep(0.0, 0.5, vTone.x)), f2, smoothstep(0.45, 1.0, vTone.x));
        fc = mix(fc, fc * 0.68, vTone.y * 0.7);
        fc = mix(fc, mix(fc, f2, 0.45), vTone.z * 0.6);
        diffuseColor.rgb *= fc;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fc * fGlow * (0.5 + vTone.x);');
  };
  m.customProgramCacheKey = () => 'feather-clay';
  return m;
}
