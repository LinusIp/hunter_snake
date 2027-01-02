/** The relatives' body clay: two colours that meet at one height on the flank, a lit seam between them, and a belly with
 *  fine dust in it. `warm` is the light in the seam and along the outline, `glow` how strong it is. */
import * as THREE from 'three';

export function gilt(m: THREE.MeshStandardMaterial, glow: number, warm: string): void {
  const own = m.onBeforeCompile;
  if (m instanceof THREE.MeshPhysicalMaterial) m.sheen = 0.1;
  const u = { gGlow: { value: glow }, gWarm: { value: new THREE.Color(warm) } };
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    Object.assign(s.uniforms, u);
    // cut in the shader, crisper than the mesh could
    s.fragmentShader = s.fragmentShader.replaceAll('vRegion.r', 'gBelly').replaceAll('vRegion.g', 'gSeam')
      .replace('#include <common>', `#include <common>
        uniform float gGlow; uniform vec3 gWarm;
        #define gBelly smoothstep(-0.160, -0.170, vClayP.y)
        #define gSeam (smoothstep(0.03, 0.0, abs(vClayP.y + 0.165)) * 0.8)
        float gHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
      // light gathers in the seam instead of shade
      .replace('float occ = vRegion.a;', 'float occ = mix(vRegion.a, 1.0, smoothstep(0.1, 0.0, abs(vClayP.y + 0.165)) * 0.85);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor - 0.12 * vRegion.b, 0.34, gBelly);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.12, gBelly);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        diffuseColor.rgb *= 1.0 + vRegion.b * vec3(0.22, 0.3, 0.26);
        // the dust melts away before it could shimmer at a distance
        vec3 gp = vClayP * 72.0;
        float fine = clamp(1.3 - length(fwidth(gp)), 0.0, 1.0) * gBelly;
        float dust = gHash(floor(gp));
        diffuseColor.rgb *= 1.0 + fine * ((dust - 0.5) * 0.16 + step(0.93, dust) * 0.22);
        // pale where it faces the sky, and lit warm from the glow below
        float sky = dot(normal, viewMatrix[1].xyz) * 0.5 + 0.5;
        diffuseColor.rgb *= mix(vec3(1.0), mix(mix(vec3(1.0, 1.25, 0.9), vec3(0.86, 0.66, 0.4), gBelly), mix(vec3(1.0), vec3(1.06, 1.16, 1.3), gBelly), smoothstep(0.1, 0.85, sky)), min(1.0, gGlow * 2.0));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
        totalEmissiveRadiance += gWarm * gGlow * (gSeam * 0.9 + rim * 1.1);`);
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-gilt`;
}
