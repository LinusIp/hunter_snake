/**
 * All levels, as data. 11 worlds of 10 levels (110 in all). Each world brings a biome and a mechanic;
 * level 10 of each world is a boss fight. Levels 1-5 are the original five realms, unchanged.
 * Maps come from the seeded generator (mapgen.ts) or are drawn by hand (HAND below).
 */
import { MAPS } from './maps.ts';
import { generateMap, type GenOptions } from './mapgen.ts';
import type { LevelDef, Objective, PowerKind, ThemeId, Vec } from './types.ts';

export interface WorldDef {
  id: number;
  name: string;
  theme: ThemeId;
  icon: string;
  mechanic: string;
  blurb: string;
}

export const WORLDS: WorldDef[] = [
  { id: 1, name: 'The Oasis Realms', theme: 'VALLEY', icon: '🏰', mechanic: 'Castles, hunters & villagers', blurb: 'Where it all began: the raided oasis. Gobble raider camps, dodge the Tin Helmets.' },
  { id: 2, name: 'Emerald Jungle', theme: 'JUNGLE', icon: '🌴', mechanic: 'Walls, mazes & trackers', blurb: 'Ruins and vines. Trackers follow your scent.' },
  { id: 3, name: 'Sunken Reef', theme: 'REEF', icon: '🐚', mechanic: 'Whirlpool portals', blurb: 'Dive into a whirlpool, pop out of its twin.' },
  { id: 4, name: 'Crystal Caverns', theme: 'CRYSTAL', icon: '💎', mechanic: 'Slippery ice & gems', blurb: 'You cannot turn on ice. Grab every gem.' },
  { id: 5, name: 'Metro City', theme: 'CITY', icon: '🏙️', mechanic: 'Patrolling guards & survival', blurb: 'Guards walk fixed beats. Learn them, then slip past.' },
  { id: 6, name: 'Candy Kingdom', theme: 'CANDY', icon: '🍭', mechanic: 'Power-ups & combos', blurb: 'Speed, shields, magnets, slow-mo and rage. Chain eats for combos.' },
  { id: 7, name: 'Haunted Hollow', theme: 'HAUNTED', icon: '👻', mechanic: 'Keys, gates, ghosts & fog', blurb: 'Ghosts drift through walls. Keys open the vaults.' },
  { id: 8, name: 'Sky Islands', theme: 'SKY', icon: '☁️', mechanic: 'Wind arrows & the void', blurb: 'Gusts push you along. Don\'t fall off the edge.' },
  { id: 9, name: 'Neon Grid', theme: 'NEON', icon: '⚡', mechanic: 'Lasers & the clock', blurb: 'Lasers blink on and off. Beat the timer.' },
  { id: 10, name: 'Clockwork Citadel', theme: 'CLOCKWORK', icon: '⚙️', mechanic: 'Shrinking arena & conveyor gears', blurb: 'The walls close in, tick by tick.' },
  { id: 11, name: 'Lunar Base', theme: 'MOON', icon: '🌙', mechanic: 'Everything at once', blurb: 'Baron Bristlewhisker, the self-crowned Hunter King, waits on the moon with the last eggs.' },
];

// ------------------------------------------------------------------ hand-drawn maps

