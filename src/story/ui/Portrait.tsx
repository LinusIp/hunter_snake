import type { ReactNode } from 'react';
import { SPEAKERS, STAGES, type SpeakerId } from '../data.ts';

/**
 * A speaker's portrait: an emoji in a coloured ring for now. The models agent can register real portraits with
 * `registerPortrait` (for Ember, one per evolution stage) without changing any story screen.
 */
type PortraitRenderer = (p: { who: SpeakerId; stage: number; size: number }) => ReactNode;
let custom: PortraitRenderer | null = null;
export function registerPortrait(r: PortraitRenderer | null): void {
  custom = r;
}

export function Portrait({ who, stage = 0, size = 64 }: { who: SpeakerId; stage?: number; size?: number }) {
  const s = SPEAKERS[who];
  const rendered = custom?.({ who, stage, size });
  const emoji = who === 'ember' ? (STAGES[stage]?.emoji ?? s.emoji) : s.emoji;
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-card"
      style={{ width: size, height: size, boxShadow: `0 0 0 4px ${s.color}, 0 4px 0 4px rgba(59,36,21,0.35)` }}
      aria-hidden
    >
      {rendered ?? <span style={{ fontSize: size * 0.58, lineHeight: 1 }}>{emoji}</span>}
    </span>
  );
}
