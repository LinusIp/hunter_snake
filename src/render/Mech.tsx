/** The Mecha Serpent: bevelled armour blocks with screws, glowing joints and a screen for a face (docs/concepts/04). */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ball, cyl, Kit, METAL, model, rb } from './clay.ts';
import type { SnakeFrame } from './Snake.tsx';

const STEEL = '#8d8a86';
const DARK = '#2b2c30';
const TEAL = '#1f7f7c';
const GUN = '#4b4a4d';
const CYAN = '#25e6ff';

/** Steel bars along the twelve edges of a box, mitred by overlapping. */
function frame(k: Kit, w: number, h: number, d: number, t: number, color: string, at: [number, number, number] = [0, 0, 0]): Kit {
  const [x, y, z] = at;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    k.add(rb(w, t, t, t * 0.3, 1), color, { p: [x, y + (a * (h - t)) / 2, z + (b * (d - t)) / 2] });
    k.add(rb(t, h, t, t * 0.3, 1), color, { p: [x + (a * (w - t)) / 2, y, z + (b * (d - t)) / 2] });
    k.add(rb(t, t, d, t * 0.3, 1), color, { p: [x + (a * (w - t)) / 2, y + (b * (h - t)) / 2, z] });
  }
  return k;
}

function armour(panel: string): THREE.BufferGeometry {
  const k = new Kit().add(rb(0.84, 0.84, 0.8, 0.1, 1), panel);
  frame(k, 0.9, 0.9, 0.86, 0.085, STEEL);
  for (const x of [-0.31, 0.31]) for (const z of [-0.29, 0.29]) k.add(cyl(0.045, 0.05, 0.04, 8), '#c9c5bf', { p: [x, 0.43, z] });
  for (const y of [-0.3, 0.3]) for (const z of [-0.29, 0.29]) k.both(cyl(0.045, 0.05, 0.04, 8), '#c9c5bf', { p: [0.43, y, z], r: [0, 0, -Math.PI / 2] });
  // the dark socket the joint sits in
  k.add(cyl(0.34, 0.34, 0.92, 16), DARK, { r: [Math.PI / 2, 0, 0] });
  return k.build();
}
/** Two alternating blocks: teal and gunmetal. */
export const mechBlock = (odd: boolean): THREE.BufferGeometry => model(`mech-${odd}`, () => armour(odd ? GUN : TEAL));
export const MECH_JOINT = new THREE.CylinderGeometry(0.33, 0.33, 0.1, 20).rotateX(Math.PI / 2);
export const mechGlow = new THREE.MeshStandardMaterial({ color: CYAN, emissive: CYAN, emissiveIntensity: 1.7 });

function head(): THREE.BufferGeometry {
  const k = new Kit()
    .add(rb(1.0, 0.86, 0.56, 0.12, 1), TEAL, { p: [0, 0.1, -0.22] })
    .add(rb(0.96, 0.82, 0.46, 0.12, 1), GUN, { p: [0, 0.1, 0.24] })
    .add(rb(1.02, 0.14, 0.3, 0.05, 1), STEEL, { p: [0, -0.32, -0.4] })
    .add(rb(0.78, 0.56, 0.06, 0.05, 3), '#0a0d12', { p: [0, 0.12, -0.52] });
  // the bezel around the screen
  k.add(rb(1.0, 0.1, 0.1, 0.03, 1), STEEL, { p: [0, 0.48, -0.49] }).add(rb(1.0, 0.1, 0.1, 0.03, 1), STEEL, { p: [0, -0.22, -0.49] }).both(rb(0.1, 0.8, 0.1, 0.03, 1), STEEL, { p: [0.45, 0.13, -0.49] });
  for (const y of [-0.22, 0.48]) k.both(ball(0.04, 10, 8), '#d8d4cd', { p: [0.45, y, -0.54] });
  for (const z of [0.1, 0.38]) k.both(ball(0.035, 10, 8), '#d8d4cd', { p: [0.3, 0.51, z] });
  // ear pods and the antenna
  k.both(cyl(0.25, 0.27, 0.12, 20), GUN, { p: [0.52, 0.12, 0.2], r: [0, 0, -Math.PI / 2] }).both(cyl(0.11, 0.11, 0.05, 16), '#1a1b1f', { p: [0.6, 0.12, 0.2], r: [0, 0, -Math.PI / 2] });
  k.add(cyl(0.025, 0.035, 0.36, 8), DARK, { p: [0.28, 0.68, 0.3], r: [0.15, 0, -0.15] }).add(rb(0.1, 0.28, 0.1, 0.04, 2), DARK, { p: [0.335, 0.96, 0.345], r: [0.15, 0, -0.15] });
  return k.build();
}
function lights(): THREE.BufferGeometry {
  return new Kit().both(new THREE.TorusGeometry(0.17, 0.032, 8, 24), CYAN, { p: [0.59, 0.12, 0.2], r: [0, Math.PI / 2, 0] }).add(rb(0.05, 0.2, 0.12, 0.02, 1), CYAN, { p: [0.335, 0.97, 0.345], r: [0.15, 0, -0.15] }).build();
}
export const mechTail = (): THREE.BufferGeometry => model('mech-tail', () => new Kit().add(new THREE.ConeGeometry(0.34, 0.8, 4), TEAL, { r: [Math.PI / 2, Math.PI / 4, 0], p: [0, 0, 0.36] }).build());

/** The face is drawn on the screen: smiling, blinking, wide open before a bite. */
export function MechHead({ frame: get }: { frame: () => SnakeFrame | null }) {
  const { tex, g } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 88;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { tex: t, g: c.getContext('2d') as CanvasRenderingContext2D };
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  const last = useRef('');
  useFrame((s) => {
    const f = get();
    if (!f) return;
    const t = s.clock.elapsedTime;
    const look = f.hitAge < 0.8 ? 'hurt' : f.raging ? 'angry' : (f.mouth ?? 0) > 0.3 ? 'open' : !f.still && t % 3.9 < 0.14 ? 'blink' : 'smile';
    if (look === last.current) return;
    last.current = look;
    g.fillStyle = '#05080d';
    g.fillRect(0, 0, 128, 88);
    g.strokeStyle = g.fillStyle = CYAN;
    g.lineWidth = 9;
    g.lineCap = g.lineJoin = 'round';
    const line = (...p: [number, number][]) => {
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    if (look === 'hurt') {
      for (const x of [34, 94]) {
        line([x - 8, 22], [x + 8, 38]);
        line([x + 8, 22], [x - 8, 38]);
      }
      line([44, 66], [54, 58], [64, 66], [74, 58], [84, 66]);
    } else {
      for (const x of [34, 94]) {
        const d = x < 64 ? 1 : -1;
        if (look === 'blink') line([x - 8, 30], [x + 8, 30]);
        else if (look === 'angry') line([x - 9 * d, 20], [x + 9 * d, 32]);
        else line([x, 22], [x, 34]);
      }
      if (look === 'open') g.fillRect(44, 50, 40, 26);
      else line([36, 54], [46, 66], [82, 66], [92, 54]);
    }
    tex.needsUpdate = true;
  });
  return (
    <group>
      <mesh geometry={model('mech-head', head)} material={METAL} castShadow receiveShadow />
      <mesh geometry={model('mech-lights', lights)} material={mechGlow} />
      <mesh position={[0, 0.13, -0.556]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.7, 0.48]} />
        <meshBasicMaterial map={tex} color={[1.5, 1.5, 1.5]} />
      </mesh>
    </group>
  );
}
