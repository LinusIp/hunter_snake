/** Glacier's other materials: snow-white clay with blue shade, webs of frosted glass, and its blue eye. */
import * as THREE from 'three';
import type { DragonSpec } from './dragons.ts';

/**
 * Snow is white where it is lit and blue where it is not. Keeps how bright the clay came out, and a little of the
 * light's own colour, and takes the rest from the sheet: cool white, blue-violet half shade, deep slate blue.
 */
export function snowClay<T extends THREE.MeshStandardMaterial>(m: T, /** the wing's shoulder is blue clay: its colour */ joint?: string, /** deepens the shade, for the rounder forms of the head */ deep = 0): T {
  const before = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    before(s, r);
    if (joint) s.uniforms.cJoint = { value: new THREE.Color(joint) };
    s.fragmentShader = `${joint ? 'uniform vec3 cJoint;\n' : ''}${s.fragmentShader}`.replace('#include <opaque_fragment>', `
      {
        vec3 own = mix(mix(mix(cTop, cAccent, vRegion.b), cUnder, vRegion.r), ${deep ? 'mix(cCavity, vec3(0.045, 0.075, 0.14), smoothstep(-0.75, -0.85, vClayP.z))' : 'cCavity'}, vRegion.g);
        float L = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        float A = dot(own, vec3(0.2126, 0.7152, 0.0722));
        ${deep ? `L *= 1.0 - ${deep.toFixed(2)} * smoothstep(0.92, 0.55, L / A);` : ''}
        ${joint ? 'own = mix(own, cJoint, smoothstep(0.3, 0.7, vRegion.r) * step(vClayP.x, 0.06));' : ''}
        vec3 shade = mix(vec3(0.62, 1.03, 1.66), vec3(0.89, 1.01, 1.16), smoothstep(0.0, 0.42, L / A));
        shade = mix(shade, vec3(1.0), smoothstep(0.38, 0.95, L / A));
        // clay that is blue already has less blue to gain
        float blue = 1.0 - min(own.r, own.g) / max(own.b, 1e-3);
        outgoingLight = mix(outgoingLight, L * own / A * mix(shade, vec3(1.0), clamp(blue * 1.1, 0.0, 0.7)), 0.88) * 1.1;
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${key()}-snow${joint ? '-joint' : ''}${deep}`;
  return m;
}

// ------------------------------------------------------------------ the webs

const S = 1024;
/** the soft underpainting is worked out on a canvas this much smaller */
const Q = 256;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const canvas = (size: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d', { willReadFrequently: size < S }) as CanvasRenderingContext2D];
};
/** The wing's frame: its lower left corner and its size. */
function frameOf(g: THREE.BufferGeometry): [number, number, number] {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const w = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) * 1.06;
  return [(b.min.x + b.max.x - w) / 2, (b.min.y + b.max.y - w) / 2, w];
}
function shadow(g: THREE.BufferGeometry, [x0, y0, w]: [number, number, number], ctx: CanvasRenderingContext2D): void {
  const p = g.attributes.position as THREE.BufferAttribute;
  const ix = g.index!;
  ctx.beginPath();
  for (let i = 0; i < ix.count; i += 3) {
    const q = [0, 1, 2].map((k) => [((p.getX(ix.getX(i + k)) - x0) / w) * Q, (1 - (p.getY(ix.getX(i + k)) - y0) / w) * Q] as const);
    // front and back both wind the same way, or they would cancel out
    if ((q[1]![0] - q[0]![0]) * (q[2]![1] - q[0]![1]) < (q[2]![0] - q[0]![0]) * (q[1]![1] - q[0]![1])) q.reverse();
    q.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }
  ctx.fill();
  ctx.lineWidth = 0.5;
  ctx.stroke();
}
/** Frosted glass painted for this very wing: clear blue in the middle, frost creeping in from the free edges. */
function webTexture(web: THREE.BufferGeometry, bones: THREE.BufferGeometry, f: [number, number, number]): THREE.Texture {
  seed = 7;
  // how far inside the wing each point is, from the free edges only (the bones cover the others)
  const [mc, m] = canvas(Q);
  m.fillStyle = m.strokeStyle = '#fff';
  shadow(web, f, m);
  shadow(bones, f, m);
  const [bc, bone] = canvas(Q);
  bone.fillStyle = bone.strokeStyle = '#fff';
  shadow(bones, f, bone);
  const soft = (px: number, of = mc) => {
    const [, b] = canvas(Q);
    b.fillStyle = '#000';
    b.fillRect(0, 0, Q, Q);
    b.filter = `blur(${px}px)`;
    b.drawImage(of, 0, 0);
    return b.getImageData(0, 0, Q, Q).data;
  };
  const [near, mid, far, strut] = [soft(2), soft(7.5), soft(21), soft(5.5, bc)];
  const px = (x: number, y: number) => (((y * Q) / S) | 0) * Q + (((x * Q) / S) | 0);
  const edge = (x: number, y: number) => 1 - Math.min(1, Math.max(0, (mid[px(x, y) * 4]! / 255 - 0.5) * 2));
  const inside = (x: number, y: number) => x > 0 && y > 0 && x < S && y < S && near[px(x, y) * 4]! > 100;

  const [base, under] = canvas(Q);
  const im = under.createImageData(Q, Q);
  for (let i = 0; i < Q * Q; i++) {
    const at = (b: Uint8ClampedArray) => 1 - Math.min(1, Math.max(0, (b[i * 4]! / 255 - 0.5) * 2));
    const [a, b, d] = [at(near), at(mid), at(far)];
    const k = Math.min(1, 0.05 + d * 0.5 + b * b * 0.32 + a * 0.25 + a * a * 0.6);
    // from the sheet: #86a9d8 in the depth of the glass, #b4d6f8 towards the rim, near white along it
    const q = Math.min(1, k * 2);
    const r = Math.max(0, k * 2 - 1);
    const dim = 1 - Math.min(0.24, (strut[i * 4]! / 255) * 0.55) * (1 - k);
    im.data.set([(124 + 60 * q + 52 * r) * dim, (168 + 52 * q + 28 * r) * dim, (224 + 27 * q + 4 * r) * (dim * 0.7 + 0.3), 255], i * 4);
  }
  under.putImageData(im, 0, 0);
  // faint clouds of frost in the glass
  under.filter = 'blur(2.3px)';
  for (let i = 0; i < 90; i++) {
    const [x, y] = [rnd() * Q, rnd() * Q];
    under.fillStyle = rnd() < 0.6 ? `rgba(196,222,250,${0.12 + rnd() * 0.2})` : `rgba(88,128,190,${0.1 + rnd() * 0.16})`;
    under.beginPath();
    under.ellipse(x, y, 3 + rnd() * 11, 1.5 + rnd() * 5, rnd() * 3.1, 0, 7);
    under.fill();
  }
  const [c, g] = canvas(S);
  g.imageSmoothingQuality = 'high';
  g.drawImage(base, 0, 0, S, S);
  g.lineCap = g.lineJoin = 'round';
  // frost ferns: thickest along the rim, and growing in from it
  const fern = (x: number, y: number, a: number, l: number, d: number, o: number) => {
    const bend = (rnd() - 0.5) * 0.5;
    const [mx, my] = [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5];
    const [x2, y2] = [mx + Math.cos(a + bend) * l * 0.5, my + Math.sin(a + bend) * l * 0.5];
    g.strokeStyle = `rgba(232,246,255,${o})`;
    g.lineWidth = 1.6 + d * 1.3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(mx, my);
    g.lineTo(x2, y2);
    g.stroke();
    if (d > 0) for (const u of [0.25, 0.5, 0.75]) for (const s of [-1, 1]) if (rnd() < 0.8) fern(x + (x2 - x) * u, y + (y2 - y) * u, a + s * (0.7 + rnd() * 0.4), l * (0.45 - u * 0.2), d - 1, o * 0.85);
  };
  for (let i = 0, n = 0; i < 6000 && n < 190; i++) {
    const [x, y] = [rnd() * S, rnd() * S];
    const e = edge(x, y);
    if (!inside(x, y) || rnd() > e * e * 1.1) continue;
    // away from the rim
    const gx = edge(x - 14, y) - edge(x + 14, y);
    const gy = edge(x, y - 14) - edge(x, y + 14);
    fern(x, y, Math.atan2(gy, gx) + (rnd() - 0.5) * 1.5, 24 + rnd() * 70, rnd() < 0.5 ? 2 : 1, 0.35 + rnd() * 0.5);
    n++;
  }
  // frost that has settled in drifts: crumbs, thick along the rim
  for (let i = 0; i < 800; i++) {
    const [x, y] = [rnd() * S, rnd() * S];
    if (!inside(x, y) || rnd() > 0.1 + edge(x, y) * 1.2) continue;
    const r = 14 + rnd() * 44;
    for (let k = 0; k < 20; k++) {
      const [a, d, z] = [rnd() * 6.3, r * rnd(), 1.6 + rnd() * rnd() * 7];
      g.fillStyle = `rgba(226,243,255,${0.3 + rnd() * 0.6})`;
      g.beginPath();
      for (let q = 0; q < 5; q++) g.lineTo(x + Math.cos(a) * d + Math.cos(q * 1.26 + a) * z * (0.5 + rnd() * 0.7), y + Math.sin(a) * d + Math.sin(q * 1.26 + a) * z * (0.5 + rnd() * 0.7));
      g.fill();
    }
  }
  // splinters and curls in the clear glass
  for (let i = 0; i < 95; i++) {
    const [x, y, a, l] = [rnd() * S, rnd() * S, rnd() * 6.3, 20 + rnd() * rnd() * 210];
    g.strokeStyle = `rgba(226,243,255,${0.45 + rnd() * 0.5})`;
    g.lineWidth = 1.8 + rnd() * 3;
    g.beginPath();
    g.moveTo(x, y);
    const w = (rnd() - 0.5) * 0.8;
    g.quadraticCurveTo(x + Math.cos(a + w) * l * 0.5, y + Math.sin(a + w) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const webs = new WeakMap<THREE.BufferGeometry, { map: THREE.Texture; f: [number, number, number] }>();
export function frostWeb(web: THREE.BufferGeometry, bones: THREE.BufferGeometry, low?: boolean): THREE.MeshStandardMaterial {
  let w = webs.get(web);
  if (!w) {
    const f = frameOf(web);
    webs.set(web, (w = { f, map: webTexture(web, bones, f) }));
  }
  const { f, map } = w;
  const m = low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ specularIntensity: 0.35, clearcoat: 0.15, clearcoatRoughness: 0.3 });
  m.roughness = 0.4;
  m.side = THREE.DoubleSide;
  m.transparent = true;
  m.emissive.set('#ffffff');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tFrost: { value: map }, uFrost: { value: new THREE.Vector3(...f) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uFrost;\nvarying vec2 vFrost;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFrost = (position.xy - uFrost.xy) / uFrost.z;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tFrost;\nvarying vec2 vFrost;')
      .replace('#include <color_fragment>', `vec3 frost = texture2D(tFrost, vFrost).rgb;
        diffuseColor.rgb = frost * 0.3;
        diffuseColor.a = mix(0.93, 0.98, smoothstep(0.35, 0.75, frost.g));`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = frost * 0.7;');
  };
  m.customProgramCacheKey = () => `frost-web-${!!low}`;
  return m;
}

// ------------------------------------------------------------------ the eye

/** the painted disc spans this many radians off the gaze */
const SPAN = 2.4;
const N = 512;
/** Where the head's clay covers the eyeball, seen from the eye's own centre: the lash line follows it. */
function covered(head: THREE.BufferGeometry, e: DragonSpec['eyeAt']): Float32Array {
  const D = 224;
  const far = new Float32Array(D * D);
  const p = head.attributes.position as THREE.BufferAttribute;
  const ix = head.index!;
  const inv = new THREE.Matrix4().compose(new THREE.Vector3(...e.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, e.yaw, 0)), new THREE.Vector3(...e.r)).invert();
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < ix.count; i += 3) {
    let ok = true;
    const q = v.map((a, k) => {
      a.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(inv);
      const r = a.length();
      if (r > 1.25 || r < 0.5) ok = false; // clay further off shades the ball but does not touch it
      const ang = Math.acos(Math.max(-1, Math.min(1, -a.z / r)));
      if (ang > SPAN * 1.2) ok = false;
      const l = Math.hypot(a.x, a.y) || 1;
      const d = ((ang / SPAN) * D) / 2;
      return [D / 2 - (a.x / l) * d, D / 2 - (a.y / l) * d, r] as const;
    });
    if (!ok) continue;
    const [a, b, c] = [q[0]!, q[1]!, q[2]!];
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(D - 1, Math.ceil(Math.max(a[1], b[1], c[1]))); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(D - 1, Math.ceil(Math.max(a[0], b[0], c[0]))); x++) {
      const s = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
      const t = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
      if (s < -0.1 || t < -0.1 || s + t > 1.1) continue;
      far[y * D + x] = Math.max(far[y * D + x]!, a[2] * s + b[2] * t + c[2] * (1 - s - t));
    }
  }
  return far;
}
const eyes = new WeakMap<THREE.BufferGeometry, [THREE.Texture, THREE.Texture]>();
/** [the white of the eye with its dark lash line, the iris on a clear ground] */
function paintEye(head: THREE.BufferGeometry, spec: DragonSpec): [THREE.Texture, THREE.Texture] {
  const hit = eyes.get(head);
  if (hit) return hit;
  const make = () => {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    return [c, c.getContext('2d') as CanvasRenderingContext2D] as const;
  };
  const far = covered(head, spec.eyeAt);
  const D = Math.sqrt(far.length);
  const small = document.createElement('canvas');
  small.width = small.height = D;
  const sg = small.getContext('2d') as CanvasRenderingContext2D;
  const im = sg.createImageData(D, D);
  far.forEach((r, i) => im.data.set([8, 20, 52, Math.max(0, Math.min(1, (r - 1) * 30 + 0.3)) * 255], i * 4));
  sg.putImageData(im, 0, 0);

  const [wc, w] = make();
  const g = w.createLinearGradient(0, N * 0.2, 0, N * 0.85);
  g.addColorStop(0, '#9fc0e4');
  g.addColorStop(0.28, '#dcedfb');
  g.addColorStop(0.6, '#f7fcff');
  g.addColorStop(1, '#cfe6f8');
  w.fillStyle = g;
  w.fillRect(0, 0, N, N);
  // the window's light on its outer side
  const shine = (x: number, y: number, r: number, o: number) => {
    const q = w.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(255,255,255,${o})`);
    q.addColorStop(1, 'rgba(255,255,255,0)');
    w.fillStyle = q;
    w.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  shine(N * 0.34, N * 0.39, N * 0.11, 1);
  // the lids' soft shade on the ball, then the lash line itself: a thin rim, heavy along the top
  w.globalAlpha = 0.16;
  w.filter = 'blur(10px)';
  for (const dy of [6, 22]) w.drawImage(small, 0, dy, N, N);
  w.filter = 'blur(1.2px)';
  w.globalAlpha = 1;
  const rim = (r: number, dy: number) => {
    for (let k = 0; k < 14; k++) w.drawImage(small, Math.cos(k * 0.449) * r, Math.sin(k * 0.449) * r + dy, N, N);
  };
  rim(4, 0);
  for (let d = 4; d <= 28; d += 4) rim(3.5, d);
  w.filter = 'none';

  const [ic, c] = make();
  const C = N / 2;
  // painted to fill the canvas; the shader sizes it
  const oval = (r: number, fill: string | CanvasGradient, ky = 1, dy = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(C, C + dy, C * r, C * r * ky, 0, 0, 7);
    c.fill();
  };
  const down = (a: string, b: string, d: string) => {
    const q = c.createLinearGradient(0, N * 0.1, 0, N * 0.92);
    q.addColorStop(0, a);
    q.addColorStop(0.5, b);
    q.addColorStop(1, d);
    return q;
  };
  c.filter = 'blur(4px)';
  oval(0.95, down('#06123a', '#0b3c96', '#1a6fc8'));
  c.filter = 'blur(5px)';
  oval(0.84, down('#0a2a78', '#1467cf', '#3cc0f6'));
  oval(0.64, down('#071c56', '#0e469f', '#1f8ee0'), 1, 6);
  oval(0.56, down('#0b3a94', '#1a78dc', '#59d2fb'), 1, 8);
  c.filter = 'blur(3px)';
  c.fillStyle = '#050d2c';
  c.beginPath();
  c.ellipse(C, C - N * 0.03, C * 0.36, C * 0.7, 0, 0, 7);
  c.fill();
  // the upper half lies in the lid's shade
  c.globalCompositeOperation = 'source-atop';
  const sh = c.createLinearGradient(0, 0, 0, N * 0.55);
  sh.addColorStop(0, 'rgba(4,10,38,0.9)');
  sh.addColorStop(1, 'rgba(4,10,38,0)');
  c.fillStyle = sh;
  c.fillRect(0, 0, N, N);
  c.globalCompositeOperation = 'source-over';
  const spark = (x: number, y: number, r: number, o: number) => {
    const q = c.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(255,255,255,${o})`);
    q.addColorStop(0.6, `rgba(244,251,255,${o * 0.9})`);
    q.addColorStop(1, 'rgba(200,230,255,0)');
    c.fillStyle = q;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  c.filter = 'none';
  spark(N * 0.27, N * 0.27, N * 0.12, 1);
  spark(N * 0.76, N * 0.33, N * 0.07, 0.9);

  const tex = (k: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(k);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const out: [THREE.Texture, THREE.Texture] = [tex(wc), tex(ic)];
  eyes.set(head, out);
  return out;
}
/** A wet white eye with a lash line that follows the clay round it, and a blue iris that keeps to your side. */
export function iceEye(head: THREE.BufferGeometry, spec: DragonSpec): THREE.MeshPhysicalMaterial {
  const [white, iris] = paintEye(head, spec);
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.3, specularIntensity: 0, clearcoat: 0.3, clearcoatRoughness: 0.05, emissive: '#ffffff' });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tWhite: { value: white }, tIris: { value: iris } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBall;\nvarying float vTurn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBall = position;
        vec3 see = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        vTurn = clamp(-0.17 + 0.72 * atan(see.x, max(0.05 * length(see), -see.z)), -0.45, 0.9);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBall;\nvarying float vTurn;\nuniform sampler2D tWhite; uniform sampler2D tIris;\nvec3 eyeC;')
      .replace('#include <color_fragment>', `
        vec3 b = normalize(vBall);
        float ang = acos(clamp(-b.z, -1.0, 1.0));
        vec2 dir = b.xy / max(1e-4, length(b.xy)) * ang;
        vec4 white = texture2D(tWhite, vec2(0.5 - dir.x / ${(SPAN * 2).toFixed(3)}, 0.5 + dir.y / ${(SPAN * 2).toFixed(3)}));
        // the iris, looking a little towards whoever looks at it
        float cs = cos(vTurn), sn = sin(vTurn);
        vec3 k = vec3(b.x * cs + b.z * sn, b.y + 0.06, -b.x * sn + b.z * cs);
        vec2 q = vec2(-k.x / 0.56, k.y / 0.74);
        vec4 iris = texture2D(tIris, q * 0.475 + 0.5);
        float on = k.z < 0.0 && max(abs(q.x), abs(q.y)) < 1.05 ? iris.a : 0.0;
        float lash = 1.0 - smoothstep(0.05, 0.45, white.g);
        // and a thin dark line where the ball turns away
        float nv = dot(normalize(vNormal), normalize(vViewPosition));
        lash = max(lash, 1.0 - smoothstep(0.2 + 0.1 * b.y, 0.35 + 0.1 * b.y, nv));
        white.rgb *= mix(vec3(0.60, 0.76, 0.93), vec3(1.07), smoothstep(0.3, 0.8, nv));
        white.rgb = mix(white.rgb, vec3(0.003, 0.008, 0.035), lash);
        eyeC = mix(mix(white.rgb, iris.rgb, on), white.rgb, lash);
        diffuseColor.rgb = eyeC * vec3(0.27, 0.29, 0.33);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = eyeC * vec3(0.66, 0.69, 0.72);');
  };
  m.customProgramCacheKey = () => 'ice-eye';
  return m;
}
