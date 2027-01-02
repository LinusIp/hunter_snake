/**
 * The world kit: a builder that turns hundreds of small toy primitives (bevelled boxes, cones, balls...) into one
 * merged mesh per material, with the colour baked into vertex colours along with a soft ambient occlusion (darker
 * near the ground and on undersides). A whole island is a handful of draw calls.
 */
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Material buckets. `sway` bends in the wind (by height above its ground); `glow` is unlit and blooms;
 * `ground` is clay that doesn't cast shadows (flat tiles and cliffs); `far` is the unfogged backdrop.
 */
export type Mat = 'clay' | 'gloss' | 'metal' | 'glow' | 'sway' | 'far' | 'ground';

export interface PartOpts {
  rx?: number; ry?: number; rz?: number;
  mat?: Mat;
  /** chamfer size for boxes, as a fraction of the shortest side (default 0.18) */
  b?: number;
  /** radial segments for round things */
  seg?: number;
  /** skip the baked ambient occlusion (for glowing or floating parts) */
  noAo?: boolean;
  /** glow strength for `glow` parts (colour is multiplied, > 1 blooms) */
  glow?: number;
  /** flat shading look for rocks / crystals */
  flat?: boolean;
}

const geoCache = new Map<string, THREE.BufferGeometry>();

function clean(g: THREE.BufferGeometry, flat = false): THREE.BufferGeometry {
  let out = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(out.attributes)) if (name !== 'position' && name !== 'normal') out.deleteAttribute(name);
  if (flat) {
    out.deleteAttribute('normal');
    out.computeVertexNormals();
  }
  if (out !== g) g.dispose();
  out = out as THREE.BufferGeometry;
  return out;
}

function cached(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g;
}

/** A box with chamfered edges: 24 points, convex hull. Flat faces catch light like a cut toy block. */
export function chamferBox(w: number, h: number, d: number, b: number): THREE.BufferGeometry {
  const key = `cb:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${b.toFixed(3)}`;
  return cached(key, () => {
    const pts: THREE.Vector3[] = [];
    const bb = Math.min(b, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          pts.push(new THREE.Vector3(sx * (w / 2), sy * (h / 2 - bb), sz * (d / 2 - bb)));
          pts.push(new THREE.Vector3(sx * (w / 2 - bb), sy * (h / 2), sz * (d / 2 - bb)));
          pts.push(new THREE.Vector3(sx * (w / 2 - bb), sy * (h / 2 - bb), sz * (d / 2)));
        }
    return clean(new ConvexGeometry(pts));
  });
}

const unit = {
  cyl: (top: number, seg: number) => cached(`cyl:${top.toFixed(3)}:${seg}`, () => clean(new THREE.CylinderGeometry(top, 1, 1, seg, 1))),
  cone: (seg: number) => cached(`cone:${seg}`, () => clean(new THREE.ConeGeometry(1, 1, seg, 1))),
  ball: (seg: number) => cached(`ball:${seg}`, () => clean(new THREE.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.7))))),
  dome: (seg: number) => cached(`dome:${seg}`, () => clean(new THREE.SphereGeometry(1, seg, Math.max(3, Math.round(seg * 0.4)), 0, Math.PI * 2, 0, Math.PI / 2))),
  caps: (len: number, seg: number) => cached(`caps:${len.toFixed(2)}:${seg}`, () => clean(new THREE.CapsuleGeometry(1, len, seg <= 6 ? 2 : 3, seg))),
  torus: (t: number, seg: number, arc: number) => cached(`tor:${t.toFixed(3)}:${seg}:${arc.toFixed(3)}`, () => clean(new THREE.TorusGeometry(1, t, 6, seg, arc))),
  rock: (detail: number) => cached(`rock:${detail}`, () => clean(new THREE.DodecahedronGeometry(1, detail), true)),
  ico: () => cached('ico', () => clean(new THREE.IcosahedronGeometry(1, 0), true)),
  plane: () => cached('plane', () => clean(new THREE.PlaneGeometry(1, 1))),
  disc: (seg: number) => cached(`disc:${seg}`, () => clean(new THREE.CircleGeometry(1, seg))),
  fan: (seg: number) => cached(`fan:${seg}`, () => clean(new THREE.CircleGeometry(1, seg, 0, Math.PI))),
};

