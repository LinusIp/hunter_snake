/**
 * Story pictures: each Diorama is rendered once, one at a time, in a single hidden canvas, captured as an image and
 * cached for the session (the same approach as the market thumbnails in src/ui/Thumbs.tsx). The canvas exists
 * only while there is something to draw.
 */
import { Component, useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Diorama } from '../art.ts';
import { DioramaStage } from './Diorama.tsx';

const W = 640;
const H = 360;

const cache = new Map<string, string>();
/** Pictures that could not be drawn: never retried, the frame just stays plain. */
const failed = new Set<string>();
const queue: { key: string; d: Diorama }[] = [];
const listeners = new Set<() => void>();
let version = 0;
const notify = () => {
  version++;
  for (const l of listeners) l();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** A stable key for a diorama: the same picture is never drawn twice. */
export const artKey = (d: Diorama): string => {
  const s = JSON.stringify(d);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return `${s.length}:${h >>> 0}`;
};

/** Ask for pictures to be drawn (in order), e.g. every shot of a cutscene before it plays. */
export function requestArt(list: (Diorama | null | undefined)[], first = false): void {
  let added = false;
  for (const d of list) {
    if (!d) continue;
    const key = artKey(d);
    if (cache.has(key) || failed.has(key)) continue;
    const at = queue.findIndex((q) => q.key === key);
    if (at >= 0) {
      if (!first) continue;
      queue.splice(at, 1);
    }
    if (first) queue.unshift({ key, d });
    else queue.push({ key, d });
    added = true;
  }
  if (added) notify();
}

/** The picture for a diorama (as an image URL), or undefined while it's being drawn. Requests it if needed. */
export function useArt(d: Diorama | null | undefined): string | undefined {
  useSyncExternalStore(subscribe, () => version);
  const key = d ? artKey(d) : '';
  useEffect(() => {
    if (d && !cache.has(key) && !failed.has(key)) requestArt([d]);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return d ? cache.get(key) : undefined;
}

class Guard extends Component<{ onError: () => void; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

function Capture({ item, onDone }: { item: { key: string; d: Diorama }; onDone: (url: string) => void }) {
  const { gl } = useThree();
  const frames = useRef(0);
  useFrame(() => {
    frames.current++;
    if (frames.current !== 5) return;
    const src = gl.domElement;
    const out = document.createElement('canvas');
    const sq = item.d.square;
    out.width = sq ? 384 : src.width;
    out.height = sq ? 384 : src.height;
    const ctx = out.getContext('2d');
    if (!ctx) return onDone('');
    if (sq) {
      const side = src.height;
      ctx.drawImage(src, (src.width - side) / 2, 0, side, side, 0, 0, 384, 384);
    } else ctx.drawImage(src, 0, 0);
    onDone(out.toDataURL('image/webp', 0.88));
  });
  return <DioramaStage d={item.d} />;
}

function finish(key: string, url: string): void {
  if (url) cache.set(key, url);
  else failed.add(key);
  const i = queue.findIndex((q) => q.key === key);
  if (i >= 0) queue.splice(i, 1);
  notify();
}

/** Mount once: draws whatever has been requested, then goes away. */
export function StoryArtFactory() {
  useSyncExternalStore(subscribe, () => version);
  const item = queue[0];
  if (!item) return null;
  return (
    <div aria-hidden style={{ position: 'fixed', left: -2000, top: 0, width: W, height: H, pointerEvents: 'none' }}>
      <Canvas
        shadows
        gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
        dpr={1.5}
        camera={{ fov: 32, near: 0.1, far: 80 }}
        frameloop="always"
      >
        <Guard key={item.key} onError={() => finish(item.key, '')}>
          <Capture item={item} onDone={(url) => finish(item.key, url)} />
        </Guard>
      </Canvas>
    </div>
  );
}

export const _test = { cache, queue };

// ?debug: look at any picture at full size (used to check the art)
if (typeof location !== 'undefined' && location.search.includes('debug')) {
  void import('../art.ts').then((art) => {
    (window as unknown as { __story?: unknown }).__story = { art, requestArt, cache, artKey };
  });
}
