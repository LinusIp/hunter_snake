/**
 * Fog levels. From above, a dark sheet hides the board beyond the level's radius. From behind the snake a flat sheet
 * hides nothing, so there the air itself closes in: the nearest cells stay clear, everything further fades into haze,
 * and dangerous enemies show as glowing eyes before they come out of it.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { THEMES } from '../../game/themes.ts';
import { GRID, type Enemy, type EnemyKind, type ThemeId } from '../../game/types.ts';
import type { GameState } from '../../game/engine.ts';
import { hash } from './kit.ts';

const COLOR: Partial<Record<ThemeId, string>> = { HAUNTED: '#4b4176', MOON: '#2f3c70' };
/** Cells in front of the head that stay clear, however thick the level's fog. */
export const clearCells = (radius: number): number => Math.max(5.5, 3.5 + radius / 2);
/** From the clear cells to where nothing shows. */
const FADE = 4.5;
const WISPS = 34;
const EYES = 12;
const EYE: Record<EnemyKind, string | null> = { knight: '#ffb54a', guard: '#ffb54a', chaser: '#ff4a3a', ghost: '#8dffd8', boss: '#ff4a3a', villager: null };
/** Eye height above the floor, and the gap between the eyes. */
const FACE: Record<EnemyKind, [number, number]> = { knight: [0.62, 0.11], guard: [0.62, 0.11], chaser: [0.62, 0.11], ghost: [0.5, 0.12], boss: [1.34, 0.2], villager: [0, 0] };

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function disc(inner: number): THREE.DataTexture {
  const n = 64, px = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const d = Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 31.5;
    px.set([255, 255, 255, 255 * (1 - smooth(inner, 1, d))], i * 4);
  }
  const t = new THREE.DataTexture(px, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** A ring of haze round the head, solid at the foot and open to the sky, hiding the scenery behind it. */
function ringGeometry(): THREE.BufferGeometry {
  const rows = [[-7, 1], [2.2, 1], [3.6, 0.82], [5.5, 0.45], [8, 0.15], [11, 0]] as const, seg = 40;
  const pos: number[] = [], col: number[] = [], at: number[] = [];
  for (const [y, a] of rows) for (let i = 0; i <= seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    pos.push(Math.cos(t), y, Math.sin(t));
    col.push(1, 1, 1, a);
  }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < seg; i++) {
    const a = r * (seg + 1) + i, b = a + seg + 1;
    at.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(at);
  return g;
}

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

export function FogOfWar({ state, radius }: { state: () => GameState; radius: number }) {
  const scene = useThree((s) => s.scene);
  const id = state().level.theme;
  const clear = clearCells(radius);

  const made = useMemo(() => {
    const color = new THREE.Color(COLOR[id] ?? THEMES[id].art.skyHorizon);
    const soft = disc(0), eye = disc(0.25);
    const sheet = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uHead: { value: new THREE.Vector2() }, uR: { value: radius }, uK: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec2 uHead; uniform float uR; uniform float uK; varying vec2 vP; void main(){ float d = distance(vP, uHead); float a = smoothstep(uR, uR + 3.5, d); a *= 1.0 - smoothstep(12.0, 24.0, length(vP)); gl_FragColor = vec4(0.04,0.03,0.1, a * 0.82 * uK); }',
    });
    const ring = new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false, toneMapped: false });
    const wisp = new THREE.MeshBasicMaterial({ color: color.clone().lerp(new THREE.Color('#ffffff'), 0.16), map: soft, transparent: true, opacity: 0.3, depthWrite: false, fog: false, toneMapped: false });
    // added to the haze behind, so an eye fades in from nothing
    const eyes = new THREE.MeshBasicMaterial({ map: eye, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
    return { color, sheet, ring, wisp, eyes, ringGeo: ringGeometry(), quad: new THREE.PlaneGeometry(1, 1), soft, eye };
  }, [id, radius]);
  useEffect(() => () => [made.sheet, made.ring, made.wisp, made.eyes, made.ringGeo, made.quad, made.soft, made.eye].forEach((m) => m.dispose()), [made]);

  const air = useRef<{ fog: THREE.Fog; near: number; far: number; color: THREE.Color } | null>(null);
  useEffect(() => () => {
    const a = air.current;
    if (!a) return;
    a.fog.near = a.near;
    a.fog.far = a.far;
    a.fog.color.copy(a.color);
    air.current = null;
  }, [scene]);

  const sheetRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const wispRef = useRef<THREE.InstancedMesh>(null);
  const eyeRef = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.Vector3 | null>(null);
  const tmp = useMemo(() => ({ dir: new THREE.Vector3(), v: new THREE.Vector3(), right: new THREE.Vector3(), to: new THREE.Vector3(), s: new THREE.Vector3(), m: new THREE.Matrix4(), c: new THREE.Color() }), []);

  useFrame(({ camera, clock }, delta) => {
    const st = state(), h = st.snake[0];
    if (!h) return;
    const at = (head.current ??= new THREE.Vector3(h.x, -0.5, h.z));
    at.lerp(tmp.v.set(h.x, -0.5, h.z), Math.min(1, delta * 10));
    made.sheet.uniforms.uHead!.value.set(at.x, at.z);

    // 1 behind the snake, 0 above the board, and in between while the camera flies from one to the other
    const low = 1 - smooth(6.5, 11, camera.position.y);
    made.sheet.uniforms.uK!.value = 1 - low;
    sheetRef.current!.visible = low < 0.99;
    ringRef.current!.visible = wispRef.current!.visible = low > 0.01;

    const fog = scene.fog as THREE.Fog | null;
    camera.getWorldDirection(tmp.dir);
    const flat = Math.hypot(tmp.dir.x, tmp.dir.z);
    if (fog) {
      if (air.current?.fog !== fog) air.current = { fog, near: fog.near, far: fog.far, color: fog.color.clone() };
      const a = air.current!;
      // fog is measured along the camera's view, so start from where the head is in it
      const deep = tmp.v.copy(at).sub(camera.position).dot(tmp.dir);
      fog.near = a.near + (deep + clear * flat - a.near) * low;
      fog.far = a.far + (deep + (clear + FADE) * flat - a.far) * low;
      fog.color.copy(a.color).lerp(made.color, low);
    }
    made.ring.opacity = low;
    ringRef.current!.position.set(at.x, 0, at.z);

    const t = clock.elapsedTime, w = wispRef.current!;
    for (let i = 0; i < WISPS; i++) {
      const x = (hash(i, 1) * 2 - 1) * (GRID + 2) + Math.sin(t * 0.13 + i) * 1.2, z = (hash(i, 2) * 2 - 1) * (GRID + 2) + Math.cos(t * 0.11 + i * 2) * 1.2;
      const k = smooth(clear - 0.5, clear + 3, Math.hypot(x - at.x, z - at.z)) * low;
      const r = (1.8 + hash(i, 3) * 1.6) * k;
      w.setMatrixAt(i, tmp.m.compose(tmp.v.set(x, -0.1 + hash(i, 4) * 0.5, z), camera.quaternion, tmp.s.set(r * 1.7, r * 0.7, 1)));
    }
    w.instanceMatrix.needsUpdate = true;

    const e = eyeRef.current!;
    tmp.right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    let n = 0;
    for (const foe of st.enemies as Enemy[]) {
      const color = EYE[foe.kind];
      if (!color || n >= EYES) continue;
      const k = Math.min(1, (st.time - (foe.movedAt ?? -1000)) / 220);
      const x = foe.prev.x + (foe.pos.x - foe.prev.x) * k, z = foe.prev.z + (foe.pos.z - foe.prev.z) * k;
      const d = Math.hypot(x - at.x, z - at.z);
      // out of the murk from three cells before the clear air, gone again once the whole body shows
      const lit = (1 - smooth(clear + 2.5, clear + 5, d)) * smooth(clear - 2.2, clear - 0.4, d) * low * (Math.sin(t * 1.7 + foe.id * 2.1) > 0.985 ? 0.1 : 1);
      const [up, gap] = FACE[foe.kind], size = gap * 1.7;
      tmp.to.copy(camera.position).sub(tmp.v.set(x, up - 0.5, z)).normalize().multiplyScalar(0.55);
      for (const side of [-1, 1]) {
        const p = tmp.v.set(x, up - 0.5, z).add(tmp.to).addScaledVector(tmp.right, side * gap);
        e.setMatrixAt(n * 2 + (side > 0 ? 1 : 0), lit > 0.01 ? tmp.m.compose(p, camera.quaternion, tmp.s.set(size, size * 1.25, 1)) : HIDDEN);
        e.setColorAt(n * 2 + (side > 0 ? 1 : 0), tmp.c.set(color).multiplyScalar(lit * 1.3));
      }
      n++;
    }
    for (let i = n * 2; i < EYES * 2; i++) e.setMatrixAt(i, HIDDEN);
    e.instanceMatrix.needsUpdate = true;
    if (e.instanceColor) e.instanceColor.needsUpdate = true;
  });

  const r = clear + FADE + 0.5;
  return (
    <>
      <mesh ref={sheetRef} position={[0, 1.0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={made.sheet} renderOrder={10}>
        <planeGeometry args={[60, 60]} />
      </mesh>
      <mesh ref={ringRef} geometry={made.ringGeo} material={made.ring} scale={[r, 1, r]} renderOrder={9} frustumCulled={false} visible={false} />
      <instancedMesh ref={wispRef} args={[made.quad, made.wisp, WISPS]} renderOrder={11} frustumCulled={false} visible={false} />
      <instancedMesh ref={eyeRef} args={[made.quad, made.eyes, EYES * 2]} renderOrder={12} frustumCulled={false} />
    </>
  );
}
