/**
 * The block snake's head: a soft-edged cube with a framed face panel, big shiny eyes, a smile and a tongue
 * (docs/concepts/02), plus what each shaped skin adds to it. Blinks, brows and jaw follow react.ts.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { inkLum } from '../color.ts';
import { ball, caps, CLAY, cone, cut, Kit, mix, rb, ring, taper } from '../clay.ts';
import type { ShapeId, SkinItem } from '../../shared/catalog.ts';
import type { SnakeFrame } from '../Snake.tsx';
import { newReaction, stepReaction } from './react.ts';

const black = new THREE.MeshPhysicalMaterial({ color: '#15110f', roughness: 0.08, clearcoat: 1 });
const white = new THREE.MeshPhysicalMaterial({ color: '#fffaf0', roughness: 0.15, clearcoat: 1 });
const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const blush = new THREE.MeshStandardMaterial({ color: '#ff7b7b', roughness: 0.9, transparent: true, opacity: 0.75, depthWrite: false });
const tongueMat = new THREE.MeshStandardMaterial({ color: '#f2545b', roughness: 0.45 });
const mouthMat = new THREE.MeshStandardMaterial({ color: '#5d1520', roughness: 0.8 });

const G = {
  cube: rb(0.99, 0.94, 0.96, 0.2, 5),
  face: rb(0.9, 0.85, 0.3, 0.145, 5),
  eye: ball(0.125, 24, 18),
  shine: ball(0.042, 12, 10),
  cheek: ball(0.085, 16, 12),
  smile: ring(0.085, 0.017, Math.PI, 20).rotateZ(Math.PI),
  mouth: ball(0.15, 20, 14),
  tongue: new Kit().add(rb(0.13, 0.2, 0.05, 0.025, 3), '#ffffff', { p: [0, -0.1, 0] }).build(),
};

interface HeadProps { skin: SkinItem; material: THREE.Material; frame: () => SnakeFrame | null; calm?: boolean }

/** What a shape adds to the cube head. */
function trimmings(shape: ShapeId | undefined, skin: SkinItem): THREE.BufferGeometry | null {
  const k = new Kit();
  switch (shape) {
    case 'plush':
      k.both(ball(0.19), skin.body, { p: [0.36, 0.5, 0.05], s: [1, 1, 0.7] }).both(ball(0.11), mix(skin.head, '#ffd9d9', 0.6), { p: [0.36, 0.5, -0.07], s: [1, 1, 0.5] });
      break;
    case 'tiger':
      k.both(cone(0.17, 0.28, 4), skin.body, { p: [0.33, 0.54, 0.12], r: [0, Math.PI / 4, -0.2] });
      for (const y of [-0.14, -0.05]) k.both(caps(0.01, 0.3, 6), '#fffaf0', { p: [0.56, y, -0.4], r: [0, 0.3, Math.PI / 2 + (y + 0.1)] });
      break;
    case 'unicorn': {
      k.add(taper([[0, 0.42, -0.22], [0, 0.72, -0.36], [0, 1.02, -0.48]], 0.1, 0.012, 10, 16, 5), '#ffe08a');
      const mane = ['#ff8fb1', '#ffc46b', '#fff07a', '#8fe3a2', '#86c5ff', '#c9a2ff'];
      mane.forEach((c, i) => k.add(ball(0.15 - i * 0.008), c, { p: [0, 0.5 - i * 0.02, -0.02 + i * 0.11], s: [0.75, 1.1, 1] }));
      k.both(cone(0.1, 0.26, 10), skin.head, { p: [0.32, 0.55, 0.05], r: [0, 0, -0.25] });
      break;
    }
    case 'bee':
      k.both(taper([[0.14, 0.44, -0.15], [0.2, 0.68, -0.25], [0.3, 0.82, -0.42]], 0.025, 0.02, 8), '#2b2118').both(ball(0.07), '#2b2118', { p: [0.3, 0.84, -0.44] });
      break;
    case 'cactus': {
      for (let i = 0; i < 6; i++) k.add(ball(0.1), '#ff8fb1', { p: [Math.cos(i * 1.047) * 0.12 + 0.18, 0.52, Math.sin(i * 1.047) * 0.12 + 0.05], s: [1, 0.55, 1] });
      k.add(ball(0.08), '#ffd75e', { p: [0.18, 0.56, 0.05] });
      break;
    }
    case 'ninja':
      k.add(rb(1.04, 0.2, 1.01, 0.08, 3), skin.accent, { p: [0, 0.34, 0] }).add(ball(0.11), skin.accent, { p: [0.1, 0.34, 0.54] });
      break;
    case 'kraken':
      for (const x of [-0.3, 0, 0.3]) k.add(taper([[x, 0.38, 0.1], [x * 1.25, 0.64, 0.24], [x * 1.4, 0.72, 0.5]], 0.1, 0.02), skin.accent);
      break;
    case 'eel':
      k.add(cut((s) => { s.moveTo(-0.3, 0); s.quadraticCurveTo(0, 0.4, 0.42, 0.34); s.quadraticCurveTo(0.3, 0.1, 0.42, 0); s.closePath(); }, 0.06), skin.accent, { p: [0, 0.43, 0], r: [0, -Math.PI / 2, 0] });
      break;
    default:
      return null;
  }
  return k.build();
}

