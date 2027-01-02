import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SkinItem, TrailItem } from '../shared/catalog.ts';
import type { Dir, Vec } from '../game/types.ts';
import { patternTexture, spriteTexture } from './textures.ts';
import { ShapedSnake, type ShapedProps } from './Shapes.tsx';
import { SculptDragon, useDragonParts } from './models/SculptDragon.tsx';
import { BLOCK_SHAPES, BlockSnake } from './models/BlockSnake.tsx';
import { DRAGONS } from './models/dragons.ts';
import { HatModel } from './Hats.tsx';
import { EmberSnake, useEmberParts } from './models/EmberSnake.tsx';
import { EMBER_POSES } from './models/emberPoses.ts';

export interface SnakeFrame {
  segments: Vec[];
  prev: Vec[];
  /** 0..1 progress between the previous step and the next */
  t: number;
  dir: Dir;
  invincible: boolean;
  raging: boolean;
  shielded: boolean;
  teleported: boolean;
  alive: boolean;
  /** Seconds since the snake last ate / got hit / took a power-up (large when never). */
  eatAge: number;
  hitAge: number;
  powerAge: number;
  /** Moving fast (speed power-up). */
  fast: boolean;
  /** Static pose: reduced motion or low-end device. */
  still?: boolean;
  low?: boolean;
  /** 0..1: how far the jaw should open (food just ahead). */
  mouth?: number;
  /** the lab only: holds the eyelids, 0 open to 1 shut */
  shut?: number;
}



const isGlow = (s: SkinItem) => ['glow', 'neon', 'lava', 'galaxy'].includes(s.pattern);

export interface SkinMats {
  body: THREE.MeshStandardMaterial;
  head: THREE.MeshStandardMaterial;
  animate: (t: number) => void;
  dispose: () => void;
}

export function makeSkinMaterials(skin: SkinItem): SkinMats {
  const p = skin.pattern;
  const map = patternTexture(p, skin.body, skin.accent);
  const headMap = patternTexture(p, skin.head, skin.accent);
  const make = (color: string, tex: THREE.Texture | null): THREE.MeshStandardMaterial => {
    const physical = p === 'holo' || p === 'ice' || p === 'metal';
    const m = physical ? new THREE.MeshPhysicalMaterial() : new THREE.MeshStandardMaterial();
    m.color.set(tex && p !== 'metal' && p !== 'ice' ? '#ffffff' : color);
    m.map = tex;
    m.roughness = 0.58; // clay (ART.md)
    m.metalness = 0;
    if (p === 'metal') {
      m.metalness = 0.85;
      m.roughness = 0.22;
    }
    if (p === 'ice') {
      const ph = m as THREE.MeshPhysicalMaterial;
      ph.roughness = 0.08;
      ph.clearcoat = 1;
      ph.transparent = true;
      ph.opacity = 0.88;
    }
    if (p === 'holo') {
      const ph = m as THREE.MeshPhysicalMaterial;
      ph.iridescence = 1;
      ph.iridescenceIOR = 1.6;
      ph.iridescenceThicknessRange = [200, 900];
      ph.roughness = 0.15;
      ph.metalness = 0.4;
      ph.clearcoat = 1;
    }
    if (isGlow(skin)) {
      m.emissive.set(p === 'neon' ? skin.accent : color);
      m.emissiveMap = tex;
      m.emissiveIntensity = p === 'glow' ? 0.55 : 0.8;
      if (p === 'galaxy' || p === 'lava') m.emissive.set('#ffffff');
      if (p === 'galaxy') m.emissiveIntensity = 0.55;
    }
    return m;
  };
  const body = make(skin.body, map);
  // body colour comes from per-segment instance colours
  body.color.set('#ffffff');
  const head = make(skin.head, headMap);
  if (!isGlow(skin) && p !== 'holo') {
    head.emissive.set(skin.head);
    head.emissiveIntensity = 0.04;
  }
  const animate = (t: number) => {
    if (p === 'lava' || p === 'galaxy') {
      if (body.map) body.map.offset.set(t * 0.03, t * 0.05);
    }
    if (p === 'glow' || p === 'neon') {
      body.emissiveIntensity = 0.45 + Math.sin(t * 3) * 0.25;
      head.emissiveIntensity = body.emissiveIntensity;
    }
    if (p === 'holo') {
      const h = (t * 0.08) % 1;
      (body as THREE.MeshPhysicalMaterial).sheenColor?.setHSL(h, 0.8, 0.6);
    }
  };
  return {
    body, head, animate,
    dispose: () => {
      body.dispose();
      head.dispose();
    },
  };
}

/** The bulge of a meal travelling down the body after eating. */
export function gulp(f: SnakeFrame, i: number): number {
  if (f.still || f.eatAge > 1.2) return 0;
  const at = f.eatAge * 16;
  const d = i - at;
  return Math.exp(-(d * d) / 2) * 0.28;
}

/**
 * The player's snake. `stage` (0..3) shows an evolution stage instead of the finished skin: hatchling snake,
 * horned snake, winged drake, full dragon (see models/Evolution.tsx).
 */
