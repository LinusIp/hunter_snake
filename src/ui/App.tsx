import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameScene } from '../render/GameScene.tsx';
import { makeHero, Session } from '../state/session.ts';
import type { LevelDef } from '../game/types.ts';
import { LEVELS } from '../game/levels.ts';
import { findLevel, isChallenge } from '../game/challenge.ts';
import { finishLevel, useApp, type FinishOutcome } from '../state/store.ts';
import { canClaimDaily, isUnlocked } from '../shared/progress.ts';
import { ITEM_BY_ID, type SkinItem } from '../shared/catalog.ts';
import { play, startMusic, stopMusic } from '../audio/sfx.ts';
import type { LevelResult } from '../game/engine.ts';
import { THEMES } from '../game/themes.ts';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { MainMenu, TitleScreen } from './Menu.tsx';
import { TodayPanel } from './Today.tsx';
import { Hud, PauseMenu, PlayControls, ResultScreen, useGameInput } from './Play.tsx';
import { LevelSelect } from './Levels.tsx';
import { Market } from './Market.tsx';
import { Leaderboard, Profile, SignInPrompt, Trophies } from './Social.tsx';
import { getState, markStorySeen, refreshDay } from '../state/store.ts';
import { setAbility } from '../game/engine.ts';
import { INTRO, type Line } from '../story/data.ts';
import { abilityOf, cutscenesAfter, eggCount, linesFor, seen, stageOf, worldCardBefore, worldRestored } from '../story/logic.ts';
import { StoryPlayer, stepSeenId, type StoryStep } from '../story/ui/StoryPlayer.tsx';
import { AbilityButton, LineToast } from '../story/ui/Hud.tsx';
import { Nest } from '../story/ui/Nest.tsx';
import { StoryArtFactory, requestArt } from '../story/render/StoryArt.tsx';

type ScreenId = 'menu' | 'levels' | 'play' | 'market' | 'board' | 'trophies' | 'profile' | 'nest';

function musicMood(theme: string): 'bright' | 'dark' | 'mystic' {
  if (['NIGHT', 'VOLCANO', 'HAUNTED', 'NEON', 'MOON'].includes(theme)) return 'dark';
  if (['CRYSTAL', 'REEF', 'SKY'].includes(theme)) return 'mystic';
  return 'bright';
}

