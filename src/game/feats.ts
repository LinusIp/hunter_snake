/**
 * One hidden challenge per level, for players who have cleared it. Each kind was checked against the test bot, which
 * manages every one of them (tests/unit/feats.test.ts).
 */
import { levelById } from './levels.ts';

export type FeatKind = 'swift' | 'combo' | 'untouched';
export interface Feat { kind: FeatKind; text: string; /** seconds, or the combo to reach */ goal: number }

/** Seconds to beat: half as long again as the bot usually takes. */
const SWIFT: Record<number, number> = {
  3: 45, 9: 45, 12: 45, 15: 55, 21: 35, 24: 40, 31: 10, 32: 35, 33: 40, 34: 25, 36: 25, 38: 25,
  39: 60, 42: 45, 45: 45, 51: 35, 61: 20, 63: 35, 64: 30, 66: 45, 67: 20, 69: 25, 72: 40, 75: 40,
  81: 30, 84: 20, 87: 40, 93: 40, 96: 40, 99: 45, 102: 35, 105: 60,
};
const COMBO = new Set([1, 4, 6, 7, 8, 13, 14, 16, 18, 19, 22, 25, 28, 46, 48, 52, 54, 55, 58, 73, 74, 76, 78, 79, 82, 85, 88, 91, 94, 97, 103, 104, 106, 109]);

export function featOf(levelId: number): Feat | null {
  if (!levelById(levelId)) return null;
  const par = SWIFT[levelId];
  if (par) return { kind: 'swift', goal: par, text: `Clear it in under ${par} seconds` };
  if (COMBO.has(levelId)) return { kind: 'combo', goal: 4, text: 'Clear it with a 4x combo' };
  return { kind: 'untouched', goal: 0, text: 'Clear it without getting hit' };
}

export function featDone(levelId: number, r: { won: boolean; timeMs: number; maxCombo: number; hitsTaken: number }): boolean {
  const f = featOf(levelId);
  if (!f || !r.won) return false;
  if (f.kind === 'swift') return r.timeMs < f.goal * 1000;
  if (f.kind === 'combo') return r.maxCombo >= f.goal;
  return r.hitsTaken === 0;
}
