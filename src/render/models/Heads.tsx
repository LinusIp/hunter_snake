/**
 * The faces of the concept skins. Origin = the head's cell centre, body mid-height at y = 0, the floor at
 * y = -0.5, looking down -z.
 *  - DragonHead: a big rounded head and snout with nostrils, a furrowed brow, large amber eyes, ridged horns.
 *  - CuteHead: the default cube face with big round eyes, blush cheeks and a flicking tongue.
 *  - PhoenixHead: a soft rounded head with lashes, a flame-feather crest and a gem.
 *  - MechHead: a screen face whose visor smile changes with the mood, a side port and an antenna.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SnakeFrame } from '../Snake.tsx';
import { clay, geo, gloss, glow, gradient, matte, merge, pillow, shared, taperedTube, wedge } from './clay.ts';
import { Eye } from './Eye.tsx';
import { newReaction, stepReaction, type Reaction } from './react.ts';
import { Burst } from './Breath.tsx';
import type { Look } from './looks.ts';
import { chamferBox, screwHeads } from './mech.ts';
import { featherGeo } from './feathers.ts';

export interface HeadProps {
  frame: () => SnakeFrame | null;
  look: Look;
  /** the head's clay (with the underside band) */
  mat: THREE.Material;
  calm?: boolean;
  low?: boolean;
}

function useReaction(frame: () => SnakeFrame | null, calm?: boolean): React.RefObject<Reaction> {
  const r = useRef<Reaction>(newReaction());
  useFrame((s, dt) => void stepReaction(r.current, frame(), s.clock.elapsedTime, dt, calm));
  return r;
}

// ================================================================ dragon

const D = {
  cranium: () => geo('d-cranium', () => pillow(new RoundedBoxGeometry(1.1, 0.98, 0.96, 6, 0.4), 0.06)),
  snout: () => geo('d-snout', () => pillow(wedge(0.66, 0.46, 0.84, 0.2, 0.16, 0.2, 6), 0.04)),
  nose: () => geo('d-nose', () => new THREE.SphereGeometry(0.5, 28, 18)),
  jaw: () => geo('d-jaw', () => wedge(0.58, 0.18, 0.74, 0.08, 0.22, 0, 4)),
  mouth: () => geo('d-mouth', () => new RoundedBoxGeometry(0.42, 0.1, 0.62, 2, 0.04)),
  cheek: () => geo('d-cheek', () => new THREE.SphereGeometry(0.25, 20, 14)),
  brow: () => geo('d-brow', () => pillow(wedge(0.42, 0.2, 0.44, 0.09, 0.15, 0.4, 5), 0.1)),
  nostril: () => geo('d-nostril', () => new THREE.SphereGeometry(0.05, 12, 8)),
  smile: () => geo('d-smile', () => new THREE.TorusGeometry(0.09, 0.014, 6, 16, Math.PI * 0.6)),
  fang: () => geo('d-fang', () => new THREE.ConeGeometry(0.035, 0.12, 8).rotateX(Math.PI)),
  horn: () =>
    geo('d-horn', () => {
      const along = 22;
      const around = 12;
      const g = taperedTube([[0, -0.1, 0.02], [0.03, 0.14, 0.08], [0.06, 0.33, 0.26], [0.07, 0.45, 0.52], [0.05, 0.52, 0.8]], 0.11, 0.014, around, along, 7, 0.18);
      return gradient(g, 'y', [[0, '#6b3f1d'], [0.35, '#8e5b2c'], [0.75, '#a87a45'], [1, '#7a4d26']], (i) => Math.floor(i / (around + 1)) / along);
    }),
};
/** A ram's horn: it leaves the skull backwards, curls down and round and ends pointing forward. */
const curledHorn = () =>
  geo('d-horn-curled', () => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI * 1.45;
      const r = 0.3 - i * 0.012;
      pts.push([0.06 + i * 0.018, 0.05 + Math.sin(a) * r, 0.05 + (1 - Math.cos(a)) * r * 0.9]);
    }
    return taperedTube(pts, 0.12, 0.02, 12, 24, 8, 0.14);
  });
