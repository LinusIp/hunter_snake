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
  /** the tail's arrowhead, when it is redder than the plates */
  spike?: SculptColors;
  bone: SculptColors;
  web: SculptColors;
  /** lines drawn on the softer head: lash (top), lips (under), nostrils (cavity), brow dashes (accent) */
  ink?: SculptColors;
  eye: EyePaint;
  eyeAt: { p: V3; r: V3; yaw: number };
  /** the closed eyelid above and below, when it is not the head's own colour (lids.ts) */
  lid?: [string, string];
  breath: string[];
  /** ice horns, crest, plates and spike, and frosted webs */
  ice?: boolean;
  /** feather wings, crest, ear fans and tail plume instead of the bat's: quill, middle and tip colours */
  feathers?: [string, string, string];
  /** the head's own leaves, when they differ from the wings' */
  crest?: [string, string, string];
  /** a relative of the Phoenix with horns and dressing of its own (kin/) */
  kin?: KinName;
  /** warm light bounced into the feathered head's shade (0.26) */
  glow?: number;
  /** wing arm colours, root and tip */
  arm?: [string, string];
  particles?: Look['particles'];
}
export const CRIMSON: DragonSpec = {
  head: 'crimson-head',
  /** `accent` is the lash */
  clay: { top: '#b8524a', under: '#5a3132', cavity: '#2e0d0c', accent: '#562e28' },
  horn: { top: '#8c6245', under: '#b0503a', cavity: '#3d1d12', accent: '#d08c5c' },
  plate: { top: '#a98254', under: '#a98254', cavity: '#5a3d1e', accent: '#d8b27a' },
  spike: { top: '#b4684c', under: '#b4684c', cavity: '#5a3d1e' },
  bone: { top: '#c0997c', under: '#bb5850', cavity: '#7c5a44' },
  web: { top: '#702b2b', under: '#702b2b', cavity: '#3e0f10' },
  eye: { ball: ['#ffd884', '#d6984a'], iris: ['#d5742c', '#a64e1c'], rim: '#471a0a', pupil: '#220b06', iris2: { at: [0.36, 0.0], r: [0.37, 0.62] } },
  eyeAt: { p: [0.3355, 0.088, -0.288], r: [0.24, 0.205, 0.12], yaw: -0.715 },
  breath: ['#fff6b8', '#ffc233', '#ff7a1a', '#d8361a', '#6b2a1a'],
};
/** docs/concepts/12-skin-glacier-sheet.webp: the same sculpt in white clay and ice. */
export const GLACIER: DragonSpec = {
  ...CRIMSON,
  clay: { top: '#e9ecf6', under: '#9ebbe0', cavity: '#1d2740', accent: '#3c4056' },
  bone: { top: '#e3e7f3', under: '#e3e7f3', cavity: '#c6d0e2', accent: '#b4d4f6' },
  web: { top: '#ffffff', under: '#ffffff', cavity: '#8fb0e0' },
  eye: { ball: ['#e6f3ff', '#9cc4ee'], iris: ['#52caff', '#1472dc'], rim: '#0b2c6b', pupil: '#03102e', shine: '255,255,255', glow: 0.62, iris2: { at: [0.36, 0.0], r: [0.37, 0.62] } },
  lid: ['#dbe2f4', '#e6ebf8'],
  breath: ['#ffffff', '#dff2ff', '#9fd4ff', '#5f9fe6'],
  ice: true,
  particles: 'snow',
};
/** docs/concepts/03-phoenix.webp, and the shop cards for the three that share its build. */
export const PHOENIX: DragonSpec = {
  ...CRIMSON,
  head: 'phoenix-head',
  block: 'phoenix-pillows',
  clay: { top: '#ec7419', under: '#e9ac4a', cavity: '#8a3a10', accent: '#ffb974' },
  body: { top: '#c83c15', under: '#f5b845', cavity: '#ff9c22' },
  ink: { top: '#2b0d06', under: '#6e2410', cavity: '#b3480f', accent: '#c04214' },
  eye: { ball: ['#dbc9b0', '#a07a58'], iris: ['#ea8812', '#c2480a'], rim: '#3a1005', pupil: '#1a0703', size: 0.181, look: [0.066, 0.012] },
  eyeAt: { p: [0.275, 0.095, -0.228], r: [0.19, 0.234, 0.1], yaw: -0.59 },
  lid: ['#e0601c', '#f3a63c'], // as painted
  feathers: ['#d03a1c', '#ec6a14', '#f8ae0c'],
  crest: ['#cf3518', '#f4721e', '#ffde52'],
  arm: ['#e05a20', '#cc3c26'],
  breath: ['#fff7c2', '#ffd04a', '#ff8a1a', '#ff4d1a', '#a82c10'],
  particles: 'embers',
};
export const SHADOW: DragonSpec = {
  ...PHOENIX,
  head: 'shadow-head',
  block: 'shadow-body',
  clay: { top: '#403f54', under: '#4d2070', cavity: '#14121b', accent: '#9193ae' },
  body: { top: '#332f4e', under: '#a63ff3', cavity: '#9a58ff' },
  ink: { top: '#0b090f', under: '#1a0c24', cavity: '#0b090f' },
  horn: { top: '#3a3641', under: '#2c2933', cavity: '#121016', accent: '#4a4553' },
  eye: { ball: ['#dc9cf0', '#9050c4'], iris: ['#f23cb4', '#6a0a5a'], rim: '#1e0320', pupil: '#0a0309', size: 0.205, look: [0.115, 0.03],
    plain: { look2: [0.145, 0.03], glints: [[[-0.4, 0.3, 0.2, 0.217, '#fff4fb', 0.35], [0.48, 0.1, 0.19, 0.206, '#fff4fb', 0.35]], [[-0.46, 0.22, 0.2, 0.217, '#fff4fb', -0.35]]] } },
  eyeAt: { p: [0.29, 0.1, -0.225], r: [0.182, 0.225, 0.1], yaw: -0.55 },
  lid: ['#403f54', '#4b4863'],
  feathers: ['#38294f', '#7c26ea', '#c44ff8'],
  arm: ['#332b47', '#2e2742'],
  breath: ['#ffffff', '#e6b0ff', '#a04ff0', '#5a1fa0'],
  kin: 'shadow',
  particles: 'wisps',
};
export const SAKURA: DragonSpec = {
  ...PHOENIX,
  head: 'sakura-head',
  block: 'sakura-body',
  clay: { top: '#ffbcd9', under: '#fbebec', cavity: '#d4286a', accent: '#ffeaf0' },
  ink: { top: '#21090f', under: '#4c2629', cavity: '#cfa3a3', accent: '#a81a38' },
  eye: { ball: ['#ecdad6', '#b98c8c'], iris: ['#f07e5e', '#a83c2a'], rim: '#2c0b08', pupil: '#120405', size: 0.2, look: [0.075, 0.03],
    plain: { look2: [-0.02, 0.05], pupil: [0.72, 0.1, -0.1], glints: [[[0.46, 0.28, 0.2, 0.2, '#fffaf6', 0.2], [-0.44, 0.5, 0.17, 0.15, '#fff6f2', 0.4]], [[-0.46, 0.28, 0.2, 0.2, '#fffaf6', -0.2], [0.44, 0.5, 0.17, 0.15, '#fff6f2', -0.4]]] } },
  eyeAt: { p: [0.29, 0.1, -0.225], r: [0.195, 0.235, 0.1], yaw: -0.55 },
  lid: ['#e994b4', '#fbe4e2'],
  body: { top: '#cb4e7f', under: '#f4e7e5', cavity: '#c9587f' },
  feathers: ['#e0709a', '#f29ab8', '#ffd9e4'],
  breath: ['#ffffff', '#ffe0ea', '#ff9fc0', '#e0608f'],
  kin: 'sakura',
  glow: 0.1,
  particles: undefined, // its blossom falls in kin/sakura-air.tsx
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
  eye: { ball: ['#c9f2d4', '#5fae8c'], iris: ['#e8864a', '#7a2c10'], rim: '#2a0b04', pupil: '#0a0302', size: 0.2, look: [0.06, 0.012],
    plain: { pupil: [0.68, 0.05, -0.02], shade: [0.66, 0.95], glints: [[[0.4, 0.2, 0.17, 0.18, '#fff6ea', 0.15], [-0.46, 0.36, 0.19, 0.2, '#ffe9c4f2']], [[-0.02, 0.2, 0.17, 0.18, '#fff6ea', -0.15]]] } },
  eyeAt: { p: [0.29, 0.1, -0.225], r: [0.195, 0.235, 0.1], yaw: -0.55 },
  lid: ['#17a875', '#3fd49c'],
  feathers: ['#0e6a42', '#45a354', '#a4e090'],
  arm: ['#0c6e4a', '#9c9440'],
  breath: ['#ffffff', '#e8ffb0', '#7fdc7a', '#2a9a68'],
  kin: 'jade',
  particles: 'leaves',
};
export const DRAGONS: Record<string, DragonSpec> = { x_dragon: CRIMSON, x_glacier: GLACIER, x_phoenix: PHOENIX, x_shadow: SHADOW, x_sakura: SAKURA, x_jade: JADE };
