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
import { Coin, Stars } from './common.tsx';
import { Heart, Pause, RotateCw, Shield, Timer } from 'lucide-react';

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
  const btn = (d: Dir, label: string, cls: string) => (
    <button
      aria-label={`Move ${d.toLowerCase()}`}
      className={`absolute grid h-16 w-16 place-items-center rounded-2xl border border-white/15 bg-black/45 text-2xl text-white active:bg-emerald-500/60 ${cls}`}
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
      {btn('UP', '▲', 'left-18 top-0')}
      {btn('LEFT', '◀', 'left-0 top-18')}
      {btn('RIGHT', '▶', 'right-0 top-18')}
      {btn('DOWN', '▼', 'left-18 bottom-0')}
    </div>
  );
}

const POWER_UI: Record<string, { icon: string; color: string }> = {
  speed: { icon: '⚡', color: '#fde047' }, magnet: { icon: '🧲', color: '#f87171' }, slow: { icon: '🐌', color: '#c084fc' }, rage: { icon: '🔥', color: '#f97316' },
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
    <div className="pointer-events-none absolute inset-0 flex flex-col p-2 sm:p-4" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}>
      <div className="flex items-start justify-between gap-2">
        <div className="chip min-w-0 rounded-2xl px-3 py-1.5">
          <p className="num text-[11px] font-semibold tracking-wider text-emerald-300">WORLD {level.world} · {level.index}</p>
          <p className="display max-w-[34vw] truncate text-sm font-semibold sm:max-w-[40vw] sm:text-base">{level.name}</p>
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="chip flex items-center gap-0.5 rounded-full px-2 py-2" aria-label={`${s.health} hearts`}>
            {Array.from({ length: MAX_HEALTH }, (_, i) => (
              <Heart key={i} size={18} strokeWidth={2} className={i < s.health ? 'text-rose-400' : 'text-white/25'} fill={i < s.health ? 'currentColor' : 'none'} />
            ))}
            {s.power.shield && <Shield size={18} className="text-sky-300" fill="currentColor" strokeWidth={1.5} />}
          </div>
          <div className="chip rounded-full px-3 py-1 text-right">
            <p className="num text-lg font-semibold leading-tight sm:text-xl">{s.score.toLocaleString()}</p>
          </div>
          <button className="btn btn-ghost hidden h-10 w-10 rounded-full sm:inline-flex" onClick={() => updateSettings({ view: (settings.view + 1) % 4 })} aria-label="Rotate camera" title="Rotate camera (Q/E)"><RotateCw size={18} /></button>
          <button className="btn btn-ghost h-10 w-10 rounded-full" onClick={onPause} aria-label="Pause" title="Pause (Esc)"><Pause size={18} fill="currentColor" strokeWidth={0} /></button>
        </div>
      </div>

      <div className="mt-2 self-center text-center">
        <div className="chip inline-flex items-center gap-3 rounded-full px-4 py-1.5 text-sm">
          <span className="display font-semibold">{objectiveText(level)}</span>
          <span className="num font-semibold text-emerald-300">{prog.done}/{prog.total}</span>
          {timeLeft !== null && <span className={`num flex items-center gap-1 font-semibold ${timeLeft <= 10 ? 'text-red-400' : 'text-sky-300'}`}><Timer size={14} />{timeLeft}s</span>}
        </div>
        <div className="mx-auto mt-1.5 h-2 w-56 overflow-hidden rounded-full border border-white/10 bg-black/50 sm:w-80">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-300 transition-all duration-300" style={{ width: `${Math.min(100, (prog.done / Math.max(1, prog.total)) * 100)}%` }} />
        </div>
        {boss && (
          <div className="mx-auto mt-2 w-56 sm:w-80">
            <p className="pixel-font text-[9px] text-red-300">{level.boss?.name.replace(/^the /, '').toUpperCase()}</p>
            <div className="mt-1 flex gap-1">
              {Array.from({ length: level.boss?.hp ?? 0 }, (_, i) => (
                <div key={i} className={`h-2 grow rounded-full ${i < s.bossHp ? 'bg-red-500' : 'bg-white/15'}`} />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-col items-center gap-1">
        {s.combo > 1 && comboLeft > 0 && (
          <div key={s.combo} className="pop pixel-font text-sm text-pink-300 drop-shadow sm:text-base">
            COMBO x{s.combo}
            <div className="mx-auto mt-1 h-1 w-24 overflow-hidden rounded bg-white/15">
              <div className="h-full bg-pink-400" style={{ width: `${(comboLeft / 4000) * 100}%` }} />
            </div>
          </div>
        )}
        <div className="flex gap-2">
          {powers.map((p) => (
            <div key={p} className="panel flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold" style={{ color: POWER_UI[p]?.color }}>
              {POWER_UI[p]?.icon} {Math.ceil((s.power[p] - s.time) / 1000)}s
            </div>
          ))}
        </div>
        {session.banner && session.banner.until > performance.now() && (
          <div className="pop pixel-font rounded-xl bg-black/50 px-4 py-2 text-xs text-amber-200">{session.banner.text}</div>
        )}
      </div>

      {session.countdown > 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-[22%] flex justify-center">
          <div key={count} className="count-anim num text-8xl font-bold text-white drop-shadow-[0_5px_0_rgba(0,0,0,0.45)]">{count}</div>
        </div>
      )}

      {(tipOpen || session.countdown > 0) && (
        <div className="mt-auto mb-24 self-center px-2 text-center sm:mb-6">
          <div className="chip rounded-2xl px-4 py-2 text-xs text-slate-200 sm:text-sm">
            {level.tip ? <span className="font-semibold text-amber-100">{level.tip}</span> : (
              <span>
                <b className="text-white">Arrows/WASD</b> or <b className="text-white">swipe</b> to move · Avoid the <b className="text-red-300">hunters!</b>
              </span>
            )}
          </div>
        </div>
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
  const toggle = (label: string, on: boolean, fn: () => void) => (
    <button className="btn btn-ghost justify-between px-4 py-2 text-sm" onClick={fn} role="switch" aria-checked={on}>
      <span>{label}</span>
      <span className={on ? 'text-emerald-300' : 'text-slate-500'}>{on ? 'ON' : 'OFF'}</span>
    </button>
  );
  return (
    <div className="pointer-events-auto absolute inset-0 grid place-items-center bg-black/40 p-4">
      <div className="panel float-in w-full max-w-xs rounded-3xl p-6 text-center">
        <h2 className="pixel-font mb-5 text-2xl">PAUSED</h2>
        <div className="flex flex-col gap-2">
          <button className="btn btn-primary py-3 text-lg" onClick={onResume} autoFocus>▶ Resume</button>
          <button className="btn btn-ghost py-2" onClick={onRestart}>↻ Restart</button>
          {toggle('Sound', settings.sfx, () => updateSettings({ sfx: !settings.sfx }))}
          {toggle('Music', settings.music, () => updateSettings({ music: !settings.music }))}
          {toggle('On-screen pad', settings.dpad, () => updateSettings({ dpad: !settings.dpad }))}
          <button className="btn py-2 text-sm text-slate-300 underline underline-offset-4" onClick={onQuit}>Quit to levels</button>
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
  return (
    <div className="pointer-events-auto absolute inset-0 grid place-items-center bg-black/40 p-4">
      <div className={`panel float-in w-full max-w-sm rounded-3xl p-6 text-center ${result.won ? 'border-emerald-400/40' : 'border-red-500/30'}`}>
        <div className="mb-2 text-6xl">{result.won ? (level.boss_level ? '👑' : '🏆') : '☠️'}</div>
        <h2 className={`pixel-font mb-1 text-xl sm:text-2xl ${result.won ? 'text-emerald-400' : 'text-white'}`}>{result.won ? (level.boss_level ? 'BOSS DEFEATED!' : 'LEVEL CLEAR!') : 'GAME OVER'}</h2>
        <p className="mb-3 text-sm text-slate-300">{result.won ? `${level.icon} ${level.name}` : cause}</p>
        {result.won && (
          <div className="mb-3 text-5xl">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < Math.min(shown, result.stars) ? 'pop inline-block text-yellow-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.8)]' : 'inline-block text-white/15'}>★</span>
            ))}
          </div>
        )}
        <div className="mb-3 flex justify-center gap-6">
          <div>
            <p className="text-[10px] uppercase text-slate-400">Score</p>
            <p className="font-mono text-2xl font-bold text-emerald-300">{result.score.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-slate-400">Time</p>
            <p className="font-mono text-2xl font-bold">{(result.timeMs / 1000).toFixed(1)}s</p>
          </div>
        </div>
        {result.won && (
          <p className="mb-2 text-xs text-slate-400">
            <span className={result.score >= level.stars[0] ? 'text-yellow-300' : ''}>★★ {level.stars[0].toLocaleString()}</span> · <span className={result.score >= level.stars[1] ? 'text-yellow-300' : ''}>★★★ {level.stars[1].toLocaleString()}</span>
          </p>
        )}
        {outcome && outcome.coins > 0 && (
          <p className="pop mb-2 text-lg">+<Coin n={outcome.coins} /></p>
        )}
        {outcome?.newBest && result.won && <p className="mb-2 text-sm font-bold text-pink-300">New best score!</p>}
        {unlocked.length > 0 && <p className="mb-2 text-sm font-bold text-amber-300">Unlocked: {unlocked.join(', ')}</p>}
        {outcome?.rejected && <p className="mb-2 text-xs text-red-300">Cloud: {outcome.rejected}</p>}
        <div className="mt-3 flex flex-col gap-2">
          {result.won && onNext && <button className="btn btn-primary py-3 text-lg" onClick={next} autoFocus>▶ Next level</button>}
          <button className={`btn py-3 ${result.won ? 'btn-ghost' : 'bg-white text-red-900'}`} onClick={onRetry} autoFocus={!result.won}>↻ {result.won ? 'Replay' : 'Try again'}</button>
          <button className="btn py-2 text-sm text-slate-300 underline underline-offset-4" onClick={onLevels}>Level select</button>
        </div>
      </div>
    </div>
  );
}

export { Stars };