const HAND: Record<string, string[]> = {
  captain: [
    '.................',
    '.................',
    '..##.........##..',
    '..#...........#..',
    '.................',
    '.................',
    '.......#.#.......',
    '.................',
    '.................',
    '.................',
    '.......#.#.......',
    '.................',
    '.................',
    '..#...........#..',
    '..##.........##..',
    '.................',
    '.................',
  ],
  reefIntro: [
    '.................',
    '.................',
    '..1..........2...',
    '.................',
    '.................',
    '#######...#######',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '#######...#######',
    '.................',
    '.................',
    '...2..........1..',
    '.................',
    '.................',
  ],
  iceIntro: [
    '.................',
    '.................',
    '..~~~~.....~~~~..',
    '..~~~~.....~~~~..',
    '.................',
    '.....g.....g.....',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '.....g.....g.....',
    '.................',
    '..~~~~.....~~~~..',
    '..~~~~.....~~~~..',
    '.................',
    '.................',
  ],
  vaultIntro: [
    '.................',
    '.#####...........',
    '.#ggg#...........',
    '.#g.gG......k....',
    '.#ggg#...........',
    '.##G##...........',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '...k.............',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
  ],
  skyIntro: [
    'XXXXXXXXXXXXXXXXX',
    'X...............X',
    'X.>>>>>>........X',
    'X...............X',
    'X...XXX...XXX...X',
    'X...XXX...XXX...X',
    'X...............X',
    'X...............X',
    'X...............X',
    'X...............X',
    'X...............X',
    'X...XXX...XXX...X',
    'X...XXX...XXX...X',
    'X...............X',
    'X........<<<<<<.X',
    'X...............X',
    'XXXXXXXXXXXXXXXXX',
  ],
  laserIntro: [
    '.................',
    '.................',
    '.................',
    '....LLLLLLLLL....',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '....LLLLLLLLL....',
    '.................',
    '.................',
    '.................',
  ],
  gearIntro: [
    '.................',
    '.................',
    '..>>>>>>>>v......',
    '..........v......',
    '..........v......',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '.................',
    '......^..........',
    '......^..........',
    '......^<<<<<<<<..',
    '.................',
    '.................',
  ],
  kingArena: [
    '.................',
    '.1.............2.',
    '.................',
    '...#....L....#...',
    '.................',
    '.................',
    '...~~.......~~...',
    '...~~.......~~...',
    '.L.............L.',
    '...~~.......~~...',
    '...~~.......~~...',
    '.................',
    '.................',
    '...#....L....#...',
    '.................',
    '.2.............1.',
    '.................',
  ],
};

// ------------------------------------------------------------------ level spec helpers

interface Spec {
  name: string;
  objective: Objective;
  theme?: ThemeId;
  icon?: string;
  map?: string[] | GenOptions;
  knights?: number;
  villagers?: number;
  ghosts?: number;
  chasers?: number;
  guards?: Vec[][];
  boss?: { name: string; hp: number; speedMs: number };
  powerups?: PowerKind[];
  powerupEveryMs?: number;
  timeLimit?: number;
  shrink?: { everyMs: number; minRadius: number };
  fog?: number;
  laser?: { onMs: number; offMs: number };
  tip?: string;
  speed?: { start: number; step: number; min: number };
  enemyMoveMs?: number;
}

const castles = (count: number): Objective => ({ type: 'castles', count });
const hunt = (count: number): Objective => ({ type: 'hunt', count });
const gems: Objective = { type: 'gems' };
const survive = (seconds: number): Objective => ({ type: 'survive', seconds });
const bossObj = (hp: number): Objective => ({ type: 'boss', hp });
const v = (x: number, z: number): Vec => ({ x, z });

// Guard beats, in board coordinates (x, z from -8 to 8).
const BEATS = {
  squareOuter: [v(-6, -6), v(6, -6), v(6, 6), v(-6, 6), v(-6, -6)],
  topLane: [v(-7, -5), v(7, -5)],
  bottomLane: [v(7, 5), v(-7, 5)],
  leftLane: [v(-5, -7), v(-5, 7)],
  rightLane: [v(5, 7), v(5, -7)],
  farTop: [v(-7, -7), v(7, -7)],
  farBottom: [v(-7, 7), v(7, 7)],
  boxLeft: [v(-7, -2), v(-3, -2), v(-3, 2), v(-7, 2), v(-7, -2)],
  boxRight: [v(7, 2), v(3, 2), v(3, -2), v(7, -2), v(7, 2)],
};

