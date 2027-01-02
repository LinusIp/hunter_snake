/**
 * Ambient life: small instanced flocks on loose orbits around the island (birds, butterflies, fish, bats, wisps,
 * sparks, leaves), and smoke puffs rising from the story's campfires.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LifeSpec } from './island.ts';
import { hash, type Built } from './kit.ts';
import { kitMaterials } from './materials.ts';

function wingGeo(span: number, chord: number, body: number): THREE.BufferGeometry {
  const l = new THREE.BoxGeometry(chord, 0.015, span).translate(0, 0, span / 2).rotateX(0.35);
  const r = new THREE.BoxGeometry(chord, 0.015, span).translate(0, 0, -span / 2).rotateX(-0.35);
  const b = new THREE.CapsuleGeometry(body, body * 3, 2, 6).rotateZ(Math.PI / 2);
  const g = mergeGeometries([l.toNonIndexed(), r.toNonIndexed(), b.toNonIndexed()]) as THREE.BufferGeometry;
  return g;
}

function fishGeo(): THREE.BufferGeometry {
  const body = new THREE.SphereGeometry(0.1, 10, 7).scale(1.9, 1, 0.6).toNonIndexed();
  const tail = new THREE.ConeGeometry(0.08, 0.14, 4).rotateZ(Math.PI / 2).scale(1, 1, 0.3).translate(-0.24, 0, 0).toNonIndexed();
  return mergeGeometries([body, tail]) as THREE.BufferGeometry;
}

const GEO: Record<LifeSpec['kind'], () => THREE.BufferGeometry> = {
  bird: () => wingGeo(0.32, 0.12, 0.045),
  pigeon: () => wingGeo(0.22, 0.1, 0.06),
  bat: () => wingGeo(0.24, 0.14, 0.04),
  butterfly: () => wingGeo(0.12, 0.12, 0.015),
  fish: fishGeo,
  wisp: () => new THREE.SphereGeometry(0.08, 8, 6),
  spark: () => new THREE.OctahedronGeometry(0.05, 0),
  leaf: () => new THREE.CircleGeometry(0.09, 6).scale(1, 0.55, 1),
};

function Flock({ spec, seed, still }: { spec: LifeSpec; seed: number; still: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => GEO[spec.kind](), [spec.kind]);
  const glow = spec.kind === 'wisp' || spec.kind === 'spark';
  const mat = useMemo(
    () => (glow ? new THREE.MeshBasicMaterial({ toneMapped: false }) : new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide })),
    [glow],
  );
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  const agents = useMemo(
    () =>
      Array.from({ length: spec.count }, (_, i) => ({
        r: spec.r[0] + hash(i, seed, 1) * (spec.r[1] - spec.r[0]),
        y: spec.y[0] + hash(i, seed, 2) * (spec.y[1] - spec.y[0]),
        ph: hash(i, seed, 3) * Math.PI * 2,
        w: (0.08 + hash(i, seed, 4) * 0.1) * (spec.speed ?? 1) * (hash(i, seed, 5) > 0.3 ? 1 : -1) * (spec.kind === 'butterfly' ? 0.6 : spec.kind === 'fish' ? 1.3 : 1),
        flap: 6 + hash(i, seed, 6) * 6,
      })),
    [spec, seed],
  );
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const c = new THREE.Color();
    agents.forEach((_, i) => {
      c.set(spec.colors[i % spec.colors.length] as string);
      if (glow) c.multiplyScalar(2.2);
      m.setColorAt(i, c);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [agents, spec, glow]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame((st) => {
    const m = ref.current;
    if (!m) return;
    const t = still ? 0 : st.clock.elapsedTime;
    agents.forEach((a, i) => {
      let th = a.ph + t * a.w;
      let x = Math.cos(th) * a.r;
      let z = Math.sin(th) * a.r;
      let y = a.y + Math.sin(t * 0.7 + a.ph) * 0.35;
      let s = 1;
      if (spec.kind === 'butterfly') {
        x += Math.sin(t * 1.7 + a.ph) * 0.6;
        z += Math.cos(t * 1.3 + a.ph) * 0.6;
        y += Math.abs(Math.sin(t * 3 + a.ph)) * 0.25;
      }
      if (spec.kind === 'spark' || spec.kind === 'leaf') {
        const k = (t * 0.15 * (spec.speed ?? 1) + hash(i, seed, 8)) % 1;
        y = spec.kind === 'spark' ? a.y + k * 4 : a.y + 4 - k * 5;
        th = a.ph + k * 2;
        x = Math.cos(th) * a.r;
        z = Math.sin(th) * a.r;
        s = spec.kind === 'spark' ? Math.sin(k * Math.PI) : 1;
      }
      o.position.set(x, y, z);
      // face along the orbit
      const dir = a.w > 0 ? 1 : -1;
      o.rotation.set(0, -th - (Math.PI / 2) * dir, 0);
      if (spec.kind === 'leaf') o.rotation.set(t * 2 + a.ph, t * 1.3, a.ph);
      if (spec.kind === 'fish') o.rotation.y += Math.sin(t * 8 + a.ph) * 0.15;
      const flap = spec.kind === 'fish' || spec.kind === 'wisp' || spec.kind === 'spark' || spec.kind === 'leaf' ? 1 : Math.sin(t * a.flap + a.ph);
      o.scale.set(s, spec.kind === 'fish' || spec.kind === 'wisp' || spec.kind === 'spark' || spec.kind === 'leaf' ? s : 0.3 + Math.abs(flap) * 1.2, s);
      if (spec.kind === 'butterfly') o.scale.set(1, 1, 0.2 + Math.abs(flap) * 0.9);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, spec.count]} frustumCulled={false} />;
}

export function Life({ specs, low, still, extra = 1 }: { specs: LifeSpec[]; low: boolean; still: boolean; extra?: number }) {
  return (
    <group>
      {specs.map((s, i) => (
        <Flock key={i} seed={i + 1} still={still} spec={{ ...s, count: Math.max(1, Math.round(s.count * (low ? 0.5 : 1) * extra)) }} />
      ))}
    </group>
  );
}

/** Small animals on the land: they stand, look about, and now and then hop round to face another way. */
export function Critters({ spots, built, still }: { spots: { x: number; y: number; z: number; ry: number; s: number }[]; built: Built[]; still: boolean }) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const mats = kitMaterials();
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame((st) => {
    const t = still ? 0 : st.clock.elapsedTime;
    spots.forEach((p, i) => {
      // one hop every few seconds, each at its own time
      const beat = t * 0.35 + hash(i, 3) * 7;
      const n = Math.floor(beat);
      const k = Math.min(1, (beat - n) * 4);
      const hop = Math.sin(k * Math.PI);
      const turn = (m: number) => p.ry + (hash(i, m, 5) - 0.5) * 2.4;
      o.position.set(p.x, p.y + hop * 0.22, p.z);
      o.rotation.set(0, turn(n - 1) + (turn(n) - turn(n - 1)) * k, 0);
      o.scale.set(p.s, p.s * (1 - 0.12 * Math.sin(Math.min(1, k * 1.15) * Math.PI * 2)), p.s);
      o.updateMatrix();
      for (const m of refs.current) m?.setMatrixAt(i, o.matrix);
    });
    for (const m of refs.current) if (m) m.instanceMatrix.needsUpdate = true;
  });
  if (!spots.length) return null;
  return (
    <>
      {built.map((b, i) => (
        <instancedMesh key={b.mat} ref={(r) => { refs.current[i] = r; }} args={[b.geometry, mats[b.mat], spots.length]} castShadow={b.mat !== 'glow'} frustumCulled={false} />
      ))}
    </>
  );
}

/** Grey puffs rising and swelling from each source. */
export function Smoke({ sources, color = '#8b8f96' }: { sources: THREE.Vector3[]; color?: string }) {
  const per = 7;
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.IcosahedronGeometry(0.2, 1), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity: 0.55, depthWrite: false }), [color]);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame((st) => {
    const m = ref.current;
    if (!m) return;
    const t = st.clock.elapsedTime;
    sources.forEach((src, si) => {
      for (let j = 0; j < per; j++) {
        const k = (t * 0.28 + j / per + si * 0.13) % 1;
        o.position.set(src.x + k * 0.7 + Math.sin(t + j) * 0.08, src.y + k * 2.6, src.z + k * 0.3);
        o.scale.setScalar(0.5 + k * 2.2 * Math.sin(Math.PI * Math.min(1, k * 1.2 + 0.1)));
        o.updateMatrix();
        m.setMatrixAt(si * per + j, o.matrix);
      }
    });
    m.instanceMatrix.needsUpdate = true;
  });
  if (!sources.length) return null;
  return <instancedMesh ref={ref} args={[geo, mat, sources.length * per]} frustumCulled={false} />;
}
