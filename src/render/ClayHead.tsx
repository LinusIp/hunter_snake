/**
 * The snake's head (see ART.md, "Faces have character"): a rounded skull and snout, glossy eyes with a
 * highlight and blinking lids, brows that act, nostrils, and a jaw with fangs that opens before a bite.
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SkinItem } from '../shared/catalog.ts';
import type { SnakeFrame } from './Snake.tsx';
import { taperedTube } from './models/clay.ts';

const DRAGON = { horn: '#ecd3a0', belly: '#e0aa62' } as const;

export type HeadVariant = 'classic' | 'dragon' | 'ninja' | 'tiger';

const sclera = new THREE.MeshPhysicalMaterial({ color: '#fbfbf7', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.1 });
const pupilMat = new THREE.MeshPhysicalMaterial({ color: '#0b0b12', roughness: 0.05, clearcoat: 1 });
const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const mouthMat = new THREE.MeshStandardMaterial({ color: '#5b1020', roughness: 0.8 });
const fangMat = new THREE.MeshPhysicalMaterial({ color: '#fffbeb', roughness: 0.25, clearcoat: 0.6 });
const tongueMat = new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.45, emissive: '#7f1d1d', emissiveIntensity: 0.25 });
const nostrilMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });

const hornMat = new THREE.MeshStandardMaterial({ color: DRAGON.horn, roughness: 0.5 });
const chinMat = new THREE.MeshStandardMaterial({ color: DRAGON.belly, roughness: 0.6 });
const emberEye = new THREE.MeshStandardMaterial({ color: '#ffb020', emissive: '#ff8a00', emissiveIntensity: 1.5, roughness: 0.3 });

/** A bevelled block that narrows towards the front (-z). */
function wedge(w: number, h: number, l: number, r: number, narrow: number, drop: number): THREE.BufferGeometry {
  const g = new RoundedBoxGeometry(w, h, l, 4, r);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const k = 0.5 - pos.getZ(i) / l;
    pos.setX(i, pos.getX(i) * (1 - narrow * k));
    if (pos.getY(i) > 0) pos.setY(i, pos.getY(i) * (1 - drop * k));
  }
  g.computeVertexNormals();
  return g;
}

