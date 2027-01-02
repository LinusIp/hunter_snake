import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Session } from '../state/session.ts';
import { CAMERA_MODES, dragOrbit, nextCamera, orbit, steering, zoomOrbit, type CameraMode } from '../render/cameras.ts';
import { MAX_HEALTH, POWER_MS, objectiveProgress, objectiveText, powerActive } from '../game/engine.ts';
import { findLevel, isChallenge } from '../game/challenge.ts';
import { featOf } from '../game/feats.ts';
import { EVENT_GOAL, eventAt } from '../shared/events.ts';
import { FEAT_COINS } from '../shared/progress.ts';
import type { Dir } from '../game/types.ts';
import { play } from '../audio/sfx.ts';
import { updateSettings, useApp, type FinishOutcome } from '../state/store.ts';
import { ITEM_BY_ID, type SkinItem } from '../shared/catalog.ts';
import { Radar } from './Radar.tsx';
import { digitOf, isLetter, moveOf, turnOf } from './keys.ts';
import type { LevelResult } from '../game/engine.ts';
import { Burst, CountUp, Toggle, WorldEmblem } from './common.tsx';
import { GameIcon, POWER_ICON, POWER_NAME } from './icons.tsx';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Home, LayoutGrid, Trophy, Pause, Play, RotateCcw, Target, Video } from 'lucide-react';

/** Left on the screen is the snake's own left, or a side of the board, depending on the camera. */
function steer(session: Session, d: Dir, camera: CameraMode): void {
  const s = steering(camera, d);
  if (!s) return;
  if ('turn' in s) session.turn(s.turn);
  else session.input(s.dir);
}

export function useGameInput(session: Session | null, camera: CameraMode, onPause: () => void): void {
  useEffect(() => {
    if (!session) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' || isLetter(e, 'p')) {
        onPause();
        return;
      }
      const t = turnOf(e);
      if (t) {
        e.preventDefault();
        return session.turn(t);
      }
      const d = moveOf(e);
      if (!d && isLetter(e, 'c')) return updateSettings({ camera: nextCamera(camera) });
      const pick = CAMERA_MODES[digitOf(e) - 1];
      if (pick) return updateSettings({ camera: pick });
      if (camera === 'free' && e.code === 'KeyQ') return void (orbit.yaw += Math.PI / 2);
      if (camera === 'free' && e.code === 'KeyE') return void (orbit.yaw -= Math.PI / 2);
      if (d) {
        e.preventDefault();
        steer(session, d, camera);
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
  }, [session, camera, onPause]);
}

/**
 * Swipes steer. With the free camera the mouse turns the view (right button as well as left), the wheel zooms, and
 * on a touch screen two fingers turn and pinch it.
 */
function SwipeLayer({ session, camera }: { session: Session; camera: CameraMode }) {
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ x: number; y: number; id: number; last?: Dir } | null>(null);
  const gap = useRef(0);
  const free = camera === 'free';
  const lift = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId);
    start.current = null;
    gap.current = 0;
  };
  return (
    <div
      className={`absolute inset-0 touch-none ${free ? 'cursor-grab active:cursor-grabbing' : ''}`}
      onContextMenu={(e) => e.preventDefault()}
      onWheel={(e) => free && zoomOrbit(Math.exp(e.deltaY * 0.0012))}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        gap.current = 0;
        start.current = fingers.current.size === 1 && !(free && e.pointerType === 'mouse') ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
      }}
      onPointerMove={(e) => {
        const was = fingers.current.get(e.pointerId);
        if (!was) return;
        const now = { x: e.clientX, y: e.clientY };
        fingers.current.set(e.pointerId, now);
        const two = fingers.current.size === 2;
        if (free && (e.pointerType === 'mouse' || two)) {
          const share = two ? 0.5 : 1;
          dragOrbit((now.x - was.x) * share, (now.y - was.y) * share);
          if (two) {
            const [a, b] = [...fingers.current.values()] as [typeof now, typeof now];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (gap.current > 0 && d > 0) zoomOrbit(gap.current / d);
            gap.current = d;
          }
          return;
        }
        const s = start.current;
        if (!s || s.id !== e.pointerId) return;
        const dx = now.x - s.x, dy = now.y - s.y;
        if (Math.hypot(dx, dy) > 26) {
          const d: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : dy > 0 ? 'DOWN' : 'UP';
          const means = steering(camera, d) !== null;
          // one stroke, one turn, however long it is; the finger has to change course to steer again
          if (means && d !== s.last) steer(session, d, camera);
          start.current = { ...now, id: e.pointerId, last: means ? d : s.last };
        }
      }}
      onPointerUp={lift}
      onPointerCancel={lift}
    />
  );
}

