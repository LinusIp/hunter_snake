/**
 * The people of the worlds, after docs/concepts/07: very big heads, small bodies, dot eyes and rosy cheeks. Each
 * person is four painted meshes (body, two legs, one swinging arm), built once and shared.
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ball, caps, CLAY, cone, cut, cyl, Kit, mix, model, rb, ring, taper, turned, type Put } from './clay.ts';

export type Role = 'knight' | 'guard' | 'farmer' | 'woman' | 'beret' | 'traveller' | 'king';
export type Mood = 'calm' | 'scared' | 'angry';

const SKIN = '#ffcfa6';
const HAIR = '#5f4030';
const BOOT = '#4d3222';
const BELT = '#5c3d28';
const STEEL = '#9aa1a8';
const STEEL_HI = '#b9c0c6';
const CREAM = '#f6ead2';
const WOOD = '#7c5030';

interface Parts { body: THREE.BufferGeometry; leg: THREE.BufferGeometry; arm: THREE.BufferGeometry }

/** A tunic: a soft bell, wider at the hem. */
const tunic = (hem: number, top: number, h: number) => turned([[0, 0], [hem * 0.94, 0], [hem, 0.02], [hem * 0.99, 0.06], [(hem + top) / 2 + 0.01, h * 0.55], [top, h * 0.88], [top * 0.7, h], [0, h]], 22);

function face(k: Kit, mood: Mood, y: number, opts: { glow?: string; stache?: boolean } = {}): void {
  const scared = mood === 'scared';
  const eye = opts.glow ?? '#1b1512';
  k.both(ball(0.033, 12, 10), eye, { p: [0.105, y, 0.283], s: scared ? [1.15, 1.6, 0.6] : [1, 1.5, 0.6] });
  if (!opts.glow) k.both(ball(0.011, 8, 6), '#ffffff', { p: [0.098, y + 0.022, 0.303] });
  k.both(ball(0.05, 12, 8), '#ff9c86', { p: [0.185, y - 0.075, 0.245], s: [1, 0.62, 0.3], r: [0, 0.6, 0] });
  if (mood === 'angry') k.both(caps(0.014, 0.065, 6), '#3a251a', { p: [0.105, y + 0.088, 0.292], r: [0, 0, Math.PI / 2 - 0.42] });
  if (scared) k.add(ball(0.034, 12, 10), '#6b1d1d', { p: [0, y - 0.105, 0.296], s: [1, 1.25, 0.4] }).both(caps(0.012, 0.05, 6), HAIR, { p: [0.11, y + 0.115, 0.28], r: [0, 0, Math.PI / 2 + 0.4] });
  else if (opts.stache) {
    k.add(ball(0.05, 12, 10), mix(SKIN, '#f08a68', 0.35), { p: [0, y - 0.05, 0.315] });
    k.both(taper([[0, y - 0.1, 0.31], [0.09, y - 0.115, 0.305], [0.16, y - 0.06, 0.27]], 0.042, 0.012, 8), '#3a2a22');
  } else k.add(ring(0.036, 0.009, Math.PI * 0.8, 12).rotateZ(Math.PI * 1.1), '#a3573f', { p: [0, y - 0.075, 0.3] });
}

