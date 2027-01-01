import { useEffect } from 'react';
import { useApp } from '../state/store.ts';
import { totalStars } from '../shared/progress.ts';
import type { SkinItem } from '../shared/catalog.ts';
import type { LevelDef } from '../game/types.ts';
import { Counter, Logo, SkinSwatch } from './common.tsx';
import { GameIcon, type IconName } from './icons.tsx';
import { EGG_TOTAL } from '../story/logic.ts';
import { NextUpCard, TodayCard } from './Today.tsx';
import type { Goal } from '../shared/next-up.ts';
import { Play, Settings, UserRound } from 'lucide-react';

/** The title card: the logo over the living world, and one thing to do. */
export function TitleScreen({ onStart }: { onStart: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') onStart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);
  return (
    <button
      className="pointer-events-auto absolute inset-0 flex cursor-pointer flex-col items-center justify-between px-4 text-center focus-visible:outline-none"
      style={{ paddingTop: 'max(8vh, env(safe-area-inset-top))', paddingBottom: 'max(6vh, env(safe-area-inset-bottom))', background: 'linear-gradient(180deg, rgba(255,246,225,0.55) 0%, rgba(255,246,225,0) 38%, rgba(43,25,13,0) 70%, rgba(43,25,13,0.35) 100%)' }}
      onClick={onStart}
      aria-label="Hunter Snake. Tap to play"
      autoFocus
    >
      <div className="float-in">
        <Logo className="text-[clamp(54px,17vw,112px)]" />
        <p className="chip display mx-auto mt-6 w-fit rounded-full px-5 py-2 text-base text-ink-2 sm:text-lg">Eat castles. Dodge knights. Beat 11 bosses.</p>
      </div>
      <span className="bob display scene-text text-[clamp(26px,7vw,36px)]">Tap to play</span>
    </button>
  );
}

type Dest = 'market' | 'board' | 'trophies' | 'daily' | 'levels' | 'profile' | 'nest';

/** The main menu: the snake is the hero in the middle of the scene, the controls sit beside it. */
export function MainMenu({ skin, continueLevel, dailyReady, eggs, onGo, onContinue, onGoal }: {
  skin: SkinItem; continueLevel: LevelDef | null; dailyReady: boolean; eggs: number; onGo: (d: Dest) => void; onContinue: (id: number) => void; onGoal: (g: Goal) => void;
}) {
  const { progress, account } = useApp();
  const name = account.status === 'signed-in' || account.status === 'guest' ? account.name ?? 'Guest' : account.status === 'connecting' ? 'Connecting…' : 'Playing offline';
  const tiles: [Dest, string, IconName][] = [['market', 'Shop', 'bag'], ['board', 'Ranks', 'trophy'], ['trophies', 'Trophies', 'medal'], ['daily', 'Daily', 'gift']];
  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col p-3 sm:p-6" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))', paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
      <div className="flex items-start justify-between gap-2">
        <button className="chip on-scene lift flex h-12 min-w-0 items-center gap-2 rounded-full px-1.5 sm:pr-3" onClick={() => onGo('profile')} aria-label={`Profile and settings, ${name}`}>
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${account.status === 'signed-in' ? 'bg-leaf text-[#0f2e0c]' : 'bg-well'}`} style={{ boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.15)' }}>
            <UserRound size={20} strokeWidth={2.5} />
          </span>
          <span className="display hidden max-w-36 truncate sm:inline">{name}</span>
          <Settings size={20} strokeWidth={2.5} className="hidden shrink-0 text-ink-3 sm:block" />
        </button>
        <div className="flex items-center gap-2 pl-2 sm:gap-3 sm:pl-3">
          <Counter icon="egg" value={<>{eggs}<span className="text-ink-3">/{EGG_TOTAL}</span></>} label={`${eggs} of ${EGG_TOTAL} dragon eggs rescued. Open the Nest`} onClick={() => onGo('nest')} />
          <span className="hidden sm:block"><Counter icon="star" value={totalStars(progress)} label={`${totalStars(progress)} stars`} /></span>
          <Counter icon="coin" value={progress.coins.toLocaleString()} label={`${progress.coins} coins`} />
        </div>
      </div>

      <div className="absolute top-20 right-6 hidden lg:block"><NextUpCard onGoal={onGoal} /></div>
      <div className="float-in flex grow flex-col justify-between sm:w-[440px] sm:justify-center sm:gap-8 lg:ml-[4vw] short:grid short:w-full short:max-w-[860px] short:grid-cols-2 short:content-center short:items-center short:gap-x-6 short:gap-y-2 lg:short:ml-0">
        <Logo className="mt-4 text-center text-[clamp(50px,15vw,64px)] sm:mt-0 sm:text-left sm:text-[76px] short:col-start-1 short:row-span-2 short:row-start-1 short:self-end short:text-[54px]" />
        <div className="stagger flex flex-col gap-3 short:contents">
          <div className="short:col-start-1 short:row-start-3"><TodayCard onOpen={() => onGo('daily')} onChallenge={onContinue} onGoal={onGoal} /></div>
          <button className="chip on-scene lift hidden h-12 items-center gap-2.5 self-start rounded-full pr-4 pl-2 sm:flex short:hidden" onClick={() => onGo('market')} aria-label={`Skin: ${skin.name}. Change skin`}>
            <span className="well grid h-9 place-items-center rounded-full px-2"><SkinSwatch skin={skin} size={24} /></span>
            <span className="display">{skin.name}</span>
            <span className="text-sm font-bold text-ink-3">Change</span>
          </button>
          <button className="btn btn-primary btn-hero on-scene min-h-[76px] flex-col gap-0 leading-none short:col-start-2 short:row-start-1 short:min-h-[62px]" onClick={() => onGo('levels')}>
            <span className="text-stroke flex items-center gap-2.5 text-[32px]" style={{ ['--stroke' as string]: '#1d5a1b' }}><Play size={28} fill="#fff" stroke="#1d5a1b" strokeWidth={3} />Play</span>
          </button>
          {continueLevel && (
            <button className="btn on-scene min-h-[52px] text-[17px] short:col-start-2 short:row-start-2 short:min-h-[46px] short:text-[15px]" onClick={() => onContinue(continueLevel.id)}>
              <span className="num rounded-lg bg-well px-2 py-0.5 text-[15px]">{continueLevel.world}-{continueLevel.index}</span>
              <span className="truncate">Continue: {continueLevel.name}</span>
            </button>
          )}
          <nav className="grid grid-cols-4 gap-2.5 short:col-start-2 short:row-start-3" aria-label="More">
            {tiles.map(([id, label, icon]) => (
              <button
                key={id}
                className={`btn on-scene relative min-h-[82px] flex-col gap-0.5 pt-1.5 text-[15px] short:min-h-[64px] short:text-sm ${id === 'daily' && dailyReady ? 'btn-gold' : ''}`}
                aria-label={id === 'daily' ? (dailyReady ? 'Daily reward, ready to claim' : 'Daily reward') : label}
                onClick={() => onGo(id)}
              >
                <GameIcon name={icon} size={38} className={`short:h-7 short:w-7 ${id === 'daily' && dailyReady ? 'breathe' : ''}`} />
                {label}
                {id === 'daily' && dailyReady && <span className="badge-dot" aria-hidden>!</span>}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
