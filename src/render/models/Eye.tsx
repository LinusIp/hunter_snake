/**
 * A big glossy eye: a dark ball, a painted iris cap (gradient, pupil, catch lights) under a clear coat, an extra
 * 3D highlight, and an upper lid in the skin's clay that blinks and narrows with the mood.
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { eyeCap, geo, gloss, irisMaterial, basic } from './clay.ts';
import type { Reaction } from './react.ts';

const ball = (r: number) => geo(`eyeball-${r}`, () => new THREE.SphereGeometry(r, 24, 18));
const lidGeo = (r: number) => geo(`lid-${r}`, () => new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2));
const spot = geo('eye-spot', () => new THREE.SphereGeometry(1, 10, 8));

export interface EyeProps {
  r: number;
  iris: string;
  style?: 'round' | 'slit' | 'toon';
  pupil?: number;
  /** the ball colour around the iris ('#ffffff' for a white sclera) */
  sclera?: string;
  /** how far the iris cap reaches round the ball */
  cap?: number;
  lid?: THREE.Material;
  /** lid angle when open: larger is wider open (radians) */
  rest?: number;
  /** how much an angry mood narrows the lid */
  narrow?: number;
  react: React.RefObject<Reaction>;
  glow?: number;
  /** blink by squashing the whole eye (the cute faces have no lids) */
  squashBlink?: boolean;
}

export function Eye({ r, iris, style = 'round', pupil = 0.36, sclera = '#2a1206', cap = 1.0, lid, rest = 0.9, narrow = 0.45, react, glow = 0.08, squashBlink }: EyeProps) {
  const lidRef = useRef<THREE.Group>(null);
  const whole = useRef<THREE.Group>(null);
  useFrame(() => {
    const R = react.current;
    if (!R) return;
    if (lidRef.current) {
      const mood = Math.min(0, R.mood) * narrow - Math.max(0, R.mood) * 0.25;
      lidRef.current.rotation.x = rest + mood - R.blink * (rest + 1.5);
    }
    if (whole.current && squashBlink) whole.current.scale.y = 1 - R.blink * 0.88;
  });
  return (
    <group ref={whole}>
      <mesh geometry={ball(r)} material={style === 'toon' ? gloss('#161412') : gloss(sclera)} />
      <mesh geometry={eyeCap(r * 1.012, cap)} material={irisMaterial(iris, style, pupil, glow)} />
      {/* a real highlight that catches the light as the head turns */}
      <mesh geometry={spot} material={basic('#ffffff')} position={[r * 0.36, r * 0.42, -r * 0.88]} scale={[r * 0.17, r * 0.14, r * 0.08]} />
      {lid && (
        <group ref={lidRef} rotation={[rest, 0, 0]}>
          <mesh geometry={lidGeo(r * 1.07)} material={lid} />
        </group>
      )}
    </group>
  );
}
