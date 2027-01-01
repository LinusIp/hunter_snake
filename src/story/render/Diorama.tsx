/**
 * Draws a story Diorama (src/story/art.ts) with the game's own models. Used only inside the StoryArt factory, which
 * renders each picture once.
 */
import { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useEffect } from 'react';
import { Person, castle } from '../../render/People.tsx';
import { SnakeBody, type SnakeFrame } from '../../render/Snake.tsx';
import { SoftEnvironment } from '../../render/GameScene.tsx';
import { CLAY } from '../../render/clay.ts';
import { ITEM_BY_ID, type HatItem, type SkinItem } from '../../shared/catalog.ts';
import type { Vec } from '../../game/types.ts';
import { HATCHLINGS } from '../data.ts';
import type { Actor, Diorama, Light } from '../art.ts';
import { propGeometry } from './props.ts';

// ------------------------------------------------------------------ snakes and dragons

const classic = ITEM_BY_ID.get('classic') as SkinItem;
const dragon = ITEM_BY_ID.get('x_dragon') as SkinItem;
const horns = ITEM_BY_ID.get('hat_horns') as HatItem;
const crown = ITEM_BY_ID.get('hat_crown') as HatItem;

const skin = (id: string, base: SkinItem, c: Partial<SkinItem>): SkinItem => ({ ...base, ...c, id, name: id });

/** Ember's look at each evolution stage, until the models agent provides a dedicated `stage` model. */
const kraken = ITEM_BY_ID.get('x_kraken') as SkinItem;
const wings = ITEM_BY_ID.get('hat_wings') as HatItem;

/** Ember's look at each evolution stage, until the models agent provides a dedicated `stage` model. */
const EMBER: { skin: SkinItem; hat: HatItem | null; len: number }[] = [
  { skin: classic, hat: null, len: 3 },
  { skin: classic, hat: { ...horns, id: 'story-horns', color: '#f4e3b0', color2: '#c9a35a' }, len: 4 },
  { skin: skin('story-frill', kraken, { head: '#4fae3c', body: '#3a8a30', accent: '#ffc43d', eye: '#15110f', pattern: 'solid' }), hat: null, len: 5 },
  { skin: skin('story-drake', kraken, { head: '#4fae3c', body: '#3a8a30', accent: '#ffc43d', eye: '#15110f', pattern: 'solid' }), hat: { ...wings, id: 'story-wings', color: '#8fd06a', color2: '#f4e3b0' }, len: 6 },
  { skin: dragon, hat: null, len: 7 },
  { skin: dragon, hat: { ...horns, id: 'story-gold-horns', color: '#e8b33c', color2: '#fff1a8' }, len: 9 },
  { skin: dragon, hat: crown, len: 9 },
];
/** Saffra, the old sand-gold dragon of the oasis. */
const SAFFRA = skin('story-saffra', kraken, { head: '#e0b457', body: '#c98a2e', accent: '#fff1c0', eye: '#3b2415', pattern: 'solid' });
const SAFFRA_HORNS: HatItem = { ...horns, id: 'story-saffra-horns', color: '#fff1c0', color2: '#c9a35a' };
const HATCH = new Map(HATCHLINGS.map((h) => [h.world, skin(`story-hatch-${h.world}`, classic, { head: h.color, body: h.color, accent: '#fff6e1', eye: '#15110f', pattern: 'solid' })]));

/** A resting snake: head at the origin looking at +z (towards the camera), body folded back and forth behind it. */
export function coil(len: number): Vec[] {
  const path: Vec[] = [{ x: 0, z: 0 }];
  for (let row = 1; path.length < len; row++) {
    const xs = row === 1 ? [0, 1] : row % 2 === 0 ? [1, 0, -1] : [-1, 0, 1];
    for (const x of xs) if (path.length < len) path.push({ x, z: -row });
  }
  return path;
}

function Serpent({ skin: s, hat, len }: { skin: SkinItem; hat: HatItem | null; len: number }) {
  const frame = useMemo(() => {
    const segments = coil(len);
    const f: SnakeFrame = { segments, prev: segments, t: 1, dir: 'DOWN', invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, still: true };
    return () => f;
  }, [len]);
  return <SnakeBody frame={frame} skin={s} hat={hat} trail={null} />;
}

