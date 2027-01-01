import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Session } from '../state/session.ts';
import { DIRS } from '../game/board.ts';
import { MAX_HEALTH, objectiveProgress, objectiveText, powerActive } from '../game/engine.ts';
import { LEVELS } from '../game/levels.ts';
import type { Dir } from '../game/types.ts';
import { play } from '../audio/sfx.ts';
import { updateSettings, useApp, type FinishOutcome } from '../state/store.ts';
import { ITEM_BY_ID } from '../shared/catalog.ts';
import type { LevelResult } from '../game/engine.ts';
import { Coin, Toggle } from './common.tsx';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Flame, Heart, Magnet, Pause, RotateCw, Shield, Skull, Snail, Star, Timer, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** Screen direction -> world direction, given the camera's quarter turns. */
export function toWorld(screen: Dir, view: number): Dir {
  const i = DIRS.indexOf(screen);
  return DIRS[(((i - view) % 4) + 4) % 4] as Dir;
}

export function useGameInput(session: Session | null, view: number, onPause: () => void): void {
  useEffect(() => {
    if (!session) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key;
      if (k === 'Escape' || k === 'p' || k === 'P') {
        onPause();
        return;
      }
      if (k === 'a' || k === 'A') return session.turn('left');
      if (k === 'd' || k === 'D') return session.turn('right');
      if (k === 'q' || k === 'Q') return updateSettings({ view: (view + 3) % 4 });
      if (k === 'e' || k === 'E') return updateSettings({ view: (view + 1) % 4 });
      const map: Record<string, Dir> = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', w: 'UP', W: 'UP', s: 'DOWN', S: 'DOWN' };
      const d = map[k];
      if (d) {
        e.preventDefault();
        session.input(toWorld(d, view));
      }
    };
    const onHide = () => {
      if (document.hidden) onPause();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [session, view, onPause]);
}

function SwipeLayer({ session, view }: { session: Session; view: number }) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const fire = (dx: number, dy: number) => {
    const d: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : dy > 0 ? 'DOWN' : 'UP';
    session.input(toWorld(d, view));
  };
  return (
    <div
      className="absolute inset-0 touch-none"
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s || s.id !== e.pointerId) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.hypot(dx, dy) > 26) {
          fire(dx, dy);
          start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
        }
      }}
      onPointerUp={() => (start.current = null)}
      onPointerCancel={() => (start.current = null)}
    />
  );
}

function DPad({ session, view }: { session: Session; view: number }) {
  const btn = (d: Dir, label: React.ReactNode, cls: string) => (
    <button
      aria-label={`Move ${d.toLowerCase()}`}
      className={`chip absolute grid h-16 w-16 place-items-center rounded-[18px] opacity-90 transition-transform duration-75 active:translate-y-0.5 active:bg-leaf ${cls}`}
      onPointerDown={(e) => {
        e.preventDefault();
        session.input(toWorld(d, view));
      }}
    >
      {label}
    </button>
  );
  return (
    <div className="pointer-events-auto absolute bottom-4 right-4 h-52 w-52 select-none" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
      {btn('UP', <ChevronUp size={30} strokeWidth={2.5} />, 'left-18 top-0')}
      {btn('LEFT', <ChevronLeft size={30} strokeWidth={2.5} />, 'left-0 top-18')}
      {btn('RIGHT', <ChevronRight size={30} strokeWidth={2.5} />, 'right-0 top-18')}
      {btn('DOWN', <ChevronDown size={30} strokeWidth={2.5} />, 'left-18 bottom-0')}
    </div>
  );
}

const POWER_UI: Record<string, { icon: LucideIcon; color: string }> = {
  speed: { icon: Zap, color: '#ffc43d' }, magnet: { icon: Magnet, color: '#f08a78' }, slow: { icon: Snail, color: '#6fd3c0' }, rage: { icon: Flame, color: '#ff8a3c' },
};

