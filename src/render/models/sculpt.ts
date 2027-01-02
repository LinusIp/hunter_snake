/**
 * Sculpted dragon parts (scripts/sculpt -> public/models/sculpt/*.glb): loading, and the clay they are made of.
 * The meshes carry region weights and baked occlusion instead of colours, so one sculpt serves several skins.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const BASE = (import.meta.env?.BASE_URL ?? '/') + 'models/sculpt/';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const files = new Map<string, Promise<Record<string, THREE.BufferGeometry>>>();

/** The named geometries of a sculpt file, in world units, with a `region` attribute (rgb weights, a = occlusion). */
export function loadSculpt(name: string): Promise<Record<string, THREE.BufferGeometry>> {
  let p = files.get(name);
  if (!p) {
    p = loader.loadAsync(`${BASE}${name}.glb`).then((gltf) => {
      const out: Record<string, THREE.BufferGeometry> = {};
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const g = unpack(m.geometry, m.matrixWorld);
        out[m.name] = g;
      });
      return out;
    });
    p.catch(() => files.delete(name));
    files.set(name, p);
  }
  return p;
}

/** Undoes the quantised node transform, so the geometry can be instanced and morphed without it. */
function unpack(src: THREE.BufferGeometry, mw: THREE.Matrix4): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setIndex(src.index);
  const v = new THREE.Vector3();
  const read = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, dir: boolean) => {
    const arr = new Float32Array(a.count * 3);
    const s = new THREE.Vector3().setFromMatrixScale(mw);
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      if (dir) v.multiply(s);
      else v.applyMatrix4(mw);
      arr.set([v.x, v.y, v.z], i * 3);
    }
    return new THREE.BufferAttribute(arr, 3);
  };
  g.setAttribute('position', read(src.attributes.position!, false));
  g.setAttribute('normal', src.attributes.normal!);
  const c = src.attributes.color!;
  const col = new Uint8Array(c.count * 4);
  for (let i = 0; i < c.count; i++) col.set([c.getX(i) * 255, c.getY(i) * 255, c.getZ(i) * 255, c.getW(i) * 255], i * 4);
  g.setAttribute('region', new THREE.BufferAttribute(col, 4, true));
  const morphs = src.morphAttributes.position;
  if (morphs?.length) {
    g.morphAttributes.position = morphs.map((a) => read(a, true));
    g.morphTargetsRelative = true;
  }
  return g;
}

export interface SculptColors {
  top: string;
  under: string;
  cavity: string;
  accent?: string;
}

// A body block in its instance's own shape: bend.xy makes it a wedge, longer on one side, round a turn; bend.z
// raises the belly's seam up the flank, as on the sheet where the dragon rears up; bend.w narrows the belly. The
// normals follow.
const SEAM = 'float seamT = position.y + 0.5; float seamG = 1.0 + bend.z * (1.0 - seamT) * (1.0 - 3.0 * seamT);';
const BEND = 'transformed.x *= 1.0 - bend.w * region.r;\nvRegionRaw.a = min(1.0, region.a + bend.w * 1.6);\ntransformed.y += bend.z * (position.y + 0.5) * (0.5 - position.y) * (0.5 - position.y);\ntransformed.z *= 1.0 + dot(bend.xy, position.xy);';
const BEND_N = `${SEAM}\nfloat wedge = 1.0 + dot(bend.xy, position.xy);\nobjectNormal.y /= seamG;\nobjectNormal = normalize(vec3(objectNormal.xy - bend.xy * position.z / wedge * objectNormal.z, objectNormal.z / wedge));`;

// The same for a block that is a piece of a ring: bend.xy is how far it curves (radians) and which way.
const RING_N = `vec3 rSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); float rTurn = length(bend.xy);
vec2 rOut = rTurn > 1e-3 ? bend.xy / rTurn : vec2(0.0, 1.0); float rC = cos(position.z * rTurn); float rS = sin(position.z * rTurn);
vec3 rN = objectNormal / rSize; float rU = dot(rN.xy, rOut);
objectNormal = vec3(rN.xy + rOut * (rU * (rC - 1.0) - rN.z * rS), rU * rS + rN.z * rC) * rSize;`;
const RING = `if (rTurn > 1e-3) {
  vec3 q = position * rSize; float R = rSize.z / rTurn; float d = dot(q.xy, rOut);
  transformed = vec3(q.xy + rOut * ((R + d) * rC - R - d), (R + d) * rS) / rSize;
}`;

