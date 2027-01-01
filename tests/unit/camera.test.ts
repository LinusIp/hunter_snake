import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { PLAY_FOV, PLAY_PITCH, fitBoard } from '../../src/render/fit.ts';

describe('the play camera', () => {
  for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 720], [1024, 768], [820, 820], [844, 390], [2560, 1080]] as const) {
    it(`shows every cell at ${w}x${h}`, () => {
      const { dist, shift } = fitBoard(w / h);
      const cam = new THREE.PerspectiveCamera(PLAY_FOV, w / h, 0.5, 200);
      cam.position.set(0, Math.sin(PLAY_PITCH) * dist, shift + Math.cos(PLAY_PITCH) * dist);
      cam.lookAt(0, 0, shift);
      cam.updateMatrixWorld();
      for (const x of [-8.5, 0, 8.5]) for (const z of [-8.5, 0, 8.5]) {
        const v = new THREE.Vector3(x, 0, z).project(cam);
        expect(Math.abs(v.x), `${x},${z}`).toBeLessThanOrEqual(1);
        expect(Math.abs(v.y), `${x},${z}`).toBeLessThanOrEqual(1);
      }
      expect(dist).toBeLessThan(30);
    });
  }
});