const HEAD_Y = 0.73;
/** The head itself: a soft block, a little wider than tall. */
const head = (k: Kit, mood: Mood, o?: { glow?: string; stache?: boolean }): Kit => {
  k.add(rb(0.64, 0.56, 0.6, 0.25, 5), SKIN, { p: [0, HEAD_Y, 0] });
  face(k, mood, HEAD_Y - 0.02, o);
  return k;
};
const ears = (k: Kit) => k.both(ball(0.07, 12, 10), SKIN, { p: [0.325, HEAD_Y - 0.03, 0.02], s: [0.6, 1, 0.8] });
const belt = (k: Kit, r: number, y: number) => k.add(cyl(r, r + 0.008, 0.06, 22), BELT, { p: [0, y, 0] }).add(rb(0.1, 0.085, 0.03, 0.015, 1), '#c79a4c', { p: [0, y, r + 0.005] }).add(rb(0.055, 0.042, 0.032, 0.01, 1), BELT, { p: [0, y, r + 0.008] });
/** The resting arm, on the left. */
const offArm = (k: Kit, sleeve: string, put: Put = {}) => k.add(caps(0.068, 0.1, 10), sleeve, { p: [-0.245, 0.34, 0.01], r: [0, 0, -0.42], ...put }).add(ball(0.067, 12, 10), SKIN, { p: [-0.295, 0.215, 0.02] });
/** The moving arm hangs from its shoulder at the origin; the hand ends at (0, -0.15). */
const arm = (sleeve: string): Kit => new Kit().add(caps(0.068, 0.1, 10), sleeve, { p: [0, -0.06, 0] }).add(ball(0.067, 12, 10), SKIN, { p: [0, -0.18, 0.01] });
const leg = (color: string): THREE.BufferGeometry => new Kit().add(caps(0.07, 0.05, 10), color, { p: [0, -0.02, 0] }).add(rb(0.15, 0.11, 0.2, 0.05, 3), BOOT, { p: [0, -0.1, 0.025] }).build();

function shield(k: Kit, at: Put, a: string, b: string): void {
  const s = (sh: THREE.Shape) => { sh.moveTo(-0.15, 0.16); sh.quadraticCurveTo(0, 0.2, 0.15, 0.16); sh.bezierCurveTo(0.17, -0.02, 0.1, -0.16, 0, -0.22); sh.bezierCurveTo(-0.1, -0.16, -0.17, -0.02, -0.15, 0.16); };
  const g = new Kit().add(cut(s, 0.04, 0.02), STEEL).add(cut(s, 0.02, 0.006), b, { p: [0, 0, 0.032], s: [0.84, 0.84, 1] });
  g.add(rb(0.118, 0.13, 0.012, 0.004, 1), a, { p: [-0.062, 0.07, 0.048] }).add(rb(0.09, 0.11, 0.012, 0.004, 1), a, { p: [0.05, -0.065, 0.048] });
  k.use(g.build(), at);
}