/**
 * A dragon keeps its own colour in every land: green jungle light would turn red clay brown. The light sets how bright
 * it is and tints it a little, deep shade is lifted a touch, and glossy highlights stay as they are.
 */
export const OWN = { value: 0.9 }; // how firmly; the studio comparisons set it to 0
export const ownColour = (own: string): string => `
      {
        float litL = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        float ownL = max(1e-3, dot(${own}, vec3(0.2126, 0.7152, 0.0722)));
        float e = litL / ownL;
        vec3 kept = ${own} * (e < 1.0 ? mix(e, sqrt(e), 0.45) : e);
        outgoingLight = mix(outgoingLight, kept, uOwn * (1.0 - smoothstep(1.15, 2.4, e) * smoothstep(0.015, 0.06, ownL)));
      }
      #include <opaque_fragment>`;

/** What a clay keeps whose colour is only settled by the last of its patches. The darker it is the more of what one sees is the
 *  sky's neutral gloss on it, so near-black clay keeps less of its tint: it would turn navy. */
const LAST = (() => {
  const c = 'max(diffuseColor.rgb, vec3(0.004))'; // at a triangle's edge a vertex colour can run below 0
  const l = `dot(${c}, vec3(0.2126, 0.7152, 0.0722))`;
  return `mix(vec3(${l}), ${c}, mix(0.4, 1.0, smoothstep(0.03, 0.12, ${l})))`;
})();
/** The same for clay whose colours lie on its vertices. */
export function keeping<T extends THREE.Material>(m: T): T {
  const own = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.uniforms.uOwn = OWN;
    s.fragmentShader = `uniform float uOwn;\n${s.fragmentShader}`.replace('#include <opaque_fragment>', ownColour(LAST));
  };
  m.customProgramCacheKey = () => `${key}-keeping`;
  return m;
}

/** Plain clay of one colour that keeps it the same way: the eyelids. */
export function plainClay(color: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.58 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uOwn = OWN;
    s.fragmentShader = `uniform float uOwn;\n${s.fragmentShader}`.replace('#include <opaque_fragment>', ownColour('diffuse'));
  };
  m.customProgramCacheKey = () => 'plain-clay';
  return m;
}

