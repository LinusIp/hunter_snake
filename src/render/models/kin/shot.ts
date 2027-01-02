/**
 * The relatives were traced in the pixels of their cards (docs/concepts/09-shop-screen-v2.webp; a card's square is 166
 * wide, see `sheet-card` in scripts/fit.mjs). Seen through its card's camera, this turns them into places and directions.
 */
import * as THREE from 'three';

const [YAW, PITCH] = [0.5, 0.19];
export function shot({ look, tall }: { look: number; tall: number }) {
  /** world units to a pixel */
  const px = tall / 166;
  const far = tall / 2 / Math.tan(Math.PI / 18); // the camera's distance: a 20 degree lens
  const right = new THREE.Vector3(-Math.cos(YAW), 0, -Math.sin(YAW));
  const towards = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), -Math.cos(YAW) * Math.cos(PITCH));
  const up = new THREE.Vector3().crossVectors(towards, right);
  return {
    px, right, up, towards,
    /** what a pixel shows, `near` units nearer to the viewer than the middle of the dragon */
    at(x: number, y: number, near = 0): THREE.Vector3 {
      const k = px * (1 - near / far);
      return new THREE.Vector3(0, look, 0).addScaledVector(right, (x - 83) * k).addScaledVector(up, (83 - y) * k).addScaledVector(towards, near);
    },
    /** a direction as the viewer sees it: to the right, up, and towards him */
    dir: (r: number, u: number, t: number) => new THREE.Vector3().addScaledVector(right, r).addScaledVector(up, u).addScaledVector(towards, t).normalize(),
  };
}
