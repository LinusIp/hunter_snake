/**
 * A small modelling kit: builds toy-like models out of bevelled and rounded primitives, paints them with vertex
 * colours and merges them, so a whole model is one mesh (and a forest is one instanced mesh).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export interface Put { p?: V3; r?: V3; s?: V3 | number; /** second colour at the top (or along `axis`) */ to?: string; axis?: 'x' | 'y' | 'z' }

export const rb = (w: number, h: number, d: number, r = 0.06, seg = 2): THREE.BufferGeometry => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r: number, w = 16, h = 12): THREE.BufferGeometry => new THREE.SphereGeometry(r, w, h);
/** A rivet: very few triangles, there are hundreds. */
export const stud = (r: number): THREE.BufferGeometry => new THREE.SphereGeometry(r, 6, 4);
export const cyl = (top: number, bottom: number, h: number, n = 14, open = false): THREE.BufferGeometry => new THREE.CylinderGeometry(top, bottom, h, n, 1, open);
export const cone = (r: number, h: number, n = 14): THREE.BufferGeometry => new THREE.ConeGeometry(r, h, n);
export const caps = (r: number, len: number, n = 10): THREE.BufferGeometry => new THREE.CapsuleGeometry(r, len, 4, n);
export const ring = (r: number, t: number, arc = Math.PI * 2, n = 20): THREE.BufferGeometry => new THREE.TorusGeometry(r, t, 8, n, arc);
/** A profile turned around the y axis: [radius, height] points from bottom to top. */
export const turned = (pts: [number, number][], n = 18): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** A flat shape with thickness and a soft edge, standing in the x-y plane. */
export function cut(draw: (s: THREE.Shape) => void, depth: number, bevel = 0.02, curve = 8): THREE.BufferGeometry {
  const s = new THREE.Shape();
  draw(s);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: curve }).translate(0, 0, -depth / 2);
}
/** A tube along points that narrows from r0 to r1; `ridges` adds rings, like a horn. */
export function taper(points: V3[], r0: number, r1: number, around = 10, along = 16, ridges = 0): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, along, 1, around, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    const t = i / along;
    curve.getPointAt(t, c);
    let r = r0 + (r1 - r0) * Math.pow(t, 1.2);
    if (ridges) r *= 0.9 + 0.17 * Math.pow(Math.abs(Math.sin(t * Math.PI * ridges)), 0.45) * (1 - t * 0.6);
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}
/** Dents and lumps a shape, for rocks: the same seed gives the same rock. */
export function lumpy(g: THREE.BufferGeometry, amount: number, seed = 1): THREE.BufferGeometry {
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = Math.sin(x * 5.1 + seed) * Math.sin(y * 4.3 + seed * 2.1) * Math.sin(z * 4.7 + seed * 0.7) + 0.5 * Math.sin(x * 9 + z * 7 + seed * 3);
    const k = 1 + n * amount;
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** Collects painted parts and merges them into one geometry. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];

  add(geo: THREE.BufferGeometry, color: string, put: Put = {}): this {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const n = (g.attributes.position as THREE.BufferAttribute).count;
    const col = new Float32Array(n * 3);
    const a = new THREE.Color(color);
    const b = put.to ? new THREE.Color(put.to) : null;
    const c = new THREE.Color();
    g.computeBoundingBox();
    const box = g.boundingBox!;
    const ax = put.axis ?? 'y';
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) {
      c.copy(a);
      if (b) {
        const v = ax === 'x' ? pos.getX(i) : ax === 'y' ? pos.getY(i) : pos.getZ(i);
        c.lerp(b, (v - box.min[ax]) / Math.max(1e-6, box.max[ax] - box.min[ax]));
      }
      col.set([c.r, c.g, c.b], i * 3);
    }
    const s: V3 = typeof put.s === 'number' ? [put.s, put.s, put.s] : put.s ?? [1, 1, 1];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(put.p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(put.r ?? [0, 0, 0]))), new THREE.Vector3(...s)));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // a mirrored part turns inside out: flip its triangles back
    if (s[0] * s[1] * s[2] < 0) {
      for (const key of ['position', 'normal', 'color'] as const) {
        const arr = (g.attributes[key] as THREE.BufferAttribute).array as Float32Array;
        for (let i = 0; i < arr.length; i += 9) for (let k = 0; k < 3; k++) [arr[i + 3 + k], arr[i + 6 + k]] = [arr[i + 6 + k]!, arr[i + 3 + k]!];
      }
    }
    this.parts.push(g);
    return this;
  }

  /** The same part on both sides of x = 0. */
  both(geo: THREE.BufferGeometry, color: string, put: Put = {}): this {
    const s: V3 = typeof put.s === 'number' ? [put.s, put.s, put.s] : put.s ?? [1, 1, 1];
    const [x, y, z] = put.p ?? [0, 0, 0];
    const [rx, ry, rz] = put.r ?? [0, 0, 0];
    return this.add(geo, color, put).add(geo, color, { ...put, p: [-x, y, z], r: [rx, -ry, -rz], s: [-s[0], s[1], s[2]] });
  }

  /** Adds an already built (painted) geometry. */
  use(geo: THREE.BufferGeometry, put: Put = {}): this {
    const g = geo.clone();
    const s: V3 = typeof put.s === 'number' ? [put.s, put.s, put.s] : put.s ?? [1, 1, 1];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(put.p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(put.r ?? [0, 0, 0]))), new THREE.Vector3(...s)));
    this.parts.push(g);
    return this;
  }

  build(): THREE.BufferGeometry {
    const out = new THREE.BufferGeometry();
    for (const key of ['position', 'normal', 'color'] as const) {
      const all = this.parts.map((p) => (p.attributes[key] as THREE.BufferAttribute).array as Float32Array);
      const arr = new Float32Array(all.reduce((n, x) => n + x.length, 0));
      let o = 0;
      for (const x of all) {
        arr.set(x, o);
        o += x.length;
      }
      out.setAttribute(key, new THREE.BufferAttribute(arr, 3));
    }
    return out;
  }
}

const cache = new Map<string, THREE.BufferGeometry>();
/** Builds a model once and keeps it. */
export function model(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
}

/** Shared materials for painted models. */
export const CLAY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
export const SATIN = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
export const METAL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45 });
export const LIT = new THREE.MeshBasicMaterial({ vertexColors: true });

export const mix = (a: string, b: string, k: number): string => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
/** A steady pseudo-random number in 0..1 for a grid cell. */
export function hash(x: number, z: number, seed = 0): number {
  const s = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
/** Smooth noise in 0..1. */
export function noise(x: number, z: number, seed = 0): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const u = THREE.MathUtils.smoothstep(x - ix, 0, 1);
  const v = THREE.MathUtils.smoothstep(z - iz, 0, 1);
  const l = THREE.MathUtils.lerp;
  return l(l(hash(ix, iz, seed), hash(ix + 1, iz, seed), u), l(hash(ix, iz + 1, seed), hash(ix + 1, iz + 1, seed), u), v);
}
