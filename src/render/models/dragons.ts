/** The six dragons of the shop: colours sampled from their concept sheets, and where their parts sit. */
import type { EyePaint, SculptColors } from './sculpt.ts';
import type { Look } from './looks.ts';
import type { KinName } from './kin/index.ts';

type V3 = [number, number, number];
export interface DragonSpec {
  head: string;
  /** the sculpt file of the body block, when it is not Crimson's */
  block?: string;
  /** the head; and the body, when its shades differ */
  clay: SculptColors;
  body?: SculptColors;
  horn: SculptColors;
  plate: SculptColors;
  bone: SculptColors;
  web: SculptColors;
  /** lines drawn on the softer head: lash (top), lips (under), nostrils (cavity), brow dashes (accent) */
  ink?: SculptColors;
  eye: EyePaint;
  eyeAt: { p: V3; r: V3; yaw: number };
  breath: string[];
  /** ice horns, crest, plates and spike, and frosted webs */
  ice?: boolean;
  /** feather wings, crest, ear fans and tail plume instead of the bat's: quill, middle and tip colours */
  feathers?: [string, string, string];
  /** the head's own leaves, when they differ from the wings' */
  crest?: [string, string, string];
  /** a relative of the Phoenix with horns and dressing of its own (kin/) */
  kin?: KinName;
  /** wing arm colours, root and tip */
  arm?: [string, string];
  particles?: Look['particles'];
}
export const CRIMSON: DragonSpec = {
  head: 'crimson-head',
  clay: { top: '#bb4d43', under: '#63272a', cavity: '#3a0b0c' },
  horn: { top: '#7a4f2e', under: '#ad4530', cavity: '#3d1d12', accent: '#80542e' },
  plate: { top: '#a87a45', under: '#a87a45', cavity: '#5a3d1e' },
  bone: { top: '#c9a07e', under: '#c05545', cavity: '#7c5a44' },
  web: { top: '#7c2420', under: '#7c2420', cavity: '#4a1212' },
  eye: { ball: ['#ffd47c', '#bd6a28'], iris: ['#dc7a1c', '#8f4010'], rim: '#4a1a08', pupil: '#1d0703', iris2: { at: [0.395, 0.0], r: [0.385, 0.62] } },
  eyeAt: { p: [0.3355, 0.088, -0.288], r: [0.24, 0.205, 0.12], yaw: -0.715 },
  breath: ['#fff6b8', '#ffc233', '#ff7a1a', '#d8361a', '#6b2a1a'],
};
/** docs/concepts/12-skin-glacier-sheet.webp: the same sculpt in white clay and ice. */
export const GLACIER: DragonSpec = {
  ...CRIMSON,
  clay: { top: '#e9ecf6', under: '#a6c2e6', cavity: '#3c4a66' },
  bone: { top: '#e3e7f3', under: '#e3e7f3', cavity: '#a9bddd', accent: '#b4d4f6' },
  web: { top: '#ffffff', under: '#ffffff', cavity: '#8fb0e0' },
  eye: { ball: ['#f4f8ff', '#a9c2e6'], iris: ['#4fb6ff', '#1453b8'], rim: '#0b2c6b', pupil: '#061433', iris2: { at: [0.395, 0.0], r: [0.385, 0.62] } },
  breath: ['#ffffff', '#dff2ff', '#9fd4ff', '#5f9fe6'],
  ice: true,
  particles: 'snow',
};
/** docs/concepts/03-phoenix.webp, and the shop cards for the three that share its build. */
export const PHOENIX: DragonSpec = {
  ...CRIMSON,
  head: 'phoenix-head',
  block: 'phoenix-body',
  clay: { top: '#ec7419', under: '#f4b452', cavity: '#8a3a10', accent: '#ffb974' },
  body: { top: '#c83c15', under: '#f5b845', cavity: '#ff9c22' },
  ink: { top: '#2b0d06', under: '#6e2410', cavity: '#b3480f', accent: '#c04214' },
  eye: { ball: ['#e0d2bc', '#a8825f'], iris: ['#ea8812', '#c2480a'], rim: '#3a1005', pupil: '#1a0703', size: 0.19, look: [0.072, 0.015] },
  eyeAt: { p: [0.29, 0.1, -0.225], r: [0.195, 0.235, 0.1], yaw: -0.55 },
  feathers: ['#d03a1c', '#ec6a14', '#f8ae0c'],
  crest: ['#c43010', '#ee6a10', '#ffdc46'],
  arm: ['#e05a20', '#cc3c26'],
  breath: ['#fff7c2', '#ffd04a', '#ff8a1a', '#ff4d1a', '#a82c10'],
  particles: 'embers',
};
export const SHADOW: DragonSpec = {
  ...PHOENIX,
  clay: { top: '#35323d', under: '#35323d', cavity: '#121016' },
  ink: { top: '#121016', under: '#121016', cavity: '#121016', accent: '#121016' },
  crest: undefined,
  body: { top: '#34313c', under: '#8a35c8', cavity: '#15121a' },
  horn: { top: '#3a3641', under: '#2c2933', cavity: '#121016', accent: '#4a4553' },
  eye: { ball: ['#f3e2ff', '#b98ad0'], iris: ['#ff5fe0', '#8a1fae'], rim: '#3a0850', pupil: '#16041f', size: 0.36 },
  feathers: ['#2c2935', '#7a2fc0', '#d68aff'],
  arm: ['#33303b', '#211e28'],
  breath: ['#ffffff', '#e6b0ff', '#a04ff0', '#5a1fa0'],
  kin: 'shadow',
  particles: 'wisps',
};
export const SAKURA: DragonSpec = {
  ...PHOENIX,
  clay: { top: '#f3a3bd', under: '#fbe9e6', cavity: '#7a2c44' },
  ink: { top: '#3a1020', under: '#7a2c44', cavity: '#b04a66', accent: '#a82848' },
  crest: undefined,
  body: { top: '#e27aa0', under: '#f6e6e4', cavity: '#9a4464' },
  horn: { top: '#eda4b4', under: '#e58fa6', cavity: '#b8607a', accent: '#d9788f' },
  feathers: ['#e0709a', '#f29ab8', '#ffd9e4'],
  arm: ['#e688a8', '#d4608a'],
  breath: ['#ffffff', '#ffe0ea', '#ff9fc0', '#e0608f'],
  kin: 'sakura',
  particles: 'petals',
};
export const JADE: DragonSpec = {
  ...PHOENIX,
  head: 'jade-head',
  block: 'jade-body',
  clay: { top: '#17a875', under: '#c4bc60', cavity: '#0b4a34', accent: '#5fedb8' },
  ink: { top: '#07120c', under: '#ffe25a', cavity: '#16170a', accent: '#cfae3e' },
  crest: ['#0a7a56', '#12b98a', '#4fe6b6'],
  body: { top: '#00824f', under: '#78dd94', cavity: '#9c8a3c' },
  horn: { top: '#d09a3e', under: '#c08a32', cavity: '#7a5218', accent: '#e6b85a' },
  eye: { ball: ['#c9f2d4', '#5fae8c'], iris: ['#e8864a', '#7a2c10'], rim: '#2a0b04', pupil: '#0a0302', size: 0.2, pupilSize: 0.68, shade: [0.66, 0.95], glint: '#ffe9c4', look: [0.06, 0.012] },
  feathers: ['#0e6a42', '#45a354', '#a4e090'],
  arm: ['#0c6e4a', '#9c9440'],
  breath: ['#ffffff', '#e8ffb0', '#7fdc7a', '#2a9a68'],
  kin: 'jade',
  particles: 'leaves',
};
export const DRAGONS: Record<string, DragonSpec> = { x_dragon: CRIMSON, x_glacier: GLACIER, x_phoenix: PHOENIX, x_shadow: SHADOW, x_sakura: SAKURA, x_jade: JADE };