export function SnakeBody(props: ShapedProps) {
  // the sculpted dragons (models/SculptDragon.tsx); anything else, and until their parts load, the block snakes
  const spec = props.stage === undefined && !props.look ? DRAGONS[props.skin.id] : undefined;
  const parts = useDragonParts(spec);
  // Ember the hatchling, the first stage of the evolution
  const ember = props.stage !== undefined && props.stage < 0.5;
  const emberParts = useEmberParts(ember);
  const low = !!props.frame().low;
  if (ember && emberParts) {
    return (
      <EmberSnake parts={emberParts} frame={props.frame} calm={props.alwaysTrail} low={low} pose={props.spine ? EMBER_POSES.shop : undefined} trail={props.trail}>
        {props.hat && <group position={[0, 0.5, 0.06]} scale={1.3}><HatModel hat={props.hat} /></group>}
      </EmberSnake>
    );
  }
  if (spec && parts) {
    return (
      <SculptDragon spec={spec} parts={parts} frame={props.frame} calm={props.alwaysTrail} low={low} spine={props.spine} trail={props.trail}>
        {props.hat && <group position={[0, 0.5, 0.02]}><HatModel hat={props.hat} /></group>}
      </SculptDragon>
    );
  }
  // the mech, the dragons while they load, and the evolution stages; every other skin is the plain block snake
  const { shape } = props.skin;
  if (props.stage !== undefined || props.look || (shape && !BLOCK_SHAPES[shape])) return <ShapedSnake {...props} />;
  return <BlockSnake frame={props.frame} skin={props.skin} hat={props.hat} trail={props.trail} alwaysTrail={props.alwaysTrail} />;
}

const TRAIL_N = 70;

export function SnakeTrail({ trail, source, always }: { trail: TrailItem; source: React.RefObject<THREE.Vector3>; always?: boolean }) {
  const pts = useRef<THREE.Points>(null);
  const data = useMemo(() => {
    const pos = new Float32Array(TRAIL_N * 3).fill(-999);
    const col = new Float32Array(TRAIL_N * 3);
    const vel = new Float32Array(TRAIL_N * 3);
    const life = new Float32Array(TRAIL_N);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { pos, col, vel, life, g, next: 0, acc: 0, last: new THREE.Vector3(999, 0, 999) };
  }, []);
  const mat = useMemo(() => {
    const emoji = ['hearts', 'notes', 'leaves', 'petals', 'ghosts', 'coins', 'fire', 'snow', 'stars'].includes(trail.effect);
    return new THREE.PointsMaterial({
      size: trail.effect === 'smoke' ? 0.55 : emoji ? 0.42 : 0.3,
      map: spriteTexture(trail.effect),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: ['sparkle', 'fire', 'lightning', 'stars', 'pixels', 'rainbow'].includes(trail.effect) ? THREE.AdditiveBlending : THREE.NormalBlending,
      sizeAttenuation: true,
    });
  }, [trail]);
  useEffect(() => () => mat.dispose(), [mat]);
  const c = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const src = source.current;
    if (!src) return;
    const d = data;
    d.acc += delta;
    const moved = always || src.distanceTo(d.last) > 0.05;
    const rate = 0.035;
    while (d.acc > rate) {
      d.acc -= rate;
      if (!moved) continue;
      const i = d.next;
      d.next = (d.next + 1) % TRAIL_N;
      d.pos[i * 3] = src.x + (Math.random() - 0.5) * 0.4;
      d.pos[i * 3 + 1] = src.y + Math.random() * 0.3;
      d.pos[i * 3 + 2] = src.z + (Math.random() - 0.5) * 0.4;
      const up = trail.effect === 'snow' || trail.effect === 'leaves' || trail.effect === 'petals' ? -0.2 : 0.6;
      d.vel[i * 3] = (Math.random() - 0.5) * 0.6;
      d.vel[i * 3 + 1] = up * (0.5 + Math.random());
      d.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
      d.life[i] = 1;
      if (trail.effect === 'rainbow' || trail.effect === 'confetti') c.setHSL(Math.random(), 0.9, 0.6);
      else if (trail.effect === 'fire') c.setHSL(0.02 + Math.random() * 0.1, 1, 0.55);
      else if (['hearts', 'notes', 'leaves', 'petals', 'ghosts', 'coins', 'stars', 'snow'].includes(trail.effect)) c.set(trail.color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.12);
      else c.set(trail.color);
      d.col[i * 3] = c.r;
      d.col[i * 3 + 1] = c.g;
      d.col[i * 3 + 2] = c.b;
    }
    d.last.copy(src);
    for (let i = 0; i < TRAIL_N; i++) {
      if ((d.life[i] as number) <= 0) continue;
      d.life[i] = (d.life[i] as number) - delta * 0.9;
      const l = Math.max(0, d.life[i] as number);
      d.pos[i * 3] = (d.pos[i * 3] as number) + (d.vel[i * 3] as number) * delta;
      d.pos[i * 3 + 1] = (d.pos[i * 3 + 1] as number) + (d.vel[i * 3 + 1] as number) * delta;
      d.pos[i * 3 + 2] = (d.pos[i * 3 + 2] as number) + (d.vel[i * 3 + 2] as number) * delta;
      if (l <= 0) d.pos[i * 3 + 1] = -999;
      // fade by darkening (additive) or shrinking toward colour
      d.col[i * 3] = (d.col[i * 3] as number) * (0.985);
      d.col[i * 3 + 1] = (d.col[i * 3 + 1] as number) * (0.985);
      d.col[i * 3 + 2] = (d.col[i * 3 + 2] as number) * (0.985);
    }
    (d.g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (d.g.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    void state;
  });
  return <points ref={pts} geometry={data.g} material={mat} frustumCulled={false} />;
}
