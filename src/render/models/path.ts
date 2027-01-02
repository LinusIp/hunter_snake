/**
 * The line a snake's body lies along on the board: through its cells, every corner a quarter circle, so nothing
 * steps sideways as it slides along. Distances run from the head (0) to the tail's end.
 */
import type { SnakeFrame } from '../Snake.tsx';
import type { Vec } from '../../game/types.ts';

const HALF_PI = Math.PI / 2;
export const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const step = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A point of the path: where, and which way it runs on towards the tail (as a rotation about y of +z). */
export interface Spot { x: number; z: number; yaw: number }

export class BoardPath {
  /** the head's own position, and the whole length from there to the tail's end */
  headX = 0;
  headZ = 0;
  length = 0;
  /** the cell the last lookup fell into: the next one is near it */
  private hint = 0;
  private n = 0;
  private start = 0;
  private offX = 0;
  private offZ = 0;
  private cells: Vec[] = [];
  /** per cell: the directions towards the tail on its head side and its tail side, and the path's length before it */
  private ax: Float32Array; private az: Float32Array; private bx: Float32Array; private bz: Float32Array; private sum: Float32Array;
  constructor(private readonly max: number) {
    [this.ax, this.az, this.bx, this.bz, this.sum] = Array.from({ length: 5 }, () => new Float32Array(max + 3)) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
  }

  /** Reads the snake's cells for this frame. False when there is no body to lay. */
  set(f: SnakeFrame): boolean {
    const { segments: S, prev } = f;
    const n = Math.min(S.length, this.max);
    if (!n) return false;
    const head = S[0]!;
    const was = prev[0] ?? head;
    const ease = f.t * f.t * (3 - 2 * f.t);
    const moved = was.x !== head.x || was.z !== head.z;
    const jump = f.teleported || Math.abs(head.x - was.x) + Math.abs(head.z - was.z) > 1.5;
    this.headX = jump ? head.x : was.x + (head.x - was.x) * ease;
    this.headZ = jump ? head.z : was.z + (head.z - was.z) * ease;
    if (n < 2) return false;
    // the cells from the head's to the one the tail is leaving
    const C = this.cells;
    C.length = 0;
    for (let i = 0; i < n; i++) C.push(S[i]!);
    const last = prev[n - 1];
    const leaving = moved && !!last && prev.length >= n && (last.x !== C[n - 1]!.x || last.z !== C[n - 1]!.z);
    if (leaving) C.push(last);
    const N = (this.n = C.length);
    // each stretch's direction; over a portal (or a doubled cell) the body runs straight on, on both sides
    const { ax, az, bx, bz, sum } = this;
    for (let i = 0; i < N; i++) {
      const c = C[i]!;
      const d = C[i + 1];
      const ok = d && Math.abs(d.x - c.x) + Math.abs(d.z - c.z) === 1;
      bx[i] = ok ? d.x - c.x : 0;
      bz[i] = ok ? d.z - c.z : 0;
      ax[i] = i ? bx[i - 1]! : 0;
      az[i] = i ? bz[i - 1]! : 0;
    }
    sum[0] = 0;
    for (let i = 0; i < N; i++) {
      if (!bx[i] && !bz[i]) { bx[i] = ax[i]!; bz[i] = az[i]!; }
      if (!ax[i] && !az[i]) { ax[i] = bx[i]!; az[i] = bz[i]!; }
      if (!bx[i] && !bz[i]) { ax[i] = bx[i] = 0; az[i] = bz[i] = 1; }
      sum[i + 1] = sum[i]! + (this.straight(i) ? 1 : HALF_PI / 2);
    }
    const back = moved ? 1 - ease : 0;
    this.hint = 0;
    this.start = this.far(back);
    this.length = this.far(n - 1 + (leaving ? back : 0)) - this.start;
    // the head cuts no corners: ease the neck from where it really is onto the path
    this.offX = this.offZ = 0;
    const p = this.at(0, { x: 0, z: 0, yaw: 0 });
    if (!jump) {
      this.offX = this.headX - p.x;
      this.offZ = this.headZ - p.z;
    }
    return true;
  }
  private straight(i: number): boolean { return this.ax[i]! * this.bx[i]! + this.az[i]! * this.bz[i]! !== 0; }
  /** the distance along the path of a place counted in cells */
  private far(u: number): number {
    const i = Math.max(0, Math.min(this.n - 1, Math.round(u)));
    return this.sum[i]! + (u - i + 0.5) * (this.sum[i + 1]! - this.sum[i]!);
  }

  /** The path `s` behind the head. Both ends run on straight. `sway` and `slope` move it sideways. */
  at(s: number, out: Spot, sway = 0, slope = 0): Spot {
    const { ax, az, bx, bz, sum, n } = this;
    const d = s + this.start;
    let i = Math.min(this.hint, n - 1);
    while (i < n - 1 && d >= sum[i + 1]!) i++;
    while (i > 0 && d < sum[i]!) i--;
    this.hint = i;
    const c = this.cells[i]!;
    let tx = bx[i]!;
    let tz = bz[i]!;
    const u = d - sum[i]!; // from where the path enters the cell
    if (this.straight(i) || u < 0 || u > HALF_PI / 2) {
      const before = u < 0 && !this.straight(i);
      if (before) { tx = ax[i]!; tz = az[i]!; }
      const from = before || this.straight(i) ? u - 0.5 : u - HALF_PI / 2 + 0.5;
      out.x = c.x + tx * from;
      out.z = c.z + tz * from;
    } else {
      const cos = Math.cos(u * 2);
      const sin = Math.sin(u * 2);
      out.x = c.x + 0.5 * (bx[i]! * (1 - cos) - ax[i]! * (1 - sin));
      out.z = c.z + 0.5 * (bz[i]! * (1 - cos) - az[i]! * (1 - sin));
      tx = ax[i]! * cos + bx[i]! * sin;
      tz = az[i]! * cos + bz[i]! * sin;
    }
    const k = 1 - step(0, 1.3, s);
    if (k) {
      const e = 1e-3;
      const dk = (1 - step(0, 1.3, s + e) - k) / e;
      out.x += this.offX * k;
      out.z += this.offZ * k;
      tx += this.offX * dk;
      tz += this.offZ * dk;
    }
    out.x += tz * sway;
    out.z -= tx * sway;
    out.yaw = Math.atan2(tx + tz * slope, tz - tx * slope);
    return out;
  }
}