export function Hud({ session, onPause }: { session: Session; onPause: () => void }) {
  useSyncExternalStore(session.subscribe, session.getVersion);
  const { settings } = useApp();
  const s = session.state;
  const level = session.level;
  const prog = objectiveProgress(s);
  const comboLeft = Math.max(0, s.comboUntil - s.time);
  const timeLeft = level.timeLimit ? Math.max(0, level.timeLimit - Math.floor(s.time / 1000)) : null;
  const powers = (['speed', 'magnet', 'slow', 'rage'] as const).filter((p) => powerActive(s, p));
  const [tipOpen, setTipOpen] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setTipOpen(false), 5500);
    return () => window.clearTimeout(t);
  }, [session]);
  const count = Math.ceil(session.countdown / 1000);
  const boss = s.enemies.find((e) => e.kind === 'boss');

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col p-2 sm:p-5" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}>
      <div className="flex items-start justify-between gap-2">
        <div className="chip min-w-0 rounded-[18px] px-4 py-1.5">
          <p className="display max-w-[36vw] truncate text-base leading-tight sm:text-lg">{level.name}</p>
          <p className="text-sm leading-tight font-bold text-ink-3">Level {level.world}-{level.index}</p>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="chip flex h-12 items-center gap-3 rounded-full px-4">
            <span className="flex gap-0.5" role="img" aria-label={`${s.health} hearts`}>
              {Array.from({ length: MAX_HEALTH }, (_, i) => (
                <Heart key={i} size={21} strokeWidth={2.25} color={i < s.health ? '#8f2413' : '#cfb488'} fill={i < s.health ? '#e44d33' : '#eddcb8'} />
              ))}
              {s.power.shield && <Shield size={21} strokeWidth={2.25} color="#1f6da3" fill="#4aa8e8" aria-label="Shield" />}
            </span>
            <span aria-hidden className="h-5 w-0.5 rounded bg-line" />
            <span className="num min-w-6 text-right text-xl" aria-label={`Score ${s.score}`}>{s.score.toLocaleString()}</span>
          </div>
          <button className="chip lift on-scene hidden h-12 w-12 cursor-pointer place-items-center rounded-full sm:grid" onClick={() => updateSettings({ view: (settings.view + 1) % 4 })} aria-label="Rotate camera" title="Rotate camera (Q/E)"><RotateCw size={21} strokeWidth={2.5} /></button>
          <button className="chip lift on-scene grid h-12 w-12 cursor-pointer place-items-center rounded-full" onClick={onPause} aria-label="Pause" title="Pause (Esc)"><Pause size={21} fill="currentColor" strokeWidth={0} /></button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-col items-center gap-2 sm:-mt-12">
        <div className="chip w-[250px] rounded-[18px] px-4 pt-1.5 pb-2.5 sm:w-[300px]">
          <div className="flex items-baseline justify-between gap-3">
            <span className="display truncate text-base">{objectiveText(level)}</span>
            <span className="num shrink-0 text-base text-ink-2">{prog.done} of {prog.total}</span>
          </div>
          {boss ? (
            <div className="mt-1 flex gap-1" role="img" aria-label={`Boss health ${s.bossHp}`}>
              {Array.from({ length: level.boss?.hp ?? 0 }, (_, i) => <span key={i} className={`h-3 grow rounded-full ${i < s.bossHp ? 'bg-[#e44d33]' : 'bg-line'}`} />)}
            </div>
          ) : (
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-line">
              <div className="h-full origin-left rounded-full bg-leaf transition-transform duration-300" style={{ transform: `scaleX(${Math.min(1, prog.done / Math.max(1, prog.total))})` }} />
            </div>
          )}
        </div>
        {(timeLeft !== null || powers.length > 0) && (
          <div className="flex gap-2">
            {timeLeft !== null && <span className={`chip num flex h-9 items-center gap-1.5 rounded-full px-3.5 text-lg ${timeLeft <= 10 ? 'text-brick' : ''}`}><Timer size={18} strokeWidth={2.5} />{timeLeft}s</span>}
            {powers.map((p) => {
              const P = POWER_UI[p]!;
              return <span key={p} className="num flex h-9 items-center gap-1.5 rounded-full px-3.5 text-lg text-ink shadow-[0_3px_0_rgba(59,36,21,0.45)]" style={{ background: P.color }}><P.icon size={18} strokeWidth={2.5} />{Math.ceil((s.power[p] - s.time) / 1000)}s</span>;
            })}
          </div>
        )}
        {s.combo > 1 && comboLeft > 0 && (
          <div key={s.combo} className="pop text-center">
            <span className="display scene-text text-[34px] leading-none">{s.combo}x combo</span>
            <div className="mx-auto mt-1.5 h-2.5 w-28 overflow-hidden rounded-full bg-ink p-0.5"><div className="h-full origin-left rounded-full bg-honey" style={{ transform: `scaleX(${comboLeft / 4000})` }} /></div>
          </div>
        )}
        {session.banner && session.banner.until > performance.now() && <p className="pop display scene-text text-[30px] leading-tight">{session.banner.text}</p>}
      </div>

      {session.countdown > 0 && (
        <div className="absolute inset-x-0 top-[24%] flex justify-center">
          <div key={count} className="count-anim display scene-text text-[120px] leading-none">{count}</div>
        </div>
      )}

      {(tipOpen || session.countdown > 0) && (
        <p className={`chip mt-auto max-w-[92vw] self-center rounded-[18px] px-5 py-2.5 text-center text-base font-bold ${settings.dpad ? 'mb-60' : 'mb-4 sm:mb-2'}`}>
          {level.tip ?? 'Steer with the arrow keys, WASD or a swipe. Knights hurt you.'}
        </p>
      )}
    </div>
  );
}

