import { useEffect, useState } from 'react';
import { Clapperboard } from 'lucide-react';
import { Screen } from '../../ui/common.tsx';
import { WORLDS, levelById } from '../../game/levels.ts';
import type { Progress } from '../../shared/progress.ts';
import { ABILITIES, HATCHLINGS, INTRO, STAGES } from '../data.ts';
import { clutchHome, eggCount, eggFound, eggsOfWorld, endingFor, hatchCutscene, hatched, seen, stageOf } from '../logic.ts';
import { nest, useApp } from '../../state/store.ts';
import { SHARDS_PER_EGG, SHARD_COINS, allEggsHome, readyToHatch, warmTimeLeft, warmth } from '../../shared/nest.ts';
import { GameIcon } from '../../ui/icons.tsx';
import { ABILITY_ICON } from './icons.ts';
import { NEST_LINE, type Hatchling } from '../data.ts';
import { ArtImage, Portrait } from './Portrait.tsx';
import { EggCounter } from './Hud.tsx';
import { eggIcon, hatchlingPortrait, portraitOf } from '../art.ts';
import type { StoryStep } from './StoryPlayer.tsx';

const SLOT_LABEL = { cart: 'Clear', golden: '3 stars on', boss: 'Beat' } as const;

/** The Nest: the egg gallery, the hatchlings, Ember's evolution and story replays. */
export function Nest({ progress, onBack, onReplay }: { progress: Progress; onBack: () => void; onReplay: (steps: StoryStep[]) => void }) {
  const [tab, setTab] = useState<'eggs' | 'ember'>('eggs');
  const n = eggCount(progress);
  const stage = stageOf(progress);
  const shards = progress.habit.shards;
  const { busy } = useApp();
  const canTrade = shards >= SHARDS_PER_EGG;
  /** Shards can fetch a missing egg from a world the player has reached (its first level cleared). */
  const reached = (world: number) => (progress.levels[String((world - 1) * 10 + 1)]?.stars ?? 0) > 0;
  return (
    <Screen
      title="The Nest"
      onBack={onBack}
      wide
      right={(
        <span className="flex items-center gap-2">
          <span className="chip num inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-lg" role="img" aria-label={`${shards} egg shards`} title="Egg shards: 5 bring home a missing egg">
            <GameIcon name="gem" size={22} />{shards}
          </span>
          <EggCounter n={n} className="chip rounded-full px-3 py-1.5 text-lg" />
        </span>
      )}
    >
      <div className="flex shrink-0 gap-2 px-3 pb-2 sm:px-5" role="tablist">
        {(['eggs', 'ember'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`flex min-h-11 items-center rounded-xl px-4 text-[15px] ${tab === t ? 'bg-ink text-paper' : 'well text-ink-2'}`}>
            {t === 'eggs' ? 'Eggs & hatchlings' : 'Ember & story'}
          </button>
        ))}
      </div>
      <div className="scroll-area grow px-3 pt-1 pb-4 sm:px-5">
        {tab === 'eggs' ? (
          <>
          {allEggsHome(progress) && (
            <div className="tile mb-3 flex flex-wrap items-center justify-between gap-3 p-3">
              <p className="text-base font-bold text-ink-2">Every egg is home! Spare shards trade for coins.</p>
              <button className="btn btn-gold px-4 text-base" disabled={busy || !canTrade} onClick={() => void nest({ do: 'shards', egg: '' })}>
                {SHARDS_PER_EGG} shards for {SHARD_COINS} coins
              </button>
            </div>
          )}
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {HATCHLINGS.map((h) => {
              const eggs = eggsOfWorld(h.world);
              const done = hatched(progress, h.world);
              const world = WORLDS[h.world - 1];
              return (
                <li key={h.world} className="tile flex flex-col gap-2 p-3">
                  <div className="flex items-center gap-3">
                    <ArtImage d={done ? hatchlingPortrait(h.world) : eggIcon(false, '#f4e5c5')} size={60} ring={done ? h.color : undefined} className={done ? '' : 'opacity-60'} />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-ink-3">World {h.world} · {world?.name}</span>
                      <span className="display block text-lg leading-tight">{done ? `${h.name} hatched!` : clutchHome(progress, h.world) ? 'All three are home' : 'Still an egg…'}</span>
                      {done && <span className="block text-sm text-ink-2">{h.look}</span>}
                    </span>
                  </div>
                  <ul className="flex gap-2" aria-label={`World ${h.world} eggs`}>
                    {eggs.map((e) => {
                      const got = eggFound(progress, e);
                      const lvl = levelById(e.levelId);
                      const how = `${SLOT_LABEL[e.slot]} ${lvl ? `${lvl.world}-${lvl.index}` : e.levelId}`;
                      if (!got && canTrade && reached(e.world)) {
                        return (
                          <li key={e.id} className="flex grow">
                            <button
                              className="btn btn-gold flex w-full flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-center"
                              disabled={busy}
                              onClick={() => void nest({ do: 'shards', egg: e.id })}
                              aria-label={`Bring home this ${e.slot === 'golden' ? 'golden egg' : 'egg'} for ${SHARDS_PER_EGG} egg shards (or ${how})`}
                              title={`Or: ${how}`}
                            >
                              <ArtImage d={eggIcon(e.slot === 'golden', '#ffc43d')} size={34} round={false} className="bg-transparent" />
                              <span className="flex items-center gap-1 text-[13px] leading-tight font-bold"><GameIcon name="gem" size={15} />{SHARDS_PER_EGG} shards</span>
                            </button>
                          </li>
                        );
                      }
                      return (
                        <li key={e.id} className={`flex grow flex-col items-center rounded-xl px-1 py-1.5 text-center ${got ? 'bg-[#ffe3a0]' : 'well'}`} title={how}>
                          <ArtImage d={eggIcon(e.slot === 'golden', got ? '#ffe3a0' : '#f4e5c5')} size={34} round={false} className={got ? '' : 'opacity-40 grayscale'} />
                          <span className="text-[13px] leading-tight font-bold text-ink-2">{got ? 'Rescued' : how}</span>
                          <span className="sr-only">{e.slot === 'golden' ? 'Golden egg' : 'Egg'}: {got ? 'rescued' : `not yet, ${how}`}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <NestStatus h={h} progress={progress} onHatched={() => onReplay([{ kind: 'scene', cutscene: hatchCutscene(h) }])} />
                </li>
              );
            })}
          </ul>
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <EvolutionPanel stage={stage} />
            <section aria-label="Watch again" className="tile flex flex-col gap-2 p-4">
              <h3 className="flex items-center gap-2 text-xl"><Clapperboard size={20} strokeWidth={2.5} /> Watch again</h3>
              <div className="flex flex-wrap gap-2">
                <button className="btn px-4" onClick={() => onReplay([{ kind: 'scene', cutscene: INTRO }])}>The Stolen Clutch</button>
                {seen(progress, 'ending') && <button className="btn px-4" onClick={() => onReplay([{ kind: 'scene', cutscene: endingFor(progress) }])}>Home (the ending)</button>}
              </div>
            </section>
          </div>
        )}
      </div>
    </Screen>
  );
}

const timeLeft = (ms: number): string => (ms > 3_600_000 ? `${Math.ceil(ms / 3_600_000)} hours` : `${Math.max(1, Math.ceil(ms / 60_000))} minutes`);

/** What can be done with this world's clutch: warm it, wait, hatch it, or take the hatchling along. */
function NestStatus({ h, progress, onHatched }: { h: Hatchling; progress: Progress; onHatched: () => void }) {
  const { busy } = useApp();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(t);
  }, []);
  const { warming, companion } = progress.habit.nest;
  if (hatched(progress, h.world)) {
    const along = companion === h.world;
    return <button className="btn text-base" disabled={busy} aria-pressed={along} onClick={() => void nest({ do: 'companion', world: along ? 0 : h.world })}>{along ? `${h.name} is with you` : `Take ${h.name} along`}</button>;
  }
  if (!clutchHome(progress, h.world)) return null;
  if (warming?.world !== h.world) {
    return <button className="btn text-base" disabled={busy || !!warming} onClick={() => void nest({ do: 'warm', world: h.world })}>{warming ? 'The nest is in use' : 'Put in the nest'}</button>;
  }
  if (readyToHatch(progress, now)) {
    return <button className="btn btn-gold text-base" disabled={busy} onClick={() => void nest({ do: 'hatch' }).then((ok) => { if (ok) onHatched(); })}>Hatch {h.name}</button>;
  }
  const w = warmth(progress, now);
  return (
    <div>
      <p className="mb-2 flex items-start gap-2 text-[15px] leading-snug font-bold text-ink-2"><Portrait who={NEST_LINE.who} size={32} /><span><span className="sr-only">Saffra: </span>{NEST_LINE.text}</span></p>
      <div className="well h-3 overflow-hidden rounded-full" role="progressbar" aria-label="Warmth" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(w * 100)}><div className="h-full rounded-full bg-honey" style={{ width: `${Math.max(4, w * 100)}%` }} /></div>
      <p className="mt-1.5 text-sm font-bold text-ink-2">Ready in about {timeLeft(warmTimeLeft(progress, now))}, or sooner: every level you clear warms it by a third.</p>
    </div>
  );
}

