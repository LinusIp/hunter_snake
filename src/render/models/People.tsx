/**
 * The humans, matched to docs/concepts/07-villagers-knights.webp: chunky clay toy people with big heads,
 * small bodies, dot eyes and rosy cheeks. Feet at y = 0, facing +z, about one cell tall.
 *  knight (plumed helmet, shield, cape) · farmer (straw hat, pitchfork) · guard (kettle helmet, scarf, spear)
 *  woman (headscarf, apron) · traveller (hood, satchel) · beret (mustache, vest, feathered beret)
 * Acts: idle, walk, flee (arms up, running), cower (crouched, hands over head, trembling) and squash (eaten).
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { geo, merge, pillow, shared } from './clay.ts';

export type PersonKind = 'knight' | 'farmer' | 'guard' | 'woman' | 'traveller' | 'beret';
export const PEOPLE: PersonKind[] = ['knight', 'farmer', 'guard', 'woman', 'traveller', 'beret'];
export type Act = 'idle' | 'walk' | 'flee' | 'cower' | 'squash';

/** Plain clay for people (standard material: there can be a crowd of them on a phone). */
const pm = (color: string, roughness = 0.66, metalness = 0) =>
  shared(`person-${color}-${roughness}-${metalness}`, () => new THREE.MeshStandardMaterial({ color, roughness, metalness }));
const vc = () => shared('person-vc', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 }));
const eyeMat = () => shared('person-eye', () => new THREE.MeshPhysicalMaterial({ color: '#17120f', roughness: 0.12, clearcoat: 1 }));
const white = () => shared('person-white', () => new THREE.MeshBasicMaterial({ color: '#ffffff' }));
const blushMat = () => shared('person-blush', () => new THREE.MeshStandardMaterial({ color: '#f08a7e', roughness: 0.9, transparent: true, opacity: 0.6, depthWrite: false }));
const steel = () => pm('#b9bec6', 0.32, 0.75);

const SKIN = '#f2c29c';
const BOOT = '#5b3a22';
const BELT = '#6b4226';
const GOLD = '#d2a23a';

