/**
 * Snake heads, after the concept art: a soft cube with a cute face for most skins (docs/concepts/02), the furrowed
 * dragon (01) and the wide-eyed phoenix (03). Eyes blink, brows react, mouths open just before a bite.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { inkLum } from './color.ts';
import { ball, caps, CLAY, cone, cut, Kit, mix, model, rb, ring, SATIN, taper, type V3 } from './clay.ts';
import { feather } from './Phoenix.tsx';
import type { ShapeId, SkinItem } from '../shared/catalog.ts';
import type { SnakeFrame } from './Snake.tsx';

const black = new THREE.MeshPhysicalMaterial({ color: '#15110f', roughness: 0.08, clearcoat: 1 });
const white = new THREE.MeshPhysicalMaterial({ color: '#fffaf0', roughness: 0.15, clearcoat: 1 });
const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const blush = new THREE.MeshStandardMaterial({ color: '#ff7b7b', roughness: 0.9, transparent: true, opacity: 0.75, depthWrite: false });
const tongueMat = new THREE.MeshStandardMaterial({ color: '#f2545b', roughness: 0.45 });
const mouthMat = new THREE.MeshStandardMaterial({ color: '#5d1520', roughness: 0.8 });
const amber = new THREE.MeshPhysicalMaterial({ color: '#ffe0a0', roughness: 0.12, clearcoat: 1, emissive: '#c26a10', emissiveIntensity: 0.25 });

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

interface HeadProps { skin: SkinItem; material: THREE.Material; frame: () => SnakeFrame | null }

/** Shared face clock: how open the mouth is, whether the eyes are shut, and the mood of the brows. */
function useFace(frame: () => SnakeFrame | null, apply: (s: { open: number; blink: number; mood: number; t: number; still: boolean }) => void) {
  const st = useRef({ open: 0, blink: 0, mood: 0, t: 0, still: false });
  useFrame((state, delta) => {
    const f = frame();
    if (!f) return;
    const s = st.current;
    const t = state.clock.elapsedTime;
    s.still = !!f.still;
    const want = s.still ? 0 : f.eatAge < 0.12 ? 0 : Math.max(f.mouth ?? 0, f.raging ? 0.4 : 0);
    s.open += (want - s.open) * Math.min(1, delta * (want > s.open ? 12 : 22));
    const shut = !s.still && (t % 3.9 < 0.13 || (f.hitAge < 0.4 && f.hitAge % 0.2 < 0.1));
    s.blink += ((shut ? 1 : 0) - s.blink) * Math.min(1, delta * 30);
    const mood = f.raging ? -1 : f.eatAge < 0.6 ? 0.7 : f.hitAge < 0.8 ? 1 : 0;
    s.mood += (mood - s.mood) * Math.min(1, delta * 10);
    s.t = t;
    apply(s);
  });
}

// ------------------------------------------------------------------ the cute cube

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

