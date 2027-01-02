import type { Dir } from '../game/types.ts';

type Key = Pick<KeyboardEvent, 'key' | 'code'>;

/**
 * Keys by where they sit, not by what they type: with a Russian or Greek layout on, the W key types another letter,
 * and on a French keyboard the same four keys carry other names. Only a keyboard that reports no position falls back
 * to the letter.
 */
const MOVES: Record<string, Dir> = {
  ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  KeyW: 'UP', KeyS: 'DOWN',
};
/** A and D turn the snake to its own left and right in every camera, as they always have; the arrows point. */
const TURNS: Record<string, 'left' | 'right'> = { KeyA: 'left', KeyD: 'right', a: 'left', d: 'right' };
const LETTERS: Record<string, Dir> = { w: 'UP', s: 'DOWN' };

export function moveOf(e: Key): Dir | null {
  return MOVES[e.key] ?? (e.code ? MOVES[e.code] : LETTERS[e.key.toLowerCase()]) ?? null;
}

export function turnOf(e: Key): 'left' | 'right' | null {
  return TURNS[e.code || e.key.toLowerCase()] ?? null;
}

/** A shortcut named after its letter: the letter itself, or its key when the layout has no Latin letters. */
export function isLetter(e: Key, letter: string): boolean {
  if (/^[a-z]$/i.test(e.key)) return e.key.toLowerCase() === letter;
  return e.code === `Key${letter.toUpperCase()}`;
}

/** 1 to 9, on the top row (also where that row types other signs) or the number pad; 0 for any other key. */
export function digitOf(e: Key): number {
  return Number(/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? (/^[1-9]$/.test(e.key) ? e.key : 0));
}
