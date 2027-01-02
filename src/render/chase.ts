/**
 * The chase camera: close behind the snake and a little above it, looking along its path. It turns with the snake,
 * stays over the board so scenery never comes between, and backs off slightly as the snake grows.
 */
import { GRID, type Dir } from '../game/types.ts';

/** Camera yaw for each heading: 0 looks along -z (UP). */
export const HEADING: Record<Dir, number> = { UP: 0, LEFT: Math.PI / 2, DOWN: Math.PI, RIGHT: -Math.PI / 2 };

export interface ChaseShape { fov: number; dist: number; height: number; ahead: number }
/** A tall phone screen sees little to the sides, so it gets a wider lens from slightly further back. */
export function chaseShape(aspect: number): ChaseShape {
  return aspect < 0.9 ? { fov: 74, dist: 5.2, height: 3.5, ahead: 3.4 } : { fov: 60, dist: 4.7, height: 2.8, ahead: 4 };
}

/** The camera never leaves the board by more than this. */
export const CHASE_LIMIT = GRID + 1.2;

export interface View { x: number; y: number; z: number; lx: number; ly: number; lz: number }

/** Where the camera stands and looks for a head at (x, z), a yaw, and a snake of this length. */
export function chaseView(x: number, z: number, yaw: number, length: number, s: ChaseShape, out: View): View {
  const dist = s.dist + Math.min(1.2, Math.max(0, length - 4) * 0.05);
  const bx = Math.sin(yaw), bz = Math.cos(yaw); // backwards
  const cx = Math.max(-CHASE_LIMIT, Math.min(CHASE_LIMIT, x + bx * dist));
  const cz = Math.max(-CHASE_LIMIT, Math.min(CHASE_LIMIT, z + bz * dist));
  // with its back to the edge there's less room behind: rise instead, and look closer so the head stays in the picture
  const short = Math.max(0, dist - Math.hypot(cx - x, cz - z));
  const ahead = s.ahead * (1 - 0.48 * (short / dist));
  out.x = cx;
  out.z = cz;
  out.y = s.height + short * 0.5;
  out.lx = x - bx * ahead;
  out.lz = z - bz * ahead;
  out.ly = -0.3;
  return out;
}

/** The shortest way round from one angle to another. */
export const turnBy = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Undoes the snake models' ease-in-out between cells, so from close behind it glides instead of stepping. */
export const evenPace = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : 0.5 - Math.sin(Math.asin(1 - 2 * t) / 3));
