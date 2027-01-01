/**
 * The three worlds with concept art of their own: the Valley's floating island in a lake (docs/concepts/02), the sunken
 * Reef (06) and the Clockwork Citadel (05). Everything is built from merged clay models and drawn instanced.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRID } from '../game/types.ts';
import type { Theme } from '../game/themes.ts';
import { ball, caps, CLAY, cone, cut, cyl, hash, Kit, lumpy, METAL, mix, model, noise, rb, ring, stud, taper, turned, type V3 } from './clay.ts';
import { Instances, type Spot } from './Instances.tsx';
import { castle } from './People.tsx';

function paint(size: [number, number], draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  [c.width, c.height] = size;
  draw(c.getContext('2d') as CanvasRenderingContext2D, size[0], size[1]);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// ------------------------------------------------------------------ the Valley

const pine = () => model('pine', () => {
  const k = new Kit().add(cyl(0.13, 0.17, 0.5, 10), '#6e4529', { p: [0, 0.25, 0] });
  const tier = (r: number, h: number) => turned([[0, 0], [r * 0.86, 0], [r, h * 0.08], [r * 0.97, h * 0.2], [r * 0.42, h * 0.78], [r * 0.18, h * 0.97], [0, h]], 9);
  const cols: [string, string][] = [['#33713a', '#4f9a41'], ['#3b7d3d', '#5dab45'], ['#45893f', '#72bd4e']];
  cols.forEach(([a, b], i) => k.add(tier(0.78 - i * 0.17, 0.85 - i * 0.06), a, { p: [0, 0.38 + i * 0.5, 0], r: [0, i * 0.3, 0], to: b }));
  return k.build();
});
const bush = () => model('bush', () => {
  const k = new Kit();
  for (const [x, y, z, s] of [[0, 0.22, 0, 0.32], [0.26, 0.15, 0.08, 0.22], [-0.24, 0.16, 0.04, 0.24], [0.04, 0.15, 0.24, 0.22], [0, 0.36, -0.06, 0.2]] as const) k.add(lumpy(ball(s, 12, 9), 0.06, x * 9), '#3f8a34', { p: [x, y, z], to: '#82c64b' });
  return k.build();
});
const sprout = () => model('sprout', () => {
  const k = new Kit();
  for (let i = 0; i < 6; i++) k.add(ball(0.1, 8, 6), '#3d8a57', { p: [Math.cos(i * 1.047) * 0.1, 0.14, Math.sin(i * 1.047) * 0.1], s: [0.55, 1.7, 0.35], r: [Math.sin(i * 1.047) * 0.6, 0, -Math.cos(i * 1.047) * 0.6], to: '#7cc46c' });
  return k.build();
});
/** A chunk of ground: grass hanging over the edges of an earth block. */
const turf = () => model('turf', () => {
  const k = new Kit().add(rb(1.46, 2.6, 1.46, 0.1, 1), '#7d573c', { p: [0, -1.4, 0], to: '#a2764f' }).add(rb(1.53, 0.34, 1.53, 0.12, 1), '#6fae33', { p: [0, -0.17, 0], to: '#93c944' });
  for (let i = -2; i <= 2; i++) {
    const h = 0.16 + hash(i, 4) * 0.16;
    const x = i * 0.3;
    for (const [px, pz, r] of [[x, 0.755, 0], [x, -0.755, 0], [0.755, x, 1], [-0.755, x, 1]] as const) k.add(new THREE.BoxGeometry(0.2, h, 0.04), '#6fae33', { p: [px, -0.3 - h / 2, pz], r: [0, (r * Math.PI) / 2, 0] });
  }
  return k.build();
});
const stone = (seed: number) => model(`stone${seed}`, () => new Kit().add(lumpy(rb(1.3, 1.5, 1.2, 0.3, 3), 0.07, seed), '#70798a', { to: '#aab0bb' }).build());
const lily = () => model('lily', () => new Kit().add(new THREE.CylinderGeometry(0.42, 0.4, 0.05, 22, 1, false, 0.35, Math.PI * 2 - 0.5), '#5d9f2f', { to: '#8ccb47' }).build());
const puff = () => model('cloud', () => {
  const k = new Kit();
  for (const [x, y, z, s] of [[0, 0, 0, 1.5], [1.5, -0.25, 0.2, 1.15], [-1.5, -0.2, 0.1, 1.2], [0.7, 0.7, -0.2, 1.1], [-0.7, 0.55, 0.1, 1], [2.5, -0.55, 0, 0.75], [-2.5, -0.5, 0, 0.8]] as const) k.add(ball(s, 14, 9), '#f3c9d6', { p: [x, y, z], to: '#ffffff' });
  return k.build();
});
const bridge = () => model('bridge', () => {
  const k = new Kit();
  for (let i = 0; i < 8; i++) k.add(rb(0.38, 0.13, 1.5, 0.045, 2), i % 2 ? '#a97446' : '#b9834f', { p: [i * 0.41 - 1.43, Math.sin((i / 7) * Math.PI) * 0.16, 0] });
  for (const x of [-1.5, 1.5]) for (const z of [-0.78, 0.78]) k.add(cyl(0.13, 0.14, 1.5, 12), '#9a683d', { p: [x, -0.05, z] }).add(cyl(0.155, 0.155, 0.07, 12), '#c8945c', { p: [x, 0.56, z] }).add(ball(0.13, 12, 8), '#d6a56d', { p: [x, 0.66, z], s: [1, 0.6, 1] });
  return k.build();
});

