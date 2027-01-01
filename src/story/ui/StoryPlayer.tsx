import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, FastForward, Play as PlayIcon, Pause as PauseIcon } from 'lucide-react';
import { SPEAKERS, WORLD_STORY, type Cutscene, type Line, type Shot, type SpeakerId } from '../data.ts';
import { requestArt, useArt } from '../render/StoryArt.tsx';
import { worldCardArt } from '../art.ts';
import { THEMES } from '../../game/themes.ts';
import { WORLDS } from '../../game/levels.ts';
import { Portrait } from './Portrait.tsx';

/** One thing the story player shows. */
export type StoryStep =
  | { kind: 'scene'; cutscene: Cutscene }
  | { kind: 'talk'; lines: Line[] }
  | { kind: 'card'; world: number; villain: SpeakerId; line: string };

/** The id a step records as seen once it has played (or been skipped). */
export const stepSeenId = (s: StoryStep): string | null => (s.kind === 'scene' ? s.cutscene.id : s.kind === 'card' ? `world:${s.world}` : null);

const AUTO_KEY = 'hs_story_auto';
const readAuto = (): boolean => {
  try {
    return localStorage.getItem(AUTO_KEY) === '1';
  } catch {
    return false;
  }
};

/** Milliseconds a fully shown line stays up when auto-advancing. */
export const autoDelay = (text: string): number => 1800 + text.length * 45;

/**
 * Plays story steps one after another: cutscenes (framed art with dialogue), talks (dialogue over the game) and
 * world cards. Tap, Enter, Space or → to go on; Esc or "Skip" to skip the current step. Text types out unless
 * motion is reduced; screen readers get each whole line at once.
 */
export function StoryPlayer({ steps, stage, reducedMotion, onStepDone, onDone }: {
  steps: StoryStep[];
  stage: number;
  reducedMotion: boolean;
  onStepDone?: (step: StoryStep) => void;
  onDone: () => void;
}) {
  const [i, setI] = useState(0);
  const step = steps[i];
  const finishStep = useCallback(() => {
    if (step) onStepDone?.(step);
    if (i + 1 >= steps.length) onDone();
    else setI(i + 1);
  }, [i, step, steps.length, onStepDone, onDone]);
  useEffect(() => {
    if (!step) onDone();
  }, [step, onDone]);
  if (!step) return null;
  if (step.kind === 'card') return <WorldCardView key={i} step={step} reducedMotion={reducedMotion} onDone={finishStep} />;
  return <SceneView key={i} step={step} stage={stage} reducedMotion={reducedMotion} onDone={finishStep} />;
}

// ------------------------------------------------------------------ dialogue

function useTypewriter(text: string, instant: boolean): [string, boolean, () => void] {
  const [n, setN] = useState(instant ? text.length : 0);
  useEffect(() => {
    if (instant) {
      setN(text.length);
      return;
    }
    setN(0);
    const t = window.setInterval(() => setN((k) => (k >= text.length ? k : k + 1)), 24);
    return () => window.clearInterval(t);
  }, [text, instant]);
  return [text.slice(0, n), n >= text.length, () => setN(text.length)];
}

function Dialogue({ lines, stage, reducedMotion, auto, onDone }: { lines: Line[]; stage: number; reducedMotion: boolean; auto: boolean; onDone: () => void }) {
  const [k, setK] = useState(0);
  const line = lines[k];
  const [shown, complete, reveal] = useTypewriter(line?.text ?? '', reducedMotion);
  const next = useCallback(() => {
    if (!complete) return reveal();
    if (k + 1 >= lines.length) onDone();
    else setK(k + 1);
  }, [complete, reveal, k, lines.length, onDone]);
  useEffect(() => {
    if (!line) onDone();
  }, [line, onDone]);
  useEffect(() => {
    if (!auto || !complete || !line) return;
    const t = window.setTimeout(next, autoDelay(line.text));
    return () => window.clearTimeout(t);
  }, [auto, complete, line, next]);
  const nextRef = useRef(next);
  nextRef.current = next;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) nextRef.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  if (!line) return null;
  const sp = SPEAKERS[line.who];
  return (
    <button
      className="panel flex w-full cursor-pointer items-start gap-3 p-3 text-left sm:gap-4 sm:p-4"
      onClick={next}
      aria-label={complete ? (k + 1 >= lines.length ? 'Continue' : 'Next line') : 'Show the whole line'}
    >
      {line.who !== 'narrator' && <Portrait who={line.who} stage={stage} size={60} />}
      <span className="min-w-0 grow">
        {sp.name && <span className="display block text-lg leading-tight" style={{ color: sp.side === 'raider' ? '#b8351f' : 'var(--color-ink)' }}>{sp.name}</span>}
        <span className={`block min-h-[3em] text-[17px] leading-snug sm:text-lg ${line.who === 'narrator' ? 'italic text-ink-2' : ''}`} aria-hidden>{shown}</span>
        <span className="sr-only" aria-live="polite">{sp.name ? `${sp.name}: ` : ''}{line.text}</span>
      </span>
      <ChevronRight size={26} strokeWidth={2.5} className={`mt-auto shrink-0 text-ink-3 ${complete ? '' : 'opacity-0'}`} aria-hidden />
    </button>
  );
}

// ------------------------------------------------------------------ scenes and talks

