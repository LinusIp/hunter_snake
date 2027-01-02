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
  /** the feathered wing, its arm and its halo, and the tail's plume, when they are not the shared ones (same frames as in plumage.ts) */
  wing?: { feathers(far: boolean): THREE.BufferGeometry; arm(far: boolean): THREE.BufferGeometry; halo(far: boolean): THREE.BufferGeometry };
  plume?: { feathers(): THREE.BufferGeometry; halo(): THREE.BufferGeometry };
  /** last touches to the dragon's own materials, before they are first used */
  tune?(mats: { clay: THREE.MeshStandardMaterial; chain: THREE.MeshStandardMaterial; arm: THREE.MeshStandardMaterial; ink: THREE.MeshStandardMaterial; eye: THREE.MeshPhysicalMaterial; eye2: THREE.MeshPhysicalMaterial | null }, low: boolean): void;
  /** whatever else the head wears: brows, blossoms, gold. Drawn inside the head's group. */
  Head?: React.FC<{ low: boolean }>;
  /** an ornament on body blocks, in the block's own unit space (x across, +y its back, -y its belly, +z the tail) */
  trim?: { geometry(): THREE.BufferGeometry; material(low: boolean): THREE.Material; /** which blocks wear it, from the neck */ on(i: number, count: number): boolean };
  /** how it stands on its card */
  pose: Spine;
  /** the posed body in one piece, in the pose's own space, drawn instead of the blocks */
  Body?: React.FC<{ low: boolean }>;
  /** what hangs in the air round that pose, drawn in the pose's own space */
  Air?: React.FC<{ low: boolean }>;
  /** the card's camera: yaw, pitch, the point it looks at, and the height of the frame (FitCam's &cam=) */
  card?: [number, number, number, number, number, number];
}
export const KIN = { shadow, sakura, jade } satisfies Record<string, Kin>;
export type KinName = keyof typeof KIN;
