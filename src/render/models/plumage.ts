/** Layered flame feathers, traced from docs/concepts/03-phoenix.webp: the wings, crest, ear fans and tail plume. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geo } from './clay.ts';
import { ARM, ARM_FAR, PLUME, WING, WING_FAR, type Blade, type Pt } from './traced.ts';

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

// ------------------------------------------------------------------ traced blades: the wings and the plume
/** Evenly spaced points along a smooth curve through `pts`. */
function along(pts: Pt[], n: number): THREE.Vector2[] {
  return new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(n);
}
/** Columns across a blade: the rolled rim, the swell, and a fine groove for the midrib. */
const COLS = [-1, -0.965, -0.86, -0.5, -0.09, 0, 0.09, 0.5, 0.86, 0.965, 1];
const ROWS = 16;
/** Builds thick, rounded blades from their traced outlines; `at` places a blade's point (x, y, height) in the mesh. */
function blades(list: Blade[], thick: number, at: (x: number, y: number, h: number) => V, root = 0): THREE.BufferGeometry {
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const count = [0, 0, 0];
  const rank = list.map((b) => b.l * 100 + count[b.l]!++);
  const outline = list.map((b) => [...along(b.up, 14), ...along(b.lo, 14).reverse()]);
  /** how far inside (negative) or outside a blade's outline a point lies */
  const edge = (o: THREE.Vector2[], x: number, y: number): number => {
    let d = 1e9;
    let inside = false;
    for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
      const a = o[i]!;
      const b = o[j]!;
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey || 1)));
      d = Math.min(d, Math.hypot(x - a.x - ex * t, y - a.y - ey * t));
      if (a.y > y !== b.y > y && x < (ex * (y - a.y)) / ey + a.x) inside = !inside;
    }
    return inside ? -d : d;
  };
  /** the soft shade a blade gathers where the ones above it press down */
  const shade = (self: number, x: number, y: number): number => {
    let s = 0;
    for (let i = 0; i < list.length; i++) if (rank[i]! > rank[self]!) s = Math.max(s, smooth(0.075, -0.02, edge(outline[i]!, x, y)));
    return s;
  };
  list.forEach((b, self) => {
    const k = rank[self]! % 100;
    const up = along([...b.up].reverse(), ROWS);
    const lo = along([...b.lo].reverse(), ROWS);
    // both callers map (x, y, height) onto a left-handed frame, so a clockwise outline is the one facing out
    const flip = (up[8]!.x - lo[8]!.x) * (up[16]!.y - up[0]!.y) - (up[8]!.y - lo[8]!.y) * (up[16]!.x - up[0]!.x) > 0;
    for (const face of [1, -1]) {
      const cols = face > 0 ? COLS : [-1, -0.9, 0, 0.9, 1];
      const base = P.length / 3;
      for (let u = 0; u <= ROWS; u++) {
        // rows crowd towards the tip, where the outline turns
        const t = 1 - (1 - u / ROWS) ** 1.25;
        const f = Math.min(ROWS - 1, Math.floor(t * ROWS));
        const e1 = up[f]!.clone().lerp(up[f + 1]!, t * ROWS - f);
        const e2 = lo[f]!.clone().lerp(lo[f + 1]!, t * ROWS - f);
        // clay has no razor edges: a little roundness all along, and a blunt rounded tip
        const ax = up[Math.min(ROWS, f + 1)]!.clone().add(lo[Math.min(ROWS, f + 1)]!).sub(up[Math.max(0, f - 1)]!).sub(lo[Math.max(0, f - 1)]!).normalize();
        const pad = 0.013 * Math.sqrt(1 - t ** 12);
        const side = Math.sign(ax.x * (lo[8]!.y - up[8]!.y) - ax.y * (lo[8]!.x - up[8]!.x)) * pad;
        e1.x += ax.y * side; e1.y -= ax.x * side;
        e2.x -= ax.y * side; e2.y += ax.x * side;
        const wide = e1.distanceTo(e2);
        for (const s of cols) {
          const m = (1 - s) / 2;
          const swell = Math.pow(Math.max(0, 1 - Math.abs(s) ** 3.2), 0.5);
          const rib = Math.abs(s) < 0.05 && face > 0 && t > 0.18 && t < 0.93;
          const full = Math.min(thick, wide * 0.3);
          const h = full * swell - (rib ? Math.min(0.011, full * 0.35) : 0);
          // shingled: each blade's upper edge rides over the one before, its tip lifts a little
          const z = b.l * 0.062 + k * 0.009 + s * Math.min(0.03, wide * 0.1) * (t < 0.9 ? 1 : (1 - t) * 10) + 0.035 * t * t;
          const x = e1.x + (e2.x - e1.x) * m;
          const y = e1.y + (e2.y - e1.y) * m;
          P.push(...at(x, y, z + face * h));
          // the colours meet in rounded patches, as if each tone were laid over the last
          const q = Math.max(0, t - 0.13 * s * s * (1 - t) * 2);
          const tone = q < 0.5 ? b.t[0] + (b.t[1] - b.t[0]) * smooth(0.14, 0.5, q) : b.t[1] + (b.t[2] - b.t[1]) * smooth(0.5, 0.92, q);
          const dark = face > 0 ? Math.max(shade(self, x, y), root * smooth(0.55, 0.05, Math.hypot(x, y)) * 0.8) : 0;
          C.push(tone, Math.max(rib ? 0.8 : 0, dark), Math.abs(s) > 0.94 ? 1 - dark : 0);
        }
      }
      const w = cols.length;
      for (let u = 0; u < ROWS; u++) for (let j = 0; j < w - 1; j++) {
        const q = base + u * w + j;
        if (face > 0 === flip) I.push(q, q + 1, q + w, q + 1, q + w + 1, q + w);
        else I.push(q, q + w, q + 1, q + 1, q + w, q + w + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A soft light round the blades that end bright: flat skirts that fade out from their edges. */
function halo(list: Blade[], reach: number, at: (x: number, y: number, h: number) => V): THREE.BufferGeometry {
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const N = 20;
  const count = [0, 0, 0];
  for (const b of list) {
    const low = b.l * 0.062 + count[b.l]!++ * 0.009;
    const hot = b.t[2] > 0.6 ? 1 : b.t[2] * 0.6;
    const line = [...along([...b.up].reverse(), N), ...along(b.lo, N).slice(1)];
    const mid = line.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(line.length);
    const turn = Math.sign(line.reduce((a, p, i) => { const q = line[(i + 1) % line.length]!; return a + (p.x - mid.x) * (q.y - mid.y) - (p.y - mid.y) * (q.x - mid.x); }, 0));
    const base = P.length / 3;
    line.forEach((p, i) => {
      const a = line[Math.max(0, i - 1)]!;
      const c = line[Math.min(line.length - 1, i + 1)]!;
      const l = Math.hypot(c.x - a.x, c.y - a.y) || 1;
      // at the point itself the normal is the blade's own direction
      const nx = (turn * (c.y - a.y)) / l;
      const ny = (-turn * (c.x - a.x)) / l;
      const t = 1 - Math.abs(i - N) / N;
      for (const [d, f] of [[-0.15, 0], [0, 0.95], [0.12, 0.62], [0.36, 0.26], [1, 0]] as const) {
        P.push(...at(p.x + nx * d * reach, p.y + ny * d * reach, low));
        C.push(1, 1, 1, f * hot * smooth(0.25, 0.75, t));
      }
    });
    for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < 4; j++) {
      const q = base + i * 5 + j;
      I.push(q, q + 1, q + 5, q + 1, q + 6, q + 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
  g.setIndex(I);
  return g;
}
export const wingHalo = (far = false) => geo(`plumage-halo-${far}`, () => halo((far ? WING_FAR : WING).filter((b) => b.l === 0), 0.1, (x, y, h) => [x, y, 0.1 - h]));
export const plumeHalo = () => geo('plumage-tail-halo', () => halo(PLUME.filter((b) => b.l < 2), 0.13, (x, y, h) => [x, h - 0.1, y]));
export const haloMat = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });

/** A wing in its own plane (x out, y up), shoulder at the origin, face to -z (forward); the far one is its partly turned twin. */
export const featherWing = (far = false) => geo(`plumage-wing-${far}`, () => blades(far ? WING_FAR : WING, 0.03, (x, y, h) => [x, y, 0.1 - h], 1));
/** The arm along the wing's leading edge: squarish and ringed at the shoulder, red and smooth up to its hooked point. */
export const wingArm = (far = false) => geo(`plumage-arm-${far}`, () => {
  const A = far ? ARM_FAR : ARM;
  const N = 200;
  const up = along([...A.up].reverse(), N);
  const lo = along([...A.lo].reverse(), N);
  const seams = far ? [0.17, 0.27, 0.36, 0.47] : [0.1, 0.24, 0.35, 0.46];
  const ts = Array.from({ length: 41 }, (_, i) => i / 40).filter((t) => seams.every((s) => Math.abs(s - t) > 0.014));
  for (const s of seams) ts.push(s - 0.012, s - 0.004, s, s + 0.004, s + 0.012);
  ts.sort((a, b) => a - b);
  const M = 18;
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  for (const t of ts) {
    const a = up[Math.round(t * N)]!;
    const b = lo[Math.round(t * N)]!;
    const ring = seams.some((s) => Math.abs(s - t) < 0.002);
    const w = (a.distanceTo(b) / 2) * (ring ? 0.93 : 1) + 0.002;
    const d = Math.min(0.13, w * 0.95);
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    const dx = (a.x - b.x) / (2 * w);
    const dy = (a.y - b.y) / (2 * w);
    for (let j = 0; j <= M; j++) {
      const q = (j / M) * Math.PI * 2;
      const e = 0.7; // squarer than a tube
      const c = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** e;
      const s = Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** e;
      P.push(cx + dx * w * c, cy + dy * w * c, -0.02 - d * s);
      C.push(smooth(0.4, 0.68, t), ring ? 1 : 0, 0);
    }
  }
  for (let i = 0; i < ts.length - 1; i++) for (let j = 0; j < M; j++) {
    const q = i * (M + 1) + j;
    I.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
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
/** The plume at the end of the tail, pointing back along +z, its face up; a smaller fan droops behind it for fullness. */
export const tailPlume = () => geo('plumage-tail', () => {
  const at = (x: number, y: number, h: number): V => [x, h - 0.1, y];
  const face = blades(PLUME, 0.035, at);
  const under = blades(PLUME.filter((b) => b.l < 2).map((b): Blade => ({ ...b, l: 0, up: b.up.map(([x, y]) => [-x * 0.7, y * 0.7]), lo: b.lo.map(([x, y]) => [-x * 0.7, y * 0.7]) })), 0.03, (x, y, h) => at(x, y, h - 0.07 - y * 0.35));
  return mergeGeometries([face, under])!;
});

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
        // tones settle into soft-edged steps, like washes of glaze
        float ft = vTone.x * 7.0;
        ft = mix(vTone.x, (floor(ft) + smoothstep(0.3, 0.7, fract(ft))) / 7.0, 0.65);
        vec3 fc = mix(mix(f0, f1, smoothstep(0.0, 0.5, ft)), f2, smoothstep(0.45, 1.0, ft));
        fc *= mix(vec3(1.0), vec3(0.66, 0.42, 0.34), clamp(vTone.y, 0.0, 1.0) * 0.85);
        fc = mix(fc, mix(f2, vec3(1.0, 0.95, 0.7), 0.4), smoothstep(0.2, 0.9, vTone.z) * smoothstep(0.1, 0.7, ft) * 0.6);
        diffuseColor.rgb *= fc;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fc * fGlow * (0.5 + vTone.x + vTone.z * 2.0 * smoothstep(0.1, 0.7, vTone.x)) * (1.0 - 0.6 * vTone.y);');
  };
  m.customProgramCacheKey = () => 'feather-clay';
  return m;
}

/**
 * The feathered dragons' body clay: blocks curve with the spine instead of only wedging, the belly is satin and
 * catches the light, and a warm glow lies in the seams and along the rims.
 */
export function gilded(m: THREE.MeshStandardMaterial, glow: number, warm: string): THREE.MeshStandardMaterial {
  const own = m.onBeforeCompile;
  if (m instanceof THREE.MeshPhysicalMaterial) m.sheen = 0.1;
  const u = { gGlow: { value: glow }, gWarm: { value: new THREE.Color(warm) } };
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('transformed.z *= 1.0 + dot(bend, position.xy);', 'transformed.z *= 1.0 + dot(bend, position.xy);\ntransformed.xy -= bend * position.z * position.z * 0.36;');
    // the belly meets the back at one height: cut the colours there in the shader, crisper than the mesh could
    s.fragmentShader = s.fragmentShader.replaceAll('vRegion.r', 'gBelly').replaceAll('vRegion.g', 'gSeam')
      .replace('#include <common>', `#include <common>
        uniform float gGlow; uniform vec3 gWarm;
        #define gBelly smoothstep(-0.160, -0.170, vClayP.y)
        #define gSeam (smoothstep(0.03, 0.0, abs(vClayP.y + 0.165)) * 0.8)
        float gHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
      // light gathers in the seam instead of shade
      .replace('float occ = vRegion.a;', 'float occ = mix(vRegion.a, 1.0, smoothstep(0.1, 0.0, abs(vClayP.y + 0.165)) * 0.85);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor - 0.12 * vRegion.b, 0.34, gBelly);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.12, gBelly);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        diffuseColor.rgb *= 1.0 + vRegion.b * vec3(0.22, 0.3, 0.26);
        // gold dust in the belly's clay; it melts away before it could shimmer at a distance
        vec3 gp = vClayP * 72.0;
        float fine = clamp(1.3 - length(fwidth(gp)), 0.0, 1.0) * gBelly;
        float dust = gHash(floor(gp));
        diffuseColor.rgb *= 1.0 + fine * ((dust - 0.5) * 0.16 + step(0.93, dust) * 0.22);
        // pale where it faces the sky, and lit warm from the glow below
        float sky = dot(normal, viewMatrix[1].xyz) * 0.5 + 0.5;
        diffuseColor.rgb *= mix(vec3(1.0), mix(mix(vec3(1.0, 1.25, 0.9), vec3(0.86, 0.66, 0.4), gBelly), mix(vec3(1.0), vec3(1.06, 1.16, 1.3), gBelly), smoothstep(0.1, 0.85, sky)), min(1.0, gGlow * 2.0));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
        totalEmissiveRadiance += gWarm * gGlow * (gSeam * 0.9 + rim * 1.1);`);
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-gilded`;
  return m;
}
