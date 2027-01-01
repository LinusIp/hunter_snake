import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { ITEM_BY_ID, type HatItem, type SkinItem, type TrailItem } from '../shared/catalog.ts';
import { SnakeBody, type SnakeFrame } from '../render/Snake.tsx';
import type { Look } from '../render/GameScene.tsx';
import type { Vec } from '../game/types.ts';

// A snake curled in an S on a little stage.
const PATH: Vec[] = [
  { x: 0, z: -2 }, { x: 0, z: -1 }, { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 1 }, { x: 2, z: 2 },
  { x: 1, z: 2 }, { x: 0, z: 2 }, { x: -1, z: 2 }, { x: -2, z: 2 }, { x: -2, z: 1 },
];

function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.5;
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Stage({ look, spin }: { look: Look; spin: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (g.current && spin) g.current.rotation.y += d * 0.5;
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
      <group position={[0, 0, 0]}>
        <SnakeBody frame={frame} skin={skin} hat={hat} trail={trail} alwaysTrail />
      </group>
      <mesh position={[0, -0.55, 0]} receiveShadow>
        <cylinderGeometry args={[3.6, 3.8, 0.2, 48]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
    </group>
  );
}

export function Preview({ look, className = '', spin = true }: { look: Look; className?: string; spin?: boolean }) {
  return (
    <div className={className}>
      <Canvas shadows="percentage" dpr={[1, 2]} camera={{ position: [0, 6.5, 7.5], fov: 40 }} gl={{ antialias: true }} onCreated={({ camera }) => camera.lookAt(0, -0.3, 0)}>
        <color attach="background" args={['#0b1222']} />
        <Env />
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 8, 5]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-4, 3, -3]} intensity={1.2} color="#818cf8" />
        <Stage look={look} spin={spin} />
      </Canvas>
    </div>
  );
}
