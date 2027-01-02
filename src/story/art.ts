/**
 * Story pictures as small 3D dioramas built from the game's own models (people, castles, snakes, dragons) plus a
 * few story props. Pure data: src/story/render draws them once each and caches the picture.
 */
import type { SpeakerId } from './data.ts';

export type Pos = [x: number, z: number];
export type V3 = [number, number, number];

export type PropId =
  | 'egg' | 'eggGold' | 'eggCracked' | 'nest' | 'palm' | 'bush' | 'torch' | 'fire' | 'pool' | 'smoke' | 'sack'
  | 'cart' | 'rocket' | 'case' | 'rock' | 'sparkles' | 'banner' | 'flowers';

export type PersonRole = 'knight' | 'guard' | 'farmer' | 'woman' | 'beret' | 'traveller' | 'king';
export type PersonMood = 'calm' | 'scared' | 'angry';

export type Actor =
  | { k: 'ember'; stage: number; at: Pos; turn?: number; size?: number }
  | { k: 'saffra'; at: Pos; turn?: number; size?: number }
  | { k: 'beast'; skin: 'x_kraken' | 'x_crystal'; at: Pos; turn?: number; size?: number }
  | { k: 'hatchling'; world: number; at: Pos; turn?: number; size?: number }
  | { k: 'person'; role: PersonRole; main: string; accent: string; mood?: PersonMood; at: Pos; turn?: number; size?: number }
  | { k: 'prop'; prop: PropId; at: Pos; y?: number; turn?: number; size?: number }
  | { k: 'castle'; at: Pos; turn?: number; size?: number; stone?: string; roof?: string };

export type Light = 'day' | 'dawn' | 'night' | 'fire' | 'moon';

export interface Diorama {
  /** Solid background and ground colours. */
  sky: string;
  ground: string;
  light: Light;
  /** Camera position and target. */
  cam: { p: V3; l: V3 };
  actors: Actor[];
  /** Square crop for portraits. */
  square?: boolean;
  /** No background or ground: the subject alone on a transparent picture (for silhouettes). */
  clear?: boolean;
}

export const CAM = {
  wide: { p: [0, 5.2, 9.4] as V3, l: [0, 0.5, 0] as V3 },
  mid: { p: [0, 3.4, 6.6] as V3, l: [0, 0.6, 0] as V3 },
  close: { p: [0, 2.1, 4.2] as V3, l: [0, 0.6, 0] as V3 },
};

// ------------------------------------------------------------------ people

export interface PersonLook { role: PersonRole; main: string; accent: string }

/** How each human speaker looks (the game's Person model). */
export const PEOPLE: Partial<Record<SpeakerId, PersonLook>> = {
  baron: { role: 'king', main: '#8a2430', accent: '#e8b33c' },
  magpie: { role: 'traveller', main: '#4b3c78', accent: '#c9b8f0' },
  rustbucket: { role: 'knight', main: '#8d6a4a', accent: '#c8403a' },
  pith: { role: 'traveller', main: '#b49a62', accent: '#5f7d3a' },
  bess: { role: 'guard', main: '#24466a', accent: '#f6ead2' },
  glimmer: { role: 'traveller', main: '#c79ae8', accent: '#f0abfc' },
  clank: { role: 'guard', main: '#6a7480', accent: '#e8c84a' },
  gateau: { role: 'beret', main: '#f6ead2', accent: '#e0679a' },
  fogwick: { role: 'traveller', main: '#2e2e48', accent: '#a8a0d8' },
  gale: { role: 'guard', main: '#4aa0d0', accent: '#e8c84a' },
  pete: { role: 'guard', main: '#1f2937', accent: '#2fd0c0' },
  gertrude: { role: 'woman', main: '#8a5a2a', accent: '#d8b070' },
};

/** Raider extras for crowd scenes. */
const TIN: PersonLook = { role: 'knight', main: '#8d6a4a', accent: '#c8403a' };
const FARMER: PersonLook = { role: 'farmer', main: '#7a8a3a', accent: '#c8403a' };
const person = (l: PersonLook, at: Pos, o: { turn?: number; mood?: PersonMood; size?: number } = {}): Actor => ({ k: 'person', ...l, at, ...o });
const prop = (p: PropId, at: Pos, o: { y?: number; turn?: number; size?: number } = {}): Actor => ({ k: 'prop', prop: p, at, ...o });

