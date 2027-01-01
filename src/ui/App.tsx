import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameScene } from '../render/GameScene.tsx';
import { makeHero, Session } from '../state/session.ts';
import type { LevelDef } from '../game/types.ts';
import { LEVELS, levelById } from '../game/levels.ts';
import { finishLevel, useApp, type FinishOutcome } from '../state/store.ts';
import { canClaimDaily, isUnlocked, totalStars } from '../shared/progress.ts';
import { ITEM_BY_ID, type SkinItem } from '../shared/catalog.ts';
import { play, startMusic, stopMusic } from '../audio/sfx.ts';
import type { LevelResult } from '../game/engine.ts';
import { THEMES } from '../game/themes.ts';
import { Coin, Logo, SkinSwatch, StarIcon } from './common.tsx';
import { AlertTriangle, CheckCircle2, Gift, Info, Medal, Settings, ShoppingBag, Trophy, UserRound } from 'lucide-react';
import { Hud, PauseMenu, PlayControls, ResultScreen, useGameInput } from './Play.tsx';
import { LevelSelect } from './Levels.tsx';
import { Market } from './Market.tsx';
import { DailyReward, Leaderboard, Profile, SignInPrompt, Trophies } from './Social.tsx';

type ScreenId = 'menu' | 'levels' | 'play' | 'market' | 'board' | 'trophies' | 'profile';

function musicMood(theme: string): 'bright' | 'dark' | 'mystic' {
  if (['NIGHT', 'VOLCANO', 'HAUNTED', 'NEON', 'MOON'].includes(theme)) return 'dark';
  if (['CRYSTAL', 'REEF', 'SKY'].includes(theme)) return 'mystic';
  return 'bright';
}

export function App() {
  const { settings, progress, account, toasts } = useApp();
  const [screen, setScreen] = useState<ScreenId>('menu');
  // the menu is set in the world the player has reached
  const firstOpen = LEVELS.find((l) => !((progress.levels[String(l.id)]?.stars ?? 0) > 0) && isUnlocked(progress, l.id));
  const heroLevel = firstOpen ?? (LEVELS[LEVELS.length - 1] as LevelDef);
  const demo = useMemo(() => makeHero(heroLevel), [heroLevel]);
  const [session, setSession] = useState<Session | null>(null);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<{ r: LevelResult; cause: string } | null>(null);
  const [outcome, setOutcome] = useState<FinishOutcome | null>(null);
  const [daily, setDaily] = useState(false);
  const popupLayer = useRef<HTMLDivElement>(null);

  const active = screen === 'play' && session ? session : demo;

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

  // the scene rests behind full panels, once it has had a moment to draw the world it changed to
  const [resting, setResting] = useState(false);
  useEffect(() => {
    setResting(false);
    if (screen === 'menu' || screen === 'play') return;
    const t = window.setTimeout(() => setResting(true), 700);
    return () => window.clearTimeout(t);
  }, [screen]);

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
          resting={resting}
          onFrame={active === demo ? undefined : onPlayFrame}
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
          <div className="pointer-events-auto absolute inset-0 flex flex-col p-3 sm:p-6" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))', paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
            <div className="flex items-start justify-between gap-2">
              <button className="chip on-scene lift flex h-12 items-center gap-2 rounded-full pr-4 pl-1.5" onClick={() => setScreen('profile')} aria-label="Profile and settings">
                <span className={`grid h-9 w-9 place-items-center rounded-full ${account.status === 'signed-in' ? 'bg-leaf' : 'bg-well'}`}>
                  <UserRound size={19} strokeWidth={2.25} />
                </span>
                <span className="display max-w-36 truncate">{account.status === 'signed-in' || account.status === 'guest' ? account.name ?? 'Guest' : account.status === 'connecting' ? 'Connecting…' : 'Playing offline'}</span>
                <Settings size={18} strokeWidth={2.25} className="text-ink-3" />
              </button>
              <div className="chip flex h-12 items-center gap-3 rounded-full px-4 text-lg">
                <span className="num flex items-center gap-1"><StarIcon />{totalStars(progress)}</span>
                <span aria-hidden className="h-5 w-0.5 rounded bg-line" />
                <Coin n={progress.coins} />
              </div>
            </div>

            <div className="float-in flex grow flex-col justify-between sm:w-[420px] sm:justify-center sm:gap-9 lg:ml-[5vw]">
              <Logo className="mt-5 text-center text-[clamp(40px,13vw,58px)] sm:mt-0 sm:text-left sm:text-[66px]" />
              <div className="flex flex-col gap-3.5">
                <button className="chip on-scene lift flex h-12 items-center gap-2.5 self-center rounded-full pr-4 pl-2 sm:self-start" onClick={() => { play('click'); setScreen('market'); }}>
                  <span className="well grid h-9 place-items-center rounded-full px-2"><SkinSwatch skin={skin} size={24} /></span>
                  <span className="display">{skin.name}</span>
                  <span className="text-sm font-bold text-ink-3">Change skin</span>
                </button>
                <button className="btn btn-primary on-scene min-h-[68px] text-[26px]" autoFocus onClick={() => { play('click'); setScreen('levels'); }}>
                  Play
                </button>
                {firstOpen && firstOpen.id > 1 && (
                  <button className="btn on-scene text-[17px]" onClick={() => start(firstOpen.id)}>
                    Continue {firstOpen.world}-{firstOpen.index}, {firstOpen.name}
                  </button>
                )}
                <div className="grid grid-cols-4 gap-2.5">
                  {([
                    ['market', 'Market', ShoppingBag],
                    ['board', 'Ranks', Trophy],
                    ['trophies', 'Trophies', Medal],
                    ['daily', 'Daily', Gift],
                  ] as const).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      className={`btn on-scene relative min-h-[72px] flex-col gap-1 text-[15px] ${id === 'daily' && dailyReady ? 'btn-gold' : ''}`}
                      aria-label={id === 'daily' ? (dailyReady ? 'Daily reward, ready to claim' : 'Daily reward') : label}
                      onClick={() => { play('click'); if (id === 'daily') setDaily(true); else setScreen(id); }}
                    >
                      <Icon size={24} strokeWidth={2.25} />
                      {label}
                    </button>
                  ))}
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
          <div key={t.id} className="chip float-in flex min-h-12 items-center gap-2 rounded-full px-5 font-bold">
            {t.tone === 'bad' ? <AlertTriangle size={20} strokeWidth={2.25} className="shrink-0 text-brick" /> : t.tone === 'good' ? <CheckCircle2 size={20} strokeWidth={2.25} className="shrink-0 text-leaf-deep" /> : <Info size={20} strokeWidth={2.25} className="shrink-0" />}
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
  return <div ref={ref} className="pointer-events-none absolute inset-0 z-10 bg-brick" style={{ opacity: 0 }} aria-hidden />;
}
