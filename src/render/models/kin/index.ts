/**
 * The Phoenix's three relatives on the shop cards (docs/concepts/09-shop-screen-v2.webp). They share its head, body,
 * wings and plume in their own colours (dragons.ts); what each has of its own lives in its file here.
 */
import type * as THREE from 'three';
import type { Spine } from '../SculptDragon.tsx';
import { shadow } from './shadow.tsx';
import { sakura } from './sakura.tsx';
import { jade } from './jade.tsx';

export interface Kin {
  /** the horn on +x, in head space (the other is its mirror image), and its material; both made once and shared */
  horn(): THREE.BufferGeometry;
  hornMaterial(low: boolean): THREE.Material;
  /** the crest and the ear fans, when they are not the shared ones; drawn in the spec's `crest` colours (leafClay) */
  crest?(): THREE.BufferGeometry;
  ears?(): THREE.BufferGeometry;
  /** and their material, when they bring their own colours */
  leaf?(low: boolean): THREE.Material;
  /** whatever else the head wears: brows, blossoms, gold. Drawn inside the head's group. */
  Head?: React.FC<{ low: boolean }>;
  /** an ornament on body blocks, in the block's own unit space (x across, +y its back, -y its belly, +z the tail) */
  trim?: { geometry(): THREE.BufferGeometry; material(low: boolean): THREE.Material; /** which blocks wear it, from the neck */ on(i: number, count: number): boolean };
  /** more of them, from named parts of its own block file (`block` in dragons.ts), wedged round a bend with the block; the material needs `bend` (sculptClay) */
  trims?: { part: string; material(low: boolean): THREE.Material; on(i: number, count: number, posed: boolean): boolean }[];
  /** finishes the body's clay, instead of plumage.ts's `gilded` */
  clad?(m: THREE.MeshStandardMaterial): void;
  /** its own wing (near and far: the feathers and the arm) and tail plume, in the shapes of plumage.ts; they go without halos */
  wing?(far: boolean): [feathers: THREE.BufferGeometry, arm: THREE.BufferGeometry];
  plume?(): THREE.BufferGeometry;
  /** what hangs in the air round its pose */
  Around?: React.FC<{ low: boolean }>;
  /** how it stands on its card */
  pose: Spine;
}
export const KIN = { shadow, sakura, jade } satisfies Record<string, Kin>;
export type KinName = keyof typeof KIN;
