/**
 * Bending clay in the vertex shader. `turning`: a body block follows the board path round a corner (its `turn`
 * instance attribute), so neighbours always meet face to face. `flapping`: a wing curls and folds along its arm.
 */
import * as THREE from 'three';

/** Chains a patch onto a material that may already have one. */
function patch<T extends THREE.Material>(m: T, key: string, edit: (s: THREE.WebGLProgramParametersWithUniforms) => void): T {
  const own = m.onBeforeCompile;
  const name = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    edit(s);
  };
  m.customProgramCacheKey = () => `${name()}-${key}`;
  return m;
}

// turn = how far the path has turned (radians) at the block's head end and at its tail end, seen from its middle,
// and its length. Along the block the turn runs as a parabola through the three; the clay is carried round with it.
const TURN = `
#ifdef USE_INSTANCING
attribute vec3 turn;
vec3 turnScale() { return vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); }
float turnAngle(float t) { return ((turn.y - turn.x) + 2.0 * (turn.x + turn.y) * t) * t; }
vec3 turnClay(vec3 p) {
  vec3 S = turnScale();
  float z = p.z * S.z, t = z / turn.z;
  float a = turnAngle(t), a1 = turnAngle(t * 0.2113), a2 = turnAngle(t * 0.7887);
  vec2 c = 0.5 * z * vec2(sin(a1) + sin(a2), cos(a1) + cos(a2)) + p.x * S.x * vec2(cos(a), -sin(a));
  return vec3(c.x / S.x, p.y, c.y / S.z);
}
vec3 turnNormal(vec3 n, vec3 p) {
  vec3 S = turnScale();
  float t = p.z * S.z / turn.z, a = turnAngle(t);
  float k = ((turn.y - turn.x) + 4.0 * (turn.x + turn.y) * t) / turn.z;
  vec3 w = n / S;
  w.z /= max(0.2, 1.0 - k * p.x * S.x);
  w.xz = vec2(w.x * cos(a) + w.z * sin(a), w.z * cos(a) - w.x * sin(a));
  return normalize(w * S);
}
#endif`;
const turned = new WeakSet<THREE.Material>();
/** Lets a material's instances bend with the path; where it is used without instances nothing changes. */
export function turning<T extends THREE.Material>(m: T): T {
  if (turned.has(m)) return m;
  turned.add(m);
  m.needsUpdate = true;
  return patch(m, 'turn', (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>${TURN}`)
      .replace('#include <defaultnormal_vertex>', '#ifdef USE_INSTANCING\nobjectNormal = turnNormal(objectNormal, position);\n#endif\n#include <defaultnormal_vertex>')
      .replace('#include <project_vertex>', '#ifdef USE_INSTANCING\ntransformed = turnClay(transformed);\n#endif\n#include <project_vertex>');
  });
}
/** The same geometry with a `turn` of its own per instance. */
export function withTurns(src: THREE.BufferGeometry, turns: THREE.InstancedBufferAttribute): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setIndex(src.index);
  for (const [k, a] of Object.entries(src.attributes)) g.setAttribute(k, a);
  g.setAttribute('turn', turns);
  return g;
}

/** A wing's shape now, as its materials share it: how far the tip has curled out of the plane (radians, towards +z)
 *  and folded within it; the arm's direction; how far out it bends from and to. */
export interface Flap { wBend: { value: THREE.Vector2 }; wAxis: { value: THREE.Vector2 }; wSpan: { value: THREE.Vector2 } }
export const newFlap = (axis: [number, number], from: number, to: number): Flap => ({ wBend: { value: new THREE.Vector2() }, wAxis: { value: new THREE.Vector2(...axis).normalize() }, wSpan: { value: new THREE.Vector2(from, to) } });
const FLAP = `
uniform vec2 wBend; uniform vec2 wAxis; uniform vec2 wSpan;
// the arm's own axes at a distance along it (0 shoulder .. 1 tip): it bends more and more towards the tip
mat3 wingFrame(float t) {
  vec2 a = wBend * t * sqrt(t);
  vec3 d = vec3(cos(a.y) * cos(a.x), sin(a.y) * cos(a.x), sin(a.x));
  vec3 e = vec3(-sin(a.y), cos(a.y), 0.0);
  return mat3(d, e, cross(d, e));
}
vec3 wingArm(vec3 v) { return vec3(dot(v.xy, wAxis), wAxis.x * v.y - wAxis.y * v.x, v.z); }
vec3 wingWorld(vec3 v) { return vec3(wAxis * v.x + vec2(-wAxis.y, wAxis.x) * v.y, v.z); }
vec3 wingBend(vec3 p) {
  vec3 q = wingArm(p);
  float l = wSpan.y - wSpan.x, u = max(0.0, q.x - wSpan.x), t = u / l;
  vec3 c = 0.5 * u * (wingFrame(t * 0.2113)[0] + wingFrame(t * 0.7887)[0]);
  return wingWorld(vec3(min(q.x, wSpan.x), 0.0, 0.0) + c + wingFrame(t) * vec3(0.0, q.yz));
}
vec3 wingNormal(vec3 n, vec3 p) { return wingWorld(wingFrame(max(0.0, wingArm(p).x - wSpan.x) / (wSpan.y - wSpan.x)) * wingArm(n)); }`;
/** Lets a wing's material curl and fold with its `Flap`. */
export function flapping<T extends THREE.Material>(m: T, flap: Flap): T {
  return patch(m, 'flap', (s) => {
    Object.assign(s.uniforms, flap);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>${FLAP}`)
      .replace('#include <defaultnormal_vertex>', 'objectNormal = wingNormal(objectNormal, position);\n#include <defaultnormal_vertex>')
      .replace('#include <project_vertex>', 'transformed = wingBend(transformed);\n#include <project_vertex>');
  });
}
