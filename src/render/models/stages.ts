/**
 * The evolution stages of the story (src/story/data.ts STAGES), as model parts. Fractional stages blend the
 * colours; parts appear at their stage and grow over the next one.
 *   0 Hatchling Snake   tiny, green, with an egg-tooth
 *   1 Horned Snake      little horns and a scaly crest
 *   2 Frilled Wyrmling  a neck frill and stubby legs
 *   3 Winged Drake      small wings
 *   4 Fire Drake        a glowing belly and smoky nostrils
 *   5 Elder Dragon      full wings and golden horns
 *   6 Oasis Guardian    crowned, with a mane of palm fronds
 */
import * as THREE from 'three';
import { DRAGON_LOOK, LIME_LOOK, type Look } from './looks.ts';

export const MAX_STAGE = 6;
export const STAGE_NAMES = ['Hatchling Snake', 'Horned Snake', 'Frilled Wyrmling', 'Winged Drake', 'Fire Drake', 'Elder Dragon', 'Oasis Guardian'] as const;

export interface StageParts {
  face: 'cute' | 'dragon';
  eggTooth: boolean;
  /** horn nubs on the cute head, 0..1 */
  nubs: number;
  brows: boolean;
  /** dragon horns scale, 0..1, and whether they are gold */
  horns: number;
  goldHorns: boolean;
  fierce: number;
  /** spines along the back (the scaly crest) */
  crest: boolean;
  frill: number;
  legs: number;
  wings: number;
  /** plate scale, 0 = none */
  plates: number;
  tail: number;
  bellyGlow: number;
  smoke: boolean;
  crown: boolean;
  mane: number;
}

const grow = (s: number, from: number, over = 1) => Math.max(0, Math.min(1, (s - from) / over));

export function stageParts(stage: number): StageParts {
  const s = Math.max(0, Math.min(MAX_STAGE, stage));
  return {
    face: s >= 2.5 ? 'dragon' : 'cute',
    eggTooth: s < 0.5,
    nubs: s < 1 ? 0 : 0.6 + grow(s, 1) * 0.4,
    brows: s >= 1,
    horns: s < 2.5 ? 0 : 0.55 + grow(s, 3, 2) * 0.45,
    goldHorns: s >= 4.5,
    fierce: 0.4 + grow(s, 3, 2) * 0.6,
    crest: s >= 1 && s < 2.5,
    frill: s >= 2 && s < 3 ? 1 : 0,
    legs: s >= 2 && s < 5 ? 1 : 0,
    wings: s < 2.75 ? 0 : 0.5 + grow(s, 3, 2) * 0.5,
    plates: s < 2.5 ? 0 : 0.6 + grow(s, 3, 2) * 0.4,
    tail: s < 1 ? 0 : 0.6 + grow(s, 1, 4) * 0.4,
    bellyGlow: s >= 3.5 && s < 5 ? 1 : 0,
    smoke: s >= 3.5,
    crown: s >= 5.5,
    mane: s >= 5.5 ? 1 : 0,
  };
}

const hsl = (c: string) => new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 });
/** Blends colours through the hue wheel (lime, yellow, orange, red), not through muddy brown. */
function hueMix(a: string, b: string, k: number): string {
  const A = hsl(a);
  const B = hsl(b);
  let dh = B.h - A.h;
  if (dh > 0.5) dh -= 1;
  if (dh < -0.5) dh += 1;
  return `#${new THREE.Color().setHSL((A.h + dh * k + 1) % 1, A.s + (B.s - A.s) * k, A.l + (B.l - A.l) * k).getHexString()}`;
}

const cache = new Map<number, Look>();
/** The look of a stage: lime at the start, through yellow and orange, to the dragon's red (cached per 0.05). */
export function lookForStage(stage: number): Look {
  const s = Math.round(Math.max(0, Math.min(MAX_STAGE, stage)) * 20) / 20;
  const hit = cache.get(s);
  if (hit) return hit;
  const k = Math.pow(Math.min(1, s / 4.5), 0.85);
  const p = stageParts(s);
  const L: Look = {
    ...(p.face === 'dragon' ? DRAGON_LOOK : LIME_LOOK),
    top: hueMix(LIME_LOOK.top, DRAGON_LOOK.top, k),
    alt: hueMix(LIME_LOOK.alt, DRAGON_LOOK.alt, k),
    band: hueMix(LIME_LOOK.band, DRAGON_LOOK.band, k),
    head: hueMix(LIME_LOOK.head, DRAGON_LOOK.head, k),
    plate: DRAGON_LOOK.plate,
    tail: p.tail > 0 ? 'spike' : 'round',
    tailColor: p.tail > 0 ? DRAGON_LOOK.tailColor : LIME_LOOK.top,
    thin: LIME_LOOK.thin + (DRAGON_LOOK.thin - LIME_LOOK.thin) * Math.min(1, s / 4),
    blush: p.face === 'cute' ? LIME_LOOK.blush : undefined,
    face: p.face,
    iris: p.face === 'dragon' ? DRAGON_LOOK.iris : LIME_LOOK.iris,
  };
  cache.set(s, L);
  return L;
}
