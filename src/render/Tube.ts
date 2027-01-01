/**
 * The snake's body as one smooth, tapered tube along a spline through the segment positions.
 * One geometry, rewritten in place every frame (no allocations), with a lighter belly in the vertex colours
 * and UVs that run along the body so patterns wrap around it.
 */
import * as THREE from 'three';

export const RING = 16;
export const MAX_SAMPLES = 320;

export interface TubeStyle {
  /** Colour along the body (u from 0 at the head to 1 at the tail). */
  color: (u: number, i: number, out: THREE.Color) => THREE.Color;
  belly: THREE.Color;
  bellyAmount: number;
  radius: number;
  /** Extra radius at body position i (gulp bulge). */
  bulge: (i: number) => number;
  /** Cross-section squash (plush) and wobble. */
  squash: (u: number) => number;
  floor: number;
  lift: (u: number) => number;
}

export class SnakeTube {
  readonly geometry = new THREE.BufferGeometry();
  private readonly pos = new Float32Array(MAX_SAMPLES * (RING + 1) * 3);
  private readonly nor = new Float32Array(MAX_SAMPLES * (RING + 1) * 3);
  private readonly uv = new Float32Array(MAX_SAMPLES * (RING + 1) * 2);
  private readonly col = new Float32Array(MAX_SAMPLES * (RING + 1) * 3);
  private readonly curve = new THREE.CatmullRomCurve3([], false, 'centripetal', 0.5);
  private readonly pts: THREE.Vector3[] = Array.from({ length: 260 }, () => new THREE.Vector3());
  private readonly p = new THREE.Vector3();
  private readonly tan = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly c = new THREE.Color();
  private readonly c2 = new THREE.Color();

  constructor() {
    const idx: number[] = [];
    for (let j = 0; j < MAX_SAMPLES - 1; j++) {
      for (let k = 0; k < RING; k++) {
        const a = j * (RING + 1) + k;
        const b = a + RING + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    this.geometry.setIndex(idx);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);
  }

  /**
   * xs/zs: body positions from the head (0) to the tail (n-1). The tube starts inside the head and ends in a
   * pointed tip a little past the last segment.
   */
  update(xs: Float32Array, zs: Float32Array, n: number, style: TubeStyle): void {
    if (n < 2) {
      this.geometry.setDrawRange(0, 0);
      return;
    }
    const count = Math.min(n + 1, this.pts.length);
    for (let i = 0; i < count - 1; i++) (this.pts[i] as THREE.Vector3).set(xs[i] as number, 0, zs[i] as number);
    // tail tip, continuing the last direction
    const lx = xs[n - 1] as number;
    const lz = zs[n - 1] as number;
    let dx = lx - (xs[n - 2] as number);
    let dz = lz - (zs[n - 2] as number);
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    (this.pts[count - 1] as THREE.Vector3).set(lx + dx * 0.55, 0, lz + dz * 0.55);
    this.curve.points = this.pts.slice(0, count);
    this.curve.arcLengthDivisions = count * 4;
    this.curve.updateArcLengths();
    const length = this.curve.getLength();
    const samples = Math.min(MAX_SAMPLES, Math.max(8, Math.round(length * 7)));
    for (let j = 0; j < samples; j++) {
      const u = j / (samples - 1);
      this.curve.getPointAt(u, this.p);
      this.curve.getTangentAt(u, this.tan);
      this.tan.y = 0;
      this.tan.normalize();
      this.side.crossVectors(this.tan, this.up).normalize();
      const bodyI = u * (count - 1);
      // radius profile: full behind the head, a slight narrowing along the body, and a pointed tail over
      // the last ~1.6 units whatever the length (so a short snake is still a snake, not a leaf)
      const fromTail = (1 - u) * length;
      const tip = Math.min(1, 0.12 + Math.pow(fromTail / 1.7, 0.75) * 0.88);
      const taper = (1 - Math.min(0.22, u * length * 0.012)) * tip;
      const r = style.radius * taper * (1 + style.bulge(bodyI));
      const h = r * 0.9 * style.squash(u);
      const w = r * (2 - style.squash(u));
      const cy = style.floor + h + style.lift(u);
      style.color(u, bodyI, this.c);
      for (let k = 0; k <= RING; k++) {
        const a = (k / RING) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const o = (j * (RING + 1) + k) * 3;
        this.pos[o] = this.p.x + this.side.x * ca * w;
        this.pos[o + 1] = cy + sa * h;
        this.pos[o + 2] = this.p.z + this.side.z * ca * w;
        // ellipse normal
        let nx = this.side.x * ca / w;
        let ny = sa / h;
        let nz = this.side.z * ca / w;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl;
        ny /= nl;
        nz /= nl;
        this.nor[o] = nx;
        this.nor[o + 1] = ny;
        this.nor[o + 2] = nz;
        const t = (j * (RING + 1) + k) * 2;
        this.uv[t] = (u * length) / 0.9;
        this.uv[t + 1] = k / RING;
        // belly: the underside is lighter
        const belly = Math.max(0, Math.min(1, (-sa - 0.15) / 0.6)) * style.bellyAmount;
        this.c2.copy(this.c).lerp(style.belly, belly);
        this.col[o] = this.c2.r;
        this.col[o + 1] = this.c2.g;
        this.col[o + 2] = this.c2.b;
      }
    }
    this.geometry.setDrawRange(0, (samples - 1) * RING * 6);
    for (const name of ['position', 'normal', 'uv', 'color']) {
      const attr = this.geometry.getAttribute(name) as THREE.BufferAttribute;
      attr.needsUpdate = true;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, samples * (RING + 1) * attr.itemSize);
    }
  }

  dispose(): void {
    this.geometry.dispose();
  }
}
