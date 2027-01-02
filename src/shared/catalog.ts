/**
 * Everything the market sells, with fixed prices. Shared by the game and the server: the server
 * checks prices and ownership against this same list. No real money, no random boxes.
 */

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic' | 'exotic';
export type Pattern =
  | 'solid' | 'bands' | 'stripes' | 'gradient' | 'scales' | 'spots' | 'glow' | 'holo' | 'lava' | 'ice'
  | 'galaxy' | 'metal' | 'neon' | 'rainbow' | 'candy' | 'camo' | 'zebra' | 'checker' | 'diamond';

export type HatModel =
  | 'crown' | 'horns' | 'tophat' | 'wizard' | 'halo' | 'party' | 'viking' | 'pirate' | 'cowboy' | 'antenna'
  | 'bow' | 'flower' | 'chef' | 'beanie' | 'headphones' | 'shades' | 'mohawk' | 'unicorn' | 'wings' | 'tiara'
  | 'astronaut' | 'pumpkin';
export type TrailEffect =
  | 'sparkle' | 'fire' | 'bubbles' | 'hearts' | 'stars' | 'snow' | 'leaves' | 'pixels' | 'smoke' | 'rainbow'
  | 'lightning' | 'notes' | 'coins' | 'petals' | 'ghosts' | 'confetti';

/** Skins that change the snake's shape, with animated parts (rendered in src/render/Shapes.tsx). */
export type ShapeId =
  | 'dragon' | 'phoenix' | 'mech' | 'crystal' | 'skeleton' | 'kraken' | 'eel' | 'galaxy' | 'ninja' | 'train'
  | 'plush' | 'gummy' | 'bee' | 'tiger' | 'ghost' | 'cactus' | 'golem' | 'unicorn';

export type Unlock = { type: 'achievement'; id: string } | { type: 'level'; level: number } | { type: 'event'; id: string };

interface Base {
  id: string;
  name: string;
  rarity: Rarity;
  price: number;
  desc: string;
  /** Not sold: earned by an achievement or by clearing a level. */
  unlock?: Unlock;
  /** Owned by everyone from the start. */
  free?: boolean;
}
export interface SkinItem extends Base {
  kind: 'skin';
  head: string; body: string; accent: string; eye: string;
  pattern: Pattern;
  shape?: ShapeId;
}
export interface HatItem extends Base { kind: 'hat'; model: HatModel; color: string; color2: string }
export interface TrailItem extends Base { kind: 'trail'; effect: TrailEffect; color: string }
export type Item = SkinItem | HatItem | TrailItem;
export type ItemKind = Item['kind'];

export const RARITY: Record<Rarity, { label: string; color: string; price: number; order: number }> = {
  common: { label: 'Common', color: '#d6bd8c', price: 150, order: 0 },
  rare: { label: 'Rare', color: '#4aa8e8', price: 450, order: 1 },
  epic: { label: 'Epic', color: '#e0609f', price: 1200, order: 2 },
  legendary: { label: 'Legendary', color: '#f7ad2b', price: 3000, order: 3 },
  mythic: { label: 'Mythic', color: '#e44d33', price: 7500, order: 4 },
  exotic: { label: 'Exotic', color: '#18a98f', price: 6000, order: 5 },
};

type SkinRow = [id: string, name: string, rarity: Rarity, pattern: Pattern, head: string, body: string, accent: string, eye: string, desc: string];

