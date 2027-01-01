/**
 * The rescued hatchlings (names and looks in src/story/data.ts): one baby dragon, in each world's colour with that
 * world's feature. Small enough to follow the snake: 4,000 to 6,000 triangles in six to nine draw calls.
 *
 * <Hatchling world={1..11} /> stands on its origin, about one unit tall, facing -z like the snakes. `still` freezes
 * it for a picture; `hop` (0..1) makes it bounce along when it follows the snake.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ball, cone, cut, cyl, Kit, LIT, lumpy, mix, rb, ring, stud, taper, turned, type V3 } from '../clay.ts';
import { eyeTexture } from './sculpt.ts';

interface Kind {
  color: string;
  /** belly, snout and inner wings */
  pale: string;
  /** nubs, feet, back spines */
  trim: string;
  iris: [string, string];
  /** no blush on the metal ones */
  blush?: string;
  /** the material: clay, glass (crystal), metal (steel, bronze, silver), ghost (glows) */
  skin: 'clay' | 'glass' | 'metal' | 'ghost';
  feature: (k: Parts) => void;
}
/** What a feature can add to: the painted body, things that shine by themselves, and a part that moves. */
interface Parts { body: Kit; lit: Kit; moving: Kit; color: string; trim: string }

const HEAD: V3 = [0, 0.66, -0.06];
const BODY: V3 = [0, 0.25, 0.06];

/** The head's surface in a direction (x right, y up, z back), as an offset from HEAD: a soft cube with full cheeks. */
function headAt(dx: number, dy: number, dz: number, lift = 0): V3 {
  const l = Math.hypot(dx, dy, dz) || 1;
  const [x, y, z] = [dx / l, dy / l, dz / l];
  const P = 2.7;
  const r = 1 / Math.pow(Math.abs(x) ** P + Math.abs(y) ** P + Math.abs(z) ** P, 1 / P);
  let [px, py, pz] = [x * r * 0.35, y * r * 0.3, z * r * 0.31];
  px *= 1 + 0.09 * Math.exp(-(((py + 0.1) / 0.14) ** 2)); // cheeks
  const snout = Math.exp(-((px / 0.17) ** 2) - ((py + 0.1) / 0.1) ** 2) * (z < 0 ? 1 : 0);
  pz -= snout * 0.1;
  return [px + x * lift, py + y * lift, pz + z * lift];
}
/** The sitting body, pear shaped. */
function bodyAt(dx: number, dy: number, dz: number, lift = 0): V3 {
  const l = Math.hypot(dx, dy, dz) || 1;
  const [x, y, z] = [dx / l, dy / l, dz / l];
  const w = 1 - 0.16 * y;
  return [x * (0.23 * w + lift), y * (0.25 + lift), z * (0.22 * w + lift)];
}
type Surface = (x: number, y: number, z: number, lift?: number) => V3;
/** A smooth shell over a surface function. */
function shell(at: Surface, w = 24, h = 16): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, w, h);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i), p.getY(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}
const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** A cord lying on a surface, through directions. */
const cord = (at: Surface, base: V3, dirs: V3[], r: number, r1 = r, lift = 0.004) => taper(dirs.map((d) => plus(base, at(d[0], d[1], d[2], lift))), r, r1, 5, 16);
/** The turn that lays a shape facing -z flat on a surface, looking along (x, y, z). */
const facing = (x: number, y: number, z: number): V3 => [Math.atan2(y, Math.hypot(x, z)), Math.atan2(-x, -z), 0];