export function PlayControls({ session, view, dpad }: { session: Session; view: number; dpad: boolean }) {
  return (
    <>
      <div className="pointer-events-auto absolute inset-0">
        <SwipeLayer session={session} view={view} />
      </div>
      {dpad && <DPad session={session} view={view} />}
    </>
  );
}

export function PauseMenu({ onResume, onRestart, onQuit }: { onResume: () => void; onRestart: () => void; onQuit: () => void }) {
  const { settings } = useApp();
  return (
    <div className="scrim pointer-events-auto absolute inset-0 grid place-items-center p-4">
      <div className="panel float-in w-full max-w-[360px] p-6" role="dialog" aria-label="Paused">
        <h2 className="text-center text-[34px] leading-none">Paused</h2>
        <div className="mt-6 grid gap-3">
          <button className="btn btn-primary min-h-[58px] text-xl" onClick={onResume} autoFocus>Resume</button>
          <div className="grid grid-cols-2 gap-3">
            <button className="btn text-base" onClick={onRestart}>Restart</button>
            <button className="btn text-base" onClick={onQuit}>Quit level</button>
          </div>
        </div>
        <div className="mt-6 border-t-2 border-line pt-2">
          <Toggle label="Sound" on={settings.sfx} onChange={() => updateSettings({ sfx: !settings.sfx })} />
          <Toggle label="Music" on={settings.music} onChange={() => updateSettings({ music: !settings.music })} />
          <Toggle label="On-screen arrows" on={settings.dpad} onChange={() => updateSettings({ dpad: !settings.dpad })} />
        </div>
      </div>
    </div>
  );
}

