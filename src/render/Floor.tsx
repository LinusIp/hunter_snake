/**
 * The board: every cell is a real bevelled tile with depth, standing on an island of blocks (docs/concepts/02, 05, 06).
 * Pits are true holes. Each world picks its stones: grass, sand and rock in the Valley, glass on the Reef, riveted iron
 * in the Citadel, two shades of its own colour everywhere else.
 */
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { GRID, SIZE, type Tile } from '../game/types.ts';
import { fromIdx } from '../game/board.ts';
import type { Theme } from '../game/themes.ts';
import { ball, CLAY, cyl, hash, Kit, lumpy, METAL, mix, model, noise, rb, stud } from './clay.ts';
import { Instances, type Spot } from './Instances.tsx';

type Stone = 'grass' | 'sand' | 'rock' | 'plain' | 'iron';

/** A pale surface texture, multiplied by each tile's colour. */
function surface(kind: Stone): THREE.CanvasTexture {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const rnd = (i: number) => hash(i, kind.length * 13, 5);
  g.fillStyle = kind === 'grass' ? '#f2f2f2' : '#f6f6f6';
  g.fillRect(0, 0, S, S);
  const dot = (x: number, y: number, rx: number, ry: number, col: string, a = 0) => {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
    g.fill();
  };
  if (kind === 'grass')
    for (let i = 0; i < 90; i++) {
      // short strokes, like brushed felt
      g.strokeStyle = rnd(i) > 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(0,30,0,0.10)';
      g.lineWidth = 2.5;
      g.lineCap = 'round';
      const x = rnd(i + 200) * S;
      const y = rnd(i + 400) * S;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd(i + 600) - 0.5) * 6, y - 5 - rnd(i + 800) * 5);
      g.stroke();
    }
  if (kind === 'sand' || kind === 'plain') for (let i = 0; i < 9; i++) dot(rnd(i) * S, rnd(i + 50) * S, 6 + rnd(i + 90) * 16, 4 + rnd(i + 120) * 9, i % 2 ? 'rgba(255,255,255,0.35)' : 'rgba(60,30,0,0.045)', rnd(i + 300) * 3);
  if (kind === 'rock')
    for (let i = 0; i < 8; i++) {
      const x = 14 + rnd(i) * 100;
      const y = 14 + rnd(i + 50) * 100;
      const r = 4 + rnd(i + 90) * 9;
      dot(x + 1.5, y + 2, r, r * 0.72, 'rgba(255,255,255,0.6)');
      dot(x, y, r, r * 0.72, 'rgba(40,30,50,0.16)');
    }
  if (kind === 'iron') {
    g.strokeStyle = 'rgba(0,0,0,0.22)';
    g.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      const x = rnd(i) * S;
      const y = rnd(i + 20) * S;
      g.moveTo(x, y);
      g.lineTo(x + (rnd(i + 40) - 0.5) * 50, y + (rnd(i + 60) - 0.5) * 50);
      g.stroke();
    }
    dot(64, 64, 44, 30, 'rgba(255,255,255,0.10)', 0.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const TILE = { high: rb(0.975, 0.4, 0.975, 0.075, 3), low: rb(0.975, 0.4, 0.975, 0.07, 1) };
const TOP = -0.5;
const jitter = (hex: string, k: number): string => '#' + new THREE.Color(hex).offsetHSL((k - 0.5) * 0.012, 0, (k - 0.5) * 0.055).getHexString();

/** Which stone lies on a cell, and its colour. */
function stoneAt(theme: Theme, x: number, z: number): [Stone, string] {
  const k = hash(x, z, 3);
  if (theme.id === 'VALLEY') {
    const n = noise(x * 0.21 + 40, z * 0.21 + 7, 2);
    if (k > 0.9) return ['rock', jitter('#b3a8ae', hash(x, z, 8))];
    return n > 0.47 ? ['sand', jitter('#eccb92', hash(x, z, 8))] : ['grass', jitter('#86bd3c', hash(x, z, 8))];
  }
  const base = (x + z) % 2 ? theme.art.boardB : theme.art.boardA;
  return [theme.metal ? 'iron' : theme.id === 'DESERT' ? 'sand' : theme.id === 'MOON' || theme.id === 'VOLCANO' || theme.id === 'HAUNTED' ? 'rock' : 'plain', jitter(base, k)];
}

const daisy = () => model('daisy', () => {
  const k = new Kit();
  for (let i = 0; i < 8; i++) k.add(ball(0.055, 8, 6), '#fffdf4', { p: [Math.cos(i * 0.785) * 0.085, 0.06, Math.sin(i * 0.785) * 0.085], s: [1, 0.5, 1] });
  return k.add(ball(0.05, 10, 8), '#ffc62e', { p: [0, 0.075, 0], s: [1, 0.7, 1] }).add(ball(0.07, 8, 6), '#5fa032', { p: [0.08, 0.01, 0.1], s: [1.3, 0.4, 0.8] }).add(ball(0.07, 8, 6), '#5fa032', { p: [-0.1, 0.01, -0.06], s: [1.3, 0.4, 0.8] }).build();
});
const tuft = () => model('tuft', () => {
  const k = new Kit();
  for (const [x, r, h] of [[-0.05, 0.5, 0.13], [0, 0, 0.17], [0.05, -0.5, 0.12]] as const) k.add(new THREE.ConeGeometry(0.025, h, 5), '#4f8f2a', { p: [x, h / 2, 0], r: [0.15, 0, r], to: '#9fd453' });
  return k.build();
});
const rivet = () => model('rivets', () => {
  const k = new Kit();
  for (const x of [-0.39, 0.39]) for (const z of [-0.39, 0.39]) k.add(stud(0.035), '#a5803f', { p: [x, 0, z], s: [1, 0.6, 1] });
  return k.build();
});

export function Floor({ tiles, theme, quality }: { tiles: Tile[]; theme: Theme; quality: 'high' | 'low' }) {
  const glass = theme.id === 'REEF';
  const plan = useMemo(() => {
    const by = new Map<Stone, Spot[]>();
    const flowers: Spot[] = [];
    const tufts: Spot[] = [];
    const rivets: Spot[] = [];
    tiles.forEach((t, i) => {
      if (t === 'pit') return;
      const { x, z } = fromIdx(i);
      const [kind, c] = glass ? (['plain', jitter((x + z) % 2 ? '#3db5b4' : '#50c6bd', hash(x, z))] as const) : stoneAt(theme, x, z);
      by.set(kind, [...(by.get(kind) ?? []), { p: [x, TOP - 0.2 - (glass || theme.metal ? 0 : hash(x, z, 9) * 0.025), z], c, t: glass ? 0 : Math.floor(hash(x, z, 6) * 4) * (Math.PI / 2) }]);
      if (kind === 'grass' && t === 'floor') {
        const r = hash(x, z, 21);
        if (r > 0.9) flowers.push({ p: [x + 0.2, TOP, z - 0.18], t: r * 9, s: 0.9 });
        else if (r < 0.3) tufts.push({ p: [x + (r * 2 - 0.3), TOP - 0.01, z + 0.25 - r], t: r * 20 });
      }
      if (theme.rivets && (x + z) % 2 === 0) rivets.push({ p: [x, TOP, z] });
    });
    return { by: [...by.entries()], flowers, tufts, rivets };
  }, [tiles, theme, glass]);

  const mats = useMemo(() => {
    const out = new Map<Stone, THREE.MeshStandardMaterial>();
    for (const [k] of plan.by)
      out.set(k, glass
        ? new THREE.MeshPhysicalMaterial({ roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.15, emissive: '#0b6f6c', emissiveIntensity: 0.2 })
        : new THREE.MeshStandardMaterial({ map: surface(k), roughness: k === 'iron' ? 0.5 : 0.82, metalness: k === 'iron' ? 0.3 : 0 }));
    return out;
  }, [plan, glass]);
  useEffect(() => () => mats.forEach((m) => { m.map?.dispose(); m.dispose(); }), [mats]);

  return (
    <group>
      {plan.by.map(([k, spots]) => <Instances key={k} geometry={TILE[quality]} material={mats.get(k)!} spots={spots} cast={false} />)}
      <Instances geometry={daisy()} material={CLAY} spots={plan.flowers} />
      <Instances geometry={tuft()} material={CLAY} spots={plan.tufts} cast={false} />
      <Instances geometry={rivet()} material={METAL} spots={plan.rivets} cast={false} />
      {/* what you see between the tiles and down the pits */}
      <mesh position={[0, -1.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SIZE - 0.1, SIZE - 0.1]} />
        <meshStandardMaterial color={mix(theme.art.boardB, '#000000', glass ? 0.35 : 0.62)} roughness={1} />
      </mesh>
      <Cliffs theme={theme} />
    </group>
  );
}

const earth = () => model('earth', () => new Kit().add(rb(1.02, 0.72, 0.9, 0.09, 1), '#ffffff').build());
const boulder = () => model('boulder', () => new Kit().add(lumpy(rb(1.04, 0.95, 0.96, 0.22, 2), 0.05, 3), '#ffffff').build());

/** The island's sides: two courses of blocks under the rim, with some hanging lower. */
function Cliffs({ theme }: { theme: Theme }) {
  const spots = useMemo(() => {
    const out: Spot[] = [];
    const [a, b] = theme.id === 'VALLEY' ? ['#8d6547', '#8b7f86'] : theme.id === 'REEF' ? ['#7d8a90', '#6b787f'] : theme.metal ? ['#3b3a3c', '#4a4440'] : [mix(theme.art.trim, theme.art.boardB, 0.25), mix(theme.art.trim, '#000000', 0.15)];
    const rim = GRID + 0.06;
    for (let i = -GRID; i <= GRID; i++)
      for (const [x, z, t] of [[i, rim, 0], [i, -rim, 0], [rim, i, Math.PI / 2], [-rim, i, Math.PI / 2]] as const) {
        const k = hash(x, z, 31);
        out.push({ p: [x, -1.06, z], t, c: mix(k > 0.72 ? b : a, '#000000', k * 0.12) });
        const k2 = hash(x, z, 37);
        if (k2 > 0.18) out.push({ p: [x, -1.74 - k2 * 0.12, z], t, c: mix(k2 > 0.6 ? b : a, '#000000', 0.12 + k2 * 0.14) });
      }
    return out;
  }, [theme]);
  return <Instances geometry={theme.id === 'REEF' ? boulder() : earth()} material={CLAY} spots={spots} cast={false} />;
}

// ------------------------------------------------------------------ walls

const brassPanel = (dark: boolean) => model(`brass-${dark}`, () => {
  const k = new Kit();
  const edge = '#4a4038';
  k.add(rb(0.93, 0.92, 0.93, 0.05, 1), dark ? '#4d4640' : '#c4923c');
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    k.add(rb(0.98, 0.1, 0.1, 0.03, 1), edge, { p: [0, a * 0.44, b * 0.44] }).add(rb(0.1, 0.1, 0.98, 0.03, 1), edge, { p: [a * 0.44, b * 0.44, 0] });
    k.add(rb(0.1, 0.96, 0.1, 0.03, 1), edge, { p: [a * 0.44, 0, b * 0.44] });
    for (const c of [-1, 1]) k.add(stud(0.035), '#d9ab58', { p: [a * 0.44, b * 0.4, c * 0.5] }).add(stud(0.035), '#d9ab58', { p: [c * 0.5, b * 0.4, a * 0.44] });
    k.add(stud(0.04), '#d9ab58', { p: [a * 0.44, 0.495, b * 0.44] });
  }
  if (dark) k.add(cyl(0.2, 0.26, 0.08, 16), '#8a6a35', { p: [0, 0.52, 0] }).add(ball(0.2, 18, 14), '#e3ad3f', { p: [0, 0.66, 0] });
  return k.build();
});
const crate = () => model('crate', () => {
  const k = new Kit().add(rb(0.84, 0.84, 0.84, 0.04, 1), '#4b3d30');
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(rb(0.92, 0.12, 0.12, 0.03, 1), '#a67c3b', { p: [0, a * 0.4, b * 0.4] }).add(rb(0.12, 0.92, 0.12, 0.03, 1), '#a67c3b', { p: [a * 0.4, 0, b * 0.4] }).add(rb(0.12, 0.12, 0.92, 0.03, 1), '#a67c3b', { p: [a * 0.4, b * 0.4, 0] });
  for (const d of [0.785, -0.785]) k.add(rb(1.02, 0.07, 0.05, 0.02, 1), '#8a6632', { p: [0, 0, 0.42], r: [0, 0, d] }).add(rb(1.02, 0.07, 0.05, 0.02, 1), '#8a6632', { p: [0, 0, -0.42], r: [0, 0, d] }).add(rb(1.02, 0.07, 0.05, 0.02, 1), '#8a6632', { p: [0.42, 0, 0], r: [0, Math.PI / 2, d] }).add(rb(1.02, 0.07, 0.05, 0.02, 1), '#8a6632', { p: [-0.42, 0, 0], r: [0, Math.PI / 2, d] }).add(rb(1.02, 0.05, 0.07, 0.02, 1), '#8a6632', { p: [0, 0.42, 0], r: [0, d, 0] });
  return k.build();
});
const reefRock = () => model('reef-rock', () => new Kit().add(lumpy(rb(1.0, 0.62, 1.0, 0.24, 3), 0.06, 1), '#8b979c', { p: [0, -0.2, 0], to: '#a7b2b4' }).add(lumpy(rb(0.84, 0.42, 0.82, 0.19, 3), 0.07, 5), '#9aa5a8', { p: [0.03, 0.22, -0.02], to: '#bcc5c4' }).build());
const block = () => model('block', () => new Kit().add(rb(0.98, 0.98, 0.98, 0.12, 2), '#ffffff').build());
const cap = () => model('cap', () => new Kit().add(rb(1.01, 0.26, 1.01, 0.1, 2), '#ffffff').build());

