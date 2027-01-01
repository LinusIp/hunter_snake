import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameScene } from '../render/GameScene.tsx';
import { Session } from '../state/session.ts';
import { LEVELS, levelById } from '../game/levels.ts';
import { botDecide } from '../game/bot.ts';
import { finishLevel, useApp, type FinishOutcome } from '../state/store.ts';
import { canClaimDaily, isUnlocked, totalStars } from '../shared/progress.ts';
import { ITEM_BY_ID, type SkinItem } from '../shared/catalog.ts';
import { play, startMusic, stopMusic } from '../audio/sfx.ts';
import type { LevelResult } from '../game/engine.ts';
import { THEMES } from '../game/themes.ts';
import { Coin, SkinSwatch } from './common.tsx';
import { Hud, PauseMenu, PlayControls, ResultScreen, useGameInput } from './Play.tsx';
import { LevelSelect } from './Levels.tsx';
import { Market } from './Market.tsx';
import { DailyReward, Leaderboard, Profile, SignInPrompt, Trophies } from './Social.tsx';

type ScreenId = 'menu' | 'levels' | 'play' | 'market' | 'board' | 'trophies' | 'profile';

const DEMO_LEVELS = [1, 12, 23, 38, 41, 57, 66, 72, 85, 93, 104];

function makeDemo(i: number): Session {
  const level = levelById(DEMO_LEVELS[i % DEMO_LEVELS.length] as number) ?? (LEVELS[0] as (typeof LEVELS)[number]);
  const s = new Session(level, 1000 + i);
  s.silent = true;
  s.countdown = 0;
  return s;
}

function musicMood(theme: string): 'bright' | 'dark' | 'mystic' {
  if (['NIGHT', 'VOLCANO', 'HAUNTED', 'NEON', 'MOON'].includes(theme)) return 'dark';
  if (['CRYSTAL', 'REEF', 'SKY'].includes(theme)) return 'mystic';
  return 'bright';
}

