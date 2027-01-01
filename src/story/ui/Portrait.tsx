import type { ReactNode } from 'react';
import { SPEAKERS, type SpeakerId } from '../data.ts';
import { portraitOf, type Diorama } from '../art.ts';
import { useArt } from '../render/StoryArt.tsx';

/**
 * A speaker's portrait, rendered from the game's own 3D models (people, snakes, dragons) and cached. The models
 * agent can still register hand-made portraits with `registerPortrait`.
 */
type PortraitRenderer = (p: { who: SpeakerId; stage: number; size: number }) => ReactNode;
let custom: PortraitRenderer | null = null;
export function registerPortrait(r: PortraitRenderer | null): void {
  custom = r;
}

/** A rendered picture in a round (or rounded) frame; a plain well while it's being drawn. */
export function ArtImage({ d, size, round = true, ring, className = '', imgClassName = '', plain = false }: { d: Diorama | null; size: number; round?: boolean; ring?: string; className?: string; imgClassName?: string; plain?: boolean }) {
  const url = useArt(d);
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden ${plain ? '' : 'bg-well'} ${round ? 'rounded-full' : 'rounded-[12px]'} ${className}`}
      style={{ width: size, height: size, boxShadow: ring ? `0 0 0 3px ${ring}` : undefined }}
      aria-hidden
    >
      {url && <img src={url} alt="" width={size} height={size} className={`h-full w-full object-cover ${imgClassName}`} draggable={false} />}
    </span>
  );
}

export function Portrait({ who, stage = 0, size = 64 }: { who: SpeakerId; stage?: number; size?: number }) {
  const rendered = custom?.({ who, stage, size });
  if (rendered) return <span aria-hidden>{rendered}</span>;
  return <ArtImage d={portraitOf(who, stage)} size={size} ring={SPEAKERS[who].color} />;
}
