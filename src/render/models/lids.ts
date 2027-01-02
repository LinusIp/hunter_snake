/**
 * The sculpted dragons' closed eye. The lid is clay like the face round it, from the brow's colour above to the
 * cheek's below, with a dark lash line along its lower edge; and while it is shut, the outline of the open eye goes:
 * without that, a blinking dragon seemed to have empty eyes.
 */
import * as THREE from 'three';
import { ownColour, OWN } from './sculpt.ts';
import { PAINT, PAINT_OUT, paintMap } from './paint.ts';

/** how the lid is turned about the lens's own x axis: open, it cups the back of the eyeball inside the skull */
export const LID_OPEN = Math.PI / 2 + 0.08;
export const LID_TURN = 2.9;
const c = Math.cos(LID_OPEN - LID_TURN).toFixed(4);
const s = Math.sin(LID_OPEN - LID_TURN).toFixed(4);

/** `painted`: the colours are what one shall see, as in the Phoenix's painting; otherwise they are the clay's own. */
export function lidClay([above, below]: readonly [string, string], lash: string, painted: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.58 });
  const u = { cAbove: { value: new THREE.Color(above) }, cBelow: { value: new THREE.Color(below) }, cLash: { value: new THREE.Color(lash) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uOwn: OWN }, painted ? { tPaint2: paintMap() } : {});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLid;')
      // where this point lies on the eye once the lid is shut: outwards, and up
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLid = vec2(position.x, position.y * ${c} - position.z * ${s});`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vLid; uniform float uOwn; uniform vec3 cAbove; uniform vec3 cBelow; uniform vec3 cLash;${painted ? PAINT : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 lidC = mix(cBelow, cAbove, smoothstep(-0.75, 0.6, vLid.y));
        // the lashes: a hanging curve, heaviest in the middle and rising to the eye's outer corner
        float hang = vLid.y + 0.6 - 0.5 * vLid.x * vLid.x - 0.06 * vLid.x;
        float thick = 0.085 * (1.0 - 0.6 * smoothstep(0.3, 0.9, -vLid.x)) * (1.0 - 0.35 * smoothstep(0.5, 0.95, vLid.x));
        float aa = fwidth(hang) + 0.008;
        lidC *= 1.0 - 0.18 * smoothstep(0.3, 0.0, hang) * step(0.0, hang); // the lid rolls in above them
        lidC = mix(lidC, cLash, smoothstep(thick + aa, thick - aa, abs(hang)));
        diffuseColor.rgb *= lidC;`)
      .replace('#include <opaque_fragment>', painted ? PAINT_OUT('lidC') : ownColour('lidC'));
  };
  m.customProgramCacheKey = () => `lid-${painted}`;
  return m;
}

/**
 * Takes the open eye's outline away while the eyes are shut (`shut` at 1); `at` is the eye in head space. The feathered
 * heads' ink lies on the clay and is left out; the other heads' dark roll fills the socket, so it turns into clay instead.
 * The mouth is part of the same meshes: below the eye only what lies close to it may go.
 */
export function shutting<T extends THREE.Material>(m: T, at: { p: readonly number[]; r: readonly number[]; yaw: number }, shut: { value: number }, roll = false): T {
  const own = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  const u = { uShut: shut, uEyeP: { value: new THREE.Vector2(at.p[0], at.p[1]) }, uEyeR: { value: new THREE.Vector2(Math.cos(at.yaw) * at.r[0]!, at.r[1]) } };
  m.onBeforeCompile = (sh, r) => {
    own.call(m, sh, r);
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `
      uniform float uShut; uniform vec2 uEyeP; uniform vec2 uEyeR;
      bool rimOfEye() { vec2 e = (vec2(abs(vClayP.x), vClayP.y) - uEyeP) / uEyeR; return length(e) < mix(1.12, 1.45, smoothstep(-0.5, 0.2, e.y)); }
      void main() {`);
    sh.fragmentShader = roll ? sh.fragmentShader.replace('diffuseColor.rgb *= clayC;', 'if (rimOfEye()) clayC = mix(clayC, cTop, 0.85 * uShut);\n        diffuseColor.rgb *= clayC;')
      : sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (uShut > 0.5 && vRegion.b < 0.5 && rimOfEye()) discard;');
  };
  m.customProgramCacheKey = () => `${key}-shutting-${roll}`;
  return m;
}