function Water({ color, y, glint = '#bfe8ff' }: { color: string; y: number; glint?: string }) {
  const tex = useMemo(() => paint([256, 256], (g, w) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 34; i++) {
      // short curved highlights, wrapped so the picture tiles
      const x = hash(i, 1) * w;
      const yy = hash(i, 2) * w;
      const l = 12 + hash(i, 3) * 26;
      g.strokeStyle = i % 3 ? mix(color, glint, 0.35) : mix(color, '#0a3c7a', 0.22);
      g.lineWidth = 2 + hash(i, 4) * 3;
      g.lineCap = 'round';
      for (const [dx, dy] of [[0, 0], [w, 0], [0, w], [-w, 0], [0, -w]] as const) {
        g.beginPath();
        g.moveTo(x + dx, yy + dy);
        g.quadraticCurveTo(x + dx + l / 2, yy + dy - 6, x + dx + l, yy + dy);
        g.stroke();
      }
    }
  }, [16, 16]), [color, glint]);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((_, d) => {
    tex.offset.x += d * 0.008;
    tex.offset.y += d * 0.012;
  });
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[80, 48]} />
      <meshStandardMaterial map={tex} roughness={0.22} />
    </mesh>
  );
}

/** White water where the blocks meet the lake. */
function Foam({ half, y }: { half: number; y: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => paint([512, 512], (g, w) => {
    const k = w / (half * 2 + 3);
    g.strokeStyle = 'rgba(235,250,255,0.95)';
    g.lineJoin = 'round';
    for (const [o, lw, a] of [[0.25, 0.3, 1], [0.95, 0.1, 0.5]] as const) {
      g.globalAlpha = a;
      g.lineWidth = lw * k;
      const s = (half + o) * 2 * k;
      g.strokeRect((w - s) / 2, (w - s) / 2, s, s);
    }
  }), [half]);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((s) => {
    if (ref.current) ref.current.scale.setScalar(1 + Math.sin(s.clock.elapsedTime * 1.3) * 0.006);
  });
  return (
    <mesh ref={ref} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[half * 2 + 3, half * 2 + 3]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

function Waterfall({ position, turn }: { position: V3; turn: number }) {
  const tex = useMemo(() => paint([128, 256], (g, w, h) => {
    g.fillStyle = '#3fa4ee';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = ['rgba(255,255,255,0.75)', 'rgba(160,220,255,0.8)', 'rgba(30,110,200,0.5)'][i % 3]!;
      const len = 40 + hash(i, 6) * 120;
      const y = hash(i, 7) * h;
      for (const dy of [0, -h]) {
        g.beginPath();
        g.roundRect(hash(i, 5) * w, y + dy, 3 + hash(i, 8) * 7, len, 4);
        g.fill();
      }
    }
  }, [1, 1]), []);
  const geo = useMemo(() => {
    // the sheet curls over the edge, then drops
    const g = new THREE.PlaneGeometry(2.1, 1, 6, 16);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const t = 0.5 - pos.getY(i);
      const a = Math.min(1, t / 0.35);
      const bow = Math.cos((pos.getX(i) / 2.1) * Math.PI) * 0.12;
      pos.setXYZ(i, pos.getX(i) * (1 + t * 0.12), t < 0.35 ? -0.28 * a * a : -0.28 - ((t - 0.35) / 0.65) * 2.1, -0.9 + Math.sin((a * Math.PI) / 2) * 1.05 + bow * a);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => {
    tex.dispose();
    geo.dispose();
  }, [tex, geo]);
  const foam = useRef<THREE.Group>(null);
  useFrame((s, d) => {
    tex.offset.y += d * 0.75;
    foam.current?.children.forEach((c, i) => c.scale.setScalar(0.85 + Math.sin(s.clock.elapsedTime * 3 + i * 1.7) * 0.15));
  });
  return (
    <group position={position} rotation={[0, turn, 0]}>
      <mesh geometry={geo}><meshStandardMaterial map={tex} roughness={0.2} side={THREE.DoubleSide} emissive="#1a5fa8" emissiveIntensity={0.15} /></mesh>
      <group ref={foam} position={[0, -2.35, 0.35]}>
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} position={[(i - 5) * 0.22, hash(i, 1) * 0.15, hash(i, 2) * 0.5]}>
            <sphereGeometry args={[0.18 + hash(i, 3) * 0.16, 12, 9]} />
            <meshStandardMaterial color="#ffffff" roughness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function Valley({ quality }: { quality: 'high' | 'low' }) {
  const plan = useMemo(() => {
    const land: Spot[] = [];
    const pines: Spot[] = [];
    const bushes: Spot[] = [];
    const sprouts: Spot[] = [];
    const put = (x: number, z: number, h: number) => {
      const top = -0.55 + h * 0.5;
      land.push({ p: [x, top, z], c: mix('#ffffff', '#d8e0c8', hash(x, z) * 0.6) });
      const r = hash(x, z, 11);
      const out = Math.max(Math.abs(x), Math.abs(z));
      const keep = (x > 7 && z < -9.5) || (x < -9 && z > -5 && z < 0.5); // the castle and the bridge stand here
      if (keep) return;
      if (r > 0.56 && out > 11) pines.push({ p: [x + r - 0.8, top, z + 0.1], t: r * 20, s: 1.1 + hash(x, z, 12) * 0.75 });
      else if (r > 0.42) bushes.push({ p: [x + 0.2, top, z], t: r * 20, s: 1 + r * 0.6 });
      else if (r > 0.25) sprouts.push({ p: [x - 0.3, top, z + 0.2], t: r * 30, s: 1.3 });
    };
    for (let i = -10; i <= 10; i++)
      for (let j = -10; j <= 6; j++) {
        const x = i * 1.5;
        const z = j * 1.5;
        const out = Math.max(Math.abs(x), -z);
        if (out < 11.2 || (z > 4 && Math.abs(x) < 12)) continue;
        const site = x > 7 && x < 16 && z < -9.5 && z > -17; // solid ground for the castle
        const n = site ? 0.1 : noise(i * 0.45 + 9, j * 0.45, 4);
        if (!site && out > 12.9 && n < 0.3 + (out - 12.9) * 0.05) continue;
        if (!site && Math.hypot(x, z) > 20) continue;
        put(x, z, site ? 0 : out > 12.5 ? Math.floor(n * 3.2) : n > 0.62 ? 1 : 0);
      }
    const rocks: Spot[] = [[-10, 5.5, 0.8], [10.2, 7, 0.9], [-10.3, 9.6, 1.1], [4, 10.6, 0.8], [-5.5, 10.9, 1.05], [11, -6.2, 0.7], [-3.5, -10.3, 0.7]].map(([x, z, s], i) => ({ p: [x!, -2.0, z!], t: i * 1.3, s: s! }));
    const pads: Spot[] = [[-2, 10.9], [-0.9, 11.6], [7.3, 10.8], [-11.5, 7.6], [10.4, 2.5], [10.7, 3.7], [2.5, -10.2]].map(([x, z], i) => ({ p: [x!, -2.0, z!], t: i * 1.9, s: 1 + (i % 3) * 0.2 }));
    const clouds: Spot[] = Array.from({ length: quality === 'high' ? 20 : 12 }, (_, i) => {
      const a = (i / (quality === 'high' ? 20 : 12)) * Math.PI * 2 + hash(i, 1) * 0.3;
      const d = 30 + hash(i, 2) * 16;
      return { p: [Math.cos(a) * d, -2.6 + hash(i, 3) * 2.2 + (i % 4 === 0 ? 6 : 0), Math.sin(a) * d], t: -a, s: 1.6 + hash(i, 4) * 1.5 };
    });
    return { land, pines, bushes, sprouts, rocks, pads, clouds };
  }, [quality]);
  const clouds = useRef<THREE.Group>(null);
  const isles = useRef<THREE.Group>(null);
  useFrame((s, d) => {
    if (clouds.current) clouds.current.rotation.y += d * 0.004;
    isles.current?.children.forEach((c, i) => (c.position.y = (c.userData.y as number) + Math.sin(s.clock.elapsedTime * 0.5 + i * 2) * 0.35));
  });
  return (
    <group>
      <Water color="#3a97e4" y={-2.08} />
      <Foam half={GRID + 0.6} y={-2.06} />
      <Instances geometry={turf()} material={CLAY} cast={quality === 'high'} spots={plan.land} />
      <Instances geometry={pine()} material={CLAY} cast={quality === 'high'} spots={plan.pines} />
      <Instances geometry={bush()} material={CLAY} cast={quality === 'high'} spots={plan.bushes} />
      <Instances geometry={sprout()} material={CLAY} spots={plan.sprouts} cast={false} />
      <Instances geometry={stone(2)} material={CLAY} cast={quality === 'high'} spots={plan.rocks} />
      <Instances geometry={lily()} material={CLAY} spots={plan.pads} cast={false} />
      {/* the big castle on the far bank */}
      <group position={[11.4, -0.56, -13.2]} rotation={[0, -0.5, 0]} scale={5.2}>
        <mesh geometry={castle('#d9cfc0', '#e0662f', '#d8432c', 'cone')} material={CLAY} castShadow receiveShadow />
        <mesh position={[0, 0.13, 0.378]}>
          <planeGeometry args={[0.11, 0.18]} />
          <meshStandardMaterial color="#ffd27a" emissive="#ffae38" emissiveIntensity={1.6} />
        </mesh>
      </group>
      <mesh geometry={bridge()} material={CLAY} position={[-10.1, -0.55, -2.6]} castShadow receiveShadow />
      <Waterfall position={[-10.9, -0.3, 1.9]} turn={Math.PI / 2} />
      <group ref={clouds}><Instances geometry={puff()} material={SOFT} spots={plan.clouds} cast={false} receive={false} /></group>
      <group ref={isles}>
        {([[-24, 3.5, -30, 1.3], [-4, 5.2, -52, 1.3], [30, 3, -24, 1.2]] as const).map(([x, y, z, s], i) => (
          <group key={i} position={[x, y, z]} userData={{ y }} scale={s}>
            <Instances geometry={turf()} material={CLAY} spots={ISLE} cast={false} />
            <Instances geometry={pine()} material={CLAY} spots={ISLE_PINES} cast={false} />
          </group>
        ))}
      </group>
    </group>
  );
}
const SOFT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#ffe3ea', emissiveIntensity: 0.28, fog: false });
const ISLE: Spot[] = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [1.5, 1.5], [0, -1.5], [-1.5, 1.5]].map(([x, z], i) => ({ p: [x!, (i % 3) * 0.25, z!] }));
const ISLE_PINES: Spot[] = [{ p: [0, 0, 0], s: 1.5 }, { p: [1.4, 0.25, 0.2], s: 1.1 }, { p: [-1.3, 0.5, 0.3], s: 1.2 }, { p: [0.2, 0, 1.5], s: 0.9 }];

// ------------------------------------------------------------------ the Reef

/** Branching coral with round finger tips. */
const staghorn = (a: string, b: string, seed: number) => model(`stag${a}${seed}`, () => {
  const k = new Kit();
  const grow = (p: V3, dir: V3, len: number, r: number, depth: number) => {
    const end: V3 = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
    k.add(taper([p, [(p[0] + end[0]) / 2 + dir[2] * 0.06, (p[1] + end[1]) / 2, (p[2] + end[2]) / 2 - dir[0] * 0.06], end], r, r * 0.82, 8, 5), a, { to: depth ? a : b }).add(ball(r * 0.84, 10, 8), depth ? a : b, { p: end });
    if (!depth) return;
    const n = depth === 2 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 + seed + depth;
      const spread = 0.62 + hash(i, depth, seed) * 0.25;
      const d = new THREE.Vector3(dir[0] * 0.5 + Math.cos(t) * spread, 0.85, dir[2] * 0.5 + Math.sin(t) * spread).normalize();
      grow(end, [d.x, d.y, d.z], len * (0.62 + hash(i, 9, seed) * 0.22), r * 0.72, depth - 1);
    }
  };
  grow([0, -0.1, 0], [0.05, 1, 0], 0.5, 0.17, 2);
  return k.build();
});
const tubes = (c: string) => model(`tubes${c}`, () => {
  const k = new Kit();
  for (const [x, z, h, r] of [[0, 0, 0.8, 0.15], [0.27, 0.08, 0.58, 0.12], [-0.25, 0.1, 0.5, 0.13], [0.08, 0.28, 0.36, 0.11], [-0.1, -0.24, 0.62, 0.11]] as const)
    k.add(cyl(r, r * 0.8, h, 14), mix(c, '#2b1650', 0.25), { p: [x, h / 2, z], to: c }).add(ring(r * 0.86, r * 0.24, Math.PI * 2, 16).rotateX(Math.PI / 2), mix(c, '#ffffff', 0.25), { p: [x, h, z] }).add(cyl(r * 0.72, r * 0.72, 0.02, 14), mix(c, '#160a2c', 0.7), { p: [x, h + 0.005, z] });
  return k.build();
});
const fan = (c: string) => model(`fan${c}`, () => {
  const k = new Kit().add(taper([[0, -0.1, 0], [0, 0.35, 0]], 0.08, 0.05, 8, 4), c);
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.27;
    const L = 1.15 - Math.abs(i) * 0.07;
    k.add(taper([[0, 0.2, 0], [Math.sin(a * 0.7) * L * 0.5, 0.2 + Math.cos(a * 0.7) * L * 0.5, 0.03], [Math.sin(a) * L, 0.2 + Math.cos(a) * L, 0]], 0.042, 0.022, 6, 7), c, { to: mix(c, '#ffffff', 0.25) });
    for (const t of [0.45, 0.62, 0.8]) for (const sd of [-1, 1]) {
      const b = a * t + sd * 0.1;
      k.add(caps(0.02, 0.17, 5), mix(c, '#ffffff', 0.12), { p: [Math.sin(b) * L * t, 0.2 + Math.cos(b) * L * t, 0], r: [0, 0, -a - sd * 0.75] });
    }
  }
  return k.build();
});
const anemone = (a: string, b: string) => model(`anem${a}`, () => {
  const k = new Kit().add(ball(0.24, 14, 10), a, { p: [0, 0.08, 0], s: [1, 0.7, 1] });
  for (let i = 0; i < 34; i++) {
    const u = (i + 0.5) / 34;
    const el = Math.acos(1 - u * 0.95);
    const t = i * 2.4;
    const d: V3 = [Math.sin(el) * Math.cos(t), Math.cos(el) * 0.9 + 0.12, Math.sin(el) * Math.sin(t)];
    k.add(taper([[d[0] * 0.16, 0.1 + d[1] * 0.1, d[2] * 0.16], [d[0] * 0.36, 0.12 + d[1] * 0.36, d[2] * 0.36], [d[0] * 0.52, 0.16 + d[1] * 0.46, d[2] * 0.52]], 0.036, 0.034, 6, 4), a, { to: b }).add(ball(0.038, 7, 6), b, { p: [d[0] * 0.52, 0.16 + d[1] * 0.46, d[2] * 0.52] });
  }
  return k.build();
});
const starfish = () => model('starfish', () => {
  const k = new Kit().add(ball(0.13, 12, 9), '#f0823c', { s: [1, 0.6, 1] });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    k.add(taper([[0, 0, 0], [Math.cos(a) * 0.2, 0.02, Math.sin(a) * 0.2], [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36]], 0.1, 0.035, 8, 6), '#f0823c');
    for (const t of [0.12, 0.21, 0.29]) k.add(ball(0.018, 6, 5), '#ffd0a0', { p: [Math.cos(a) * t, 0.1 - t * 0.14, Math.sin(a) * t] });
  }
  return k.build();
});
const kelp = (seed: number) => model(`kelp${seed}`, () => {
  const k = new Kit();
  for (let b = 0; b < 3; b++) {
    const H = 2.6 + hash(b, seed) * 1.6;
    const pts: V3[] = Array.from({ length: 9 }, (_, i) => [Math.sin(i * 1.15 + b * 2 + seed) * 0.17 + (b - 1) * 0.34, (i / 8) * H, Math.cos(b * 3) * 0.15]);
    k.add(taper(pts, 0.16, 0.04, 6, 20), '#3e7a22', { s: [1, 1, 0.34], to: '#a6cc3c' });
  }
  return k.build();
});
const reefStone = (seed: number) => model(`reefstone${seed}`, () => new Kit()
  .add(lumpy(rb(1.9, 1.0, 1.6, 0.35, 3), 0.06, seed), '#6f7d84', { p: [0, 0, 0], to: '#98a4a7' })
  .add(lumpy(rb(1.4, 0.7, 1.2, 0.3, 3), 0.07, seed + 3), '#86939a', { p: [0.12, 0.72, -0.05], to: '#b3bdbd' })
  .add(lumpy(ball(0.26, 10, 8), 0.1, seed), '#8c979b', { p: [0.85, 0.4, 0.55] }).add(lumpy(ball(0.18, 10, 8), 0.1, seed + 1), '#a1b06a', { p: [-0.8, 0.45, 0.6] }).build());