// The original six come first and stay free.
const SKIN_ROWS: SkinRow[] = [
  ['classic', 'Emerald', 'common', 'solid', '#43a437', '#a9d92b', '#fde047', '#15110f', 'The forest guardian'],
  ['fire', 'Inferno', 'common', 'solid', '#fb923c', '#dc2626', '#fde047', '#fef3c7', 'Born from the flames'],
  ['ice', 'Glacier', 'common', 'solid', '#22d3ee', '#0e7490', '#bae6fd', '#ffffff', 'Frozen heart, sharp fangs'],
  ['gold', 'Midas', 'common', 'solid', '#fbbf24', '#d97706', '#fff7ed', '#000000', 'Royal and radiant'],
  ['void', 'Voidling', 'common', 'solid', '#a855f7', '#4c1d95', '#fef08a', '#f0abfc', 'From beyond the stars'],
  ['shadow', 'Nightshade', 'common', 'solid', '#4b5563', '#111827', '#9ca3af', '#ef4444', 'Silent and deadly'],
  // commons
  ['moss', 'Moss', 'common', 'bands', '#84cc16', '#3f6212', '#d9f99d', '#1a2e05', 'Soft and green'],
  ['coral', 'Coral', 'common', 'bands', '#fb7185', '#be123c', '#fecdd3', '#111827', 'Reef dweller'],
  ['sky', 'Skyling', 'common', 'gradient', '#7dd3fc', '#1d4ed8', '#e0f2fe', '#0f172a', 'Light as a cloud'],
  ['sand', 'Sandy', 'common', 'spots', '#fcd34d', '#b45309', '#78350f', '#1c1917', 'Desert wanderer'],
  ['plum', 'Plum', 'common', 'solid', '#c026d3', '#701a75', '#f5d0fe', '#fef9c3', 'Ripe and purple'],
  ['slate', 'Slate', 'common', 'bands', '#94a3b8', '#334155', '#e2e8f0', '#f97316', 'Cool as stone'],
  ['mint', 'Mint', 'common', 'stripes', '#6ee7b7', '#047857', '#ecfdf5', '#064e3b', 'Fresh breath'],
  ['rust', 'Rusty', 'common', 'spots', '#ea580c', '#7c2d12', '#fdba74', '#fefce8', 'Old iron'],
  ['berry', 'Berry', 'common', 'spots', '#e11d48', '#4c0519', '#fda4af', '#ffffff', 'Sweet and sour'],
  ['olive', 'Olive', 'common', 'camo', '#a3a34a', '#4d4d1f', '#d6d3a0', '#000000', 'Hidden in the grass'],
  ['peach', 'Peachy', 'common', 'gradient', '#fdba74', '#fb7185', '#fff7ed', '#7c2d12', 'Summer sunset'],
  ['ink', 'Inkwell', 'common', 'stripes', '#1e3a8a', '#0f172a', '#93c5fd', '#fde047', 'Written in the dark'],
  ['lime', 'Limelight', 'common', 'stripes', '#bef264', '#4d7c0f', '#ecfccb', '#000000', 'Zesty'],
  ['cocoa', 'Cocoa', 'common', 'bands', '#a16207', '#422006', '#fde68a', '#fef3c7', 'Warm and cozy'],
  ['rose', 'Rosebud', 'common', 'solid', '#f9a8d4', '#db2777', '#fdf2f8', '#500724', 'Pretty in pink'],
  ['teal', 'Lagoon', 'common', 'gradient', '#2dd4bf', '#0f766e', '#ccfbf1', '#134e4a', 'Calm waters'],
  ['brick', 'Brickback', 'common', 'checker', '#f87171', '#991b1b', '#fee2e2', '#000000', 'Built to last'],
  ['cream', 'Vanilla', 'common', 'bands', '#fef3c7', '#d6b370', '#ffffff', '#78350f', 'Plain and perfect'],
  // rares
  ['tiger', 'Tiger', 'rare', 'zebra', '#fb923c', '#c2410c', '#111827', '#fde047', 'Striped hunter'],
  ['zebra', 'Zebra', 'rare', 'zebra', '#f8fafc', '#e5e7eb', '#111827', '#111827', 'Black and white'],
  ['python', 'Python', 'rare', 'scales', '#a3e635', '#365314', '#fef08a', '#000000', 'Scales that shimmer'],
  ['viper', 'Viper', 'rare', 'diamond', '#65a30d', '#1a2e05', '#facc15', '#dc2626', 'Diamond-backed'],
  ['cobra', 'Cobra', 'rare', 'bands', '#ca8a04', '#1c1917', '#fef08a', '#ef4444', 'Hood up'],
  ['coralsnake', 'Coral Snake', 'rare', 'bands', '#ef4444', '#111827', '#fde047', '#ffffff', 'Red touches yellow'],
  ['camo', 'Commando', 'rare', 'camo', '#4d7c0f', '#365314', '#a16207', '#000000', 'Mission ready'],
  ['denim', 'Denim', 'rare', 'stripes', '#3b82f6', '#1e40af', '#dbeafe', '#fbbf24', 'Classic fit'],
  ['bumble', 'Bumblebee', 'rare', 'zebra', '#fde047', '#eab308', '#111827', '#111827', 'Buzz buzz'],
  ['copper', 'Copperhead', 'rare', 'metal', '#f59e0b', '#9a3412', '#fed7aa', '#000000', 'Polished copper'],
  ['silver', 'Quicksilver', 'rare', 'metal', '#e5e7eb', '#6b7280', '#ffffff', '#1d4ed8', 'Liquid metal'],
  ['frost', 'Frostbite', 'rare', 'ice', '#bae6fd', '#38bdf8', '#ffffff', '#0c4a6e', 'Cold to the touch'],
  ['ember', 'Ember', 'rare', 'glow', '#f97316', '#7c2d12', '#fde047', '#fff7ed', 'Still smoldering'],
  ['toxic', 'Toxic', 'rare', 'glow', '#a3e635', '#14532d', '#d9f99d', '#ef4444', 'Do not touch'],
  ['bubblegum', 'Bubblegum', 'rare', 'candy', '#f472b6', '#f9a8d4', '#ffffff', '#1e3a8a', 'Pop!'],
  ['peppermint', 'Peppermint', 'rare', 'candy', '#ffffff', '#ef4444', '#fecaca', '#166534', 'Holiday treat'],
  ['checkers', 'Checkmate', 'rare', 'checker', '#f8fafc', '#111827', '#ef4444', '#ef4444', 'Your move'],
  ['pumpkin', 'Pumpkin', 'rare', 'bands', '#f97316', '#9a3412', '#166534', '#fde047', 'Spooky season'],
  ['jade', 'Jade', 'rare', 'scales', '#34d399', '#065f46', '#d1fae5', '#fde047', 'Carved from stone'],
  ['sapphire', 'Sapphire', 'rare', 'diamond', '#3b82f6', '#1e3a8a', '#bfdbfe', '#ffffff', 'Deep blue gem'],
  ['ruby', 'Ruby', 'rare', 'diamond', '#f43f5e', '#881337', '#ffe4e6', '#ffffff', 'Precious red'],
  ['storm', 'Stormcloud', 'rare', 'gradient', '#cbd5e1', '#475569', '#fde047', '#fde047', 'Thunder rolls'],
  // epics
  ['lava', 'Magma', 'epic', 'lava', '#fb923c', '#7f1d1d', '#fde047', '#fef3c7', 'Flows like molten rock'],
  ['glacier2', 'Permafrost', 'epic', 'ice', '#e0f2fe', '#0284c7', '#ffffff', '#0c4a6e', 'Ice that never melts'],
  ['neon', 'Neon Rider', 'epic', 'neon', '#22d3ee', '#0f172a', '#f0abfc', '#f0abfc', 'Lights up the night'],
  ['synth', 'Synthwave', 'epic', 'neon', '#f472b6', '#1e1b4b', '#22d3ee', '#22d3ee', 'Retro future'],
  ['chrome', 'Chrome', 'epic', 'metal', '#f1f5f9', '#94a3b8', '#ffffff', '#0ea5e9', 'Mirror finish'],
  ['goldscale', 'Gilded', 'epic', 'scales', '#fde047', '#a16207', '#fff7ed', '#7f1d1d', 'Every scale pure gold'],
  ['aurora', 'Aurora', 'epic', 'gradient', '#4ade80', '#7c3aed', '#a5f3fc', '#ffffff', 'Northern lights'],
  ['rainbow', 'Rainbow', 'epic', 'rainbow', '#ef4444', '#3b82f6', '#ffffff', '#111827', 'All the colours'],
  ['jellyfish', 'Jellyfish', 'epic', 'glow', '#c4b5fd', '#6d28d9', '#f5d0fe', '#ffffff', 'Glows in the deep'],
  ['radioactive', 'Radioactive', 'epic', 'glow', '#bef264', '#166534', '#fef08a', '#000000', 'Half-life: forever'],
  ['bone', 'Skeleton', 'epic', 'bands', '#f5f5f4', '#1c1917', '#d6d3d1', '#ef4444', 'Rattle rattle'],
  ['circuit', 'Circuit', 'epic', 'neon', '#4ade80', '#052e16', '#86efac', '#86efac', 'Runs on electricity'],
  ['sunset', 'Sunset Strip', 'epic', 'gradient', '#fbbf24', '#be185d', '#fde68a', '#1e1b4b', 'Golden hour'],
  ['mosaic', 'Mosaic', 'epic', 'checker', '#38bdf8', '#f472b6', '#fde047', '#111827', 'Tiled art'],
  ['cottoncandy', 'Cotton Candy', 'epic', 'candy', '#f9a8d4', '#a5f3fc', '#ffffff', '#7c3aed', 'Fluffy and sweet'],
  ['obsidian', 'Obsidian', 'epic', 'metal', '#27272a', '#09090b', '#a855f7', '#a855f7', 'Volcanic glass'],
  // legendaries
  ['galaxy', 'Galaxy', 'legendary', 'galaxy', '#818cf8', '#1e1b4b', '#f0abfc', '#ffffff', 'Holds a universe inside'],
  ['nebula', 'Nebula', 'legendary', 'galaxy', '#f472b6', '#4c0519', '#fbcfe8', '#fef9c3', 'Where stars are born'],
  ['holo', 'Hologram', 'legendary', 'holo', '#a5f3fc', '#c4b5fd', '#ffffff', '#1e1b4b', 'Shifts with the light'],
  ['opal', 'Opal', 'legendary', 'holo', '#fdf4ff', '#fbcfe8', '#a5f3fc', '#7c3aed', 'Fire trapped in stone'],
  ['dragon', 'Dragon', 'legendary', 'scales', '#dc2626', '#450a0a', '#fbbf24', '#fde047', 'Ancient and proud'],
  ['phoenix', 'Phoenix', 'legendary', 'lava', '#fde047', '#ea580c', '#fff7ed', '#7f1d1d', 'Rises from the ashes'],
  ['frostwyrm', 'Frost Wyrm', 'legendary', 'ice', '#f0f9ff', '#60a5fa', '#ffffff', '#1e40af', 'Breath of winter'],
  ['plasma', 'Plasma', 'legendary', 'neon', '#e879f9', '#3b0764', '#67e8f9', '#ffffff', 'Pure energy'],
  ['emperor', 'Emperor', 'legendary', 'metal', '#fde047', '#7c2d12', '#fef9c3', '#1e3a8a', 'Rules the realms'],
  ['abyss', 'Abyssal', 'legendary', 'glow', '#0ea5e9', '#020617', '#38bdf8', '#38bdf8', 'From the deepest trench'],
  // mythics
  ['cosmos', 'Cosmos', 'mythic', 'galaxy', '#fef3c7', '#0c0a09', '#fbbf24', '#fbbf24', 'The whole night sky'],
  ['prism', 'Prismatic', 'mythic', 'holo', '#ffffff', '#e0e7ff', '#f0abfc', '#0f172a', 'Every colour at once'],
  ['sunfire', 'Sunfire', 'mythic', 'lava', '#fef08a', '#f97316', '#ffffff', '#ffffff', 'A star with fangs'],
  ['voidking', 'Void King', 'mythic', 'galaxy', '#a855f7', '#000000', '#f0abfc', '#f43f5e', 'Emptiness, crowned'],
  // earned only
  ['hunterking', 'Hunter King', 'mythic', 'metal', '#fbbf24', '#451a03', '#fef3c7', '#dc2626', 'Defeated the Hunter King'],
  ['starlord', 'Star Hoarder', 'legendary', 'galaxy', '#fde047', '#1e3a8a', '#ffffff', '#fde047', 'Earned 150 stars'],
  ['champion', 'Champion', 'epic', 'metal', '#f8fafc', '#b45309', '#fde047', '#1d4ed8', 'Cleared every world boss'],
  ['flawless', 'Flawless', 'legendary', 'holo', '#ecfeff', '#67e8f9', '#ffffff', '#0e7490', 'A boss without a scratch'],
  ['comboist', 'Combo Master', 'epic', 'rainbow', '#f472b6', '#22d3ee', '#fde047', '#111827', 'Hit a x5 combo'],
  ['gourmet', 'Gourmet', 'rare', 'stripes', '#fde68a', '#b91c1c', '#ffffff', '#000000', 'Ate 500 castles'],
  ['daily', 'Loyal Serpent', 'rare', 'bands', '#86efac', '#1d4ed8', '#fde047', '#ffffff', 'A 7-day streak'],
  // weekly events: earned by playing, never sold (shared/events.ts)
  ['ev_frost', 'Snowdrift', 'epic', 'ice', '#ffffff', '#8fd3f5', '#e0f7ff', '#0b5c8a', 'Fresh from the crystal caves'],
  ['ev_bloom', 'Wildflower', 'epic', 'spots', '#5fbf3f', '#2f7d32', '#ff8fb8', '#1a2e05', 'Blossoms on every block'],
  ['ev_sugar', 'Sugar Cube', 'epic', 'candy', '#ffb3d1', '#fff0f6', '#7fe0d0', '#5b1a3a', 'Rolled in sprinkles'],
  ['ev_tide', 'Tidepool', 'epic', 'gradient', '#35d6c5', '#1465a8', '#ffb37a', '#062a45', 'Carries the sea along'],
  ['ev_lantern', 'Lantern', 'epic', 'glow', '#ffb347', '#3a2344', '#ffe08a', '#2a1030', 'A warm light in the dark'],
  ['ev_brass', 'Bandmaster', 'epic', 'metal', '#e0a63a', '#6b3f1d', '#c0392b', '#1c120a', 'Polished for the parade'],
];