function SceneView({ step, stage, reducedMotion, onDone }: { step: Extract<StoryStep, { kind: 'scene' | 'talk' }>; stage: number; reducedMotion: boolean; onDone: () => void }) {
  const [shot, setShot] = useState(0);
  const [auto, setAuto] = useState(readAuto);
  const toggleAuto = () => {
    const v = !auto;
    setAuto(v);
    try {
      localStorage.setItem(AUTO_KEY, v ? '1' : '0');
    } catch {
      /* ignore */
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onDone();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onDone]);

  const scene = step.kind === 'scene' ? step.cutscene : null;
  useEffect(() => {
    // draw the pictures in order, the current one first
    if (scene) requestArt(scene.shots.slice(shot).map((x) => x.scene), true);
  }, [scene, shot]);
  const s = scene?.shots[shot];
  const lines = scene ? s?.lines ?? [] : step.kind === 'talk' ? step.lines : [];
  const nextShot = useCallback(() => {
    if (scene && shot + 1 < scene.shots.length) setShot(shot + 1);
    else onDone();
  }, [scene, shot, onDone]);

  const controls = (
    <div className="flex justify-end gap-2">
      <button className="chip lift on-scene flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 font-bold sm:px-4" onClick={toggleAuto} aria-pressed={auto} aria-label="Auto" title="Advance the dialogue on its own">
        {auto ? <PauseIcon size={17} strokeWidth={2.5} /> : <PlayIcon size={17} strokeWidth={2.5} />}<span className="hidden sm:inline">Auto</span>
      </button>
      <button className="chip lift on-scene flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 font-bold sm:px-4" onClick={onDone} aria-label="Skip" title="Skip (Esc)">
        <FastForward size={17} strokeWidth={2.5} /><span className="hidden sm:inline">Skip</span>
      </button>
    </div>
  );

  if (!scene) {
    // a talk: dialogue over the game, no frame
    return (
      <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-50 flex flex-col gap-2 p-3 sm:p-6" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }} role="dialog" aria-label="Story">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
          {controls}
          <Dialogue key={shot} lines={lines} stage={stage} reducedMotion={reducedMotion} auto={auto} onDone={onDone} />
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex flex-col" style={{ background: s?.scene.sky ?? '#2b190d' }} role="dialog" aria-modal="true" aria-label={scene.title}>
      <div className="flex items-center justify-between gap-2 p-3 sm:p-5" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
        <h2 className="display scene-text min-w-0 text-[22px] leading-tight sm:text-3xl">{scene.title}</h2>
        {controls}
      </div>
      <div className="flex min-h-0 grow items-center justify-center px-3 sm:px-6">
        {s && (
          <figure key={shot} className="float-in m-0 w-full max-w-3xl">
            <ShotPicture shot={s} />
            <figcaption className="sr-only">{s.alt}</figcaption>
          </figure>
        )}
      </div>
      <div className="mx-auto w-full max-w-2xl p-3 sm:p-6" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
        <p className="scene-text mb-2 text-center text-sm font-bold" aria-hidden>{shot + 1} of {scene.shots.length}</p>
        <Dialogue key={shot} lines={lines} stage={stage} reducedMotion={reducedMotion} auto={auto} onDone={nextShot} />
      </div>
    </div>
  );
}

/** The shot's picture in a wooden frame, at 16:9, fitting the space left by the title and the dialogue. */
function ShotPicture({ shot }: { shot: Shot }) {
  const url = useArt(shot.scene);
  return (
    <div className="panel mx-auto aspect-video max-h-[calc(100dvh-300px)] w-full overflow-hidden p-0" style={{ background: shot.scene.sky, borderRadius: 24 }}>
      {url && <img src={url} alt="" className="h-full w-full object-cover" draggable={false} />}
    </div>
  );
}

// ------------------------------------------------------------------ world card

function WorldCardView({ step, onDone }: { step: Extract<StoryStep, { kind: 'card' }>; reducedMotion: boolean; onDone: () => void }) {
  const world = WORLDS[step.world - 1];
  const villain = SPEAKERS[step.villain];
  const story = WORLD_STORY[step.world - 1];
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), []);
  return (
    <div className="scrim pointer-events-auto absolute inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={`World ${step.world}: ${world?.name ?? ''}`}>
      <div className="panel pop flex w-full max-w-md flex-col items-center gap-3 p-6 text-center">
        <WorldPicture world={step.world} villain={step.villain} />
        <p className="text-base font-bold text-ink-3">World {step.world}</p>
        <h2 className="-mt-2 text-[28px] leading-tight">{world?.name}</h2>
        <p className="text-lg leading-snug">{step.line}</p>
        {story && (
          <div className="well mt-1 flex items-center gap-3 rounded-2xl px-4 py-3 text-left">
            <Portrait who={step.villain} size={52} />
            <span>
              <span className="block text-sm font-bold text-ink-3">Villain of this land</span>
              <span className="display block text-lg leading-tight text-brick">{villain.name}</span>
            </span>
          </div>
        )}
        <button ref={btn} className="btn btn-primary mt-2 w-full text-xl" onClick={onDone}>Let's go!</button>
      </div>
    </div>
  );
}

function WorldPicture({ world, villain }: { world: number; villain: SpeakerId }) {
  const w = WORLDS[world - 1];
  const t = w ? THEMES[w.theme] : null;
  const d = worldCardArt(world, villain, t?.art.boardA ?? '#a6d85f', t?.art.skyTop ?? '#7fb0f0');
  const url = useArt(d);
  return (
    <div className="aspect-video w-full overflow-hidden rounded-[20px]" style={{ background: d.sky }}>
      {url && <img src={url} alt="" className="h-full w-full object-cover" draggable={false} />}
    </div>
  );
}
