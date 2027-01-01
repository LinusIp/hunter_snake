/**
 * "Next up": the few goals closest to done, for the menu. Everything here is worked out from progress; the order is
 * how near each one is, so there is always something within reach.
 */
import { LEVELS } from '../game/levels.ts';
import { featOf } from '../game/feats.ts';
import { challengeIdAt, challengeDay } from '../game/challenge.ts';
import { STAGES } from '../story/data.ts';
import { stageOf } from '../story/logic.ts';
import { ITEM_BY_ID, isForSale } from './catalog.ts';
import { CHALLENGE_AFTER, questDef } from './habits.ts';
import { clutchesWaiting, readyToHatch, warmth } from './nest.ts';
import { isUnlocked, type Progress } from './progress.ts';

export type GoalKind = 'level' | 'star' | 'evolution' | 'skin' | 'quest' | 'hatch' | 'challenge' | 'feat';
export interface Goal {
  kind: GoalKind;
  text: string;
  /** Progress, in the goal's own unit. */
  n: number;
  need: number;
  /** A level to play for it. */
  levelId?: number;
  /** A shop item it leads to. */
  itemId?: string;
}

const closeness = (g: Goal): number => Math.min(1, g.n / g.need);

export function nextUp(p: Progress, now: number, max = 3): Goal[] {
  const stars = (id: number): number => p.levels[String(id)]?.stars ?? 0;
  const first: Goal[] = []; // ready right now
  const rest: Goal[] = [];

  if (p.habit.nest.warming) {
    const w = warmth(p, now);
    if (readyToHatch(p, now)) first.push({ kind: 'hatch', text: 'An egg is ready to hatch', n: 1, need: 1 });
    else rest.push({ kind: 'hatch', text: 'An egg is warming in the nest', n: Math.floor(w * 100), need: 100 });
  } else if (clutchesWaiting(p).length) first.push({ kind: 'hatch', text: 'A clutch is ready for the nest', n: 1, need: 1 });

  const open = LEVELS.find((l) => !stars(l.id) && isUnlocked(p, l.id));

  const stage = STAGES[stageOf(p) + 1];
  if (stage && open) {
    const from = (STAGES[stageOf(p)]?.afterLevel ?? 0);
    const total = stage.afterLevel - from;
    const done = LEVELS.slice(from, stage.afterLevel).filter((l) => stars(l.id) > 0).length;
    rest.push({ kind: 'evolution', text: `Ember becomes a ${stage.name}`, n: done, need: total, levelId: open.id });
  }

  const quest = p.habit.quests.filter((q) => !q.done).map((q) => ({ q, def: questDef(q.id) })).filter((x) => x.def)
    .sort((a, b) => b.q.n / b.def!.need - a.q.n / a.def!.need)[0];
  if (quest?.def) rest.push({ kind: 'quest', text: quest.def.text, n: quest.q.n, need: quest.def.need });

  const today = challengeIdAt(now);
  if (stars(CHALLENGE_AFTER) && p.habit.challenge.day !== challengeDay(today)) rest.push({ kind: 'challenge', text: "Play today's challenge", n: 0, need: 1, levelId: today });

  // the star whose score is nearest to the best so far
  let star: Goal | null = null;
  for (const l of LEVELS) {
    const rec = p.levels[String(l.id)];
    if (!rec || rec.stars < 1 || rec.stars >= 3) continue;
    const need = l.stars[rec.stars - 1]; // scores for the second and third star
    if (need === undefined) continue;
    const g: Goal = { kind: 'star', text: `${rec.stars === 1 ? 'Second' : 'Third'} star on ${l.world}-${l.index} ${l.name}`, n: Math.min(rec.best, need - 1), need, levelId: l.id };
    if (!star || closeness(g) > closeness(star)) star = g;
  }
  if (star) rest.push(star);

  // a level played to three stars still hides something
  const secret = LEVELS.find((l) => stars(l.id) >= 3 && !p.levels[String(l.id)]?.feat);
  const feat = secret && featOf(secret.id);
  if (secret && feat) rest.push({ kind: 'feat', text: `Hidden challenge on ${secret.world}-${secret.index}: ${feat.text[0]!.toLowerCase()}${feat.text.slice(1)}`, n: 0, need: 1, levelId: secret.id });

  // the cheapest skin that is still out of reach
  const skins = [...ITEM_BY_ID.values()].filter((i) => i.kind === 'skin' && isForSale(i) && !p.owned.includes(i.id) && i.price > p.coins).sort((a, b) => a.price - b.price);
  const skin = skins[0];
  if (skin) rest.push({ kind: 'skin', text: `${skin.name} skin`, n: p.coins, need: skin.price, itemId: skin.id });

  rest.sort((a, b) => closeness(b) - closeness(a));
  const out = [...first, ...rest].slice(0, max);
  // playing on is always one of them
  if (open && !out.some((g) => g.levelId === open.id)) {
    const g: Goal = { kind: 'level', text: `Clear ${open.world}-${open.index} ${open.name}`, n: 0, need: 1, levelId: open.id };
    if (out.length < max) out.push(g);
    else out[max - 1] = g;
  }
  return out;
}
