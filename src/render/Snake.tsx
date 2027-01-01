import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { HatItem, SkinItem, TrailItem } from '../shared/catalog.ts';
import type { Dir, Vec } from '../game/types.ts';
import { patternTexture, shade, spriteTexture } from './textures.ts';
import { HatModel } from './Hats.tsx';
import { ShapedSnake } from './Shapes.tsx';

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
}

const MAX = 220;
const DIR_ANGLE: Record<Dir, number> = { UP: 0, RIGHT: -Math.PI / 2, DOWN: Math.PI, LEFT: Math.PI / 2 };

const bodyGeo = new RoundedBoxGeometry(0.86, 0.78, 0.86, 3, 0.2);
const headGeo = new RoundedBoxGeometry(0.98, 0.82, 1.0, 4, 0.26);
const snoutGeo = new RoundedBoxGeometry(0.78, 0.5, 0.4, 3, 0.16);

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
    m.roughness = 0.35;
    m.metalness = 0.1;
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
    head.emissiveIntensity = 0.12;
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

/** Colour for a body segment: gradients, bands and rainbows are per-segment colours. */
function segmentColor(skin: SkinItem, i: number, n: number, t: number, out: THREE.Color): THREE.Color {
  const hasMap = !!patternTexture(skin.pattern, skin.body, skin.accent) && skin.pattern !== 'metal' && skin.pattern !== 'ice';
  const taper = 1 - Math.min(0.25, i * 0.012);
  switch (skin.pattern) {
    case 'bands':
      out.set(i % 3 === 2 ? skin.accent : i % 3 === 1 ? shade(skin.body, 8) : skin.body);
      break;
    case 'gradient':
      out.set(skin.head).lerp(new THREE.Color(skin.body), Math.min(1, i / Math.max(4, n - 1)));
      break;
    case 'rainbow':
      out.setHSL(((i * 0.07 - t * 0.15) % 1 + 1) % 1, 0.85, 0.58);
      break;
    case 'holo':
      out.setHSL(((i * 0.04 + t * 0.1) % 1 + 1) % 1, 0.6, 0.82);
      break;
    case 'metal':
    case 'ice':
      out.set(skin.body);
      break;
    default:
      if (hasMap) out.set('#ffffff');
      else out.set(skin.body);
  }
  return out.multiplyScalar(taper);
}

export function SnakeBody(props: { frame: () => SnakeFrame; skin: SkinItem; hat?: HatItem | null; trail?: TrailItem | null; alwaysTrail?: boolean }) {
  return props.skin.shape ? <ShapedSnake {...props} /> : <ClassicSnake {...props} />;
}

