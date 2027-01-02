/**
 * Glacier's ice, traced from docs/concepts/12-skin-glacier-sheet.webp: cut crystals with real facets (not
 * triangles), each facet knowing how far its edges are, so the edges glow softly and the ice looks deep.
 */
import * as THREE from 'three';
import { geo, shared } from './clay.ts';

type V = [number, number, number];
const v3 = (p: V) => new THREE.Vector3(...p);

/** Collects flat polygons; `w` is how brightly each edge i -> i+1 is lit, `tone` how light the facet is. */
class Cut {
  polys: { p: THREE.Vector3[]; n: THREE.Vector3; w: number[]; tone: number }[] = [];
  add(p: THREE.Vector3[], inside: THREE.Vector3, w: number[] | number, tone: number): void {
    const n = new THREE.Vector3();
    const c = new THREE.Vector3();
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]!;
      n.add(new THREE.Vector3((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)));
      c.addScaledVector(a, 1 / p.length);
    });
    if (n.length() < 1e-9) return;
    n.normalize();
    let e = typeof w === 'number' ? p.map(() => w) : w;
    if (n.dot(c.sub(inside)) < 0) {
      p = [...p].reverse();
      e = p.map((_, i) => e[(2 * p.length - 2 - i) % p.length]!);
      n.negate();
    }
    this.polys.push({ p, n, w: e, tone });
  }
  build(): THREE.BufferGeometry {
    const key = (p: THREE.Vector3) => `${Math.round(p.x * 2000)},${Math.round(p.y * 2000)},${Math.round(p.z * 2000)}`;
    const soft = new Map<string, THREE.Vector3>();
    for (const f of this.polys) for (const q of f.p) {
      const k = key(q);
      if (!soft.has(k)) soft.set(k, new THREE.Vector3());
      soft.get(k)!.add(f.n);
    }
    const out = { position: [] as number[], normal: [] as number[], round: [] as number[], edge: [] as number[], lit: [] as number[], tone: [] as number[] };
    for (const f of this.polys) {
      const k = f.p.length;
      const c = f.p.reduce((s, q) => s.addScaledVector(q, 1 / k), new THREE.Vector3());
      // distance to edge i's line, measured inwards in the facet's own plane
      const dist = (q: THREE.Vector3, i: number) => {
        const a = f.p[i]!;
        const t = f.p[(i + 1) % k]!.clone().sub(a).normalize();
        return Math.max(0, f.n.clone().cross(t).dot(q.clone().sub(a)));
      };
      for (let i = 0; i < k; i++) {
        const near = [i, (i + k - 1) % k, (i + 1) % k];
        for (const q of [c, f.p[i]!, f.p[(i + 1) % k]!]) {
          out.position.push(q.x, q.y, q.z);
          out.normal.push(f.n.x, f.n.y, f.n.z);
          const r = q === c ? f.n : soft.get(key(q))!.clone().normalize();
          out.round.push(r.x, r.y, r.z);
          for (const e of near) out.edge.push(dist(q, e)), out.lit.push(f.w[e]!);
          out.tone.push(f.tone);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(out)) g.setAttribute(name, new THREE.Float32BufferAttribute(a, name === 'tone' ? 1 : 3));
    return g;
  }
}
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** One ring of a grown crystal: its centre, and the corners of its cut as [sideways, towards the front]. */
interface Ring { at: V; /** the way the crystal grows here */ dir: V; cut: [number, number][]; /** how bright the ring's own edge is */ lit?: number }
/** Skins the rings into facets that run from ring to ring and close in the tip. */
function grow(c: Cut, rings: Ring[], tip: V, long: number[], jitter = 0.5): void {
  const P = rings.map((r) => {
    const t = v3(r.dir).normalize();
    const side = new THREE.Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize();
    const front = new THREE.Vector3().crossVectors(side, t).normalize();
    return r.cut.map(([a, b]) => v3(r.at).addScaledVector(side, a).addScaledVector(front, b));
  });
  const k = long.length;
  const T = v3(tip);
  // a ring without an edge only rounds its tier: the facets run on through it
  let tones: number[] = [];
  P.forEach((a, j) => {
    if (!j || rings[j]!.lit) tones = long.map(() => (rnd() - 0.5) * 2 * jitter);
    const mid = v3(rings[j]!.at);
    const b = P[j + 1];
    for (let i = 0; i < k; i++) {
      const n = (i + 1) % k;
      const lit = rings[j]!.lit ?? 0.8;
      const tone = tones[i]!;
      if (b) c.add([a[i]!, a[n]!, b[n]!, b[i]!], mid.clone().lerp(v3(rings[j + 1]!.at), 0.5), [lit, long[n]!, rings[j + 1]!.lit ?? 0.8, long[i]!], tone);
      else c.add([a[i]!, a[n]!, T], mid.clone().lerp(T, 0.3), [lit, long[n]!, long[i]!], tone);
    }
  });
}
const scaled = (cut: [number, number][], x: number, y = x): [number, number][] => cut.map(([a, b]) => [a * x, b * y]);

// ------------------------------------------------------------------ the shapes

/** The right horn: curved segments of ice, each swelling to a ring and stepping in to the next. */
export const iceHorn = () => geo('ice-horn', () => {
  seed = 11;
  const path = new THREE.CatmullRomCurve3([v3([0.3, 0.36, -0.03]), v3([0.33, 0.54, 0.09]), v3([0.375, 0.68, 0.27]), v3([0.4, 0.77, 0.44]), v3([0.402, 0.86, 0.61]), v3([0.397, 0.99, 0.79])], false, 'centripetal');
  // u along the horn, and its thickness there
  const W: [number, number][] = [[0, 0.185], [0.2, 0.188], [0.4, 0.158], [0.6, 0.114], [0.8, 0.072], [0.95, 0.034], [1, 0.02]];
  const R = (u: number) => {
    const k = Math.max(1, W.findIndex(([a]) => a >= u));
    const [[a, x], [b, y]] = [W[k - 1]!, W[k]!];
    return x + ((y - x) * (u - a)) / (b - a);
  };
  // eight sides, with a ridge running down the front
  const K = 8;
  const cut = Array.from({ length: K }, (_, i): [number, number] => {
    const a = (i / K) * Math.PI * 2;
    return [Math.sin(a), Math.cos(a) * (i ? 0.97 : 1.06)];
  });
  const rings: Ring[] = [];
  const put = (u: number, k: number, lit: number) => {
    const r = R(u) * k;
    const t = path.getPoint(Math.min(1, u + 0.01)).sub(path.getPoint(Math.max(0, u - 0.01)));
    rings.push({ at: path.getPoint(u).toArray() as V, dir: t.toArray() as V, cut: scaled(cut, r * (1 - 0.2 * Math.min(1, u / 0.42)), r), lit });
  };
  put(0, 0.95, 0);
  let from = 0.06;
  for (const u of [0.22, 0.4, 0.58, 0.77]) {
    // a tier of ice: full in the middle, a crisp ring, then a small step in to the next
    put((from + u) / 2, 1.03, 0);
    put(u, 1.02, 1);
    put(u + 0.006, 0.95, 0.3);
    from = u;
  }
  put(0.92, 0.95, 0);
  const c = new Cut();
  grow(c, rings, path.getPoint(1).toArray() as V, Array.from({ length: K }, (_, i) => (i ? [0.16, 0.3, 0.12][i % 3]! : 0.85)), 0.55);
  return c.build();
});

/** The tall gem in the middle of the crown, ridged down its front, and an ear shard on each side. */
export const iceCrest = () => geo('ice-crest', () => {
  seed = 5;
  const c = new Cut();
  // each station: the ridge down the front, the broad shoulder beside it, the narrower back (y, z; shoulder x)
  const at = ([ry, rz]: [number, number], [x, sy, sz]: V, [by, bz]: [number, number]): THREE.Vector3[] => {
    const half = [[x * 0.86, sy + 0.012, sz - 0.035], [x, sy - 0.01, sz + 0.02], [x * 0.84, sy * 0.45 + by * 0.55, sz * 0.45 + bz * 0.55], [x * 0.35, by, bz]] as V[];
    return [v3([0, ry, rz]), ...half.map(v3), ...[...half].reverse().map(([a, b, d]) => v3([-a, b, d]))];
  };
  const lit = [0.9, 0.3, 0.55, 1];
  const P = [
    at([0.375, -0.475], [0.14, 0.53, -0.27], [0.4, 0.06]),
    at([0.615, -0.28], [0.157, 0.575, -0.17], [0.5, 0.15]),
    at([0.76, -0.12], [0.168, 0.69, -0.04], [0.62, 0.23]),
    at([0.885, 0.075], [0.177, 0.8, 0.09], [0.75, 0.3]),
  ];
  const T = v3([0, 1.035, 0.37]);
  const long = [1, 0.55, 0.6, 0.2, 0.15, 0.15, 0.2, 0.6, 0.55];
  P.forEach((a, j) => {
    const b = P[j + 1];
    const mid = v3([0, 0.5 + j * 0.12, -0.1 + j * 0.08]);
    for (let i = 0; i < 9; i++) {
      const n = (i + 1) % 9;
      // the front is the deep clear face, its bevels are pale
      const tone = i === 0 || i === 8 ? -0.2 - 0.35 * rnd() : i === 1 || i === 7 ? 0.5 : rnd() - 0.6;
      if (b) c.add([a[i]!, a[n]!, b[n]!, b[i]!], mid, [lit[j]!, long[n]!, lit[j + 1]!, long[i]!], tone);
      else c.add([a[i]!, a[n]!, T], mid, [1, long[n]!, long[i]!], tone);
    }
  });
  // the ears: leaves of ice growing out of the head's upper back corners, solved from the sheet's three views
  for (const s of [1, -1]) {
    const on = (x: number, y: number, z: number) => new THREE.Vector3(x * s, y, z);
    const [tip, high, top, low, belly] = [on(0.789, 0.6, 0.564), on(0.47, 0.4, 0.14), on(0.664, 0.555, 0.366), on(0.53, 0.18, 0.27), on(0.716, 0.324, 0.47)];
    const face = top.clone().sub(belly).cross(tip.clone().sub(high)).normalize().multiplyScalar(0.05);
    const ridge = top.clone().lerp(belly, 0.45);
    const root = high.clone().lerp(low, 0.5);
    for (const q of [1, -1]) {
      const r = ridge.clone().addScaledVector(face, q);
      const o = root.clone().addScaledVector(face, q);
      c.add([high, top, r, o], ridge, [0.1, 0.8, 0.3, 0.75], rnd() - 0.5);
      c.add([low, belly, r, o], ridge, [0.1, 0.8, 0.3, 0.75], rnd() * 0.5);
      c.add([top, tip, r], ridge, [0.9, 0.9, 0.3], rnd() * 0.6 - 0.1);
      c.add([belly, tip, r], ridge, [0.9, 0.9, 0.3], rnd() * 0.6);
    }
  }
  return c.build();
});

/** The back gem: a low bevelled slab whose sides lean in to a little gable, like a house seen from either side. */
function house(c: Cut, at: (x: number, y: number, z: number) => THREE.Vector3): void {
  const X = 0.34;
  const Z = 0.285;
  const B = 0.055; // clipped corners
  const H = 0.115; // the slab's own height
  const inx = (y: number) => X - 0.95 * (y - H);
  const o = at(0, 0.05, 0);
  const oct: [number, number][] = [[X, -Z + B], [X, Z - B], [X - B, Z], [-X + B, Z], [-X, Z - B], [-X, -Z + B], [-X + B, -Z], [X - B, -Z]];
  oct.forEach(([x, z], i) => {
    const [x2, z2] = oct[(i + 1) % 8]!;
    c.add([at(x * 0.97, -0.12, z * 0.97), at(x2 * 0.97, -0.12, z2 * 0.97), at(x2, H, z2), at(x, H, z)], o, [0.1, 0.5, 1, 0.5], i % 2 ? 0.35 : -0.15);
  });
  const S = 0.18; // the eaves
  const T = 0.275; // the ridge
  for (const s of [1, -1]) {
    c.add([at(s * X, H, -Z + B), at(s * X, H, Z - B), at(s * inx(S), S, Z - B * 0.8), at(s * inx(T), T, 0), at(s * inx(S), S, -Z + B * 0.8)], o, [1, 0.6, 0.85, 0.85, 0.6], 0);
    c.add([at(inx(T), T, 0), at(-inx(T), T, 0), at(-inx(S), S, s * (Z - B * 0.8)), at(inx(S), S, s * (Z - B * 0.8))], o, [0.45, 0.85, 0.5, 0.85], 0.3);
    c.add([at(inx(S), S, s * (Z - B * 0.8)), at(-inx(S), S, s * (Z - B * 0.8)), at(-X + B, H, s * Z), at(X - B, H, s * Z)], o, [0.5, 0.4, 1, 0.4], -0.1);
    for (const q of [1, -1]) c.add([at(q * X, H, s * (Z - B)), at(q * (X - B), H, s * Z), at(q * inx(S), S, s * (Z - B * 0.8))], o, [1, 0.4, 0.6], 0.3);
  }
}
/** One gem per block, as wide as Crimson's plates (base at y = 0). */
export const icePlate = () => geo('ice-plate', () => {
  const c = new Cut();
  house(c, (x, y, z) => new THREE.Vector3(x, y, z));
  return c.build();
});
/** The gem on the nape: the same slab, set into the back of the skull. */
export const iceNape = () => geo('ice-nape', () => {
  const c = new Cut();
  house(c, (x, y, z) => new THREE.Vector3(x * 0.72, -0.09 + z * 0.8, 0.45 + y * 0.4));
  // small points of ice stand on it, and grow down towards the neck
  for (const [x, y, r, l] of [[0, -0.06, 0.085, 0.085], [0.09, 0.06, 0.05, 0.045], [-0.1, -0.18, 0.05, 0.045]] as const) {
    const ring: V[] = [[x + r, y, 0.53], [x, y + r, 0.53], [x - r, y, 0.53], [x, y - r, 0.53]];
    ring.forEach((p, i) => c.add([v3(p), v3(ring[(i + 1) % 4]!), v3([x, y + 0.01, 0.545 + l])], v3([x, y, 0.53]), [0.3, 0.8, 0.8], 0.3 - 0.2 * i));
  }
  const low: V[] = [[0.2, -0.28, 0.5], [-0.2, -0.28, 0.5], [-0.13, -0.43, 0.38], [0.13, -0.43, 0.38]];
  c.add(low.map(v3), v3([0, -0.3, 0.3]), 0.8, 0.1);
  for (const s of [1, -1]) c.add([v3([0.2 * s, -0.28, 0.5]), v3([0.13 * s, -0.43, 0.38]), v3([0.16 * s, -0.3, 0.32])], v3([0, -0.3, 0.3]), 0.6, -0.2);
  return c.build();
});
/** The tail's arrowhead: a short collar, then a four-sided point with clipped corners. */
export const iceSpike = () => geo('ice-spike', () => {
  seed = 23;
  const c = new Cut();
  const q = (r: number, b: number): [number, number][] => [[b, r], [r, b], [r, -b], [b, -r], [-b, -r], [-r, -b], [-r, b], [-b, r]];
  const ring = (z: number, r: number, b: number, lit: number): Ring => ({ at: [0, 0, z], dir: [0, 0, 1], cut: q(r, b), lit });
  grow(c, [ring(-0.16, 0.2, 0.1, 0.2), ring(0.07, 0.21, 0.1, 0.5), ring(0.1, 0.4, 0.11, 0.9), ring(0.18, 0.46, 0.07, 0.9)], [0, 0, 1.1], [0.7, 0.9, 0.9, 0.7, 0.7, 0.9, 0.9, 0.7], 0.6);
  return c.build();
});
/** A soft shell round a crystal that carries the glow past its edges. */
export const halo = (key: string, make: () => THREE.BufferGeometry, h: number) => geo(`halo-${key}`, () => {
  const src = make();
  const p = src.attributes.position as THREE.BufferAttribute;
  const r = src.attributes.round as THREE.BufferAttribute;
  const pos = new Float32Array(p.count * 3);
  const nor = new Float32Array(p.count * 3);
  const n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(r, i);
    if (i % 3 === 0) for (const k of [1, 2]) n.add(new THREE.Vector3().fromBufferAttribute(r, i + k));
    n.normalize().toArray(nor, i * 3);
    pos.set([p.getX(i) + n.x * h, p.getY(i) + n.y * h, p.getZ(i) + n.z * h], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
});

// ------------------------------------------------------------------ the ice itself

/** What is frozen inside, painted to tile: red = broken planes, light and deep; green = frost dust; blue = fine cracks. */
function innerIce(): THREE.Texture {
  const S = 512;
  const layer = (paint: (g: CanvasRenderingContext2D) => void, ground: string) => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = ground;
    g.fillRect(0, 0, S, S);
    paint(g);
    return g.getImageData(0, 0, S, S).data;
  };
  seed = 77;
  /** draws at every wrap of the tile that the shape can reach */
  const tiled = (g: CanvasRenderingContext2D, draw: () => void) => {
    for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) {
      g.save();
      g.translate(x, y);
      draw();
      g.restore();
    }
  };
  const planes = layer((g) => {
    for (let i = 0; i < 46; i++) {
      const [x, y, a, l, w] = [rnd() * S, rnd() * S, rnd() * 6.28, 50 + rnd() * 110, 18 + rnd() * 60];
      const light = rnd() < 0.5;
      const o = 0.16 + rnd() * 0.3;
      const skew = (rnd() - 0.5) * 60;
      tiled(g, () => {
        g.translate(x, y);
        g.rotate(a);
        const f = g.createLinearGradient(0, -w / 2, 0, w / 2);
        f.addColorStop(0, light ? `rgba(255,255,255,${o})` : `rgba(0,0,0,${o})`);
        f.addColorStop(1, light ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)');
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(-l / 2, -w / 2);
        g.lineTo(l / 2, -w / 2);
        g.lineTo(l / 2 - 12 + skew, w / 2);
        g.lineTo(-l / 2 + skew, w / 2);
        g.fill();
      });
    }
  }, '#808080');
  const dust = layer((g) => {
    // clusters of specks, thick in places
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = [rnd() * S, rnd() * S, 18 + rnd() * 60];
      for (let k = 0; k < 60; k++) {
        const [a, d, s] = [rnd() * 6.28, r * Math.pow(rnd(), 0.7), 1.5 + rnd() * rnd() * 7];
        g.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.6})`;
        const [px, py] = [(x + Math.cos(a) * d + S) % S, (y + Math.sin(a) * d * 0.7 + S) % S];
        g.fillRect(px, py, s, s * (0.5 + rnd()));
      }
    }
    // and a fine grain all through, as on a frosted pane
    for (let x = 0; x < S; x += 4) for (let y = 0; y < S; y += 4) {
      g.fillStyle = `rgba(255,255,255,${rnd() * rnd() * 0.6})`;
      g.fillRect(x, y, 4, 4);
    }
  }, '#000');
  const cracks = layer((g) => {
    g.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      let [x, y, a] = [rnd() * S, rnd() * S, rnd() * 6.28];
      const line: [number, number][] = [[x, y]];
      for (let k = 0; k < 3 + rnd() * 4; k++) {
        a += (rnd() - 0.5) * 0.9;
        const l = 14 + rnd() * 34;
        x += Math.cos(a) * l;
        y += Math.sin(a) * l;
        line.push([x, y]);
      }
      const o = 0.35 + rnd() * 0.5;
      tiled(g, () => {
        g.strokeStyle = `rgba(255,255,255,${o})`;
        g.lineWidth = 2.6 + rnd() * 2;
        g.beginPath();
        line.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py)));
        g.stroke();
      });
    }
  }, '#000');
  const px = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) px.set([planes[i * 4]!, dust[i * 4]!, cracks[i * 4]!, 255], i * 4);
  const t = new THREE.DataTexture(px, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
let inner: THREE.Texture | null = null;
const innerIceTexture = () => (inner ??= innerIce());

/** Ice: lit from within, deep blue behind pale glassy facets, frost and broken planes inside, soft bright edges. */
export const iceMat = () => shared('ice', () => {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.2, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.15, specularIntensity: 0.4, emissive: '#ffffff', emissiveIntensity: 1, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.tInner = { value: innerIceTexture() };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 round; attribute vec3 edge; attribute vec3 lit; attribute float tone;
        varying vec3 vRound; varying vec3 vEdge; varying vec3 vLit; varying float vTone; varying vec3 vIceP; varying vec3 vIceN; varying vec3 vIceEye; varying float vSeed;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vEdge = edge; vLit = lit; vTone = tone; vIceP = position; vIceN = normal;
        mat4 iceM = modelMatrix;
        vSeed = 0.0;
        #ifdef USE_INSTANCING
          iceM = modelMatrix * instanceMatrix;
          vSeed = float(gl_InstanceID);
        #endif
        vIceEye = (inverse(iceM) * vec4(cameraPosition, 1.0)).xyz;
        vRound = normalize(mat3(viewMatrix) * mat3(iceM) * round);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRound; varying vec3 vEdge; varying vec3 vLit; varying float vTone; varying vec3 vIceP; varying vec3 vIceN; varying vec3 vIceEye; varying float vSeed;
        uniform sampler2D tInner;
        vec3 iceGlow;
        vec2 icePlane(vec3 p, vec3 n) { vec3 a = abs(n); return a.x > a.y && a.x > a.z ? p.zy : a.y > a.z ? p.xz : p.xy; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float iceD = min(min(vEdge.x, vEdge.y), vEdge.z);
        // the facets' edges are ground round: they catch the light
        normal = normalize(mix(normal, normalize(vRound) * faceDirection, 0.75 * (1.0 - smoothstep(0.0, 0.03, iceD))));
        {
          vec3 aa = fwidth(vEdge) + 1e-5;
          // drawn by hand, not ruled: the edges waver in width
          vec3 grain = texture2D(tInner, icePlane(vIceP, vIceN) * 0.6 + vTone).rgb;
          float waver = grain.r;
          vec3 k = vLit * (1.0 - smoothstep(vec3(0.0012), vec3(0.0005) + aa * 1.05 + 0.005 * waver, vEdge)) * clamp(0.02 / aa, 0.3, 1.0);
          float line = max(max(k.x, k.y), k.z);
          vec3 g3 = vLit * exp(-vEdge / 0.016);
          float glow = max(max(g3.x, g3.y), g3.z);
          vec3 V = normalize(vIceEye - vIceP);
          vec3 N = normalize(vIceN) * faceDirection;
          float nv = clamp(dot(V, N), 0.0, 1.0);
          vec2 off = vec2(vSeed * 0.37, vSeed * 0.61) + vTone * 0.9;
          // three looks into the crystal, each deeper along the line of sight
          vec3 t0 = texture2D(tInner, icePlane(vIceP, vIceN) * 1.5 + off).rgb;
          vec3 t1 = texture2D(tInner, icePlane(vIceP - V * 0.07, vIceN) * 1.15 + off + 0.31).rgb;
          vec3 t2 = texture2D(tInner, icePlane(vIceP - V * 0.16, vIceN) * 0.8 + off + 0.67).rgb;
          vec3 up = normalize(vec3(-0.35, 0.8, 0.5));
          float face = dot(normalize(normal), up) * 0.5 + 0.5;
          float tone = 0.13 + (face - 0.5) * 0.6 + vTone * 0.5 + (t1.r - 0.5) * 2.0 + (t2.r - 0.5) * 1.7 + pow(1.0 - nv, 3.0) * 0.35;
          tone += glow * 0.28;
          vec3 c = mix(vec3(0.10, 0.25, 0.68), vec3(0.285, 0.50, 0.885), smoothstep(0.0, 0.45, tone));
          c = mix(c, vec3(0.53, 0.74, 0.97), smoothstep(0.42, 0.95, tone));
          // a fine grain all through, as on a frosted pane
          tone += (grain.g - 0.25) * 1.3;
          float frost = (t0.g - 0.12) * (0.55 + 0.5 * glow) + (t1.g - 0.12) * 0.35;
          c = mix(c, vec3(0.74, 0.89, 1.0), clamp(frost, 0.0, 0.8));
          c = mix(c, vec3(0.80, 0.92, 1.0), max(t0.b * 0.55, t1.b * 0.4));
          c = mix(c, vec3(0.98, 1.13, 1.22), line);
          iceGlow = c * vec3(1.02, 1.1, 1.13);
        }`)
      .replace('#include <emissivemap_fragment>', 'diffuseColor.rgb = iceGlow * 0.18; totalEmissiveRadiance = iceGlow * 0.74;');
  };
  m.customProgramCacheKey = () => 'ice';
  return m;
});
/** The pale blue light that hangs round the ice: brightest against the crystal, fading out to nothing. */
export const haloMat = () => shared('ice-halo', () => new THREE.ShaderMaterial({
  uniforms: { c: { value: new THREE.Color('#cbe8ff') } },
  vertexShader: `#include <common>
    varying float vF;
    void main() {
      #include <beginnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <project_vertex>
      vF = abs(dot(normalize(transformedNormal), normalize(mvPosition.xyz)));
    }`,
  fragmentShader: `uniform vec3 c; varying float vF;
    void main() { float a = smoothstep(0.05, 0.75, vF); gl_FragColor = vec4(c, a * a * 0.85);
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, transparent: true, depthWrite: false,
}));
