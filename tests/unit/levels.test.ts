import { describe, expect, it } from 'vitest';
import { LEVELS, WORLDS } from '../../src/game/levels.ts';
import { parseMap, reachable, idx } from '../../src/game/board.ts';
import { createGame, resultOf, update } from '../../src/game/engine.ts';
import { autoplay } from '../../src/game/bot.ts';

describe('levels', () => {
  it('has at least 105 levels in worlds of 10', () => {
    expect(LEVELS.length).toBeGreaterThanOrEqual(105);
    for (const w of WORLDS) expect(LEVELS.filter((l) => l.world === w.id).length).toBe(10);
  });

  it('keeps the five original realms', () => {
    expect(LEVELS.slice(0, 5).map((l) => [l.name, l.theme, l.objective, l.knights])).toEqual([
      ['Green Valley', 'VALLEY', { type: 'castles', count: 5 }, 1],
      ['Midnight Realm', 'NIGHT', { type: 'castles', count: 7 }, 2],
      ['Desert Sands', 'DESERT', { type: 'castles', count: 9 }, 3],
      ['Frozen Tundra', 'FROZEN', { type: 'castles', count: 12 }, 4],
      ['Volcano Core', 'VOLCANO', { type: 'castles', count: 15 }, 5],
    ]);
  });

  for (const level of LEVELS) {
    it(`level ${level.id} "${level.name}" is well formed`, () => {
      const m = parseMap(level.map);
      const s = m.start;
      // start corridor
      for (const dz of [-3, -2, -1, 0, 1, 2]) expect(m.tiles[idx(s.x, s.z + dz)], `start cell ${dz}`).toBe('floor');
      const open = reachable(m.tiles, m.portals, s, true);
      const closed = reachable(m.tiles, m.portals, s, false);
      for (const k of m.keys) expect(closed[idx(k.x, k.z)], 'key reachable').toBe(true);
      for (const g of m.gems) expect(open[idx(g.x, g.z)], 'gem reachable').toBe(true);
      if (level.objective.type === 'gems') expect(m.gems.length).toBeGreaterThan(0);
      if (level.objective.type === 'boss') expect(level.powerups).toContain('rage');
      for (const route of level.guards) for (const p of route) expect(m.tiles[idx(p.x, p.z)]).not.toBe('wall');
      expect(level.stars[0]).toBeLessThan(level.stars[1]);
    });
  }
});

describe('every level can be won', () => {
  for (const level of LEVELS) {
    it(`bot clears level ${level.id} "${level.name}"`, () => {
      let wins = 0;
      const notes: string[] = [];
      for (let seed = 0; seed < 6 && wins === 0; seed++) {
        const s = autoplay(createGame(level, level.seed + seed * 101));
        const r = resultOf(s);
        if (r.won) wins++;
        else notes.push(`${s.cause} t=${Math.round(s.time / 1000)}s score=${s.score}`);
      }
      expect(wins, notes.join(' | ')).toBeGreaterThan(0);
    });
  }
});

describe('engine rules', () => {
  it('an arrow never turns the snake back into itself', async () => {
    const { createGame, update, pushDirection } = await import('../../src/game/engine.ts');
    const level = { ...LEVELS[0]!, map: ['.................', '.................', '.................', '.................', '.................', '.................', '........v........', ...Array.from({ length: 10 }, () => '.................')], knights: 0 };
    const s = createGame(level);
    for (let i = 0; i < 4; i++) update(s, s.nextStepAt - s.time);
    expect(s.status).toBe('playing');
    expect(s.snake[0]).toEqual({ x: 0, z: -4 });
    pushDirection(s, 'LEFT');
    update(s, s.nextStepAt - s.time);
    expect(s.status).toBe('playing');
  });

  it('the first seconds of every level are safe when you do nothing', () => {
    for (const level of LEVELS) {
      const s = createGame({ ...level, knights: 0, chasers: 0, ghosts: 0, guards: [], boss: undefined });
      update(s, 900);
      expect(s.status, `level ${level.id}`).not.toBe('lost');
    }
  });
});
