/**
 * The four cameras a player can choose, as plain maths: where each one stands, where it looks and how wide.
 * GameScene moves the real camera there and flies between them when the choice changes.
 */
import * as THREE from 'three';
import { HEADING, chaseShape, chaseView, turnBy, type View } from './chase.ts';
import { PLAY_FOV, PLAY_PITCH, fitBoard } from './fit.ts';
import { DIRS } from '../game/board.ts';
import type { Dir } from '../game/types.ts';

export type CameraMode = 'chase' | 'free' | 'top' | 'turn';
export const CAMERA_MODES: CameraMode[] = ['chase', 'free', 'top', 'turn'];
export const nextCamera = (m: CameraMode): CameraMode => CAMERA_MODES[(CAMERA_MODES.indexOf(m) + 1) % CAMERA_MODES.length]!;

export interface Pose extends View { fov: number }
export const newPose = (): Pose => ({ x: 0, y: 14, z: 11, lx: 0, ly: 0, lz: 0, fov: PLAY_FOV });

/** The free camera's own state: the mouse moves it, the scene follows, and steering asks which way it faces. */
export const orbit = { yaw: 0, pitch: PLAY_PITCH, zoom: 1 };
export const PITCH_MIN = 0.35;
export const PITCH_MAX = 1.45;
export const ZOOM_MIN = 0.35;
export const ZOOM_MAX = 1.15;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export function dragOrbit(dx: number, dy: number): void {
  orbit.yaw -= dx * 0.006;
  orbit.pitch = clamp(orbit.pitch + dy * 0.005, PITCH_MIN, PITCH_MAX);
}
export function zoomOrbit(by: number): void {
  orbit.zoom = clamp(orbit.zoom * by, ZOOM_MIN, ZOOM_MAX);
}

/**
 * The side of the board the free camera looks from, in quarter turns. Near a diagonal two sides are equally close:
 * keep the one in use until the other is clearly nearer, so the keys don't swap over a few degrees.
 */
let side = 0;
function facing(): number {
  const at = orbit.yaw / (Math.PI / 2);
  if (Math.abs(at - side) > 0.58) side = Math.round(at);
  return side;
}

/** What an arrow key or a swipe means: a turn of the snake itself, or a direction on the board. */
export function steering(mode: CameraMode, screen: Dir): { turn: 'left' | 'right' } | { dir: Dir } | null {
  if (mode === 'chase' || mode === 'turn') return screen === 'LEFT' ? { turn: 'left' } : screen === 'RIGHT' ? { turn: 'right' } : null;
  const quarter = mode === 'free' ? facing() : 0;
  return { dir: DIRS[(((DIRS.indexOf(screen) - quarter) % 4) + 4) % 4] as Dir };
}

/** Beyond the board's rim stand castles and trees: keep above them. */
function clearOfScenery(p: Pose): void {
  const out = clamp((Math.max(Math.abs(p.x), Math.abs(p.z)) - 9.2) / 3, 0, 1);
  p.y = Math.max(p.y, 10.5 * out);
}

/** The whole board at an angle, from any side. A phone held upright is too narrow for that, so it follows the snake. */
export function boardPose(yaw: number, head: { x: number; z: number }, aspect: number, out: Pose): Pose {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  if (aspect < 0.9) {
    const tx = clamp(head.x, -4, 4), tz = clamp(head.z, -4, 4);
    const flat = Math.cos(1) * 20;
    Object.assign(out, { x: tx + s * flat, y: Math.sin(1) * 20, z: tz + c * flat, lx: tx - s * 0.5, ly: -0.5, lz: tz - c * 0.5, fov: 55 });
  } else {
    const fit = fitBoard(aspect);
    const flat = Math.cos(PLAY_PITCH) * fit.dist;
    Object.assign(out, { x: s * (fit.shift + flat), y: Math.sin(PLAY_PITCH) * fit.dist, z: c * (fit.shift + flat), lx: s * fit.shift, ly: 0, lz: c * fit.shift, fov: PLAY_FOV });
  }
  return out;
}

/** Turned with the mouse, like the very first version. Zoomed in, it stays with the snake. */
export function freePose(o: { yaw: number; pitch: number; zoom: number }, head: { x: number; z: number }, aspect: number, out: Pose): Pose {
  const portrait = aspect < 0.9;
  const fit = fitBoard(aspect);
  const s = Math.sin(o.yaw), c = Math.cos(o.yaw);
  const corner = (2 * s * c) ** 2; // 1 when a corner of the board points at the camera: that needs more room
  const dist = (portrait ? 21 : fit.dist * (1 + 0.22 * corner)) * o.zoom;
  // square on and from high up the whole board stays put; otherwise the camera goes along with the snake
  const near = portrait ? 1 : clamp(Math.max((1 - o.zoom) / 0.45, (PLAY_PITCH - o.pitch) * 2, 0.45 * corner, (o.pitch - PLAY_PITCH) * 0.6), 0, 1);
  const reach = portrait ? clamp(4.5 + (1 - o.zoom) * 7, 4.5, 8) : 8;
  const shift = portrait ? 0 : fit.shift * (1 - near) * clamp(1 - (o.pitch - PLAY_PITCH) * 1.5, 0, 1);
  const tx = clamp(head.x, -reach, reach) * near + s * shift, tz = clamp(head.z, -reach, reach) * near + c * shift;
  const flat = Math.cos(o.pitch) * dist;
  Object.assign(out, { x: tx + s * flat, y: Math.sin(o.pitch) * dist, z: tz + c * flat, lx: tx, ly: 0, lz: tz, fov: portrait ? 55 : PLAY_FOV });
  clearOfScenery(out);
  return out;
}

/** How high the camera from above hangs: any higher and the distance haze would wash out the board. */
export const TOP_HEIGHT = 32;
/** Straight down and flat like a drawing. The score keeps the strip above the board. */
export function topPose(aspect: number, out: Pose): Pose {
  const half = 8.9;
  const bar = aspect < 0.9 ? 0 : 0.1; // part of the height the score takes
  const tan = Math.max(half / (TOP_HEIGHT * (1 - bar)), half / (TOP_HEIGHT * aspect));
  const shift = -bar * tan * TOP_HEIGHT;
  return Object.assign(out, { x: 0, y: TOP_HEIGHT, z: shift, lx: 0, ly: 0, lz: shift, fov: (Math.atan(tan) * 360) / Math.PI });
}

export function chasePose(x: number, z: number, yaw: number, length: number, aspect: number, out: Pose): Pose {
  const shape = chaseShape(aspect);
  chaseView(x, z, yaw, length, shape, out);
  out.fov = shape.fov;
  return out;
}

const eye = new THREE.Vector3(), target = new THREE.Vector3(), turn = new THREE.Matrix4();
const SKY = new THREE.Vector3(0, 1, 0), FAR_SIDE = new THREE.Vector3(0, 0, -1);
/** Which way a pose looks. Straight down there is no sky to keep upright, so the board's far side stays up. */
export function aimPose(p: Pose, mode: CameraMode, out: THREE.Quaternion): THREE.Quaternion {
  return out.setFromRotationMatrix(turn.lookAt(eye.set(p.x, p.y, p.z), target.set(p.lx, p.ly, p.lz), mode === 'top' ? FAR_SIDE : SKY));
}

export function mixPose(a: Pose, b: Pose, t: number, out: Pose): Pose {
  for (const k of ['x', 'y', 'z', 'lx', 'ly', 'lz', 'fov'] as const) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

export const headingOf = (d: Dir): number => HEADING[d];
export { turnBy };
