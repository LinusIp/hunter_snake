/** Faceted ice for Glacier, traced from docs/concepts/12-skin-glacier-sheet.webp: flat facets with lit edges. */
import * as THREE from 'three';
import { geo, shared } from './clay.ts';

type V = [number, number, number];
/** One ring of a crystal: its centre and its corner offsets. */
interface Ring { at: V; r: [number, number]; turn?: number; tilt?: V }

/** Skins rings of `k` corners into flat triangles; each triangle carries its edges for the shader. */
function gem(rings: Ring[], k: number, tip: V, base?: V): THREE.BufferGeometry {
  const P: THREE.Vector3[][] = rings.map((g, j) => {
    const q = new THREE.Quaternion();
    if (g.tilt) q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...g.tilt).normalize());
    return Array.from({ length: k }, (_, i) => {
      const a = ((i + (j % 2) * 0.5) / k) * Math.PI * 2 + (g.turn ?? 0);
      return new THREE.Vector3(Math.cos(a) * g.r[0], 0, Math.sin(a) * g.r[1]).applyQuaternion(q).add(new THREE.Vector3(...g.at));
    });
  });
  const tri: THREE.Vector3[] = [];
  const T = new THREE.Vector3(...tip);
  for (let j = 0; j < P.length; j++) for (let i = 0; i < k; i++) {
    const a = P[j]!;
    const n = (i + 1) % k;
    const b = P[j + 1];
    if (!b) tri.push(a[i]!, T, a[n]!);
    else if (j % 2) tri.push(a[i]!, b[i]!, b[n]!, a[i]!, b[n]!, a[n]!);
    else tri.push(a[i]!, b[i]!, a[n]!, a[n]!, b[i]!, b[n]!);
  }
  if (base) for (let i = 0; i < k; i++) tri.push(new THREE.Vector3(...base), P[0]![i]!, P[0]![(i + 1) % k]!);
  const g = new THREE.BufferGeometry().setFromPoints(tri);
  const e = new Float32Array(tri.length * 3);
  for (let i = 0; i < tri.length; i++) e[i * 3 + (i % 3)] = 1;
  g.setAttribute('edge', new THREE.BufferAttribute(e, 3));
  g.computeVertexNormals();
  return g;
}
const join = (gs: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const out = new THREE.BufferGeometry();
  for (const key of ['position', 'normal', 'edge']) {
    const all = gs.map((g) => g.attributes[key]!.array as Float32Array);
    const a = new Float32Array(all.reduce((n, x) => n + x.length, 0));
    let o = 0;
    for (const x of all) { a.set(x, o); o += x.length; }
    out.setAttribute(key, new THREE.BufferAttribute(a, 3));
  }
  return out;
};

