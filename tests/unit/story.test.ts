import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/game/levels.ts';
import { createGame, setAbility, update, useAbility, POWER_MS, type GameState } from '../../src/game/engine.ts';
import type { LevelDef } from '../../src/game/types.ts';
import { markSeen, newProgress, sanitize, type Progress } from '../../src/shared/progress.ts';
import {
  CUTSCENE_IDS, EGGS, ENDING, HATCHLINGS, INTRO, SPEAKERS, STAGES, WORLD_STORY, evolutionCutscene, type Line,
} from '../../src/story/data.ts';
import { _raw, levelLines } from '../../src/story/lines.ts';
import {
  EGG_TOTAL, abilityOf, clutchHome, cutscenesAfter, eggCount, endingFor, hatched, linesFor, restoredCount, stageOf, worldCardBefore, worldRestored,
} from '../../src/story/logic.ts';

const clear = (p: Progress, ids: number[], stars = 1): Progress => {
  for (const id of ids) p.levels[String(id)] = { stars, best: 100, bestTimeMs: 1000, clears: 1 };
  return p;
};
const upTo = (n: number, stars = 1) => clear(newProgress(), Array.from({ length: n }, (_, i) => i + 1), stars);

describe('story data', () => {
  it('has an intro and outro for every level, from known speakers, kept short', () => {
    expect(_raw).toHaveLength(11);
    for (const l of LEVELS) {
      const { intro, outro } = linesFor(l.id);
      expect(intro.length, `intro ${l.id}`).toBeGreaterThan(0);
      expect(outro.length, `outro ${l.id}`).toBeGreaterThan(0);
      for (const line of [...intro, ...outro]) {
        expect(SPEAKERS[line.who], `${l.id} ${line.who}`).toBeDefined();
        expect(line.text.length, line.text).toBeLessThanOrEqual(110);
      }
    }
  });

  it('boss levels use the boss banter; other levels have their own pair', () => {
    for (const w of WORLD_STORY) {
      expect(linesFor(w.world * 10).intro).toEqual(w.bossIntro);
      expect(linesFor(w.world * 10).outro).toEqual(w.bossOutro);
      for (let i = 0; i < 9; i++) expect(_raw[w.world - 1]![i]).not.toBeNull();
      expect(_raw[w.world - 1]![9]).toBeNull();
    }
    expect(levelLines(999).intro).toEqual([]);
  });

  it('every cutscene line has a known speaker and every shot has art and a description', () => {
    const scenes = [INTRO, ENDING, ...STAGES.slice(1).map((s) => evolutionCutscene(s.stage))];
    const lines: Line[] = scenes.flatMap((c) => c.shots.flatMap((s) => s.lines));
    for (const c of scenes) for (const s of c.shots) {
      expect(s.scene.actors.length).toBeGreaterThan(0);
      expect(s.alt.length).toBeGreaterThan(10);
    }
    for (const w of WORLD_STORY) lines.push(...w.bossIntro, ...w.bossOutro);
    for (const l of lines) expect(SPEAKERS[l.who]).toBeDefined();
  });

  it('has 33 eggs, three per world, on real levels, and 11 hatchlings', () => {
    expect(EGGS).toHaveLength(33);
    expect(EGG_TOTAL).toBe(33);
    expect(new Set(EGGS.map((e) => e.id)).size).toBe(33);
    for (const e of EGGS) {
      const l = LEVELS[e.levelId - 1]!;
      expect(l.world).toBe(e.world);
      if (e.slot === 'boss') expect(l.boss_level).toBe(true);
    }
    expect(HATCHLINGS.map((h) => h.world)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('evolution stages follow boss levels in order', () => {
    expect(STAGES.map((s) => s.stage)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const s of STAGES.slice(1)) expect(LEVELS[s.afterLevel - 1]!.boss_level).toBe(true);
    for (let i = 1; i < STAGES.length; i++) expect(STAGES[i]!.afterLevel).toBeGreaterThan(STAGES[i - 1]!.afterLevel);
  });

  it('knows every cutscene id', () => {
    expect(CUTSCENE_IDS).toContain('intro');
    expect(CUTSCENE_IDS).toContain('ending');
    expect(CUTSCENE_IDS).toContain('world:11');
    expect(CUTSCENE_IDS).toContain('evolve:5');
    expect(CUTSCENE_IDS).toContain('hatch:1');
    expect(new Set(CUTSCENE_IDS).size).toBe(CUTSCENE_IDS.length);
  });
});

describe('story progress', () => {
  it('starts as a hatchling with no eggs and no ability', () => {
    const p = newProgress();
    expect(p.story.seen).toEqual([]);
    expect(stageOf(p)).toBe(0);
    expect(eggCount(p)).toBe(0);
    expect(abilityOf(p)).toBeNull();
    expect(restoredCount(p)).toBe(0);
  });

  it('evolves after the right bosses', () => {
    expect(stageOf(upTo(9))).toBe(0);
    expect(stageOf(upTo(10))).toBe(1);
    expect(abilityOf(upTo(10))?.id).toBe('horn');
    expect(stageOf(upTo(30))).toBe(2);
    expect(stageOf(upTo(50))).toBe(3);
    expect(abilityOf(upTo(50))?.id).toBe('hop');
    expect(stageOf(upTo(70))).toBe(4);
    expect(stageOf(upTo(100))).toBe(5);
    expect(stageOf(upTo(110))).toBe(6);
  });

  it('rescues eggs on clears and golden eggs on 3 stars, and a world\'s three make a clutch', () => {
    const p = upTo(10);
    expect(eggCount(p)).toBe(2); // 1-5 and the boss; 1-8 needs 3 stars
    expect(clutchHome(p, 1)).toBe(false);
    clear(p, [8], 3);
    expect(eggCount(p)).toBe(3);
    expect(clutchHome(p, 1)).toBe(true);
    expect(hatched(p, 1)).toBe(false); // it still has to be warmed in the nest
    expect(eggCount(upTo(110, 3))).toBe(33);
  });

  it('restores a world once its boss is beaten', () => {
    const p = upTo(20);
    expect(worldRestored(p, 1)).toBe(true);
    expect(worldRestored(p, 2)).toBe(true);
    expect(worldRestored(p, 3)).toBe(false);
    expect(restoredCount(p)).toBe(2);
  });

  it('shows a world card on a world\'s first level until it has been seen', () => {
    const p = newProgress();
    expect(worldCardBefore(p, 1)?.world).toBe(1);
    expect(worldCardBefore(p, 2)).toBeNull();
    expect(worldCardBefore(p, 21)?.villain).toBe('bess');
    markSeen(p, ['world:1']);
    expect(worldCardBefore(p, 1)).toBeNull();
  });

  it('queues evolution and the ending after a run; hatching waits for the nest', () => {
    const before = upTo(9);
    clear(before, [8], 3);
    const after = clear(structuredClone(before), [10]);
    expect(cutscenesAfter(before, after).map((c) => c.id)).toEqual(['evolve:1']);
    markSeen(after, ['evolve:1']);
    expect(cutscenesAfter(before, after).map((c) => c.id)).toEqual([]);

    const last = upTo(109);
    const done = clear(structuredClone(last), [110]);
    expect(cutscenesAfter(last, done).map((c) => c.id)).toEqual(['ending']); // the Guardian form is in the ending
    expect(cutscenesAfter(done, done).map((c) => c.id)).toEqual(['ending']); // a replay still shows an unseen ending
    markSeen(done, ['ending']);
    expect(cutscenesAfter(done, done)).toEqual([]);
  });

  it('adds Saffra\'s reminder to the ending when eggs are missing', () => {
    const some = endingFor(upTo(110));
    const all = endingFor(upTo(110, 3));
    expect(all).toBe(ENDING);
    expect(some.shots.at(-1)!.lines[0]!.who).toBe('saffra');
    expect(ENDING.shots.at(-1)!.lines[0]!.who).toBe('narrator'); // the shared data is not changed
  });

  it('saves seen cutscenes: known ids only, no duplicates, kept by sanitize', () => {
    const p = newProgress();
    expect(markSeen(p, ['intro', 'intro', 'nope', 42, 'world:3'])).toBe(true);
    expect(p.story.seen).toEqual(['intro', 'world:3']);
    expect(markSeen(p, ['intro'])).toBe(false);
    const back = sanitize(JSON.parse(JSON.stringify(p)), LEVELS.length);
    expect(back.story.seen).toEqual(['intro', 'world:3']);
    expect(sanitize({ story: { seen: 'intro' } }, 110).story.seen).toEqual([]);
    expect(sanitize({}, 110).story.seen).toEqual([]);
    expect(sanitize({ story: { seen: ['bogus', 'ending'] } }, 110).story.seen).toEqual(['ending']);
  });
});

// ------------------------------------------------------------------ abilities in the engine

const open = (rows: Record<number, string> = {}): string[] =>
  Array.from({ length: 17 }, (_, i) => rows[i] ?? '.................');

function game(map: string[], stepMs = 200): GameState {
  const level: LevelDef = { ...LEVELS[0]!, map, knights: 0, villagers: 0, powerups: [], speed: { start: stepMs, step: 0, min: stepMs } };
  return createGame(level, 1);
}
const stepOnce = (s: GameState) => update(s, s.nextStepAt - s.time + 1);

describe('story abilities', () => {
  it('does nothing without an ability (the default)', () => {
    const s = game(open());
    expect(s.ability).toBeNull();
    expect(useAbility(s)).toBe(false);
  });

  it('Horn Guard gives a shield, once', () => {
    const s = game(open());
    setAbility(s, 'horn');
    expect(useAbility(s)).toBe(true);
    expect(s.power.shield).toBe(true);
    expect(s.abilityCharges).toBe(0);
    expect(useAbility(s)).toBe(false);
  });

  it('Frill Hiss slows raiders, Fire Breath is rage, Dragon Roar is both shield and slow', () => {
    const a = game(open());
    setAbility(a, 'hiss');
    useAbility(a);
    expect(a.power.slow).toBe(a.time + POWER_MS.slow);
    const b = game(open());
    setAbility(b, 'fire');
    useAbility(b);
    expect(b.power.rage).toBe(b.time + POWER_MS.rage);
    const c = game(open());
    setAbility(c, 'roar');
    useAbility(c);
    expect(c.power.shield).toBe(true);
    expect(c.power.slow).toBeGreaterThan(0);
  });

  it('Wing Hop jumps over a wall onto the square beyond', () => {
    // the snake starts at (0,0) heading up (z decreasing); a wall sits at (0,-1)
    const s = game(open({ 7: '........#........' }));
    setAbility(s, 'hop');
    expect(useAbility(s)).toBe(true);
    expect(s.abilityCharges).toBe(1); // armed, not spent yet
    stepOnce(s);
    expect(s.status).toBe('playing');
    expect(s.snake[0]).toEqual({ x: 0, z: -2 });
    expect(s.abilityCharges).toBe(0);
    expect(s.events.some((e) => e.t === 'ability')).toBe(true);
  });

  it('Wing Hop over a pit works, and two walls in a row still crash without spending it', () => {
    const pit = game(open({ 7: '........X........' }));
    setAbility(pit, 'hop');
    useAbility(pit);
    stepOnce(pit);
    expect(pit.snake[0]).toEqual({ x: 0, z: -2 });

    const thick = game(open({ 7: '........#........', 6: '........#........' }));
    setAbility(thick, 'hop');
    useAbility(thick);
    stepOnce(thick);
    expect(thick.status).toBe('lost');
    expect(thick.abilityCharges).toBe(1);
  });

  it('a Wing Hop armed too early runs out', () => {
    const s = game(open({ 2: '........#........' }), 600); // wall at (0,-6), six slow steps ahead
    setAbility(s, 'hop');
    useAbility(s);
    for (let i = 0; i < 20 && s.status === 'playing'; i++) stepOnce(s);
    expect(s.status).toBe('lost'); // 3s passed before reaching the wall
    expect(s.abilityCharges).toBe(1);
  });
});

describe('story art', () => {
  it('folds a snake of any length into joined, distinct cells', async () => {
    const { coil } = await import('../../src/story/render/Diorama.tsx');
    for (let n = 1; n <= 30; n++) {
      const c = coil(n);
      expect(c).toHaveLength(n);
      expect(new Set(c.map((p) => `${p.x},${p.z}`)).size).toBe(n);
      for (let i = 1; i < n; i++) expect(Math.abs(c[i]!.x - c[i - 1]!.x) + Math.abs(c[i]!.z - c[i - 1]!.z)).toBe(1);
    }
  });
});

describe('event lines', () => {
  it('has one short line per weekly event, from a known speaker', async () => {
    const { EVENT_LINES, SPEAKERS } = await import('../../src/story/data.ts');
    expect(Object.keys(EVENT_LINES).sort()).toEqual(['bloom', 'brass', 'frost', 'lantern', 'sugar', 'tide']);
    for (const l of Object.values(EVENT_LINES)) {
      expect(SPEAKERS[l.who]).toBeDefined();
      expect(l.text.length).toBeLessThanOrEqual(110);
    }
  });
});