/** Satin clay for sculpted parts: region colours, baked occlusion, and a warm bleed in the creases. */
export function sculptClay(c: SculptColors, o: { low?: boolean; /** blocks wedge round a bend by their `bend` instance attribute, or bend into pieces of a `ring` */ bend?: boolean | 'ring'; /** painted over the part's own x-y plane (the frosted webs) */ map?: THREE.Texture; /** how much of the studio the clay mirrors (1) */ gloss?: number; /** a later patch changes `diffuseColor`: that is then the colour it keeps in every land */ finished?: boolean; roughness?: number; metalness?: number; sheen?: number; /** how much darker the part is where it turns away (0) */ rim?: number; /** warm light bounced back into the shade, for clay that should never go grey */ glow?: number; /** the line of the smile, drawn on the cheek, fades where the cheek turns away, as from the front */ line?: boolean } = {}): THREE.MeshStandardMaterial {
  const m = o.low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ sheen: o.sheen ?? 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd9c8') });
  m.roughness = o.roughness ?? 0.58;
  m.metalness = o.metalness ?? 0;
  if (o.gloss !== undefined && m instanceof THREE.MeshPhysicalMaterial) m.specularIntensity = o.gloss;
  const u = { tPaint: { value: o.map ?? null }, cTop: { value: new THREE.Color(c.top) }, cUnder: { value: new THREE.Color(c.under) }, cCavity: { value: new THREE.Color(c.cavity) }, cAccent: { value: new THREE.Color(c.accent ?? c.top) } };
  m.userData.colors = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uOwn: OWN });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 region;\nvarying vec4 vRegionRaw;\nvarying vec3 vClayP;').replace('#include <begin_vertex>', o.bend ? '#include <begin_vertex>\nvRegionRaw = region; vClayP = position;\n' + (o.bend === 'ring' ? RING : BEND) : '#include <begin_vertex>\nvRegionRaw = region; vClayP = position;');
    if (o.bend) s.vertexShader = s.vertexShader.replace('attribute vec4 region;', 'attribute vec4 region;\nattribute vec4 bend;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.bend === 'ring' ? RING_N : BEND_N));
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n// at a triangle\'s edge the weights can run past 0..1, which showed as dark specks along folds and outlines\nvarying vec4 vRegionRaw;\n#define vRegion clamp(vRegionRaw, 0.0, 1.0)\nvarying vec3 vClayP;\nuniform sampler2D tPaint;\nuniform float uOwn;\nuniform vec3 cTop; uniform vec3 cUnder; uniform vec3 cCavity; uniform vec3 cAccent;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 clayC = mix(mix(cTop, cAccent, vRegion.b), cUnder, vRegion.r);
        clayC = mix(clayC, cCavity, vRegion.g${o.line ? ' * max(step(0.01, vRegion.b), smoothstep(0.45, 0.85, dot(normalize(vNormal), normalize(vViewPosition))))' : ''});
        ${o.map ? 'clayC *= texture2D(tPaint, vClayP.xy * 0.62 + 0.3).rgb;' : ''}
        float occ = vRegion.a;
        // light bouncing inside a crease keeps the clay's own colour: darken towards a saturated shade
        clayC *= mix(clayC * 0.75 + 0.12, vec3(1.0), smoothstep(0.05, 0.78, occ));
        diffuseColor.rgb *= clayC;`)
      .replace('#include <emissivemap_fragment>', o.glow ? `#include <emissivemap_fragment>\ntotalEmissiveRadiance += clayC * vec3(1.0, 0.62, 0.36) * ${o.glow.toFixed(3)} * (0.75 - 0.5 * normal.y) * (1.0 - vRegion.g) * (0.3 + 0.7 * occ);` : '#include <emissivemap_fragment>')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(0.35, 1.0, occ); reflectedLight.indirectSpecular *= occ;\n#ifdef USE_SHEEN\nsheenSpecularIndirect *= occ * occ; sheenSpecularDirect *= occ;\n#endif')
      .replace('#include <opaque_fragment>', ownColour(o.finished ? LAST : 'clayC'));
  };
  // that line is a ribbon laid on the clay: it must not sink into it
  if (o.line) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  if (o.rim) {
    const plain = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      plain(s, r);
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight *= 1.0 - ${o.rim!.toFixed(3)} * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5);\n#include <opaque_fragment>`);
    };
  }
  m.customProgramCacheKey = () => `sculpt-clay-${!!o.line}-${o.bend ?? false}-${!!o.map}-${o.glow ?? 0}-${o.rim ?? 0}-${!!o.finished}`;
  return m;
}

// ------------------------------------------------------------------ the painted eye

