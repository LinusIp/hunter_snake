/**
 * How a face reacts, shared by every head: blinking, the brows' mood, the jaw opening for food, the flinch
 * when hit. One small state object per head, stepped once a frame.
 */
import type { SnakeFrame } from '../Snake.tsx';
import { damp } from './clay.ts';

export interface Reaction {
  /** 0 open .. 1 shut */
  blink: number;
  /** -1 furious .. 0 calm .. +1 raised (happy or worried) */
  mood: number;
  /** 0..1 jaw */
  open: number;
  /** 0..1 hit flash, decays */
  hit: number;
  /** 0..1 just ate, decays */
  ate: number;
  angry: boolean;
  hurt: boolean;
  t: number;
  /** a per-head offset so a crowd doesn't blink in sync */
  seed: number;
}

export const newReaction = (seed = Math.random() * 10): Reaction => ({ blink: 0, mood: 0, open: 0, hit: 0, ate: 0, angry: false, hurt: false, t: 0, seed });

export function stepReaction(r: Reaction, f: SnakeFrame | null, t: number, dt: number, calm = false): Reaction {
  r.t = t;
  if (!f) return r;
  const still = !!f.still;
  // the jaw opens as food comes near and snaps shut on the bite
  const want = still ? 0 : f.eatAge < 0.12 ? 0 : Math.max(f.mouth ?? 0, f.raging ? 0.3 : 0);
  r.open = damp(r.open, want, want > r.open ? 10 : 24, dt);
  // blink every few seconds (a double blink now and then), and flutter when hit
  const p = (t + r.seed) % 4.3;
  const blinking = !still && (p < 0.12 || (p > 0.3 && p < 0.4 && Math.floor((t + r.seed) / 4.3) % 3 === 0) || (f.hitAge < 0.45 && f.hitAge % 0.2 < 0.1));
  r.blink = f.shut ?? damp(r.blink, blinking ? 1 : 0, 32, dt);
  r.angry = f.raging || (!calm && (f.mouth ?? 0) > 0.5);
  r.hurt = f.hitAge < 0.9;
  const mood = f.raging ? -1 : r.hurt ? 0.8 : f.eatAge < 0.7 ? 0.6 : (f.mouth ?? 0) > 0.5 ? -0.55 : 0;
  r.mood = damp(r.mood, still ? 0 : mood, 9, dt);
  r.hit = still ? 0 : Math.max(0, 1 - f.hitAge * 2.2);
  r.ate = still ? 0 : Math.max(0, 1 - f.eatAge * 1.6);
  return r;
}
