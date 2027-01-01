/**
 * The story of Hunter Snake, "The Stolen Clutch", as data (see docs/story.md). Pure TypeScript with no React, so the
 * server and the tests can read it too.
 */

import { ENDING_ART, INTRO_ART, evolutionArt, type Diorama } from './art.ts';

// ------------------------------------------------------------------ speakers

export type SpeakerId =
  | 'ember' | 'saffra' | 'magpie' | 'baron' | 'narrator'
  | 'rustbucket' | 'pith' | 'bess' | 'glimmer' | 'clank' | 'gateau' | 'fogwick' | 'gale' | 'pete' | 'gertrude'
  | 'kraken' | 'wyrm' | 'hatchlings';

export interface Speaker {
  id: SpeakerId;
  name: string;
  /** Portrait ring colour. */
  color: string;
  /** Villains and friends; used to style the dialogue box. */
  side: 'hero' | 'raider' | 'neutral';
}

export const SPEAKERS: Record<SpeakerId, Speaker> = {
  ember: { id: 'ember', name: 'Ember', color: '#62c24a', side: 'hero' },
  saffra: { id: 'saffra', name: 'Saffra', color: '#ffc43d', side: 'hero' },
  hatchlings: { id: 'hatchlings', name: 'The hatchlings', color: '#ffd9a0', side: 'hero' },
  narrator: { id: 'narrator', name: '', color: '#e2cda3', side: 'neutral' },
  magpie: { id: 'magpie', name: 'The Magpie', color: '#5b4a8a', side: 'raider' },
  baron: { id: 'baron', name: 'Baron Bristlewhisker', color: '#b8351f', side: 'raider' },
  rustbucket: { id: 'rustbucket', name: 'Sir Rustbucket', color: '#9a8f86', side: 'raider' },
  pith: { id: 'pith', name: 'Professor Pith', color: '#8a6a2f', side: 'raider' },
  bess: { id: 'bess', name: 'Captain Barnacle Bess', color: '#2f5f8a', side: 'raider' },
  glimmer: { id: 'glimmer', name: 'Lady Glimmer', color: '#9a6ad0', side: 'raider' },
  clank: { id: 'clank', name: 'Sergeant Clank', color: '#4a6a8a', side: 'raider' },
  gateau: { id: 'gateau', name: 'Chef Gâteau', color: '#e0679a', side: 'raider' },
  fogwick: { id: 'fogwick', name: 'Count Fogwick', color: '#4a4a6a', side: 'raider' },
  gale: { id: 'gale', name: 'Admiral Gale', color: '#5aa0c8', side: 'raider' },
  pete: { id: 'pete', name: 'Pixel Pete', color: '#2fd0c0', side: 'raider' },
  gertrude: { id: 'gertrude', name: 'Gertrude Gearsworth', color: '#b0803a', side: 'raider' },
  kraken: { id: 'kraken', name: 'The Kraken', color: '#c0507a', side: 'neutral' },
  wyrm: { id: 'wyrm', name: 'The Crystal Wyrm', color: '#7ad0e0', side: 'neutral' },
};

export interface Line { who: SpeakerId; text: string }

// ------------------------------------------------------------------ evolution

export type AbilityId = 'horn' | 'hiss' | 'hop' | 'fire' | 'roar';

export interface Ability { id: AbilityId; name: string; desc: string }

export const ABILITIES: Record<AbilityId, Ability> = {
  horn: { id: 'horn', name: 'Horn Guard', desc: 'Your horns block the next hit.' },
  hiss: { id: 'hiss', name: 'Frill Hiss', desc: 'Every raider freezes in fright for a few seconds.' },
  hop: { id: 'hop', name: 'Wing Hop', desc: 'Hop over one wall or pit straight ahead.' },
  fire: { id: 'fire', name: 'Fire Breath', desc: 'Dragon fire! Raiders panic and can be gobbled.' },
  roar: { id: 'roar', name: 'Dragon Roar', desc: 'Horn Guard and Frill Hiss at once.' },
};