function worldSpecs(): Spec[][] {
  return [
    // ---------------- World 1: The Oasis Realms (levels 1-5 are the original realms, with boards of their own)
    [
      { name: 'Green Valley', theme: 'VALLEY', icon: '🌿', objective: castles(5), knights: 1, map: MAPS.villageGreen },
      { name: 'Midnight Realm', theme: 'NIGHT', icon: '🌙', objective: castles(7), knights: 2, map: MAPS.moonStones },
      { name: 'Desert Sands', theme: 'DESERT', icon: '🏜️', objective: castles(9), knights: 3, map: MAPS.twinOasis, tip: 'Keep out of the water: it\'s deeper than it looks.' },
      { name: 'Frozen Tundra', theme: 'FROZEN', icon: '❄️', objective: castles(12), knights: 4, map: MAPS.snowFences },
      { name: 'Volcano Core', theme: 'VOLCANO', icon: '🌋', objective: castles(15), knights: 5, map: MAPS.lavaCracks, tip: 'The cracks are full of lava. Go round them!' },
      { name: 'Torch Farmers', theme: 'VALLEY', icon: '🧑‍🌾', objective: hunt(4), knights: 1, villagers: 3, tip: 'The Baron tricked these farmers. They run from you: catch them to scare them home!', map: MAPS.farmRows },
      { name: 'Old Walls', theme: 'NIGHT', icon: '🧱', objective: castles(8), knights: 2, tip: 'Walls are solid. Crash into one and it\'s over.', map: MAPS.oldWalls },
      { name: 'Dune Chase', theme: 'DESERT', icon: '🐪', objective: hunt(6), knights: 2, villagers: 3, map: MAPS.duneCanyon },
      { name: 'Glacier Halls', theme: 'FROZEN', icon: '🏔️', objective: castles(10), knights: 3, villagers: 1, map: MAPS.glacierHalls },
      { name: 'The Knight Captain', theme: 'VOLCANO', icon: '⚔️', objective: bossObj(3), knights: 1, map: HAND.captain, boss: { name: 'the Knight Captain', hp: 3, speedMs: 800 }, powerups: ['rage'], powerupEveryMs: 8000, tip: 'Grab the 🔥 rage power-up, then ram the Captain!' },
    ],
    // ---------------- World 2: Emerald Jungle — walls, mazes, trackers
    [
      { name: 'Vine Gate', objective: castles(8), knights: 2, map: MAPS.vineGate },
      { name: 'Temple Steps', objective: castles(9), knights: 2, villagers: 1, map: MAPS.templeSteps },
      { name: 'Overgrown Court', objective: castles(10), knights: 2, map: MAPS.overgrownCourt },
      { name: 'Monkey Market', objective: hunt(6), knights: 2, villagers: 4, map: MAPS.monkeyMarket, guards: [BEATS.farTop, BEATS.farBottom], tip: 'Boulders roll along the far lanes. Time your crossing!' },
      { name: 'Serpent Shrine', objective: castles(11), knights: 3, map: MAPS.serpentShrine },
      { name: 'The Tracker', objective: castles(9), knights: 1, chasers: 1, tip: 'Trackers hunt you down. Keep moving!', map: MAPS.twoRivers },
      { name: 'Canopy Maze', objective: castles(11), knights: 2, chasers: 1, map: MAPS.canopyMaze },
      { name: 'Lost Idol', objective: hunt(7), chasers: 1, villagers: 4, map: MAPS.lostIdol, guards: [BEATS.farTop] },
      { name: 'Root Labyrinth', objective: castles(13), knights: 3, chasers: 1, map: MAPS.rootLabyrinth },
      { name: 'The Jungle Golem', objective: bossObj(3), knights: 2, boss: { name: 'the Jungle Golem', hp: 3, speedMs: 760 }, powerups: ['rage'], powerupEveryMs: 8000, map: MAPS.golemRing, guards: [BEATS.farBottom] },
    ],
    // ---------------- World 3: Sunken Reef — portals
    [
      { name: 'Whirlpool Bay', objective: castles(8), knights: 2, map: HAND.reefIntro, tip: 'Swim into a whirlpool to pop out of its twin.' },
      { name: 'Coral Crossing', objective: castles(9), knights: 2, map: { style: 'pillars', portals: 1 } },
      { name: 'Pearl Divers', objective: hunt(6), knights: 2, villagers: 4, map: { style: 'open', portals: 2 } },
      { name: 'Kelp Forest', objective: castles(10), knights: 3, map: { style: 'arms', portals: 2 } },
      { name: 'Sunken Ship', objective: castles(11), knights: 2, chasers: 1, map: { style: 'rooms', portals: 1 } },
      { name: 'Twin Currents', objective: castles(12), knights: 3, map: { style: 'ring', portals: 2 } },
      { name: 'Anemone Alley', objective: hunt(8), knights: 2, villagers: 4, map: { style: 'zigzag', portals: 2 } },
      { name: 'Shark Shallows', objective: castles(12), chasers: 2, map: { style: 'pillars', density: 0.5, portals: 2 } },
      { name: 'Abyssal Gate', objective: castles(14), knights: 3, chasers: 1, map: { style: 'notches', portals: 3 } },
      { name: 'The Kraken', objective: bossObj(3), knights: 2, map: { style: 'open', portals: 2 }, boss: { name: 'the Kraken', hp: 3, speedMs: 720 }, powerups: ['rage'], powerupEveryMs: 8000 },
    ],
    // ---------------- World 4: Crystal Caverns — ice & gems
    [
      { name: 'Frosted Hollow', objective: gems, knights: 1, map: HAND.iceIntro, tip: 'You can\'t turn while sliding on ice. Collect every 💎 gem!' },
      { name: 'Glimmer Tunnels', objective: gems, knights: 2, map: { style: 'pillars', ice: 2, gems: 6 } },
      { name: 'Prism Pools', objective: castles(10), knights: 2, map: { style: 'open', ice: 4 } },
      { name: 'Shard Garden', objective: gems, knights: 2, villagers: 2, map: { style: 'arms', ice: 3, gems: 8 } },
      { name: 'Mirror Rink', objective: castles(11), knights: 3, map: { style: 'ring', ice: 4 } },
      { name: 'Geode Grotto', objective: gems, chasers: 1, map: { style: 'rooms', ice: 2, gems: 8 } },
      { name: 'Slippery Slope', objective: hunt(7), knights: 2, villagers: 4, map: { style: 'notches', ice: 5 } },
      { name: 'Amethyst Deep', objective: gems, knights: 3, map: { style: 'zigzag', ice: 4, gems: 10 } },
      { name: 'Frozen Heart', objective: castles(14), knights: 3, chasers: 1, map: { style: 'pillars', density: 0.6, ice: 4 } },
      { name: 'The Crystal Wyrm', objective: bossObj(4), knights: 2, map: { style: 'open', ice: 3 }, boss: { name: 'the Crystal Wyrm', hp: 4, speedMs: 700 }, powerups: ['rage'], powerupEveryMs: 7500 },
    ],
    // ---------------- World 5: Metro City — guards & survival
    [
      { name: 'Night Shift', objective: castles(8), guards: [BEATS.topLane, BEATS.bottomLane], tip: 'Guards walk fixed beats. Watch them, then slip past.' },
      { name: 'Rush Hour', objective: castles(10), knights: 1, guards: [BEATS.leftLane, BEATS.rightLane], map: { style: 'pillars', density: 0.3 } },
      { name: 'Block Party', objective: hunt(6), villagers: 4, guards: [BEATS.squareOuter] },
      { name: 'Hold the Line', objective: survive(40), knights: 2, guards: [BEATS.topLane, BEATS.bottomLane], tip: 'Survive until the clock runs out!' },
      { name: 'Back Alleys', objective: castles(11), guards: [BEATS.boxLeft, BEATS.boxRight], map: { style: 'lanes' } },
      { name: 'Subway', objective: castles(12), knights: 2, guards: [BEATS.farTop, BEATS.farBottom, BEATS.leftLane], map: { style: 'notches' } },
      { name: 'Curfew', objective: survive(55), chasers: 1, guards: [BEATS.squareOuter, BEATS.topLane] },
      { name: 'Rooftops', objective: hunt(8), villagers: 4, guards: [BEATS.boxLeft, BEATS.boxRight, BEATS.farTop], map: { style: 'pillars', density: 0.4 } },
      { name: 'Lockdown', objective: survive(65), knights: 2, chasers: 1, guards: [BEATS.leftLane, BEATS.rightLane, BEATS.farBottom] },
      { name: 'The Mecha Warden', objective: bossObj(4), guards: [BEATS.farTop, BEATS.farBottom], boss: { name: 'the Mecha Warden', hp: 4, speedMs: 680 }, powerups: ['rage'], powerupEveryMs: 7500 },
    ],
    // ---------------- World 6: Candy Kingdom — power-ups & combos
    [
      { name: 'Sugar Rush', objective: castles(10), knights: 2, powerups: ['speed'], powerupEveryMs: 9000, tip: 'Power-ups! ⚡ speed doubles your points. Chain eats within 4s for combos!' },
      { name: 'Gumdrop Guard', objective: castles(11), knights: 3, powerups: ['shield'], powerupEveryMs: 10000, tip: '🛡️ A shield blocks one hit.' },
      { name: 'Taffy Pull', objective: castles(12), knights: 2, powerups: ['magnet'], powerupEveryMs: 9000, map: { style: 'pillars' }, tip: '🧲 Magnets grab treats near your head.' },
      { name: 'Slow Caramel', objective: hunt(8), knights: 2, villagers: 4, powerups: ['slow'], powerupEveryMs: 9000, tip: '🐌 Slow-mo freezes the hunters.' },
      { name: 'Rage Candy', objective: castles(12), knights: 4, powerups: ['rage'], powerupEveryMs: 9000, tip: '🔥 Rage lets you eat hunters!' },
      { name: 'Lollipop Lane', objective: castles(13), knights: 3, chasers: 1, powerups: ['speed', 'shield', 'magnet'], powerupEveryMs: 8000, map: { style: 'arms' } },
      { name: 'Jelly Jam', objective: hunt(9), knights: 2, villagers: 5, powerups: ['slow', 'magnet'], powerupEveryMs: 8000, map: { style: 'notches' } },
      { name: 'Frosting Fort', objective: castles(14), knights: 3, chasers: 1, powerups: ['rage', 'shield'], powerupEveryMs: 8000, map: { style: 'ring' } },
      { name: 'Combo Carnival', objective: castles(16), knights: 3, powerups: ['speed', 'shield', 'magnet', 'slow', 'rage'], powerupEveryMs: 7000, map: { style: 'pillars', density: 0.3 } },
      { name: 'The Gummy King', objective: bossObj(4), knights: 2, boss: { name: 'the Gummy King', hp: 4, speedMs: 660 }, powerups: ['rage', 'shield', 'speed'], powerupEveryMs: 6500, map: { style: 'zigzag' } },
    ],
    // ---------------- World 7: Haunted Hollow — keys, gates, ghosts, fog
    [
      { name: 'Creaky Gate', objective: gems, knights: 1, map: HAND.vaultIntro, tip: 'Grab every 🗝️ key to open the gates. The gems wait inside.' },
      { name: 'Whispering Graves', objective: castles(10), ghosts: 2, tip: 'Ghosts drift through walls toward you.', map: { style: 'pillars' } },
      { name: 'Lantern Walk', objective: castles(10), knights: 2, fog: 4, tip: 'Fog! You can only see close to your head.' },
      { name: 'Crypt Keys', objective: gems, ghosts: 1, knights: 1, map: { style: 'vault', keys: 2, gems: 8 } },
      { name: 'Moonlit Hunt', objective: hunt(7), villagers: 4, ghosts: 2, fog: 5 },
      { name: 'Bone Maze', objective: castles(12), ghosts: 2, knights: 1, map: { style: 'rooms' } },
      { name: 'Twin Vaults', objective: gems, ghosts: 2, map: { style: 'vault', keys: 3, gems: 10 }, fog: 5 },
      { name: 'Wailing Woods', objective: castles(13), ghosts: 3, fog: 4, map: { style: 'arms' } },
      { name: 'Midnight Mausoleum', objective: gems, ghosts: 2, chasers: 1, map: { style: 'vault', keys: 3, gems: 12 } },
      { name: 'The Phantom Lord', objective: bossObj(4), ghosts: 2, fog: 6, boss: { name: 'the Phantom Lord', hp: 4, speedMs: 640 }, powerups: ['rage', 'shield'], powerupEveryMs: 7000, map: { style: 'pillars', density: 0.3 } },
    ],
    // ---------------- World 8: Sky Islands — arrows & pits
    [
      { name: 'Updraft', objective: castles(9), knights: 1, map: HAND.skyIntro, tip: 'Wind arrows push you along. Don\'t fall into the void!' },
      { name: 'Cloud Hop', objective: castles(10), knights: 2, map: { style: 'islands' } },
      { name: 'Breezeway', objective: castles(11), knights: 2, map: { style: 'open', arrows: 4, pits: 3 } },
      { name: 'Floating Farms', objective: hunt(7), knights: 1, villagers: 4, map: { style: 'islands', arrows: 2 } },
      { name: 'Gale Force', objective: castles(12), knights: 3, map: { style: 'pillars', arrows: 5, pits: 2 } },
      { name: 'Rainbow Bridge', objective: castles(12), chasers: 1, map: { style: 'islands', arrows: 3 } },
      { name: 'Tempest Rings', objective: castles(13), knights: 2, map: { style: 'ring', arrows: 4, pits: 2 } },
      { name: 'Sky Harbor', objective: hunt(8), knights: 2, villagers: 4, map: { style: 'open', arrows: 6, pits: 4 } },
      { name: 'Eye of the Storm', objective: castles(15), knights: 2, chasers: 1, map: { style: 'islands', arrows: 4 } },
      { name: 'The Storm Roc', objective: bossObj(5), knights: 1, map: { style: 'open', arrows: 3, pits: 2 }, boss: { name: 'the Storm Roc', hp: 5, speedMs: 620 }, powerups: ['rage', 'slow'], powerupEveryMs: 6500 },
    ],
    // ---------------- World 9: Neon Grid — lasers & time limits
    [
      { name: 'Power On', objective: castles(9), knights: 1, map: HAND.laserIntro, laser: { onMs: 1800, offMs: 1800 }, tip: 'Lasers hurt while lit. Cross when they blink off.' },
      { name: 'Beat the Clock', objective: castles(10), knights: 2, timeLimit: 60, tip: 'Timed! Clear it before the clock hits zero.' },
      { name: 'Scanlines', objective: castles(11), knights: 2, map: { style: 'open', lasers: 3 }, laser: { onMs: 1500, offMs: 2000 } },
      { name: 'Data Heist', objective: gems, knights: 2, map: { style: 'pillars', lasers: 2, gems: 8 }, laser: { onMs: 1500, offMs: 2000 }, timeLimit: 75 },
      { name: 'Firewall', objective: castles(12), knights: 2, chasers: 1, map: { style: 'rooms', lasers: 2 }, laser: { onMs: 1400, offMs: 1800 } },
      { name: 'Overclock', objective: castles(12), knights: 3, timeLimit: 60, speed: { start: 230, step: 10, min: 75 } },
      { name: 'Packet Storm', objective: hunt(8), knights: 2, villagers: 4, map: { style: 'notches', lasers: 3 }, laser: { onMs: 1300, offMs: 1700 }, timeLimit: 80 },
      { name: 'Glitch City', objective: castles(14), knights: 2, chasers: 1, map: { style: 'arms', lasers: 3, portals: 1 }, laser: { onMs: 1400, offMs: 1600 } },
      { name: 'Mainframe', objective: castles(15), knights: 3, map: { style: 'ring', lasers: 3 }, laser: { onMs: 1300, offMs: 1600 }, timeLimit: 85 },
      { name: 'The Glitch', objective: bossObj(5), knights: 2, map: { style: 'open', lasers: 2 }, laser: { onMs: 1500, offMs: 1800 }, boss: { name: 'the Glitch', hp: 5, speedMs: 600 }, powerups: ['rage', 'shield'], powerupEveryMs: 6500 },
    ],
    // ---------------- World 10: Clockwork Citadel — shrinking arena, gears, trackers
    [
      { name: 'Tick', objective: castles(10), knights: 1, map: HAND.gearIntro, tip: 'Conveyor gears carry you along.' },
      { name: 'Tock', objective: castles(10), knights: 2, shrink: { everyMs: 9000, minRadius: 4 }, tip: 'The arena shrinks over time. Stay inside!' },
      { name: 'Escapement', objective: castles(11), knights: 2, map: { style: 'pillars', arrows: 3 }, shrink: { everyMs: 10000, minRadius: 5 } },
      { name: 'Pendulum', objective: hunt(8), villagers: 4, chasers: 1, map: { style: 'open', arrows: 4 } },
      { name: 'Mainspring', objective: survive(50), knights: 2, chasers: 1, shrink: { everyMs: 8000, minRadius: 4 } },
      { name: 'Cog Rooms', objective: castles(13), chasers: 2, map: { style: 'rooms', arrows: 2 } },
      { name: 'Gear Train', objective: castles(13), knights: 2, map: { style: 'arms', arrows: 5 }, shrink: { everyMs: 9000, minRadius: 5 } },
      { name: 'Tourbillon', objective: survive(60), chasers: 2, shrink: { everyMs: 8000, minRadius: 4 }, map: { style: 'open', arrows: 3 } },
      { name: 'Grand Complication', objective: castles(16), knights: 3, chasers: 1, map: { style: 'zigzag', arrows: 4 }, shrink: { everyMs: 10000, minRadius: 5 } },
      { name: 'The Gear Titan', objective: bossObj(5), chasers: 1, shrink: { everyMs: 12000, minRadius: 5 }, boss: { name: 'the Gear Titan', hp: 5, speedMs: 580 }, powerups: ['rage', 'slow', 'shield'], powerupEveryMs: 6000 },
    ],
    // ---------------- World 11: Lunar Base — everything
    [
      { name: 'Touchdown', objective: castles(12), knights: 2, map: { style: 'pillars', portals: 1, ice: 2 } },
      { name: 'Crater Run', objective: castles(13), knights: 2, map: { style: 'open', pits: 4, arrows: 2 } },
      { name: 'Moon Rovers', objective: castles(12), guards: [BEATS.topLane, BEATS.bottomLane, BEATS.leftLane], knights: 1 },
      { name: 'Dark Side', objective: hunt(8), villagers: 4, ghosts: 2, fog: 5, map: { style: 'pillars' } },
      { name: 'Airlock', objective: gems, ghosts: 1, knights: 1, map: { style: 'vault', keys: 2, gems: 10 }, laser: { onMs: 1500, offMs: 1800 } },
      { name: 'Low Gravity', objective: castles(14), knights: 2, chasers: 1, map: { style: 'open', ice: 5, portals: 1 }, powerups: ['shield', 'slow'], powerupEveryMs: 9000 },
      { name: 'Reactor', objective: castles(14), knights: 3, map: { style: 'ring', lasers: 3 }, laser: { onMs: 1300, offMs: 1700 }, timeLimit: 90 },
      { name: 'Orbit', objective: survive(70), chasers: 2, guards: [BEATS.squareOuter], shrink: { everyMs: 11000, minRadius: 5 }, powerups: ['shield', 'slow'], powerupEveryMs: 9000 },
      { name: 'Eclipse', objective: castles(18), knights: 3, chasers: 1, fog: 5, map: { style: 'arms', portals: 2, arrows: 2 }, powerups: ['speed', 'magnet', 'shield'], powerupEveryMs: 8000 },
      { name: 'The Hunter King', objective: bossObj(6), knights: 2, chasers: 1, map: HAND.kingArena, laser: { onMs: 1500, offMs: 2000 }, boss: { name: 'the Hunter King', hp: 6, speedMs: 560 }, powerups: ['rage', 'shield', 'slow'], powerupEveryMs: 6000, tip: 'The final hunt. Breathe fire and take the Baron\'s crown!' },
    ],
  ];
}

