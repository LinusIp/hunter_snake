import { beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CAMERA_MODES, PITCH_MAX, PITCH_MIN, ZOOM_MAX, ZOOM_MIN, aimPose, boardPose, dragOrbit, freePose, newPose, nextCamera, orbit, steering, topPose, zoomOrbit, type CameraMode, type Pose } from '../../src/render/cameras.ts';
import { PLAY_PITCH } from '../../src/render/fit.ts';
import { HEADING } from '../../src/render/chase.ts';
import type { Dir } from '../../src/game/types.ts';

const SHAPES = [['desktop', 1920 / 911], ['laptop', 1.6], ['tablet', 1], ['phone', 390 / 844], ['phone on its side', 844 / 390]] as const;
const see = (p: Pose, aspect: number, mode: CameraMode = 'free') => {
  const cam = new THREE.PerspectiveCamera(p.fov, aspect, 0.5, 200);
  cam.position.set(p.x, p.y, p.z);
  aimPose(p, mode, cam.quaternion);
  cam.updateMatrixWorld();
  return (x: number, z: number) => new THREE.Vector3(x, 0, z).project(cam);
};
const DIR: Record<Dir, [number, number]> = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };

beforeEach(() => Object.assign(orbit, { yaw: 0, pitch: PLAY_PITCH, zoom: 1 }));

describe('the four cameras', () => {
  it('take turns', () => {
    let m = CAMERA_MODES[0]!;
    const seen = CAMERA_MODES.map(() => (m = nextCamera(m)));
    expect(new Set(seen).size).toBe(4);
    expect(m).toBe('chase');
  });

  for (const [name, aspect] of SHAPES) {
    it(`${name}: from above, every cell shows and up is up`, () => {
      const at = see(topPose(aspect, newPose()), aspect, 'top');
      for (const x of [-8.5, 8.5]) for (const z of [-8.5, 8.5]) {
        const v = at(x, z);
        expect(Math.abs(v.x), `${x},${z}`).toBeLessThanOrEqual(1);
        expect(Math.abs(v.y), `${x},${z}`).toBeLessThanOrEqual(1);
      }
      expect(at(0, -5).y).toBeGreaterThan(at(0, 5).y);
      expect(at(5, 0).x).toBeGreaterThan(at(-5, 0).x);
    });

    it(`${name}: turning with the snake keeps the board in view, with the way ahead at the top`, () => {
      for (const dir of Object.keys(DIR) as Dir[]) {
        const head = { x: 2, z: -3 }, at = see(boardPose(HEADING[dir], head, aspect, newPose()), aspect);
        if (aspect >= 0.9) for (const x of [-8.5, 8.5]) for (const z of [-8.5, 8.5]) expect(Math.max(Math.abs(at(x, z).x), Math.abs(at(x, z).y))).toBeLessThanOrEqual(1);
        const [dx, dz] = DIR[dir];
        expect(at(head.x + dx * 3, head.z + dz * 3).y).toBeGreaterThan(at(head.x, head.z).y);
      }
    });

    it(`${name}: the free camera always keeps the snake in view and stays above the scenery`, () => {
      for (const zoom of [ZOOM_MIN, 0.7, 1, ZOOM_MAX]) for (const pitch of [PITCH_MIN, 0.8, PITCH_MAX]) for (let yaw = 0; yaw < 6.3; yaw += 0.7) for (const head of [{ x: 0, z: 0 }, { x: 8, z: -8 }, { x: -8, z: 3 }]) {
        const p = freePose({ yaw, pitch, zoom }, head, aspect, newPose());
        const v = see(p, aspect)(head.x, head.z);
        expect(Math.max(Math.abs(v.x), Math.abs(v.y)), JSON.stringify({ zoom, pitch, yaw, head })).toBeLessThan(1.02);
        if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 12.3) expect(p.y).toBeGreaterThan(10);
      }
    });
  }

  it('the free camera starts on the whole board', () => {
    for (const [, aspect] of SHAPES) {
      if (aspect < 0.9) continue;
      const at = see(freePose({ ...orbit }, { x: 5, z: 5 }, aspect, newPose()), aspect);
      for (const x of [-8.5, 8.5]) for (const z of [-8.5, 8.5]) expect(Math.max(Math.abs(at(x, z).x), Math.abs(at(x, z).y))).toBeLessThanOrEqual(1);
    }
  });
});

describe('steering', () => {
  it('is the snake\'s own behind it, and the board\'s from above', () => {
    for (const m of ['chase', 'turn'] as const) {
      expect(steering(m, 'LEFT')).toEqual({ turn: 'left' });
      expect(steering(m, 'RIGHT')).toEqual({ turn: 'right' });
      expect(steering(m, 'UP')).toBeNull();
    }
    for (const d of Object.keys(DIR) as Dir[]) expect(steering('top', d)).toEqual({ dir: d });
  });

  it('follows the free camera round: the arrow goes where it points on the screen', () => {
    for (const yaw of [0, 0.5, 1.2, 2.4, 3.3, 4.6, -1.4, 9]) {
      orbit.yaw = yaw;
      const at = see(freePose({ ...orbit }, { x: 0, z: 0 }, 1.6, newPose()), 1.6);
      const r = steering('free', 'RIGHT') as { dir: Dir }, u = steering('free', 'UP') as { dir: Dir };
      const go = (d: Dir) => { const a = at(0, 0), b = at(DIR[d][0], DIR[d][1]); return { x: b.x - a.x, y: b.y - a.y }; };
      expect(go(r.dir).x).toBeGreaterThan(0);
      expect(go(u.dir).y).toBeGreaterThan(0);
    }
  });

  it('the mouse turns it within limits', () => {
    dragOrbit(100, 0);
    expect(orbit.yaw).toBeLessThan(0);
    dragOrbit(0, 9999);
    expect(orbit.pitch).toBe(PITCH_MAX);
    dragOrbit(0, -9999);
    expect(orbit.pitch).toBe(PITCH_MIN);
    zoomOrbit(0.001);
    expect(orbit.zoom).toBe(ZOOM_MIN);
    zoomOrbit(1000);
    expect(orbit.zoom).toBe(ZOOM_MAX);
  });

  it('the free camera keeps its keys while it sits near a diagonal', () => {
    orbit.yaw = 0;
    steering('free', 'UP');
    orbit.yaw = (Math.PI / 180) * 48;
    expect(steering('free', 'UP')).toEqual({ dir: 'UP' });
    orbit.yaw = (Math.PI / 180) * 60;
    expect(steering('free', 'UP')).toEqual({ dir: 'LEFT' });
    orbit.yaw = (Math.PI / 180) * 42;
    expect(steering('free', 'UP')).toEqual({ dir: 'LEFT' });
    orbit.yaw = (Math.PI / 180) * 30;
    expect(steering('free', 'UP')).toEqual({ dir: 'UP' });
  });
});
