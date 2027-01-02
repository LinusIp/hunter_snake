import * as THREE from 'three';

let dot: THREE.Texture | null = null;
/** A soft round glow, white in the middle (particles are never square: ART.md). */
export function softDot(): THREE.Texture | null {
  if (dot || typeof document === 'undefined') return dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  dot = new THREE.CanvasTexture(c);
  return dot;
}

/** particles melt away before the camera flies into them */
const NEAR = 'smoothstep(0.9, 2.6, -mv.z)';
/**
 * Points with their own colour, opacity and size per particle, normally blended so they read on light
 * backgrounds too (additive sparks vanish on a sunny board).
 */
export function particleMaterial(map: THREE.Texture | null, size: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uSize: { value: size }, uScale: { value: 600 } },
    vertexShader: `attribute vec3 color; attribute float alpha; attribute float psize; varying vec3 vC; varying float vA;
      uniform float uSize; uniform float uScale;
      void main() { vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); vA = alpha * ${NEAR};
        gl_PointSize = uSize * psize * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec3 vC; varying float vA;
      void main() { vec4 t = texture2D(uMap, gl_PointCoord); float a = t.a * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC * t.rgb, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
}

let flake: THREE.Texture | null = null;
/** A small flame-shaped ember (the phoenix's floating sparks). */
export function emberFlake(): THREE.Texture | null {
  if (flake || typeof document === 'undefined') return flake;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const r = g.createRadialGradient(32, 38, 0, 32, 36, 26);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.5, 'rgba(255,255,255,0.8)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.beginPath();
  g.moveTo(32, 4);
  g.quadraticCurveTo(50, 30, 44, 46);
  g.quadraticCurveTo(32, 60, 20, 46);
  g.quadraticCurveTo(14, 30, 32, 4);
  g.fill();
  flake = new THREE.CanvasTexture(c);
  return flake;
}

let snow: THREE.Texture | null = null;
/** A six-armed snowflake with its twigs, glowing a soft pale blue. */
export function snowFlake(): THREE.Texture | null {
  if (snow || typeof document === 'undefined') return snow;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.translate(64, 64);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 62);
  r.addColorStop(0, 'rgba(176,218,255,0.75)');
  r.addColorStop(0.45, 'rgba(176,218,255,0.3)');
  r.addColorStop(1, 'rgba(176,218,255,0)');
  g.fillStyle = r;
  g.fillRect(-64, -64, 128, 128);
  const arms = (style: string, width: number) => {
    g.strokeStyle = style;
    g.lineWidth = width;
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -42);
      for (const [y, l] of [[-26, 9]] as const) for (const s of [-1, 1]) { g.moveTo(0, y); g.lineTo(s * l, y - l * 0.75); }
      g.stroke();
    }
  };
  g.lineCap = 'round';
  arms('rgba(196,230,255,0.5)', 8);
  arms('#fff', 3.6);
  snow = new THREE.CanvasTexture(c);
  snow.colorSpace = THREE.SRGBColorSpace;
  return snow;
}

/**
 * The phoenix's embers: little flame-shaped flakes with a bright rim, and round sparks (negative `psize`), each in
 * its own glow. Drawn in the shader, so they stay crisp at any size; `spin` tilts a flake.
 */
export function emberMaterial(size: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uSize: { value: size }, uScale: { value: 600 } },
    vertexShader: `attribute float alpha; attribute float psize; attribute float spin; varying float vA; varying float vSpin; varying float vSpark;
      uniform float uSize; uniform float uScale;
      void main() { vSpin = spin; vSpark = step(psize, 0.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); vA = alpha * ${NEAR};
        gl_PointSize = uSize * abs(psize) * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; varying float vSpin; varying float vSpark;
      void main() {
        vec2 p = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y) * 2.0 - 1.0;
        float fade = smoothstep(1.0, 0.55, length(p));
        vec3 c; float a;
        if (vSpark > 0.5) {
          float r = length(p);
          float core = smoothstep(0.42, 0.2, r);
          c = mix(vec3(1.0, 0.66, 0.14), vec3(1.0, 0.95, 0.66), core);
          a = max(core, exp(-r * r * 5.0) * 0.75 * fade);
        } else {
          p = mat2(cos(vSpin), -sin(vSpin), sin(vSpin), cos(vSpin)) * p;
          float y = p.y / 0.68;
          float x = p.x + 0.1 * y * y * y - 0.06 * y; // the tips flick to either side
          float d = abs(x) - 0.25 * pow(1.0 - min(1.0, y * y), 1.1) + max(0.0, abs(y) - 1.0) * 0.6;
          float body = smoothstep(0.02, -0.02, d);
          float rim = smoothstep(-0.11, -0.01, d + x * 0.3);
          c = mix(mix(vec3(0.94, 0.38, 0.07), vec3(1.0, 0.72, 0.2), smoothstep(0.3, -0.7, y)), vec3(1.0, 0.83, 0.34), max(rim, 1.0 - body));
          a = max(body, exp(-max(d, 0.0) * 9.0) * 0.55 * fade);
        }
        a *= vA; if (a < 0.01) discard;
        gl_FragColor = vec4(pow(c, vec3(2.2)), a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
}