export function Walls({ cells, theme, quality }: { cells: { x: number; z: number }[]; theme: Theme; quality: 'high' | 'low' }) {
  const plan = useMemo(() => {
    const has = new Set(cells.map((c) => `${c.x},${c.z}`));
    const is = (x: number, z: number) => has.has(`${x},${z}`);
    const straight: Spot[] = [];
    const post: Spot[] = [];
    const lone: Spot[] = [];
    for (const { x, z } of cells) {
      const h = Number(is(x - 1, z)) + Number(is(x + 1, z));
      const v = Number(is(x, z - 1)) + Number(is(x, z + 1));
      const s: Spot = { p: [x, -0.02, z] };
      if (h + v === 0) lone.push(s);
      else if ((h === 1 && v === 1) || (h + v === 1)) post.push(s);
      else straight.push(s);
    }
    return { straight, post, lone };
  }, [cells]);
  const plain = useMemo(() => {
    const wall = mix(theme.wall, theme.art.boardB, 0.2);
    const top = mix(theme.wallTop, theme.wall, 0.25);
    return {
      base: cells.map(({ x, z }): Spot => ({ p: [x, -0.1, z], s: [1, 0.86, 1], c: mix(wall, '#000000', hash(x, z, 4) * 0.12) })),
      top: cells.map(({ x, z }): Spot => ({ p: [x, 0.39, z], c: mix(top, '#ffffff', hash(x, z, 5) * 0.1) })),
    };
  }, [cells, theme]);
  if (!cells.length) return null;
  if (theme.metal)
    return (
      <group>
        <Instances geometry={brassPanel(false)} material={METAL} spots={plan.straight} cast={quality === 'high'} />
        <Instances geometry={brassPanel(true)} material={METAL} spots={plan.post} cast={quality === 'high'} />
        <Instances geometry={crate()} material={METAL} spots={plan.lone} />
      </group>
    );
  if (theme.id === 'REEF') return <Instances geometry={reefRock()} material={CLAY} spots={cells.map(({ x, z }) => ({ p: [x, 0, z], t: Math.floor(hash(x, z) * 4) * (Math.PI / 2), s: [1, 0.9 + hash(x, z, 2) * 0.3, 1] }))} />;
  return (
    <group>
      <Instances geometry={block()} material={CLAY} spots={plain.base} />
      <Instances geometry={cap()} material={CLAY} spots={plain.top} />
    </group>
  );
}