type ShapedRow = [id: string, name: string, shape: ShapeId, pattern: Pattern, head: string, body: string, accent: string, eye: string, price: number, desc: string];
// The top tier: shaped, animated skins.
const SHAPED_ROWS: ShapedRow[] = [
  ['x_dragon', 'Dragon', 'dragon', 'solid', '#b93631', '#b3322e', '#b08a4a', '#ffb020', 9000, 'Horned, plated and winged. Its wings beat as it hunts, and embers fly when it feeds.'],
  ['x_phoenix', 'Phoenix', 'phoenix', 'solid', '#ffb84f', '#dd4620', '#ffcf4d', '#c8600c', 9000, 'Wings of flame and a trail of feathers.'],
  ['x_mech', 'Mecha Serpent', 'mech', 'metal', '#1f7f7c', '#4b4a4d', '#25e6ff', '#25e6ff', 8000, 'Armour panels, glowing joints and a visor eye.'],
  ['x_crystal', 'Crystal Serpent', 'crystal', 'ice', '#a5f3fc', '#818cf8', '#f0abfc', '#ffffff', 7500, 'Faceted gems that shimmer as it moves.'],
  ['x_skeleton', 'Bone Serpent', 'skeleton', 'solid', '#f5f5f4', '#d6d3d1', '#a8a29e', '#84cc16', 6500, 'A rattling spine with a grinning skull.'],
  ['x_kraken', 'Sea Serpent', 'kraken', 'scales', '#0d9488', '#134e4a', '#5eead4', '#fde047', 7500, 'Fins down its back and tentacle whiskers.'],
  ['x_eel', 'Electric Eel', 'eel', 'neon', '#fde047', '#1e3a8a', '#fef08a', '#fef08a', 7000, 'Sparks arc between its segments.'],
  ['x_galaxy', 'Galaxy Wyrm', 'galaxy', 'galaxy', '#818cf8', '#1e1b4b', '#f0abfc', '#ffffff', 9500, 'A starfield body with moons in orbit.'],
  ['x_ninja', 'Ninja', 'ninja', 'solid', '#1f2937', '#111827', '#dc2626', '#fde047', 6500, 'Silent. A red scarf streams in the wind.'],
  ['x_train', 'Express Train', 'train', 'metal', '#dc2626', '#1f2937', '#fbbf24', '#fef9c3', 7000, 'Choo choo! Wheels turn and the chimney puffs.'],
  ['x_plush', 'Plush Snake', 'plush', 'solid', '#f9a8d4', '#fbcfe8', '#ffffff', '#1f2937', 5500, 'Soft and squishy. It squashes and stretches.'],
  ['x_gummy', 'Gummy Worm', 'gummy', 'gradient', '#f472b6', '#a3e635', '#fde047', '#111827', 5500, 'Wobbly, see-through candy.'],
  ['x_bee', 'Bumble Serpent', 'bee', 'zebra', '#fde047', '#eab308', '#111827', '#111827', 6000, 'Buzzing little wings and antennae.'],
  ['x_tiger', 'Tiger Snake', 'tiger', 'zebra', '#fb923c', '#ea580c', '#111827', '#a3e635', 6000, 'Pointy ears, whiskers and a swishing tail.'],
  ['x_ghost', 'Phantom', 'ghost', 'glow', '#e0f2fe', '#bae6fd', '#a78bfa', '#1e1b4b', 7000, 'Floats, fades and flickers.'],
  ['x_cactus', 'Cactus Serpent', 'cactus', 'stripes', '#65a30d', '#3f6212', '#bef264', '#111827', 5500, 'Prickly spines and a flower on top.'],
  ['x_golem', 'Magma Golem', 'golem', 'lava', '#f97316', '#292524', '#fde047', '#fde047', 8000, 'Stone chunks held together by glowing magma.'],
  ['x_unicorn', 'Unicorn Serpent', 'unicorn', 'rainbow', '#fdf4ff', '#f5d0fe', '#a5f3fc', '#7c3aed', 8500, 'A horn, a rainbow mane, and sparkles.'],
  // baby-dragon variants of the dragon model (docs/concepts/09-shop-screen-v2.webp); their looks are in render/models/looks.ts
  ['x_glacier', 'Glacier', 'dragon', 'solid', '#eef6fb', '#7fb6e0', '#a8d8f0', '#3aa0e8', 8000, 'Ice-crystal horns and frosted wings. Snow falls where it passes.'],
  ['x_shadow', 'Shadow', 'dragon', 'solid', '#2b2733', '#6d3fb0', '#8a5cf0', '#b36cff', 8500, 'Curled horns and a violet glow. Wisps trail in the dark.'],
  ['x_sakura', 'Sakura', 'dragon', 'solid', '#f6c6d6', '#fff3f6', '#f7a8c0', '#7a3b52', 9000, 'Cherry blossoms on its crest and petals on the wind.'],
  ['x_jade', 'Jade', 'dragon', 'solid', '#2f9e6a', '#1f6b47', '#d8a63c', '#f0c040', 9500, 'Gold horns, gold trim and wings like leaves.'],
];

