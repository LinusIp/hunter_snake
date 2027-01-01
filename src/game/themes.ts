import type { ThemeId } from './types.ts';

export type PropKind =
  | 'tree' | 'cactus' | 'palm' | 'coral' | 'crystal' | 'building' | 'candy' | 'tomb' | 'cloud' | 'neon' | 'gear' | 'rock' | 'pine';
export type CastleStyle = 'classic' | 'gothic' | 'arabian' | 'ice' | 'volcanic';
export type Landmark = 'windmill' | 'lighthouse' | 'tower' | 'none';

export interface Weather {
  count: number; color: string; size: number; speed: number; sway: number; glow: boolean; windX: number; windZ: number; rise?: boolean;
}

export interface Theme {
  id: ThemeId;
  name: string;
  sky: string; ground: string; grid: string;
  ambientIntensity: number; lightColor: string;
  sunColor: string; sunPosition: [number, number, number];
  fogColor: string; fogNear: number; fogFar: number;
  treeColor: string; hillColor: string;
  prop: PropKind;
  landmark: Landmark;
  windmillColor: string; windmillPos: [number, number, number];
  isNight: boolean;
  castleStyle: CastleStyle;
  castleBase: string; castleRoof: string; castleAccent: string;
  humanBody: string; humanHead: string; humanAccent: string;
  wall: string; wallTop: string;
  weather: Weather[];
  /** Extra point light colour for dark themes. */
  glow?: string;
}