function DPad({ session, camera }: { session: Session; camera: CameraMode }) {
  const btn = (d: Dir, label: React.ReactNode, cls: string) => (
    <button
      aria-label={`Move ${d.toLowerCase()}`}
      className={`btn absolute h-16 w-16 rounded-[20px] p-0 opacity-95 active:[--base:var(--color-leaf)] active:[--top:#8ee070] ${cls}`}
      onPointerDown={(e) => {
        e.preventDefault();
        steer(session, d, camera);
      }}
    >
      {label}
    </button>
  );
  return (
    <div className="pointer-events-auto absolute right-4 bottom-4 h-52 w-52 select-none rounded-full bg-[#2b190d]/25" style={{ marginBottom: 'env(safe-area-inset-bottom)' }} role="group" aria-label="Arrows">
      {btn('UP', <ChevronUp size={30} strokeWidth={2.5} />, 'left-18 top-0')}
      {btn('LEFT', <ChevronLeft size={30} strokeWidth={2.5} />, 'left-0 top-18')}
      {btn('RIGHT', <ChevronRight size={30} strokeWidth={2.5} />, 'right-0 top-18')}
      {btn('DOWN', <ChevronDown size={30} strokeWidth={2.5} />, 'left-18 bottom-0')}
    </div>
  );
}

/** Two thumbs, two turns. */
function TurnPads({ session }: { session: Session }) {
  const pad = (t: 'left' | 'right') => (
    <button
      aria-label={`Turn ${t}`}
      className="btn pointer-events-auto h-20 w-20 rounded-[26px] p-0 opacity-95 active:[--base:var(--color-leaf)] active:[--top:#8ee070] short:h-16 short:w-16"
      onPointerDown={(e) => {
        e.preventDefault();
        session.turn(t);
      }}
    >
      {t === 'left' ? <ChevronLeft size={38} strokeWidth={2.75} /> : <ChevronRight size={38} strokeWidth={2.75} />}
    </button>
  );
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-5 flex justify-between select-none" style={{ marginBottom: 'env(safe-area-inset-bottom)' }} role="group" aria-label="Turn">
      {pad('left')}
      {pad('right')}
    </div>
  );
}

const POWER_UI: Record<string, { color: string }> = { speed: { color: '#ffc43d' }, magnet: { color: '#f08a78' }, slow: { color: '#6fd3c0' }, rage: { color: '#ff8a3c' } };