export interface Stage {
  stage: number;
  name: string;
  /** Beating this boss level (global level id) reaches the stage. 0 = from the start. */
  afterLevel: number;
  ability: AbilityId | null;
  blurb: string;
  /** Lines for the evolution cutscene. */
  lines: Line[];
}

export const STAGES: Stage[] = [
  { stage: 0, name: 'Hatchling Snake', afterLevel: 0, ability: null, blurb: 'Tiny, green, with an egg-tooth.', lines: [] },
  {
    stage: 1, name: 'Horned Snake', afterLevel: 10, ability: 'horn', blurb: 'Little horns and a scaly crest.',
    lines: [{ who: 'saffra', text: 'Horns! You\'re tougher than you look, little one.' }, { who: 'ember', text: 'Bonk! Ha!' }],
  },
  {
    stage: 2, name: 'Frilled Wyrmling', afterLevel: 30, ability: 'hiss', blurb: 'A neck frill and stubby legs.',
    lines: [{ who: 'ember', text: 'Hsss! Whoa, did that come out of me?' }, { who: 'saffra', text: 'It did. Raiders hate a good hiss.' }],
  },
  {
    stage: 3, name: 'Winged Drake', afterLevel: 50, ability: 'hop', blurb: 'Small wings, big ideas.',
    lines: [{ who: 'saffra', text: 'Wings, little one. Only small ones, but they\'ll carry you over a wall.' }, { who: 'ember', text: 'I can FLY! …A bit!' }],
  },
  {
    stage: 4, name: 'Fire Drake', afterLevel: 70, ability: 'fire', blurb: 'A glowing belly and smoky nostrils.',
    lines: [{ who: 'ember', text: '*hic* …Fire!' }, { who: 'saffra', text: 'Now they\'ll run.' }],
  },
  {
    stage: 5, name: 'Elder Dragon', afterLevel: 100, ability: 'roar', blurb: 'Full wings and golden horns.',
    lines: [{ who: 'saffra', text: 'You\'re nearly as big as me. Go. Bring the last of them home.' }, { who: 'ember', text: 'ROOOAR! …Sorry. Still getting used to that.' }],
  },
  {
    stage: 6, name: 'Oasis Guardian', afterLevel: 110, ability: 'roar', blurb: 'Crowned, with a mane of palm fronds.',
    lines: [{ who: 'saffra', text: 'The Great Clutch is home. And it has a new guardian.' }],
  },
];

// ------------------------------------------------------------------ eggs & hatchlings

export interface EggDef {
  /** 'w3-b', for example */
  id: string;
  world: number;
  slot: 'cart' | 'boss' | 'golden';
  levelId: number;
  /** Stars needed on that level (1 = just clear it). */
  stars: number;
}

export interface Hatchling { world: number; name: string; color: string; look: string }

export const HATCHLINGS: Hatchling[] = [
  { world: 1, name: 'Pip', color: '#e8c070', look: 'Sandy gold, a date-palm leaf on its head' },
  { world: 2, name: 'Mossy', color: '#5aa040', look: 'Green, covered in moss' },
  { world: 3, name: 'Coral', color: '#f08aa0', look: 'Pink, with a shell helmet' },
  { world: 4, name: 'Prism', color: '#9ad8f0', look: 'See-through crystal scales' },
  { world: 5, name: 'Rivet', color: '#5a80a8', look: 'Steel blue, with goggles' },
  { world: 6, name: 'Sprinkles', color: '#f0a8d8', look: 'Pastel, spotted like candy' },
  { world: 7, name: 'Wisp', color: '#d8e0f0', look: 'Pale, glows in the dark' },
  { world: 8, name: 'Zephyr', color: '#f4f8ff', look: 'Cloud white, big ears' },
  { world: 9, name: 'Byte', color: '#40f0d0', look: 'Neon stripes' },
  { world: 10, name: 'Tick', color: '#c09040', look: 'Bronze, with a tail like a spring' },
  { world: 11, name: 'Luna', color: '#c8ccd8', look: 'Silver, with a crescent mark' },
];

export const WORLD_COUNT = 11;

