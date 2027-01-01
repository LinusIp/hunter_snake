/**
 * Sculpted parts from Tripo image-to-3D (see scripts/glb.mjs): public/models/<skin>/<part>.glb, listed in
 * public/models/manifest.json. Parts load lazily, per skin, the first time a snake wearing that skin is drawn;
 * until they arrive (or if a file fails) the procedural model stays on screen.
 *
 * Parts, in the game's axes (y up, looking down -z, a body block is a 0.9 cube):
 *   head   replaces the procedural head (the jaw squashes in anticipation; eyes blink by a squash)
 *   block  every body block, instanced and scaled down the taper (plate and belly band baked in)
 *   tail   the tail tip behind the last block
 *   wing   the right wing, root at x = 0; mirrored for the left
 *   whole  the upright shop pose, for the pedestal, thumbnails and cut-scenes
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SnakeFrame } from '../Snake.tsx';
import { damp } from './clay.ts';

export type PartName = 'head' | 'block' | 'tail' | 'wing' | 'whole';
type Manifest = Record<string, Partial<Record<PartName, { bytes: number }>>>;

const BASE = (import.meta.env?.BASE_URL ?? '/') + 'models/';
let manifest: Promise<Manifest> | null = null;
function getManifest(): Promise<Manifest> {
  manifest ??= fetch(BASE + 'manifest.json')
    .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : {}))
    .catch(() => ({}));
  return manifest;
}

/** A loaded part: the scene (for the head, tail, wing and whole) and, for instancing, one geometry per material. */
export interface Part {
  scene: THREE.Group;
  batches: { geometry: THREE.BufferGeometry; material: THREE.Material }[];
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const parts = new Map<string, Promise<Part | null>>();

/** Bakes every mesh's world transform into its geometry and merges the meshes that share a material. */
function toBatches(scene: THREE.Object3D): Part['batches'] {
  scene.updateMatrixWorld(true);
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    // keep only what every batch can share
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    const mat = mats[0] as THREE.Material;
    if (!byMat.has(mat)) byMat.set(mat, []);
    byMat.get(mat)!.push(g);
  });
  return [...byMat].map(([material, gs]) => ({ geometry: gs.length === 1 ? (gs[0] as THREE.BufferGeometry) : (mergeGeometries(gs) ?? (gs[0] as THREE.BufferGeometry)), material }));
}

export function loadPart(skin: string, part: PartName): Promise<Part | null> {
  const key = `${skin}/${part}`;
  let p = parts.get(key);
  if (!p) {
    p = getManifest().then((m) => {
      if (!m[skin]?.[part]) return null;
      return loader.loadAsync(`${BASE}${skin}/${part}.glb`).then(
        (gltf) => {
          gltf.scene.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (mesh.isMesh) {
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });
          return { scene: gltf.scene, batches: toBatches(gltf.scene) };
        },
        (e) => {
          console.warn(`model ${key} failed to load; keeping the procedural one`, e);
          return null;
        },
      );
    });
    parts.set(key, p);
  }
  return p;
}

export type SkinParts = Partial<Record<PartName, Part>>;

/** The sculpted parts of a skin, as they arrive (empty until then, and for skins without any). */
export function useSkinParts(skin: string, want: PartName[] = ['head', 'block', 'tail', 'wing']): SkinParts {
  const [got, setGot] = useState<SkinParts>({});
  const key = want.join();
  useEffect(() => {
    let live = true;
    setGot({});
    void Promise.all(key.split(',').map((w) => loadPart(skin, w as PartName).then((p) => [w, p] as const))).then((all) => {
      if (!live) return;
      const out: SkinParts = {};
      for (const [w, p] of all) if (p) out[w as PartName] = p;
      if (Object.keys(out).length) setGot(out);
    });
    return () => {
      live = false;
    };
  }, [skin, key]);
  return got;
}

/** A loaded part's scene, cloned so the same part can be shown more than once. */
export function PartView({ part, mirror }: { part: Part; mirror?: boolean }) {
  const obj = useMemo(() => part.scene.clone(true), [part]);
  return <primitive object={obj} scale={mirror ? [-1, 1, 1] : 1} />;
}

/**
 * The sculpted head with its life: a squash-and-stretch that opens towards food and snaps on the bite, and a
 * blink (a quick squash of the whole head is the only blink a baked face allows).
 */
export function GlbHead({ part, frame }: { part: Part; frame: () => SnakeFrame | null }) {
  const g = useRef<THREE.Group>(null);
  const open = useRef(0);
  useFrame((s, dt) => {
    const f = frame();
    if (!g.current || !f) return;
    const want = f.still ? 0 : f.eatAge < 0.12 ? 0 : Math.max(f.mouth ?? 0, f.raging ? 0.3 : 0);
    open.current = damp(open.current, want, want > open.current ? 10 : 24, dt);
    const t = s.clock.elapsedTime;
    const blink = !f.still && t % 4.3 < 0.1 ? 1 : 0;
    g.current.scale.set(1 - open.current * 0.04, 1 + open.current * 0.08 - blink * 0.04, 1 + open.current * 0.1);
    g.current.rotation.x = -open.current * 0.12;
  });
  return (
    <group ref={g}>
      <PartView part={part} />
    </group>
  );
}

/** Sculpted wings, flapped about their roots like the procedural ones. */
export function GlbWings({ part, pose, calm, size = 1 }: { part: Part; pose: React.RefObject<{ flap: number; f: SnakeFrame | null }>; calm?: boolean; size?: number }) {
  const sides = useRef<THREE.Group[]>([]);
  const amp = useRef(0.2);
  useFrame((_, dt) => {
    const P = pose.current;
    if (!P?.f) return;
    const f = P.f;
    amp.current = damp(amp.current, f.still ? 0 : calm ? 0.16 : f.fast ? 0.6 : 0.38, 4, dt);
    const w = calm ? P.flap * 0.35 : P.flap;
    sides.current.forEach((g) => {
      if (g) g.rotation.z = -Math.sin(w) * amp.current + Math.max(0, 1 - f.hitAge * 2.5) * 0.5;
    });
  });
  return (
    <group position={[0, 0.3, 0.02]}>
      {[1, -1].map((side, i) => (
        <group key={side} scale={[side * size, size, size]}>
          <group position={[0.3, 0, 0]} ref={(g) => { if (g) sides.current[i] = g; }}>
            <PartView part={part} />
          </group>
        </group>
      ))}
    </group>
  );
}

/** The whole model in its shop pose, with a gentle idle: it breathes, sways and looks around. */
export function GlbShowcase({ skin, fallback, still }: { skin: string; fallback?: React.ReactNode; still?: boolean }) {
  const parts = useSkinParts(skin, ['whole']);
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (!g.current || still) return;
    const t = s.clock.elapsedTime;
    g.current.rotation.y = Math.sin(t * 0.5) * 0.12;
    g.current.scale.set(1 + Math.sin(t * 2) * 0.008, 1 + Math.sin(t * 2 + 1) * 0.012, 1 + Math.sin(t * 2) * 0.008);
  });
  if (!parts.whole) return <>{fallback ?? null}</>;
  return (
    <group ref={g}>
      <PartView part={parts.whole} />
    </group>
  );
}

/** Model lab view: one part on its own (the pairing script puts the concept crop beside it). */
export function GlbLab({ skin, part }: { skin: string; part: string }) {
  const parts = useSkinParts(skin, [part as PartName]);
  const p = parts[part as PartName];
  if (!p) return null;
  return (
    <group position={[0, part === 'whole' ? -0.5 : 0, 0]}>
      <PartView part={p} />
    </group>
  );
}
