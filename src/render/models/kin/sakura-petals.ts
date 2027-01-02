/** Everything on the sakura dragon that grows: petals of soft clay, for its blossoms, crest, wings and tail. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geo, shared } from '../clay.ts';
import { keeping } from '../sculpt.ts';

export type V3 = [number, number, number];
/** colours along a petal: [distance from its root 0..1, colour], and the paler colour its rim takes */
export type Tint = { run: [number, string][]; rim?: string; rib?: number; /** shade in the furrows halfway to the rims */ streak?: number; /** light of its own, for the petals that glow */ lit?: number; /** a thin line of light along both edges */ edge?: string };
export interface Petal {
  /** the middle line from root to tip */
  line: V3[];
  /** half its width along that line */
  half: number[];
  /** where its face looks */
  face: V3;
  tint: Tint;
  thick?: number;
  /** how far the rims curl up towards the face, as a part of the width */
  cup?: number;
  /** how far the middle of the tip is pinched in */
  notch?: number;
  /** from here on the sides close in a full round curve instead of running to a point */
  blunt?: number;
  rows?: number;
}
const smooth = THREE.MathUtils.smoothstep;
/** around a petal: across its face from rim to rim, then back underneath */
const ACROSS: [s: number, h: number][] = [[-1, 0], [-0.9, 0.55], [-0.5, 0.95], [-0.07, 1], [0, 0.72], [0.07, 1], [0.5, 0.95], [0.9, 0.55], [1, 0], [0.75, -0.5], [0, -0.7], [-0.75, -0.5]];

/** the same for low quality */
const FEW: typeof ACROSS = [[-1, 0], [-0.5, 0.95], [0, 0.8], [0.5, 0.95], [1, 0], [0, -0.7]];

export function petal(p: Petal, low = false): THREE.BufferGeometry {
  const around = low ? FEW : ACROSS;
  const M = around.length;
  const N = Math.ceil((p.rows ?? 10) * (low ? 0.45 : 1));
  const line = new THREE.CatmullRomCurve3(p.line.map((v) => new THREE.Vector3(...v)), false, 'centripetal');
  const half = new THREE.SplineCurve(p.half.map((w, i) => new THREE.Vector2(i, w)));
  const face = new THREE.Vector3(...p.face).normalize();
  const stops = p.tint.run.map(([t, c]) => [t, new THREE.Color(c)] as const);
  const rim = new THREE.Color(p.tint.rim ?? p.tint.run.at(-1)![1]);
  const edge = p.tint.edge ? new THREE.Color(p.tint.edge) : null;
  const size = Math.max(...p.half);
  const thick = Math.min(p.thick ?? 0.03, size * 0.45);
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const [c, t3, w, n, v] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  const col = new THREE.Color();
  for (let u = 0; u <= N; u++) {
    const t = 1 - (1 - u / N) ** (p.blunt ? 2.1 : 1.5); // rows crowd towards the tip, where the outline turns
    line.getPoint(t, c);
    line.getTangent(t, t3);
    w.crossVectors(t3, face).normalize();
    n.crossVectors(w, t3).normalize();
    const cap = p.blunt && t > p.blunt ? Math.sqrt(Math.max(0, 1 - ((t - p.blunt) / (1 - p.blunt)) ** 2)) : 1;
    const wide = Math.max(0, half.getPoint(p.blunt ? Math.min(t, p.blunt) : t).y) * cap * (u === N ? 0 : 1);
    const h = Math.min(thick, wide * 0.6 + 0.002) * (u === N ? 0 : 1);
    for (const [s, up] of around) {
      const a = Math.abs(s);
      const rib = a < 0.05 && up > 0 ? 1 - smooth(t, 0.7, 0.95) : 0;
      v.copy(c).addScaledVector(w, s * wide).addScaledVector(n, h * (up > 0 ? up + (1 - 0.72) * (a < 0.05 ? 1 - rib : 0) : up) + (p.cup ?? 0.15) * wide * s * s);
      v.addScaledVector(t3, -smooth(t, 0.6, 1) * (p.notch ?? 0) * Math.exp(-(((s * wide) / size / 0.28) ** 2)));
      P.push(v.x, v.y, v.z);
      let k = 0;
      while (k < stops.length - 2 && t > stops[k + 1]![0]) k++;
      const [t0, c0] = stops[k]!;
      const [t1, c1] = stops[Math.min(k + 1, stops.length - 1)]!;
      col.copy(c0).lerp(c1, t1 > t0 ? THREE.MathUtils.clamp((t - t0) / (t1 - t0), 0, 1) : 0);
      col.lerp(rim, Math.max(smooth(a, 0.6, 1) * smooth(t, 0.15, 0.6) * 0.75, smooth(t, 0.9, 1) * 0.5));
      if (edge && a > 0.8) col.lerp(edge, (a === 1 ? 0.95 : 0.3) * smooth(t, 0.1, 0.5));
      col.multiplyScalar((1 - (p.tint.rib ?? 0.14) * rib * smooth(t, 0.02, 0.2)) * (1 - (a === 0.5 && up > 0 ? (p.tint.streak ?? 0) * (1 - smooth(t, 0.5, 1)) : 0)) * (up < 0 ? 0.9 : 1) * (1 + (p.tint.lit ?? 0)));
      C.push(col.r, col.g, col.b);
    }
  }
  for (let u = 0; u < N; u++) for (let k = 0; k < M; k++) {
    const q = u * M;
    const k1 = (k + 1) % M;
    I.push(q + k, q + k + M, q + k1, q + k1, q + k + M, q + k1 + M);
  }
  return solid(P, C, I);
}
export function solid(P: number[], C: number[], I: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/** a round bead of one colour */
export function bead(at: V3, r: V3, color: string, fine = 8): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, fine, Math.ceil(fine * 0.6)).scale(...r).translate(...at);
  g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position!.count }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
}
export const bunch = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts)!;