export function App() {
  const { settings, progress, account, toasts } = useApp();
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [demoIndex, setDemoIndex] = useState(0);
  const demo = useMemo(() => makeDemo(demoIndex), [demoIndex]);
  const [session, setSession] = useState<Session | null>(null);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<{ r: LevelResult; cause: string } | null>(null);
  const [outcome, setOutcome] = useState<FinishOutcome | null>(null);
  const [daily, setDaily] = useState(false);
  const popupLayer = useRef<HTMLDivElement>(null);
  const demoStep = useRef(-1);

  const active = screen === 'play' && session ? session : demo;

  // ---- menu demo: the bot plays in the background
  const onDemoFrame = useCallback(
    (dt: number) => {
      if (active !== demo) return;
      const st = demo.state;
      if (st.status !== 'playing') {
        if (demoStep.current !== -2) {
          demoStep.current = -2;
          window.setTimeout(() => setDemoIndex((i) => i + 1), 1500);
        }
        return;
      }
      if (st.steps !== demoStep.current) {
        demoStep.current = st.steps;
        botDecide(st);
      }
      demo.tick(dt);
    },
    [active, demo],
  );
  const onPlayFrame = useCallback(
    (dt: number) => {
      if (session) session.tick(dt);
    },
    [session],
  );

  // ---- play flow
  const start = useCallback((levelId: number) => {
    const level = levelById(levelId);
    if (!level) return;
    play('click');
    const s = new Session(level);
    s.reducedMotion = settings.reducedMotion;
    s.onEnd = (r, cause) => {
      setResult({ r, cause });
      setOutcome(null);
      void finishLevel({ ...r }).then(setOutcome);
    };
    setSession(s);
    setResult(null);
    setOutcome(null);
    setPaused(false);
    setScreen('play');
    if (settings.music) startMusic(musicMood(level.theme), 196 + (level.world % 5) * 22);
  }, [settings.reducedMotion, settings.music]);

  useEffect(() => {
    if (location.search.includes('debug')) (window as unknown as { __hs: unknown }).__hs = { session, demo, start };
  }, [session, demo, start]);

  const pause = useCallback(() => {
    if (!session || result) return;
    session.setPaused(true);
    setPaused(true);
  }, [session, result]);
  const resume = () => {
    session?.setPaused(false);
    setPaused(false);
  };
  const quitToLevels = () => {
    stopMusic();
    setSession(null);
    setResult(null);
    setPaused(false);
    setScreen('levels');
  };

  useGameInput(screen === 'play' && !paused && !result ? session : null, settings.view, pause);
  useEffect(() => {
    if (session) session.reducedMotion = settings.reducedMotion;
  }, [session, settings.reducedMotion]);
  useEffect(() => {
    if (!settings.music) stopMusic();
    else if (screen === 'play' && session) startMusic(musicMood(session.level.theme));
  }, [settings.music]); // eslint-disable-line react-hooks/exhaustive-deps

  const nextLevel = result?.r.won && result.r.levelId < LEVELS.length ? result.r.levelId + 1 : null;
  const skin = ITEM_BY_ID.get(progress.equipped.skin) as SkinItem;
  const dailyReady = canClaimDaily(progress, Date.now());
  const theme = THEMES[active.level.theme];
  const firstOpen = LEVELS.find((l) => !((progress.levels[String(l.id)]?.stars ?? 0) > 0) && isUnlocked(progress, l.id));

  return (
    <div className={`relative h-full w-full overflow-hidden ${settings.reducedMotion ? 'reduced-motion' : ''}`} style={{ background: theme.sky }}>
      <div className="absolute inset-0 z-0">
        <GameScene
          session={active}
          look={progress.equipped}
          quality={settings.quality}
          reducedMotion={settings.reducedMotion}
          view={screen === 'play' ? settings.view : 0}
          popupLayer={popupLayer}
          showcase={active === demo}
          onFrame={active === demo ? onDemoFrame : onPlayFrame}
        />
      </div>
      <div ref={popupLayer} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden />
      {screen === 'play' && session && <DamageFlash session={session} />}

      <div className="pointer-events-none absolute inset-0 z-20">
        {screen === 'play' && session && (
          <>
            {!paused && !result && <PlayControls session={session} view={settings.view} dpad={settings.dpad} />}
            <Hud session={session} onPause={pause} />
            {paused && !result && <PauseMenu onResume={resume} onRestart={() => start(session.level.id)} onQuit={quitToLevels} />}
            {result && (
              <ResultScreen
                result={result.r}
                cause={result.cause}
                outcome={outcome}
                onNext={nextLevel ? () => start(nextLevel) : null}
                onRetry={() => start(result.r.levelId)}
                onLevels={quitToLevels}
              />
            )}
          </>
        )}

        {screen === 'menu' && (
          <div className="pointer-events-auto absolute inset-0 flex flex-col">
            <div className="flex items-center justify-between gap-2 p-3" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
              <button className="panel flex items-center gap-2 rounded-full px-3 py-1.5 text-xs" onClick={() => setScreen('profile')} aria-label="Profile and settings">
                <span>{account.status === 'signed-in' ? '✅' : account.status === 'guest' ? '👤' : account.status === 'connecting' ? '⏳' : '📴'}</span>
                <span className="max-w-32 truncate font-semibold">{account.name ?? (account.status === 'error' || account.status === 'offline' ? 'Offline' : 'Guest')}</span>
                <span className="text-slate-400">⚙️</span>
              </button>
              <div className="panel flex items-center gap-3 rounded-full px-3 py-1.5 text-sm">
                <span className="font-bold text-yellow-300">★ {totalStars(progress)}</span>
                <Coin n={progress.coins} />
              </div>
            </div>
            <div className="flex grow items-center justify-center p-4">
              <div className="panel float-in w-full max-w-md rounded-3xl p-6 text-center sm:p-10">
                <h1 className="pixel-font mb-2 text-3xl text-emerald-400 drop-shadow-lg sm:text-5xl">HUNTER</h1>
                <h1 className="pixel-font mb-3 text-3xl text-white drop-shadow-lg sm:text-5xl">SNAKE</h1>
                <p className="mb-5 text-xs font-semibold tracking-widest text-slate-400">CASTLE HUNTER 3D · {LEVELS.length} LEVELS · 11 WORLDS</p>
                <button className="mb-5 flex w-full items-center justify-center gap-3 rounded-xl border border-white/5 bg-black/30 p-3 hover:bg-black/50" onClick={() => setScreen('market')}>
                  <SkinSwatch skin={skin} size={36} />
                  <div className="text-left">
                    <p className="text-[10px] uppercase text-slate-500">Current skin</p>
                    <p className="text-sm font-bold">{skin.name}</p>
                  </div>
                </button>
                <div className="flex flex-col gap-3">
                  <button className="btn btn-primary py-4 text-lg" autoFocus onClick={() => { play('click'); setScreen('levels'); }}>
                    ▶ PLAY
                  </button>
                  {firstOpen && firstOpen.id > 1 && (
                    <button className="btn btn-ghost py-2 text-sm" onClick={() => start(firstOpen.id)}>
                      Continue: {firstOpen.world}-{firstOpen.index} {firstOpen.name}
                    </button>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    <button className="btn btn-ghost flex-col py-3 text-xs" onClick={() => { play('click'); setScreen('market'); }}>
                      <span className="text-xl">🛒</span>Market
                    </button>
                    <button className="btn btn-ghost flex-col py-3 text-xs" onClick={() => { play('click'); setScreen('board'); }}>
                      <span className="text-xl">🏆</span>Ranks
                    </button>
                    <button className="btn btn-ghost flex-col py-3 text-xs" onClick={() => { play('click'); setScreen('trophies'); }}>
                      <span className="text-xl">🏅</span>Trophies
                    </button>
                  </div>
                  <button className={`btn py-2 text-sm ${dailyReady ? 'btn-gold glow-pulse' : 'btn-ghost'}`} onClick={() => setDaily(true)}>
                    🎁 {dailyReady ? 'Daily reward ready!' : 'Daily reward'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {screen === 'levels' && <LevelSelect onBack={() => setScreen('menu')} onPlay={start} />}
        {screen === 'market' && <Market onBack={() => setScreen('menu')} />}
        {screen === 'board' && <Leaderboard onBack={() => setScreen('menu')} />}
        {screen === 'trophies' && <Trophies onBack={() => setScreen('menu')} />}
        {screen === 'profile' && <Profile onBack={() => setScreen('menu')} />}
        {daily && <DailyReward onClose={() => setDaily(false)} />}
        <SignInPrompt />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-40 flex flex-col items-center gap-2 px-3" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`panel float-in flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${t.tone === 'bad' ? 'text-red-200' : t.tone === 'good' ? 'text-amber-200' : ''}`}>
            {t.icon && <span className="text-lg">{t.icon}</span>}
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

function DamageFlash({ session }: { session: Session }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (ref.current) ref.current.style.opacity = String(session.flash * 0.45);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [session]);
  return <div ref={ref} className="pointer-events-none absolute inset-0 z-10 bg-red-600" style={{ opacity: 0 }} aria-hidden />;
}
