/**
 * The Phoenix's three relatives on the shop cards (docs/concepts/09-shop-screen-v2.webp). Each has a head and a body
 * block of its own (`head`, `block` and the colours in dragons.ts); everything else it has of its own is in its file here.
 *
 * SculptDragon.tsx lays out the body, folds and beats the wings, turns the blocks round corners, swings the tail and
 * moves the face. A relative only says what its parts look like. Geometry and material are made once and shared
 * (`geo`, `shared` in clay.ts) unless it says otherwise below.
 */
import type * as THREE from 'three';
import type { Spine } from '../SculptDragon.tsx';
import type { CloudPose } from '../FloatCloud.tsx';
import { shadow } from './shadow.tsx';
import { sakura } from './sakura.tsx';
import { jade } from './jade.tsx';

/** How it is being looked at: on low quality, and in play (from behind, on the board) rather than in a pose. */
export interface View { low: boolean; play: boolean }
/** The clays SculptDragon makes from the colours in dragons.ts; `feather` and `arm` are made once per wing, and `feather` once more for the plume. */
export type Clay = 'head' | 'body' | 'ink' | 'eye' | 'arm' | 'feather';

export interface Kin {
  /** All the head wears: horns, crest, ears, brows, blossoms. In head space; in play the crest should stand up (`raised` in plumage.ts). */
  Head: React.FC<View>;
  /** Wings and tail. A wing lies in its own plane, x out from the shoulder at the origin, y up, its face to -z; `far` is the
   *  one on -x. The plume points back along +z from the tail's end. */
  feathers: {
    wing(far: boolean, low: boolean): THREE.BufferGeometry;
    /** the limb along the wing's front edge, in the spec's `arm` colours (needs `tone`, as `wingArm` has) */
    arm?(far: boolean, low: boolean): THREE.BufferGeometry;
    plume(low: boolean): THREE.BufferGeometry;
    /** a skirt of light round each (`halo` in plumage.ts); none on low quality */
    halo?: { wing(far: boolean): THREE.BufferGeometry; plume(): THREE.BufferGeometry };
    /** their clay, when it is not `featherClay` in the spec's `feathers` colours: a new one each time, as each wing folds by itself */
    clay?(low: boolean): THREE.Material;
    /** a soft light somewhere on each open wing: also a new one each time */
    shine?: { at: [number, number, number]; size: number; material(): THREE.SpriteMaterial };
  };
  /** Last touches to a clay, before it is first used. */
  finish?(clay: Clay, m: THREE.MeshStandardMaterial, low: boolean): void;
  /** Ornaments on body blocks: meshes of its own block file, in the block's space. They turn and wedge with their block. */
  trims?: { part: string; /** has to know `bend` (sculptClay) */ material(low: boolean): THREE.Material; /** which blocks wear it, counted from the neck */ on(i: number, count: number, play: boolean): boolean }[];
  /** How long a block is drawn against its share of the body, to press into its neighbours (1.11). */
  press?: number;
  /** How it stands on its card. With `turns`, its blocks bend into pieces of a ring there. */
  pose: Spine;
  /** The camera of its card, 0.5 round to the right and 0.19 up like every skin's: the height it looks at, and the height of its frame. */
  card: { look: number; tall: number; /** the shop's picture, where the card's own frame would cut something off */ shop?: { look: number; tall: number } };
  /** The posed body in one piece, in the pose's space, instead of the blocks. */
  Body?: React.FC<View>;
  /** What hangs in the air round it, in the world's space, besides the spec's `particles`; `cloud` says where its body is. */
  Air?: React.FC<View & { cloud: React.RefObject<CloudPose> }>;
}
export const KIN = { shadow, sakura, jade } satisfies Record<string, Kin>;
export type KinName = keyof typeof KIN;