/** Ember's evolution: the current form large, with its name and power, and every stage around it. */
function EvolutionPanel({ stage }: { stage: number }) {
  const cur = STAGES[stage]!;
  const power = cur.ability ? ABILITIES[cur.ability] : null;
  const next = STAGES[stage + 1];
  const nextLvl = next ? levelById(next.afterLevel) : null;
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
      <section className="tile flex shrink-0 flex-col items-center gap-2 p-5 text-center lg:w-[360px]" aria-label="Ember now">
        <Portrait who="ember" stage={stage} size={260} />
        <p className="text-base font-bold text-ink-3">Stage {stage + 1} of {STAGES.length}</p>
        <h3 className="-mt-1 text-[28px] leading-tight">{cur.name}</h3>
        <p className="text-base text-ink-2">{cur.blurb}</p>
        {power ? (
          <div className="well mt-1 flex w-full items-start gap-3 rounded-2xl p-3 text-left">
            <GameIcon name={ABILITY_ICON[power.id]} size={36} />
            <span>
              <span className="display block text-lg leading-tight">{power.name}</span>
              <span className="block text-[15px] text-ink-2">{power.desc} Once a level: Space, F or the gold button.</span>
            </span>
          </div>
        ) : (
          <p className="well mt-1 w-full rounded-2xl p-3 text-[15px] text-ink-2">No power yet. Beat the Knight Captain to grow horns.</p>
        )}
        {next && nextLvl && <p className="text-[15px] font-bold text-ink-2">Next: beat level {nextLvl.world}-{nextLvl.index}, {nextLvl.name}.</p>}
      </section>
      <ol className="grid grow grid-cols-2 content-start gap-3 sm:grid-cols-3 xl:grid-cols-4" aria-label="Ember's evolution">
        {STAGES.map((st) => {
          const got = st.stage <= stage;
          const lvl = st.afterLevel ? levelById(st.afterLevel) : null;
          const a = st.ability ? ABILITIES[st.ability] : null;
          return (
            <li key={st.stage} className={`tile flex flex-col items-center gap-1.5 p-3 text-center ${st.stage === stage ? 'outline-4 outline-honey' : ''}`} aria-current={st.stage === stage ? 'step' : undefined}>
              {got
                ? <Portrait who="ember" stage={st.stage} size={112} />
                : <span className="grid h-[112px] w-[112px] place-items-center rounded-full bg-well"><ArtImage d={{ ...portraitOf('ember', st.stage)!, clear: true }} size={104} plain imgClassName="opacity-55 brightness-0" /></span>}
              <span className="display text-base leading-tight">{got ? st.name : 'Not yet'}</span>
              <span className="text-[13px] leading-tight text-ink-3">
                {got ? (a ? a.name : 'Where it began') : lvl ? `Beat ${lvl.world}-${lvl.index}, ${lvl.name}` : ''}
              </span>
              <span className="sr-only">{got ? `Reached: ${st.name}` : `Locked. Beat level ${lvl?.world}-${lvl?.index} to evolve.`}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