function Kelp({ spots }: { spots: Spot[] }) {
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    g.current?.children.forEach((c, i) => {
      c.rotation.z = Math.sin(s.clock.elapsedTime * 0.7 + i * 1.3) * 0.09;
      c.rotation.x = Math.cos(s.clock.elapsedTime * 0.55 + i) * 0.05;
    });
  });
  return <group ref={g}>{spots.map((s, i) => <mesh key={i} geometry={kelp(i % 3)} material={CLAY} position={s.p} rotation={[0, s.t ?? 0, 0]} scale={(s.s as number) ?? 1} castShadow />)}</group>;
}

function GodRays() {
  const g = useRef<THREE.Group>(null);
  const tex = useMemo(() => paint([64, 256], (c, w, h) => {
    const a = c.createLinearGradient(0, 0, 0, h);
    a.addColorStop(0, 'rgba(210,250,255,0.55)');
    a.addColorStop(1, 'rgba(210,250,255,0)');
    c.fillStyle = a;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    const b = c.createLinearGradient(0, 0, w, 0);
    b.addColorStop(0, 'rgba(0,0,0,0)');
    b.addColorStop(0.5, 'rgba(0,0,0,1)');
    b.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = b;
    c.fillRect(0, 0, w, h);
  }), []);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((s) => {
    g.current?.children.forEach((m, i) => (((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.34 + Math.sin(s.clock.elapsedTime * 0.5 + i * 1.9) * 0.18));
  });
  return (
    <group ref={g} position={[2, 7, -13]} rotation={[0, 0, 0.32]}>
      {[-15, -10.5, -6, -2.5, 2, 6.5, 11].map((x, i) => (
        <mesh key={x} position={[x, 0, -(i % 3) * 2]}>
          <planeGeometry args={[1.5 + (i % 3) * 1.1, 24]} />
          <meshBasicMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </mesh>
      ))}
    </group>
  );
}

export function Reef({ quality }: { quality: 'high' | 'low' }) {
  const plan = useMemo(() => {
    const rocks: [Spot[], Spot[], Spot[]] = [[], [], []];
    const on: Record<'stag' | 'stag2' | 'tube' | 'tube2' | 'fan' | 'anem' | 'anem2' | 'star' | 'kelp', Spot[]> = { stag: [], stag2: [], tube: [], tube2: [], fan: [], anem: [], anem2: [], star: [], kelp: [] };
    const order = ['stag', 'tube', 'anem', 'kelp', 'fan', 'stag2', 'tube2', 'anem2', 'star', 'kelp'] as const;
    let n = 0;
    const rock = (x: number, z: number, tall: number) => {
      const k = hash(x, z, 5);
      const s = 0.95 + k * 0.4;
      rocks[n % 3]!.push({ p: [x, -0.9 + tall, z], t: k * 6, s });
      const top = -0.9 + tall + 1.0 * s;
      const what = order[n % order.length]!;
      on[what].push({ p: [x + 0.1, top, z], t: what === 'fan' ? k * 0.8 - 0.4 : k * 9, s: what === 'kelp' ? 1 : what === 'star' ? 1.1 : 1.15 + k * 0.45 });
      if (k > 0.5) on.kelp.push({ p: [x + (x > 0 ? 1 : -1), -1.2, z - 0.8], t: k * 7, s: 1 });
      n++;
    };
    for (let i = -6; i <= 6; i++) rock(i * 1.75 + hash(i, 1) * 0.4, -10.3 - hash(i, 2) * 0.9, hash(i, 3) * 0.55);
    for (let i = -4; i <= 4; i++) for (const sd of [-1, 1]) rock(sd * (10.2 + hash(i, sd) * 0.8), i * 2.05 + hash(i, 5) * 0.4, hash(i, sd + 6) * 0.35 - (i > 1 ? 0.35 : 0));
    const far: Spot[] = Array.from({ length: quality === 'high' ? 22 : 12 }, (_, i) => {
      const a = hash(i, 1, 9) * Math.PI * 2;
      const d = 17 + hash(i, 2, 9) * 16;
      return { p: [Math.cos(a) * d, -3 + hash(i, 3, 9) * 1.6, Math.sin(a) * d], t: a, s: [1.6, 2 + hash(i, 4, 9) * 3.5, 1.6] };
    });
    return { rocks, on, far };
  }, [quality]);
  const high = quality === 'high';
  const L = (g: THREE.BufferGeometry, s: Spot[]) => <Instances geometry={g} material={CLAY} spots={s} cast={high} />;
  return (
    <group>
      <mesh position={[0, -3.1, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[80, 40]} /><meshStandardMaterial color="#1c7fa3" roughness={1} /></mesh>
      {plan.rocks.map((s, i) => <Instances key={i} geometry={reefStone(i + 1)} material={CLAY} spots={s} cast={high} />)}
      <Instances geometry={reefStone(2)} material={CLAY} spots={plan.far} cast={false} />
      {L(staghorn('#f0643a', '#ffa06a', 1), plan.on.stag)}
      {L(staghorn('#ef4f5f', '#ff9a8a', 2), plan.on.stag2)}
      {L(tubes('#8b5fd0'), plan.on.tube)}
      {L(tubes('#5f86c4'), plan.on.tube2)}
      {L(fan('#b04cc0'), plan.on.fan)}
      {L(anemone('#ef7a4a', '#ffc98a'), plan.on.anem)}
      {L(anemone('#d95aa0', '#ffb3dc'), plan.on.anem2)}
      {L(starfish(), plan.on.star)}
      <Kelp spots={high ? plan.on.kelp : plan.on.kelp.filter((_, i) => i % 2 === 0)} />
      <GodRays />
    </group>
  );
}

// ------------------------------------------------------------------ the Clockwork Citadel

/** A heavy cast gear with spokes, standing in the x-y plane, one unit in radius. */
const gear = (teeth: number, dark: boolean) => model(`gear${teeth}${dark}`, () => {
  const a = dark ? '#4b3a28' : '#8a6231';
  const b = dark ? '#6b5233' : '#b98740';
  const k = new Kit().add(ring(0.8, 0.1, Math.PI * 2, 44).scale(1, 1, 1.5), a).add(ring(0.66, 0.035, Math.PI * 2, 40).scale(1, 1, 3), b);
  for (let i = 0; i < teeth; i++) {
    const t = (i / teeth) * Math.PI * 2;
    k.add(rb(0.17, 0.15, 0.26, 0.03, 1), i % 2 ? a : b, { p: [Math.cos(t) * 0.94, Math.sin(t) * 0.94, 0], r: [0, 0, t] });
  }
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * Math.PI * 2;
    k.add(rb(0.62, 0.13, 0.13, 0.03, 1), a, { p: [Math.cos(t) * 0.42, Math.sin(t) * 0.42, 0], r: [0, 0, t] });
  }
  k.add(cyl(0.2, 0.2, 0.4, 20), b, { r: [Math.PI / 2, 0, 0] }).add(cyl(0.11, 0.11, 0.5, 16), '#d1a04f', { r: [Math.PI / 2, 0, 0] });
  return k.build();
});
const gate = () => model('gate', () => {
  const k = new Kit();
  for (const x of [-1.35, 1.35]) {
    k.add(rb(0.85, 2.7, 0.85, 0.06, 1), '#3f3934', { p: [x, 1.1, 0] }).add(rb(1.0, 0.24, 1.0, 0.06, 1), '#8a6632', { p: [x, 2.5, 0] }).add(ball(0.24, 16, 12), '#e0aa40', { p: [x, 2.78, 0] });
    for (const y of [0.2, 1.1, 2.0]) for (const dx of [-0.33, 0.33]) k.add(stud(0.05), '#c2954a', { p: [x + dx, y, 0.43] });
    k.add(rb(0.06, 0.06, 0.34, 0.02, 1), '#2b2623', { p: [x, 1.55, 0.55] }).add(rb(0.26, 0.08, 0.26, 0.02, 1), '#2b2623', { p: [x, 1.45, 0.72] }).add(rb(0.26, 0.06, 0.26, 0.02, 1), '#2b2623', { p: [x, 1.02, 0.72] }).add(cone(0.16, 0.14, 4), '#2b2623', { p: [x, 1.55, 0.72] });
  }
  const arch = (r0: number, r1: number) => (s: THREE.Shape) => { s.absarc(0, 0, r1, 0, Math.PI, false); s.lineTo(-r1, -1.2); s.lineTo(-r0, -1.2); s.lineTo(-r0, 0); s.absarc(0, 0, r0, Math.PI, 0, true); s.lineTo(r0, -1.2); s.lineTo(r1, -1.2); s.closePath(); };
  k.add(cut(arch(0.7, 1.0), 0.6, 0.03, 20), '#7a5a30', { p: [0, 1.0, 0] });
  for (let i = -3; i <= 3; i++) k.add(rb(0.18, 2.0, 0.12, 0.03, 1), i % 2 ? '#5a3f28' : '#684a2e', { p: [i * 0.19, 0.6, 0], s: [1, 1 - Math.abs(i) * 0.08, 1] });
  for (let i = 0; i < 9; i++) { const t = (i / 8) * Math.PI; k.add(stud(0.05), '#d1a04f', { p: [Math.cos(t) * 0.85, 1.0 + Math.sin(t) * 0.85, 0.34] }); }
  return k.build();
});
/** One bay of the cathedral wall, with a tall arched window cut in it. */
const bay = () => model('bay', () => {
  const k = new Kit().add(cut((s) => {
    s.moveTo(-2.5, -9); s.lineTo(2.5, -9); s.lineTo(2.5, 7); s.lineTo(-2.5, 7); s.closePath();
    const h = new THREE.Path(); h.moveTo(-1.4, -6); h.lineTo(-1.4, 2.5); h.absarc(0, 2.5, 1.4, Math.PI, 0, true); h.lineTo(1.4, -6); h.closePath(); s.holes.push(h);
  }, 0.8, 0.08, 14), '#5b3c22', { to: '#80552e' });
  k.add(rb(0.7, 16, 1.5, 0.1, 1), '#4a311d', { p: [2.5, -1, 0.3] }).add(rb(5, 0.3, 1.4, 0.06, 1), '#6b4727', { p: [0, -2.2, 0.6] });
  for (let i = -3; i <= 3; i++) k.add(cyl(0.04, 0.04, 0.8, 6), '#3a2717', { p: [i * 0.7, -1.65, 1.15] });
  return k.add(rb(5, 0.08, 0.08, 0.02, 1), '#3a2717', { p: [0, -1.25, 1.15] }).build();
});

function ClockFace({ position, size }: { position: V3; size: number }) {
  const min = useRef<THREE.Group>(null);
  const hour = useRef<THREE.Group>(null);
  const frame = useMemo(() => {
    const k = new Kit().add(ring(1, 0.1, Math.PI * 2, 48), '#6b4a26').add(ring(0.72, 0.02, Math.PI * 2, 48), '#4a321c');
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      const n = i % 3 ? 2 : 3;
      for (let j = 0; j < n; j++) k.add(rb(0.03, 0.17, 0.03, 0.008, 1), '#3b2816', { p: [Math.cos(t) * 0.83 - Math.sin(t) * (j - (n - 1) / 2) * 0.06, Math.sin(t) * 0.83 + Math.cos(t) * (j - (n - 1) / 2) * 0.06, 0.02], r: [0, 0, t - Math.PI / 2] });
    }
    return k.add(cyl(0.13, 0.13, 0.14, 24), '#8a6231', { r: [Math.PI / 2, 0, 0] }).build();
  }, []);
  const hand = useMemo(() => new Kit().add(rb(0.05, 0.62, 0.04, 0.015, 1), '#3b2816', { p: [0, 0.28, 0.07] }).add(ring(0.06, 0.02, Math.PI * 2, 14), '#3b2816', { p: [0, 0.48, 0.07] }).add(cone(0.06, 0.16, 4), '#3b2816', { p: [0, 0.66, 0.07] }).build(), []);
  useEffect(() => () => {
    frame.dispose();
    hand.dispose();
  }, [frame, hand]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (min.current) min.current.rotation.z = -(Math.floor(t) + Math.min(1, (t % 1) * 6)) * (Math.PI / 30);
    if (hour.current) hour.current.rotation.z = -1 - t * 0.01;
  });
  return (
    <group position={position} scale={size}>
      <mesh position={[0, 0, -0.03]}><circleGeometry args={[1, 48]} /><meshStandardMaterial color="#ffdc93" emissive="#ffb84a" emissiveIntensity={0.75} fog={false} /></mesh>
      <mesh geometry={frame} material={METAL} />
      <group ref={min}><mesh geometry={hand} material={CLAY} /></group>
      <group ref={hour} scale={[1.3, 0.68, 1]}><mesh geometry={hand} material={CLAY} /></group>
    </group>
  );
}