function baseBody(k: Kit, c: Kind): void {
  const dark = mix(c.color, '#3a1420', 0.7);
  k.add(shell(headAt), c.color, { p: HEAD });
  k.add(shell(bodyAt, 18, 11), c.color, { p: BODY });
  // the pale tummy, in three soft plates
  for (const [i, y] of [0.15, 0.27, 0.385].entries()) k.add(rb(0.24 - i * 0.025, 0.105, 0.1, 0.045, 1), c.pale, { p: [0, y, -0.135 + i * 0.022], r: [0.18 - i * 0.12, 0, 0] });
  // feet, hands
  k.both(ball(0.085, 10, 7), c.color, { p: [0.14, 0.055, -0.12], s: [1, 0.65, 1.3] });
  for (const x of [-0.045, 0, 0.045]) k.both(stud(0.022), c.trim, { p: [0.14 + x, 0.045, -0.225 + Math.abs(x) * 0.3] });
  k.both(new THREE.CapsuleGeometry(0.042, 0.09, 2, 7), c.color, { p: [0.19, 0.31, -0.1], r: [0.9, 0, 0.45] });
  // nub horns and a soft crest down the back of the head
  k.both(cone(0.055, 0.14, 9), c.trim, { p: [0.17, 0.97, 0.02], r: [0.2, 0, -0.3] });
  for (const [y, z, s] of [[0.98, 0.12, 1], [0.86, 0.255, 0.9], [0.42, 0.285, 0.8], [0.27, 0.3, 0.7]] as const) k.add(ball(0.05, 7, 5), c.trim, { p: [0, y, z], s: [0.6 * s, s, s] });
  // nostrils and a smile
  k.both(stud(0.014), dark, { p: plus(HEAD, [0.038, -0.062, -0.4]), s: [0.8, 1, 0.5] });
  k.add(taper(([[-0.13, -0.115], [-0.075, -0.15], [0, -0.16], [0.075, -0.15], [0.13, -0.115]] as const).map(([x, y]) => {
    // find the head's own depth there, so the line lies on the snout
    let z = -0.3;
    for (let i = 0; i < 8; i++) { const p = headAt(x, y, z); z *= Math.hypot(x, y) / Math.max(1e-4, Math.hypot(p[0], p[1])) > 1 ? 0.94 : 1.06; }
    const p = headAt(x, y, z, 0.002);
    return plus(HEAD, p);
  }), 0.008, 0.008, 4, 12), mix(c.color, '#3a1420', 0.75));
  if (c.blush) k.both(ball(0.058, 10, 6), c.blush, { p: plus(HEAD, headAt(0.27, -0.1, -0.245)), s: [0.85, 0.65, 0.3], r: [0, -0.75, 0] });
}

/** The stubby wing on +x, its root at the origin. */
const wing = (c: Kind) => new Kit()
  .add(cut((s) => { s.moveTo(0, 0); s.quadraticCurveTo(0.06, 0.2, 0.24, 0.22); s.quadraticCurveTo(0.2, 0.14, 0.215, 0.08); s.quadraticCurveTo(0.15, 0.08, 0.14, 0.01); s.quadraticCurveTo(0.07, 0.03, 0, -0.05); s.closePath(); }, 0.016, 0, 4), c.pale)
  .add(taper([[0, -0.02, 0], [0.08, 0.16, 0], [0.25, 0.23, 0]], 0.022, 0.012, 6, 6), c.color)
  .build();
const TAIL: V3[] = [[0, 0.1, 0.2], [0.05, 0.07, 0.38], [0.19, 0.07, 0.47], [0.3, 0.13, 0.42]];

const star = (r: number, depth = 0.01) => cut((s) => { for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const q = i % 2 ? r * 0.45 : r; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } }, depth, 0, 1);

