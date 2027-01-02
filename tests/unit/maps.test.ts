import { describe, expect, it } from 'vitest';
import { MAPS } from '../../src/game/maps.ts';
import { tidy } from '../../src/game/mapgen.ts';
import { LEVELS } from '../../src/game/levels.ts';

const solid = (ch: string | undefined): boolean => ch === undefined || ch === '#' || ch === 'X';

describe('hand-drawn boards', () => {
  for (const [name, rows] of Object.entries(MAPS)) {
    it(`${name}: arrows, slides and rooms all lead somewhere`, () => {
      expect(tidy(rows)).toEqual(rows);
      // no dead ends: a snake can't turn round in one
      for (let r = 0; r < 17; r++) for (let c = 0; c < 17; c++) {
        if (solid(rows[r]![c])) continue;
        const shut = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([dr, dc]) => solid(rows[r + dr!]?.[c + dc!])).length;
        expect(shut, `${r},${c}`).toBeLessThan(3);
      }
    });
  }

  it('every level has a board of its own', () => {
    const seen = new Map<string, string>();
    for (const l of LEVELS) {
      const k = (l.map ?? []).join('\n');
      expect(seen.get(k), l.name).toBeUndefined();
      expect(k.replace(/[.\n]/g, '').length, `${l.name} is not empty`).toBeGreaterThan(0);
      seen.set(k, l.name);
    }
  });
});
