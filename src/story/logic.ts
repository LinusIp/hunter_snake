/**
 * Story state worked out from progress. Eggs, evolution stage and restored worlds all follow from level results,
 * which the server already validates, so none of them is stored. Only `progress.story.seen` (which cutscenes
 * have played) is saved.
 */
import type { Progress } from '../shared/progress.ts';
import {
  ABILITIES, EGGS, ENDING, HATCHLINGS, INTRO, MISSING_EGGS_LINE, STAGES, WORLD_COUNT, WORLD_STORY,
  evolutionCutscene, type Ability, type Cutscene, type EggDef, type Hatchling, type Line, type Stage,
} from './data.ts';
import { levelLines, type LevelLines } from './lines.ts';

const stars = (p: Progress, levelId: number): number => p.levels[String(levelId)]?.stars ?? 0;

/** Rescued in its level, or brought home with egg shards. */
export const eggFound = (p: Progress, e: EggDef): boolean => stars(p, e.levelId) >= e.stars || p.habit.nest.found.includes(e.id);
export const eggsFound = (p: Progress): EggDef[] => EGGS.filter((e) => eggFound(p, e));
export const eggCount = (p: Progress): number => eggsFound(p).length;
export const EGG_TOTAL = EGGS.length;
export const eggsOfWorld = (world: number): EggDef[] => EGGS.filter((e) => e.world === world);
export const eggsOnLevel = (levelId: number): EggDef[] => EGGS.filter((e) => e.levelId === levelId);

/** All three of a world's eggs are home, so the clutch can go in the nest (shared/nest.ts). */
export const clutchHome = (p: Progress, world: number): boolean => eggsOfWorld(world).every((e) => eggFound(p, e));
/** The world's hatchling is out. */
export const hatched = (p: Progress, world: number): boolean => p.habit.nest.hatched.includes(world);
export const hatchlings = (p: Progress): Hatchling[] => HATCHLINGS.filter((h) => hatched(p, h.world));

/** Evolution stage, 0..6, from bosses beaten. */
export function stageOf(p: Progress): number {
  let s = 0;
  for (const st of STAGES) if (st.afterLevel === 0 || stars(p, st.afterLevel) > 0) s = Math.max(s, st.stage);
  return s;
}
export const stageInfo = (p: Progress): Stage => STAGES[stageOf(p)] as Stage;
export const abilityOf = (p: Progress): Ability | null => {
  const a = stageInfo(p).ability;
  return a ? ABILITIES[a] : null;
};

/** A world is restored once its boss is beaten (for the worlds agent's `restored` flag). */
export const worldRestored = (p: Progress, world: number): boolean => stars(p, world * 10) > 0;
export const restoredCount = (p: Progress): number => Array.from({ length: WORLD_COUNT }, (_, i) => i + 1).filter((w) => worldRestored(p, w)).length;

export const seen = (p: Progress, id: string): boolean => p.story.seen.includes(id);

// ------------------------------------------------------------------ what to show, and when

export interface WorldCard { world: number; villain: Line['who']; line: string }

/** Lines for a level: its intro and outro, with the boss banter on boss levels. */
export function linesFor(levelId: number): LevelLines {
  const w = WORLD_STORY[Math.floor((levelId - 1) / 10)];
  return levelLines(levelId, w ? { intro: w.bossIntro, outro: w.bossOutro } : undefined);
}

/** The world card to show before starting this level, if it's the world's first visit. */
export function worldCardBefore(p: Progress, levelId: number): WorldCard | null {
  if ((levelId - 1) % 10 !== 0) return null;
  const world = Math.floor((levelId - 1) / 10) + 1;
  if (seen(p, `world:${world}`)) return null;
  const w = WORLD_STORY[world - 1];
  return w ? { world, villain: w.villain, line: w.card } : null;
}

/** The intro cutscene, if it hasn't been seen and the player is about to start out. */
export const introPending = (p: Progress): boolean => !seen(p, 'intro');

/**
 * Cutscenes to play after a level result has been applied, in order: evolution, then the ending. (Hatching happens in
 * the nest, which plays hatchCutscene itself.) `before` is the progress before the run.
 */
export function cutscenesAfter(before: Progress, after: Progress): Cutscene[] {
  const out: Cutscene[] = [];
  const s0 = stageOf(before);
  const s1 = stageOf(after);
  for (let s = s0 + 1; s <= s1; s++) {
    if (s === 6) continue; // the Guardian form is revealed by the ending
    if (!seen(after, `evolve:${s}`)) out.push(evolutionCutscene(s));
  }
  if (stars(after, 110) > 0 && !seen(after, 'ending')) out.push(endingFor(after));
  return out;
}

export function hatchCutscene(h: Hatchling): Cutscene {
  return {
    id: `hatch:${h.world}`,
    title: `${h.name} hatched!`,
    shots: [{
      art: `🥚🥚🥚 ➡️ 🐣 ${h.emoji}`,
      alt: `Three rescued eggs crack open. Out tumbles ${h.name}: ${h.look.toLowerCase()}.`,
      bg: `linear-gradient(180deg, #fff6e1 0%, ${h.color} 100%)`,
      lines: [{ who: 'hatchlings', text: `Squeak! (${h.name} has joined you!)` }, { who: 'saffra', text: 'Another one home. Look how happy they are.' }],
    }],
  };
}

export function endingFor(p: Progress): Cutscene {
  if (eggCount(p) >= EGG_TOTAL) return ENDING;
  const shots = ENDING.shots.map((s) => ({ ...s }));
  const last = shots[shots.length - 1];
  if (last) last.lines = [MISSING_EGGS_LINE, ...last.lines];
  return { ...ENDING, shots };
}

export { INTRO };