const EARNED: Record<string, Unlock> = {
  hunterking: { type: 'level', level: 110 },
  starlord: { type: 'achievement', id: 'stars150' },
  champion: { type: 'achievement', id: 'allbosses' },
  flawless: { type: 'achievement', id: 'flawlessboss' },
  comboist: { type: 'achievement', id: 'combo5' },
  gourmet: { type: 'achievement', id: 'castles500' },
  daily: { type: 'achievement', id: 'streak7' },
  ev_frost: { type: 'event', id: 'frost' },
  ev_bloom: { type: 'event', id: 'bloom' },
  ev_sugar: { type: 'event', id: 'sugar' },
  ev_tide: { type: 'event', id: 'tide' },
  ev_lantern: { type: 'event', id: 'lantern' },
  ev_brass: { type: 'event', id: 'brass' },
};

function priceFor(rarity: Rarity, i: number): number {
  const base = RARITY[rarity].price;
  // small, fixed variation so the list isn't flat
  const bump = [0, 0, 50, 100, -50][i % 5] as number;
  return Math.max(50, base + (rarity === 'common' ? bump / 2 : rarity === 'rare' ? bump : bump * 4));
}

/** Models still being made: kept here with their prices, but not in the game yet. */
const DRAFTS = new Set(['x_glacier', 'x_shadow', 'x_sakura', 'x_jade']);

