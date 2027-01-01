/**
 * Shared pieces for the procedural models: the soft clay material (with the darker underside band that every
 * body block and head wears), glossy eyes, and geometry helpers. Everything here is cached and shared, so a
 * snake of 200 blocks still costs a handful of draw calls.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------- materials

export interface ClayOptions {
  color?: THREE.ColorRepresentation;
  /** Colour of the underside band, as a multiplier of the top colour (so per-block shades carry through). */
  band?: THREE.ColorRepresentation | null;
  /** Height (object space) where the band starts, and the softness of its edge. */
  bandAt?: number;
  bandSoft?: number;
  roughness?: number;
  metalness?: number;
  sheen?: number;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  vertexColors?: boolean;
  /** Cheap path for low quality: MeshStandardMaterial without sheen or clearcoat. */
  low?: boolean;
  map?: THREE.Texture | null;
  transparent?: boolean;
  opacity?: number;
  flatShading?: boolean;
}

/**
 * Soft satin clay. With `band`, the lower part of each mesh (below `bandAt` in the mesh's own space, before
 * instancing) takes the band colour, with a soft edge and a faint groove, like the maroon belly of the dragon.
 */
export function clay(o: ClayOptions = {}): THREE.MeshStandardMaterial {
  const m = o.low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial();
  m.color.set(o.color ?? '#ffffff');
  m.roughness = o.roughness ?? 0.62;
  m.metalness = o.metalness ?? 0;
  if (o.map) m.map = o.map;
  if (o.emissive) {
    m.emissive.set(o.emissive);
    m.emissiveIntensity = o.emissiveIntensity ?? 1;
  }
  if (o.vertexColors) m.vertexColors = true;
  if (o.transparent) {
    m.transparent = true;
    m.opacity = o.opacity ?? 1;
    m.depthWrite = (o.opacity ?? 1) > 0.9;
  }
  if (o.flatShading) m.flatShading = true;
  if (m instanceof THREE.MeshPhysicalMaterial) {
    // a soft satin sheen at grazing angles, the look of the clay in the concept art
    m.sheen = o.sheen ?? 0.55;
    m.sheenRoughness = 0.55;
    m.sheenColor.set('#fff3e6');
  }
  if (o.band) withBand(m, new THREE.Color(o.band), o.bandAt ?? -0.12, o.bandSoft ?? 0.035);
  return m;
}

/** Adds the underside band to a standard material (see `clay`). */
export function withBand(m: THREE.MeshStandardMaterial, mul: THREE.Color, at: number, soft: number): void {
  const uniforms = { uBandMul: { value: mul }, uBandAt: { value: at }, uBandSoft: { value: soft }, uBandGlow: { value: new THREE.Color(0, 0, 0) } };
  m.userData.band = uniforms;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vBandY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBandY = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBandY;\nuniform vec3 uBandMul;\nuniform float uBandAt;\nuniform float uBandSoft;\nuniform vec3 uBandGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uBandGlow * bandK;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float bandK = 1.0 - smoothstep(uBandAt - uBandSoft, uBandAt + uBandSoft, vBandY);
        float groove = 1.0 - 0.22 * exp(-pow((vBandY - uBandAt) / (uBandSoft * 0.9), 2.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uBandMul, bandK) * groove;`,
      );
  };
  m.customProgramCacheKey = () => `band-${mul.getHexString()}-${at}-${soft}`;
}

/** The band multiplier that turns `top` into `band`. */
export function bandMul(top: THREE.ColorRepresentation, band: THREE.ColorRepresentation): THREE.Color {
  const a = new THREE.Color(top);
  const b = new THREE.Color(band);
  return new THREE.Color(b.r / Math.max(0.02, a.r), b.g / Math.max(0.02, a.g), b.b / Math.max(0.02, a.b));
}

const cache = new Map<string, THREE.Material>();
/** A shared material by key: made once, never disposed (they are tiny and reused by every model). */
export function shared<T extends THREE.Material>(key: string, make: () => T): T {
  let m = cache.get(key) as T | undefined;
  if (!m) cache.set(key, (m = make()));
  return m;
}

export const gloss = (color: THREE.ColorRepresentation, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  shared(`gloss-${String(color)}-${JSON.stringify(extra)}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, ...extra }));
export const matte = (color: THREE.ColorRepresentation, roughness = 0.62, metalness = 0) =>
  shared(`clay-${String(color)}-${roughness}-${metalness}`, () => clay({ color, roughness, metalness }));