// ------------------------------------------------------------------ portraits

const SNAKE_FACE = { p: [0, 1.3, 3.0] as V3, l: [0, 0.35, 0] as V3 };
const PERSON_FACE = { p: [0, 1.35, 3.1] as V3, l: [0, 1.0, 0] as V3 };

/** A head-and-shoulders picture for a speaker (Ember's follows her evolution stage). */
export function portraitOf(who: SpeakerId, stage = 0): Diorama | null {
  const base = { sky: '#fff6e1', ground: '#f4e5c5', light: 'day' as Light, square: true };
  const look = PEOPLE[who];
  if (look) return { ...base, cam: PERSON_FACE, actors: [person(look, [0, 0])] };
  switch (who) {
    case 'ember': return { ...base, cam: stage >= 3 ? { p: [0, 1.9, 4.4], l: [0, 0.5, 0] } : SNAKE_FACE, actors: [{ k: 'ember', stage, at: [0, 0] }] };
    case 'saffra': return { ...base, cam: { p: [0, 1.6, 3.6], l: [0, 0.45, 0] }, actors: [{ k: 'saffra', at: [0, 0] }] };
    case 'kraken': return { ...base, cam: SNAKE_FACE, actors: [{ k: 'beast', skin: 'x_kraken', at: [0, 0] }] };
    case 'wyrm': return { ...base, cam: SNAKE_FACE, actors: [{ k: 'beast', skin: 'x_crystal', at: [0, 0] }] };
    case 'hatchlings': return { ...base, cam: { p: [0, 1.2, 3.6], l: [0, 0.5, 0] }, actors: [{ k: 'hatchling', world: 1, at: [-0.4, 0], turn: 0.4 }, { k: 'hatchling', world: 3, at: [0.45, -0.1], turn: -0.4 }] };
    case 'narrator': return null;
  }
  return null;
}

// ------------------------------------------------------------------ cutscene shots

const OASIS = '#d9b26a';
const NIGHT_SKY = '#27305a';
const SMOKE_SKY = '#6a3a2a';
const DAWN_SKY = '#f3d8a8';
const DAY_SKY = '#a8d8f0';
const MOON_SKY = '#141a33';

const ring = (n: number, r: number, cx = 0, cz = 0): Pos[] => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cz + Math.sin((i / n) * Math.PI * 2) * r]);