export const SKINS: SkinItem[] = [
  ...SKIN_ROWS.map(([id, name, rarity, pattern, head, body, accent, eye, desc], i): SkinItem => ({
    kind: 'skin', id, name, rarity, pattern, head, body, accent, eye, desc,
    price: i < 6 ? 0 : priceFor(rarity, i),
    free: i < 6 ? true : undefined,
    unlock: EARNED[id],
  })),
  ...SHAPED_ROWS.filter(([id]) => !DRAFTS.has(id)).map(([id, name, shape, pattern, head, body, accent, eye, price, desc]): SkinItem => ({
    kind: 'skin', id, name, rarity: 'exotic', shape, pattern, head, body, accent, eye, price, desc,
  })),
];

type HatRow = [id: string, name: string, rarity: Rarity, model: HatModel, color: string, color2: string, desc: string];
const HAT_ROWS: HatRow[] = [
  ['hat_party', 'Party Hat', 'common', 'party', '#f472b6', '#fde047', 'Every day is a party'],
  ['hat_beanie', 'Beanie', 'common', 'beanie', '#ef4444', '#ffffff', 'Keeps your head warm'],
  ['hat_bow', 'Big Bow', 'common', 'bow', '#f43f5e', '#fda4af', 'Tied with love'],
  ['hat_flower', 'Daisy', 'common', 'flower', '#ffffff', '#facc15', 'Fresh picked'],
  ['hat_shades', 'Cool Shades', 'common', 'shades', '#111827', '#38bdf8', 'Too cool'],
  ['hat_antenna', 'Antennae', 'rare', 'antenna', '#a3e635', '#f0abfc', 'Receiving signals'],
  ['hat_chef', 'Chef Hat', 'rare', 'chef', '#ffffff', '#e5e7eb', 'Castles, à la carte'],
  ['hat_cowboy', 'Cowboy Hat', 'rare', 'cowboy', '#a16207', '#78350f', 'Yeehaw'],
  ['hat_headphones', 'Headphones', 'rare', 'headphones', '#1f2937', '#22d3ee', 'Hunting to the beat'],
  ['hat_mohawk', 'Mohawk', 'rare', 'mohawk', '#22c55e', '#a3e635', 'Punk serpent'],
  ['hat_pumpkin', 'Jack-o\'-Hat', 'rare', 'pumpkin', '#f97316', '#166534', 'Trick or treat'],
  ['hat_tophat', 'Top Hat', 'epic', 'tophat', '#111827', '#dc2626', 'A true gentleman'],
  ['hat_pirate', 'Pirate Hat', 'epic', 'pirate', '#111827', '#f8fafc', 'Arr!'],
  ['hat_viking', 'Viking Helm', 'epic', 'viking', '#9ca3af', '#f5f5f4', 'Raider of castles'],
  ['hat_horns', 'Demon Horns', 'epic', 'horns', '#dc2626', '#450a0a', 'A little devilish'],
  ['hat_wizard', 'Wizard Hat', 'epic', 'wizard', '#4338ca', '#fde047', 'Casts hungry spells'],
  ['hat_astronaut', 'Space Helmet', 'epic', 'astronaut', '#f8fafc', '#60a5fa', 'Ready for the moon'],
  ['hat_tiara', 'Tiara', 'legendary', 'tiara', '#e5e7eb', '#f472b6', 'Sparkling royalty'],
  ['hat_halo', 'Halo', 'legendary', 'halo', '#fde047', '#fef9c3', 'Angelic... mostly'],
  ['hat_unicorn', 'Unicorn Horn', 'legendary', 'unicorn', '#f0abfc', '#a5f3fc', 'Magic is real'],
  ['hat_wings', 'Angel Wings', 'legendary', 'wings', '#ffffff', '#e0f2fe', 'Slither through the sky'],
  ['hat_crown', 'Royal Crown', 'mythic', 'crown', '#fbbf24', '#dc2626', 'Fit for a king'],
  ['hat_dragonwings', 'Dragon Wings', 'mythic', 'wings', '#7f1d1d', '#f97316', 'Leathery and fierce'],
];
export const HATS: HatItem[] = HAT_ROWS.map(([id, name, rarity, model, color, color2, desc], i) => ({
  kind: 'hat', id, name, rarity, model, color, color2, desc, price: priceFor(rarity, i + 1),
}));