function build(role: Role, mood: Mood, main: string, accent: string): Parts {
  const k = new Kit();
  let sleeve = main;
  let trousers = BELT;
  let a: Kit;
  // tools are built around the hand, then turned back upright against the arm's tilt
  const held = (kit: Kit, tool: Kit) => kit.use(tool.build(), { p: [0.02, -0.18, 0.07], r: [0, 0, -0.34] });
  switch (role) {
    case 'knight':
    case 'king': {
      const king = role === 'king';
      k.add(tunic(0.245, 0.19, 0.34), main, { p: [0, 0.15, 0] });
      belt(k, 0.224, 0.265);
      // cape and collar
      k.add(ring(0.17, 0.062, Math.PI * 2, 20).rotateX(Math.PI / 2), accent, { p: [0, 0.47, 0], s: [1.08, 0.9, 1.05] });
      k.add(cut((s) => { s.moveTo(-0.17, 0.2); s.lineTo(0.17, 0.2); s.bezierCurveTo(0.24, 0, 0.3, -0.1, 0.28, -0.2); s.quadraticCurveTo(0, -0.25, -0.28, -0.2); s.bezierCurveTo(-0.3, -0.1, -0.24, 0, -0.17, 0.2); }, 0.035, 0.015), accent, { p: [0, 0.29, -0.225], r: [0.17, 0, 0] });
      offArm(k, sleeve);
      head(k, mood, king ? { glow: '#ff3b3b', stache: true } : undefined);
      if (king) {
        ears(k);
        k.add(cyl(0.27, 0.25, 0.12, 20, true), '#f0b429', { p: [0, 1.03, 0] }).add(cyl(0.25, 0.25, 0.05, 20), '#a3241f', { p: [0, 1.02, 0] });
        for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; k.add(cone(0.065, 0.15, 4), '#f0b429', { p: [Math.cos(t) * 0.255, 1.13, Math.sin(t) * 0.255] }).add(ball(0.028, 8, 6), i % 2 ? '#e23b3b' : '#4aa8e8', { p: [Math.cos(t) * 0.265, 1.2, Math.sin(t) * 0.265] }); }
      } else {
        // great helm with its visor raised, and a curling plume
        k.add(new THREE.SphereGeometry(0.365, 26, 16, 0, Math.PI * 2, 0, Math.PI / 2), STEEL, { p: [0, 0.8, -0.015], s: [1, 0.92, 1] });
        k.add(new THREE.CylinderGeometry(0.366, 0.36, 0.2, 26, 1, true, 0.85, Math.PI * 2 - 1.7), STEEL, { p: [0, 0.71, -0.03], s: [1, 1, 0.94] });
        k.add(rb(0.7, 0.2, 0.2, 0.07, 3), STEEL_HI, { p: [0, 0.91, 0.27], r: [0.28, 0, 0] });
        for (const x of [-0.18, -0.06, 0.06, 0.18]) k.add(rb(0.045, 0.12, 0.02, 0.02, 2), '#2a2320', { p: [x, 0.925, 0.375], r: [0.28, 0, 0] });
        k.both(cyl(0.075, 0.075, 0.05, 16), STEEL_HI, { p: [0.365, 0.8, 0.05], r: [0, 0, Math.PI / 2] });
        // the face opening
        k.add(rb(0.5, 0.34, 0.1, 0.05, 4), SKIN, { p: [0, 0.69, 0.236] });
        face(k, mood, HEAD_Y - 0.03, {});
        k.both(rb(0.07, 0.36, 0.3, 0.03, 2), STEEL, { p: [0.325, 0.67, 0.14] });
        k.add(taper([[0, 1.1, -0.02], [0, 1.27, -0.02], [0, 1.33, -0.16], [0, 1.24, -0.32], [0, 1.1, -0.4]], 0.075, 0.07, 12, 18), accent).add(ball(0.072, 12, 10), accent, { p: [0, 1.1, -0.4] });
      }
      shield(k, { p: [-0.3, 0.3, 0.14], r: [0, -0.35, 0], s: 1.05 }, CREAM, main);
      a = held(arm(sleeve), new Kit().add(rb(0.07, 0.48, 0.024, 0.01, 1), '#d7dde2', { p: [0, 0.3, 0] }).add(rb(0.18, 0.045, 0.055, 0.015, 1), '#c79a4c', { p: [0, 0.07, 0] }));
      break;
    }
    case 'guard':
      sleeve = CREAM;
      k.add(tunic(0.245, 0.19, 0.34), main, { p: [0, 0.15, 0] }).add(new THREE.CylinderGeometry(0.212, 0.262, 0.29, 14, 1, true, -Math.PI / 2, Math.PI / 2), CREAM, { p: [0, 0.305, 0.002] });
      belt(k, 0.235, 0.265);
      k.add(ring(0.17, 0.085, Math.PI * 2, 22).rotateX(Math.PI / 2), accent, { p: [0, 0.48, 0], s: [1.15, 0.95, 1.12] });
      offArm(k, sleeve);
      head(k, mood);
      k.add(rb(0.66, 0.2, 0.3, 0.09, 3), HAIR, { p: [0, 0.8, -0.16] });
      k.add(turned([[0.44, 0], [0.45, 0.03], [0.4, 0.06], [0.36, 0.14], [0.29, 0.28], [0.15, 0.38], [0, 0.41]], 26), STEEL, { p: [0, 0.83, -0.01] }).add(rb(0.05, 0.1, 0.72, 0.025, 2), STEEL_HI, { p: [0, 1.1, 0.0], s: [1, 2.2, 0.72] });
      a = held(arm(sleeve), new Kit().add(cyl(0.022, 0.022, 1.0, 8), WOOD, { p: [0, 0.28, 0] }).add(cone(0.07, 0.26, 4), STEEL_HI, { p: [0, 0.94, 0] }).add(cyl(0.045, 0.03, 0.06, 8), STEEL, { p: [0, 0.79, 0] }));
      break;
    case 'farmer':
      sleeve = CREAM;
      trousers = '#4f86b8';
      k.add(tunic(0.225, 0.19, 0.34), CREAM, { p: [0, 0.15, 0] }).add(tunic(0.24, 0.215, 0.2), '#4f86b8', { p: [0, 0.14, 0] }).add(rb(0.22, 0.17, 0.06, 0.03, 2), '#4f86b8', { p: [0, 0.37, 0.165], r: [-0.14, 0, 0] });
      k.both(rb(0.05, 0.2, 0.035, 0.012, 1), '#4f86b8', { p: [0.1, 0.43, 0.14], r: [-0.5, 0, 0] }).both(ball(0.024, 8, 6), '#e0aa45', { p: [0.095, 0.415, 0.19] });
      offArm(k, sleeve);
      head(k, mood);
      ears(k).add(rb(0.67, 0.28, 0.5, 0.12, 4), HAIR, { p: [0, 0.86, -0.09] });
      for (const [x, r] of [[-0.17, 0.4], [0, 0.1], [0.16, -0.35]] as const) k.add(ball(0.1, 12, 8), HAIR, { p: [x, 0.915, 0.235], s: [1.1, 0.7, 0.55], r: [0, 0, r] });
      k.add(turned([[0.55, 0], [0.56, 0.02], [0.45, 0.05], [0.32, 0.06], [0.3, 0.09], [0.28, 0.19], [0.18, 0.25], [0, 0.26]], 28), '#eec262', { p: [0, 0.95, -0.02], r: [-0.06, 0, 0] }).add(cyl(0.3, 0.315, 0.055, 26), '#7c4a2c', { p: [0, 1.03, -0.025], r: [-0.06, 0, 0] });
      {
        const fork = new Kit().add(cyl(0.022, 0.022, 0.72, 8), WOOD, { p: [0, 0.16, 0] }).add(rb(0.19, 0.035, 0.03, 0.01, 1), STEEL, { p: [0, 0.53, 0] });
        for (const x of [-0.08, 0, 0.08]) fork.add(caps(0.015, 0.2, 6), STEEL, { p: [x, 0.64, 0] });
        a = held(arm(sleeve), fork);
      }
      break;
    case 'woman':
      sleeve = '#4f8f5c';
      trousers = '#4f8f5c';
      k.add(turned([[0, 0], [0.3, 0], [0.31, 0.03], [0.24, 0.2], [0.185, 0.32], [0.13, 0.38], [0, 0.38]], 24), '#4f8f5c', { p: [0, 0.1, 0] }).add(new THREE.CylinderGeometry(0.218, 0.322, 0.235, 18, 1, true, -0.72, 1.44), CREAM, { p: [0, 0.24, 0.004] });
      k.add(cyl(0.196, 0.205, 0.05, 20), '#7c4a2c', { p: [0, 0.35, 0] }).both(rb(0.11, 0.05, 0.05, 0.02, 2), CREAM, { p: [0.06, 0.47, 0.14], r: [0.3, 0, 0.3] });
      offArm(k, sleeve, { r: [0.5, 0, -0.3] });
      head(k, mood);
      k.add(rb(0.54, 0.2, 0.3, 0.1, 4), HAIR, { p: [0, 0.895, 0.155], r: [-0.15, 0, 0] }).both(rb(0.09, 0.2, 0.2, 0.04, 3), HAIR, { p: [0.285, 0.82, 0.1] });
      // the headscarf
      k.add(new THREE.SphereGeometry(0.385, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), '#f0dcb4', { p: [0, 0.77, -0.06], s: [1.02, 1, 1.02], r: [-0.3, 0, 0] }).both(ball(0.15, 12, 10), '#f0dcb4', { p: [0.27, 0.6, -0.12], s: [0.6, 1.2, 0.9], r: [0, 0, 0.35] }).add(ball(0.12, 12, 10), HAIR, { p: [0, 0.52, -0.25] }).add(ring(0.335, 0.03, Math.PI, 24), '#c8574a', { p: [0, 0.79, 0.07], r: [-0.3, 0, 0], s: [1.12, 1.02, 1] });
      a = arm(sleeve).add(cyl(0.07, 0.07, 0.045, 12), CREAM, { p: [0, -0.13, 0] });
      break;
    case 'beret':
      sleeve = CREAM;
      trousers = '#a8433a';
      k.add(tunic(0.25, 0.21, 0.34), CREAM, { p: [0, 0.15, 0] }).add(tunic(0.255, 0.24, 0.12), '#a8433a', { p: [0, 0.13, 0] });
      k.both(rb(0.15, 0.3, 0.34, 0.06, 3), '#85593a', { p: [0.175, 0.33, 0.02], r: [0, 0, 0.1] });
      belt(k, 0.245, 0.26);
      offArm(k, sleeve);
      head(k, mood, { stache: true });
      ears(k).add(rb(0.67, 0.2, 0.44, 0.09, 3), HAIR, { p: [0, 0.84, -0.12] });
      k.add(ball(0.42, 26, 16), '#3f74ad', { p: [0.02, 0.99, -0.02], s: [1.05, 0.4, 1], r: [0, 0, -0.1] }).add(cyl(0.34, 0.345, 0.07, 24), '#345f90', { p: [0, 0.91, 0] }).add(cut((s) => { s.moveTo(0, 0); s.quadraticCurveTo(0.12, 0.08, 0.07, 0.28); s.quadraticCurveTo(-0.07, 0.16, 0, 0); }, 0.02, 0.012), '#fff6e2', { p: [0.33, 1.0, 0.14], r: [0, 0.3, -0.6] });
      a = arm(sleeve);
      break;
    case 'traveller': {
      trousers = '#4d3a33';
      k.add(tunic(0.25, 0.19, 0.34), '#6b5148', { p: [0, 0.15, 0] });
      k.add(rb(0.05, 0.42, 0.03, 0.012, 1), '#a9672f', { p: [0, 0.34, 0.2], r: [-0.15, 0, 0.75] }).add(rb(0.05, 0.42, 0.03, 0.012, 1), '#a9672f', { p: [0, 0.34, 0.21], r: [-0.15, 0, -0.75] }).add(rb(0.16, 0.14, 0.09, 0.035, 2), '#a9672f', { p: [-0.2, 0.22, 0.17], r: [0, -0.4, 0] });
      offArm(k, main);
      head(k, mood, { glow: undefined });
      // a deep hood: a shell around the head with a peak
      k.add(new THREE.SphereGeometry(0.43, 28, 20, Math.PI * 0.69, Math.PI * 1.62, 0, Math.PI * 0.78), main, { p: [0, 0.74, -0.04], s: [1, 1.02, 0.98] });
      k.add(taper([[-0.34, 0.5, 0.18], [-0.36, 0.76, 0.24], [-0.2, 1.03, 0.25], [0, 1.15, 0.22], [0.2, 1.03, 0.25], [0.36, 0.76, 0.24], [0.34, 0.5, 0.18]], 0.06, 0.06, 10, 30), mix(main, '#ffffff', 0.08));
      k.add(cone(0.2, 0.26, 16), main, { p: [0, 1.13, -0.12], r: [-0.5, 0, 0] }).add(ring(0.21, 0.07, Math.PI * 2, 20).rotateX(Math.PI / 2), mix(main, '#1c1410', 0.3), { p: [0, 0.47, 0.01] });
      a = arm(main).add(ring(0.24, 0.018, Math.PI, 18).rotateY(Math.PI / 2), WOOD, { p: [0, -0.18, 0.02], r: [Math.PI / 2, 0, 0] });
      break;
    }
  }
  return { body: k.build(), leg: leg(trousers), arm: a.build() };
}