/** Ice crystals: a long shard and two short ones, faceted. */
const crystalHorn = () =>
  geo('d-horn-crystal', () => {
    const shard = (len: number, r: number) => new THREE.CylinderGeometry(0, r, len, 6, 1).translate(0, len / 2, 0).toNonIndexed();
    const a = shard(0.62, 0.08).rotateX(0.55);
    const b = shard(0.36, 0.06).rotateX(0.9).rotateZ(-0.5).translate(0.06, 0, 0.05);
    const c = shard(0.3, 0.05).rotateX(0.2).rotateZ(0.45).translate(-0.05, 0, 0.02);
    const out = merge([a, b, c]);
    out.computeVertexNormals();
    return out;
  });
/** A short, soft, rounded horn (sakura). */
const softHorn = () => geo('d-horn-soft', () => taperedTube([[0, -0.08, 0], [0.02, 0.12, 0.08], [0.04, 0.26, 0.22]], 0.1, 0.045, 14, 12));
const petal = () => geo('d-petal', () => new THREE.SphereGeometry(0.07, 12, 8).scale(1, 0.35, 1.5).translate(0, 0, 0.08));
const shardGeo = () => geo('d-shard', () => new THREE.CylinderGeometry(0, 0.07, 0.42, 6, 1).translate(0, 0.21, 0));
const hornMat = () => shared('d-horn-mat', () => clay({ vertexColors: true, roughness: 0.5, sheen: 0.3 }));
const goldHornMat = () => shared('d-horn-gold', () => clay({ color: '#f0c25a', roughness: 0.3, metalness: 0.7, sheen: 0 }));
const mouthMat = () => matte('#4a0f12', 0.8);
const nostrilMat = () => matte('#3a0c0c', 0.9);