type TrailRow = [id: string, name: string, rarity: Rarity, effect: TrailEffect, color: string, desc: string];
const TRAIL_ROWS: TrailRow[] = [
  ['trail_leaves', 'Falling Leaves', 'common', 'leaves', '#84cc16', 'Autumn follows you'],
  ['trail_bubbles', 'Bubbles', 'common', 'bubbles', '#7dd3fc', 'Blub blub'],
  ['trail_smoke', 'Smoke', 'common', 'smoke', '#9ca3af', 'Sneaky exit'],
  ['trail_snow', 'Snowfall', 'rare', 'snow', '#ffffff', 'Winter wonderland'],
  ['trail_hearts', 'Hearts', 'rare', 'hearts', '#f43f5e', 'Spread the love'],
  ['trail_petals', 'Petals', 'rare', 'petals', '#f9a8d4', 'Cherry blossom season'],
  ['trail_notes', 'Music Notes', 'rare', 'notes', '#a78bfa', 'Hum a tune'],
  ['trail_sparkle', 'Sparkles', 'epic', 'sparkle', '#fde047', 'Shine bright'],
  ['trail_fire', 'Fire Trail', 'epic', 'fire', '#f97316', 'Leave scorch marks'],
  ['trail_pixels', 'Pixel Dust', 'epic', 'pixels', '#22d3ee', '8-bit glory'],
  ['trail_ghosts', 'Wisps', 'epic', 'ghosts', '#bef264', 'Spirits follow'],
  ['trail_confetti', 'Confetti', 'epic', 'confetti', '#f472b6', 'Celebrate every bite'],
  ['trail_stars', 'Stardust', 'legendary', 'stars', '#fef08a', 'Made of stars'],
  ['trail_lightning', 'Lightning', 'legendary', 'lightning', '#93c5fd', 'Crackling power'],
  ['trail_coins', 'Gold Rush', 'legendary', 'coins', '#fbbf24', 'Made of money'],
  ['trail_rainbow', 'Rainbow Road', 'mythic', 'rainbow', '#ffffff', 'Pure joy'],
];
export const TRAILS: TrailItem[] = TRAIL_ROWS.map(([id, name, rarity, effect, color, desc], i) => ({
  kind: 'trail', id, name, rarity, effect, color, desc, price: priceFor(rarity, i + 2),
}));

