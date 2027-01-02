/**
 * The Phoenix's three relatives on the shop cards (docs/concepts/09-shop-screen-v2.webp). They share its head, body,
 * wings and plume in their own colours (dragons.ts); what each has of its own lives in its file here.
 */
import type * as THREE from 'three';
import type { Spine } from '../SculptDragon.tsx';
import type { CloudPose } from '../FloatCloud.tsx';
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
  /** feathers and plume of its own shape, in one material of their own; its head then wears only what
   *  `Head` draws. Its blocks bend into true pieces of a ring, so that they meet face to face round any turn (`arched`) */
  own?: { wing(far: boolean): THREE.BufferGeometry; plume(): THREE.BufferGeometry; material(low: boolean): THREE.Material; /** a last touch to the head's and the body's clay */ clay?(m: THREE.MeshStandardMaterial, body: boolean): void; /** a soft light somewhere on each wing */ shine?: { at: [number, number, number]; size: number; material(): THREE.SpriteMaterial } };
  /** what drifts round the body, instead of the shared particles */
  Air?: React.FC<{ pose: React.RefObject<CloudPose> }>;
  /** whatever else the head wears: brows, blossoms, gold. Drawn inside the head's group. */
  Head?: React.FC<{ low: boolean }>;
  /** an ornament on body blocks, in the block's own unit space (x across, +y its back, -y its belly, +z the tail) */
  trim?: { geometry(): THREE.BufferGeometry; material(low: boolean): THREE.Material; /** which blocks wear it, from the neck */ on(i: number, count: number): boolean };
  /** how it stands on its card */
  pose: Spine;
}
export const KIN = { shadow, sakura, jade } satisfies Record<string, Kin>;
export type KinName = keyof typeof KIN;