const KINDS: Record<number, Kind> = {
  1: { // Pip: a date-palm sprig on its head
    color: '#e8c070', pale: '#fff0cc', trim: '#c98f4a', iris: ['#8a4f1c', '#d9973a'], blush: '#f59a78', skin: 'clay',
    feature: ({ moving }) => {
      const frond = (len: number) => cut((s) => {
        s.moveTo(-0.012, 0);
        for (let i = 0; i < 6; i++) { const y = (len * (i + 0.6)) / 6.4; const w = 0.085 * Math.sin(Math.PI * (0.22 + (0.75 * i) / 6)); s.lineTo(-w, y + 0.035); s.lineTo(-w * 0.45, y + 0.04); }
        s.lineTo(0, len);
        for (let i = 5; i >= 0; i--) { const y = (len * (i + 0.6)) / 6.4; const w = 0.085 * Math.sin(Math.PI * (0.22 + (0.75 * i) / 6)); s.lineTo(w * 0.45, y + 0.04); s.lineTo(w, y + 0.035); }
        s.lineTo(0.012, 0);
        s.closePath();
      }, 0.012, 0, 2);
      for (const [a, tilt, len, col] of [[0, 0.75, 0.36, '#5f9e3a'], [2.1, 0.85, 0.34, '#4f8c34'], [-2.1, 0.85, 0.34, '#6fae45'], [1.05, 0.35, 0.27, '#82bd50'], [-1.05, 0.4, 0.27, '#5f9e3a']] as const) {
        const g = frond(len);
        // each frond arches over under its own weight
        const p = g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getY(i) / len) ** 2 * len * 0.55);
        g.computeVertexNormals();
        moving.add(g.rotateX(-tilt).rotateY(a), col, { p: [0, 0.01, 0] });
      }
      for (const [x, z] of [[0.045, -0.03], [-0.045, -0.02], [0, 0.045]] as const) moving.add(ball(0.032, 10, 8), '#9a5a26', { p: [x, 0.02, z], s: [0.9, 1.2, 0.9] });
    },
  },
  2: { // Mossy: clumps of moss and a daisy
    color: '#5aa040', pale: '#dcebae', trim: '#3f7a30', iris: ['#5a3a18', '#b98a3a'], blush: '#e89a7a', skin: 'clay',
    feature: ({ body }) => {
      const greens = ['#7cc04a', '#8fd158', '#4f8f38', '#6ab044'];
      const clumps: [V3, number][] = [[[0, 1, 0.05], 0.13], [[0.45, 1, -0.1], 0.1], [[-0.5, 1, 0.1], 0.11], [[0.3, 1, 0.5], 0.1], [[-0.35, 0.9, 0.7], 0.09], [[-0.2, 1, -0.45], 0.075], [[0.75, 0.6, 0.35], 0.08], [[-0.9, 0.45, 0.3], 0.07], [[0.1, 0.5, 1], 0.09]];
      clumps.forEach(([d, r], i) => body.add(lumpy(ball(r, 10, 7), 0.28, i * 3 + 1), greens[i % 4]!, { p: plus(HEAD, headAt(...d, -0.02)), s: [1, 0.62, 1] }));
      for (const [i, d] of ([[0.7, 0.3, 0.7], [-0.8, 0.1, 0.6], [0.2, -0.1, 1], [-0.3, 0.6, 0.8]] as V3[]).entries()) body.add(lumpy(ball(0.07, 8, 6), 0.28, i * 5 + 2), greens[(i + 1) % 4]!, { p: plus(BODY, bodyAt(...d, -0.01)), s: [1, 0.8, 1] });
      const at = plus(HEAD, headAt(0.5, 1, -0.2, 0.05));
      for (let i = 0; i < 6; i++) body.add(stud(0.035), '#fffaf0', { p: [at[0] + Math.cos(i * 1.047) * 0.045, at[1] + 0.012, at[2] + Math.sin(i * 1.047) * 0.045], s: [1, 0.45, 1] });
      body.add(ball(0.028, 8, 6), '#ffcf4a', { p: [at[0], at[1] + 0.025, at[2]], s: [1, 0.7, 1] });
    },
  },
  3: { // Coral: a scallop-shell helmet
    color: '#f08aa0', pale: '#ffe3dc', trim: '#ff6f6f', iris: ['#1f6d86', '#57c3cf'], blush: '#f4567e', skin: 'clay',
    feature: ({ body }) => {
      const N = 11;
      const g = new THREE.SphereGeometry(1, 55, 9, 0, Math.PI * 2, 0, Math.PI * 0.46);
      const p = g.attributes.position as THREE.BufferAttribute;
      const col = new Float32Array(p.count * 3);
      const a = new THREE.Color('#fff3e2');
      const b = new THREE.Color('#ffb08c');
      const c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const ang = Math.atan2(p.getX(i), -p.getZ(i));
        const down = Math.acos(Math.min(1, p.getY(i))) / (Math.PI * 0.46);
        const rib = 0.5 + 0.5 * Math.cos(ang * N);
        const r = 1 + (rib - 0.5) * 0.11 * down;
        p.setXYZ(i, p.getX(i) * r * 0.385, p.getY(i) * 0.24 - down ** 6 * (0.02 + rib * 0.05), p.getZ(i) * r * 0.365);
        c.copy(b).lerp(a, rib * 0.75 + 0.25 * (Math.sin(down * 11) * 0.5 + 0.5));
        col.set([c.r, c.g, c.b], i * 3);
      }
      g.computeVertexNormals();
      const flat = g.toNonIndexed();
      const cc = new THREE.BufferGeometry().setAttribute('color', new THREE.BufferAttribute(col, 3)).setIndex(g.index).toNonIndexed();
      flat.setAttribute('color', cc.attributes.color as THREE.BufferAttribute);
      body.use(flat, { p: plus(HEAD, [0, 0.13, 0.045]), r: [0.3, 0, 0] });
      body.add(ball(0.055, 14, 10), '#fffaf4', { p: plus(HEAD, [0, 0.365, 0.115]) });
      for (const [x, y] of [[0.2, -0.05], [-0.23, 0.02]] as const) body.add(star(0.05), '#ffb04a', { p: plus(BODY, bodyAt(x * 3, y, 0.8, 0.004)), r: [0, x > 0 ? 0.7 : -0.8, 0] });
    },
  },
  4: { // Prism: see-through, with crystal scales
    color: '#9ad8f0', pale: '#e6f9ff', trim: '#c9a8f5', iris: ['#5b4bd0', '#9fb0ff'], blush: '#f0a8dc', skin: 'glass',
    feature: ({ body, lit }) => {
      const cols = ['#b8ecff', '#c6b4ff', '#8fd8ff', '#ffc4ee'];
      const shard = (r: number, h: number) => new THREE.CylinderGeometry(0, r, h * 0.45, 5).translate(0, h * 0.45, 0).toNonIndexed();
      const stem = (r: number, h: number) => new THREE.CylinderGeometry(r, r * 0.72, h * 0.5, 5, 1, true).toNonIndexed();
      const at: [V3, V3, number][] = [
        [plus(HEAD, headAt(0, 1, 0.1)), [0.15, 0, 0], 0.22], [plus(HEAD, headAt(0.45, 1, 0.1)), [0.15, 0, -0.5], 0.17], [plus(HEAD, headAt(-0.45, 1, 0.1)), [0.15, 0, 0.5], 0.17],
        [plus(HEAD, headAt(0, 0.9, 0.8)), [0.75, 0, 0], 0.19], [plus(HEAD, headAt(0.4, 0.5, 0.9)), [1.1, 0, -0.5], 0.14], [plus(HEAD, headAt(-0.4, 0.5, 0.9)), [1.1, 0, 0.5], 0.14],
        [plus(BODY, bodyAt(0, 0.6, 1)), [1, 0, 0], 0.16], [plus(BODY, bodyAt(0.5, 0.1, 0.9)), [1.35, 0, -0.5], 0.12], [plus(BODY, bodyAt(-0.5, 0.1, 0.9)), [1.35, 0, 0.5], 0.12],
      ];
      at.forEach(([p, r, h], i) => {
        const g = [shard(h * 0.3, h), stem(h * 0.3, h)];
        for (const x of g) { x.computeVertexNormals(); body.add(x, cols[i % 4]!, { p, r, to: '#ffffff' }); }
      });
      for (const [x, y, z] of [[0.33, 0.5, -0.42], [-0.42, 0.3, -0.2], [0.35, 0.05, 0]] as V3[]) lit.add(star(0.03, 0.004), '#ffffff', { p: [x, y + 0.5, z] });
    },
  },
  5: { // Rivet: goggles pushed up on its forehead
    color: '#5a80a8', pale: '#c8d6e2', trim: '#c98a4a', iris: ['#a8641c', '#ffc04a'], skin: 'metal',
    feature: ({ body, lit }) => {
      const strap: V3[] = [];
      for (let i = 0; i <= 14; i++) { const a = -2.55 + (i / 14) * 5.1; const front = Math.max(0, -Math.cos(a)); strap.push([Math.sin(a), 0.5 + front * 0.45, Math.cos(a)]); }
      body.add(cord(headAt, HEAD, strap, 0.03, 0.03, 0.006), '#4a2f22');
      for (const s of [1, -1]) {
        const p = plus(HEAD, headAt(0.42 * s, 0.95, -0.88, 0.015));
        const r: V3 = [0.72, -0.3 * s, 0];
        body.add(cyl(0.105, 0.115, 0.07, 22).rotateX(Math.PI / 2), '#b8783a', { p, r }).add(ring(0.1, 0.022, Math.PI * 2, 24), '#e0a552', { p: plus(p, [-0.01 * s, 0.022, -0.028]), r });
        lit.add(ball(0.088, 16, 10), '#7fe6ff', { p: plus(p, [-0.009 * s, 0.018, -0.022]), r, s: [1, 1, 0.25], to: '#e2fbff' });
      }
      body.add(rb(0.07, 0.035, 0.035, 0.012), '#e0a552', { p: plus(HEAD, headAt(0, 0.95, -0.9, 0.03)), r: [0.72, 0, 0] });
      for (const [x, y, z] of [[1, 0.05, 0.25], [1, -0.35, 0.25], [1, 0.05, 0.75], [1, -0.35, 0.75]] as V3[]) body.both(stud(0.018), '#d9e4ee', { p: plus(HEAD, headAt(x, y, z)) });
      for (const y of [-0.3, 0.2]) body.both(stud(0.016), '#d9e4ee', { p: plus(BODY, bodyAt(1, y, 0.15)) });
      body.add(ring(0.1, 0.014, Math.PI * 2, 20), '#3d5a78', { p: plus(BODY, [0, 0.02, 0.205]) });
    },
  },
  6: { // Sprinkles: candy spots
    color: '#f0a8d8', pale: '#fff4fb', trim: '#9fe3e0', iris: ['#7a3aa8', '#d58bff'], blush: '#ff6fa8', skin: 'clay',
    feature: ({ body }) => {
      const cols = ['#fff07a', '#8fe8e0', '#ffffff', '#b79cff', '#ff8a8a', '#9fe69a'];
      for (let i = 0; i < 34; i++) {
        // an even scatter (the golden angle), kept off the face
        const y = 1 - (2 * (i + 0.5)) / 34;
        const r = Math.sqrt(1 - y * y);
        const d: V3 = [Math.cos(i * 2.399) * r, y, Math.sin(i * 2.399) * r];
        if (d[2] < -0.1 && d[1] < 0.55) continue;
        const spot = i % 3 === 0;
        const put = { p: plus(HEAD, headAt(...d, spot ? -0.006 : 0.002)), r: [...facing(...d).slice(0, 2), i * 1.3] as V3 };
        if (spot) body.add(ball(0.045, 9, 5), cols[i % 6]!, { ...put, s: [1, 1, 0.3] });
        else body.add(new THREE.CapsuleGeometry(0.011, 0.036, 1, 5), cols[i % 6]!, put);
      }
      for (let i = 0; i < 16; i++) {
        const d: V3 = [Math.cos(i * 2.399), 0.8 - i * 0.1, Math.sin(i * 2.399)];
        if (d[2] < -0.2) continue;
        body.add(ball(0.034, 8, 5), cols[(i + 2) % 6]!, { p: plus(BODY, bodyAt(...d, -0.004)), r: facing(...d), s: [1, 1, 0.3] });
      }
      // a swirl of cream with a cherry
      body.add(turned([[0.11, 0], [0.12, 0.03], [0.085, 0.055], [0.09, 0.08], [0.055, 0.105], [0.055, 0.125], [0.015, 0.16], [0, 0.165]], 18), '#fffaf4', { p: plus(HEAD, [0, 0.275, 0.02]) });
      body.add(ball(0.042, 12, 10), '#f0433f', { p: plus(HEAD, [0.01, 0.455, 0.02]) });
    },
  },
  7: { // Wisp: pale and glowing, a little flame for a crest
    color: '#d8e0f0', pale: '#ffffff', trim: '#a9b8f0', iris: ['#5a6ae0', '#a8f0ff'], blush: '#c9b4ff', skin: 'ghost',
    feature: ({ moving, lit }) => {
      const flame = (r: number, h: number) => turned([[0, 0], [r * 0.75, h * 0.1], [r, h * 0.28], [r * 0.72, h * 0.52], [r * 0.3, h * 0.8], [0, h]], 14);
      moving.add(flame(0.1, 0.34), '#9fc4ff', { p: [0, -0.03, 0], to: '#f2fbff' }).add(flame(0.06, 0.2), '#9fc4ff', { p: [0.085, -0.025, 0.02], r: [0, 0, -0.35], to: '#f2fbff' }).add(flame(0.055, 0.18), '#9fc4ff', { p: [-0.085, -0.025, 0.03], r: [0, 0, 0.35], to: '#f2fbff' });
      for (const [x, y, z, r] of [[0.42, 0.72, 0.1, 0.03], [-0.45, 0.45, 0.05, 0.024], [0.38, 0.3, 0.32, 0.02], [-0.33, 1.0, 0.2, 0.018]] as const) lit.add(ball(r, 10, 8), '#cfe6ff', { p: [x, y, z] });
    },
  },
  8: { // Zephyr: big soft ears and a cloud of fluff
    color: '#f4f8ff', pale: '#dcecff', trim: '#a9d0f5', iris: ['#2f7fd0', '#8fd0ff'], blush: '#ffb0b8', skin: 'clay',
    feature: ({ body }) => {
      for (const [x, y, z, r] of [[0, 0.3, -0.05, 0.1], [0.09, 0.29, 0.03, 0.085], [-0.09, 0.29, 0.02, 0.09], [0, 0.31, 0.11, 0.085]] as const) body.add(ball(r, 10, 7), '#ffffff', { p: plus(HEAD, [x, y, z]), s: [1, 0.8, 1] });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; body.add(ball(0.075, 7, 5), '#ffffff', { p: [Math.sin(a) * 0.19, 0.4, 0.05 + Math.cos(a) * 0.17] }); }
    },
  },
  9: { // Byte: neon stripes on a dark hide
    color: '#1c3a4c', pale: '#2c5a68', trim: '#40f0d0', iris: ['#10b8a0', '#a8fff0'], skin: 'clay',
    feature: ({ body, lit }) => {
      const on = '#40f0d0';
      for (const z of [0.1, 0.62]) { const pts: V3[] = []; for (let i = 0; i <= 14; i++) { const a = -1.75 + (i / 14) * 3.5; pts.push([Math.sin(a), Math.cos(a), z]); } lit.add(cord(headAt, HEAD, pts, 0.017), on); }
      for (const y of [-0.25, 0.3]) { const pts: V3[] = []; for (let i = 0; i <= 14; i++) { const a = -1.9 + (i / 14) * 3.8; pts.push([Math.sin(a), y, Math.cos(a)]); } lit.add(cord(bodyAt, BODY, pts, 0.014), on); }
      lit.both(cord(headAt, HEAD, [[0.25, 1, -0.55], [0.5, 1, -0.6], [0.8, 0.75, -0.55], [1, 0.3, -0.45]], 0.011), '#ff5fd0');
      lit.add(ring(0.09, 0.012, Math.PI * 2, 4), '#ff5fd0', { p: plus(BODY, [0, 0.02, 0.225]) });
      body.add(cyl(0.012, 0.016, 0.16, 8), '#35505c', { p: plus(HEAD, [0, 0.36, 0]) });
      lit.add(ball(0.04, 12, 10), on, { p: plus(HEAD, [0, 0.46, 0]) });
    },
  },
  10: { // Tick: a spring for a tail and a key in its back
    color: '#c09040', pale: '#f2dca0', trim: '#8a5a2a', iris: ['#7a2f1a', '#e8803a'], skin: 'metal',
    feature: ({ body, moving }) => {
      const pts: V3[] = [];
      for (let i = 0; i <= 72; i++) { const u = i / 72; const a = u * Math.PI * 2 * 6; const r = 0.085 * (1 - u * 0.35); pts.push([Math.cos(a) * r, Math.sin(a) * r, u * 0.42]); }
      moving.add(taper(pts, 0.019, 0.019, 5, 84), '#e6c887').add(ball(0.065, 14, 10), '#c85a3a', { p: [0, 0, 0.45] });
      body.add(cyl(0.022, 0.022, 0.14, 10).rotateX(Math.PI / 2), '#8a5a2a', { p: plus(BODY, [0, 0.12, 0.24]) });
      body.both(ring(0.062, 0.02, Math.PI * 2, 18), '#f0cf7a', { p: plus(BODY, [0.07, 0.12, 0.31]) });
      // a clock hand on a little dial on its forehead
      const p = plus(HEAD, headAt(0, 0.75, -0.9, 0.004));
      const r: V3 = [0.62, 0, 0];
      body.add(cyl(0.075, 0.08, 0.025, 22).rotateX(Math.PI / 2), '#fff6e0', { p, r }).add(ring(0.077, 0.014, Math.PI * 2, 22), '#8a5a2a', { p, r });
      body.add(rb(0.012, 0.055, 0.01, 0.004), '#3a2418', { p: plus(p, [0, 0.03, -0.008]), r }).add(rb(0.04, 0.012, 0.01, 0.004), '#3a2418', { p: plus(p, [-0.018, 0.008, -0.016]), r });
      for (const y of [-0.35, 0.1]) body.both(stud(0.018), '#8a5a2a', { p: plus(HEAD, headAt(1, y, 0.55)) });
    },
  },
  11: { // Luna: a glowing crescent on its brow, stars on its back
    color: '#c8ccd8', pale: '#f4f6ff', trim: '#8f9ac8', iris: ['#4a4f9a', '#b8c4ff'], blush: '#e8b0cc', skin: 'metal',
    feature: ({ lit }) => {
      const moon = cut((s) => { s.absarc(0, 0, 0.085, 1.055, Math.PI * 2 - 1.055, false); s.absarc(0.045, 0, 0.074, Math.PI * 2 - 1.612, 1.612, true); }, 0.014, 0.008, 16);
      lit.add(moon, '#fff3b0', { p: plus(HEAD, headAt(0.03, 0.78, -0.86, 0.012)), r: [0.62, 0, 0.45] });
      for (const [d, r] of [[[0.7, 0.6, 0.75], 0.045], [[-0.6, 0.85, 0.55], 0.035], [[-0.75, 0.1, 0.8], 0.03], [[0.3, 0.3, 1], 0.035]] as [V3, number][]) lit.add(star(r, 0.006), '#fff6cc', { p: plus(HEAD, headAt(...d, 0.003)), r: facing(...d) });
      for (const [d, r] of [[[0.6, 0.3, 0.8], 0.035], [[-0.7, -0.1, 0.7], 0.03]] as [V3, number][]) lit.add(star(r, 0.006), '#fff6cc', { p: plus(BODY, bodyAt(...d, 0.003)), r: facing(...d) });
    },
  },
};