export const glow = (color: THREE.ColorRepresentation, intensity = 1.6) =>
  shared(`glow-${String(color)}-${intensity}`, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4, toneMapped: true }));
export const basic = (color: THREE.ColorRepresentation) => shared(`basic-${String(color)}`, () => new THREE.MeshBasicMaterial({ color }));

// ---------------------------------------------------------------- geometry helpers

const geoCache = new Map<string, THREE.BufferGeometry>();
/** A shared geometry by key. */
export function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key) as T | undefined;
  if (!g) geoCache.set(key, (g = make()));
  return g;
}

/** A bevelled block that narrows towards the front (-z) and whose top drops towards the front. */
export function wedge(w: number, h: number, l: number, r: number, narrow: number, drop: number, segs = 4): THREE.BufferGeometry {
  const g = new RoundedBoxGeometry(w, h, l, segs, r);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const k = 0.5 - pos.getZ(i) / l;
    pos.setX(i, pos.getX(i) * (1 - narrow * k));
    if (pos.getY(i) > 0) pos.setY(i, pos.getY(i) * (1 - drop * k));
  }
  g.computeVertexNormals();
  return g;
}

/** Pushes a box's vertices outwards into a soft pillow (the concept's chunky clay blocks). */
export function pillow(g: THREE.BufferGeometry, amount: number): THREE.BufferGeometry {
  g.computeBoundingBox();
  const bb = g.boundingBox as THREE.Box3;
  const half = new THREE.Vector3();
  bb.getSize(half).multiplyScalar(0.5);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / half.x;
    const y = pos.getY(i) / half.y;
    const z = pos.getZ(i) / half.z;
    // faces bulge in their middle
    pos.setX(i, pos.getX(i) * (1 + amount * (1 - y * y) * (1 - z * z)));
    pos.setY(i, pos.getY(i) * (1 + amount * 0.6 * (1 - x * x) * (1 - z * z)));
    pos.setZ(i, pos.getZ(i) * (1 + amount * 0.5 * (1 - x * x) * (1 - y * y)));
  }
  g.computeVertexNormals();
  return g;
}

/** A tube through the points that narrows from r0 to r1; `ridges` adds rings along it (horns). */
export function taperedTube(points: [number, number, number][], r0: number, r1: number, around = 10, along = 18, ridges = 0, ridgeDepth = 0.12): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, along, 1, around, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    const u = i / along;
    curve.getPointAt(u, c);
    let r = r0 + (r1 - r0) * Math.pow(u, 1.2);
    if (ridges) r *= 1 + ridgeDepth * Math.pow(Math.abs(Math.sin(u * Math.PI * ridges)), 3) * (1 - u * 0.6);
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  // close the root with the first ring (it sits inside the head anyway)
  g.computeVertexNormals();
  return g;
}

