/**
 * Real 3D thumbnails for the market cards: each skin (and hat, worn by the classic snake) is rendered once in a
 * small hidden canvas, captured as an image and cached for the session. Cards show the flat swatch until
 * their picture is ready.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SoftEnvironment } from '../render/GameScene.tsx';
import { ITEM_BY_ID, type HatItem, type SkinItem } from '../shared/catalog.ts';
import { SnakeBody, type SnakeFrame } from '../render/Snake.tsx';
import { modelReady } from '../render/models/SculptDragon.tsx';
import { portrait, standing } from '../render/models/ShopPose.tsx';
import type { Vec } from '../game/types.ts';

const cache = new Map<string, string>();
const listeners = new Set<() => void>();
let version = 0;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useThumb(id: string): string | undefined {
  useSyncExternalStore(subscribe, () => version);
  return cache.get(id);
}

const PATH: Vec[] = [{ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 1, z: 1 }, { x: 1, z: 2 }, { x: 0, z: 2 }, { x: -1, z: 2 }];

function Env() {
  return <SoftEnvironment top="#fff8e8" horizon="#ffe9c4" ground="#b98a52" intensity={0.6} />;
}

function Shot({ id, onDone }: { id: string; onDone: (url: string) => void }) {
  const { gl, camera } = useThree();
  const frames = useRef(0);
  const item = ITEM_BY_ID.get(id);
  const hat = item?.kind === 'hat';
  const spine = hat ? undefined : standing(id);
  const frame = useMemo(() => {
    const f: SnakeFrame = { segments: PATH, prev: PATH, t: 1, dir: 'UP', invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false, still: true };
    return () => f;
  }, []);
  useEffect(() => {
    frames.current = 0;
    if (hat) {
      camera.position.set(1.4, 1.6, -1.9);
      camera.lookAt(0, 0.35, -0.1);
    } else if (spine) {
      const [at, to] = portrait(id, 35);
      camera.position.set(...at);
      camera.lookAt(...to);
    } else {
      camera.position.set(3.2, 4.2, -2.6);
      camera.lookAt(0.2, -0.2, 1.1);
    }
  }, [id, hat, spine, camera]);
  useFrame(() => {
    // sculpted skins load their parts first
    if (item?.kind === 'skin' && frames.current < 300 && !modelReady(id)) return;
    frames.current++;
    if (frames.current === 4) onDone(gl.domElement.toDataURL('image/webp', 0.85));
  });
  if (!item) return null;
  const skin = (item.kind === 'skin' ? item : ITEM_BY_ID.get('classic')) as SkinItem;
  return <SnakeBody frame={frame} skin={skin} hat={hat ? (item as HatItem) : null} trail={null} spine={spine} />;
}

/** Renders the pictures for `ids` that aren't cached yet, one after another. */
export function ThumbFactory({ ids }: { ids: string[] }) {
  const todo = useMemo(() => ids.filter((id) => !cache.has(id) && ITEM_BY_ID.get(id)?.kind !== 'trail').sort((a, b) => +!!standing(b) - +!!standing(a)), [ids]); // the dragons first
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [todo]);
  const id = todo[i];
  if (!id) return null;
  return (
    <div aria-hidden style={{ position: 'fixed', left: -1000, top: 0, width: 192, height: 144, pointerEvents: 'none' }}>
      <Canvas gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }} dpr={1.5} camera={{ fov: 35 }} frameloop="always">
        <Env />
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 6, -4]} intensity={2} color="#fff1d6" />
        <directionalLight position={[-4, 3, 5]} intensity={0.7} color="#ffe9c4" />
        <Shot
          key={id}
          id={id}
          onDone={(url) => {
            cache.set(id, url);
            version++;
            for (const l of listeners) l();
            setI((x) => x + 1);
          }}
        />
      </Canvas>
    </div>
  );
}