function ActorView({ a }: { a: Actor }) {
  const pos: [number, number, number] = [a.at[0], a.k === 'prop' ? (a.y ?? 0) : 0, a.at[1]];
  const rot: [number, number, number] = [0, a.turn ?? 0, 0];
  const size = a.size ?? 1;
  let body: React.ReactNode = null;
  switch (a.k) {
    case 'ember': {
      const e = EMBER[Math.max(0, Math.min(6, a.stage))]!;
      body = <Serpent skin={e.skin} hat={e.hat} len={e.len} />;
      break;
    }
    case 'saffra': body = <group scale={1.35}><Serpent skin={SAFFRA} hat={SAFFRA_HORNS} len={10} /></group>; break;
    case 'beast': body = <Serpent skin={ITEM_BY_ID.get(a.skin) as SkinItem} hat={null} len={6} />; break;
    case 'hatchling': body = <group scale={0.55}><Serpent skin={HATCH.get(a.world) ?? classic} hat={null} len={2} /></group>; break;
    case 'person': body = <Person role={a.role} mood={a.mood ?? 'calm'} main={a.main} accent={a.accent} scale={1.5} />; break;
    case 'prop': body = <mesh geometry={propGeometry(a.prop)} material={CLAY} castShadow receiveShadow />; break;
    case 'castle': body = <mesh geometry={castle(a.stone ?? '#d8ccb8', a.roof ?? '#8a2430', '#e8b33c', 'cone')} material={CLAY} scale={1.6} castShadow receiveShadow />; break;
  }
  return <group position={pos} rotation={rot} scale={size}>{body}</group>;
}

// ------------------------------------------------------------------ the set

const RIG: Record<Light, { amb: number; ambC: string; key: number; keyC: string; fill: string; env: [string, string, string] }> = {
  day: { amb: 0.55, ambC: '#ffffff', key: 2.1, keyC: '#fff1d6', fill: '#dbe6ff', env: ['#cfe6ff', '#fff2dc', '#b98a52'] },
  dawn: { amb: 0.5, ambC: '#ffe9c4', key: 2, keyC: '#ffd9a0', fill: '#ffe0c8', env: ['#ffe6c0', '#ffd6a8', '#a8845a'] },
  night: { amb: 0.35, ambC: '#8a9ad8', key: 1.2, keyC: '#b8c8ff', fill: '#ffb070', env: ['#3a4470', '#6a6a90', '#5a4a3a'] },
  fire: { amb: 0.5, ambC: '#ffe0c8', key: 1.9, keyC: '#ffe6cc', fill: '#ff8a4a', env: ['#8a6a5a', '#d8a888', '#6a5040'] },
  moon: { amb: 0.4, ambC: '#a8b0d8', key: 1.5, keyC: '#e8ecff', fill: '#8a90c8', env: ['#2a3050', '#5a6080', '#6a6e80'] },
};

function Stage({ d }: { d: Diorama }) {
  const { camera, scene } = useThree();
  useEffect(() => {
    camera.position.set(...d.cam.p);
    camera.lookAt(...d.cam.l);
    scene.background = new THREE.Color(d.sky);
  }, [camera, scene, d]);
  const r = RIG[d.light];
  return (
    <>
      <SoftEnvironment top={r.env[0]} horizon={r.env[1]} ground={r.env[2]} intensity={0.6} />
      <ambientLight intensity={r.amb} color={r.ambC} />
      <directionalLight position={[3, 7, 5]} intensity={r.key} color={r.keyC} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-bias={-0.0005} />
      <directionalLight position={[-5, 3, -4]} intensity={0.8} color={r.fill} />
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <cylinderGeometry args={[30, 30, 0.1, 48]} />
        <meshStandardMaterial color={d.ground} roughness={0.9} />
      </mesh>
      {d.actors.map((a, i) => <ActorView key={i} a={a} />)}
    </>
  );
}

export { Stage as DioramaStage };
