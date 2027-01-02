/** What drifts round Jade on its card: leaves, a rough nugget, and the light at the wing's knuckle. */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { geo, merge, paint, shared, ss } from '../clay.ts';
import type { View } from './index.ts';
import { at, PX } from './jade-pose.ts';

/** card x, y, nearness; length and width in pixels, turn on the card, colour */
const LEAVES: [number, number, number, number, number, number, string][] = [
  [144, 122, -6, 10.5, 7, 0.35, '#5f9a3c'], [142.5, 134.5, 0, 9.5, 8, -0.5, '#2f9c68'], [134.5, 141, 6, 9.5, 6.5, 0.75, '#1f9a62'], [27, 104.5, -60, 7.5, 6, 0.6, '#2e9450'],
];
const drift = () => geo('jade-drift', () => {
  const spin = new THREE.Quaternion();
  const facing = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.19, Math.PI - 0.5, 0, 'YXZ')); // +z towards the card's viewer
  const put = (g: THREE.BufferGeometry, x: number, y: number, n: number, turn: number) => g.applyQuaternion(facing.clone().multiply(spin.setFromAxisAngle(new THREE.Vector3(0, 0, 1), turn))).translate(...at(x, y, n));
  const parts: THREE.BufferGeometry[] = LEAVES.map(([x, y, n, long, wide, turn, color]) => {
    const g = new THREE.SphereGeometry(1, 14, 10);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i);
      const w = 1 - 0.75 * ss(0, 1, u) - 0.35 * ss(-0.5, -1, u);
      p.setXYZ(i, u * long * 0.5 * PX, p.getY(i) * w * wide * 0.5 * PX, (p.getZ(i) * 0.3 * w - 0.25 * u * u) * wide * 0.5 * PX);
    }
    g.computeVertexNormals();
    g.rotateY(0.4);
    return paint(put(g, x, y, n, turn), color).toNonIndexed();
  });
  // the nugget: a few rough facets, umber on its far side
  const O: [number, number][] = [[21.8, 33.4], [23.7, 27.8], [30.6, 22.9], [34.9, 26.5], [35.5, 30.4], [31.6, 35.7], [26.4, 36.2], [23, 34.4]];
  const tint = ['#c9d060', '#e4ec90', '#f2f4a8', '#a8842c', '#7c5a1c', '#b4a83c', '#cfc858', '#a9ac48'];
  const [P, C]: [number[], number[]] = [[], []];
  const c = new THREE.Color();
  const tri = (hex: string, ...v: [number, number, number][]) => { for (const [x, y, n] of v) { P.push(...at(x, y, n - 30)); c.set(hex); C.push(c.r, c.g, c.b); } };
  O.forEach((p, i) => {
    const q = O[(i + 1) % O.length]!;
    const top: [number, number, number] = i >= 2 && i <= 4 ? [32.4, 29.2, 4] : [28, 29.6, 5];
    tri(tint[i]!, [...p, 0], top, [...q, 0]);
    if (i === 1) tri('#f4f6b4', [...q, 0], [28, 29.6, 5], [32.4, 29.2, 4]);
    if (i === 4) tri('#c0b850', [...q, 0], [32.4, 29.2, 4], [28, 29.6, 5]);
    tri('#8c7430', [...q, 0], [29, 30, -5], [...p, 0]);
  });
  const nugget = new THREE.BufferGeometry();
  nugget.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  nugget.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  nugget.computeVertexNormals();
  parts.push(nugget);
  return merge(parts);
});

/** The light at the wing's knuckle, painted as on the card: a white flame with a gold edge, its glow, and the faint beam up to the nugget. */
const [FX, FY, FW, FH] = [26, 30, 40, 52]; // its square on the card
function flame(): THREE.Texture {
  const S = 8;
  const el = document.createElement('canvas');
  [el.width, el.height] = [FW * S, FH * S];
  const g = el.getContext('2d') as CanvasRenderingContext2D;
  g.scale(S, S);
  g.translate(-FX, -FY);
  const blot = (pts: [number, number][], color: string, blur: number) => {
    g.filter = `blur(${blur * S}px)`;
    g.fillStyle = color;
    g.beginPath();
    const mid = (i: number) => { const [p, q] = [pts[i % pts.length]!, pts[(i + 1) % pts.length]!]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const; };
    g.moveTo(...mid(0));
    for (let i = 1; i <= pts.length; i++) g.quadraticCurveTo(...pts[i % pts.length]!, ...mid(i));
    g.fill();
  };
  blot([[28, 36], [32, 34], [44, 48], [46, 58], [40, 56]], 'rgba(0,122,92,0.5)', 1.2);
  blot([[43, 40], [47, 40], [56, 54], [61, 68], [60, 78], [52, 68], [42, 58]], 'rgba(70,225,165,0.5)', 2.6);
  blot([[44.5, 40.5], [47, 43], [48, 50], [42, 52]], 'rgba(40,150,80,0.85)', 0.9);
  blot([[40, 52], [44, 49], [49, 54], [53, 68], [47, 65], [41, 59]], '#e6a83a', 0.7);
  blot([[46, 46], [49.5, 47.5], [53.5, 57], [55, 67], [51, 66], [46, 58]], '#fff6e4', 0.9);
  blot([[52, 62], [56, 62], [59, 72], [57, 72]], 'rgba(150,245,205,0.75)', 1.1);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const JadeAir = ({ low, play }: View) => !play && <Around low={low} />;
function Around({ low }: { low: boolean }) {
  const g = useRef<THREE.Group>(null);
  const light = useRef<THREE.Sprite>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current) g.current.position.y = Math.sin(t * 0.9) * 0.035;
    light.current?.scale.setScalar(1 + Math.sin(t * 2.3) * 0.025).multiply(SIZE);
  });
  return (
    <>
      <group ref={g}>
        <mesh geometry={drift()} material={shared('jade-drift', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }))} />
      </group>
      {!low && <sprite ref={light} position={at(FX + FW / 2, FY + FH / 2, -14)} scale={SIZE} material={shared('jade-flame', () => new THREE.SpriteMaterial({ map: flame(), transparent: true, depthWrite: false, toneMapped: false }))} />}
    </>
  );
}
const SIZE = new THREE.Vector3(FW * PX, FH * PX, 1);