export const EGGS: EggDef[] = Array.from({ length: WORLD_COUNT }, (_, i) => {
  const w = i + 1;
  const base = i * 10;
  return [
    { id: `w${w}-a`, world: w, slot: 'cart' as const, levelId: base + 5, stars: 1 },
    { id: `w${w}-b`, world: w, slot: 'golden' as const, levelId: base + 8, stars: 3 },
    { id: `w${w}-c`, world: w, slot: 'boss' as const, levelId: base + 10, stars: 1 },
  ];
}).flat();

// ------------------------------------------------------------------ worlds

export interface WorldStory {
  world: number;
  /** The story's name for the land (levels.ts keeps the display name). */
  villain: SpeakerId;
  /** Board name for the boss (used in levels.ts). */
  card: string;
  bossIntro: Line[];
  bossOutro: Line[];
}

export const WORLD_STORY: WorldStory[] = [
  {
    world: 1, villain: 'rustbucket', card: 'The raiders are still camped on our land. Chase them out!',
    bossIntro: [{ who: 'rustbucket', text: 'Halt! I led the raid and I\'d do it ag— *squeak*— again!' }],
    bossOutro: [{ who: 'rustbucket', text: 'My armour! It\'s full of sand!' }, { who: 'magpie', text: 'Nice try, worm! I\'ve still got plenty of eggs. Ta-ta!' }],
  },
  {
    world: 2, villain: 'pith', card: 'The cart tracks vanish into the vines. Something big is stomping in there.',
    bossIntro: [{ who: 'pith', text: 'Behold my golem! I\'m eighty percent sure I can steer it.' }],
    bossOutro: [{ who: 'pith', text: 'It\'s going the wrong way! Left, you boulder, LEFT!' }, { who: 'magpie', text: 'Tsk. Amateurs. The eggs are off to sea!' }],
  },
  {
    world: 3, villain: 'bess', card: 'A pirate ship sails off with a net full of eggs.',
    bossIntro: [{ who: 'bess', text: 'Kraken, fetch! *tweeeet*' }],
    bossOutro: [{ who: 'kraken', text: '*happy bubbles* Blub! (It takes your side.)' }, { who: 'bess', text: 'Traitorous calamari!' }, { who: 'magpie', text: 'Ooh, a squid friend. Still can\'t catch me!' }],
  },
  {
    world: 4, villain: 'glimmer', card: 'Eggs glitter in the crystal walls. Careful: the ice won\'t let you turn.',
    bossIntro: [{ who: 'glimmer', text: 'Such a pretty wyrm, frozen forever. Guard, darling!' }],
    bossOutro: [{ who: 'wyrm', text: 'The crystal cracks… Cousin! Thank you.' }, { who: 'glimmer', text: 'My sparkly doggy!' }, { who: 'magpie', text: 'Next stop, the big city. Keep up!' }],
  },
  {
    world: 5, villain: 'clank', card: 'The eggs are on a truck to the city. Guards everywhere.',
    bossIntro: [{ who: 'clank', text: 'Warden, detain that lizard! Beep boop or whatever!' }],
    bossOutro: [{ who: 'clank', text: 'Who put the batteries in backwards? WHO?' }, { who: 'magpie', text: 'Wings now, is it? Show-off.' }],
  },
  {
    world: 6, villain: 'gateau', card: 'Chef Gâteau has ordered eggs. Dragon eggs.',
    bossIntro: [{ who: 'gateau', text: 'Ze Gummy King will guard ze eggs for me, oui?' }],
    bossOutro: [{ who: 'gateau', text: 'My soufflé of evil… deflated.' }, { who: 'magpie', text: 'Spooky woods next. Bring a nightlight!' }],
  },
  {
    world: 7, villain: 'fogwick', card: 'Ghosts? Hmm. Those ghosts have shoes.',
    bossIntro: [{ who: 'fogwick', text: 'Behold the Phantom Lord! Ooooooo!' }],
    bossOutro: [{ who: 'fogwick', text: 'Please don\'t tell anyone it\'s a bedsheet.' }, { who: 'magpie', text: 'Fire?! Okay, that\'s new. Up, up and away!' }],
  },
  {
    world: 8, villain: 'gale', card: 'Airships carry the eggs above the clouds. Good thing you have wings.',
    bossIntro: [{ who: 'gale', text: 'Roc! Blow that worm right off my sky!' }],
    bossOutro: [{ who: 'gale', text: 'The Roc sneezed and flew home. Fine! I\'ll walk!' }, { who: 'magpie', text: 'Pete\'s vault is unbreakable. Probably.' }],
  },
  {
    world: 9, villain: 'pete', card: 'The eggs are locked behind lasers and a ticking clock.',
    bossIntro: [{ who: 'pete', text: 'You can\'t beat the Glitch. It\'s got LAG.' }],
    bossOutro: [{ who: 'pete', text: 'Rage quit! I\'m rage quitting!' }, { who: 'magpie', text: 'Gertrude\'s rocket is almost ready. Tick tock!' }],
  },
  {
    world: 10, villain: 'gertrude', card: 'A rocket is being built. Destination: the moon.',
    bossIntro: [{ who: 'gertrude', text: 'Too late, dearie. The rocket launches on the hour!' }],
    bossOutro: [{ who: 'gertrude', text: 'Well, you\'re late, aren\'t you? Off it goes!' }, { who: 'magpie', text: 'See you on the moon, worm. Bring a jumper.' }],
  },
  {
    world: 11, villain: 'baron', card: 'The Baron\'s museum floats on the moon. The last eggs are there.',
    bossIntro: [{ who: 'baron', text: 'You! The worm! In MY museum? Bah! I am the Hunter King!' }],
    bossOutro: [{ who: 'baron', text: 'My mustache! You singed my magnificent mustache!' }],
  },
];