const tmpC = new THREE.Color();
const tmpV = new THREE.Vector3();
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();

/** Every place a camera can be: behind the snake, the overhead view, the menu. Corners of convex boxes. */
const EYES: [number, number, number][][] = [
  [-10, 10, 1, 5, -10, 10],
  [-17, 17, 9, 26, -17, 17],
  [-5, 1, 2, 7, 10, 18],
].map(([x0, x1, y0, y1, z0, z1]) => [x0!, x1!].flatMap((x) => [y0!, y1!].flatMap((y) => [z0!, z1!].map((z) => [x, y, z] as [number, number, number]))));

type Tri = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => boolean;

/** Remove the triangles of a non-indexed geometry for which `hit` is true. */
function dropWhere(g: THREE.BufferGeometry, hit: Tri): void {
  const p = g.attributes.position!.array as Float32Array;
  const keep: number[] = [];
  for (let t = 0; t * 9 < p.length; t++) {
    const o = t * 9;
    if (!hit(p[o]!, p[o + 1]!, p[o + 2]!, p[o + 3]!, p[o + 4]!, p[o + 5]!, p[o + 6]!, p[o + 7]!, p[o + 8]!)) keep.push(t);
  }
  if (keep.length * 9 === p.length) return;
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name] as THREE.BufferAttribute;
    const w = a.itemSize * 3;
    const out = new Float32Array(keep.length * w);
    keep.forEach((t, i) => out.set((a.array as Float32Array).subarray(t * w, t * w + w), i * w));
    g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
}

/** Remove triangles that face away from every possible camera. */
function dropHidden(g: THREE.BufferGeometry): void {
  dropWhere(g, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    return EYES.every((box) => box.every(([x, y, z]) => nx * (x - ax) + ny * (y - ay) + nz * (z - az) <= 0));
  });
}

export interface Built { mat: Mat; geometry: THREE.BufferGeometry }

export class Kit {
  private buckets = new Map<Mat, THREE.BufferGeometry[]>();
  private m = new THREE.Matrix4();
  private stack: { m: THREE.Matrix4; ground: number }[] = [];
  /** world height that counts as "the ground" for the baked occlusion */
  ground = -0.5;
  /** 0 turns the baked occlusion off, 1 is full */
  aoStrength = 1;
  /** for `far` parts: blend towards this colour with distance (aerial perspective) */
  haze: THREE.Color | null = null;
  hazeNear = 38;
  hazeFar = 135;
  /** sway strength for `sway` parts */
  swayAmt = 1;
  /** material for parts that don't name one */
  defMat: Mat = 'clay';
  /** drop triangles whose middle is below this world height (the buried part of tiles) */
  clipY: number | null = null;
  /** low detail: tile makers skip drips and specks */
  lite = false;
  /** tile makers skip drips (hidden inner land) */
  noDrip = false;
  /** every part (except glowing ones) goes to this material: used for the far backdrop */
  forceMat: Mat | null = null;