const G = {
  head: () => geo('pp-head', () => new THREE.SphereGeometry(0.265, 32, 24)),
  ear: () => geo('pp-ear', () => new THREE.SphereGeometry(0.06, 12, 10)),
  nose: () => geo('pp-nose', () => new THREE.SphereGeometry(0.045, 12, 10)),
  eye: () => geo('pp-eye', () => new THREE.SphereGeometry(0.036, 14, 10)),
  shine: () => geo('pp-shine', () => new THREE.SphereGeometry(0.011, 8, 6)),
  cheek: () => geo('pp-cheek', () => new THREE.SphereGeometry(0.048, 12, 8)),
  smile: () => geo('pp-smile', () => new THREE.TorusGeometry(0.035, 0.008, 6, 14, Math.PI)),
  mouthO: () => geo('pp-mouth', () => new THREE.SphereGeometry(0.03, 12, 8)),
  brow: () => geo('pp-brow', () => new THREE.CapsuleGeometry(0.012, 0.06, 4, 6).rotateZ(Math.PI / 2)),
  torso: () => geo('pp-torso', () => pillow(new RoundedBoxGeometry(0.4, 0.34, 0.3, 4, 0.12), 0.08)),
  skirt: () => geo('pp-skirt', () => new THREE.CylinderGeometry(0.19, 0.3, 0.4, 28, 1)),
  robe: () => geo('pp-robe', () => new THREE.CylinderGeometry(0.2, 0.27, 0.42, 28, 1)),
  belt: () => geo('pp-belt', () => new THREE.CylinderGeometry(0.205, 0.205, 0.055, 28, 1, true)),
  buckle: () => geo('pp-buckle', () => new RoundedBoxGeometry(0.09, 0.07, 0.03, 2, 0.01)),
  leg: () => geo('pp-leg', () => new THREE.CapsuleGeometry(0.065, 0.06, 4, 10)),
  boot: () => geo('pp-boot', () => pillow(new RoundedBoxGeometry(0.13, 0.09, 0.18, 3, 0.04), 0.1)),
  arm: () => geo('pp-arm', () => new THREE.CapsuleGeometry(0.055, 0.14, 4, 10).translate(0, -0.08, 0)),
  hand: () => geo('pp-hand', () => new THREE.SphereGeometry(0.06, 14, 10)),
  hair: () => geo('pp-hair', () => new THREE.SphereGeometry(0.275, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
  // knight
  helm: () => geo('pp-helm', () => new THREE.SphereGeometry(0.3, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.62)),
  visor: () =>
    geo('pp-visor', () => {
      const g = new THREE.CylinderGeometry(0.305, 0.305, 0.12, 28, 1, true, -0.95, 1.9);
      return g;
    }),
  slit: () => geo('pp-slit', () => new RoundedBoxGeometry(0.036, 0.085, 0.02, 2, 0.01)),
  cheekGuard: () => geo('pp-guard', () => pillow(new RoundedBoxGeometry(0.08, 0.2, 0.2, 3, 0.035), 0.1)),
  plume: () => geo('pp-plume', () => new THREE.CapsuleGeometry(0.07, 0.16, 6, 12).rotateX(-0.5)),
  shield: () =>
    geo('pp-shield', () => {
      const s = new THREE.Shape();
      s.moveTo(-0.17, 0.2);
      s.quadraticCurveTo(0, 0.25, 0.17, 0.2);
      s.lineTo(0.17, 0.02);
      s.quadraticCurveTo(0.15, -0.18, 0, -0.26);
      s.quadraticCurveTo(-0.15, -0.18, -0.17, 0.02);
      s.closePath();
      const face = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2, curveSegments: 12 });
      // quartered cream and blue, with a steel rim
      const f = face.toNonIndexed();
      const pos = f.attributes.position as THREE.BufferAttribute;
      const col = new Float32Array(pos.count * 3);
      const blue = new THREE.Color('#4f86c6');
      const cream = new THREE.Color('#efe4cc');
      const rim = new THREE.Color('#aeb4bd');
      for (let i = 0; i < pos.count; i += 3) {
        let cx = 0;
        let cy = 0;
        let cz = 0;
        for (let k = 0; k < 3; k++) {
          cx += pos.getX(i + k) / 3;
          cy += pos.getY(i + k) / 3;
          cz += pos.getZ(i + k) / 3;
        }
        const edge = cz < 0.025 || cz > 0.035;
        const inner = Math.abs(cx) < 0.14 && cy < 0.19 && cy > -0.2 + Math.abs(cx) * 0.6;
        const c = edge && !inner ? rim : !inner ? rim : (cx > 0) === (cy > 0.02) ? blue : cream;
        for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
      }
      f.setAttribute('color', new THREE.BufferAttribute(col, 3));
      f.deleteAttribute('uv');
      f.computeVertexNormals();
      return f;
    }),
  cape: () =>
    geo('pp-cape', () => {
      const g = new THREE.CylinderGeometry(0.2, 0.3, 0.42, 20, 4, true, Math.PI * 0.62, Math.PI * 0.76);
      return g;
    }),
  collar: () => geo('pp-collar', () => new THREE.TorusGeometry(0.17, 0.05, 10, 24).rotateX(Math.PI / 2)),
  // farmer
  brim: () => geo('pp-brim', () => new THREE.CylinderGeometry(0.44, 0.46, 0.04, 36)),
  crown: () => geo('pp-crown', () => pillow(new THREE.CylinderGeometry(0.22, 0.25, 0.18, 28, 2), 0.05)),
  band: () => geo('pp-band', () => new THREE.CylinderGeometry(0.252, 0.252, 0.05, 28, 1, true)),
  bib: () => geo('pp-bib', () => pillow(new RoundedBoxGeometry(0.24, 0.16, 0.06, 2, 0.02), 0.1)),
  button: () => geo('pp-button', () => new THREE.SphereGeometry(0.022, 10, 8)),
  shaft: () => geo('pp-shaft', () => new THREE.CylinderGeometry(0.02, 0.022, 0.86, 10)),
  fork: () =>
    geo('pp-fork', () => {
      const bar = new THREE.CapsuleGeometry(0.016, 0.16, 4, 8).rotateZ(Math.PI / 2);
      const tines = [-0.08, 0, 0.08].map((x) => new THREE.CapsuleGeometry(0.014, 0.16, 4, 8).translate(x, 0.09, 0));
      const out = merge([bar, ...tines].map((g) => g.toNonIndexed()));
      out.deleteAttribute('uv');
      return out;
    }),
  // guard
  kettle: () => geo('pp-kettle', () => new THREE.SphereGeometry(0.29, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
  kettleBrim: () => geo('pp-kettle-brim', () => new THREE.TorusGeometry(0.3, 0.04, 10, 36).rotateX(Math.PI / 2)),
  ridge: () => geo('pp-ridge', () => new THREE.TorusGeometry(0.29, 0.025, 8, 24, Math.PI).rotateY(Math.PI / 2)),
  scarf: () => geo('pp-scarf', () => new THREE.TorusGeometry(0.16, 0.075, 12, 26).rotateX(Math.PI / 2)),
  panel: () => geo('pp-panel', () => pillow(new RoundedBoxGeometry(0.15, 0.3, 0.05, 2, 0.02), 0.1)),
  spearTip: () => geo('pp-spear', () => new THREE.OctahedronGeometry(0.07, 0).scale(0.8, 2.0, 0.35)),
  // woman
  scarfHood: () => geo('pp-kerchief', () => shell(0.295, 0.78, Math.PI * 0.68, 0.18)),
  knot: () => geo('pp-knot', () => new THREE.SphereGeometry(0.07, 12, 10)),
  apron: () => geo('pp-apron', () => pillow(new RoundedBoxGeometry(0.26, 0.3, 0.04, 2, 0.03), 0.08)),
  fringe: () => geo('pp-fringe', () => new THREE.SphereGeometry(0.278, 28, 14, Math.PI / 2 - 1.1, 2.2, Math.PI * 0.14, Math.PI * 0.2)),
  // traveller
  hood: () => geo('pp-hood', () => shell(0.33, 0.74, Math.PI * 0.82, 0.2, 0.9)),
  strap: () => geo('pp-strap', () => new THREE.TorusGeometry(0.22, 0.022, 8, 30).scale(1, 1.15, 0.78)),
  bag: () => geo('pp-bag', () => pillow(new RoundedBoxGeometry(0.15, 0.13, 0.07, 3, 0.03), 0.12)),
  // beret
  beret: () => geo('pp-beret', () => new THREE.SphereGeometry(0.31, 30, 16).scale(1, 0.38, 1)),
  feather: () => geo('pp-feather', () => new THREE.SphereGeometry(0.1, 14, 10).scale(0.45, 1, 0.18)),
  stache: () => geo('pp-stache', () => new THREE.CapsuleGeometry(0.03, 0.08, 4, 10).rotateZ(Math.PI / 2)),
  vest: () => geo('pp-vest', () => pillow(new RoundedBoxGeometry(0.42, 0.33, 0.31, 4, 0.12), 0.08)),
  // crown for the boss
  crownRing: () => geo('pp-crown-ring', () => new THREE.CylinderGeometry(0.2, 0.22, 0.12, 24, 1, true)),
  crownTip: () => geo('pp-crown-tip', () => new THREE.SphereGeometry(0.035, 10, 8)),
};

/** A sphere shell down to `thetaMax`, with a round hole for the face (centred on +z, tipped down by `tilt`). */
function shell(r: number, hole: number, thetaMax: number, tilt = 0.1, point = 0): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, 64, 40, 0, Math.PI * 2, 0, thetaMax);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const dir = new THREE.Vector3(0, -Math.sin(tilt), Math.cos(tilt));
  const v = new THREE.Vector3();
  const idx = g.index as THREE.BufferAttribute;
  const keep: number[] = [];
  for (let i = 0; i < idx.count; i += 3) {
    v.set(0, 0, 0);
    for (let k = 0; k < 3; k++) v.add(new THREE.Vector3().fromBufferAttribute(pos, idx.getX(i + k)));
    if (v.normalize().angleTo(dir) > hole) keep.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
  }
  g.setIndex(keep);
  if (point) for (let i = 0; i < pos.count; i++) if (pos.getY(i) > r * 0.6) pos.setY(i, pos.getY(i) + (pos.getY(i) - r * 0.6) * point);
  g.computeVertexNormals();
  return g;
}