// ------------------------------------------------------------------ cutscenes

export interface Shot {
  /** What the player sees: a small 3D diorama (see art.ts), and a description for screen readers. */
  scene: Diorama;
  alt: string;
  lines: Line[];
}

export interface Cutscene { id: string; title: string; shots: Shot[] }


export const INTRO: Cutscene = {
  id: 'intro',
  title: 'The Stolen Clutch',
  shots: [
    {
      scene: INTRO_ART[0]!, alt: 'Night at the oasis: palm trees, a pool, and the old dragon Saffra curled around a ring of eggs.', lines: [{ who: 'saffra', text: 'Sleep, little ones. The Great Clutch is safe with me.' }],
    },
    {
      scene: INTRO_ART[1]!, alt: 'Torches on the dunes, and the silhouette of an enormous mustache.', lines: [{ who: 'baron', text: 'Magnificent! Dragon eggs, for my Museum of Magnificent Me! Men, fetch!' }],
    },
    {
      scene: INTRO_ART[2]!, alt: 'Chaos: tin-helmeted raiders trample the gardens, farmers wave torches, and a hooded thief stuffs eggs into a sack.', lines: [{ who: 'magpie', text: 'Thirty-three shiny eggs, one sneaky me. Ta-ta!' }],
    },
    {
      scene: INTRO_ART[3]!, alt: 'Saffra roars, and the raiders scatter in every direction with the eggs.', lines: [{ who: 'saffra', text: 'Thieves! Come back here!' }],
    },
    {
      scene: INTRO_ART[4]!, alt: 'Morning. Ash everywhere. One left-behind egg wobbles… and cracks.', lines: [{ who: 'narrator', text: 'In the ashes, one egg was left behind. It wobbled. It cracked.' }, { who: 'ember', text: '…Hi?' }],
    },
    {
      scene: INTRO_ART[5]!, alt: 'The old dragon leans down to a tiny green snake.', lines: [
        { who: 'saffra', text: 'Small as you are, you have dragon fire in you somewhere.' },
        { who: 'saffra', text: 'Follow the cart tracks, Ember. Bring them home.' },
        { who: 'ember', text: 'On it! …What\'s a cart?' },
      ],
    },
  ],
};

