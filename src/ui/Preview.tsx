import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { SoftEnvironment } from '../render/GameScene.tsx';
import * as THREE from 'three';
import { ITEM_BY_ID, type HatItem, type SkinItem, type TrailItem } from '../shared/catalog.ts';
import { SnakeBody, type SnakeFrame } from '../render/Snake.tsx';
import { standing } from '../render/models/ShopPose.tsx';
import type { Look } from '../render/GameScene.tsx';
import type { Vec } from '../game/types.ts';

// A snake curled in an S on a little stage.
const PATH: Vec[] = [
  { x: 0, z: -2 }, { x: 0, z: -1 }, { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 1 }, { x: 2, z: 2 },
  { x: 1, z: 2 }, { x: 0, z: 2 }, { x: -1, z: 2 }, { x: -2, z: 2 }, { x: -2, z: 1 },
];

function Env() {
  return <SoftEnvironment top="#fff8e8" horizon="#ffe9c4" ground="#b98a52" intensity={0.6} />;
}

/** Keeps the whole stand in view, whatever the shape of the frame. */
function FitCamera({ low, tall }: { low?: boolean; tall?: boolean }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const k = Math.max(1, 0.96 / (size.width / size.height));
    // the shop's stage is seen from lower down, like a figure on a plinth
    if (tall) camera.position.set(0, 3.2 * k, 10.2 * k);
    else if (low) camera.position.set(0, 4.4 * k, 9.2 * k);
    else camera.position.set(0, 6.3 * k, 8.4 * k);
    camera.lookAt(0, tall ? 1.35 : low ? -0.6 : -0.25, 0);
  }, [camera, size, low, tall]);
  return null;
}

function Stage({ look, spin, glow }: { look: Look; spin: boolean; glow?: string }) {
  // the dragons stand up, as in their concept art; the block snakes lie in an S
  const spine = standing(look.skin);
  const size = spine ? (spine.placed ? 1.28 : 1.38) : 1; // wings spread take more room
  const g = useRef<THREE.Group>(null);
  const clock = useRef(0);
  useFrame((_, d) => {
    // turn slowly from side to side, so the face stays in view
    if (!g.current) return;
    clock.current += spin ? d : 0;
    g.current.rotation.y = (spine ? Math.PI + 0.5 : 2.75) + Math.sin(clock.current * 0.45) * (spine ? 0.6 : 0.75);
  });
  const frame = useMemo(() => {
    const f: SnakeFrame = { segments: PATH, prev: PATH, t: 1, dir: 'UP', invincible: false, raging: false, shielded: false, teleported: false, alive: true, eatAge: 99, hitAge: 99, powerAge: 99, fast: false };
    const start = performance.now();
    return () => {
      // show off the reactions: a gulp every 3 seconds
      const cycle = ((performance.now() - start) / 1000) % 3;
      f.eatAge = cycle;
      f.mouth = cycle > 2.3 ? 1 : 0;
      f.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      return f;
    };
  }, []);
  const skin = (ITEM_BY_ID.get(look.skin) ?? ITEM_BY_ID.get('classic')) as SkinItem;
  const hat = look.hat ? (ITEM_BY_ID.get(look.hat) as HatItem) : null;
  const trail = look.trail ? (ITEM_BY_ID.get(look.trail) as TrailItem) : null;
  return (
    <group ref={g}>
      <group position={[0, (size - 1) / 2, 0]} scale={size}>
        <SnakeBody frame={frame} skin={skin} hat={hat} trail={trail} alwaysTrail spine={spine} />
      </group>
      {glow ? (
        <>
          {/* the shop's stage: a two-tier stone pedestal with a ring of light in the item's rarity colour */}
          <mesh position={[0, -0.6, 0]} receiveShadow>
            <cylinderGeometry args={[3.45, 3.55, 0.2, 64]} />
            <meshStandardMaterial color="#6b5a52" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[3.2, 0.09, 12, 96]} />
            <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0, -0.92, 0]} receiveShadow castShadow>
            <cylinderGeometry args={[3.9, 4.1, 0.46, 64]} />
            <meshStandardMaterial color="#4a3c36" roughness={0.95} />
          </mesh>
          <pointLight position={[0, 0.4, 0]} color={glow} intensity={6} distance={7} />
        </>
      ) : (
        <>
          {/* a turned wooden stand with a painted top */}
          <mesh position={[0, -0.57, 0]} receiveShadow>
            <cylinderGeometry args={[3.5, 3.5, 0.16, 64]} />
            <meshStandardMaterial color="#fff1d2" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.82, 0]} receiveShadow castShadow>
            <cylinderGeometry args={[3.75, 3.6, 0.4, 64]} />
            <meshStandardMaterial color="#96602f" roughness={0.75} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** The try-on stand. With `glow`, it is the shop's dark stage (transparent, so the page's stage light shows through). */
export function Preview({ look, paint, className = '', spin = true, glow }: { look: Look; paint?: string; className?: string; spin?: boolean; glow?: string }) {
  return (
    <div className={className}>
      <Canvas shadows="percentage" dpr={[1, 2]} camera={{ position: [0, 6.5, 7.5], fov: 40 }} gl={{ antialias: true, alpha: !paint, toneMapping: THREE.NeutralToneMapping }}>
        {paint && <color attach="background" args={[paint]} />}
        <FitCamera low={!!glow} tall={!!standing(look.skin)} />
        <Env />
        <ambientLight intensity={glow ? 0.45 : 0.6} />
        <directionalLight position={[4, 8, 5]} intensity={glow ? 1.9 : 1.6} castShadow shadow-mapSize={[1024, 1024]} />
        {glow && <directionalLight position={[-5, 3, -4]} intensity={1.2} color={glow} />}
        <Stage look={look} spin={spin} glow={glow} />
      </Canvas>
    </div>
  );
}