export interface EyePaint {
  /** the glowing outer part, light then deep */
  ball: [string, string];
  iris: [string, string];
  rim: string;
  pupil: string;
  slit?: boolean;
  /** iris radius and pupil size, as fractions of the painted disc */
  size?: number;
  /** for an eye that is a shallow lens in a slanted face: where the iris sits on it (towards the nose, up) and its
   *  half axes, as fractions of the lens */
  iris2?: { at: [number, number]; r: [number, number] };
  /** the catch lights and the sheen round them, as r,g,b: warm unless given */
  shine?: string;
  /** how much the painting shines by itself (0.3) */
  glow?: number;
  /** the phoenix family's big round eye (`roundEye`): where the iris sits off the middle of the opening (towards the nose, down), in disc fractions */
  look?: [number, number];
  /** a relative's own version of it, painted without the Phoenix's rays and deep shade */
  plain?: {
    /** where the iris sits in its twin (-x), when the two differ */
    look2?: [number, number];
    /** the pupil's share of the iris (0.64), and its middle in iris radii, towards the nose and down (0.05, -0.02) */
    pupil?: [size: number, x: number, y: number];
    /** how far down the brow's shade reaches (0.5 of the disc) and how dark it is (0.75); the iris is then black above its middle too */
    shade?: [number, number];
    /** the catch lights of the near (+x) eye and of its twin: x (towards the nose), y (up), half width and half height as parts of the iris's, colour, and turn */
    glints: [near: Glint[], far: Glint[]];
  };
}
type Glint = [x: number, y: number, w: number, h: number, color: string, turn?: number];
const eyeTex = new Map<string, THREE.CanvasTexture>();
/** The eye as painted in the concept: a luminous ball, a ringed iris with a soft lower glow, pupil, catch lights. */
export function eyeTexture(p: EyePaint, side = 1): THREE.Texture {
  if (p.look) return roundEye(p, side);
  const key = JSON.stringify(p);
  const hit = eyeTex.get(key);
  if (hit) return hit;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  if (p.iris2) paintLens(g, S, p, p.iris2);
  else paintBall(g, S, p);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  eyeTex.set(key, t);
  return t;
}
/** The sheet's close-up of Crimson's eye: an amber lens lit from below, a slit iris that darkens under the brow. */
function paintLens(g: CanvasRenderingContext2D, S: number, p: EyePaint, iris: { at: [number, number]; r: [number, number] }) {
  const X = (u: number) => (S / 2) * (1 + u);
  const Y = (v: number) => (S / 2) * (1 - v);
  const blob = (u: number, v: number, ru: number, rv: number, turn: number, blur: number, fill: string | CanvasGradient) => {
    g.filter = blur ? `blur(${blur}px)` : 'none';
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(X(u), Y(v), (ru * S) / 2, (rv * S) / 2, turn, 0, Math.PI * 2);
    g.fill();
  };
  const [iu, iv] = iris.at;
  const [ru, rv] = iris.r;
  // the ball: palest beside the iris and low down, deep at its far edge and under the lid
  g.fillStyle = p.ball[1];
  g.fillRect(0, 0, S, S);
  const glow = g.createRadialGradient(X(0), Y(-0.34), 0, X(-0.02), Y(-0.22), S * 0.46);
  glow.addColorStop(0, p.ball[0]);
  glow.addColorStop(0.35, p.ball[0]);
  glow.addColorStop(1, `${p.ball[0]}00`);
  g.fillStyle = glow;
  g.fillRect(0, 0, S, S);
  // and dusky beyond the iris, towards the nose
  const dusk = g.createLinearGradient(X(iu + ru * 0.5), 0, X(iu + ru * 1.1), 0);
  dusk.addColorStop(0, `${p.iris[1]}00`);
  dusk.addColorStop(1, p.iris[1]);
  g.fillStyle = dusk;
  g.fillRect(0, 0, S, S);
  // light gathers on the ball along the iris, and the iris has a fine dark rim, then a ring of light from below that sinks into the dark above
  blob(iu - ru * 0.05, iv - rv * 0.03, ru * 1.1, rv * 1.06, 0, 5, p.ball[0]);
  blob(iu, iv, ru * 1.02, rv * 1.01, 0, 2, p.rim);
  const ir = g.createLinearGradient(0, Y(iv + rv), 0, Y(iv - rv));
  ir.addColorStop(0, p.pupil);
  ir.addColorStop(0.3, p.rim);
  ir.addColorStop(0.5, p.iris[1]);
  ir.addColorStop(0.9, p.iris[0]);
  blob(iu, iv, ru * 0.95, rv * 0.955, 0, 2, ir);
  blob(iu, iv + rv * 0.1, ru * 0.74, rv * 0.82, 0, 5, `${p.iris[1]}88`);
  // the pupil: a tall soft oval, widest in the middle, a little narrower below
  const pu = iu + ru * 0.06;
  const w = ru * 0.5;
  const top = iv + rv * 1.0;
  const tip = iv - rv * 0.72;
  const wide = iv + rv * 0.1;
  const pupil = (k: number, blur: number, fill: string) => {
    g.filter = `blur(${blur}px)`;
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(X(pu), Y(tip - (k - 1) * rv * 0.4));
    for (const q of [1, -1]) {
      const [from, to] = q > 0 ? [tip, top] : [top, tip];
      const d = q * w * k;
      g.bezierCurveTo(X(pu + d * (q > 0 ? 0.42 : 0.6)), Y(from), X(pu + d), Y(wide + (from - wide) * 0.55), X(pu + d), Y(wide));
      g.bezierCurveTo(X(pu + d), Y(wide + (to - wide) * 0.55), X(pu + d * (q > 0 ? 0.6 : 0.42)), Y(to), X(pu), Y(to));
    }
    g.fill();
  };
  pupil(1.1, 7, `${p.rim}99`);
  pupil(1, 2.5, p.pupil);
  // the studio's window in the cornea, its echo across the slit, and a softer one on the ball
  const window_ = (u: number, v: number, a: number, b: number, turn: number, blur: number, fill: string) => {
    g.save();
    g.translate(X(u), Y(v));
    g.rotate(turn);
    g.filter = `blur(${blur}px)`;
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(-a * S / 2, -b * S / 2, a * S, b * S, Math.min(a, b) * S * 0.38);
    g.fill();
    g.restore();
  };
  const shine = p.shine ?? '255,232,218';
  window_(iu - ru * 0.55, iv + rv * 0.46, ru * 0.33, rv * 0.16, 0.3, 5, `rgba(${shine},0.9)`);
  window_(iu + ru * 0.62, iv + rv * 0.28, ru * 0.09, rv * 0.11, -0.35, 3, `rgba(${shine},0.5)`);
  blob(-0.3, 0.38, 0.36, 0.11, 0.15, 16, `rgba(${shine},0.32)`);
  window_(-0.46, 0.44, 0.13, 0.085, -0.2, 7, `rgba(${shine},0.8)`);
  // the lid's soft shade on the ball, and the ball turning away at the rim of the opening
  const lid = g.createLinearGradient(0, Y(0.85), 0, Y(0.5));
  lid.addColorStop(0, `${p.ball[1]}cc`);
  lid.addColorStop(1, `${p.ball[1]}00`);
  g.fillStyle = lid;
  g.fillRect(0, 0, S, S);
  const turn = g.createRadialGradient(X(0), Y(-0.05), S * 0.33, X(0), Y(0), S * 0.44);
  turn.addColorStop(0, `${p.rim}00`);
  turn.addColorStop(0.6, `${p.rim}30`);
  turn.addColorStop(1, `${p.rim}b0`);
  g.fillStyle = turn;
  g.fillRect(0, 0, S, S);
  g.filter = 'none';
}
function paintBall(g: CanvasRenderingContext2D, S: number, p: EyePaint) {
  const C = S / 2;
  const R = S * (p.size ?? 0.3);
  const ball = g.createRadialGradient(C, C + S * 0.06, R * 0.7, C, C, C);
  ball.addColorStop(0, p.ball[0]);
  ball.addColorStop(0.55, p.ball[0]);
  ball.addColorStop(1, p.ball[1]);
  g.fillStyle = ball;
  g.fillRect(0, 0, S, S);
  const oval = (rx: number, ry: number, fill: string | CanvasGradient) => {
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(C, C, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  g.filter = 'blur(3px)';
  oval(R * 1.02, R * 1.08, p.rim);
  const ir = g.createLinearGradient(0, C - R, 0, C + R);
  ir.addColorStop(0, p.iris[1]);
  ir.addColorStop(0.45, p.iris[1]);
  ir.addColorStop(1, p.iris[0]);
  oval(R * 0.9, R * 0.96, ir);
  g.filter = 'blur(6px)';
  if (p.slit) oval(R * 0.66, R * 0.72, p.rim);
  g.filter = 'blur(2px)';
  const ir2 = g.createLinearGradient(0, C - R * 0.6, 0, C + R * 0.7);
  ir2.addColorStop(0, p.iris[1]);
  ir2.addColorStop(1, p.iris[0]);
  if (p.slit) oval(R * 0.58, R * 0.64, ir2);
  if (p.slit) oval(R * 0.3, R * 0.68, p.pupil);
  else oval(R * 0.5, R * 0.56, p.pupil);
  g.filter = 'blur(2px)';
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  g.ellipse(C - R * 0.34, C - R * 0.56, R * 0.2, R * 0.24, 0.3, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.beginPath();
  g.arc(C + R * 0.34, C - R * 0.5, R * 0.09, 0, Math.PI * 2);
  g.fill();
  g.filter = 'none';
}

/** The material of an eye: glassy, or matter for the lens and the round eye, which carry their own catch lights. */
export function eyeMaterial(p: EyePaint, side = 1): THREE.MeshPhysicalMaterial {
  const map = eyeTexture(p, side);
  const [roughness, clearcoat, clearcoatRoughness, emissiveIntensity] = p.iris2 ? [0.7, 0, 0.3, 0.3] : p.plain ? [0.3, 0.15, 0.05, 0.26] : p.look ? [0.4, 0.06, 0.05, 0.3] : [0.12, 1, 0.05, 0.18];
  // the round eye's catch lights are painted: a reflected sky would only veil its darks
  const specularIntensity = p.look && !p.plain ? 0.3 : 1;
  return new THREE.MeshPhysicalMaterial({ map, roughness, specularIntensity, clearcoat, clearcoatRoughness, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: p.glow ?? emissiveIntensity });
}

/**
 * The feathered dragons' eye (docs/concepts/03-phoenix.webp): an off-white ball in the lid's shade, a tall iris
 * dark above and glowing below, a big oval pupil and two catch lights. The lights fall the same way in both
 * eyes, so the mirrored one (`side` -1) gets its own painting.
 */
function roundEye(p: EyePaint, side: number): THREE.Texture {
  const key = `${JSON.stringify(p)}${side}`;
  const hit = eyeTex.get(key);
  if (hit) return hit;
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const own = p.plain;
  const [lx, ly] = (side < 0 && own?.look2) || p.look || [0, 0];
  const R = S * (p.size ?? 0.19);
  // +x on the canvas is towards the nose
  const X = S / 2 + lx * S;
  const Y = S / 2 + ly * S;
  const oval = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, blur = 2, tilt = 0) => {
    g.filter = blur ? `blur(${blur}px)` : 'none';
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
    g.fill();
  };
  const ball = g.createLinearGradient(0, S * 0.24, 0, S * 0.78);
  ball.addColorStop(0, p.ball[1]);
  ball.addColorStop(0.35, p.ball[0]);
  ball.addColorStop(1, p.ball[0]);
  g.fillStyle = ball;
  g.fillRect(0, 0, S, S);
  const H = R * 1.2;
  if (!own) oval(X, Y, R * 1.08, H * 1.06, '#fff4e4', 3); // a thin line of light round the iris
  oval(X, Y, R * 1.03, H * 1.025, p.rim, 2);
  const ir = g.createLinearGradient(0, Y - H, 0, Y + H);
  ir.addColorStop(0, p.rim);
  ir.addColorStop(0.3, p.iris[1]);
  ir.addColorStop(0.62, p.iris[1]);
  ir.addColorStop(1, p.iris[0]);
  oval(X, Y, R * 0.97, H * 0.975, ir, 2);
  // light pooling in the lower half of the iris
  g.save();
  g.beginPath();
  g.ellipse(X, Y, R * 0.96, H * 0.965, 0, 0, Math.PI * 2);
  g.clip();
  const pool = g.createRadialGradient(X - R * 0.15, Y + H * 0.8, 0, X - R * 0.15, Y + H * 0.8, R * 1.15);
  pool.addColorStop(0, p.iris[0]);
  pool.addColorStop(0.3, p.iris[0]);
  pool.addColorStop(1, `${p.iris[0]}00`);
  oval(X, Y, R, H, pool, 0);
  g.restore();
  if (!own) {
    // fine rays in the glow, and the deep shade that the lid and the nose throw across it
    g.save();
    g.beginPath();
    g.ellipse(X, Y, R * 0.97, H * 0.975, 0, 0, Math.PI * 2);
    g.clip();
    for (let i = 0; i < 46; i++) {
      const w = (i / 46) * Math.PI * 2;
      const r = 0.86 + 0.1 * Math.sin(i * 2.4);
      g.globalAlpha = 0.1 + 0.08 * Math.sin(i * 5.1);
      g.strokeStyle = i % 2 ? p.iris[0] : p.rim;
      g.lineWidth = R * 0.045;
      g.filter = 'blur(2px)';
      g.beginPath();
      g.moveTo(X + Math.cos(w) * R * 0.66, Y + Math.sin(w) * H * 0.68);
      g.lineTo(X + Math.cos(w) * R * r, Y + Math.sin(w) * H * r);
      g.stroke();
    }
    g.globalAlpha = 0.85;
    const dim = g.createRadialGradient(X - R * 0.55, Y + H * 0.75, R * 0.95, X - R * 0.55, Y + H * 0.75, R * 2.1);
    dim.addColorStop(0, `${p.rim}00`);
    dim.addColorStop(0.6, `${p.rim}c0`);
    dim.addColorStop(1, p.rim);
    oval(X, Y, R, H, dim, 0);
    g.globalAlpha = 1;
    g.restore();
  }
  const [size, px, py] = own?.pupil ?? [0.64, 0.05, -0.02];
  oval(X + R * px, Y + H * py, R * size, H * (size + 0.03), p.pupil, 3);
  if (own?.shade) {
    const dark = g.createLinearGradient(0, Y - H * 0.55, 0, Y + H * 0.3);
    dark.addColorStop(0, p.pupil);
    dark.addColorStop(1, `${p.pupil}00`);
    oval(X, Y, R * 0.99, H, dark, 2);
  }
  // the brow's shade over the top of the eye
  const [reach, deep] = own?.shade ?? [0.5, 0.75];
  const shade = g.createLinearGradient(0, S * 0.24, 0, S * reach);
  shade.addColorStop(0, p.rim);
  shade.addColorStop(1, `${p.rim}00`);
  g.globalAlpha = deep;
  g.fillStyle = shade;
  g.filter = 'none';
  g.fillRect(0, 0, S, S * reach);
  g.globalAlpha = 1;
  if (own) for (const [x, y, w, h, color, turn] of own.glints[side > 0 ? 0 : 1]) oval(X + R * x, Y - H * y, R * w, H * h, color, 2, turn);
  else oval(X + R * (side > 0 ? 0.4 : -0.02), Y - H * 0.3, R * 0.17, H * 0.18, '#fff6ea', 1.5, side * 0.15);
  if (side > 0 && !own) {
    g.globalAlpha = 0.75;
    oval(X - R * 0.46, Y - H * 0.48, R * 0.19, H * 0.15, '#e39452', 2);
    g.globalAlpha = 1;
  }
  g.filter = 'none';
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  eyeTex.set(key, t);
  return t;
}

const SPAN = 1.5;
/** A unit eyeball looking down -z whose front (up to `SPAN` radians off the gaze) carries the painting; on a lens
 *  the painting lies flat across it instead, its right-hand side towards the nose. */
const balls: (THREE.BufferGeometry | undefined)[] = [];
export function eyeBall(lens = false, low = false): THREE.BufferGeometry {
  const key = +lens + 2 * +low;
  const hit = balls[key];
  if (hit) return hit;
  const g = (balls[key] = low ? new THREE.SphereGeometry(1, 20, 12) : new THREE.SphereGeometry(1, 40, 28));
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const a = Math.acos(Math.max(-1, Math.min(1, -p.getZ(i))));
    const l = Math.hypot(p.getX(i), p.getY(i)) || 1;
    const r = lens ? l * 0.5 : Math.min(1, a / SPAN) * 0.5;
    uv.setXY(i, 0.5 - (p.getX(i) / l) * r, 0.5 + (p.getY(i) / l) * r);
  }
  return g;
}
