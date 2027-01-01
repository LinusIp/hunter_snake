import * as THREE from 'three';

/** The board's edge, from its middle: 17 cells and a little of the kerb. */
export const BOARD_HALF = 8.65;
export const PLAY_FOV = 45;
export const PLAY_PITCH = 0.8;

const cache = new Map<number, { dist: number; shift: number }>();

/**
 * The closest camera that still shows every cell, for a window of this shape: how far away it is, and how far its aim
 * moves towards the near edge. The top tenth stays free for the score and the goal.
 */
export function fitBoard(aspect: number): { dist: number; shift: number } {
  const key = Math.round(aspect * 50) / 50;
  const hit = cache.get(key);
  if (hit) return hit;
  const cam = new THREE.PerspectiveCamera(PLAY_FOV, key, 0.5, 200);
  const near = new THREE.Vector3(), far = new THREE.Vector3();
  let best = { dist: 40, shift: 2 };
  search: for (let dist = 14; dist < 60; dist += 0.25) {
    for (let shift = -3; shift <= 5; shift += 0.25) {
      cam.position.set(0, Math.sin(PLAY_PITCH) * dist, shift + Math.cos(PLAY_PITCH) * dist);
      cam.lookAt(0, 0, shift);
      cam.updateMatrixWorld();
      near.set(BOARD_HALF, 0, BOARD_HALF).project(cam);
      far.set(BOARD_HALF, 1, -BOARD_HALF).project(cam);
      if (near.y >= -0.98 && far.y <= 0.8 && Math.abs(near.x) <= 0.98) {
        best = { dist, shift };
        break search;
      }
    }
  }
  cache.set(key, best);
  return best;
}