interface Outfit {
  shirt: string;
  pants: string;
  sleeve: string;
  hair?: string;
  skin?: string;
}
const OUTFITS: Record<PersonKind, Outfit> = {
  knight: { shirt: '#3f6fae', pants: '#3f6fae', sleeve: '#3f6fae' },
  farmer: { shirt: '#4d7fc0', pants: '#4d7fc0', sleeve: '#f1e5cb', hair: '#5a3620' },
  guard: { shirt: '#3f6fae', pants: '#f0e4cb', sleeve: '#f0e4cb' },
  woman: { shirt: '#5d8a5a', pants: '#5d8a5a', sleeve: '#f1e5cb', hair: '#6b4024' },
  traveller: { shirt: '#7a5236', pants: '#6a4630', sleeve: '#7a5236' },
  beret: { shirt: '#f1e5cb', pants: '#a9432f', sleeve: '#f1e5cb', hair: '#5a3620' },
};

export interface PersonProps {
  kind: PersonKind;
  /** a fixed act, or a getter read every frame (no re-render) */
  act?: Act | (() => Act);
  seed?: number;
  /** seconds since the squash started (for the eaten remnant) */
  squashAge?: () => number;
  angry?: boolean;
  glowEyes?: string;
  crown?: boolean;
  tunic?: string;
}