export const PINK: Tint = { run: [[0, '#d8345c'], [0.2, '#f4689a'], [0.5, '#ff9cc2'], [0.75, '#ffc2da'], [1, '#fff0f5']], rim: '#ffe6f2' };
export const PALE: Tint = { run: [[0, '#e0506f'], [0.16, '#f78fb0'], [0.42, '#ffc0d4'], [1, '#ffdfe8']], rim: '#fff2f4' };
/** a blossom in the shade */
export const DEEP: Tint = { run: [[0, '#b82c5c'], [0.3, '#dc5a8c'], [0.7, '#f088b0'], [1, '#ffb4d0']], rim: '#ffc4da' };
/** One cherry blossom of radius 1, facing +y: five notched petals round a deep pink heart. */
export function blossom(tint = PINK, rows = 9, stamens = true, low = false): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const at = (r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
    // every other petal lies a little higher, so that they overlap without fighting
    const y = [0, 0.035, 0.01, 0.045, 0.02][i]!;
    parts.push(petal({ line: [at(0.03, y), at(0.36, 0.09 + y), at(0.7, 0.15 + y), at(1, 0.13 + y)], half: [0.1, 0.29, 0.385, 0.33, 0.14], face: [0, 1, 0], tint, thick: 0.075, cup: 0.2, notch: 0.05, blunt: 0.84, rows }, low));
  }
  parts.push(bead([0, 0.05, 0], [0.1, 0.07, 0.1], '#b02848', low ? 5 : 8));
  if (stamens && !low) for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * Math.PI * 2;
    parts.push(bead([Math.cos(a) * 0.17, 0.12, Math.sin(a) * 0.17], [0.03, 0.03, 0.03], '#f58fa8', 5));
  }
  return bunch(parts);
}
/** ...set somewhere: its middle, where it looks, its radius and its turn. */
export function bloom(at: V3, look: V3, r: number, turn = 0, tint = PINK, rows = 9, low = false): THREE.BufferGeometry {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...look).normalize());
  return blossom(tint, rows, true, low).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn)), new THREE.Vector3(r, r, r)));
}

/** Petal clay: matt, its colours on the vertices, and a little light shining through so that no fold goes grey. A new one each time. */
export function petalClay(low: boolean): THREE.Material {
  const m = low ? new THREE.MeshStandardMaterial({ vertexColors: true }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, sheen: 0.2, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffdce6'), specularIntensity: 0.5 });
  m.roughness = 0.5;
  m.onBeforeCompile = (s) => {
    // a petal's rim is thinner than a pixel: read inside the triangle only, or its colour and shading run off the scale there, as dark specks
    for (const [k, parts] of [['vertexShader', ['color_pars_vertex', 'normal_pars_vertex']], ['fragmentShader', ['color_pars_fragment', 'normal_pars_fragment']]] as const) {
      for (const p of parts) s[k] = s[k].replace(`#include <${p}>`, THREE.ShaderChunk[p].replaceAll('varying ', 'centroid varying '));
    }
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * mix(vec3(1.0, 0.78, 1.05), vec3(0.96, 0.95, 1.0), step(1.0, vColor.r)) * (0.26 + 1.6 * max(0.0, max(vColor.r, vColor.g) - 1.0)) + vec3(0.34, 0.19, 0.26) * vColor.r * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5);');
  };
  m.customProgramCacheKey = () => 'sakura-petal5';
  return keeping(m);
}
/** the same one for all that neither folds nor flaps */
export const petals = (low = false): THREE.Material => shared(`sakura-petal-${low}`, () => petalClay(low));
export const once = (key: string, make: () => THREE.BufferGeometry) => geo(`sakura-${key}`, make);