const GEO = {
  dSnout: wedge(0.84, 0.44, 0.86, 0.13, 0.32, 0.35),
  dJaw: wedge(0.8, 0.2, 0.92, 0.08, 0.34, 0),
  dHorn: taperedTube([[0, 0, 0], [0.08, 0.2, 0.16], [0.17, 0.33, 0.44], [0.2, 0.5, 0.76]], 0.115, 0.012),
  dSpur: taperedTube([[0, 0, 0], [0.12, 0.0, 0.14], [0.17, 0.05, 0.36]], 0.075, 0.01),
  dBrow: wedge(0.38, 0.15, 0.4, 0.05, 0.25, 0.3),
  cranium: new THREE.SphereGeometry(0.5, 32, 24),
  snout: new THREE.SphereGeometry(0.4, 28, 20),
  jaw: new THREE.SphereGeometry(0.36, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
  mouth: new THREE.SphereGeometry(0.3, 16, 12),
  eye: new THREE.SphereGeometry(0.16, 24, 18),
  lid: new THREE.SphereGeometry(0.172, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  iris: new THREE.SphereGeometry(0.1, 20, 16),
  pupil: new THREE.SphereGeometry(0.056, 16, 12),
  shine: new THREE.SphereGeometry(0.028, 10, 8),
  shine2: new THREE.SphereGeometry(0.014, 8, 6),
  brow: new THREE.CapsuleGeometry(0.034, 0.15, 4, 10).rotateZ(Math.PI / 2),
  fang: new THREE.ConeGeometry(0.036, 0.15, 10).rotateX(Math.PI),
  nostril: new THREE.SphereGeometry(0.035, 10, 8),
  tongue: new THREE.CapsuleGeometry(0.03, 0.32, 4, 8).rotateX(Math.PI / 2),
  ear: new THREE.ConeGeometry(0.15, 0.3, 4),
  // the original voxel look: a bevelled cube head
  bHead: new RoundedBoxGeometry(1.0, 0.8, 0.92, 4, 0.16),
  bSnout: new RoundedBoxGeometry(0.84, 0.36, 0.42, 4, 0.12),
  bJaw: new RoundedBoxGeometry(0.8, 0.2, 0.5, 4, 0.08),
  bMouth: new RoundedBoxGeometry(0.66, 0.08, 0.4, 2, 0.03),
};

export function ClayHead({ skin, material, frame, variant, blocky = false, outline }: { skin: SkinItem; material: THREE.Material; frame: () => SnakeFrame | null; variant: HeadVariant; blocky?: boolean; outline?: THREE.Material }) {
  const jaw = useRef<THREE.Group>(null);
  const lids = useRef<THREE.Group[]>([]);
  const brows = useRef<THREE.Mesh[]>([]);
  const tongue = useRef<THREE.Mesh>(null);
  const iris = useMemo(() => new THREE.MeshPhysicalMaterial({ color: skin.eye, roughness: 0.15, clearcoat: 1, emissive: skin.eye, emissiveIntensity: 0.12 }), [skin.eye]);
  const accent = useMemo(() => new THREE.MeshStandardMaterial({ color: skin.accent, roughness: 0.5 }), [skin.accent]);
  const dragon = variant === 'dragon' && blocky;
  const slit = variant === 'dragon' || variant === 'tiger';
  const open = useRef(0);
  const blink = useRef(0);

  useFrame((state, delta) => {
    const f = frame();
    if (!f) return;
    const t = state.clock.elapsedTime;
    const still = !!f.still;
    // jaw: opens as food comes near, snaps shut on the bite
    const want = still ? 0 : f.eatAge < 0.12 ? 0 : Math.max(f.mouth ?? 0, f.raging ? 0.35 : 0);
    open.current += (want - open.current) * Math.min(1, delta * (want > open.current ? 10 : 22));
    if (jaw.current) jaw.current.rotation.x = -open.current * 0.55;
    // blink every few seconds, and when hit
    const blinking = !still && (t % 3.9 < 0.13 || (f.hitAge < 0.4 && f.hitAge % 0.2 < 0.1));
    blink.current += ((blinking ? 1 : 0) - blink.current) * Math.min(1, delta * 30);
    for (const l of lids.current) if (l) l.rotation.x = (f.raging || slit ? 0.35 : 0.7) - blink.current * 1.75; // tipped back is open, forward is shut
    // brows act: angry when raging, raised when eating, worried when hurt
    const mood = f.raging ? -0.38 : f.eatAge < 0.6 ? 0.28 : f.hitAge < 0.8 ? 0.45 : 0.05;
    brows.current.forEach((b, i) => {
      if (!b) return;
      const side = i === 0 ? 1 : -1;
      b.rotation.z += (side * mood - b.rotation.z) * Math.min(1, delta * 10);
      b.position.y = 0.2 + (f.eatAge < 0.6 ? 0.04 : 0) - (f.raging ? 0.03 : 0);
    });
    if (tongue.current) {
      const flick = still ? 0 : t % 2.6 < 0.3 ? Math.sin(((t % 2.6) / 0.3) * Math.PI) : 0;
      tongue.current.scale.set(1, 1, 0.2 + flick);
      tongue.current.visible = flick > 0.05 && open.current < 0.2;
    }
  });

  return (
    <group position={[0, blocky ? 0 : -0.06, 0]}>
      {blocky ? (
        <>
          <mesh geometry={GEO.bHead} material={material} position={[0, 0.05, 0.02]} castShadow />
          {dragon
            ? <mesh geometry={GEO.dSnout} material={material} position={[0, 0.02, -0.7]} castShadow />
            : <mesh geometry={GEO.bSnout} material={material} position={[0, 0.02, -0.5]} castShadow />}
          {outline && <mesh geometry={GEO.bHead} material={outline} position={[0, 0.05, 0.02]} scale={1.06} />}
          {outline && (dragon
            ? <mesh geometry={GEO.dSnout} material={outline} position={[0, 0.02, -0.71]} scale={[1.08, 1.13, 1.07]} />
            : <mesh geometry={GEO.bSnout} material={outline} position={[0, 0.02, -0.5]} scale={[1.07, 1.12, 1.1]} />)}
          <group ref={jaw} position={[0, -0.16, -0.18]}>
            <mesh geometry={dragon ? GEO.dJaw : GEO.bJaw} material={dragon ? chinMat : material} position={[0, dragon ? -0.06 : -0.03, dragon ? -0.5 : -0.3]} castShadow />
            <mesh geometry={GEO.bMouth} material={mouthMat} position={[0, dragon ? 0.03 : 0.06, dragon ? -0.5 : -0.3]} scale={dragon ? [0.8, 1, 1.9] : 1} />
            <mesh ref={tongue} geometry={GEO.tongue} material={tongueMat} position={[0, 0.06, -0.6]} />
          </group>
        </>
      ) : (
        <>
          {/* skull and snout */}
          <mesh geometry={GEO.cranium} material={material} position={[0, 0.06, 0.06]} scale={[1, 0.8, 1.02]} castShadow />
          <mesh geometry={GEO.snout} material={material} position={[0, 0.02, -0.4]} scale={[0.95, 0.56, 1.05]} castShadow />
          {/* jaw, hinged at the back */}
          <group ref={jaw} position={[0, -0.08, -0.02]}>
            <mesh geometry={GEO.jaw} material={material} position={[0, 0.02, -0.34]} scale={[0.92, 0.5, 1.12]} castShadow />
            <mesh geometry={GEO.mouth} material={mouthMat} position={[0, 0.02, -0.34]} scale={[0.8, 0.22, 0.95]} />
            <mesh ref={tongue} geometry={GEO.tongue} material={tongueMat} position={[0, 0.03, -0.62]} />
          </group>
        </>
      )}
      {[0.14, -0.14].map((x) => (
        <mesh key={x} geometry={GEO.fang} material={fangMat} position={[x, blocky ? -0.2 : -0.1, blocky ? (dragon ? -1.0 : -0.62) : -0.66]} />
      ))}
      {[0.11, -0.11].map((x) => (
        <mesh key={x} geometry={GEO.nostril} material={nostrilMat} position={dragon ? [x * 1.3, 0.155, -1.03] : [x, blocky ? 0.12 : 0.15, blocky ? -0.72 : -0.76]} scale={[1.3, 0.6, 1]} />
      ))}
      {/* eyes */}
      {[1, -1].map((side, i) => (
        <group key={side} position={blocky ? [0.26 * side, 0.32, -0.36] : [0.25 * side, 0.27, -0.18]} rotation={[0, blocky ? side * 0.15 : side * 0.35, 0]} scale={blocky ? 1.18 : 1}>
          <mesh geometry={GEO.eye} material={dragon ? emberEye : sclera} />
          {!dragon && <mesh geometry={GEO.iris} material={iris} position={[0, 0.0, -0.118]} scale={[0.95, 1, 0.55]} />}
          <mesh geometry={GEO.pupil} material={pupilMat} position={[0, 0, -0.155]} scale={slit ? [0.38, 1.35, 0.6] : [1, 1, 0.6]} />
          <mesh geometry={GEO.shine} material={shine} position={[0.045 * side, 0.055, -0.15]} />
          <mesh geometry={GEO.shine2} material={shine} position={[-0.03 * side, -0.04, -0.155]} />
          <group ref={(g) => { if (g) lids.current[i] = g; }} rotation={[0.7, 0, 0]}>
            <mesh geometry={GEO.lid} material={material} />
          </group>
          <mesh ref={(m) => { if (m) brows.current[i] = m; }} visible={!dragon} geometry={GEO.brow} material={variant === 'classic' ? accent : material} position={[0, 0.2, -0.02]} />
        </group>
      ))}
      {dragon && [1, -1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          {/* horns swept back, a cheek spur, and a brow ridge that shades the eye */}
          <mesh geometry={GEO.dHorn} material={hornMat} position={[0.27, 0.38, 0.14]} castShadow />
          <mesh geometry={GEO.dSpur} material={hornMat} position={[0.46, -0.08, 0.12]} castShadow />
          <mesh geometry={GEO.dBrow} material={material} position={[0.28, 0.5, -0.32]} rotation={[0.22, -0.12, -0.3]} castShadow />
        </group>
      ))}
      {variant === 'tiger' &&
        [1, -1].map((s) => (
          <group key={s}>
            <mesh geometry={GEO.ear} material={material} position={[0.3 * s, 0.5, 0.18]} rotation={[0, Math.PI / 4, -0.25 * s]} castShadow />
            {[-0.02, 0.05].map((y) => (
              <mesh key={y} position={[0.42 * s, y, -0.62]} rotation={[0, 0, 0.12 * s]}>
                <boxGeometry args={[0.36, 0.012, 0.012]} />
                <meshBasicMaterial color="#fafaf9" />
              </mesh>
            ))}
          </group>
        ))}
      {variant === 'ninja' && (
        <mesh material={accent} position={[0, 0.27, -0.02]} scale={[1.04, 0.3, 1.05]}>
          <sphereGeometry args={[0.5, 28, 12]} />
        </mesh>
      )}
    </group>
  );
}
