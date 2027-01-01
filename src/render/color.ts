import * as THREE from 'three';
/** Relative luminance of a colour, 0 (black) to 1 (white). */
export function inkLum(hex: string): number {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}