/** Paints a vertex colour gradient along an axis: `stops` are [t, colour] pairs over the geometry's extent. */
export function gradient(g: THREE.BufferGeometry, axis: 'x' | 'y' | 'z', stops: [number, THREE.ColorRepresentation][], along?: (i: number) => number): THREE.BufferGeometry {
  g.computeBoundingBox();
  const bb = g.boundingBox as THREE.Box3;
  const pos = g.attributes.position as THREE.BufferAttribute;
  const cols = stops.map(([t, c]) => [t, new THREE.Color(c)] as const);
  const out = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = along ? along(i) : (pos.getComponent(i, axis === 'x' ? 0 : axis === 'y' ? 1 : 2) - bb.min[axis]) / Math.max(1e-6, bb.max[axis] - bb.min[axis]);
    let k = 0;
    while (k < cols.length - 2 && t > (cols[k + 1] as readonly [number, THREE.Color])[0]) k++;
    const [t0, c0] = cols[k] as readonly [number, THREE.Color];
    const [t1, c1] = cols[Math.min(k + 1, cols.length - 1)] as readonly [number, THREE.Color];
    c.copy(c0).lerp(c1, Math.max(0, Math.min(1, (t - t0) / Math.max(1e-6, t1 - t0))));
    out.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

/** Merges geometries that share the same attributes (indexed ones are flattened first). */
export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const keys = Object.keys((flat[0] as THREE.BufferGeometry).attributes).filter((k) => flat.every((p) => p.attributes[k]));
  const out = new THREE.BufferGeometry();
  for (const key of keys) {
    const size = ((flat[0] as THREE.BufferGeometry).attributes[key] as THREE.BufferAttribute).itemSize;
    const all = flat.map((p) => (p.attributes[key] as THREE.BufferAttribute).array as Float32Array);
    const arr = new Float32Array(all.reduce((n, a) => n + a.length, 0));
    let o = 0;
    for (const a of all) {
      arr.set(a, o);
      o += a.length;
    }
    out.setAttribute(key, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

/** Gives every vertex of a geometry one colour (for merging differently coloured parts into one mesh). */
export function paint(g: THREE.BufferGeometry, color: THREE.ColorRepresentation): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  const n = (out.attributes.position as THREE.BufferAttribute).count;
  const c = new THREE.Color(color);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (out.attributes.uv) out.deleteAttribute('uv');
  return out;
}

// ---------------------------------------------------------------- eyes

const hasDom = typeof document !== 'undefined';

/** A painted iris: a gradient ring, a dark rim, the pupil and two catch lights. Cached per colour. */
export function irisTexture(iris: string, pupil = '#1a0d05', style: 'round' | 'slit' | 'toon' = 'round', pupilSize = 0.36): THREE.Texture | null {
  if (!hasDom) return null;
  const key = `${iris}-${pupil}-${style}-${pupilSize}`;
  const hit = irisCache.get(key);
  if (hit) return hit;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const base = new THREE.Color(iris);
  const light = base.clone().lerp(new THREE.Color('#fff2b0'), 0.55).getStyle();
  const dark = base.clone().multiplyScalar(0.55).getStyle();
  if (style === 'toon') {
    // a big dark pupil filling most of the eye, as on the cute snakes and people
    g.fillStyle = iris;
    g.fillRect(0, 0, S, S);
  } else {
    const r = g.createRadialGradient(S / 2, S / 2 + S * 0.06, S * 0.05, S / 2, S / 2, S / 2);
    r.addColorStop(0, light);
    r.addColorStop(0.55, iris);
    r.addColorStop(0.86, dark);
    r.addColorStop(0.95, '#2a1206');
    r.addColorStop(1, '#2a1206');
    g.fillStyle = r;
    g.fillRect(0, 0, S, S);
    g.fillStyle = pupil;
    g.beginPath();
    if (style === 'slit') g.ellipse(S / 2, S / 2, S * pupilSize * 0.32, S * pupilSize * 1.05, 0, 0, Math.PI * 2);
    else g.arc(S / 2, S / 2, S * pupilSize, 0, Math.PI * 2);
    g.fill();
  }
  // catch lights, upper left big, lower right small
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  g.ellipse(S * 0.36, S * 0.32, S * 0.11, S * 0.09, -0.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.beginPath();
  g.arc(S * 0.62, S * 0.64, S * 0.04, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  irisCache.set(key, t);
  return t;
}
const irisCache = new Map<string, THREE.Texture>();

/**
 * The front cap of a sphere (radius r, facing -z, spanning `angle` radians from the axis), with planar UVs so a
 * painted iris maps straight on.
 */
export function eyeCap(r: number, angle = 1.05): THREE.BufferGeometry {
  return geo(`eyecap-${r}-${angle}`, () => {
    const g = new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, angle);
    g.rotateX(-Math.PI / 2); // the cap's pole now points at -z
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const span = r * Math.sin(angle);
    for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 - pos.getX(i) / (2 * span), 0.5 + pos.getY(i) / (2 * span));
    return g;
  });
}

export function irisMaterial(iris: string, style: 'round' | 'slit' | 'toon' = 'round', pupilSize = 0.36, glowAmt = 0.08): THREE.MeshPhysicalMaterial {
  return shared(`iris-${iris}-${style}-${pupilSize}-${glowAmt}`, () => {
    const map = irisTexture(iris, '#160a04', style, pupilSize);
    return new THREE.MeshPhysicalMaterial({
      map, color: map ? '#ffffff' : iris, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04,
      emissive: iris, emissiveIntensity: glowAmt, emissiveMap: map,
    });
  });
}

/** Smoothstep. */
export const ss = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const damp = (cur: number, want: number, rate: number, dt: number) => cur + (want - cur) * Math.min(1, dt * rate);