export function BlockHead({ skin, material, frame, calm }: HeadProps) {
  const eyes = useRef<(THREE.Group | null)[]>([]);
  const brows = useRef<(THREE.Mesh | null)[]>([]);
  const mouth = useRef<THREE.Mesh>(null);
  const smile = useRef<THREE.Mesh>(null);
  const tongue = useRef<THREE.Mesh>(null);
  const plain = ['solid', 'gradient', 'bands', 'glow', 'holo'].includes(skin.pattern);
  const dark = inkLum(skin.head) < 0.09;
  const glows = ['glow', 'neon', 'lava', 'galaxy'].includes(skin.pattern) && dark;
  const mats = useMemo(() => ({
    face: new THREE.MeshStandardMaterial({ color: mix(skin.head, dark ? '#ffffff' : '#f4ffb0', dark ? 0.12 : 0.34), roughness: 0.55 }),
    brow: new THREE.MeshStandardMaterial({ color: mix(skin.head, '#1d1209', 0.55), roughness: 0.6 }),
    line: new THREE.MeshStandardMaterial({ color: dark ? '#fff3dc' : '#2c1a12', roughness: 0.6 }),
    lit: new THREE.MeshStandardMaterial({ color: skin.eye, emissive: skin.eye, emissiveIntensity: 1.1, roughness: 0.3 }),
  }), [skin, dark]);
  const extra = useMemo(() => trimmings(skin.shape, skin), [skin]);
  useEffect(() => () => {
    Object.values(mats).forEach((m) => m.dispose());
    extra?.dispose();
  }, [mats, extra]);

  const face = useRef(newReaction());
  useFrame((state, delta) => {
    const f = frame();
    const { open, blink, mood } = stepReaction(face.current, f, state.clock.elapsedTime, delta, calm);
    const t = state.clock.elapsedTime;
    const still = !!f?.still;
    for (const e of eyes.current) if (e) e.scale.set(1, Math.max(0.1, 1 - blink), 1);
    brows.current.forEach((b, i) => {
      if (!b) return;
      b.visible = Math.abs(mood) > 0.15;
      b.rotation.z = (i ? 1 : -1) * mood * 0.45;
      b.position.y = 0.3 + Math.max(0, mood) * 0.05;
    });
    if (mouth.current) {
      mouth.current.visible = open > 0.06;
      mouth.current.scale.set(0.9 + open * 0.5, 0.25 + open * 1.25, 0.45);
    }
    if (smile.current) smile.current.visible = open <= 0.06;
    if (tongue.current) {
      tongue.current.rotation.set(0.3 + open * 0.5, 0, still ? 0.12 : 0.1 + Math.sin(t * 2.2) * 0.16);
      tongue.current.scale.y = open > 0.06 ? 1.15 : 1;
    }
  });

  return (
    <group position={[0, -0.02, 0]}>
      <mesh geometry={G.cube} material={material} castShadow receiveShadow />
      {plain && <mesh geometry={G.face} material={mats.face} position={[0, -0.005, -0.34]} receiveShadow />}
      {[1, -1].map((side, i) => (
        <group key={side}>
          <group ref={(g) => { eyes.current[i] = g; }} position={[0.215 * side, 0.1, -0.5]}>
            {dark && !glows && <mesh geometry={G.eye} material={white} position={[0, 0, 0.02]} scale={[1.28, 1.45, 0.42]} />}
            <mesh geometry={G.eye} material={glows ? mats.lit : black} scale={[1, 1.22, 0.5]} />
            {!glows && <mesh geometry={G.shine} material={shine} position={[-0.035, 0.06, -0.055]} />}
            {!glows && <mesh geometry={G.shine} material={shine} position={[0.04, -0.055, -0.052]} scale={0.5} />}
          </group>
          <mesh ref={(m) => { brows.current[i] = m; }} geometry={BROW} material={mats.brow} position={[0.215 * side, 0.3, -0.5]} />
          <mesh geometry={G.cheek} material={blush} position={[0.345 * side, -0.09, -0.492]} scale={[1, 0.8, 0.25]} renderOrder={2} />
        </group>
      ))}
      <mesh ref={smile} geometry={G.smile} material={mats.line} position={[0, -0.1, -0.507]} />
      <mesh ref={mouth} geometry={G.mouth} material={mouthMat} position={[0, -0.17, -0.47]} visible={false} />
      <mesh ref={tongue} geometry={G.tongue} material={tongueMat} position={[0.03, -0.165, -0.515]} />
      {extra && <mesh geometry={extra} material={CLAY} castShadow />}
    </group>
  );
}
const BROW = caps(0.026, 0.13, 8).rotateZ(Math.PI / 2);