export function CuteHead({ skin, material, frame }: HeadProps) {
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

  useFace(frame, ({ open, blink, mood, t, still }) => {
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

// ------------------------------------------------------------------ the dragon

/** A rounded block that narrows towards the front (-z) and lifts its nose a little. */
function muzzle(w: number, h: number, l: number, r: number, narrow: number): THREE.BufferGeometry {
  const g = rb(w, h, l, r, 6);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const k = 0.5 - pos.getZ(i) / l; // 0 at the back, 1 at the nose
    pos.setX(i, pos.getX(i) * (1 - narrow * Math.sin(k * Math.PI) * 0.9));
    if (pos.getY(i) > 0) pos.setY(i, pos.getY(i) * (1.25 - 0.42 * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.72)));
  }
  g.computeVertexNormals();
  return g;
}

const DRAGON_RED = '#b93631';
function dragonSkull(): THREE.BufferGeometry {
  const red = DRAGON_RED;
  const k = new Kit()
    .add(rb(1.06, 0.92, 0.94, 0.3, 6), red, { p: [0, 0.16, 0.06] })
    .both(ball(0.3, 20, 16), red, { p: [0.32, -0.04, -0.16], s: [0.9, 0.85, 1.1] }) // cheeks
    .add(muzzle(0.66, 0.42, 0.84, 0.19, 0.1), red, { p: [0, -0.02, -0.64] })
    .both(ball(0.15, 18, 14), red, { p: [0.165, 0.06, -0.93], s: [1, 0.85, 1] }) // nose
    .both(ball(0.058, 14, 10), '#2a0b0c', { p: [0.175, 0.075, -1.065], s: [0.85, 1, 0.45], r: [-0.25, 0.25, 0] }); // nostrils
  // the corner of the mouth curls into a smile
  k.both(taper([[0.33, -0.15, -0.8], [0.375, -0.17, -0.52], [0.52, -0.09, -0.32]], 0.014, 0.01, 6), '#6f1a1e');
  // ridged horns, swept back and up
  k.both(taper([[0.27, 0.5, 0.08], [0.33, 0.74, 0.22], [0.38, 0.9, 0.52], [0.38, 1.14, 0.86]], 0.155, 0.02, 14, 56, 8), '#5f4026', { to: '#b98b58', axis: 'z' });
  k.both(rb(0.18, 0.14, 0.2, 0.06, 3), red, { p: [0.5, 0.2, 0.36], r: [0, 0.3, 0] });
  return k.build();
}
const dragonJaw = () => new Kit().add(muzzle(0.58, 0.17, 0.66, 0.08, 0.08), mix(DRAGON_RED, '#7a1f22', 0.15), { p: [0, 0.0, -0.33] }).add(rb(0.44, 0.06, 0.56, 0.03), '#5d1520', { p: [0, 0.075, -0.33] }).both(cone(0.035, 0.1, 8), '#fff3dc', { p: [0.19, 0.11, -0.56] }).build();
const dragonBrow = () => new Kit().add(muzzle(0.46, 0.2, 0.34, 0.09, 0), DRAGON_RED, {}).build();

export function DragonHead({ frame }: { frame: () => SnakeFrame | null }) {
  const jaw = useRef<THREE.Mesh>(null);
  const brows = useRef<(THREE.Mesh | null)[]>([]);
  const lids = useRef<(THREE.Mesh | null)[]>([]);
  const iris = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#e8860f', roughness: 0.1, clearcoat: 1, emissive: '#d96a00', emissiveIntensity: 0.7 }), []);
  const lidMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8f2a28', roughness: 0.5 }), []);
  useEffect(() => () => {
    iris.dispose();
    lidMat.dispose();
  }, [iris, lidMat]);
  useFace(frame, ({ open, blink, mood }) => {
    if (jaw.current) jaw.current.rotation.x = -open * 0.5;
    brows.current.forEach((b, i) => {
      if (!b) return;
      const side = i ? -1 : 1;
      b.rotation.z = side * (0.42 - mood * 0.28);
      b.position.y = 0.43 + Math.max(0, mood) * 0.05;
    });
    for (const l of lids.current) if (l) l.visible = blink > 0.5;
  });
  return (
    <group position={[0, -0.02, 0]}>
      <mesh geometry={model('dragon-skull', dragonSkull)} material={SATIN} castShadow receiveShadow />
      <mesh ref={jaw} geometry={model('dragon-jaw', dragonJaw)} material={SATIN} position={[0, -0.24, -0.26]} castShadow />
      {[1, -1].map((side, i) => (
        <group key={side}>
          <group position={[0.335 * side, 0.2, -0.335]} rotation={[0.05, -0.42 * side, 0]}>
            <mesh geometry={EYE} material={amber} scale={[1, 1.05, 0.72]} />
            <mesh geometry={EYE} material={iris} position={[-0.03 * side, -0.005, -0.082]} scale={[0.6, 0.72, 0.4]} />
            <mesh geometry={EYE} material={black} position={[-0.03 * side, -0.005, -0.118]} scale={[0.27, 0.46, 0.25]} />
            <mesh geometry={G.shine} material={shine} position={[0.02, 0.07, -0.155]} scale={0.95} />
            <mesh ref={(m) => { lids.current[i] = m; }} geometry={EYE} material={lidMat} scale={[1.05, 1.1, 0.86]} visible={false} />
          </group>
          <mesh ref={(m) => { brows.current[i] = m; }} geometry={model('dragon-brow', dragonBrow)} material={SATIN} position={[0.3 * side, 0.43, -0.42]} rotation={[0.25, -0.3 * side, 0.42 * side]} castShadow />
        </group>
      ))}
    </group>
  );
}
const EYE = ball(0.2, 28, 20);

// ------------------------------------------------------------------ the phoenix

function phoenixSkull(): THREE.BufferGeometry {
  const k = new Kit()
    .add(rb(1.04, 0.92, 0.92, 0.27, 6), '#ffc766', { p: [0, 0.04, 0.03], to: '#f0812c' })
    .add(muzzle(0.7, 0.36, 0.44, 0.16, 0.12), '#ffcf78', { p: [0, -0.16, -0.48] })
    .both(ball(0.022, 10, 8), '#9a3d12', { p: [0.08, -0.06, -0.7] })
    .both(caps(0.03, 0.06, 8), '#a8350f', { p: [0.2, 0.37, -0.44], r: [0.2, 0, 1.1] });
  k.add(ring(0.16, 0.012, Math.PI * 0.8).rotateZ(Math.PI * 1.1), '#8a3410', { p: [0, -0.13, -0.69], r: [0.15, 0, 0] });
  // the crest: tall flames fanned over the head, with a gem at the front
  const crest: [number, number, number, number, string, string][] = [
    [0, 0.1, 1.0, 0, '#ffd23e', '#ffef9a'], [0.14, 0.14, 0.9, -0.22, '#ff9a1f', '#ffd23e'], [-0.14, 0.14, 0.9, 0.22, '#ff9a1f', '#ffd23e'],
    [0.28, 0.2, 0.8, -0.5, '#e23a1e', '#ff8a1f'], [-0.28, 0.2, 0.8, 0.5, '#e23a1e', '#ff8a1f'], [0.38, 0.26, 0.55, -0.85, '#d92c1a', '#ff6a1f'], [-0.38, 0.26, 0.55, 0.85, '#d92c1a', '#ff6a1f'],
  ];
  for (const [x, z, h, lean, a, b] of crest) k.add(feather(0.34), a, { p: [x, 0.4, z - 0.28], r: [0.62, 0, lean], s: [h * 0.9, h, h], to: b });
  // feather ears
  for (const [dy, l, rz] of [[0.16, 0.5, -1.0], [0.04, 0.44, -1.35], [-0.1, 0.36, -1.75]] as const) k.both(feather(0.3), '#d92c1a', { p: [0.46, dy, 0.14], r: [0.2, -0.5, rz], s: l, to: '#ff9a3a' });
  k.add(new THREE.OctahedronGeometry(0.13, 0), '#ffb52e', { p: [0, 0.46, -0.45], s: [0.75, 1.35, 0.5], to: '#fff0a8' });
  return k.build();
}

export function PhoenixHead({ frame }: { frame: () => SnakeFrame | null }) {
  const eyes = useRef<(THREE.Group | null)[]>([]);
  const mouth = useRef<THREE.Mesh>(null);
  const iris = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#c8600c', roughness: 0.1, clearcoat: 1, emissive: '#8a3200', emissiveIntensity: 0.5 }), []);
  useEffect(() => () => iris.dispose(), [iris]);
  useFace(frame, ({ open, blink }) => {
    for (const e of eyes.current) if (e) e.scale.y = Math.max(0.1, 1 - blink);
    if (mouth.current) {
      mouth.current.visible = open > 0.06;
      mouth.current.scale.set(0.9 + open * 0.4, 0.25 + open, 0.5);
    }
  });
  return (
    <group>
      <mesh geometry={model('phoenix-skull', phoenixSkull)} material={SATIN} castShadow receiveShadow />
      <mesh ref={mouth} geometry={G.mouth} material={mouthMat} position={[0, -0.24, -0.66]} visible={false} />
      {[1, -1].map((side, i) => (
        <group key={side} ref={(g) => { eyes.current[i] = g; }} position={[0.31 * side, 0.1, -0.4]} rotation={[0, -0.3 * side, 0]}>
          <mesh geometry={EYE} material={white} scale={[0.86, 1.05, 0.5]} />
          <mesh geometry={EYE} material={iris} position={[-0.02 * side, 0, -0.045]} scale={[0.66, 0.84, 0.4]} />
          <mesh geometry={EYE} material={black} position={[-0.02 * side, 0, -0.075]} scale={[0.43, 0.58, 0.3]} />
          <mesh geometry={G.shine} material={shine} position={[-0.05, 0.075, -0.13]} />
          <mesh geometry={LASH} material={black} position={[0, 0.02, -0.02]} scale={[0.9, 1.06, 1]} />
        </group>
      ))}
    </group>
  );
}
const LASH = ring(0.195, 0.022, Math.PI * 0.75, 18).rotateZ(Math.PI * 0.12);

export type { V3 };
