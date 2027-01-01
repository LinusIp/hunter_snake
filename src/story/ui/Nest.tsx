import { useState } from 'react';
import { Clapperboard } from 'lucide-react';
import { Screen } from '../../ui/common.tsx';
import { WORLDS, levelById } from '../../game/levels.ts';
import type { Progress } from '../../shared/progress.ts';
import { ABILITIES, HATCHLINGS, INTRO, STAGES } from '../data.ts';
import { eggCount, eggFound, eggsOfWorld, endingFor, hatched, seen, stageOf } from '../logic.ts';
import { ArtImage, Portrait } from './Portrait.tsx';
import { EggCounter } from './Hud.tsx';
import { eggIcon, hatchlingPortrait } from '../art.ts';
import type { StoryStep } from './StoryPlayer.tsx';

const SLOT_LABEL = { cart: 'Clear', golden: '3 stars on', boss: 'Beat' } as const;

/** The Nest: the egg gallery, the hatchlings, Ember's evolution and story replays. */
export function Nest({ progress, onBack, onReplay }: { progress: Progress; onBack: () => void; onReplay: (steps: StoryStep[]) => void }) {
  const [tab, setTab] = useState<'eggs' | 'ember'>('eggs');
  const n = eggCount(progress);
  const stage = stageOf(progress);
  return (
    <Screen
      title="The Nest"
      onBack={onBack}
      wide
      right={<EggCounter n={n} className="chip rounded-full px-3 py-1.5 text-lg" />}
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
                      <span className="display block text-lg leading-tight">{done ? `${h.name} hatched!` : 'Still an egg…'}</span>
                      {done && <span className="block text-sm text-ink-2">{h.look}</span>}
                    </span>
                  </div>
                  <ul className="flex gap-2" aria-label={`World ${h.world} eggs`}>
                    {eggs.map((e) => {
                      const got = eggFound(progress, e);
                      const lvl = levelById(e.levelId);
                      const how = `${SLOT_LABEL[e.slot]} ${lvl ? `${lvl.world}-${lvl.index}` : e.levelId}`;
                      return (
                        <li key={e.id} className={`flex grow flex-col items-center rounded-xl px-1 py-1.5 text-center ${got ? 'bg-[#ffe3a0]' : 'well'}`} title={how}>
                          <ArtImage d={eggIcon(e.slot === 'golden', got ? '#ffe3a0' : '#f4e5c5')} size={34} round={false} className={got ? '' : 'opacity-40 grayscale'} />
                          <span className="text-[13px] leading-tight font-bold text-ink-2">{got ? 'Rescued' : how}</span>
                          <span className="sr-only">{e.slot === 'golden' ? 'Golden egg' : 'Egg'}: {got ? 'rescued' : `not yet, ${how}`}</span>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col gap-4">
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7" aria-label="Ember's evolution">
              {STAGES.map((st) => {
                const got = st.stage <= stage;
                const lvl = st.afterLevel ? levelById(st.afterLevel) : null;
                const a = st.ability ? ABILITIES[st.ability] : null;
                return (
                  <li key={st.stage} className={`tile flex flex-col items-center gap-1 p-3 text-center ${st.stage === stage ? 'outline-4 outline-honey' : ''}`}>
                    <span className={got ? '' : 'opacity-30 grayscale'}><Portrait who="ember" stage={st.stage} size={56} /></span>
                    <span className="display text-base leading-tight">{got ? st.name : '???'}</span>
                    <span className="text-[13px] leading-tight text-ink-3">
                      {got ? (a ? a.name : st.blurb) : lvl ? `Beat ${lvl.world}-${lvl.index}` : ''}
                    </span>
                  </li>
                );
              })}
            </ol>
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