// The first five are the original realms, kept exactly as they were designed.
export const THEMES: Record<ThemeId, Theme> = {
  VALLEY: {
    id: 'VALLEY', name: 'Green Valley',
    sky: '#f97316', ground: '#bef264', grid: '#a3e635',
    ambientIntensity: 0.9, lightColor: '#ffffff', sunColor: '#ffffff', sunPosition: [-40, 15, -40],
    fogColor: '#fed7aa', fogNear: 15, fogFar: 70, treeColor: '#15803d', hillColor: '#84cc16', prop: 'tree',
    landmark: 'windmill', windmillColor: '#78350f', windmillPos: [15, 0, -5], isNight: false,
    castleStyle: 'classic', castleBase: '#7c3aed', castleRoof: '#fb7185', castleAccent: '#fbbf24',
    humanBody: '#92400e', humanHead: '#fed7aa', humanAccent: '#dc2626',
    wall: '#78716c', wallTop: '#4d7c0f',
    weather: [{ count: 150, color: '#84cc16', size: 0.25, speed: 1.5, sway: 1.8, glow: false, windX: 0.5, windZ: 0.5 }],
  },
  NIGHT: {
    id: 'NIGHT', name: 'Midnight Realm',
    sky: '#2e1065', ground: '#3b0764', grid: '#581c87',
    ambientIntensity: 0.4, lightColor: '#c4b5fd', sunColor: '#f8fafc', sunPosition: [40, 20, -40],
    fogColor: '#2e1065', fogNear: 10, fogFar: 60, treeColor: '#7c3aed', hillColor: '#4c1d95', prop: 'tree',
    landmark: 'windmill', windmillColor: '#4338ca', windmillPos: [-15, 0, -5], isNight: true,
    castleStyle: 'gothic', castleBase: '#1e293b', castleRoof: '#7c3aed', castleAccent: '#c4b5fd',
    humanBody: '#1e1b4b', humanHead: '#c4b5fd', humanAccent: '#a855f7',
    wall: '#312e81', wallTop: '#6d28d9', glow: '#8b5cf6',
    weather: [{ count: 120, color: '#c4b5fd', size: 0.12, speed: -0.6, sway: 1.2, glow: true, windX: 0.2, windZ: 0, rise: true }],
  },
  DESERT: {
    id: 'DESERT', name: 'Desert Sands',
    sky: '#fde68a', ground: '#fbbf24', grid: '#f59e0b',
    ambientIntensity: 1.0, lightColor: '#ffffff', sunColor: '#fb923c', sunPosition: [-40, 10, -40],
    fogColor: '#fef3c7', fogNear: 15, fogFar: 70, treeColor: '#84cc16', hillColor: '#d97706', prop: 'cactus',
    landmark: 'windmill', windmillColor: '#78350f', windmillPos: [15, 0, -5], isNight: false,
    castleStyle: 'arabian', castleBase: '#b45309', castleRoof: '#dc2626', castleAccent: '#fde68a',
    humanBody: '#92400e', humanHead: '#fde68a', humanAccent: '#b91c1c',
    wall: '#b45309', wallTop: '#fcd34d',
    weather: [{ count: 600, color: '#fbbf24', size: 0.08, speed: 4.0, sway: 0.5, glow: true, windX: 2.0, windZ: 0.5 }],
  },
  FROZEN: {
    id: 'FROZEN', name: 'Frozen Tundra',
    sky: '#cffafe', ground: '#f0f9ff', grid: '#bae6fd',
    ambientIntensity: 1.0, lightColor: '#ffffff', sunColor: '#ffffff', sunPosition: [40, 15, -40],
    fogColor: '#e0f2fe', fogNear: 15, fogFar: 70, treeColor: '#0c4a6e', hillColor: '#e0f2fe', prop: 'pine',
    landmark: 'windmill', windmillColor: '#0369a1', windmillPos: [-15, 0, -5], isNight: false,
    castleStyle: 'ice', castleBase: '#0c4a6e', castleRoof: '#7dd3fc', castleAccent: '#ffffff',
    humanBody: '#1e40af', humanHead: '#dbeafe', humanAccent: '#0c4a6e',
    wall: '#7dd3fc', wallTop: '#f0f9ff',
    weather: [{ count: 1000, color: '#ffffff', size: 0.12, speed: 2.5, sway: 0.8, glow: true, windX: 0.5, windZ: 0 }],
  },
  VOLCANO: {
    id: 'VOLCANO', name: 'Volcano Core',
    sky: '#7f1d1d', ground: '#451a03', grid: '#7c2d12',
    ambientIntensity: 0.7, lightColor: '#fb923c', sunColor: '#ef4444', sunPosition: [0, 8, -40],
    fogColor: '#450a0a', fogNear: 10, fogFar: 60, treeColor: '#1c1917', hillColor: '#7c2d12', prop: 'rock',
    landmark: 'windmill', windmillColor: '#1c1917', windmillPos: [15, 0, -5], isNight: true,
    castleStyle: 'volcanic', castleBase: '#1c1917', castleRoof: '#dc2626', castleAccent: '#fb923c',
    humanBody: '#450a0a', humanHead: '#fb923c', humanAccent: '#000000',
    wall: '#292524', wallTop: '#ea580c', glow: '#ef4444',
    weather: [
      { count: 400, color: '#4b5563', size: 0.12, speed: 3.0, sway: 0.2, glow: false, windX: 1.0, windZ: 0 },
      { count: 100, color: '#fb923c', size: 0.15, speed: 1.2, sway: 0.6, glow: true, windX: 1.0, windZ: 0 },
    ],
  },
  // ---- new biomes
  JUNGLE: {
    id: 'JUNGLE', name: 'Emerald Jungle',
    sky: '#14532d', ground: '#166534', grid: '#22c55e',
    ambientIntensity: 0.75, lightColor: '#dcfce7', sunColor: '#fef9c3', sunPosition: [-30, 25, -40],
    fogColor: '#1a4d2e', fogNear: 14, fogFar: 55, treeColor: '#15803d', hillColor: '#166534', prop: 'palm',
    landmark: 'tower', windmillColor: '#57534e', windmillPos: [14, 0, -8], isNight: false,
    castleStyle: 'classic', castleBase: '#a16207', castleRoof: '#16a34a', castleAccent: '#facc15',
    humanBody: '#3f6212', humanHead: '#fcd9b6', humanAccent: '#ca8a04',
    wall: '#57534e', wallTop: '#4ade80',
    weather: [{ count: 160, color: '#86efac', size: 0.22, speed: 1.0, sway: 2.2, glow: false, windX: 0.3, windZ: 0.2 }],
  },
  REEF: {
    id: 'REEF', name: 'Sunken Reef',
    sky: '#0c4a6e', ground: '#fde68a', grid: '#38bdf8',
    ambientIntensity: 0.8, lightColor: '#bae6fd', sunColor: '#e0f2fe', sunPosition: [0, 40, -30],
    fogColor: '#075985', fogNear: 12, fogFar: 50, treeColor: '#f472b6', hillColor: '#0e7490', prop: 'coral',
    landmark: 'lighthouse', windmillColor: '#f8fafc', windmillPos: [-15, 0, -6], isNight: false,
    castleStyle: 'arabian', castleBase: '#0891b2', castleRoof: '#f472b6', castleAccent: '#fef08a',
    humanBody: '#0e7490', humanHead: '#fed7aa', humanAccent: '#f97316',
    wall: '#0f766e', wallTop: '#fb7185',
    weather: [{ count: 260, color: '#e0f2fe', size: 0.14, speed: -1.2, sway: 0.6, glow: true, windX: 0, windZ: 0, rise: true }],
  },
  CRYSTAL: {
    id: 'CRYSTAL', name: 'Crystal Caverns',
    sky: '#1e1b4b', ground: '#312e81', grid: '#a5b4fc',
    ambientIntensity: 0.55, lightColor: '#e0e7ff', sunColor: '#a5f3fc', sunPosition: [30, 20, -40],
    fogColor: '#1e1b4b', fogNear: 12, fogFar: 50, treeColor: '#67e8f9', hillColor: '#3730a3', prop: 'crystal',
    landmark: 'none', windmillColor: '#fff', windmillPos: [0, 0, 0], isNight: true,
    castleStyle: 'ice', castleBase: '#4338ca', castleRoof: '#67e8f9', castleAccent: '#f0abfc',
    humanBody: '#3730a3', humanHead: '#e0e7ff', humanAccent: '#22d3ee',
    wall: '#4c1d95', wallTop: '#a78bfa', glow: '#22d3ee',
    weather: [{ count: 200, color: '#a5f3fc', size: 0.1, speed: 0.4, sway: 0.8, glow: true, windX: 0, windZ: 0 }],
  },
  CITY: {
    id: 'CITY', name: 'Metro City',
    sky: '#93c5fd', ground: '#475569', grid: '#94a3b8',
    ambientIntensity: 0.9, lightColor: '#ffffff', sunColor: '#fef3c7', sunPosition: [-40, 30, -40],
    fogColor: '#cbd5e1', fogNear: 18, fogFar: 70, treeColor: '#64748b', hillColor: '#334155', prop: 'building',
    landmark: 'tower', windmillColor: '#1e293b', windmillPos: [15, 0, -10], isNight: false,
    castleStyle: 'classic', castleBase: '#dc2626', castleRoof: '#1e293b', castleAccent: '#fde047',
    humanBody: '#1e3a8a', humanHead: '#fcd9b6', humanAccent: '#0f172a',
    wall: '#334155', wallTop: '#facc15',
    weather: [{ count: 500, color: '#bfdbfe', size: 0.06, speed: 9.0, sway: 0.1, glow: false, windX: 0.6, windZ: 0 }],
  },
  CANDY: {
    id: 'CANDY', name: 'Candy Kingdom',
    sky: '#fbcfe8', ground: '#fdf2f8', grid: '#f9a8d4',
    ambientIntensity: 1.0, lightColor: '#ffffff', sunColor: '#fef08a', sunPosition: [-40, 25, -40],
    fogColor: '#fce7f3', fogNear: 16, fogFar: 70, treeColor: '#f472b6', hillColor: '#c4b5fd', prop: 'candy',
    landmark: 'windmill', windmillColor: '#f472b6', windmillPos: [15, 0, -5], isNight: false,
    castleStyle: 'classic', castleBase: '#f9a8d4', castleRoof: '#a78bfa', castleAccent: '#fde047',
    humanBody: '#db2777', humanHead: '#fed7aa', humanAccent: '#7c3aed',
    wall: '#f472b6', wallTop: '#ffffff',
    weather: [{ count: 220, color: '#f0abfc', size: 0.18, speed: 1.2, sway: 1.5, glow: true, windX: 0.3, windZ: 0.3 }],
  },
  HAUNTED: {
    id: 'HAUNTED', name: 'Haunted Hollow',
    sky: '#0f172a', ground: '#1c1917', grid: '#3f3f46',
    ambientIntensity: 0.35, lightColor: '#a7f3d0', sunColor: '#d9f99d', sunPosition: [35, 25, -40],
    fogColor: '#111827', fogNear: 8, fogFar: 40, treeColor: '#27272a', hillColor: '#1f2937', prop: 'tomb',
    landmark: 'tower', windmillColor: '#27272a', windmillPos: [-14, 0, -9], isNight: true,
    castleStyle: 'gothic', castleBase: '#27272a', castleRoof: '#4d7c0f', castleAccent: '#a3e635',
    humanBody: '#3f3f46', humanHead: '#d6d3d1', humanAccent: '#65a30d',
    wall: '#44403c', wallTop: '#65a30d', glow: '#84cc16',
    weather: [{ count: 140, color: '#bef264', size: 0.12, speed: -0.5, sway: 1.5, glow: true, windX: 0.1, windZ: 0, rise: true }],
  },
  SKY: {
    id: 'SKY', name: 'Sky Islands',
    sky: '#7dd3fc', ground: '#e0f2fe', grid: '#86efac',
    ambientIntensity: 1.0, lightColor: '#ffffff', sunColor: '#fffbeb', sunPosition: [-40, 35, -40],
    fogColor: '#bae6fd', fogNear: 18, fogFar: 80, treeColor: '#22c55e', hillColor: '#f8fafc', prop: 'cloud',
    landmark: 'windmill', windmillColor: '#f8fafc', windmillPos: [14, 0, -7], isNight: false,
    castleStyle: 'classic', castleBase: '#f8fafc', castleRoof: '#38bdf8', castleAccent: '#fbbf24',
    humanBody: '#0369a1', humanHead: '#fed7aa', humanAccent: '#f8fafc',
    wall: '#a8a29e', wallTop: '#4ade80',
    weather: [{ count: 120, color: '#ffffff', size: 0.3, speed: 0.3, sway: 0.5, glow: false, windX: 2.5, windZ: 0 }],
  },
  NEON: {
    id: 'NEON', name: 'Neon Grid',
    sky: '#020617', ground: '#0f0a1e', grid: '#1e1b4b',
    ambientIntensity: 0.45, lightColor: '#f0abfc', sunColor: '#f472b6', sunPosition: [0, 12, -45],
    fogColor: '#1e0a3c', fogNear: 14, fogFar: 60, treeColor: '#22d3ee', hillColor: '#1e1b4b', prop: 'neon',
    landmark: 'tower', windmillColor: '#0f172a', windmillPos: [15, 0, -8], isNight: true,
    castleStyle: 'gothic', castleBase: '#0f172a', castleRoof: '#22d3ee', castleAccent: '#f472b6',
    humanBody: '#1e1b4b', humanHead: '#67e8f9', humanAccent: '#f0abfc',
    wall: '#1e1b4b', wallTop: '#22d3ee', glow: '#d946ef',
    weather: [{ count: 180, color: '#22d3ee', size: 0.08, speed: 3, sway: 0, glow: true, windX: 0, windZ: 0 }],
  },
  CLOCKWORK: {
    id: 'CLOCKWORK', name: 'Clockwork Citadel',
    sky: '#451a03', ground: '#78350f', grid: '#b45309',
    ambientIntensity: 0.75, lightColor: '#fde68a', sunColor: '#fbbf24', sunPosition: [-35, 20, -40],
    fogColor: '#5b2e0a', fogNear: 14, fogFar: 55, treeColor: '#a16207', hillColor: '#713f12', prop: 'gear',
    landmark: 'tower', windmillColor: '#a16207', windmillPos: [14, 0, -8], isNight: false,
    castleStyle: 'volcanic', castleBase: '#713f12', castleRoof: '#ca8a04', castleAccent: '#fef08a',
    humanBody: '#44403c', humanHead: '#fde68a', humanAccent: '#ca8a04',
    wall: '#57534e', wallTop: '#d97706',
    weather: [{ count: 120, color: '#fbbf24', size: 0.1, speed: -0.8, sway: 1, glow: true, windX: 0.4, windZ: 0, rise: true }],
  },
  MOON: {
    id: 'MOON', name: 'Lunar Base',
    sky: '#000000', ground: '#52525b', grid: '#a1a1aa',
    ambientIntensity: 0.55, lightColor: '#e4e4e7', sunColor: '#60a5fa', sunPosition: [35, 18, -45],
    fogColor: '#09090b', fogNear: 18, fogFar: 70, treeColor: '#71717a', hillColor: '#3f3f46', prop: 'rock',
    landmark: 'tower', windmillColor: '#d4d4d8', windmillPos: [-14, 0, -8], isNight: true,
    castleStyle: 'ice', castleBase: '#3f3f46', castleRoof: '#60a5fa', castleAccent: '#f8fafc',
    humanBody: '#e4e4e7', humanHead: '#93c5fd', humanAccent: '#ef4444',
    wall: '#3f3f46', wallTop: '#60a5fa', glow: '#60a5fa',
    weather: [{ count: 80, color: '#e4e4e7', size: 0.08, speed: 0.2, sway: 0.3, glow: true, windX: 0, windZ: 0 }],
  },
};
