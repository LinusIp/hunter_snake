/** The six dragons of the shop: colours sampled from their concept sheets, and where their parts sit. */
import type { EyePaint, SculptColors } from './sculpt.ts';

type V3 = [number, number, number];
export interface DragonSpec {
  head: string;
  clay: SculptColors;
  horn: SculptColors;
  plate: SculptColors;
  bone: SculptColors;
  web: SculptColors;
  eye: EyePaint;
  eyeAt: { p: V3; r: V3; yaw: number };
  breath: string[];
}
export const CRIMSON: DragonSpec = {
  head: 'crimson-head',
  clay: { top: '#c04c40', under: '#63272a', cavity: '#3a0b0c' },
  horn: { top: '#7d5435', under: '#9c4230', cavity: '#3d2417', accent: '#9a7146' },
  plate: { top: '#a87a45', under: '#a87a45', cavity: '#5a3d1e' },
  bone: { top: '#c9a07e', under: '#c05545', cavity: '#7c5a44' },
  web: { top: '#7c2420', under: '#7c2420', cavity: '#4a1212' },
  eye: { ball: ['#ffd98a', '#d88a2c'], iris: ['#f2921c', '#a9480c'], rim: '#5e2206', pupil: '#1d0903', slit: true, size: 0.245 },
  eyeAt: { p: [0.36, 0.09, -0.275], r: [0.165, 0.18, 0.165], yaw: -0.1 },
  breath: ['#fff6b8', '#ffc233', '#ff7a1a', '#d8361a', '#6b2a1a'],
};
export const DRAGONS: Record<string, DragonSpec> = { x_dragon: CRIMSON };
