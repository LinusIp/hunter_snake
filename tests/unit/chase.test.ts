import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CHASE_LIMIT, HEADING, chaseShape, chaseView, evenPace, turnBy } from '../../src/render/chase.ts';
import { GRID, type Dir } from '../../src/game/types.ts';
import { createGame, pushTurn } from '../../src/game/engine.ts';
import { LEVELS } from '../../src/game/levels.ts';

const STEP: Record<Dir, [number, number]> = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };
const out = () => ({ x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0 });

describe('the chase camera', () => {
  for (const [name, aspect] of [['desktop', 1.6], ['phone', 390 / 844], ['phone on its side', 844 / 390]] as const) {
    it(`${name}: sees the head and the next cells from every cell, in every heading`, () => {
      const s = chaseShape(aspect);
      const cam = new THREE.PerspectiveCamera(s.fov, aspect, 0.5, 200);
      for (const dir of Object.keys(STEP) as Dir[]) for (let x = -GRID; x <= GRID; x += 4) for (let z = -GRID; z <= GRID; z += 4) for (const len of [3, 40]) {
        const v = chaseView(x, z, HEADING[dir], len, s, out());
        expect(Math.max(Math.abs(v.x), Math.abs(v.z))).toBeLessThanOrEqual(CHASE_LIMIT + 1e-9);
        expect(v.y).toBeGreaterThan(2); // always clear of walls, whose tops are at 0.5
        cam.position.set(v.x, v.y, v.z);
        cam.lookAt(v.lx, v.ly, v.lz);
        cam.updateMatrixWorld();
        const [dx, dz] = STEP[dir];
        for (const k of [0, 1, 2, 3, 5]) {
          const p = new THREE.Vector3(x + dx * k, 0, z + dz * k).project(cam);
          expect(Math.abs(p.x), `${dir} ${x},${z} +${k}`).toBeLessThan(0.9);
          expect(p.y > -0.95 && p.y < 0.75 && p.z < 1, `${dir} ${x},${z} +${k}: ${p.y.toFixed(2)}`).toBe(true);
        }
        // the cells to either side of the next step, where a turn leads
        for (const side of [-1, 1]) {
          const p = new THREE.Vector3(x + dx * 2 + dz * side, 0, z + dz * 2 - dx * side).project(cam);
          expect(Math.abs(p.x)).toBeLessThan(1);
        }
      }
    });
  }

  it('turns the short way round', () => {
    expect(turnBy(HEADING.RIGHT, HEADING.DOWN)).toBeCloseTo(-Math.PI / 2);
    expect(turnBy(HEADING.DOWN, HEADING.RIGHT)).toBeCloseTo(Math.PI / 2);
    expect(turnBy(Math.PI * 4, HEADING.LEFT)).toBeCloseTo(Math.PI / 2);
  });

  it('left on the screen is left for the snake', () => {
    for (const dir of Object.keys(STEP) as Dir[]) {
      const g = createGame(LEVELS[0]!);
      g.dir = dir;
      pushTurn(g, 'left');
      expect(turnBy(HEADING[dir], HEADING[g.queue[0]!])).toBeCloseTo(Math.PI / 2);
    }
  });

  it('glides at an even pace through the models\' easing', () => {
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const u = evenPace(t);
      expect(u * u * (3 - 2 * u)).toBeCloseTo(Math.min(1, t), 5);
    }
  });
});