/** The right horn: the same sweep as the clay one, cut into facets. */
export const iceHorn = () => geo('ice-horn', () => {
  const path: [V, number][] = [[[0.27, 0.4, -0.06], 0.18], [[0.34, 0.58, 0.12], 0.17], [[0.41, 0.69, 0.34], 0.135], [[0.42, 0.79, 0.57], 0.09]];
  return gem(path.map(([at, r], i) => {
    const b = (path[i + 1] ?? [[0.37, 1.02, 0.95]])[0] as V;
    return { at, r: [r, r], tilt: [b[0] - at[0], b[1] - at[1], b[2] - at[2]] };
  }), 6, [0.37, 1.04, 0.97]);
});
/** The tall crystal in the middle of the crown, a smaller one behind, and an ear shard on each side. */
export const iceCrest = () => geo('ice-crest', () => {
  const ear = (s: number) => gem([{ at: [0.53 * s, 0.24, 0.36], r: [0.05, 0.07], tilt: [0.7 * s, 0.8, 0.5] }, { at: [0.64 * s, 0.38, 0.47], r: [0.085, 0.11], tilt: [0.6 * s, 0.8, 0.6] }], 5, [0.77 * s, 0.6, 0.68]);
  return join([
    gem([{ at: [0, 0.42, -0.1], r: [0.13, 0.09] }, { at: [0, 0.8, 0.02], r: [0.175, 0.1], tilt: [0, 1, 0.35] }], 6, [0, 1.12, 0.16]),
    gem([{ at: [0, 0.36, 0.2], r: [0.1, 0.09] }, { at: [0, 0.58, 0.32], r: [0.13, 0.09], tilt: [0, 1, 0.5] }], 5, [0, 0.8, 0.5]),
    ear(1), ear(-1),
  ]);
});
/** The back plate as a little ice crystal: a house-shaped peak with bevelled sides (base at y = 0). */
export const icePlate = () => geo('ice-plate', () => gem([
  { at: [0, -0.1, 0], r: [0.34, 0.36] }, { at: [0, 0.16, 0], r: [0.34, 0.36] }, { at: [0, 0.27, 0], r: [0.22, 0.24] },
], 6, [0, 0.36, 0]));
export const iceSpike = () => geo('ice-spike', () => gem([
  { at: [0, 0, -0.1], r: [0.34, 0.34], tilt: [0, 0, 1] }, { at: [0, 0, 0.18], r: [0.56, 0.56], tilt: [0, 0, 1] },
], 6, [0, 0, 1.4]));

/** Ice: cool and glassy, deeper in the middle of each facet, its edges catching the light. */
export const iceMat = () => shared('ice', () => {
  const m = new THREE.MeshPhysicalMaterial({ color: '#a9caf4', roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1, emissive: '#5f93e0', emissiveIntensity: 0.3, flatShading: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 edge;\nvarying vec3 vEdge;\nvarying vec3 vIceP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = edge; vIceP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vEdge; varying vec3 vIceP;
        float iceHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 ew = fwidth(vEdge) * 1.4;
        vec3 e3 = smoothstep(vec3(0.0), ew, vEdge);
        float iceEdge = 1.0 - min(min(e3.x, e3.y), e3.z);
        float deep = min(min(vEdge.x, vEdge.y), vEdge.z) * 3.0;
        // flaws frozen inside
        float fl = iceHash(floor(vIceP * 26.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.57, 0.92), deep * 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.97, 1.0), max(iceEdge * 0.85, smoothstep(0.86, 1.0, fl) * 0.45));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.75, 0.88, 1.0) * iceEdge * 0.3;');
  };
  m.customProgramCacheKey = () => 'ice';
  return m;
});

let frost: THREE.Texture | null = null;
/** Frost ferns and flecks for the wing webs, mapped flat over the wing's plane. */
export function frostTexture(): THREE.Texture {
  if (frost) return frost;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#9fc3ee';
  g.fillRect(0, 0, S, S);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '228,241,255' : '90,134,205'},${0.1 + rnd() * 0.28})`;
    g.beginPath();
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 4 + rnd() * 20;
    for (let k = 0; k < 5; k++) g.lineTo(x + Math.cos(k * 1.26 + rnd()) * r, y + Math.sin(k * 1.26 + rnd()) * r);
    g.fill();
  }
  g.lineCap = 'round';
  const fern = (x: number, y: number, a: number, l: number, d: number) => {
    const x2 = x + Math.cos(a) * l;
    const y2 = y + Math.sin(a) * l;
    g.strokeStyle = `rgba(240,248,255,${0.35 + 0.12 * d})`;
    g.lineWidth = d * 0.9;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x2, y2);
    g.stroke();
    if (d > 1) for (const s of [-1, 1]) for (const u of [0.4, 0.75]) fern(x + (x2 - x) * u, y + (y2 - y) * u, a + s * 0.9, l * 0.42, d - 1);
  };
  for (let i = 0; i < 16; i++) fern(rnd() * S, rnd() * S, rnd() * 6.3, 60 + rnd() * 70, 3);
  frost = new THREE.CanvasTexture(c);
  frost.colorSpace = THREE.SRGBColorSpace;
  return frost;
}