export function PersonModel({ kind, act = 'idle', seed = 0, squashAge, angry, glowEyes, crown, tunic }: PersonProps) {
  const o = OUTFITS[kind];
  const shirt = tunic ?? o.shirt;
  const root = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const legs = useRef<THREE.Group[]>([]);
  const arms = useRef<THREE.Group[]>([]);
  const eyes = useRef<THREE.Group>(null);
  const smile = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const cape = useRef<THREE.Mesh>(null);
  const getAct = useMemo(() => (typeof act === 'function' ? act : () => act), [act]);
  const held = kind === 'farmer' || kind === 'guard';
  useFrame((s) => {
    const t = s.clock.elapsedTime + seed * 1.37;
    const a = getAct();
    const g = root.current;
    const b = bodyRef.current;
    if (!g || !b) return;
    let bob = 0;
    let lean = 0;
    let crouch = 0;
    let shake = 0;
    let legSwing = 0;
    let armL = 0;
    let armR = 0;
    let armZ = 0;
    let scared = 0;
    let sq = 0;
    if (a === 'walk') {
      const w = t * 9;
      legSwing = Math.sin(w) * 0.5;
      armL = -Math.sin(w) * 0.45;
      armR = Math.sin(w) * 0.45;
      bob = Math.abs(Math.cos(w)) * 0.035;
      lean = 0.06;
    } else if (a === 'flee') {
      // running away, arms up and waving
      const w = t * 16;
      legSwing = Math.sin(w) * 0.85;
      armL = -2.7 + Math.sin(w * 1.1) * 0.35;
      armR = -2.7 - Math.sin(w * 1.1) * 0.35;
      armZ = 0.25;
      bob = Math.abs(Math.cos(w)) * 0.07;
      lean = 0.22;
      scared = 1;
    } else if (a === 'cower') {
      // crouched, hands over the head, trembling
      crouch = 1;
      armL = -2.5;
      armR = -2.5;
      armZ = -0.5;
      shake = Math.sin(t * 46) * 0.018;
      scared = 1;
    } else if (a === 'squash') {
      sq = Math.min(1, (squashAge?.() ?? 0) / 0.22);
      scared = 1;
      armZ = 1.2 * sq;
    } else {
      bob = Math.sin(t * 2.2) * 0.008;
      armL = Math.sin(t * 1.6) * 0.05;
      armR = -armL;
    }
    g.position.set(shake, bob - crouch * 0.1, 0);
    // eaten: flattened like clay, then spread out
    g.scale.set(1 + sq * 0.55, 1 - crouch * 0.18 - sq * 0.85, 1 + sq * 0.55);
    b.rotation.x = lean + crouch * 0.25;
    legs.current.forEach((l, i) => {
      if (l) l.rotation.x = (i ? -legSwing : legSwing) - crouch * 0.6;
    });
    arms.current.forEach((r, i) => {
      if (!r) return;
      // the hand holding a tool only half follows
      const k = held && i === 0 && a !== 'flee' && a !== 'cower' ? 0.3 : 1;
      r.rotation.x = (i ? armR : armL) * k;
      r.rotation.z = (i ? -1 : 1) * (0.18 + armZ);
    });
    if (eyes.current) {
      const blink = (t % 3.6) < 0.1 ? 0.15 : 1;
      eyes.current.scale.set(1 + scared * 0.15, (1 + scared * 0.3) * (crouch ? 0.25 : blink), 1);
    }
    if (smile.current) smile.current.visible = !scared && !angry;
    if (mouth.current) mouth.current.visible = !!scared;
    if (cape.current) cape.current.rotation.x = -0.1 - (a === 'flee' ? 0.5 : a === 'walk' ? 0.15 : 0) + Math.sin(t * 6) * 0.03;
  });

  const skin = pm(o.skin ?? SKIN, 0.6);
  const robe = kind === 'woman' || kind === 'traveller';
  return (
    <group ref={root}>
      {/* legs and boots */}
      {[0.095, -0.095].map((x, i) => (
        <group key={x} ref={(g) => { if (g) legs.current[i] = g; }} position={[x, 0.17, 0]}>
          {!robe && <mesh geometry={G.leg()} material={pm(o.pants)} position={[0, -0.06, 0]} castShadow />}
          <mesh geometry={G.boot()} material={pm(BOOT, 0.7)} position={[0, -0.125, 0.025]} castShadow />
        </group>
      ))}
      <group ref={bodyRef} position={[0, 0.17, 0]}>
        {/* torso */}
        {kind === 'woman' ? (
          <>
            <mesh geometry={G.skirt()} material={pm(shirt)} position={[0, 0.1, 0]} castShadow />
            <mesh geometry={G.torso()} material={pm(shirt)} position={[0, 0.27, 0]} scale={[0.88, 0.7, 0.9]} castShadow />
            <mesh geometry={G.apron()} material={pm('#f1e5cb')} position={[0, 0.08, 0.255]} rotation={[-0.27, 0, 0]} />
            <mesh geometry={G.apron()} material={pm('#f1e5cb')} position={[0, 0.27, 0.13]} scale={[0.75, 0.55, 1]} />
          </>
        ) : kind === 'traveller' ? (
          <>
            <mesh geometry={G.robe()} material={pm(shirt)} position={[0, 0.14, 0]} castShadow />
            <mesh geometry={G.strap()} material={pm('#8a5a34')} position={[0, 0.2, 0]} rotation={[0, 0, 0.7]} />
            <mesh geometry={G.bag()} material={pm('#9a6a40')} position={[-0.15, 0.02, 0.18]} rotation={[0, 0.3, 0]} castShadow />
          </>
        ) : (
          <>
            <mesh geometry={kind === 'beret' ? G.torso() : G.torso()} material={pm(shirt)} position={[0, 0.17, 0]} castShadow />
            <mesh geometry={G.belt()} material={pm(BELT)} position={[0, 0.06, 0]} scale={[1.02, 1, 0.78]} />
            <mesh geometry={G.buckle()} material={pm(GOLD, 0.35, 0.6)} position={[0, 0.06, 0.16]} />
          </>
        )}
        {kind === 'farmer' && (
          <>
            <mesh geometry={G.bib()} material={pm(shirt)} position={[0, 0.27, 0.14]} />
            {[0.08, -0.08].map((x) => (
              <mesh key={x} geometry={G.button()} material={pm(GOLD, 0.35, 0.6)} position={[x, 0.32, 0.175]} />
            ))}
            <mesh geometry={G.torso()} material={pm(o.sleeve)} position={[0, 0.25, -0.01]} scale={[0.92, 0.5, 0.92]} />
          </>
        )}
        {kind === 'guard' && (
          <>
            <mesh geometry={G.panel()} material={pm('#f0e4cb')} position={[0, 0.18, 0.15]} />
            <mesh geometry={G.scarf()} material={pm('#3f6fae')} position={[0, 0.33, 0]} />
          </>
        )}
        {kind === 'beret' && (
          <>
            <mesh geometry={G.vest()} material={pm('#7a5030')} position={[0, 0.17, -0.005]} scale={[1.02, 0.98, 1.0]} />
            <mesh geometry={G.panel()} material={pm(o.shirt)} position={[0, 0.2, 0.162]} scale={[0.9, 0.95, 1]} />
            <mesh geometry={G.belt()} material={pm(BELT)} position={[0, 0.06, 0]} scale={[1.05, 1, 0.8]} />
            <mesh geometry={G.buckle()} material={pm(GOLD, 0.35, 0.6)} position={[0, 0.06, 0.17]} />
          </>
        )}
        {kind === 'knight' && (
          <>
            <mesh geometry={G.collar()} material={pm('#c8402e')} position={[0, 0.33, 0]} />
            <mesh ref={cape} geometry={G.cape()} material={shared('person-cape', () => new THREE.MeshStandardMaterial({ color: '#c8402e', roughness: 0.7, side: THREE.DoubleSide }))} position={[0, 0.14, -0.02]} castShadow />
          </>
        )}
        {/* arms: 0 = right (tool hand), 1 = left */}
        {[1, -1].map((side, i) => (
          <group key={side} ref={(g) => { if (g) arms.current[i] = g; }} position={[0.215 * side, 0.29, 0]}>
            <mesh geometry={G.arm()} material={pm(o.sleeve)} castShadow />
            <mesh geometry={G.hand()} material={skin} position={[0, -0.19, 0.01]} />
            {i === 0 && kind === 'farmer' && (
              <group position={[0.02, -0.19, 0.06]} rotation={[0.08, 0, -0.42]}>
                <mesh geometry={G.shaft()} material={pm('#8a5a2e', 0.75)} position={[0, 0.12, 0]} />
                <mesh geometry={G.fork()} material={steel()} position={[0, 0.56, 0]} />
              </group>
            )}
            {i === 0 && kind === 'guard' && (
              <group position={[0.02, -0.19, 0.06]} rotation={[0.05, 0, -0.4]}>
                <mesh geometry={G.shaft()} material={pm('#8a5a2e', 0.75)} position={[0, 0.16, 0]} scale={[1, 1.2, 1]} />
                <mesh geometry={G.spearTip()} material={steel()} position={[0, 0.74, 0]} />
              </group>
            )}
            {i === 1 && kind === 'knight' && <mesh geometry={G.shield()} material={vc()} position={[-0.07, -0.12, 0.08]} rotation={[0, -0.5, 0]} castShadow />}
          </group>
        ))}
      </group>
      {/* the big head */}
      <group position={[0, 0.69, 0]}>
        <mesh geometry={G.head()} material={skin} castShadow />
        {[1, -1].map((s) => (
          <mesh key={s} geometry={G.ear()} material={skin} position={[0.25 * s, -0.01, 0]} scale={[0.6, 1, 0.8]} />
        ))}
        <group ref={eyes} position={[0, 0.0, 0.238]}>
          {[0.085, -0.085].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh geometry={G.eye()} material={glowEyes ? shared(`glow-eye-${glowEyes}`, () => new THREE.MeshBasicMaterial({ color: glowEyes })) : eyeMat()} scale={[1, 1.3, 0.6]} />
              {!glowEyes && <mesh geometry={G.shine()} material={white()} position={[0.012, 0.018, 0.02]} />}
            </group>
          ))}
        </group>
        {angry && [1, -1].map((s) => (
          <mesh key={s} geometry={G.brow()} material={pm('#3a2414')} position={[0.085 * s, 0.075, 0.245]} rotation={[0, 0, 0.45 * s]} />
        ))}
        {[0.15, -0.15].map((x) => (
          <mesh key={x} geometry={G.cheek()} material={blushMat()} position={[x, -0.06, 0.2]} scale={[1, 0.62, 0.4]} />
        ))}
        {kind === 'beret' ? (
          <>
            <mesh geometry={G.nose()} material={skin} position={[0, -0.04, 0.26]} scale={[1.1, 0.9, 0.9]} />
            {[1, -1].map((s) => (
              <mesh key={s} geometry={G.stache()} material={pm('#4a2c18')} position={[0.055 * s, -0.085, 0.245]} rotation={[0.1, -0.3 * s, 0.25 * s]} />
            ))}
          </>
        ) : (
          <mesh ref={smile} geometry={G.smile()} material={pm('#5a2a1a')} position={[0, -0.07, 0.25]} rotation={[0.2, 0, Math.PI]} />
        )}
        <mesh ref={mouth} geometry={G.mouthO()} material={pm('#5a1a14')} position={[0, -0.1, 0.245]} scale={[0.9, 1.2, 0.4]} visible={false} />
        {/* hair, then headgear */}
        {o.hair && kind !== 'woman' && <mesh geometry={G.hair()} material={pm(o.hair, 0.7)} position={[0, 0.0, -0.01]} rotation={[-0.35, 0, 0]} />}
        {kind === 'woman' && <mesh geometry={G.fringe()} material={pm(o.hair ?? '#6b4024', 0.7)} rotation={[-0.05, 0, 0]} />}
        {kind === 'knight' && (
          <group>
            <mesh geometry={G.helm()} material={steel()} rotation={[-0.3, 0, 0]} castShadow />
            <mesh geometry={G.visor()} material={steel()} position={[0, 0.1, 0]} rotation={[0.1, 0, 0]} />
            {[-0.12, -0.04, 0.04, 0.12].map((x) => (
              <mesh key={x} geometry={G.slit()} material={pm('#24272c', 0.6)} position={[x, 0.11, Math.sqrt(0.306 * 0.306 - x * x) + 0.004]} rotation={[0.1, Math.asin(x / 0.306), 0]} />
            ))}
            {[1, -1].map((s) => (
              <mesh key={s} geometry={G.cheekGuard()} material={steel()} position={[0.265 * s, -0.08, 0.02]} />
            ))}
            <mesh geometry={G.plume()} material={pm('#d4452f')} position={[0, 0.33, -0.04]} castShadow />
          </group>
        )}
        {kind === 'farmer' && (
          <group position={[0, 0.17, -0.02]} rotation={[-0.12, 0, 0]}>
            <mesh geometry={G.brim()} material={pm('#e4bd6c', 0.9)} castShadow />
            <mesh geometry={G.crown()} material={pm('#e4bd6c', 0.9)} position={[0, 0.1, 0]} castShadow />
            <mesh geometry={G.band()} material={pm('#7a4a26')} position={[0, 0.05, 0]} />
          </group>
        )}
        {kind === 'guard' && (
          <group position={[0, 0.06, 0]} rotation={[-0.1, 0, 0]}>
            <mesh geometry={G.kettle()} material={steel()} castShadow />
            <mesh geometry={G.kettleBrim()} material={steel()} />
            <mesh geometry={G.ridge()} material={steel()} />
          </group>
        )}
        {kind === 'woman' && (
          <group>
            <mesh geometry={G.scarfHood()} material={shared('person-kerchief', () => new THREE.MeshStandardMaterial({ color: '#eee3cd', roughness: 0.8, side: THREE.DoubleSide }))} position={[0, 0.01, -0.01]} castShadow />
            <mesh geometry={G.knot()} material={pm('#eee3cd', 0.8)} position={[0, -0.02, -0.29]} />
            {[1, -1].map((s) => (
              <mesh key={s} geometry={G.knot()} material={pm(o.hair ?? '#6b4024', 0.7)} position={[0.22 * s, -0.2, -0.08]} scale={[0.8, 1.3, 0.8]} />
            ))}
          </group>
        )}
        {kind === 'traveller' && <mesh geometry={G.hood()} material={shared('person-hood', () => new THREE.MeshStandardMaterial({ color: '#7a5236', roughness: 0.8, side: THREE.DoubleSide }))} position={[0, 0.02, -0.01]} castShadow />}
        {kind === 'beret' && (
          <group position={[0.02, 0.2, -0.02]} rotation={[-0.2, 0, 0.18]}>
            <mesh geometry={G.beret()} material={pm('#3f6fb0', 0.75)} castShadow />
            <mesh geometry={G.feather()} material={pm('#f4efe4', 0.7)} position={[0.27, 0.08, 0.02]} rotation={[0, 0, -0.8]} />
          </group>
        )}
        {crown && (
          <group position={[0, kind === 'knight' ? 0.34 : 0.24, 0]}>
            <mesh geometry={G.crownRing()} material={pm(GOLD, 0.3, 0.8)} />
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh key={i} geometry={G.crownTip()} material={pm(GOLD, 0.3, 0.8)} position={[Math.cos((i / 5) * Math.PI * 2) * 0.2, 0.09, Math.sin((i / 5) * Math.PI * 2) * 0.2]} />
            ))}
          </group>
        )}
      </group>
    </group>
  );
}


