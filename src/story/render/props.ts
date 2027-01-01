/**
 * The story's own props (eggs, nests, palms, torches…), painted and merged with the game's clay kit so they sit
 * next to its people and castles in the same style (ART.md).
 */
import * as THREE from 'three';
import { ball, cone, cyl, Kit, lumpy, mix, model, rb, ring, taper, turned, type V3 } from '../../render/clay.ts';
import type { PropId } from '../art.ts';

const EGG = turned([[0, 0], [0.13, 0.02], [0.2, 0.1], [0.215, 0.2], [0.19, 0.3], [0.13, 0.38], [0.06, 0.42], [0, 0.43]], 20);

function egg(shell: string, spot: string): THREE.BufferGeometry {
  const k = new Kit().add(EGG, shell, { to: mix(shell, '#ffffff', 0.3) });
  for (const [a, y, s] of [[0.4, 0.14, 0.03], [1.9, 0.24, 0.025], [3.1, 0.1, 0.028], [4.4, 0.3, 0.02], [5.3, 0.2, 0.03], [2.6, 0.34, 0.018]] as const) {
    const r = 0.2 * Math.sin(Math.PI * Math.min(0.95, y / 0.43 + 0.05)) + 0.005;
    k.add(ball(s, 8, 6), spot, { p: [Math.cos(a) * r, y, Math.sin(a) * r], s: [1, 1, 0.5] });
  }
  return k.build();
}

function palm(): THREE.BufferGeometry {
  const k = new Kit();
  const trunk: V3[] = [[0, 0, 0], [0.05, 0.6, 0], [0.15, 1.2, 0], [0.3, 1.75, 0]];
  k.add(taper(trunk, 0.13, 0.08, 10, 14, 6), '#8a5a34', { to: '#b07a48' });
  const top: V3 = [0.3, 1.78, 0];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf: V3[] = [top, [top[0] + Math.cos(a) * 0.45, top[1] + 0.12, Math.sin(a) * 0.45], [top[0] + Math.cos(a) * 0.9, top[1] - 0.18, Math.sin(a) * 0.9]];
    k.add(taper(leaf, 0.09, 0.02, 6, 8), i % 2 ? '#3f8f3a' : '#4fa244', { s: [1, 1, 1], to: '#7cc458' });
  }
  for (const a of [0.5, 2.6, 4.4]) k.add(ball(0.07, 10, 8), '#7a4b24', { p: [top[0] + Math.cos(a) * 0.1, top[1] - 0.08, Math.sin(a) * 0.1] });
  return k.build();
}

function nest(): THREE.BufferGeometry {
  const k = new Kit().add(cyl(0.55, 0.42, 0.16, 20), '#9a6a3c', { p: [0, 0.08, 0] });
  for (let i = 0; i < 3; i++) k.add(ring(0.55 - i * 0.02, 0.07, Math.PI * 2, 26), i % 2 ? '#b8834a' : '#8a5a30', { p: [0, 0.15 + i * 0.05, 0], r: [Math.PI / 2, 0, i * 0.7] });
  return k.build();
}

function torch(): THREE.BufferGeometry {
  return new Kit().add(cyl(0.035, 0.045, 1.1, 8), '#6e4529', { p: [0, 0.55, 0] }).add(cyl(0.08, 0.06, 0.14, 10), '#4d3222', { p: [0, 1.12, 0] })
    .add(cone(0.11, 0.3, 10), '#ff8a2a', { p: [0, 1.32, 0], to: '#ffd24a' }).add(cone(0.06, 0.18, 8), '#fff1a8', { p: [0, 1.3, 0.02] }).build();
}

