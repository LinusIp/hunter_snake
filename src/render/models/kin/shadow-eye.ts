/** The shadow dragon's eyes, painted after its card: a violet crescent, a soft magenta ring and a pupil that melts into
 *  the brow's shade. Each eye has its own picture, as the light falls the same way in both. */
import type * as THREE from 'three';

type Paint = CanvasRenderingContext2D;
type Stops = [at: number, color: string][];
/** paints over the eye's own canvas; `side` 1 is the near eye (+x), -1 its twin */
export function shadowEye(map: THREE.Texture, side: 1 | -1): void {
  const c = map.image as HTMLCanvasElement;
  const g = c.getContext('2d') as Paint;
  // pixels of the card, enlarged, -> the painting, which the round ball foreshortens towards its rim
  const on = (mid: number) => (k: number) => 512 + (Math.asin(Math.max(-0.999, Math.min(0.999, (k - mid) / 370))) / 1.5) * 512;
  const [X, Y] = [on(376), on(405)];
  const box = (x: number, y: number, rx: number, ry: number) => {
    const [l, r, t, b] = [X(x - rx), X(x + rx), Y(y - ry), Y(y + ry)];
    return [(l + r) / 2, (t + b) / 2, (r - l) / 2, (b - t) / 2] as const;
  };
  const ramp = (x0: number, y0: number, x1: number, y1: number, stops: Stops) => {
    const l = g.createLinearGradient(X(x0), Y(y0), X(x1), Y(y1));
    for (const [at, color] of stops) l.addColorStop(at, color);
    return l;
  };
  const oval = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, blur: number, turn = 0) => {
    g.filter = blur ? `blur(${blur}px)` : 'none';
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(...box(x, y, rx, ry), turn, 0, Math.PI * 2);
    g.fill();
  };
  /** part of a ring, from `a` to `b` radians (0 towards the nose, down is positive) */
  const arc = (x: number, y: number, rx: number, ry: number, a: number, b: number, wide: number, color: string, blur: number) => {
    g.filter = `blur(${blur}px)`;
    g.strokeStyle = color;
    g.lineWidth = wide;
    g.lineCap = 'round';
    g.beginPath();
    g.ellipse(...box(x, y, rx, ry), 0, a, b);
    g.stroke();
  };
  g.globalAlpha = 1;
  // the ball: violet under the brow, rosy white below
  g.filter = 'none';
  g.fillStyle = ramp(0, 170, 0, 680, [[0, '#6a2ea4'], [0.2, '#9c48d4'], [0.5, '#c978f4'], [0.75, '#e89cfa'], [1, '#ffc6ff']]);
  g.fillRect(0, 0, c.width, c.height);
  // where the iris sits: the middle of its ring
  const [ix, iy, rx, ry] = side > 0 ? [464, 448, 176, 232] : [478, 462, 170, 226];
  oval(ix, iy, rx + 10, ry + 8, '#7c2496', 12);
  oval(ix, iy, rx, ry, ramp(0, iy - ry, 0, iy + ry, [[0, '#2a0428'], [0.3, '#7a1468'], [0.62, '#a02484'], [0.86, '#c022a4'], [1, '#a81c9c']]), 6);
  // light caught in the ring, close round the pupil and brightest below
  arc(ix + 8, iy - 18, rx * 0.73, ry * 0.86, 0.5, 2.95, 24, '#d84cb8', 9);
  arc(ix + 4, iy - 16, rx * 0.72, ry * 0.86, 1.2, 2.3, 16, '#f07cd4', 8);
  arc(ix, iy, rx * 0.97, ry * 0.97, 0.15, 1.25, 9, '#b878ea', 5);
  // the pupil, and the black of the brow's shade that it melts into
  oval(ix + 12, iy - 34, rx * 0.64, ry * 0.76, '#070208', 9);
  oval(ix + 34, iy - 120, rx * 0.86, ry * 0.58, '#070208', 20);
  g.filter = 'none';
  g.fillStyle = ramp(0, 130, 0, 330, [[0, '#12051aff'], [0.35, '#1a0826c0'], [1, '#1a082600']]);
  g.fillRect(0, 0, c.width, c.height);
  // the ball turns away at the rim of the opening
  arc(400, 430, 282, 285, 1.3, 4.2, 60, '#4a1470', 12);
  const lights: [number, number, number, number, number][] = side > 0 ? [[394, 322, 30, 46, 0.3], [577, 390, 29, 37, -0.25]] : [[388, 330, 44, 44, 0.1]];
  for (const [x, y, w, h, turn] of lights) {
    oval(x, y, w * 1.25, h * 1.2, '#ff9ae6a0', 14, turn);
    oval(x, y, w, h, '#ffe9f6', 6, turn);
  }
  g.filter = 'none';
  map.needsUpdate = true;
}