export const ENDING: Cutscene = {
  id: 'ending',
  title: 'Home',
  shots: [
    {
      scene: ENDING_ART[0]!, alt: 'The Baron\'s moon museum: glass cases full of dragon eggs. The Baron clutches his singed mustache.', lines: [{ who: 'baron', text: 'Bah! Fine! Take them! My mustache needs a trim anyway.' }],
    },
    {
      scene: ENDING_ART[1]!, alt: 'The Magpie pulls back her hood and holds out the very last egg.', lines: [{ who: 'magpie', text: 'You know what? Stealing eggs from a kid isn\'t a good look. Here. The last one.' }],
    },
    {
      scene: ENDING_ART[2]!, alt: 'Crack, crack, crack: the whole clutch hatches into a crowd of tiny dragons.', lines: [{ who: 'hatchlings', text: 'Squeak! Squeak squeak!' }, { who: 'ember', text: 'Everyone, follow me. We\'re going home!' }],
    },
    {
      scene: ENDING_ART[3]!, alt: 'The dragons fight back: a flying parade over every world, raiders running for the hills.', lines: [{ who: 'narrator', text: 'And the dragons fought back. Over jungle and reef, city and sky, the raiders ran for the hills.' }],
    },
    {
      scene: ENDING_ART[4]!, alt: 'The oasis regrows: palms, flowers, a full pool and glowing nests. Ember has become the Oasis Guardian.', lines: [
        { who: 'saffra', text: 'The Great Clutch is home. And it has a new guardian.' },
        { who: 'ember', text: '…Can I still eat castles?' },
        { who: 'saffra', text: 'Raider castles. Go on.' },
      ],
    },
    {
      scene: ENDING_ART[5]!, alt: 'Thanks for playing.', lines: [{ who: 'narrator', text: 'Thanks for playing! Find every golden egg to hatch all eleven hatchlings.' }],
    },
  ],
};

/** Saffra, when a world's three rescued eggs go in the nest to warm. */
export const NEST_LINE: Line = { who: 'saffra', text: 'Snug in the nest. Keep them warm, little one: play a little, rest a little, and they\'ll hatch.' };

// ------------------------------------------------------------------ weekly events

export type EventId = 'frost' | 'bloom' | 'sugar' | 'tide' | 'lantern' | 'brass';

/** One line per weekly event (src/shared/events.ts), shown on the event card. */
export const EVENT_LINES: Record<EventId, Line> = {
  frost: { who: 'saffra', text: 'Frost Week! The ice is extra slippy. Slide smart, little one, and mind your tail.' },
  bloom: { who: 'pith', text: 'Bloom Week! Fascinating. The vines are growing faster than I can write them down!' },
  sugar: { who: 'gateau', text: 'Sugar Week! Ze treats are everywhere. Eat ze camps, not my cakes, oui?' },
  tide: { who: 'bess', text: 'Tide Week! The whirlpools spin wild, matey. Hold on to yer scales!' },
  lantern: { who: 'fogwick', text: 'Lantern Week! Ooooo! The ghosts are out. Definitely real ones. Probably.' },
  brass: { who: 'gertrude', text: 'Brass Week, dearie. Every gear is wound tight. Don\'t be late!' },
};

/** Shown after the ending when the clutch isn't complete. */
export const MISSING_EGGS_LINE: Line = { who: 'saffra', text: 'Some eggs are still out there. The golden ones hide where the best hunters win.' };

export function evolutionCutscene(stage: number): Cutscene {
  const s = STAGES[stage] as Stage;
  const prev = STAGES[stage - 1] as Stage;
  return {
    id: `evolve:${stage}`,
    title: s.name,
    shots: [{ scene: evolutionArt(stage), alt: `Ember glows and grows: from ${prev.name} to ${s.name}.`, lines: s.lines }],
  };
}

/** Every cutscene id the save may record as seen. */
export const CUTSCENE_IDS: string[] = [
  'intro', 'ending',
  ...Array.from({ length: WORLD_COUNT }, (_, i) => `world:${i + 1}`),
  ...STAGES.slice(1).map((s) => `evolve:${s.stage}`),
  ...Array.from({ length: WORLD_COUNT }, (_, i) => `hatch:${i + 1}`),
];
