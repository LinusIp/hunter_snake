/**
 * Procedural textures, drawn on small canvases and cached: skin patterns, particle sprites.
 * Nothing is downloaded.
 */
import * as THREE from 'three';
import type { Pattern } from '../shared/catalog.ts';

const cache = new Map<string, THREE.Texture>();

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d') as CanvasRenderingContext2D];
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finish(c: HTMLCanvasElement, repeat = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

/** A colour map for a skin pattern, or null when plain colour is enough. */
export function patternTexture(pattern: Pattern, base: string, accent: string): THREE.Texture | null {
  const key = `p:${pattern}:${base}:${accent}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = 128;
  const [c, g] = canvas(S);
  const rnd = seeded(pattern.length * 977 + base.charCodeAt(1));
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  switch (pattern) {
    case 'stripes':
    case 'candy': {
      g.fillStyle = accent;
      for (let i = -S; i < S * 2; i += 32) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + 14, 0);
        g.lineTo(i + 14 - S, S);
        g.lineTo(i - S, S);
        g.closePath();
        g.fill();
      }
      break;
    }
    case 'zebra': {
      g.fillStyle = accent;
      for (let y = 0; y < S; y += 22) {
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin(x * 0.08 + y) * 5 + rnd() * 4);
        for (let x = S; x >= 0; x -= 16) g.lineTo(x, y + 9 + Math.sin(x * 0.1 + y) * 4);
        g.closePath();
        g.fill();
      }
      break;
    }
    case 'scales': {
      // clean, overlapping scales in two tones of the base colour (no high-frequency noise)
      const dark = shade(base, -14);
      const light = shade(base, 8);
      const w = 32;
      for (let row = -1; row < S / 16 + 1; row++) {
        for (let col = -1; col < S / w + 1; col++) {
          const x = col * w + (row % 2 ? w / 2 : 0);
          const y = row * 16;
          g.fillStyle = dark;
          g.beginPath();
          g.arc(x + w / 2, y, w / 2, 0, Math.PI);
          g.fill();
          g.fillStyle = base;
          g.beginPath();
          g.arc(x + w / 2, y, w / 2 - 3, 0, Math.PI);
          g.fill();
          g.fillStyle = light;
          g.beginPath();
          g.arc(x + w / 2, y + 2, w / 2 - 9, 0, Math.PI);
          g.fill();
        }
      }
      break;
    }
    case 'diamond': {
      g.fillStyle = accent;
      for (let y = 0; y < S; y += 32) {
        for (let x = (y / 32) % 2 ? 16 : 0; x < S + 32; x += 32) {
          g.beginPath();
          g.moveTo(x, y + 4);
          g.lineTo(x + 12, y + 16);
          g.lineTo(x, y + 28);
          g.lineTo(x - 12, y + 16);
          g.closePath();
          g.fill();
        }
      }
      break;
    }
    case 'spots': {
      g.fillStyle = accent;
      for (let i = 0; i < 14; i++) {
        g.beginPath();
        g.arc(rnd() * S, rnd() * S, 5 + rnd() * 9, 0, Math.PI * 2);
        g.fill();
      }
      break;
    }
    case 'camo': {
      const shades = [accent, shade(base, -30), shade(base, 25)];
      for (let i = 0; i < 26; i++) {
        g.fillStyle = shades[i % 3] as string;
        g.beginPath();
        const x = rnd() * S;
        const y = rnd() * S;
        g.ellipse(x, y, 8 + rnd() * 16, 6 + rnd() * 10, rnd() * 3, 0, Math.PI * 2);
        g.fill();
      }
      break;
    }
    case 'checker': {
      g.fillStyle = accent;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(x * 32, y * 32, 32, 32);
      break;
    }
    case 'lava': {
      g.fillStyle = '#1c1917';
      g.fillRect(0, 0, S, S);
      g.strokeStyle = base;
      g.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        g.lineWidth = 2 + rnd() * 5;
        g.beginPath();
        let x = rnd() * S;
        let y = rnd() * S;
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          x += (rnd() - 0.5) * 50;
          y += (rnd() - 0.5) * 50;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = accent;
      g.globalAlpha = 0.25;
      for (let i = 0; i < 20; i++) {
        g.beginPath();
        g.arc(rnd() * S, rnd() * S, 3 + rnd() * 8, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      break;
    }
    case 'galaxy': {
      const grd = g.createLinearGradient(0, 0, S, S);
      grd.addColorStop(0, shade(accent, -60));
      grd.addColorStop(0.5, base === '#000000' ? '#0c0a20' : shade(base, -40));
      grd.addColorStop(1, '#020617');
      g.fillStyle = grd;
      g.fillRect(0, 0, S, S);
      g.globalAlpha = 0.35;
      for (let i = 0; i < 6; i++) {
        const rg = g.createRadialGradient(rnd() * S, rnd() * S, 2, rnd() * S, rnd() * S, 40);
        rg.addColorStop(0, i % 2 ? accent : base);
        rg.addColorStop(1, 'transparent');
        g.fillStyle = rg;
        g.fillRect(0, 0, S, S);
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 70; i++) {
        g.fillStyle = rnd() > 0.8 ? accent : '#ffffff';
        const r = rnd() * 1.6 + 0.3;
        g.fillRect(rnd() * S, rnd() * S, r, r);
      }
      break;
    }
    case 'neon': {
      g.fillStyle = base === accent ? '#0f172a' : shade(base, -70);
      g.fillRect(0, 0, S, S);
      g.strokeStyle = base;
      g.lineWidth = 5;
      g.strokeRect(6, 6, S - 12, S - 12);
      g.strokeStyle = accent;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, S / 2);
      g.lineTo(S, S / 2);
      g.stroke();
      break;
    }
    case 'ice': {
      g.strokeStyle = 'rgba(255,255,255,0.8)';
      g.lineWidth = 1.5;
      for (let i = 0; i < 16; i++) {
        g.beginPath();
        const x = rnd() * S;
        const y = rnd() * S;
        g.moveTo(x, y);
        g.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 40);
        g.stroke();
      }
      break;
    }
    case 'metal': {
      for (let y = 0; y < S; y++) {
        g.fillStyle = `rgba(255,255,255,${0.05 + 0.08 * Math.abs(Math.sin(y * 0.3))})`;
        g.fillRect(0, y, S, 1);
      }
      break;
    }
    default:
      return null;
  }
  const t = finish(c);
  cache.set(key, t);
  return t;
}

export function shade(hex: string, amt: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt / 100)));
  return '#' + c.getHexString();
}

/** White silhouettes on a 64 × 64 field, tinted by the particle colour. */
const SHAPES: Record<string, string> = {
  leaves: 'M10 54C8 24 26 8 56 8C56 38 40 56 18 50L10 58Z',
  petals: 'M32 6C50 18 50 44 32 58C14 44 14 18 32 6Z',
  hearts: 'M32 56L10 34C0 20 18 4 32 20C46 4 64 20 54 34Z',
  ghosts: 'M10 56V28C10 2 54 2 54 28V56L43 47L32 56L21 47ZM20 24H28V34H20ZM36 24H44V34H36Z',
  coins: 'M32 6A26 26 0 1 0 32.01 6ZM24 24V40H40V24Z',
  fire: 'M32 4C36 18 52 24 52 42C52 54 42 60 32 60C22 60 12 54 12 42C12 32 20 30 20 20C28 24 30 14 32 4Z',
  stars: 'M32 4L40 24L61 25L45 38L50 59L32 47L14 59L19 38L3 25L24 24Z',
  notes: 'M24 8L52 4V44A9 8 0 1 1 44 36V16L32 18V50A9 8 0 1 1 24 42Z',
  snow: 'M29 4H35V24L50 13L54 18L40 29L60 29V35L40 35L54 46L50 51L35 40V60H29V40L14 51L10 46L24 35L4 35V29L24 29L10 18L14 13L29 24Z',
};

/** A drawn shape, or a round soft dot. */
export function spriteTexture(kind: string): THREE.Texture {
  const key = 's:' + kind;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = 64;
  const [c, g] = canvas(S);
  const shape = SHAPES[kind];
  if (shape) {
    g.fillStyle = '#ffffff';
    g.fill(new Path2D(shape), 'evenodd');
  } else if (kind === 'pixels' || kind === 'confetti') {
    g.fillStyle = '#ffffff';
    g.fillRect(16, 16, 32, 32);
  } else if (kind === 'bubbles') {
    g.strokeStyle = '#ffffff';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(S / 2, S / 2, 24, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.beginPath();
    g.arc(S / 2 - 8, S / 2 - 8, 6, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'sparkle' || kind === 'lightning') {
    g.fillStyle = '#ffffff';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? 8 : 30;
      g.lineTo(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  } else {
    const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

/** An arrow (chevron) texture for conveyor / wind tiles. */
export function arrowTexture(color: string): THREE.Texture {
  const key = 'a:' + color;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = 64;
  const [c, g] = canvas(S);
  g.strokeStyle = color;
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const y of [14, 40]) {
    g.beginPath();
    g.moveTo(14, y + 14);
    g.lineTo(32, y - 2);
    g.lineTo(50, y + 14);
    g.stroke();
  }
  const t = finish(c);
  cache.set(key, t);
  return t;
}