const built = new Map<string, Parts>();
function parts(role: Role, mood: Mood, main: string, accent: string): Parts {
  const key = `${role}|${mood}|${main}|${accent}`;
  let p = built.get(key);
  if (!p) built.set(key, (p = build(role, mood, main, accent)));
  return p;
}

export type Act = 'idle' | 'walk' | 'flee' | 'cower' | 'squash';

/**
 * A person. `act` (read every frame, no re-render) drives the motion: walk, flee (running, the arm up, a
 * scared face), cower (crouched and trembling) or squash (flattened when eaten, `squashAge` in seconds).
 */
export function Person({ role, mood = 'calm', main = '#4a7fb5', accent = '#c8403a', scale = 1, phase = 0, act, squashAge }: { role: Role; mood?: Mood; main?: string; accent?: string; scale?: number; phase?: number; act?: () => Act; squashAge?: () => number }) {
  const calm = parts(role, mood, main, accent);
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const armRef = useRef<THREE.Group>(null);
  const armMesh = useRef<THREE.Mesh>(null);
  const legs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((s) => {
    const t = s.clock.elapsedTime + phase;
    const a: Act = act ? act() : mood === 'scared' ? 'flee' : 'walk';
    const afraid = a === 'flee' || a === 'cower' || a === 'squash';
    // the scared face is a second build of the same person
    const g = afraid && mood !== 'scared' ? parts(role, 'scared', main, accent) : calm;
    if (body.current && body.current.geometry !== g.body) {
      body.current.geometry = g.body;
      if (armMesh.current) armMesh.current.geometry = g.arm;
    }
    const r = root.current;
    const walk = a === 'walk' || a === 'flee';
    const speed = a === 'flee' ? 15 : 9;
    legs.current.forEach((l, i) => { if (l) l.rotation.x = walk ? Math.sin(t * speed + i * Math.PI) * (a === 'flee' ? 0.75 : 0.45) : a === 'cower' ? -0.5 : 0; });
    if (armRef.current) {
      armRef.current.rotation.x = a === 'flee' ? -2.6 + Math.sin(t * 13) * 0.4 : a === 'cower' ? -2.3 : walk ? -0.12 + Math.sin(t * 5) * 0.14 : -0.08 + Math.sin(t * 1.6) * 0.04;
    }
    if (r) {
      const sq = a === 'squash' ? Math.min(1, (squashAge?.() ?? 0) / 0.22) : 0;
      const crouch = a === 'cower' ? 1 : 0;
      r.position.set(a === 'cower' ? Math.sin(t * 46) * 0.018 : 0, walk ? Math.abs(Math.cos(t * speed)) * (a === 'flee' ? 0.06 : 0.03) : 0, 0);
      r.rotation.x = a === 'flee' ? 0.2 : crouch * 0.2;
      r.scale.set(1 + sq * 0.55, 1 - crouch * 0.2 - sq * 0.85, 1 + sq * 0.55);
    }
  });
  return (
    <group scale={scale}>
      <group ref={root}>
        <mesh ref={body} geometry={calm.body} material={CLAY} castShadow receiveShadow />
        {[0.1, -0.1].map((x, i) => <mesh key={x} ref={(m) => { legs.current[i] = m; }} geometry={calm.leg} material={CLAY} position={[x, 0.155, 0]} castShadow />)}
        <group ref={armRef} position={[0.235, 0.4, 0.01]} rotation={[0, 0, 0.3]}>
          <mesh ref={armMesh} geometry={calm.arm} material={CLAY} castShadow />
        </group>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ toy castles (the prey)

export type RoofStyle = 'cone' | 'dome' | 'crystal' | 'spike';

/** A small keep with four towers, battlements and a lit gate. */
export function castle(stone: string, roof: string, accent: string, style: RoofStyle): THREE.BufferGeometry {
  return model(`castle|${stone}|${roof}|${accent}|${style}`, () => {
    const k = new Kit();
    const pale = mix(stone, '#ffffff', 0.18);
    const deep = mix(stone, '#000000', 0.16);
    k.add(rb(0.74, 0.46, 0.66, 0.05, 2), stone, { p: [0, 0.23, 0] });
    // courses of stone
    for (const [x, y, w] of [[-0.2, 0.12, 0.16], [0.22, 0.2, 0.14], [-0.17, 0.33, 0.12], [0.2, 0.36, 0.15]] as const) k.add(rb(w, 0.07, 0.02, 0.01, 1), x > 0 ? pale : deep, { p: [x, y, 0.33] });
    const merlon = (x: number, y: number, z: number, s = 0.1) => k.add(rb(s, 0.09, s, 0.02, 1), pale, { p: [x, y, z] });
    for (const x of [-0.2, 0, 0.2]) { merlon(x, 0.5, 0.29); merlon(x, 0.5, -0.29); }
    for (const z of [-0.1, 0.1]) { merlon(0.33, 0.5, z); merlon(-0.33, 0.5, z); }
    const tower = (x: number, z: number, r: number, h: number) => {
      k.add(cyl(r, r * 1.08, h, 14), stone, { p: [x, h / 2, z] }).add(cyl(r * 1.18, r * 1.08, 0.07, 14), pale, { p: [x, h, z] });
      k.add(rb(0.05, 0.09, 0.03, 0.015, 1), '#3c2a22', { p: [x, h - 0.12, z + r] });
      const y = h + 0.03;
      if (style === 'cone') k.add(cone(r * 1.42, r * 2.1, 14), roof, { p: [x, y + r * 1.05, z], to: mix(roof, '#ffffff', 0.12) }).add(ball(0.03, 8, 6), accent, { p: [x, y + r * 2.1, z] });
      if (style === 'dome') k.add(turned([[r * 1.15, 0], [r * 1.38, r * 0.5], [r * 1.1, r * 1.1], [r * 0.35, r * 1.6], [0, r * 2.1]], 16), roof, { p: [x, y, z] }).add(ball(0.03, 8, 6), accent, { p: [x, y + r * 2.15, z] });
      if (style === 'crystal') k.add(new THREE.OctahedronGeometry(r * 1.25, 0), roof, { p: [x, y + r * 1.2, z], s: [1, 1.7, 1], to: '#ffffff' });
      if (style === 'spike') k.add(cone(r * 1.3, r * 2.9, 5), roof, { p: [x, y + r * 1.45, z] }).add(ball(0.035, 8, 6), accent, { p: [x, y + r * 2.9, z] });
    };
    for (const x of [-0.35, 0.35]) { tower(x, 0.3, 0.135, 0.62); tower(x, -0.3, 0.135, 0.72); }
    tower(0, -0.05, 0.2, 0.86);
    // gate arch, banner and flag
    k.add(rb(0.28, 0.3, 0.06, 0.03, 2), pale, { p: [0, 0.15, 0.335] }).add(cyl(0.14, 0.14, 0.06, 18), pale, { p: [0, 0.29, 0.335], r: [Math.PI / 2, 0, 0] });
    k.add(rb(0.15, 0.2, 0.05, 0.012, 1), '#5b3a22', { p: [0, 0.1, 0.35] }).add(cyl(0.075, 0.075, 0.05, 16), '#5b3a22', { p: [0, 0.2, 0.35], r: [Math.PI / 2, 0, 0] });
    k.add(cyl(0.012, 0.012, 0.3, 6), '#5b3a22', { p: [0, 1.42, -0.05] }).add(cut((s) => { s.moveTo(0, 0); s.lineTo(0.2, -0.06); s.lineTo(0, -0.13); s.closePath(); }, 0.012, 0.004), accent, { p: [0.01, 1.56, -0.05] });
    return k.build();
  });
}