export const INTRO_ART: Diorama[] = [
  // 1. night at the oasis: Saffra curled by her nest, palms, the pool
  {
    sky: NIGHT_SKY, ground: OASIS, light: 'night', cam: CAM.mid,
    actors: [
      prop('pool', [2.2, -0.6], { size: 1.3 }), prop('palm', [-3, -1.6], { size: 1.2 }), prop('palm', [3.6, -2.2]), prop('palm', [-1.5, -3]),
      { k: 'saffra', at: [-1.2, 0.2], turn: 0.5, size: 1.15 }, prop('nest', [0.7, 1.2]),
      ...ring(5, 0.32, 0.7, 1.2).map((p) => prop('egg', p, { y: 0.12, size: 0.8 })),
    ],
  },
  // 2. the Baron on the dunes, torches behind him
  {
    sky: NIGHT_SKY, ground: '#c9a25a', light: 'fire', cam: { p: [0, 2.6, 5.6], l: [0, 1, 0] },
    actors: [
      person(PEOPLE.baron!, [0, 0], { mood: 'angry', size: 1.25 }), person(TIN, [-1.3, -0.8], { turn: 0.3 }), person(TIN, [1.3, -0.9], { turn: -0.3 }),
      prop('torch', [-0.8, -1.4]), prop('torch', [0.9, -1.5]), prop('banner', [2, -1.8]),
    ],
  },
  // 3. the raid: raiders trample the garden, a farmer with a torch, the Magpie with a sack of eggs
  {
    sky: SMOKE_SKY, ground: OASIS, light: 'fire', cam: CAM.mid,
    actors: [
      person(PEOPLE.magpie!, [0.4, 0.6], { turn: -0.6, size: 1.1 }), prop('sack', [1.1, 0.9]), prop('egg', [0.9, 1.4], { size: 0.8 }),
      person(TIN, [-1.8, 0], { turn: 0.5, mood: 'angry' }), person(FARMER, [-0.6, -1.2], { turn: 0.2, mood: 'angry' }), prop('torch', [-0.2, -1.5]),
      prop('fire', [-2.9, -1.8]), prop('palm', [-3.2, -1.9]), prop('fire', [2.8, -1.6]), prop('smoke', [2.6, -2.4]), prop('cart', [2.4, 0.2], { turn: -0.4 }),
    ],
  },
  // 4. Saffra roars, raiders scatter in fright
  {
    sky: SMOKE_SKY, ground: OASIS, light: 'fire', cam: CAM.wide,
    actors: [
      { k: 'saffra', at: [0, -0.8], size: 1.3 },
      person(TIN, [-2.6, 1.6], { turn: -2.2, mood: 'scared' }), person(FARMER, [2.8, 1.4], { turn: 2.2, mood: 'scared' }), person(PEOPLE.magpie!, [3.6, -0.6], { turn: 1.6, mood: 'scared' }),
      prop('sack', [4.1, -0.2]), prop('smoke', [-3.5, -1.5]), prop('smoke', [3.5, -2.5]), prop('cart', [-3.6, 0.4], { turn: 1.2 }),
    ],
  },
  // 5. morning, ash, one egg left, cracking
  {
    sky: DAWN_SKY, ground: '#b9a27e', light: 'dawn', cam: CAM.close,
    actors: [prop('eggCracked', [0, 0.2], { size: 1.6 }), prop('smoke', [-1.8, -1.2]), prop('rock', [1.6, -0.9]), prop('bush', [-1.2, -1.6])],
  },
  // 6. Saffra leans down to the tiny snake
  {
    sky: DAWN_SKY, ground: OASIS, light: 'dawn', cam: { p: [0.6, 2.6, 5.2], l: [0, 0.6, 0] },
    actors: [{ k: 'saffra', at: [-1.2, -0.6], turn: 0.9, size: 1.2 }, { k: 'ember', stage: 0, at: [1, 0.8], turn: -0.9 }, prop('palm', [2.4, -1.8]), prop('pool', [2.4, -0.2])],
  },
];

export const ENDING_ART: Diorama[] = [
  // the moon museum: cases of eggs, the Baron
  {
    sky: MOON_SKY, ground: '#8e93a8', light: 'moon', cam: CAM.mid,
    actors: [
      person(PEOPLE.baron!, [0, 0.4], { mood: 'scared', size: 1.2 }),
      ...[-2.4, -0.8, 0.8, 2.4].map((x, i) => prop('case', [x, -1.4], { turn: 0, size: 1, y: i * 0 })),
      prop('rock', [-3.4, 0.8]), { k: 'ember', stage: 5, at: [2.2, 1.4], turn: -1.2 },
    ],
  },
  // the Magpie hands back the last egg
  {
    sky: MOON_SKY, ground: '#8e93a8', light: 'moon', cam: CAM.close,
    actors: [person(PEOPLE.magpie!, [-0.6, 0], { turn: 0.5, size: 1.2 }), prop('eggGold', [0.35, 0.35], { y: 0.35 }), { k: 'ember', stage: 5, at: [1.6, 0.2], turn: -1.1 }],
  },
  // the whole clutch hatches
  {
    sky: MOON_SKY, ground: '#8e93a8', light: 'moon', cam: CAM.mid,
    actors: [
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((w, i): Actor => ({ k: 'hatchling', world: w, at: ring(11, 1.9)[i]!, turn: Math.PI / 2 - (i / 11) * Math.PI * 2 + Math.PI })),
      prop('nest', [0, 0], { size: 1.6 }), prop('eggCracked', [0, 0], { size: 0.9, y: 0.1 }),
    ],
  },
  // the dragons fight back: raiders flee over the fields
  {
    sky: DAY_SKY, ground: '#8ccb5a', light: 'day', cam: CAM.wide,
    actors: [
      { k: 'ember', stage: 5, at: [-1.6, -0.6], turn: 1.2, size: 1.2 }, { k: 'hatchling', world: 2, at: [-3, 0.8], turn: 1.2 }, { k: 'hatchling', world: 6, at: [-3.3, -1.6], turn: 1.2 },
      person(TIN, [1.6, 0.6], { turn: 1.6, mood: 'scared' }), person(FARMER, [2.8, -0.6], { turn: 1.7, mood: 'scared' }), person(PEOPLE.baron!, [3.8, 1], { turn: 1.5, mood: 'scared' }),
      { k: 'castle', at: [0.6, -2.6], size: 1.1 }, prop('banner', [1.8, -2.4]),
    ],
  },
  // the oasis regrows, Ember the Guardian
  {
    sky: DAY_SKY, ground: '#9fd06a', light: 'day', cam: CAM.mid,
    actors: [
      { k: 'ember', stage: 6, at: [0, 0.2], size: 1.1 }, { k: 'saffra', at: [-2.6, -1.2], turn: 0.6 }, prop('pool', [2.4, -0.6], { size: 1.2 }),
      prop('palm', [-3.4, -2.4], { size: 1.2 }), prop('palm', [3.6, -2.2]), prop('flowers', [1.3, 1.4]), prop('flowers', [-1.5, 1.3]), prop('nest', [1.6, 1]),
      { k: 'hatchling', world: 1, at: [1.2, 1.9], turn: -0.3 }, { k: 'hatchling', world: 4, at: [-1.1, 2], turn: 0.3 },
    ],
  },
  // thanks for playing: the journey, snake to dragon
  {
    sky: DAY_SKY, ground: '#9fd06a', light: 'day', cam: { p: [0, 3.3, 8.4], l: [0, 0.6, 0] },
    actors: [0, 1, 2, 3, 4, 5, 6].map((s): Actor => ({ k: 'ember', stage: s, at: [-4.2 + s * 1.4, 0], turn: 0, size: 0.75 + s * 0.05 })),
  },
];