export function DragonHead({ frame, look, mat, calm, low, horns = 1, fierce = 1, breath = true, goldHorns = false, smoke = false }: HeadProps & { horns?: number; fierce?: number; breath?: boolean; goldHorns?: boolean; smoke?: boolean }) {
  const style = look.horn ?? 'ridged';
  const hornGeo = style === 'curled' ? curledHorn() : style === 'crystal' ? crystalHorn() : style === 'soft' ? softHorn() : D.horn();
  const tinted = useMemo(() => {
    if (!look.hornColor) return null;
    if (style === 'crystal') return new THREE.MeshPhysicalMaterial({ color: look.hornColor, roughness: 0.08, transmission: low ? 0 : 0.5, thickness: 0.3, clearcoat: 1, transparent: true, opacity: 0.9, emissive: look.hornColor, emissiveIntensity: 0.15, flatShading: true });
    return clay({ color: look.hornColor, roughness: style === 'ridged' ? 0.32 : 0.5, metalness: style === 'ridged' ? 0.6 : 0, low });
  }, [look.hornColor, style, low]);
  useEffect(() => () => tinted?.dispose(), [tinted]);
  const hornMaterial = goldHorns ? goldHornMat() : tinted ?? hornMat();
  const R = useReaction(frame, calm);
  const jaw = useRef<THREE.Group>(null);
  const brows = useRef<THREE.Group[]>([]);
  const chin = useMemo(() => clay({ color: look.band, low }), [look.band, low]);
  useEffect(() => () => chin.dispose(), [chin]);
  useFrame(() => {
    const r = R.current;
    if (jaw.current) jaw.current.rotation.x = -r.open * 0.62;
    brows.current.forEach((b) => {
      if (!b) return;
      // furrowed at rest; angrier when hunting, raised when it eats or is hurt
      const m = r.mood;
      b.rotation.z = 0.32 * fierce - Math.min(0, m) * 0.28 - Math.max(0, m) * 0.5;
      b.position.y = 0.48 + Math.min(0, m) * 0.04 + Math.max(0, m) * 0.07;
    });
  });
  return (
    <group position={[0, 0.02, 0.06]} scale={1.1}>
      {/* skull, cheeks and the long rounded snout */}
      <mesh geometry={D.cranium()} material={mat} position={[0, 0.24, 0.08]} castShadow />
      {[1, -1].map((s) => (
        <mesh key={s} geometry={D.cheek()} material={mat} position={[0.34 * s, -0.02, -0.1]} scale={[0.8, 0.75, 1.0]} castShadow />
      ))}
      <mesh geometry={D.snout()} material={mat} position={[0, 0.07, -0.68]} castShadow />
      {[1, -1].map((s) => (
        <mesh key={s} geometry={D.nostril()} material={nostrilMat()} position={[0.11 * s, 0.22, -1.06]} scale={[1.1, 0.7, 0.9]} rotation={[0.9, 0, 0]} />
      ))}
      {/* the smile at the corners of the mouth */}
      {[1, -1].map((s) => (
        <mesh key={s} geometry={D.smile()} material={nostrilMat()} position={[0.315 * s, -0.08, -0.5]} rotation={[0, (Math.PI / 2) * s, Math.PI * 1.05]} />
      ))}
      {/* the jaw, hinged at the back, with a dark mouth */}
      <group ref={jaw} position={[0, -0.14, -0.18]}>
        <mesh geometry={D.jaw()} material={mat} position={[0, -0.02, -0.44]} castShadow />
        <mesh geometry={D.mouth()} material={mouthMat()} position={[0, 0.06, -0.5]} />
        {[1, -1].map((s) => (
          <mesh key={s} geometry={D.fang()} material={gloss('#fff6e0')} position={[0.15 * s, 0.11, -0.72]} rotation={[Math.PI, 0, 0]} />
        ))}
      </group>
      {[1, -1].map((s) => (
        <mesh key={s} geometry={D.fang()} material={gloss('#fff6e0')} position={[0.17 * s, -0.12, -0.92]} />
      ))}
      {/* eyes under heavy brows */}
      {[1, -1].map((s, i) => (
        <group key={s} scale={[s, 1, 1]}>
          <group position={[0.27, 0.3, -0.4]} rotation={[0.05, 0.3, 0]}>
            <Eye r={0.18} iris={look.iris} sclera="#5a2a10" pupil={0.3} cap={1.2} lid={mat} rest={1.45} narrow={0.55} react={R} glow={look.eyeGlow ?? 0.22} />
          </group>
          <group ref={(g) => { if (g) brows.current[i] = g; }} position={[0.24, 0.48, -0.31]} rotation={[0, 0, 0.32]}>
            <mesh geometry={D.brow()} material={mat} rotation={[0.2, 0.2, 0]} castShadow />
          </group>
          {horns > 0 && <mesh geometry={hornGeo} material={hornMaterial} position={style === 'curled' ? [0.36, 0.55, 0.1] : [0.3, 0.6, 0.12]} rotation={style === 'curled' ? [0, 0.35, -0.2] : [0, 0.1, -0.06]} scale={horns} castShadow />}
        </group>
      ))}
      {look.crest === 'crystal' && [0, 1, 2, 3].map((i) => (
        <mesh key={i} geometry={shardGeo()} material={tinted ?? hornMat()} position={[0, 0.7 - i * 0.05, -0.15 + i * 0.2]} rotation={[0.5 + i * 0.15, 0, 0]} scale={1 - i * 0.18} castShadow />
      ))}
      {look.crest === 'blossom' && [[0.12, 0.72, -0.18], [-0.16, 0.7, -0.05], [0.02, 0.66, 0.16], [0.26, 0.58, 0.18], [-0.28, 0.6, 0.2]].map((p, i) => (
        <group key={i} position={p as [number, number, number]} rotation={[-0.3 + i * 0.1, i * 1.3, 0.1]} scale={1 - (i % 2) * 0.2}>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} geometry={petal()} material={matte(k % 2 ? '#ffd6e4' : '#ffe8f0', 0.55)} rotation={[0, (k / 5) * Math.PI * 2, 0]} />
          ))}
          <mesh geometry={D.nostril()} material={matte('#f6c84a', 0.5)} scale={1.1} />
        </group>
      ))}
      {/* the chin and throat take the underside colour */}
      <mesh geometry={D.cheek()} material={chin} position={[0, -0.28, 0.12]} scale={[1.6, 0.45, 1.6]} />
      {breath && <Burst frame={frame} at={[0, 0.0, -1.15]} dir={[0, 0.12, -1]} />}
      {smoke && [1, -1].map((s) => <Burst key={s} frame={frame} at={[0.13 * s, 0.34, -1.1]} dir={[0.25 * s, 1, -0.2]} colors={['#ffc56a', '#f3ece6', '#e6e0da', '#f4f1ee']} count={12} span={0} idle={4} size={0.2} speed={1.1} spread={0.25} />)}
    </group>
  );
}