export function App() {
  const { settings, progress, toasts } = useApp();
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
  const [board, setBoard] = useState<'stars' | 'daily'>('stars');
  const [shopItem, setShopItem] = useState<string | null>(null);
  const [levelWorld, setLevelWorld] = useState<number | null>(null);
  // the title card shows once per visit; ?menu skips it (tests, screenshots)
  const [titleDone, setTitleDone] = useState(() => location.search.includes('menu') || sessionStorage.getItem('hs_title') === '1');
  useEffect(() => { if (titleDone) sessionStorage.setItem('hs_title', '1'); }, [titleDone]);
  const popupLayer = useRef<HTMLDivElement>(null);
  // story: steps playing now (cutscenes, talks, world cards), then what to do after them
  const [story, setStory] = useState<{ steps: StoryStep[]; then?: () => void } | null>(null);
  const [lineToast, setLineToast] = useState<{ key: string; lines: Line[] } | null>(null);
  const stage = stageOf(progress);
  useEffect(() => {
    // draw the opening cutscene's pictures early, so it's ready on the first Play
    if (!seen(getState().progress, 'intro')) requestArt(INTRO.shots.map((x) => x.scene));
  }, []);

  const active = screen === 'play' && session ? session : demo;

  const onPlayFrame = useCallback(
    (dt: number) => {
      if (session) session.tick(dt);
    },
    [session],
  );

  // ---- play flow
  const launch = useCallback((levelId: number) => {
    const level = findLevel(levelId);
    if (!level) return;
    play('click');
    const s = new Session(level);
    s.reducedMotion = settings.reducedMotion;
    const before = getState().progress;
    const ability = isChallenge(levelId) ? null : abilityOf(before); // the daily challenge is a level field
    setAbility(s.state, ability?.id ?? null);
    const lines = linesFor(levelId);
    const bossFirst = !!level.boss_level && !((before.levels[String(levelId)]?.stars ?? 0) > 0);
    setLineToast(bossFirst ? null : { key: `in:${s.id}`, lines: lines.intro });
    s.onEnd = (r, cause) => {
      setResult({ r, cause });
      setOutcome(null);
      setLineToast(null);
      void finishLevel({ ...r }).then((out) => {
        setOutcome(out);
        if (!r.won) return;
        const scenes = cutscenesAfter(before, getState().progress).map((cutscene): StoryStep => ({ kind: 'scene', cutscene }));
        if (level.boss_level && bossFirst) setStory({ steps: [{ kind: 'talk', lines: lines.outro }, ...scenes] });
        else {
          setLineToast({ key: `out:${s.id}`, lines: lines.outro });
          if (scenes.length) setStory({ steps: scenes });
        }
      });
    };
    setSession(s);
    setResult(null);
    setOutcome(null);
    setPaused(false);
    setScreen('play');
    if (settings.music) startMusic(musicMood(level.theme), 196 + (level.world % 5) * 22);
  }, [settings.reducedMotion, settings.music]);

  /** Start a level, after any story that comes first: the intro, the world card, the boss's banter. */
  const start = useCallback((levelId: number) => {
    const level = findLevel(levelId);
    if (!level) return;
    if (isChallenge(levelId)) return launch(levelId);
    const p = getState().progress;
    const steps: StoryStep[] = [];
    if (!seen(p, 'intro')) steps.push({ kind: 'scene', cutscene: INTRO });
    const card = worldCardBefore(p, levelId);
    if (card) steps.push({ kind: 'card', ...card });
    if (level.boss_level && !((p.levels[String(levelId)]?.stars ?? 0) > 0)) steps.push({ kind: 'talk', lines: linesFor(levelId).intro });
    if (!steps.length) return launch(levelId);
    play('click');
    setStory({ steps, then: () => launch(levelId) });
  }, [launch]);

  useEffect(() => {
    if (location.search.includes('debug')) (window as unknown as { __hs: unknown }).__hs = { session, demo, start };
  }, [session, demo, start]);

  // the land heals as its levels are cleared, and blooms once its boss is beaten
  const world = active.level.world;
  const healed = isChallenge(active.level.id) || worldRestored(progress, world);
  // set when a level starts, so the scenery isn't rebuilt at the moment it's won
  const damage = useMemo(() => {
    const p = getState().progress;
    const done = LEVELS.filter((l) => l.world === world && (p.levels[String(l.id)]?.stars ?? 0) > 0).length;
    return 0.5 * (1 - done / 10);
  }, [active, world]); // eslint-disable-line react-hooks/exhaustive-deps

  // a new day brings new quests, also when the tab was left open overnight
  useEffect(() => {
    refreshDay();
    const onShow = () => { if (document.visibilityState === 'visible') refreshDay(); };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);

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
    setLineToast(null);
    setSession(null);
    setResult(null);
    setPaused(false);
    setScreen('levels');
  };
  const quitToMenu = () => {
    quitToLevels();
    setScreen('menu');
  };

  const chase = settings.camera === 'chase';
  useGameInput(screen === 'play' && !paused && !result ? session : null, settings.view, chase, pause);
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
          chase={screen === 'play' && chase}
          popupLayer={popupLayer}
          showcase={active === demo}
          resting={resting}
          damage={healed || active === demo ? 0 : damage}
          restored={healed}
          companion={progress.habit.nest.companion}
          onFrame={active === demo ? undefined : onPlayFrame}
        />
      </div>
      <div ref={popupLayer} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden />
      {screen === 'play' && session && <DamageFlash session={session} />}

      <div className="pointer-events-none absolute inset-0 z-20">
        {screen === 'play' && session && (
          <>
            {!paused && !result && <PlayControls session={session} view={settings.view} chase={chase} dpad={settings.dpad} />}
            <Hud session={session} skin={skin} onPause={pause} />
            {!paused && !result && <AbilityButton session={session} dpad={settings.dpad} pads={chase && settings.dpad} />}
            {lineToast && !paused && (
              <div className={`pointer-events-none absolute inset-x-0 z-30 flex justify-center px-3 ${result ? 'top-3' : 'bottom-24'}`} style={{ marginBottom: result ? undefined : settings.dpad ? '12rem' : undefined }}>
                <LineToast key={lineToast.key} lines={lineToast.lines} stage={stage} onDone={() => setLineToast(null)} />
              </div>
            )}
            {paused && !result && <PauseMenu onResume={resume} onRestart={() => start(session.level.id)} onQuit={quitToLevels} />}
            {result && (
              <ResultScreen
                result={result.r}
                cause={result.cause}
                outcome={outcome}
                onNext={nextLevel ? () => start(nextLevel) : null}
                onRetry={() => start(result.r.levelId)}
                onLevels={quitToLevels}
                onMenu={quitToMenu}
                onDailyBoard={() => { quitToMenu(); setBoard('daily'); setScreen('board'); }}
              />
            )}
          </>
        )}

        {screen === 'menu' && !titleDone && <TitleScreen onStart={() => { play('click'); setTitleDone(true); }} />}
        {screen === 'menu' && titleDone && (
          <MainMenu
            skin={skin}
            continueLevel={firstOpen && firstOpen.id > 1 ? firstOpen : null}
            dailyReady={dailyReady}
            eggs={eggCount(progress)}
            onGo={(id) => { play('click'); if (id === 'daily') setDaily(true); else setScreen(id); }}
            onContinue={(id) => start(id)}
            onGoal={(g) => {
              if (g.kind === 'hatch') setScreen('nest');
              else if (g.itemId) { setShopItem(g.itemId); setScreen('market'); }
              else if (g.levelId) start(g.levelId);
              else setDaily(true);
            }}
          />
        )}
        {screen === 'levels' && <LevelSelect initialWorld={levelWorld} onBack={() => { setLevelWorld(null); setScreen('menu'); }} onPlay={start} />}
        {screen === 'market' && <Market initialItem={shopItem} onBack={() => { setShopItem(null); setScreen('menu'); }} />}
        {screen === 'board' && <Leaderboard initial={board} onBack={() => { setBoard('stars'); setScreen('menu'); }} />}
        {screen === 'trophies' && <Trophies onBack={() => setScreen('menu')} />}
        {screen === 'profile' && <Profile onBack={() => setScreen('menu')} />}
        {screen === 'nest' && <Nest progress={progress} onBack={() => setScreen('menu')} onReplay={(steps) => setStory({ steps })} />}
        {daily && <TodayPanel onClose={() => setDaily(false)} onChallenge={(id) => { setDaily(false); start(id); }} onDailyBoard={() => { setDaily(false); setBoard('daily'); setScreen('board'); }} onEventWorld={(w) => { setDaily(false); setLevelWorld(w); setScreen('levels'); }} />}
        <SignInPrompt />
      </div>

      <StoryArtFactory />
      {story && (
        <div className="absolute inset-0 z-40">
          <StoryPlayer
            steps={story.steps}
            stage={stage}
            reducedMotion={settings.reducedMotion}
            onStepDone={(st) => {
              const id = stepSeenId(st);
              if (id) markStorySeen(id);
            }}
            onDone={() => {
              const then = story.then;
              setStory(null);
              then?.();
            }}
          />
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-[max(4.25rem,calc(env(safe-area-inset-top)+3.5rem))] z-40 flex flex-col items-center gap-2 px-3" aria-live="polite">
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