function fire(): THREE.BufferGeometry {
  const k = new Kit();
  for (const [x, z, h, r] of [[0, 0, 0.75, 0.24], [0.2, 0.1, 0.5, 0.16], [-0.18, 0.08, 0.55, 0.17], [0.05, -0.18, 0.45, 0.15]] as const) k.add(cone(r, h, 10), '#e8501e', { p: [x, h / 2, z], to: '#ffc93a' });
  for (const [x, z] of [[0.3, 0.25], [-0.3, 0.2], [0, -0.3]] as const) k.add(rb(0.34, 0.08, 0.1, 0.03, 1), '#5b3a22', { p: [x, 0.04, z], r: [0, x * 3, 0] });
  return k.build();
}

function build(id: PropId): THREE.BufferGeometry {
  switch (id) {
    case 'egg': return egg('#f1d9a8', '#c9a06a');
    case 'eggGold': return egg('#f7c43e', '#fff0a8');
    case 'eggCracked': {
      const k = new Kit();
      k.add(new THREE.LatheGeometry([[0, 0], [0.13, 0.02], [0.2, 0.1], [0.215, 0.2], [0.2, 0.26]].map(([x, y]) => new THREE.Vector2(x!, y!)), 20), '#f1d9a8', { to: '#fff4dc' });
      for (let i = 0; i < 8; i++) k.add(cone(0.05, 0.1, 4), '#f6e6c4', { p: [Math.cos(i * 0.785) * 0.2, 0.29, Math.sin(i * 0.785) * 0.2], r: [0, i * 0.785, 0] });
      k.add(ball(0.2, 12, 8), '#fff4dc', { p: [0.34, 0.08, 0.1], s: [1, 0.45, 1], r: [0.3, 0, 0.5] });
      return k.build();
    }
    case 'nest': return nest();
    case 'palm': return palm();
    case 'bush': {
      const k = new Kit();
      for (const [x, y, z, s] of [[0, 0.22, 0, 0.32], [0.26, 0.15, 0.08, 0.22], [-0.24, 0.16, 0.04, 0.24], [0.04, 0.15, 0.24, 0.22]] as const) k.add(lumpy(ball(s, 12, 9), 0.06, x * 9 + 2), '#3f8a34', { p: [x, y, z], to: '#82c64b' });
      return k.build();
    }
    case 'torch': return torch();
    case 'fire': return fire();
    case 'pool': {
      return new Kit().add(cyl(1.05, 1.1, 0.08, 28), '#c9a46a', { p: [0, 0.04, 0] }).add(cyl(0.92, 0.92, 0.06, 28), '#3f9fd0', { p: [0, 0.07, 0], to: '#7ccff0' })
        .add(ball(0.1, 10, 8), '#5d9f2f', { p: [0.4, 0.1, 0.3], s: [1.6, 0.2, 1.6] }).build();
    }
    case 'smoke': {
      const k = new Kit();
      for (const [x, y, z, s] of [[0, 0.35, 0, 0.38], [0.3, 0.75, 0.05, 0.3], [-0.1, 1.1, -0.05, 0.26], [0.2, 1.42, 0, 0.18]] as const) k.add(ball(s, 12, 9), '#8a847c', { p: [x, y, z], to: '#c8c2b8' });
      return k.build();
    }
    case 'sack': {
      return new Kit().add(lumpy(ball(0.3, 14, 10), 0.05, 3), '#b48a56', { p: [0, 0.27, 0], s: [1, 0.95, 0.9], to: '#d1a872' })
        .add(cyl(0.08, 0.14, 0.12, 10), '#a07a4a', { p: [0, 0.58, 0] }).add(ring(0.085, 0.025), '#6e4529', { p: [0, 0.56, 0], r: [Math.PI / 2, 0, 0] }).build();
    }
    case 'cart': {
      const k = new Kit().add(rb(1.1, 0.38, 0.7, 0.05, 2), '#a97446', { p: [0, 0.5, 0], to: '#c8945c' });
      for (const x of [-0.35, 0.35]) k.both(cyl(0.24, 0.24, 0.07, 16), '#6e4529', { p: [x, 0.24, 0.38], r: [Math.PI / 2, 0, 0] });
      k.add(cyl(0.03, 0.03, 0.9, 6), '#6e4529', { p: [0.9, 0.4, 0], r: [0, 0, 1.2] });
      for (const [x, z] of [[-0.25, 0], [0.05, 0.12], [0.3, -0.08]] as const) k.add(EGG, '#f1d9a8', { p: [x, 0.66, z], s: 0.8 });
      return k.build();
    }
    case 'rocket': {
      return new Kit().add(turned([[0, 0], [0.34, 0], [0.38, 0.6], [0.34, 1.4], [0.18, 1.9], [0, 2.1]], 20), '#e8e2d4', { to: '#ffffff' })
        .add(cyl(0.385, 0.385, 0.18, 20), '#b8351f', { p: [0, 0.9, 0] }).add(ring(0.14, 0.04), '#c79a4c', { p: [0, 1.3, 0.34] })
        .both(cut3(), '#b8351f', { p: [0.36, 0.25, 0] }).build();
    }
    case 'case': {
      const k = new Kit().add(rb(0.8, 0.5, 0.6, 0.05, 2), '#6e4529', { p: [0, 0.25, 0], to: '#96602f' }).add(rb(0.84, 0.06, 0.64, 0.02, 1), '#c79a4c', { p: [0, 0.52, 0] });
      k.add(EGG, '#f1d9a8', { p: [0, 0.55, 0], s: 1.1 });
      for (const [x, z] of [[-0.34, -0.24], [0.34, -0.24], [-0.34, 0.24], [0.34, 0.24]] as const) k.add(cyl(0.02, 0.02, 0.6, 6), '#c79a4c', { p: [x, 0.84, z] });
      k.add(rb(0.74, 0.05, 0.54, 0.02, 1), '#c79a4c', { p: [0, 1.15, 0] });
      return k.build();
    }
    case 'rock': return new Kit().add(lumpy(rb(0.9, 0.6, 0.7, 0.25, 3), 0.08, 5), '#8a8e9a', { p: [0, 0.28, 0], to: '#b6bac4' }).build();
    case 'sparkles': {
      const k = new Kit();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        k.add(new THREE.OctahedronGeometry(0.08 + (i % 3) * 0.03, 0), i % 2 ? '#ffc43d' : '#fff1a8', { p: [Math.cos(a) * 0.55, 0.5 + Math.sin(a * 2) * 0.35, Math.sin(a) * 0.3], s: [1, 1.6, 1] });
      }
      return k.build();
    }
    case 'banner': {
      return new Kit().add(cyl(0.03, 0.03, 1.5, 8), '#5b3a22', { p: [0, 0.75, 0] }).add(rb(0.5, 0.36, 0.03, 0.01, 1), '#8a2430', { p: [0.27, 1.28, 0] })
        .add(ball(0.08, 10, 8), '#e8b33c', { p: [0.27, 1.28, 0.02], s: [1, 1, 0.3] }).build();
    }
    case 'flowers': {
      const k = new Kit();
      for (const [x, z, c] of [[0, 0, '#f472b6'], [0.25, 0.12, '#fde047'], [-0.22, 0.15, '#ffffff'], [0.1, -0.22, '#fb923c']] as const) {
        k.add(cyl(0.015, 0.015, 0.3, 5), '#3f8a34', { p: [x, 0.15, z] });
        for (let i = 0; i < 5; i++) k.add(ball(0.045, 8, 6), c, { p: [x + Math.cos(i * 1.26) * 0.05, 0.31, z + Math.sin(i * 1.26) * 0.05] });
        k.add(ball(0.035, 8, 6), '#c07a0c', { p: [x, 0.32, z] });
      }
      return k.build();
    }
  }
}

/** A rocket fin. */
function cut3(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.3, -0.25);
  s.lineTo(0.3, 0.1);
  s.lineTo(0, 0.45);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
}

export const propGeometry = (id: PropId): THREE.BufferGeometry => model(`story-prop|${id}`, () => build(id));
