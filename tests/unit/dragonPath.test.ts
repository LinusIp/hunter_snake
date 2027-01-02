import { describe, expect, it } from 'vitest';
import { BoardPath, wrap, type Spot } from '../../src/render/models/path.ts';
import type { SnakeFrame } from '../../src/render/Snake.tsx';

const cells = (s: string) => {
  const c = { x: 0, z: 0 };
  return [{ ...c }, ...[...s].map((d) => { if (d === 'U') c.z--; if (d === 'D') c.z++; if (d === 'L') c.x--; if (d === 'R') c.x++; return { ...c }; })];
};
const frame = (segments: { x: number; z: number }[], prev = segments, t = 1, teleported = false): SnakeFrame => ({ segments, prev, t, dir: 'UP', invincible: false, raging: false, shielded: false, teleported, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false });
const spot = (p: BoardPath, s: number): Spot => p.at(s, { x: 0, z: 0, yaw: 0 });

describe('the line a dragon lies along', () => {
  it('runs smoothly round corners: no jumps in place or direction', () => {
    const path = new BoardPath(100);
    expect(path.set(frame(cells('DDRRDLDDDRRU')))).toBe(true);
    let a = spot(path, 0);
    for (let s = 0.01; s < path.length + 0.5; s += 0.01) {
      const b = spot(path, s);
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeCloseTo(0.01, 4);
      expect(Math.abs(wrap(b.yaw - a.yaw))).toBeLessThan(0.025);
      a = b;
    }
  });
  it('slides on without a jolt from one step to the next, growing or not', () => {
    const all = cells('DDRRDLDDDRRU');
    for (const grows of [false, true]) {
      const path = new BoardPath(100);
      const now = all.slice(1, 9);
      const next = all.slice(0, grows ? 9 : 8);
      path.set(frame(now));
      const was = [0, 1, 2.5, 4, 6.3].map((s) => spot(path, s));
      const length = path.length;
      path.set(frame(next, now, 0.0001));
      expect(path.length).toBeCloseTo(length, 2);
      [0, 1, 2.5, 4, 6.3].forEach((s, i) => {
        const b = spot(path, s);
        expect(Math.hypot(b.x - was[i]!.x, b.z - was[i]!.z)).toBeLessThan(0.01);
      });
    }
  });
  it('keeps the head on its own cell line in a turn', () => {
    const path = new BoardPath(100);
    path.set(frame(cells('LDDDD'), cells('LDDDD').slice(1).concat({ x: -1, z: 5 }), 0.3));
    const p = spot(path, 0);
    expect([p.x, p.z]).toEqual([path.headX, path.headZ].map((v) => expect.closeTo(v, 5)));
    expect(path.headZ).toBe(0);
  });
  it('comes apart cleanly at a portal', () => {
    const path = new BoardPath(100);
    path.set(frame([{ x: 9, z: 9 }, { x: 0, z: 0 }, { x: 0, z: 1 }, { x: 0, z: 2 }], undefined, 1, true));
    for (let s = 0; s < path.length; s += 0.05) {
      const p = spot(path, s);
      expect(Math.min(Math.hypot(p.x - 9, p.z - 9), Math.abs(p.x))).toBeLessThan(0.6);
    }
  });
  it('copes with a doubled last cell and a lone head', () => {
    const path = new BoardPath(100);
    const c = cells('DDD');
    path.set(frame([...c, { ...c[3]! }]));
    for (let s = 0; s < path.length + 0.4; s += 0.1) expect(Number.isFinite(spot(path, s).x)).toBe(true);
    expect(path.set(frame([{ x: 3, z: 4 }]))).toBe(false);
    expect(path.headX).toBe(3);
  });
});