// ================================================================ cute (the default snake)

const C = {
  head: () => geo('c-head', () => pillow(new RoundedBoxGeometry(0.98, 0.92, 0.94, 5, 0.24), 0.04)),
  blush: () => geo('c-blush', () => new THREE.SphereGeometry(0.1, 16, 10)),
  smile: () => geo('c-smile', () => new THREE.TorusGeometry(0.075, 0.018, 8, 20, Math.PI)),
  mouth: () => geo('c-mouth', () => new THREE.SphereGeometry(0.1, 16, 12)),
  tongue: () =>
    geo('c-tongue', () => {
      // a short pink tongue with a forked tip
      const s = new THREE.Shape();
      s.moveTo(-0.05, 0);
      s.lineTo(-0.05, 0.16);
      s.quadraticCurveTo(-0.06, 0.24, -0.035, 0.27);
      s.lineTo(0, 0.22);
      s.lineTo(0.035, 0.27);
      s.quadraticCurveTo(0.06, 0.24, 0.05, 0.16);
      s.lineTo(0.05, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 6 });
      return g.translate(0, 0, -0.015);
    }),
  brow: () => geo('c-brow', () => new THREE.CapsuleGeometry(0.022, 0.12, 4, 8).rotateZ(Math.PI / 2)),
  nub: () => geo('c-nub', () => new THREE.ConeGeometry(0.1, 0.22, 14)),
};
const blushMat = (c: string) => shared(`blush-${c}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, transparent: true, opacity: 0.75, depthWrite: false }));

export function CuteHead({ frame, look, mat, calm, nubs = 0, brows: alwaysBrows = false }: HeadProps & { nubs?: number; brows?: boolean }) {
  const R = useReaction(frame, calm);
  const tongue = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const smile = useRef<THREE.Mesh>(null);
  const browRefs = useRef<THREE.Mesh[]>([]);
  useFrame((s) => {
    const r = R.current;
    const t = s.clock.elapsedTime;
    const f = frame();
    if (tongue.current) {
      // the tongue pokes out, flicks, and tucks away when the mouth opens for food
      const still = !!f?.still;
      const flick = still ? 0 : Math.max(0, Math.sin(t * 22)) * (t % 2.2 < 0.5 ? 1 : 0);
      tongue.current.rotation.x = 0.35 + flick * 0.5;
      tongue.current.scale.setScalar(Math.max(0.001, 1 - r.open * 1.5));
    }
    if (mouth.current) mouth.current.scale.set(1.1 + r.open * 0.4, Math.max(0.02, r.open) * 1.1 + r.ate * 0.4, 0.35);
    if (smile.current) smile.current.visible = r.open < 0.2;
    browRefs.current.forEach((b, i) => {
      if (!b) return;
      const side = i === 0 ? 1 : -1;
      b.visible = alwaysBrows || Math.abs(r.mood) > 0.25;
      b.rotation.z = side * (-r.mood * 0.45 + (alwaysBrows ? 0.15 : 0));
      b.position.y = 0.33 + Math.max(0, r.mood) * 0.05;
    });
  });
  return (
    <group position={[0, 0.04, 0]}>
      <mesh geometry={C.head()} material={mat} castShadow />
      {[1, -1].map((s, i) => (
        <group key={s}>
          <group position={[0.22 * s, 0.1, -0.48]} scale={[1, 1.12, 0.75]}>
            <Eye r={0.125} iris="#151312" style="toon" cap={1.3} react={R} squashBlink />
          </group>
          {look.blush && <mesh geometry={C.blush()} material={blushMat(look.blush)} position={[0.34 * s, -0.06, -0.455]} scale={[1.1, 0.62, 0.3]} />}
          <mesh ref={(m) => { if (m) browRefs.current[i] = m; }} geometry={C.brow()} material={matte('#2a2118', 0.7)} position={[0.22 * s, 0.33, -0.47]} visible={false} />
          {nubs > 0 && <mesh geometry={C.nub()} material={matte('#8e5b2c', 0.5)} position={[0.26 * s, 0.5, 0.1]} rotation={[0.5, 0, -0.25 * s]} scale={nubs} castShadow />}
        </group>
      ))}
      <mesh ref={smile} geometry={C.smile()} material={matte('#2a1a12', 0.6)} position={[0, -0.06, -0.465]} rotation={[0, 0, Math.PI]} />
      <mesh ref={mouth} geometry={C.mouth()} material={mouthMat()} position={[0, -0.1, -0.46]} />
      <group ref={tongue} position={[0.02, -0.14, -0.46]} rotation={[0.35, 0, 0]}>
        <mesh geometry={C.tongue()} material={matte('#f0607a', 0.45)} rotation={[Math.PI, 0, 0]} />
      </group>
    </group>
  );
}

// ================================================================ phoenix

const PH = {
  head: () => geo('p-head', () => pillow(new RoundedBoxGeometry(0.94, 0.86, 0.86, 5, 0.36), 0.06)),
  snout: () => geo('p-snout', () => pillow(wedge(0.66, 0.42, 0.56, 0.18, 0.25, 0.3, 5), 0.05)),
  lash: () => geo('p-lash', () => new THREE.ConeGeometry(0.02, 0.11, 6).translate(0, 0.055, 0)),
  gem: () => geo('p-gem', () => new THREE.OctahedronGeometry(0.11, 0).scale(0.75, 1.2, 0.45)),
  smile: () => geo('p-smile', () => new THREE.TorusGeometry(0.14, 0.013, 6, 18, Math.PI * 0.5)),
};

export function PhoenixHead({ frame, look, mat, calm, low }: HeadProps) {
  const R = useReaction(frame, calm);
  const crest = useRef<THREE.Group>(null);
  const crestGeo = useMemo(() => featherGeo(0.62, 0.2, ['#d92a14', '#ee4a1c', '#ff9a2e']), []);
  const innerGeo = useMemo(() => featherGeo(0.52, 0.17, ['#f06a1e', '#ffb23a', '#ffe27a']), []);
  const featherMat = useMemo(() => clay({ vertexColors: true, emissive: '#ff7a1a', emissiveIntensity: 0.18, low }), [low]);
  useEffect(() => () => featherMat.dispose(), [featherMat]);
  useFrame((s) => {
    const r = R.current;
    const f = frame();
    if (crest.current) {
      // the crest bristles when angry and flutters all the time
      const t = s.clock.elapsedTime;
      const w = f?.still ? 0 : Math.sin(t * 6) * 0.05;
      crest.current.rotation.x = 0.05 + Math.min(0, r.mood) * 0.2 + w;
      crest.current.scale.setScalar(1 + r.ate * 0.15);
    }
  });
  const crestFeathers: [number, number, number, number][] = [
    // x, lean back, splay, scale
    [0, 0.15, 0, 1.25], [0.1, 0.35, -0.32, 1.1], [-0.1, 0.35, 0.32, 1.1], [0.2, 0.6, -0.75, 0.9], [-0.2, 0.6, 0.75, 0.9], [0, 0.85, 0, 0.95],
  ];
  return (
    <group position={[0, 0.08, 0]}>
      <mesh geometry={PH.head()} material={mat} position={[0, 0.18, 0.04]} castShadow />
      <mesh geometry={PH.snout()} material={mat} position={[0, 0.02, -0.5]} castShadow />
      {[1, -1].map((s) => (
        <mesh key={s} geometry={D.nostril()} material={nostrilMat()} position={[0.08 * s, 0.11, -0.78]} scale={[0.7, 0.5, 0.5]} />
      ))}
      <mesh geometry={PH.smile()} material={matte('#8a3510', 0.6)} position={[0, 0.04, -0.66]} rotation={[0.2, 0, Math.PI * 1.25]} />
      {[1, -1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          <group position={[0.24, 0.26, -0.33]} rotation={[0, 0.3, 0]}>
            <Eye r={0.15} iris={look.iris} sclera="#ffffff" pupil={0.34} cap={0.78} lid={mat} rest={1.2} narrow={0.6} react={R} glow={0.05} />
            {/* lashes at the outer corner */}
            {[0, 1].map((k) => (
              <mesh key={k} geometry={PH.lash()} material={matte('#2a1408', 0.5)} position={[0.11 + k * 0.025, 0.1 - k * 0.03, -0.07]} rotation={[0, 0, -0.5 - k * 0.35]} />
            ))}
          </group>
          {/* cheek feather tufts */}
          {[0, 1].map((k) => (
            <mesh key={k} geometry={crestGeo} material={featherMat} position={[0.42, 0.12 - k * 0.12, 0.12]} rotation={[-1.1 - k * 0.3, 0.5, -0.9]} scale={0.55 - k * 0.1} />
          ))}
        </group>
      ))}
      <group ref={crest} position={[0, 0.58, -0.05]}>
        {crestFeathers.map(([x, lean, splay, sc], i) => (
          <mesh key={i} geometry={i === 0 || i === 5 ? innerGeo : crestGeo} material={featherMat} position={[x, 0, 0.1 + 0.05 * Math.abs(x) + (i === 5 ? 0.15 : 0)]} rotation={[lean, 0, splay]} scale={sc} castShadow />
        ))}
        <mesh geometry={PH.gem()} material={gloss('#ffb12e', { emissive: '#ff8a00', emissiveIntensity: 0.35, metalness: 0.2 })} position={[0, -0.06, -0.32]} rotation={[-0.2, 0, 0]} />
      </group>
      <Burst frame={frame} at={[0, 0.05, -0.8]} dir={[0, 0.3, -1]} colors={['#fff7c2', '#ffd04a', '#ff8a1a', '#ff4d1a']} count={36} />
    </group>
  );
}

// ================================================================ mech

type Expr = 'smile' | 'blink' | 'open' | 'angry' | 'hurt' | 'happy';

function visorTexture(expr: Expr, color: string): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const key = `${expr}-${color}`;
  const hit = visorCache.get(key);
  if (hit) return hit;
  {
    const W = 256;
    const H = 180;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#000000';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.shadowColor = color;
    g.shadowBlur = 14;
    g.lineWidth = 17;
    const arc = (y: number, w: number, d: number) => {
      g.beginPath();
      g.moveTo(W / 2 - w, y);
      g.quadraticCurveTo(W / 2, y + d, W / 2 + w, y);
      g.stroke();
    };
    switch (expr) {
      case 'smile':
        arc(96, 66, 56);
        g.beginPath();
        g.moveTo(W / 2 - 74, 86);
        g.lineTo(W / 2 - 64, 98);
        g.moveTo(W / 2 + 74, 86);
        g.lineTo(W / 2 + 64, 98);
        g.stroke();
        break;
      case 'blink':
        arc(100, 64, 30);
        break;
      case 'happy':
        g.lineWidth = 13;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(W / 2 + s * 60 - 22, 70);
          g.quadraticCurveTo(W / 2 + s * 60, 40, W / 2 + s * 60 + 22, 70);
          g.stroke();
        }
        arc(110, 50, 44);
        break;
      case 'open':
        g.lineWidth = 12;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.arc(W / 2 + s * 58, 62, 12, 0, Math.PI * 2);
          g.fill();
        }
        g.beginPath();
        g.ellipse(W / 2, 122, 34, 26, 0, 0, Math.PI * 2);
        g.stroke();
        break;
      case 'angry':
        g.lineWidth = 14;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(W / 2 + s * 86, 48);
          g.lineTo(W / 2 + s * 30, 76);
          g.stroke();
        }
        g.beginPath();
        g.moveTo(W / 2 - 52, 128);
        g.lineTo(W / 2 + 52, 128);
        g.stroke();
        break;
      case 'hurt':
        g.lineWidth = 13;
        for (const s of [-1, 1]) {
          const x = W / 2 + s * 58;
          g.beginPath();
          g.moveTo(x - 18, 50);
          g.lineTo(x + 18, 86);
          g.moveTo(x + 18, 50);
          g.lineTo(x - 18, 86);
          g.stroke();
        }
        arc(138, 40, -26);
        break;
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    visorCache.set(key, t);
    return t;
  }
}
const visorCache = new Map<string, THREE.Texture>();

const M = {
  head: () => geo('m-head', () => chamferBox(1.0, 0.86, 0.92, 0.16, 0.035)),
  frame: () => geo('m-frame', () => chamferBox(1.02, 0.88, 0.14, 0.17, 0.03)),
  screen: () => geo('m-screen', () => new RoundedBoxGeometry(0.76, 0.56, 0.06, 3, 0.05)),
  visor: () => geo('m-visor', () => new THREE.PlaneGeometry(0.7, 0.5).rotateY(Math.PI)),
  port: () => geo('m-port', () => new THREE.CylinderGeometry(0.2, 0.22, 0.1, 28).rotateZ(Math.PI / 2)),
  portRing: () => geo('m-ring', () => new THREE.TorusGeometry(0.13, 0.028, 10, 32).rotateY(Math.PI / 2)),
  rod: () => geo('m-rod', () => new THREE.CylinderGeometry(0.025, 0.03, 0.42, 10)),
  tip: () => geo('m-tip', () => new THREE.CapsuleGeometry(0.045, 0.14, 4, 12)),
  screws: () =>
    geo('m-screws', () => {
      // heads round the face plate and on the cheeks
      const pts: [number, number, number, number][] = [];
      for (const x of [-0.43, 0.43]) for (const y of [-0.34, 0.34]) pts.push([x, y, 0, 0]);
      for (const x of [-0.2, 0.2]) pts.push([x, 0.37, 0, 0], [x, -0.37, 0, 0]);
      return screwHeads(pts, 0.03);
    }),
  neck: () => geo('m-neck', () => new THREE.TorusGeometry(0.34, 0.045, 10, 40).rotateX(Math.PI / 2)),
};

export function MechHead({ frame, look, mat, calm }: HeadProps) {
  const R = useReaction(frame, calm);
  const visorMat = useMemo(() => new THREE.MeshBasicMaterial({ map: visorTexture('smile', look.iris), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), [look.iris]);
  useEffect(() => () => visorMat.dispose(), [visorMat]);
  const antenna = useRef<THREE.Group>(null);
  const last = useRef<Expr>('smile');
  const dark = matte('#34383c', 0.45, 0.55);
  useFrame((s) => {
    const r = R.current;
    const f = frame();
    const expr: Expr = r.hit > 0.2 ? 'hurt' : r.open > 0.35 ? 'open' : r.angry && f?.raging ? 'angry' : r.ate > 0.2 ? 'happy' : r.blink > 0.5 ? 'blink' : 'smile';
    if (expr !== last.current) {
      last.current = expr;
      visorMat.map = visorTexture(expr, look.iris);
      visorMat.needsUpdate = true;
    }
    if (antenna.current) antenna.current.rotation.z = f?.still ? 0 : Math.sin(s.clock.elapsedTime * 5) * 0.08 + r.ate * 0.2;
  });
  return (
    <group position={[0, 0.1, 0]}>
      <mesh geometry={M.head()} material={dark} position={[0, 0.08, 0.06]} castShadow />
      <mesh geometry={M.frame()} material={mat} position={[0, 0.08, -0.36]} castShadow />
      <mesh geometry={M.screen()} material={gloss('#07090b', { roughness: 0.06 })} position={[0, 0.08, -0.42]} />
      <mesh geometry={M.visor()} material={visorMat} position={[0, 0.08, -0.456]} />
      <mesh geometry={M.screws()} material={matte('#2a2d30', 0.35, 0.8)} position={[0, 0.08, -0.44]} />
      {[1, -1].map((s) => (
        <group key={s} position={[0.5 * s, 0.06, 0.08]}>
          <mesh geometry={M.port()} material={dark} />
          <mesh geometry={M.portRing()} material={glow(look.iris, 2.2)} position={[0.055 * s, 0, 0]} />
          <mesh geometry={M.portRing()} material={gloss('#0b0d10')} position={[0.05 * s, 0, 0]} scale={[1, 0.5, 0.5]} />
        </group>
      ))}
      <group ref={antenna} position={[0.28, 0.5, 0.22]}>
        <mesh geometry={M.rod()} material={matte('#1d1f22', 0.4, 0.6)} position={[0, 0.2, 0]} />
        <mesh geometry={M.tip()} material={glow(look.iris, 2.4)} position={[0, 0.48, 0]} />
      </group>
      <mesh geometry={M.neck()} material={glow(look.iris, 2)} position={[0, -0.28, 0.3]} />
      <Burst frame={frame} at={[0, -0.1, -0.5]} dir={[0, 0.5, -1]} colors={['#e8ffff', '#7ff6ff', '#22d3ee', '#0e7490']} count={30} size={0.22} />
    </group>
  );
}

