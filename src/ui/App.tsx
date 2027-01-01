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
import { AlertTriangle, Award, CheckCircle2, ChevronRight, FastForward, Gift, Info, Play, Settings, ShoppingBag, Star, Trophy, UserRound } from 'lucide-react';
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
              <button className="chip flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 text-sm" onClick={() => setScreen('profile')} aria-label="Profile and settings">
                <span className={`grid h-7 w-7 place-items-center rounded-full ${account.status === 'signed-in' ? 'bg-emerald-500 text-emerald-950' : 'bg-white/15 text-white'}`}>
                  <UserRound size={16} strokeWidth={2} />
                </span>
                <span className="display max-w-32 truncate font-semibold">{account.status === 'signed-in' || account.status === 'guest' ? account.name ?? 'Guest' : account.status === 'connecting' ? 'Connecting…' : 'Offline'}</span>
                <Settings size={15} strokeWidth={1.75} className="text-slate-400" />
              </button>
              <div className="chip flex items-center gap-3 rounded-full px-3 py-1.5 text-sm">
                <span className="num flex items-center gap-1 font-semibold text-yellow-300"><Star size={15} fill="currentColor" strokeWidth={0} />{totalStars(progress)}</span>
                <Coin n={progress.coins} />
              </div>
            </div>
            <div className="flex grow items-end justify-center p-4 pb-8 sm:items-center">
              <div className="panel float-in w-full max-w-sm rounded-[28px] p-6 text-center sm:p-8">
                <div className="mb-1 flex justify-center gap-1.5" aria-hidden>
                  {['#fb7185', '#fbbf24', '#4ade80', '#38bdf8', '#2dd4bf'].map((c) => <span key={c} className="h-1.5 w-6 rounded-full" style={{ background: c }} />)}
                </div>
                <h1 className="pixel-font mt-3 text-[34px] leading-tight text-emerald-300 drop-shadow-[0_3px_0_rgba(6,78,59,0.9)] sm:text-[44px]">HUNTER</h1>
                <h1 className="pixel-font mb-2 text-[34px] leading-tight text-white drop-shadow-[0_3px_0_rgba(15,23,42,0.9)] sm:text-[44px]">SNAKE</h1>
                <p className="mb-6 text-xs font-semibold tracking-[0.18em] text-slate-400 uppercase">{LEVELS.length} levels · 11 worlds · 11 bosses</p>
                <div className="flex flex-col gap-3">
                  <button className="btn btn-primary py-4 text-xl" autoFocus onClick={() => { play('click'); setScreen('levels'); }}>
                    <Play size={22} fill="currentColor" strokeWidth={0} /> Play
                  </button>
                  {firstOpen && firstOpen.id > 1 && (
                    <button className="btn btn-ghost py-2.5 text-sm" onClick={() => start(firstOpen.id)}>
                      <FastForward size={16} strokeWidth={1.75} /> Continue {firstOpen.world}-{firstOpen.index} · {firstOpen.name}
                    </button>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      ['market', 'Market', ShoppingBag],
                      ['board', 'Ranks', Trophy],
                      ['trophies', 'Trophies', Award],
                    ] as const).map(([id, label, Icon]) => (
                      <button key={id} className="btn btn-ghost flex-col gap-1 py-3 text-sm" onClick={() => { play('click'); setScreen(id); }}>
                        <Icon size={22} strokeWidth={1.75} />
                        {label}
                      </button>
                    ))}
                  </div>
                  <button className={`btn py-2.5 text-sm ${dailyReady ? 'btn-gold glow-pulse' : 'btn-ghost'}`} onClick={() => setDaily(true)}>
                    <Gift size={17} strokeWidth={1.75} /> {dailyReady ? 'Daily reward ready' : 'Daily reward'}
                  </button>
                </div>
                <button className="mt-5 flex w-full items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.03] p-3 text-left hover:bg-white/[0.06]" onClick={() => setScreen('market')}>
                  <SkinSwatch skin={skin} size={34} />
                  <span className="grow">
                    <span className="block text-[11px] uppercase tracking-wider text-slate-500">Your snake</span>
                    <span className="display block font-semibold">{skin.name}</span>
                  </span>
                  <ChevronRight size={18} className="text-slate-500" />
                </button>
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
          <div key={t.id} className={`chip float-in flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${t.tone === 'bad' ? 'text-red-200' : t.tone === 'good' ? 'text-amber-200' : ''}`}>
            {t.tone === 'bad' ? <AlertTriangle size={17} className="shrink-0" /> : t.tone === 'good' ? <CheckCircle2 size={17} className="shrink-0 text-emerald-300" /> : <Info size={17} className="shrink-0" />}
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
