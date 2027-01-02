/** What the shadow dragon has of its own (its shop card in docs/concepts/09-shop-screen-v2.webp). */
import * as THREE from 'three';
import type { Kin } from './index.ts';
import { geo, shared, taperedTube } from '../clay.ts';
import { COIL } from '../poses.ts';

export const shadow: Kin = {
  horn: () => geo('shadow-horn', () => taperedTube([[0.2, 0.36, -0.02], [0.3, 0.6, 0.1], [0.42, 0.8, 0.14], [0.44, 1.05, 0.04]], 0.11, 0.015, 14, 28, 7, 0.1)),
  hornMaterial: () => shared('shadow-horn', () => new THREE.MeshStandardMaterial({ color: '#888888', roughness: 0.45 })),
  pose: COIL,
};
