/** What the sakura dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import type { Kin } from './index.ts';
import { featherWing, tailPlume, wingArm } from '../plumage.ts';
import { COIL } from '../poses.ts';

export const sakura: Kin = {
  Head: () => null,
  feathers: { wing: featherWing, arm: wingArm, plume: tailPlume },
  pose: COIL,
  card: { look: 1.33, tall: 4.75 },
};
