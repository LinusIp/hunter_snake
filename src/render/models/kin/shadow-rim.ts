/** The violet light that outlines the shadow dragon's dark clay on its card. */
import * as THREE from 'three';

const COLOR = { value: new THREE.Color('#9a5cff') };
export function rimmed<T extends THREE.MeshStandardMaterial>(m: T, strength: number): T {
  if (!strength) return m;
  const own = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.uniforms.rimC = COLOR;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimC;')
      // strongest where it faces up: the light comes from the glow above
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        totalEmissiveRadiance += rimC * ${strength.toFixed(3)} * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.5) * (0.6 + 0.4 * dot(normal, viewMatrix[1].xyz));`);
  };
  m.customProgramCacheKey = () => `${key}-rim-${strength}`;
  return m;
}
