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
// raises the belly's seam up the flank, as on the sheet where the dragon rears up. The normals follow.
const SEAM = 'float seamT = position.y + 0.5; float seamG = 1.0 + bend.z * (1.0 - seamT) * (1.0 - 3.0 * seamT);';
const BEND = 'transformed.y += bend.z * (position.y + 0.5) * (0.5 - position.y) * (0.5 - position.y);\ntransformed.z *= 1.0 + dot(bend.xy, position.xy);';
const BEND_N = `${SEAM}\nfloat wedge = 1.0 + dot(bend.xy, position.xy);\nobjectNormal.y /= seamG;\nobjectNormal = normalize(vec3(objectNormal.xy - bend.xy * position.z / wedge * objectNormal.z, objectNormal.z / wedge));`;

/** Satin clay for sculpted parts: region colours, baked occlusion, and a warm bleed in the creases. */
export function sculptClay(c: SculptColors, o: { low?: boolean; /** blocks wedge round a bend by their `bend` instance attribute */ bend?: boolean; /** painted over the part's own x-y plane (the frosted webs) */ map?: THREE.Texture; roughness?: number; metalness?: number; sheen?: number } = {}): THREE.MeshStandardMaterial {
  const m = o.low ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ sheen: o.sheen ?? 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd9c8') });
  m.roughness = o.roughness ?? 0.58;
  m.metalness = o.metalness ?? 0;
  const u = { tPaint: { value: o.map ?? null }, cTop: { value: new THREE.Color(c.top) }, cUnder: { value: new THREE.Color(c.under) }, cCavity: { value: new THREE.Color(c.cavity) }, cAccent: { value: new THREE.Color(c.accent ?? c.top) } };
  m.userData.colors = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 region;\nvarying vec4 vRegion;\nvarying vec3 vClayP;').replace('#include <begin_vertex>', o.bend ? '#include <begin_vertex>\nvRegion = region; vClayP = position;\n' + BEND : '#include <begin_vertex>\nvRegion = region; vClayP = position;');
    if (o.bend) s.vertexShader = s.vertexShader.replace('attribute vec4 region;', 'attribute vec4 region;\nattribute vec3 bend;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + BEND_N);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vRegion;\nvarying vec3 vClayP;\nuniform sampler2D tPaint;\nuniform vec3 cTop; uniform vec3 cUnder; uniform vec3 cCavity; uniform vec3 cAccent;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 clayC = mix(mix(cTop, cAccent, vRegion.b), cUnder, vRegion.r);
        clayC = mix(clayC, cCavity, vRegion.g);
        ${o.map ? 'clayC *= texture2D(tPaint, vClayP.xy * 0.62 + 0.3).rgb;' : ''}
        float occ = vRegion.a;
        // light bouncing inside a crease keeps the clay's own colour: darken towards a saturated shade
        clayC *= mix(clayC * 0.75 + 0.12, vec3(1.0), smoothstep(0.05, 0.78, occ));
        diffuseColor.rgb *= clayC;`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(0.35, 1.0, occ); reflectedLight.indirectSpecular *= occ;\n#ifdef USE_SHEEN\nsheenSpecularIndirect *= occ * occ; sheenSpecularDirect *= occ;\n#endif');
  };
  m.customProgramCacheKey = () => `sculpt-clay-${!!o.bend}-${!!o.map}`;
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
}
const eyeTex = new Map<string, THREE.CanvasTexture>();
/** The eye as painted in the concept: a luminous ball, a ringed iris with a soft lower glow, pupil, catch lights. */
export function eyeTexture(p: EyePaint): THREE.Texture {
  const key = JSON.stringify(p);
  const hit = eyeTex.get(key);
  if (hit) return hit;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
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
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  eyeTex.set(key, t);
  return t;
}

const SPAN = 1.5;
/** A unit eyeball looking down -z whose front (up to `SPAN` radians off the gaze) carries the painting. */
export const eyeBall = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    g = new THREE.SphereGeometry(1, 40, 28);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = Math.acos(Math.max(-1, Math.min(1, -p.getZ(i))));
      const r = Math.min(1, a / SPAN) * 0.5;
      const l = Math.hypot(p.getX(i), p.getY(i)) || 1;
      uv.setXY(i, 0.5 - (p.getX(i) / l) * r, 0.5 + (p.getY(i) / l) * r);
    }
    return g;
  };
})();