export const ITEMS: Item[] = [...SKINS, ...HATS, ...TRAILS];
export const ITEM_BY_ID: Map<string, Item> = new Map(ITEMS.map((i) => [i.id, i]));
export const FREE_ITEMS: string[] = ITEMS.filter((i) => i.free).map((i) => i.id);
export const isForSale = (i: Item): boolean => !i.free && !i.unlock;

// ------------------------------------------------------------------ bundles

export interface Bundle { id: string; name: string; items: string[]; discount: number; desc: string }
export const BUNDLES: Bundle[] = [
  { id: 'b_jungle', name: 'Jungle Explorer', items: ['python', 'hat_cowboy', 'trail_leaves'], discount: 0.25, desc: 'Everything for the Emerald Jungle' },
  { id: 'b_reef', name: 'Deep Diver', items: ['jellyfish', 'hat_pirate', 'trail_bubbles'], discount: 0.25, desc: 'Made for the Sunken Reef' },
  { id: 'b_frost', name: 'Ice Age', items: ['frostwyrm', 'hat_beanie', 'trail_snow'], discount: 0.25, desc: 'Chill out in style' },
  { id: 'b_city', name: 'Street Style', items: ['denim', 'hat_headphones', 'trail_notes'], discount: 0.25, desc: 'Fresh from Metro City' },
  { id: 'b_candy', name: 'Sweet Tooth', items: ['cottoncandy', 'hat_party', 'trail_confetti'], discount: 0.25, desc: 'Candy Kingdom favourites' },
  { id: 'b_spooky', name: 'Spooky Night', items: ['bone', 'hat_pumpkin', 'trail_ghosts'], discount: 0.25, desc: 'Haunted Hollow vibes' },
  { id: 'b_neon', name: 'Night Drive', items: ['synth', 'hat_shades', 'trail_pixels'], discount: 0.25, desc: 'Straight off the Neon Grid' },
  { id: 'b_space', name: 'Space Cadet', items: ['nebula', 'hat_astronaut', 'trail_stars'], discount: 0.25, desc: 'Ready for the Lunar Base' },
  { id: 'b_royal', name: 'Royal Court', items: ['emperor', 'hat_tiara', 'trail_coins'], discount: 0.2, desc: 'For serpent royalty' },
];