  /** Draw `fn` in a local frame: translated, turned about y, scaled. The frame's origin is its ground. */
  at(x: number, y: number, z: number, ry: number, s: number, fn: () => void): void {
    this.stack.push({ m: this.m.clone(), ground: this.ground });
    tmpQ.setFromEuler(tmpE.set(0, ry, 0));
    tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(s, s, s));
    this.m.multiply(tmpM);
    this.ground = tmpV.set(0, 0, 0).applyMatrix4(this.m).y;
    fn();
    const top = this.stack.pop() as { m: THREE.Matrix4; ground: number };
    this.m.copy(top.m);
    this.ground = top.ground;
  }

  /** Like `at`, with a full rotation (for leaning things); keeps the current ground. */
  tilt(x: number, y: number, z: number, rx: number, ry: number, rz: number, fn: () => void): void {
    this.stack.push({ m: this.m.clone(), ground: this.ground });
    tmpQ.setFromEuler(tmpE.set(rx, ry, rz));
    tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(1, 1, 1));
    this.m.multiply(tmpM);
    fn();
    const top = this.stack.pop() as { m: THREE.Matrix4; ground: number };
    this.m.copy(top.m);
    this.ground = top.ground;
  }

  /** Where a point of the current frame is in the world, with the frame's turn and scale: for animated parts. */
  where(x = 0, y = 0, z = 0): { pos: THREE.Vector3; ry: number; s: number } {
    const pos = new THREE.Vector3(x, y, z).applyMatrix4(this.m);
    const e = this.m.elements as unknown as number[];
    return { pos, ry: Math.atan2(e[8]!, e[10]!), s: Math.hypot(e[0]!, e[1]!, e[2]!) };
  }

  /** Add a unit geometry, placed at (x,y,z) (its centre), scaled to (sx,sy,sz), coloured. */
  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, x: number, y: number, z: number, sx: number, sy: number, sz: number, o: PartOpts = {}): void {
    const mat = this.forceMat && o.mat !== 'glow' ? this.forceMat : o.mat === 'clay' || !o.mat ? this.defMat : o.mat;
    tmpQ.setFromEuler(tmpE.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0));
    tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(sx, sy, sz));
    const world = this.m.clone().multiply(tmpM);
    const geo = g.clone();
    geo.applyMatrix4(world);
    if (this.clipY !== null) dropWhere(geo, (_ax, ay, _az, _bx, by, _bz, _cx, cy) => (ay + by + cy) / 3 < (this.clipY as number));
    if (o.flat) {
      geo.deleteAttribute('normal');
      geo.computeVertexNormals();
    }
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const nor = geo.attributes.normal as THREE.BufferAttribute;
    const n = pos.count;
    const col = new Float32Array(n * 3);
    tmpC.set(color);
    const glow = mat === 'glow' ? (o.glow ?? 2) : 1;
    const ground = this.ground;
    const ao = o.noAo || mat === 'glow' ? 0 : this.aoStrength;
    const sway = mat === 'sway' ? new Float32Array(n) : null;
    for (let i = 0; i < n; i++) {
      const y = pos.getY(i);
      let f = 1;
      if (ao > 0) {
        const rel = Math.max(0, Math.min(1, (y - ground) / 0.9));
        const contact = 0.58 + 0.42 * (rel * rel * (3 - 2 * rel));
        const under = nor.getY(i) < -0.6 ? 0.72 : 1;
        f = 1 - ao * (1 - contact * under);
      }
      let r = tmpC.r * f * glow;
      let gg = tmpC.g * f * glow;
      let b = tmpC.b * f * glow;
      if (mat === 'far' && this.haze) {
        const d = Math.hypot(pos.getX(i), pos.getZ(i));
        const k = Math.max(0, Math.min(0.85, (d - this.hazeNear) / (this.hazeFar - this.hazeNear)));
        r += (this.haze.r - r) * k;
        gg += (this.haze.g - gg) * k;
        b += (this.haze.b - b) * k;
      }
      col[i * 3] = r;
      col[i * 3 + 1] = gg;
      col[i * 3 + 2] = b;
      if (sway) sway[i] = Math.max(0, y - ground) * this.swayAmt;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (sway) geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    let list = this.buckets.get(mat);
    if (!list) this.buckets.set(mat, (list = []));
    list.push(geo);
  }

  // ---- primitives (positions are centres, in the current frame)
  box(c: THREE.ColorRepresentation, x: number, y: number, z: number, w: number, h: number, d: number, o: PartOpts = {}): void {
    const b = (o.b ?? 0.18) * Math.min(w, h, d);
    this.add(chamferBox(w, h, d, b), c, x, y, z, 1, 1, 1, o);
  }
  /** a box standing on y (its bottom), which is how most props are placed */
  block(c: THREE.ColorRepresentation, x: number, y: number, z: number, w: number, h: number, d: number, o: PartOpts = {}): void {
    this.box(c, x, y + h / 2, z, w, h, d, o);
  }
  cyl(c: THREE.ColorRepresentation, x: number, y: number, z: number, rTop: number, rBot: number, h: number, o: PartOpts = {}): void {
    this.add(unit.cyl(rBot > 0 ? rTop / rBot : 1, o.seg ?? 10), c, x, y, z, rBot, h, rBot, o);
  }
  cone(c: THREE.ColorRepresentation, x: number, y: number, z: number, r: number, h: number, o: PartOpts = {}): void {
    this.add(unit.cone(o.seg ?? 10), c, x, y, z, r, h, r, o);
  }
  ball(c: THREE.ColorRepresentation, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, o: PartOpts = {}): void {
    this.add(unit.ball(o.seg ?? 10), c, x, y, z, rx, ry, rz, o);
  }
  dome(c: THREE.ColorRepresentation, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, o: PartOpts = {}): void {
    this.add(unit.dome(o.seg ?? 12), c, x, y, z, rx, ry, rz, o);
  }
  /** capsule of radius r whose straight part is len long */
  caps(c: THREE.ColorRepresentation, x: number, y: number, z: number, r: number, len: number, o: PartOpts = {}): void {
    this.add(unit.caps(len / r, o.seg ?? 8), c, x, y, z, r, r, r, o);
  }
  torus(c: THREE.ColorRepresentation, x: number, y: number, z: number, R: number, t: number, o: PartOpts & { arc?: number } = {}): void {
    this.add(unit.torus(t / R, o.seg ?? 16, o.arc ?? Math.PI * 2), c, x, y, z, R, R, R, o);
  }
  rock(c: THREE.ColorRepresentation, x: number, y: number, z: number, sx: number, sy: number, sz: number, o: PartOpts = {}): void {
    this.add(unit.rock(o.seg === 1 ? 1 : 0), c, x, y, z, sx, sy, sz, { flat: true, ...o });
  }
  gem(c: THREE.ColorRepresentation, x: number, y: number, z: number, sx: number, sy: number, sz: number, o: PartOpts = {}): void {
    this.add(unit.ico(), c, x, y, z, sx, sy, sz, o);
  }
  /** flat quad, facing +z unless rotated */
  quad(c: THREE.ColorRepresentation, x: number, y: number, z: number, w: number, h: number, o: PartOpts = {}): void {
    this.add(unit.plane(), c, x, y, z, w, h, 1, o);
  }
  disc(c: THREE.ColorRepresentation, x: number, y: number, z: number, r: number, o: PartOpts = {}): void {
    this.add(unit.disc(o.seg ?? 16), c, x, y, z, r, r, r, { rx: -Math.PI / 2, ...o });
  }
  fan(c: THREE.ColorRepresentation, x: number, y: number, z: number, r: number, o: PartOpts = {}): void {
    this.add(unit.fan(o.seg ?? 14), c, x, y, z, r, r, r, o);
  }

  /**
   * Merge every bucket into one geometry. The kit can't be used afterwards.
   * `cull` names the buckets whose triangles no camera can ever face, which are dropped. Only for buckets that don't
   * cast shadows: a shadow map draws the back faces.
   */
  build(cull?: (mat: Mat) => boolean): Built[] {
    const out: Built[] = [];
    for (const [mat, list] of this.buckets) {
      if (!list.length) continue;
      const g = mergeGeometries(list, false);
      for (const x of list) x.dispose();
      if (!g) continue;
      if (cull?.(mat)) dropHidden(g);
      if (!g.attributes.position!.count) {
        g.dispose();
        continue;
      }
      g.computeBoundingSphere();
      g.computeBoundingBox();
      out.push({ mat, geometry: g });
    }
    this.buckets.clear();
    return out;
  }
}

/** Seeded hash in [0,1) from integers. */
export function hash(a: number, b = 0, c = 0): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth 2D value noise in [0,1). */
export function noise2(x: number, z: number, seed = 0): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const fx = x - xi;
  const fz = z - zi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi, seed);
  const b = hash(xi + 1, zi, seed);
  const c = hash(xi, zi + 1, seed);
  const d = hash(xi + 1, zi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** A small seeded random stream. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shift a colour's lightness / saturation; returns a Color. */
export function tone(c: THREE.ColorRepresentation, l = 0, s = 0, h = 0): THREE.Color {
  return new THREE.Color(c).offsetHSL(h, s, l);
}