export function evolutionArt(stage: number): Diorama {
  return {
    sky: DAWN_SKY, ground: OASIS, light: 'dawn', cam: { p: [0, 2.1, 4.6], l: [0, 0.5, 0] },
    actors: [
      { k: 'ember', stage: Math.max(0, stage - 1), at: [-1.5, 0.2], turn: 0.5, size: 0.9 }, prop('sparkles', [0, 0.4]),
      { k: 'ember', stage, at: [1.4, 0.2], turn: -0.5 }, prop('palm', [-3, -2]), prop('palm', [3.2, -2.2]),
    ],
  };
}

export function hatchArt(world: number): Diorama {
  return {
    sky: DAWN_SKY, ground: OASIS, light: 'dawn', cam: { p: [0, 1.7, 3.6], l: [0, 0.35, 0] },
    actors: [prop('nest', [0, -0.5], { size: 1.2 }), prop('eggCracked', [-0.9, 0.3]), prop('eggCracked', [0.9, 0.2], { turn: 2 }), { k: 'hatchling', world, at: [0, 0.6], size: 1.05 }, prop('sparkles', [0, 0.2])],
  };
}

/** The world card: the land's villain in front of a raider camp, with a stolen sack of eggs. */
export function worldCardArt(world: number, villain: SpeakerId, ground: string, sky: string): Diorama {
  const look = PEOPLE[villain] ?? TIN;
  return {
    sky, ground, light: world === 7 || world === 9 || world === 11 ? 'night' : 'day', cam: { p: [0, 2.2, 5], l: [0, 0.7, 0] },
    actors: [person(look, [0, 0.4], { mood: 'angry', size: 1.25 }), { k: 'castle', at: [-1.6, -1.6], turn: 0.3 }, prop('sack', [0.9, 0.7]), prop('egg', [1.25, 1], { size: 0.8 }), prop('banner', [1.8, -1.2])],
  };
}

/** One hatchling, for the Nest. */
export function hatchlingPortrait(world: number): Diorama {
  return { sky: '#fff6e1', ground: '#f4e5c5', light: 'day', square: true, cam: { p: [0, 1.15, 3.1], l: [0, 0.5, 0] }, actors: [{ k: 'hatchling', world, at: [0, 0.2] }] };
}

/** A single egg (or golden egg) as an icon. */
export function eggIcon(gold = false, sky = '#fff6e1'): Diorama {
  return { sky, ground: sky, light: 'day', square: true, cam: { p: [0, 0.42, 1.15], l: [0, 0.21, 0] }, actors: [prop(gold ? 'eggGold' : 'egg', [0, 0])] };
}