export function bundlePrice(b: Bundle): number {
  const sum = b.items.reduce((n, id) => n + (ITEM_BY_ID.get(id)?.price ?? 0), 0);
  return Math.round((sum * (1 - b.discount)) / 10) * 10;
}

// ------------------------------------------------------------------ daily deals (same on client and server)

export function dayKey(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const DEAL_DISCOUNT = 0.3;

/** Three items on sale today (UTC), 30% off. Everyone sees the same deals. */
export function dailyDeals(now: number): string[] {
  const sale = ITEMS.filter((i) => isForSale(i) && i.rarity !== 'common');
  const day = dayKey(now);
  const picks: string[] = [];
  let k = 0;
  while (picks.length < 3 && k < 50) {
    const item = sale[hash(day + ':' + k++) % sale.length] as Item;
    if (!picks.includes(item.id) && !picks.some((p) => ITEM_BY_ID.get(p)?.kind === item.kind && picks.length < 2)) picks.push(item.id);
  }
  while (picks.length < 3) {
    const item = sale[hash(day + '#' + k++) % sale.length] as Item;
    if (!picks.includes(item.id)) picks.push(item.id);
  }
  return picks;
}

export function priceToday(id: string, now: number): number | null {
  const item = ITEM_BY_ID.get(id);
  if (!item || !isForSale(item)) return null;
  return dailyDeals(now).includes(id) ? Math.round((item.price * (1 - DEAL_DISCOUNT)) / 10) * 10 : item.price;
}

// ------------------------------------------------------------------ coins

/** Coins for a level result. `prevStars` is the best before this run. */
export function levelReward(stars: number, prevStars: number, won: boolean, bossLevel: boolean): number {
  if (!won) return 0;
  const firstClear = prevStars === 0 ? (bossLevel ? 120 : 50) : 0;
  const newStars = Math.max(0, stars - prevStars) * 25;
  const replay = 10 + stars * 4;
  return firstClear + newStars + replay;
}

export const DAILY_REWARDS = [60, 80, 100, 120, 150, 180, 250];
export function dailyReward(streak: number): number {
  return DAILY_REWARDS[Math.min(DAILY_REWARDS.length, Math.max(1, streak)) - 1] as number;
}