export function Hud({ session, skin, onPause }: { session: Session; skin: SkinItem; onPause: () => void }) {
  useSyncExternalStore(session.subscribe, session.getVersion);
  const { settings } = useApp();
  const s = session.state;
  const level = session.level;
  const own = settings.camera === 'chase' || settings.camera === 'turn'; // left and right are the snake's own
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
        <div className="chip flex min-w-0 items-center gap-2 rounded-[18px] py-1.5 pr-4 pl-1.5">
          <WorldEmblem world={level.world} size={36} />
          <div className="min-w-0">
            <p className="display max-w-[30vw] truncate text-base leading-tight sm:max-w-[36vw] sm:text-lg short:max-w-[22vw] short:text-base">{level.name}</p>
            <p className="num text-sm leading-tight text-ink-3">{isChallenge(level.id) ? 'Daily' : `${level.world}-${level.index}`}</p>
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="chip flex h-12 items-center gap-2.5 rounded-full pr-4 pl-2.5">
            <span className="flex -space-x-0.5" role="img" aria-label={`${s.health} of ${MAX_HEALTH} hearts${s.power.shield ? ', shielded' : ''}`}>
              {Array.from({ length: MAX_HEALTH }, (_, i) => <span key={`${i}-${i < s.health}`} className={i === s.health ? 'pop' : ''}><GameIcon name={i < s.health ? 'heart' : 'heart-empty'} size={26} /></span>)}
              {s.power.shield && <GameIcon name="shield" size={26} />}
            </span>
            <span aria-hidden className="h-6 w-0.5 rounded bg-line" />
            <span className="num min-w-8 text-right text-[22px] leading-none" aria-label={`Score ${s.score}`}>{s.score.toLocaleString()}</span>
          </div>
          <button className="btn on-scene hidden h-12 w-12 rounded-full p-0 sm:inline-flex" onClick={() => updateSettings({ camera: nextCamera(settings.camera) })} aria-label={`Camera: ${CAMERA_NAME[settings.camera]}. Change camera`} title="Change camera (C, or 1 to 4)"><Video size={22} strokeWidth={2.75} /></button>
          <button className="btn on-scene h-12 w-12 rounded-full p-0" onClick={onPause} aria-label="Pause" title="Pause (Esc)"><Pause size={22} fill="currentColor" strokeWidth={0} /></button>
        </div>
      </div>

      {settings.camera === 'chase' && <div className="absolute top-[132px] left-2 sm:top-[84px] sm:left-5 short:top-[62px]"><Radar session={session} head={skin.head} body={skin.body} /></div>}

      <div className="mt-2.5 flex flex-col items-center gap-2 sm:-mt-12 short:mt-1.5 short:gap-1 short:min-[700px]:-mt-12">
        <div className="chip w-[260px] rounded-[18px] px-3.5 pt-1.5 pb-2.5 sm:w-[320px] short:w-[230px] short:pt-1 short:pb-1.5 short:max-[699px]:py-1">
          <div className="flex items-center justify-between gap-3">
            <span className="display flex min-w-0 items-center gap-1.5 truncate text-base"><Target size={17} strokeWidth={2.75} className="shrink-0 text-brick" />{objectiveText(level)}</span>
            <span className="num shrink-0 text-base text-ink-2">{prog.done}/{prog.total}</span>
          </div>
          {boss ? (
            <div className="mt-1.5 flex gap-1 short:max-[699px]:mt-1" role="img" aria-label={`Boss health ${s.bossHp}`}>
              {Array.from({ length: level.boss?.hp ?? 0 }, (_, i) => <span key={i} className="h-3.5 grow rounded-full" style={{ background: i < s.bossHp ? 'linear-gradient(#ff8a72, #e44d33 60%)' : '#e2cda3', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.15)' }} />)}
            </div>
          ) : (
            <div className="well mt-1.5 h-3.5 overflow-hidden rounded-full short:max-[699px]:hidden">
              <div className="h-full origin-left rounded-full transition-transform duration-300" style={{ background: 'linear-gradient(#9be27f, #62c24a 60%)', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.15)', transform: `scaleX(${Math.min(1, prog.done / Math.max(1, prog.total))})` }} />
            </div>
          )}
        </div>
        {(timeLeft !== null || powers.length > 0) && (
          <div className="flex gap-2">
            {timeLeft !== null && <span className={`chip num flex h-10 items-center gap-1.5 rounded-full pr-3.5 pl-1.5 text-lg ${timeLeft <= 10 ? 'text-brick' : ''}`}><GameIcon name="clock" size={28} />{timeLeft}s</span>}
            {powers.map((p) => {
              const left = Math.max(0, s.power[p] - s.time);
              return (
                <span key={p} className="chip num flex h-10 items-center gap-1 rounded-full pr-3 pl-1 text-lg" aria-label={`${POWER_NAME[p]}, ${Math.ceil(left / 1000)} seconds`}>
                  <span className="relative grid place-items-center">
                    <svg viewBox="0 0 36 36" className="absolute h-9 w-9 -rotate-90" aria-hidden><circle cx="18" cy="18" r="16" fill="none" stroke={POWER_UI[p]!.color} strokeWidth="3" strokeDasharray={`${Math.min(1, left / POWER_MS[p]) * 100.5} 100.5`} strokeLinecap="round" /></svg>
                    <GameIcon name={POWER_ICON[p]!} size={28} />
                  </span>
                  {Math.ceil(left / 1000)}s
                </span>
              );
            })}
          </div>
        )}
        {s.combo > 1 && comboLeft > 0 && (
          <div key={s.combo} className="pop text-center">
            <span className="display scene-text text-[38px] leading-none" style={{ color: '#ffd867' }}>{s.combo}x combo</span>
            <div className="mx-auto mt-1.5 h-3 w-28 overflow-hidden rounded-full bg-[#2b190d] p-0.5"><div className="h-full origin-left rounded-full bg-honey" style={{ transform: `scaleX(${comboLeft / 4000})` }} /></div>
          </div>
        )}
        {session.banner && session.banner.until > performance.now() && <p className="pop display scene-text text-[32px] leading-tight">{session.banner.text}</p>}
      </div>

      {session.countdown <= 0 && s.time < 650 && s.status === 'playing' && (
        <div className="absolute inset-x-0 top-[24%] flex justify-center">
          <div className="pop display scene-text text-[110px] leading-none" style={{ color: '#9be27f' }}>Go!</div>
        </div>
      )}
      {session.countdown > 0 && (
        <div className="absolute inset-x-0 top-[24%] flex justify-center">
          <div key={count} className="count-anim display scene-text text-[128px] leading-none" style={{ color: count === 1 ? '#9be27f' : count === 2 ? '#ffd867' : '#ff9a80' }} aria-live="assertive">{count}</div>
        </div>
      )}

      {(tipOpen || session.countdown > 0) && (
        <p className={`chip mt-auto self-center rounded-[18px] px-5 py-2.5 text-center text-base font-bold short:py-1.5 short:text-sm ${settings.dpad ? (own ? 'mb-28 short:mb-2' : 'mb-60 short:mb-2') : 'mb-4 sm:mb-2'} ${s.ability ? 'max-w-[calc(100vw-2*7.5rem)] max-sm:mr-[6.5rem] max-sm:ml-0 max-sm:self-start max-sm:max-w-none max-sm:text-left' : 'max-w-[92vw]'}`}>
          {level.tip ?? (own ? 'Turn left or right with the arrow keys, A and D, or a swipe. Knights hurt you.' : 'Steer with the arrow keys or a swipe. A and D turn left and right. Knights hurt you.')}
        </p>
      )}
    </div>
  );
}

const CAMERA_NAME: Record<CameraMode, string> = { chase: 'Behind the snake', free: 'Free camera', top: 'From above', turn: 'Turns with you' };
const CAMERA_HELP: Record<CameraMode, string> = {
  chase: 'Left and right turn the snake',
  free: 'Hold the right mouse button to look around',
  top: 'Flat map, arrows go where they point',
  turn: 'Whole board, left and right turn the snake',
};
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const cameraHelp = (c: CameraMode): string => (c === 'free' && touch ? 'Use two fingers to look around' : CAMERA_HELP[c]);

/** Names the camera for a moment after it changes. */
function CameraLabel({ camera }: { camera: CameraMode }) {
  const first = useRef(true);
  const [shown, setShown] = useState<CameraMode | null>(null);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setShown(camera);
    const t = window.setTimeout(() => setShown(null), 2600);
    return () => window.clearTimeout(t);
  }, [camera]);
  if (!shown) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[30%] z-30 flex justify-center px-4" role="status">
      <div key={shown} className="chip pop rounded-[20px] px-5 py-2.5 text-center">
        <p className="display text-xl leading-tight">{CAMERA_NAME[shown]}</p>
        <p className="text-[15px] font-bold text-ink-2">{cameraHelp(shown)}</p>
      </div>
    </div>
  );
}

