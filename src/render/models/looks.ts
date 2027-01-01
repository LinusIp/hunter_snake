/**
 * Skin visual definitions: how each skin's body, underside, face and tail look. The catalog (shared with the
 * server) only holds names, prices and base colours; the look of the models lives here.
 */
import * as THREE from 'three';
import type { SkinItem } from '../../shared/catalog.ts';

export type FaceKind = 'cute' | 'dragon' | 'phoenix' | 'mech' | 'keep';
export type TailTip = 'spike' | 'flame' | 'mech' | 'round' | 'none';

export interface Look {
  /** Top colour of the blocks, and the alternate shade every other block takes. */
  top: string;
  alt: string;
  /** Underside band colour. */
  band: string;
  head: string;
  face: FaceKind;
  /** Iris colour for the glossy eyes. */
  iris: string;
  /** Gold plate on each block. */
  plate?: string;
  tail: TailTip;
  tailColor: string;
  /** Blush cheeks and a tongue that flicks (the cute faces). */
  blush?: string;
  /** Block proportions: width, height, length. */
  block: [number, number, number];
  /** How thin the tail gets (scale of the last block). */
  thin: number;
  /** Dragon-family extras (the shop's baby-dragon variants). */
  horn?: 'ridged' | 'curled' | 'crystal' | 'soft';
  hornColor?: string;
  crest?: 'crystal' | 'blossom';
  membrane?: string;
  bone?: string;
  /** see-through wings (ice) */
  wingOpacity?: number;
  particles?: 'snow' | 'wisps' | 'petals' | 'leaves' | 'embers';
  /** how much the eyes glow (shadow) */
  eyeGlow?: number;
}

const mix = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
const darker = (a: string, k: number) => `#${new THREE.Color(a).multiplyScalar(1 - k).getHexString()}`;

/** The flagship dragon, matched to docs/concepts/01-dragon-sheet.webp. */
export const DRAGON_LOOK: Look = {
  top: '#b5392b', alt: '#9c2f25', band: '#63191a', head: '#b5392b', face: 'dragon', iris: '#f29a1d',
  plate: '#b98c52', tail: 'spike', tailColor: '#a6773f', block: [0.9, 0.9, 0.9], thin: 0.38,
};

/** The baby-dragon variants of the shop (docs/concepts/09-shop-screen-v2.webp): the dragon model in new colours. */
export const DRAGON_VARIANTS: Record<string, Look> = {
  x_glacier: {
    ...DRAGON_LOOK, top: '#eef5fa', alt: '#dde9f2', band: '#7fb2dd', head: '#f2f7fb', iris: '#3a9fe6', plate: '#a9d9f2', tailColor: '#9fd2f0',
    horn: 'crystal', hornColor: '#bfe6fb', crest: 'crystal', membrane: '#a8d6f3', bone: '#eaf5fb', wingOpacity: 0.78, particles: 'snow',
  },
  x_shadow: {
    ...DRAGON_LOOK, top: '#2e2a36', alt: '#38323f', band: '#6a3cae', head: '#2e2a36', iris: '#b46cff', plate: '#7a4fd0', tailColor: '#8a5cf0',
    horn: 'curled', hornColor: '#221e28', membrane: '#4a2a78', bone: '#34303c', particles: 'wisps', eyeGlow: 0.9,
  },
  x_sakura: {
    ...DRAGON_LOOK, top: '#f4bccf', alt: '#f8d3df', band: '#fff2f5', head: '#f6c8d7', iris: '#7a3550', plate: '#f4a2bd', tailColor: '#f3a9c2',
    horn: 'soft', hornColor: '#fff1f5', crest: 'blossom', membrane: '#f3afc6', bone: '#fff3f6', particles: 'petals',
  },
  x_jade: {
    ...DRAGON_LOOK, top: '#2f9d69', alt: '#27885a', band: '#1d6645', head: '#30a06b', iris: '#f2c23e', plate: '#d9a83e', tailColor: '#d9a83e',
    horn: 'ridged', hornColor: '#e0b24a', membrane: '#3dab5a', bone: '#d9a83e', particles: 'leaves',
  },
};

/** The default snake, matched to docs/concepts/02-overall-style.webp. */
export const LIME_LOOK: Look = {
  top: '#a9d63c', alt: '#5dbb35', band: '#4f9a2a', head: '#62c23a', face: 'cute', iris: '#141414',
  tail: 'round', tailColor: '#a9d63c', blush: '#f58a8a', block: [0.9, 0.9, 0.9], thin: 0.5,
};

/** Matched to docs/concepts/03-phoenix.webp: orange tops over golden undersides. */
export const PHOENIX_LOOK: Look = {
  top: '#f57a2c', alt: '#f58a32', band: '#f8c846', head: '#f7a23a', face: 'phoenix', iris: '#8a3b12',
  tail: 'flame', tailColor: '#f05a22', block: [0.9, 0.9, 0.9], thin: 0.42,
};

/** Matched to docs/concepts/04-mech-serpent.webp: gunmetal and teal plates. */
export const MECH_LOOK: Look = {
  top: '#4a4e52', alt: '#2f6c6b', band: '#34373a', head: '#2f6c6b', face: 'mech', iris: '#3ff3ff',
  tail: 'mech', tailColor: '#2f6c6b', block: [0.86, 0.78, 0.78], thin: 0.5,
};

const FACE_KEEP = new Set(['crystal', 'skeleton', 'train', 'golem', 'ghost']);

/** The look for any skin: the four concept skins are fixed, the rest derive from the catalog colours. */
export function lookFor(skin: SkinItem): Look {
  if (skin.shape === 'dragon') return DRAGON_VARIANTS[skin.id] ?? DRAGON_LOOK;
  if (skin.shape === 'phoenix') return PHOENIX_LOOK;
  if (skin.shape === 'mech') return MECH_LOOK;
  if (skin.id === 'classic') return LIME_LOOK;
  const body = skin.pattern === 'solid' || skin.pattern === 'metal' ? skin.head : mix(skin.head, skin.body, 0.25);
  const light = new THREE.Color(body).getHSL({ h: 0, s: 0, l: 0 }).l;
  // the underside is the darker body colour, or a deeper shade when the body colour is already dark
  const band = light < 0.2 ? mix(body, skin.accent, 0.35) : mix(darker(skin.body, 0.15), darker(body, 0.45), 0.5);
  return {
    top: body,
    alt: mix(body, skin.body, 0.35),
    band,
    head: skin.head,
    face: skin.shape && FACE_KEEP.has(skin.shape) ? 'keep' : skin.shape === 'kraken' || skin.shape === 'tiger' || skin.shape === 'ninja' ? 'keep' : 'cute',
    iris: skin.eye,
    tail: skin.shape === 'train' || skin.shape === 'golem' || skin.shape === 'crystal' ? 'none' : skin.shape === 'unicorn' || skin.shape === 'cactus' || skin.shape === 'kraken' || skin.shape === 'tiger' ? 'spike' : 'round',
    tailColor: skin.accent,
    blush: light > 0.25 ? '#f58a8a' : undefined,
    block: [0.9, 0.9, 0.9],
    thin: 0.42,
  };
}