function Spin({ geo, position, size, speed, turn = 0 }: { geo: THREE.BufferGeometry; position: V3; size: number; speed: number; turn?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.z += d * speed;
  });
  return <group position={position} rotation={[0, turn, 0]} scale={size}><mesh ref={ref} geometry={geo} material={METAL} castShadow /></group>;
}

const parapet = (post: boolean) => model(`parapet${post}`, () => {
  const k = new Kit();
  if (post) {
    k.add(rb(0.95, 1.5, 0.95, 0.07, 1), '#3d3732', { p: [0, -0.25, 0] }).add(rb(1.06, 0.12, 1.06, 0.04, 1), '#5a4c3c', { p: [0, 0.5, 0] }).add(cyl(0.22, 0.27, 0.08, 16), '#8a6632', { p: [0, 0.59, 0] }).add(ball(0.25, 18, 14), '#e6b043', { p: [0, 0.8, 0] });
    for (const x of [-0.36, 0.36]) for (const y of [-0.7, 0.1, 0.36]) k.add(stud(0.045), '#c2954a', { p: [x, y, 0.48] }).add(stud(0.045), '#c2954a', { p: [x, y, -0.48] }).add(stud(0.045), '#c2954a', { p: [0.48, y, x] }).add(stud(0.045), '#c2954a', { p: [-0.48, y, x] });
  } else {
    k.add(rb(0.98, 0.6, 0.6, 0.04, 1), '#b98a3a', { p: [0, -0.28, 0], to: '#cf9f4b' });
    for (const y of [-0.56, 0.0]) k.add(rb(1.0, 0.09, 0.68, 0.025, 1), '#4a4038', { p: [0, y, 0] });
    for (const x of [-0.47, 0.47]) for (const z of [-0.34, 0.34]) k.add(stud(0.04), '#dcae5c', { p: [x, 0.05, z] }).add(stud(0.04), '#dcae5c', { p: [x, -0.3, z * 1.0] });
  }
  return k.build();
});

