import * as THREE from 'three';

let dot: THREE.Texture | null = null;
/** A soft round glow, white in the middle (particles are never square: ART.md). */
export function softDot(): THREE.Texture | null {
  if (dot || typeof document === 'undefined') return dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  dot = new THREE.CanvasTexture(c);
  return dot;
}

let flake: THREE.Texture | null = null;
/** A small flame-shaped ember (the phoenix's floating sparks). */
export function emberFlake(): THREE.Texture | null {
  if (flake || typeof document === 'undefined') return flake;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const r = g.createRadialGradient(32, 38, 0, 32, 36, 26);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.5, 'rgba(255,255,255,0.8)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.beginPath();
  g.moveTo(32, 4);
  g.quadraticCurveTo(50, 30, 44, 46);
  g.quadraticCurveTo(32, 60, 20, 46);
  g.quadraticCurveTo(14, 30, 32, 4);
  g.fill();
  flake = new THREE.CanvasTexture(c);
  return flake;
}