/** Where each world's moving part sits. */
const MOVING_AT: Record<number, V3> = { 1: plus(HEAD, [0, 0.28, 0.01]), 7: plus(HEAD, [0, 0.29, 0.02]), 10: [0, 0.16, 0.24] };

interface Built { body: THREE.BufferGeometry; lit: THREE.BufferGeometry | null; moving: THREE.BufferGeometry | null; tail: THREE.BufferGeometry | null; wing: THREE.BufferGeometry; ear: THREE.BufferGeometry | null }
const builds = new Map<number, Built>();
function build(world: number): Built {
  const hit = builds.get(world);
  if (hit) return hit;
  const c = KINDS[world]!;
  const parts: Parts = { body: new Kit(), lit: new Kit(), moving: new Kit(), color: c.color, trim: c.trim };
  baseBody(parts.body, c);
  c.feature(parts);
  const some = (k: Kit) => { const g = k.build(); return (g.attributes.position as THREE.BufferAttribute).count ? g : null; };
  const out: Built = {
    body: parts.body.build(),
    lit: some(parts.lit),
    moving: some(parts.moving),
    tail: world === 10 ? null : new Kit().add(taper(TAIL.map((p) => [p[0], p[1] - 0.1, p[2] - 0.2] as V3), 0.095, 0.03, 9, 10), c.color).add(cone(0.055, 0.12, 10), c.trim, { p: [0.325, 0.065, 0.19], r: [0.3, 0, -0.75] }).build(),
    wing: wing(c),
    // Zephyr's ears: long, soft, pale inside
    ear: world === 8 ? new Kit().add(ball(0.15, 14, 9), c.color, { p: [0.2, 0.1, 0], s: [1.5, 0.95, 0.35] }).add(ball(0.11, 12, 8), '#a9d4f8', { p: [0.21, 0.1, -0.028], s: [1.5, 0.85, 0.3] }).build() : null,
  };
  builds.set(world, out);
  return out;
}