function ClassicSnake({ frame, skin, hat, trail, alwaysTrail }: { frame: () => SnakeFrame; skin: SkinItem; hat?: HatItem | null; trail?: TrailItem | null; alwaysTrail?: boolean }) {
  const mats = useMemo(() => makeSkinMaterials(skin), [skin]);
  useEffect(() => () => mats.dispose(), [mats]);
  const inst = useRef<THREE.InstancedMesh>(null);
  const spikes = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.Group>(null);
  const tongue = useRef<THREE.Mesh>(null);
  const aura = useRef<THREE.Mesh>(null);
  const shield = useRef<THREE.Mesh>(null);
  const lids = useRef<THREE.Group>(null);
  const yaw = useRef(0);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), c: new THREE.Color(), e: new THREE.Euler() }), []);
  const tail = useRef(new THREE.Vector3());
  const spikeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: skin.accent, roughness: 0.4 }), [skin]);
  useEffect(() => () => spikeMat.dispose(), [spikeMat]);

  useFrame((state, delta) => {
    const f = frame();
    const t = state.clock.elapsedTime;
    mats.animate(t);
    const n = f.segments.length;
    const ease = f.t * f.t * (3 - 2 * f.t);
    const mesh = inst.current;
    const sp = spikes.current;
    if (!mesh || !sp) return;
    let spikeCount = 0;
    for (let i = 1; i < Math.min(n, MAX); i++) {
      const cur = f.segments[i] as Vec;
      const prev = f.prev[i] ?? cur;
      const jump = Math.abs(cur.x - prev.x) + Math.abs(cur.z - prev.z) > 1.5;
      const x = jump ? cur.x : prev.x + (cur.x - prev.x) * ease;
      const z = jump ? cur.z : prev.z + (cur.z - prev.z) * ease;
      const wob = f.alive && !f.still ? Math.sin(t * 8 - i * 0.7) * 0.03 : 0;
      const sc = Math.max(0.58, 0.96 - i * 0.012) * (i === n - 1 ? 0.78 : 1) * (1 + gulp(f, i));
      tmp.p.set(x, wob, z);
      tmp.s.set(sc, sc, sc);
      tmp.q.identity();
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      mesh.setMatrixAt(i - 1, tmp.m);
      mesh.setColorAt(i - 1, segmentColor(skin, i, n, t, tmp.c));
      if (i % 2 === 1 && i < n - 1) {
        tmp.p.set(x, wob + 0.42 * sc, z);
        tmp.s.set(sc, sc, sc);
        tmp.m.compose(tmp.p, tmp.q, tmp.s);
        sp.setMatrixAt(spikeCount++, tmp.m);
      }
      if (i === n - 1) tail.current.set(x, 0.1, z);
    }
    mesh.count = Math.max(0, Math.min(n, MAX) - 1);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    sp.count = spikeCount;
    sp.instanceMatrix.needsUpdate = true;

    const h = head.current;
    if (h && n) {
      const cur = f.segments[0] as Vec;
      const prev = f.prev[0] ?? cur;
      const jump = f.teleported || Math.abs(cur.x - prev.x) + Math.abs(cur.z - prev.z) > 1.5;
      h.position.set(jump ? cur.x : prev.x + (cur.x - prev.x) * ease, 0.04 + (f.alive ? Math.sin(t * 8) * 0.03 : -0.1), jump ? cur.z : prev.z + (cur.z - prev.z) * ease);
      // turn smoothly
      const target = DIR_ANGLE[f.dir];
      let d = target - yaw.current;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      yaw.current += d * Math.min(1, delta * 18);
      h.rotation.y = yaw.current;
      const bite = f.still ? 0 : Math.max(0, 1 - f.eatAge * 5);
      h.scale.set(1 + bite * 0.18, 1 - bite * 0.1, 1 + bite * 0.18);
      const hit = f.still ? 0 : Math.max(0, 1 - f.hitAge * 2.5);
      h.position.x += Math.sin(t * 70) * 0.09 * hit;
      const visible = !f.invincible || Math.floor(t * 12) % 2 === 0;
      h.visible = visible;
      mesh.visible = visible;
    }
    if (tongue.current) {
      const flick = (t % 2.2) < 0.35 ? Math.sin(((t % 2.2) / 0.35) * Math.PI) : 0;
      tongue.current.scale.set(1, 0.2 + flick, 1);
      tongue.current.visible = flick > 0.02;
    }
    if (lids.current) lids.current.scale.y = (t % 3.7) < 0.12 ? 0.1 : 1;
    if (aura.current) {
      aura.current.visible = f.raging;
      const s = 1.25 + Math.sin(t * 14) * 0.08;
      aura.current.scale.set(s, s, s);
    }
    if (shield.current) {
      shield.current.visible = f.shielded;
      shield.current.rotation.y = t * 1.5;
    }
  });

  return (
    <group>
      <instancedMesh ref={inst} args={[bodyGeo, mats.body, MAX]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={spikes} args={[undefined, spikeMat, MAX]} frustumCulled={false}>
        <coneGeometry args={[0.13, 0.3, 4]} />
      </instancedMesh>
      <group ref={head}>
        <mesh geometry={headGeo} material={mats.head} castShadow />
        <mesh geometry={snoutGeo} material={mats.head} position={[0, -0.1, -0.56]} castShadow />
        {/* nostrils */}
        <mesh position={[0.14, 0.02, -0.77]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#111" />
        </mesh>
        <mesh position={[-0.14, 0.02, -0.77]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#111" />
        </mesh>
        {/* eyes */}
        <group ref={lids}>
          {[0.27, -0.27].map((x) => (
            <group key={x} position={[x, 0.24, -0.3]}>
              <mesh>
                <sphereGeometry args={[0.17, 16, 16]} />
                <meshStandardMaterial color="#ffffff" roughness={0.2} />
              </mesh>
              <mesh position={[0, 0, -0.12]} scale={[0.7, 1.15, 0.7]}>
                <sphereGeometry args={[0.09, 12, 12]} />
                <meshStandardMaterial color={skin.eye} emissive={skin.eye} emissiveIntensity={0.35} roughness={0.2} />
              </mesh>
              <mesh position={[0.04, 0.05, -0.18]}>
                <sphereGeometry args={[0.03, 8, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}
        </group>
        <mesh ref={tongue} position={[0, -0.16, -0.82]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.05, 0.42, 4]} />
          <meshStandardMaterial color="#ff0033" emissive="#990022" emissiveIntensity={0.5} />
        </mesh>
        <mesh ref={aura} visible={false}>
          <sphereGeometry args={[0.6, 16, 16]} />
          <meshBasicMaterial color="#f97316" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh ref={shield} visible={false}>
          <icosahedronGeometry args={[0.75, 1]} />
          <meshBasicMaterial color="#60a5fa" transparent opacity={0.25} wireframe />
        </mesh>
        {hat && (
          <group position={[0, 0.41, -0.05]}>
            <HatModel hat={hat} />
          </group>
        )}
      </group>
      {trail && <SnakeTrail trail={trail} source={tail} always={alwaysTrail} />}
    </group>
  );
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
      else if (['hearts', 'notes', 'leaves', 'petals', 'ghosts', 'coins', 'stars', 'snow'].includes(trail.effect)) c.set('#ffffff').lerp(new THREE.Color(trail.color), 0.15);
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
