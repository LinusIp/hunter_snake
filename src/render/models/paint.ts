/**
 * The Phoenix's painting, laid on its clay as the concept shows it (docs/concepts/03-phoenix.webp). One small atlas,
 * written by scripts/sculpt/phoenix-paint.py: the face unrolled about the skull, a tile per crest and ear leaf, and a
 * ball each of the red and the gilded clay as the concept's studio lights them.
 */
import * as THREE from 'three';

/** atlas size, then where its parts lie: x, y, width, height */
const W = 256;
const H = 320;
const FACE = [0, 0, 256, 128];
const LEAF = [0, 128, 64, 32]; // the first of 4 x 4
const RED = [0, 256, 64, 64];
const GOLD = [64, 256, 64, 64];
/** the painted leaves, in the order of their tiles */
export const PAINTED = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'e1', 'e2', 'e3', 'e4', 'e5'];

let map: THREE.Texture | undefined;
let wait: Promise<THREE.Texture> | undefined;
/** Fetches the atlas; the model waits for it, so that one-shot renders have their colours. */
export const loadPaint = (): Promise<THREE.Texture> =>
  (wait ??= new THREE.TextureLoader().loadAsync(`${import.meta.env?.BASE_URL ?? '/'}models/sculpt/phoenix-paint.webp`).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    return (map = t);
  }));
export const paintMap = (): { value: THREE.Texture | null } => ({ value: map ?? null });

const at = ([x, y, w, h]: number[], uv: string) => `texture2D(tPaint2, (vec2(${x}.0, ${y}.0) + clamp(${uv} * vec2(${w}.0, ${h}.0), vec2(0.5), vec2(${w}.0, ${h}.0) - 0.5)) / vec2(${W}.0, ${H}.0)).rgb`;
export const PAINT = `
  uniform sampler2D tPaint2;
  // the head seen from a point low in its middle: round it, and up
  vec2 faceUv(vec3 p) { p.y += 0.25; return vec2(0.5 + atan(p.x, -p.z) / 4.7124, 0.45 - atan(p.y, length(p.xz)) / 2.9); }
  vec3 faceInk(vec3 p) { return ${at(FACE, 'faceUv(p)')}; }
  vec3 leafInk(float tile, vec2 uv) { float t = floor(tile + 0.5); vec2 c = vec2(mod(t, 4.0), floor(t / 4.0)) * vec2(64.0, 32.0); return texture2D(tPaint2, (vec2(${LEAF[0]}.0, ${LEAF[1]}.0) + c + clamp(uv * vec2(64.0, 32.0), vec2(0.5), vec2(63.5, 31.5))) / vec2(${W}.0, ${H}.0)).rgb; }
  vec3 redBall(vec3 n) { return ${at(RED, '(n.xy * vec2(0.48, -0.48) + 0.5)')}; }
  vec3 goldBall(vec3 n) { return ${at(GOLD, '(n.xy * vec2(0.48, -0.48) + 0.5)')}; }
  // the light that the (Khronos neutral) tone map turns into the colour c: without it bright oranges wash out
  vec3 unTone(vec3 c) {
    c = max(c, 0.0);
    float P = max(c.r, max(c.g, c.b));
    // the purer the colour, the less bright it can be before its hue turns
    float top = mix(0.9, 0.97, smoothstep(0.02, 0.2, min(c.r, min(c.g, c.b))));
    if (P > top) { c = min(c, top); P = top; }
    if (P > 0.76) {
      float peak = 0.0576 / (1.0 - P) + 0.52;
      float g = 1.0 - 1.0 / (0.15 * (peak - P) + 1.0);
      c = max((c - g * P) / (1.0 - g), 0.0) * peak / P;
    }
    float m = min(c.r, min(c.g, c.b));
    return c + (m < 0.04 ? sqrt(m / 6.25) - m : 0.04);
  }
  // the painting holds its own light; the scene's sun, shade and tint only lean on it
  vec3 painted(vec3 ink, vec3 light) { return unTone(ink * mix(vec3(1.0), clamp(light / 0.95, 0.0, 1.5), 0.35)); }
`;
/** Shader text that swaps the finished surface colour for the painted one; `ink` is the GLSL colour. */
export const PAINT_OUT = (ink: string, when = 'true') => `
  if (${when}) outgoingLight = painted(${ink}, (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, 1e-3));
  #include <opaque_fragment>`;
/** DEV */
export const DBG = (() => { try { return new URLSearchParams(location.search).get('dbg') ?? ''; } catch { return ''; } })();