function makeMaterial(c: Kind): THREE.MeshStandardMaterial {
  switch (c.skin) {
    case 'metal': return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.35 });
    case 'glass': return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.82, emissive: '#5ab0e0', emissiveIntensity: 0.16 });
    case 'ghost': return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#8fa8ff', emissiveIntensity: 0.3 });
    default: return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 });
  }
}

/** The front half of the painted eyeball is all that shows, at a fraction of its triangles. */
const eyeDome = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    g = new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const r = Math.min(1, Math.acos(Math.min(1, -p.getZ(i))) / 1.5) * 0.5;
      const l = Math.hypot(p.getX(i), p.getY(i)) || 1;
      uv.setXY(i, 0.5 - (p.getX(i) / l) * r, 0.5 + (p.getY(i) / l) * r);
    }
    return g;
  };
})();
const EYES: V3[] = [[0.17, 0.045, -0.27], [-0.17, 0.045, -0.27]];

export function Hatchling({ world, still, hop = 0 }: { world: number; still?: boolean; hop?: number | (() => number) }) {
  const w = KINDS[world] ? world : 1;
  const c = KINDS[w]!;
  const g = useMemo(() => build(w), [w]);
  const mats = useMemo(() => ({
    body: makeMaterial(c),
    eye: new THREE.MeshPhysicalMaterial({ map: eyeTexture({ ball: ['#fffdf6', '#e8dccb'], iris: c.iris, rim: mix(c.iris[0], '#120a10', 0.7), pupil: '#15101a', size: 0.37 }), roughness: 0.12, clearcoat: 1 }),
  }), [c]);
  useEffect(() => () => { mats.body.dispose(); mats.eye.dispose(); }, [mats]);
  const root = useRef<THREE.Group>(null);
  const eyes = useRef<(THREE.Mesh | null)[]>([]);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const ears = useRef<(THREE.Group | null)[]>([]);
  const tail = useRef<THREE.Mesh>(null);
  const moving = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (still) return;
    const t = s.clock.elapsedTime + w * 1.7;
    const h = typeof hop === 'function' ? hop() : hop;
    const jump = Math.abs(Math.sin(t * 7)) * h;
    const breathe = Math.sin(t * 2.6) * 0.018;
    if (root.current) {
      root.current.position.y = jump * 0.22;
      root.current.scale.set(1 - breathe * 0.6 - jump * 0.05, 1 + breathe + jump * 0.08, 1 - breathe * 0.6 - jump * 0.05);
      root.current.rotation.z = Math.sin(t * 1.3) * 0.035;
    }
    const blink = t % 3.7 < 0.13 ? 0.08 : 1;
    for (const e of eyes.current) if (e) e.scale.y = 0.128 * blink;
    const flap = h > 0.05 ? Math.sin(t * 18) * 0.5 : Math.max(0, Math.sin(t * 0.9) - 0.75) * Math.sin(t * 22) * 1.6;
    wings.current.forEach((x) => { if (x) x.rotation.y = -0.45 + flap * 0.6; });
    ears.current.forEach((x) => { if (x) x.rotation.z = -0.12 + Math.sin(t * 2.1) * 0.1 + jump * 0.35; });
    if (tail.current) tail.current.rotation.y = Math.sin(t * 3.1) * 0.22;
    const m = moving.current;
    if (!m) return;
    if (w === 10) { m.scale.z = 1 + Math.sin(t * 6) * 0.14 + jump * 0.4; m.rotation.x = -0.5 + Math.sin(t * 6) * 0.07; m.rotation.y = Math.sin(t * 2.3) * 0.25; }
    else if (w === 7) { m.scale.set(1, 1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 5.3) * 0.06, 1); m.rotation.z = Math.sin(t * 3.7) * 0.1; }
    else { m.rotation.z = Math.sin(t * 1.9) * 0.07; m.rotation.x = -jump * 0.2; }
  });
  return (
    <group ref={root}>
      <mesh geometry={g.body} material={mats.body} castShadow receiveShadow />
      {g.lit && <mesh geometry={g.lit} material={LIT} />}
      {EYES.map((p, i) => (
        <mesh key={i} ref={(m) => { eyes.current[i] = m; }} geometry={eyeDome()} material={mats.eye} position={plus(HEAD, p)} rotation={[0.16, i ? 0.32 : -0.32, 0]} scale={[0.108, 0.128, 0.06]} />
      ))}
      {g.tail && <mesh ref={tail} geometry={g.tail} material={mats.body} position={[0, 0.1, 0.2]} castShadow />}
      {g.moving && <mesh ref={moving} geometry={g.moving} material={w === 7 ? LIT : mats.body} position={MOVING_AT[w]} rotation={w === 10 ? [-0.5, 0, 0] : [0, 0, 0]} castShadow />}
      {[1, -1].map((side, i) => (
        <group key={side} scale={[side, 1, 1]}>
          <group ref={(x) => { wings.current[i] = x; }} position={[0.13, 0.33, 0.2]} rotation={[0, -0.45, 0]}>
            <mesh geometry={g.wing} material={mats.body} castShadow />
          </group>
          {g.ear && (
            <group ref={(x) => { ears.current[i] = x; }} position={plus(HEAD, [0.27, 0.12, 0.06])} rotation={[0, 0, -0.12]}>
              <mesh geometry={g.ear} material={mats.body} castShadow />
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

/** Triangles drawn for one hatchling (the budget is a few thousand). */
export function triangles(world: number): number {
  const g = build(world);
  const n = (x: THREE.BufferGeometry | null) => (x ? (x.index?.count ?? (x.attributes.position as THREE.BufferAttribute).count) / 3 : 0);
  return n(g.body) + n(g.lit) + n(g.moving) + n(g.tail) + 2 * (n(g.wing) + n(g.ear) + n(eyeDome()));
}
