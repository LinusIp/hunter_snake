/** Shared materials for the world kit's merged meshes, plus water, waterfall and god-ray shaders. */
import * as THREE from 'three';
import type { Mat } from './kit.ts';

/** One clock for every world shader; WorldScene advances it. */
export const worldTime = { value: 0 };

function swayMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float ph = position.x * 0.35 + position.z * 0.27;
        float w = aSway * aSway;
        transformed.x += (sin(uTime * 1.4 + ph) * 0.045 + sin(uTime * 2.3 + ph * 1.7) * 0.015) * w;
        transformed.z += cos(uTime * 1.1 + ph) * 0.03 * w;`,
      );
  };
  m.customProgramCacheKey = () => 'hs-sway';
  return m;
}

/** A tileable grey detail map: fine grass blades and soft pebble marks, centred on mid grey (128 = no change). */
function detailTexture(): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = 'rgb(128,128,128)';
  g.fillRect(0, 0, S, S);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // soft pebble marks
  for (let i = 0; i < 40; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 3 + rnd() * 7;
    g.fillStyle = rnd() > 0.5 ? 'rgba(160,160,160,0.55)' : 'rgba(104,104,104,0.45)';
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
      g.beginPath();
      g.ellipse(x + ox!, y + oy!, r, r * 0.7, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  // fine blades, light and dark
  g.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const l = 4 + rnd() * 6;
    const a = -Math.PI / 2 + (rnd() - 0.5) * 0.9;
    g.strokeStyle = rnd() > 0.45 ? `rgba(200,200,200,${0.35 + rnd() * 0.3})` : `rgba(70,70,70,${0.25 + rnd() * 0.25})`;
    g.lineWidth = 1.2 + rnd() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/**
 * Clay with a world-space detail map on upward faces: strong blades on green tops (grass), faint marks elsewhere.
 * Works for instanced tiles (it reads the instance matrix) and for the merged island.
 */
function detailMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  const tex = detailTexture();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDetail = { value: tex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDetailXZ;\nvarying float vDetailUp;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 dwp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          dwp = instanceMatrix * dwp;
        #endif
        dwp = modelMatrix * dwp;
        vDetailXZ = dwp.xz;
        vDetailUp = normal.y;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uDetail;\nvarying vec2 vDetailXZ;\nvarying float vDetailUp;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float dUp = smoothstep(0.6, 0.95, vDetailUp);
        vec3 dTex = texture2D(uDetail, vDetailXZ * 0.55).rgb * 2.0;
        float dGreen = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 5.0, 0.0, 1.0);
        diffuseColor.rgb *= mix(vec3(1.0), dTex, dUp * mix(0.35, 0.9, dGreen));`,
      );
  };
  m.customProgramCacheKey = () => 'hs-detail';
  return m;
}

let mats: Record<Mat, THREE.Material> | null = null;

export function kitMaterials(): Record<Mat, THREE.Material> {
  if (mats) return mats;
  const clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  mats = {
    clay,
    ground: detailMaterial(),
    gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.55 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    sway: swayMaterial(),
    far: new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }),
  };
  return mats;
}

const fogDecl = THREE.ShaderChunk.fog_pars_fragment;

/** Animated water surface: deep/shallow tint, drifting ripple highlights, soft edge. */
export function waterMaterial(deep: string, shallow: string, opacity = 0.85, glow = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) }, uOpacity: { value: opacity }, uGlow: { value: glow } },
    ]) as Record<string, THREE.IUniform>,
    vertexShader: `
      varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0);
        vW = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uDeep; uniform vec3 uShallow; uniform float uOpacity; uniform float uTime; uniform float uGlow;
      varying vec3 vW;
      ${fogDecl}
      float wave(vec2 p){ return sin(p.x) * sin(p.y); }
      void main(){
        vec2 p = vW.xz * 2.2;
        float t = uTime;
        float a = wave(p + vec2(t * 0.7, t * 0.4)) + wave(p * 1.7 + vec2(-t * 0.5, t * 0.6)) * 0.6 + wave(p * 0.6 + vec2(t*0.2,-t*0.3))*0.8;
        float hl = smoothstep(1.05, 1.5, a);
        float mixk = 0.5 + 0.35 * sin(vW.x * 0.6 + vW.z * 0.4 + t * 0.3);
        vec3 c = mix(uDeep, uShallow, mixk);
        c += vec3(0.85, 0.95, 1.0) * hl * 0.55;
        c *= 1.0 + uGlow;
        gl_FragColor = vec4(c, uOpacity);
        #include <fog_fragment>
      }`,
  });
}

/** Falling water: streaks scrolling down a ribbon (uv.y = 1 at the lip). */
export function fallMaterial(color: string, glow = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: worldTime, uColor: { value: new THREE.Color(color) }, uGlow: { value: glow } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float uTime; uniform vec3 uColor; uniform float uGlow; varying vec2 vUv;
      float h(float x){ return fract(sin(x * 91.7) * 4375.5); }
      void main(){
        float col = floor(vUv.x * 14.0);
        float sp = 1.2 + h(col) * 0.8;
        float s = fract(vUv.y * 3.0 + uTime * sp + h(col + 3.0));
        float streak = smoothstep(0.0, 0.5, s) * smoothstep(1.0, 0.6, s);
        vec3 c = mix(uColor, vec3(1.0), streak * 0.55 + smoothstep(0.85, 1.0, vUv.y) * 0.4);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        float fade = smoothstep(0.0, 0.35, vUv.y);
        gl_FragColor = vec4(c * (1.0 + uGlow), (0.75 + streak * 0.2) * edge * fade);
      }`,
  });
}

/** Soft additive light shafts (reef god-rays, cave beams). */
export function rayMaterial(color: string, strength = 0.18): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: worldTime, uColor: { value: new THREE.Color(color) }, uK: { value: strength } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float uTime; uniform vec3 uColor; uniform float uK; varying vec2 vUv;
      void main(){
        float side = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x);
        float len = smoothstep(0.0, 0.6, vUv.y);
        float flick = 0.75 + 0.25 * sin(uTime * 0.8 + vUv.x * 6.0);
        gl_FragColor = vec4(uColor * side * len * flick * uK, 1.0);
      }`,
  });
}

// the water shader reads the shared clock
export function withClock<T extends THREE.ShaderMaterial>(m: T): T {
  m.uniforms.uTime = worldTime;
  return m;
}