// ------------------------------------------------------------------ scoring bounds

function baseScore(l: RawLevel): number {
  const o = l.objective;
  const gemCount = (l.map ?? []).join('').split('g').length - 1;
  switch (o.type) {
    case 'castles': return o.count * 100;
    case 'hunt': return o.count * 150 + o.count * 50;
    case 'gems': return gemCount * 60 + gemCount * 50;
    case 'survive': return Math.round((o.seconds / 5) * 100);
    case 'boss': return o.hp * 500 + o.hp * 200;
  }
}

const STAR_MULT: Record<Objective['type'], [number, number]> = {
  castles: [3.0, 4.6],
  hunt: [1.7, 2.6],
  gems: [2.2, 3.3],
  boss: [1.1, 1.45],
  survive: [1.6, 3.0],
};

function roundTo(n: number, step: number): number {
  return Math.round(n / step) * step;
}

/** A level before its star thresholds and score limits are worked out. */
export type RawLevel = Omit<LevelDef, 'stars' | 'maxScore' | 'minTimeMs'>;

/** Adds the star thresholds and the bounds the server checks results against. */
export function completeLevel(def: RawLevel): LevelDef {
  const base = baseScore(def);
  // Multipliers calibrated against the bot (tests/unit/calib.test.ts): a steady player earns two stars,
  // three stars needs combos, power-ups and few hits.
  const [m2, m3] = STAR_MULT[def.objective.type];
  const stars: [number, number] = [roundTo(base * m2, 50), roundTo(base * m3, 50)];
  const maxScore = (base + 60 * 100) * 5 * 1.5 + 3 * 200 + (def.timeLimit ?? 0) * 10 + 20000;
  const minItems = def.objective.type === 'castles' ? def.objective.count : def.objective.type === 'hunt' ? def.objective.count : 1;
  const minTimeMs = def.objective.type === 'survive' ? def.objective.seconds * 1000 : Math.round(minItems * 2 * def.speed.min * 0.6);
  return { ...def, stars, maxScore: Math.round(maxScore), minTimeMs };
}