function CameraPicker() {
  const { settings } = useApp();
  return (
    <div role="radiogroup" aria-label="Camera">
      <p className="display mb-1.5 text-base">Camera</p>
      <div className="grid grid-cols-2 gap-2">
        {CAMERA_MODES.map((c, i) => (
          <button key={c} role="radio" aria-checked={settings.camera === c} onClick={() => updateSettings({ camera: c })} className={`min-h-12 rounded-xl px-3 py-2 text-left text-[15px] leading-tight font-bold ${settings.camera === c ? 'bg-ink text-paper' : 'well text-ink-2'}`}>
            <span className="num mr-1.5 opacity-60">{i + 1}</span>{CAMERA_NAME[c]}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-sm font-bold text-ink-3">{cameraHelp(settings.camera)}</p>
    </div>
  );
}

export function PlayControls({ session, camera, dpad }: { session: Session; camera: CameraMode; dpad: boolean }) {
  return (
    <>
      <div className="pointer-events-auto absolute inset-0">
        <SwipeLayer session={session} camera={camera} />
      </div>
      {dpad && (camera === 'chase' || camera === 'turn' ? <TurnPads session={session} /> : <DPad session={session} camera={camera} />)}
      <CameraLabel camera={camera} />
    </>
  );
}

export function PauseMenu({ onResume, onRestart, onQuit }: { onResume: () => void; onRestart: () => void; onQuit: () => void }) {
  const { settings } = useApp();
  return (
    <div className="scrim pointer-events-auto absolute inset-0 grid place-items-center overflow-y-auto p-4">
      <div className="panel float-in relative mt-8 w-full max-w-[380px] px-6 pt-10 pb-5" role="dialog" aria-label="Paused">
        <div className="absolute inset-x-0 -top-7 flex justify-center"><h2 className="ribbon ribbon-green text-[30px]">Paused</h2></div>
        <div className="grid gap-3">
          <button className="btn btn-primary btn-hero min-h-[64px]" onClick={onResume} autoFocus>
            <span className="text-stroke flex items-center gap-2 text-[26px]" style={{ ['--stroke' as string]: '#1d5a1b' }}><Play size={24} fill="#fff" stroke="#1d5a1b" strokeWidth={3} />Resume</span>
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button className="btn text-base" onClick={onRestart}><RotateCcw size={19} strokeWidth={2.75} />Restart</button>
            <button className="btn text-base" onClick={onQuit}><LayoutGrid size={19} strokeWidth={2.75} />Quit level</button>
          </div>
        </div>
        <div className="well mt-5 divide-y-2 divide-line rounded-2xl px-4">
          <Toggle label="Sound" on={settings.sfx} onChange={() => updateSettings({ sfx: !settings.sfx })} />
          <Toggle label="Music" on={settings.music} onChange={() => updateSettings({ music: !settings.music })} />
          <CameraPicker />
          <Toggle label="On-screen arrows" on={settings.dpad} onChange={() => updateSettings({ dpad: !settings.dpad })} />
          <Toggle label="Reduced motion" on={settings.reducedMotion} onChange={() => updateSettings({ reducedMotion: !settings.reducedMotion })} />
        </div>
      </div>
    </div>
  );
}

export function ResultScreen({ result, cause, outcome, onNext, onRetry, onLevels, onMenu, onDailyBoard }: {
  result: LevelResult; cause: string; outcome: FinishOutcome | null; onNext: (() => void) | null; onRetry: () => void; onLevels: () => void; onMenu?: () => void; onDailyBoard?: () => void;
}) {
  const level = findLevel(result.levelId);
  const challenge = isChallenge(result.levelId);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!result.won) return;
    let i = 0;
    const t = window.setInterval(() => {
      i++;
      setShown(i);
      if (i <= result.stars) play('coin');
      if (i >= result.stars) window.clearInterval(t);
    }, 420);
    return () => window.clearInterval(t);
  }, [result]);
  const next = useCallback(() => onNext?.(), [onNext]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') (result.won && challenge && onDailyBoard ? onDailyBoard : result.won && onNext ? next : onRetry)();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, next, onNext, onRetry, challenge, onDailyBoard]);
  if (!level) return null;
  const unlocked = outcome?.unlocked.map((id) => ITEM_BY_ID.get(id)?.name).filter(Boolean) ?? [];
  const nextStar = level.stars.find((t) => result.score < t);
  const won = result.won;
  return (
    <div className="scrim scroll-area pointer-events-auto absolute inset-0 grid grid-cols-1 place-items-center p-4">
      <div className="panel float-in relative mt-20 w-full max-w-[400px] px-6 pt-20 pb-6" role="dialog" aria-label={won ? 'Level clear' : 'Game over'}>
        {/* the stars (or a skull) sit on the frame, the ribbon across them */}
        <div className="absolute inset-x-0 -top-[76px] flex flex-col items-center">
          {won ? (
            <div className="flex items-end" role="img" aria-label={`${result.stars} of 3 stars`}>
              {[0, 1, 2].map((i) => {
                const on = i < Math.min(shown, result.stars);
                const big = i === 1;
                return (
                  <span key={i} className={`relative grid place-items-center ${big ? '-mx-3 -translate-y-3' : 'translate-y-2'}`}>
                    <GameIcon name="star-empty" size={big ? 112 : 86} className={i === 0 ? '-rotate-12' : i === 2 ? 'rotate-12' : ''} />
                    {on && (
                      <span className="absolute inset-0 grid place-items-center">
                        <span className="star-in"><GameIcon name="star" size={big ? 112 : 86} className={i === 0 ? '-rotate-12' : i === 2 ? 'rotate-12' : ''} /></span>
                        <Burst n={12} dist={big ? 90 : 70} />
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="pop grid place-items-center"><GameIcon name="skull" size={104} /></span>
          )}
        </div>
        <div className="absolute inset-x-0 top-5 flex justify-center">
          <h2 className={`ribbon ${won ? 'ribbon-green' : ''} text-[28px]`}>{won ? (challenge ? 'Challenge cleared!' : level.boss_level ? 'Boss defeated!' : 'Level clear!') : 'Not this time'}</h2>
        </div>
        <p className="mt-6 text-center text-lg font-bold text-ink-2">{won ? (challenge ? `Daily challenge: ${level.name}` : `${level.world}-${level.index} ${level.name}`) : cause}</p>
        <div className="well relative mt-4 rounded-[20px] px-4 py-3 text-center">
          <p className="text-sm font-bold text-ink-3">Score</p>
          <p className="num text-[44px] leading-none"><CountUp to={result.score} delay={won ? 300 : 0} /></p>
          {outcome?.newBest && won && <span className="stamp absolute top-2 right-2 rounded-lg bg-brick px-2 py-1 font-display text-sm text-paper shadow-[0_3px_0_#8f2413]">New best!</span>}
          <p className="mt-1 text-[15px] font-bold text-ink-2">{(result.timeMs / 1000).toFixed(1)}s{won && nextStar !== undefined ? ` · ${nextStar.toLocaleString()} for the next star` : ''}</p>
        </div>
        {(outcome && outcome.coins > 0) || unlocked.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {outcome && outcome.coins > 0 && (
              <span className="pop relative flex h-12 items-center gap-2 rounded-full bg-[#fff0c2] pr-4 pl-1.5 shadow-[inset_0_0_0_2px_#ffc43d]" style={{ animationDelay: '0.9s' }}>
                <span className="relative"><GameIcon name="coin" size={38} /><Burst n={8} dist={46} delay={0.9} colors={['#ffc43d', '#ffe07a', '#fff6e1']} /></span>
                <span className="num text-[22px]">+<CountUp to={outcome.coins} delay={900} ms={600} /></span>
              </span>
            )}
            {unlocked.length > 0 && <span className="pop display flex min-h-12 items-center gap-2 rounded-full bg-[#d5edbb] px-4 text-base text-leaf-deep" style={{ animationDelay: '1.1s' }}><GameIcon name="gift" size={28} />Unlocked {unlocked.join(', ')}</span>}
          </div>
        ) : null}
        {outcome?.event && (outcome.event.bonus > 0 || outcome.event.rewards.length > 0) && (
          <div className="pop mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-[18px] bg-[#fff0c2] px-3 py-2 shadow-[inset_0_0_0_2px_#ffd867]" style={{ animationDelay: '1s' }}>
            <GameIcon name="calendar" size={30} />
            <span className="min-w-0 grow">
              <span className="block text-xs font-bold text-[#8a5a06]">{eventAt(Date.now()).name} · {Math.min(outcome.event.points, EVENT_GOAL)}/{EVENT_GOAL} pts</span>
              <span className="display block text-[15px] leading-tight">{outcome.event.bonus > 0 ? 'Double coins bonus' : 'Event reward'}{outcome.event.rewards.some((r) => r.item) ? ' and the event skin!' : ''}</span>
            </span>
            <span className="num flex shrink-0 items-center gap-1 text-base">
              {outcome.event.bonus > 0 && <>+<GameIcon name="coin" size={22} />{outcome.event.bonus}</>}
              {outcome.event.rewards.map((r) => r.coins ? <span key={r.at} className="flex items-center gap-0.5">+<GameIcon name="coin" size={20} />{r.coins}</span> : r.shard ? <GameIcon key={r.at} name="shard" size={24} label="an egg shard" /> : <GameIcon key={r.at} name="gift" size={24} label="the event skin" />)}
            </span>
          </div>
        )}
        {outcome?.feat && (() => {
          const f = featOf(result.levelId);
          return (
            <div className="pop mt-3 flex items-center gap-2.5 rounded-[18px] bg-[#e6f4d7] px-3 py-2 shadow-[inset_0_0_0_2px_#9be27f]" style={{ animationDelay: '1.05s' }}>
              <span className="relative"><GameIcon name="target" size={34} /><Burst n={8} dist={44} delay={1.05} colors={['#e44d33', '#fff6e1', '#62c24a']} /></span>
              <span className="min-w-0 grow">
                <span className="block text-xs font-bold text-leaf-deep">Hidden challenge done</span>
                <span className="display block truncate text-[15px] leading-tight">{f?.text ?? 'A secret, found'}</span>
              </span>
              <span className="num flex shrink-0 items-center gap-1 text-base">+<GameIcon name="coin" size={22} />{FEAT_COINS}</span>
            </div>
          );
        })()}
        {outcome && (outcome.habits.quests.length > 0 || outcome.habits.fullDay) && (
          <div className="mt-3 rounded-[20px] bg-[#fff0c2] p-2.5 shadow-[inset_0_0_0_2px_#ffd867]" aria-label="Quests finished">
            <ul className="grid grid-cols-1 gap-1.5">
              {outcome.habits.quests.map((q, i) => (
                <li key={q.id} className="pop flex min-w-0 items-center gap-2.5 rounded-2xl bg-card px-3 py-2 shadow-[0_2px_0_#e8c878]" style={{ animationDelay: `${1.2 + i * 0.15}s` }}>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-leaf text-[#0f2e0c]"><Check size={16} strokeWidth={3.5} /></span>
                  <span className="min-w-0 grow">
                    <span className="block text-xs font-bold text-ink-3">Quest done</span>
                    <span className="display block truncate text-[15px] leading-tight">{q.text}</span>
                  </span>
                  <span className="num flex shrink-0 items-center gap-1 text-base">+<GameIcon name="coin" size={22} />{q.coins}{q.shard && <GameIcon name="shard" size={24} label="and an egg shard" />}</span>
                </li>
              ))}
            </ul>
            {outcome.habits.fullDay && (
              <p className="pop display mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[15px] text-[#6b4a06]" style={{ animationDelay: '1.6s' }}>
                <span className="flex items-center gap-1.5 whitespace-nowrap"><GameIcon name="calendar" size={24} />All three quests done</span>{outcome.habits.shield && <span className="flex items-center gap-1.5 whitespace-nowrap"><GameIcon name="shield" size={24} />Streak shield earned</span>}
              </p>
            )}
          </div>
        )}
        {outcome?.rejected && <p className="mt-3 text-center text-[15px] font-bold text-brick">Not saved online: {outcome.rejected}</p>}
        <div className="mt-5 grid gap-3">
          {challenge ? (
            <>
              {won ? (
                <button className="btn btn-primary btn-hero min-h-[64px]" onClick={onDailyBoard ?? onLevels} autoFocus>
                  <span className="text-stroke flex items-center gap-2 text-[24px]" style={{ ['--stroke' as string]: '#1d5a1b' }}><Trophy size={22} stroke="#1d5a1b" strokeWidth={3} />Daily board</span>
                </button>
              ) : (
                <button className="btn btn-primary btn-hero min-h-[64px]" onClick={onRetry} autoFocus>
                  <span className="text-stroke flex items-center gap-2 text-[26px]" style={{ ['--stroke' as string]: '#1d5a1b' }}><RotateCcw size={24} stroke="#1d5a1b" strokeWidth={3.5} />Try again</span>
                </button>
              )}
              <div className="grid grid-cols-2 gap-3">
                {won ? <button className="btn text-base" onClick={onRetry}><RotateCcw size={19} strokeWidth={2.75} />Play again</button>
                  : <button className="btn text-base" onClick={onDailyBoard ?? onLevels}><Trophy size={19} strokeWidth={2.75} />Daily board</button>}
                <button className="btn text-base" onClick={onMenu ?? onLevels}><Home size={19} strokeWidth={2.75} />Menu</button>
              </div>
            </>
          ) : (
            <>
              {won && onNext && (
                <button className="btn btn-primary btn-hero min-h-[64px]" onClick={next} autoFocus>
                  <span className="text-stroke flex items-center gap-2 text-[26px]" style={{ ['--stroke' as string]: '#1d5a1b' }}>Next level<Play size={22} fill="#fff" stroke="#1d5a1b" strokeWidth={3} /></span>
                </button>
              )}
              {!won && (
                <button className="btn btn-primary btn-hero min-h-[64px]" onClick={onRetry} autoFocus>
                  <span className="text-stroke flex items-center gap-2 text-[26px]" style={{ ['--stroke' as string]: '#1d5a1b' }}><RotateCcw size={24} stroke="#1d5a1b" strokeWidth={3.5} />Try again</span>
                </button>
              )}
              <div className={won ? 'grid grid-cols-2 gap-3' : 'grid gap-3'}>
                {won && <button className="btn text-base" onClick={onRetry}><RotateCcw size={19} strokeWidth={2.75} />Play again</button>}
                <button className="btn text-base" onClick={onLevels}><LayoutGrid size={19} strokeWidth={2.75} />All levels</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