export function Clockwork({ quality }: { quality: 'high' | 'low' }) {
  const plan = useMemo(() => {
    const low: Spot[] = [];
    const post: Spot[] = [];
    const E = GRID + 1;
    for (let i = -E; i <= E; i++) {
      for (const [x, z, t] of [[i, E, 0], [i, -E, 0], [E, i, 1], [-E, i, 1]] as const) {
        if (Math.abs(x) === E && Math.abs(z) === E) { if (t === 0) post.push({ p: [x, 0, z] }); continue; }
        if (z === -E && Math.abs(x) < 2) continue; // the gate
        if (i % 3 === 0 && i !== 0 && Math.abs(i) < E) post.push({ p: [x, -0.15, z], s: [0.92, 0.85, 0.92] });
        else low.push({ p: [x, -0.05, z], t: (t * Math.PI) / 2 });
      }
    }
    const bays: Spot[] = [];
    const glow: Spot[] = [];
    for (let i = -6; i <= 6; i++) { bays.push({ p: [i * 5, 1, -21] }); glow.push({ p: [i * 5, 1, -21.6] }); }
    for (let i = -3; i <= 3; i++) for (const sd of [-1, 1]) { bays.push({ p: [sd * 24, 1, i * 5 - 4], t: -sd * Math.PI / 2 }); glow.push({ p: [sd * 24.6, 1, i * 5 - 4], t: -sd * Math.PI / 2 }); }
    return { low, post, bays, glow };
  }, []);
  const pane = useMemo(() => new THREE.PlaneGeometry(4, 14), []);
  const light = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffc460', fog: false }), []);
  useEffect(() => () => {
    pane.dispose();
    light.dispose();
  }, [pane, light]);
  return (
    <group>
      <Instances geometry={parapet(false)} material={METAL} spots={plan.low} cast={quality === 'high'} />
      <Instances geometry={parapet(true)} material={METAL} spots={plan.post} cast={quality === 'high'} />
      <mesh geometry={gate()} material={METAL} position={[0, -0.5, -GRID - 1]} castShadow receiveShadow />
      {[-1.35, 1.35].map((x) => (
        <group key={x} position={[x, 0.73, -GRID - 0.28]}>
          <mesh><boxGeometry args={[0.2, 0.34, 0.2]} /><meshStandardMaterial color="#ffdf9a" emissive="#ffab38" emissiveIntensity={2.2} /></mesh>
          <pointLight intensity={4} color="#ffb04a" distance={6} position={[0, 0, 0.5]} />
        </group>
      ))}
      <Instances geometry={bay()} material={CLAY} spots={plan.bays} cast={false} receive={false} />
      <Instances geometry={pane} material={light} spots={plan.glow} cast={false} receive={false} />
      <ClockFace position={[11.5, 3.2, -17]} size={5} />
      <Spin geo={gear(14, false)} position={[-12.5, 1.5, -13.5]} size={5} speed={0.16} turn={0.35} />
      <Spin geo={gear(11, true)} position={[-17.5, -2.5, -9]} size={3.6} speed={-0.22} turn={0.5} />
      <Spin geo={gear(12, false)} position={[14, -2.2, -4]} size={3.2} speed={-0.2} turn={-0.9} />
      <Spin geo={gear(14, true)} position={[16, -4.5, 5]} size={4.4} speed={0.14} turn={-0.8} />
      {quality === 'high' && <Spin geo={gear(12, false)} position={[-14, -4, 4]} size={3.8} speed={0.18} turn={0.8} />}
      <mesh position={[0, -9, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[60, 32]} /><meshBasicMaterial color="#a8661f" /></mesh>
    </group>
  );
}

export const OWN_WORLD = new Set<Theme['id']>(['VALLEY', 'REEF', 'CLOCKWORK']);