export function ResultScreen({ result, cause, outcome, onNext, onRetry, onLevels }: {
  result: LevelResult; cause: string; outcome: FinishOutcome | null; onNext: (() => void) | null; onRetry: () => void; onLevels: () => void;
}) {
  const level = LEVELS[result.levelId - 1];
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!result.won) return;
    let i = 0;
    const t = window.setInterval(() => {
      i++;
      setShown(i);
      if (i <= result.stars) play('coin');
      if (i >= result.stars) window.clearInterval(t);
    }, 380);
    return () => window.clearInterval(t);
  }, [result]);
  const next = useCallback(() => onNext?.(), [onNext]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') (result.won && onNext ? next : onRetry)();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, next, onNext, onRetry]);
  if (!level) return null;
  const unlocked = outcome?.unlocked.map((id) => ITEM_BY_ID.get(id)?.name).filter(Boolean) ?? [];
  const nextStar = level.stars.find((t) => result.score < t);
  const row = (label: string, value: React.ReactNode, strong = false) => (
    <div className="flex items-baseline justify-between py-2">
      <dt className="text-base font-bold text-ink-2">{label}</dt>
      <dd className={`num ${strong ? 'text-[28px] leading-none' : 'text-xl'}`}>{value}</dd>
    </div>
  );
  return (
    <div className="scrim scroll-area pointer-events-auto absolute inset-0 grid place-items-center p-4">
      <div className="panel float-in relative mt-12 w-full max-w-[380px] px-6 pt-14 pb-6" role="dialog" aria-label={result.won ? 'Level clear' : 'Game over'}>
        {/* the medal sits on the frame */}
        <div className="absolute inset-x-0 -top-12 flex items-end justify-center" aria-hidden={!result.won}>
          {result.won ? [0, 1, 2].map((i) => {
            const on = i < Math.min(shown, result.stars);
            return (
              <span key={`${i}-${on}`} className={on ? 'pop' : ''}>
                <Star size={i === 1 ? 108 : 82} strokeWidth={1.5} color={on ? '#8a5208' : '#5c361a'} fill={on ? '#ffc43d' : '#b98a52'} className={i === 1 ? '-mx-2' : ''} />
              </span>
            );
          }) : (
            <span className="grid h-[92px] w-[92px] place-items-center rounded-[26px] bg-[#e44d33] text-paper shadow-[inset_0_-7px_0_rgba(0,0,0,0.2),inset_0_3px_0_rgba(255,255,255,0.3),0_0_0_5px_#5c361a]"><Skull size={52} strokeWidth={2.25} /></span>
          )}
        </div>
        <h2 className="text-center text-[36px] leading-none">{result.won ? (level.boss_level ? 'Boss defeated' : 'Level clear') : 'Game over'}</h2>
        <p className="mt-2 text-center text-lg font-bold text-ink-2">{result.won ? level.name : cause}</p>
        <dl className="mt-5 divide-y-2 divide-line border-y-2 border-line">
          {row('Score', result.score.toLocaleString(), true)}
          {row('Time', `${(result.timeMs / 1000).toFixed(1)}s`)}
          {outcome && outcome.coins > 0 && row('Coins earned', <Coin n={outcome.coins} />)}
        </dl>
        <div className="mt-3 space-y-1 text-center text-[15px] font-bold text-ink-2 empty:hidden">
          {outcome?.newBest && result.won && <p>New best score.</p>}
          {result.won && nextStar !== undefined && <p>Score {nextStar.toLocaleString()} for the next star.</p>}
          {unlocked.length > 0 && <p className="text-leaf-deep">Unlocked {unlocked.join(', ')}.</p>}
          {outcome?.rejected && <p className="text-brick">Not saved online: {outcome.rejected}</p>}
        </div>
        <div className="mt-5 grid gap-3">
          {result.won && onNext && <button className="btn btn-primary min-h-[58px] text-xl" onClick={next} autoFocus>Next level</button>}
          <div className={result.won ? 'grid grid-cols-2 gap-3' : 'grid gap-3'}>
            <button className={`btn text-base ${result.won ? '' : 'btn-primary min-h-[58px] text-xl'}`} onClick={onRetry} autoFocus={!result.won}>{result.won ? 'Play again' : 'Try again'}</button>
            <button className="btn text-base" onClick={onLevels}>All levels</button>
          </div>
        </div>
      </div>
    </div>
  );
}