// ------------------------------------------------------------------ build

function build(): LevelDef[] {
  const out: LevelDef[] = [];
  const specs = worldSpecs();
  specs.forEach((list, wi) => {
    const world = WORLDS[wi] as WorldDef;
    list.forEach((spec, li) => {
      const id = out.length + 1;
      const seed = id * 7919 + 13;
      const original = id <= 5;
      let map: string[] | undefined;
      if (Array.isArray(spec.map)) map = spec.map;
      else if (spec.map) map = generateMap(seed, spec.map);
      if (spec.guards?.length) {
        // guard beats are always walkable
        const rows = (map ?? Array.from({ length: 17 }, () => '.'.repeat(17))).map((r) => r.split(''));
        for (const route of spec.guards) {
          for (let i = 0; i < route.length; i++) {
            const a = route[i] as Vec;
            const b = route[i + 1] ?? a;
            let { x, z } = a;
            for (;;) {
              (rows[z + 8] as string[])[x + 8] = '.';
              if (x === b.x && z === b.z) break;
              if (x !== b.x) x += Math.sign(b.x - x);
              else z += Math.sign(b.z - z);
            }
          }
        }
        map = rows.map((r) => r.join(''));
      }
      const w = wi; // 0-based world
      const speed = spec.speed ?? (original
        ? { start: 300, step: 12, min: 80 }
        : { start: Math.max(190, 300 - w * 9 - li * 2), step: 12, min: 80 });
      const enemyMoveMs = spec.enemyMoveMs ?? (original ? 1400 : Math.max(850, 1400 - w * 45 - li * 8));
      const bossLevel = spec.objective.type === 'boss';
      const def: RawLevel = {
        id, world: world.id, index: li + 1,
        name: spec.name,
        theme: spec.theme ?? world.theme,
        icon: spec.icon ?? (bossLevel ? '👑' : world.icon),
        objective: spec.objective,
        map,
        knights: spec.knights ?? 0,
        villagers: spec.villagers ?? 0,
        ghosts: spec.ghosts ?? 0,
        chasers: spec.chasers ?? 0,
        guards: spec.guards ?? [],
        boss: spec.boss,
        speed,
        enemyMoveMs,
        timeLimit: spec.timeLimit,
        powerups: spec.powerups ?? [],
        powerupEveryMs: spec.powerupEveryMs ?? 10000,
        shrink: spec.shrink,
        fog: spec.fog,
        laser: spec.laser,
        tip: spec.tip,
        boss_level: bossLevel,
        seed,
      };
      out.push(completeLevel(def));
    });
  });
  return out;
}

export const LEVELS: LevelDef[] = build();
export const levelById = (id: number): LevelDef | undefined => LEVELS[id - 1];
export const levelsOfWorld = (world: number): LevelDef[] => LEVELS.filter((l) => l.world === world);
