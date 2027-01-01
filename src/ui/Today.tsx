/**
 * The day's reasons to play (docs/retention.md): three quests, the seven-day track with its shields, egg shards and the
 * daily challenge. Calm on purpose: rewards arrive by themselves, nothing counts down in red.
 */
import { useEffect, useState } from 'react';
import { claimDailyReward, swapQuest, useApp } from '../state/store.ts';
import { useMemo } from 'react';
import { canClaimDaily } from '../shared/progress.ts';
import { DAILY_REWARDS } from '../shared/catalog.ts';
import { CHALLENGE_AFTER, MAX_SHIELDS, QUEST_COINS, localDay, nextStreak, questDef, type Quest } from '../shared/habits.ts';
import { challengeDay, challengeIdAt, challengeLevel } from '../game/challenge.ts';
import { objectiveText } from '../game/engine.ts';
import { play } from '../audio/sfx.ts';
import { Burst, Coin, Stars, WorldEmblem } from './common.tsx';
import { GameIcon } from './icons.tsx';
import { Check, ChevronRight, Lock, Moon, Play, RefreshCw, Trophy } from 'lucide-react';
import { nextUp, type Goal, type GoalKind } from '../shared/next-up.ts';
import { SHARDS_PER_EGG, SHARD_COINS, allEggsHome } from '../shared/nest.ts';
import { EGGS } from '../story/data.ts';
import { eggFound } from '../story/logic.ts';
import { WORLDS } from '../game/levels.ts';
import { nest } from '../state/store.ts';
import type { IconName } from './icons.tsx';
import { EVENT_GOAL, eventAt, eventPoints, type EventReward } from '../shared/events.ts';
import { EVENT_LINES } from '../story/data.ts';
import { Portrait } from '../story/ui/Portrait.tsx';
import { ITEM_BY_ID } from '../shared/catalog.ts';
import { ItemSwatch } from './common.tsx';
import { isUnlocked } from '../shared/progress.ts';

const SLOT = ['Easy', 'Medium', 'Hard'] as const;
const SLOT_PAINT = ['#62c24a', '#4aa8e8', '#a466f5'] as const;

/** Today's challenge, and how the player stands on it. */
export function useChallenge() {
  const { progress } = useApp();
  const id = challengeIdAt(Date.now());
  const level = challengeLevel(id)!;
  const open = (progress.levels[String(CHALLENGE_AFTER)]?.stars ?? 0) > 0;
  const today = progress.habit.challenge.day === challengeDay(id);
  return { id, level, open, cleared: today, stars: today ? progress.habit.challenge.stars : 0, best: today ? progress.habit.challenge.best : 0 };
}

/** A small ring that fills as a quest goes; a check when it's done. */
function QuestRing({ q, slot, size = 40 }: { q: Quest; slot: number; size?: number }) {
  const def = questDef(q.id);
  const k = q.done ? 1 : Math.min(1, q.n / Math.max(1, def?.need ?? 1));
  const c = SLOT_PAINT[slot] ?? '#62c24a';
  const r = 16;
  const len = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="20" cy="20" r={r} fill={q.done ? c : '#fffdf7'} stroke="#e2cda3" strokeWidth="4" />
        <circle cx="20" cy="20" r={r} fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${k * len} ${len}`} />
      </svg>
      {q.done ? <Check size={size * 0.45} strokeWidth={3.5} className="relative text-white" aria-hidden /> : <span className="num relative text-[13px] text-ink-2" aria-hidden>{slot + 1}</span>}
    </span>
  );
}

/** The menu's "Today" card: three quest rings and the challenge. Compact on phones, fuller beside the menu on wide screens. */
export function TodayCard({ onOpen, onChallenge, onGoal }: { onOpen: () => void; onChallenge: (id: number) => void; onGoal?: (g: Goal) => void }) {
  // the "Continue" button already covers the next level
  const top = useGoals(3).find((g) => g.kind !== 'level');
  const { progress } = useApp();
  const quests = progress.habit.quests;
  const done = quests.filter((q) => q.done).length;
  const ch = useChallenge();
  const claim = canClaimDaily(progress, Date.now());
  return (
    <div className="chip float-in overflow-hidden rounded-[20px] p-0">
    <div className="flex items-stretch">
      <button className="lift flex min-h-[60px] min-w-0 grow items-center gap-2.5 py-2 pr-2 pl-3 text-left" onClick={onOpen} aria-label={`Today: ${done} of ${quests.length} quests done${claim ? ', daily reward ready' : ''}. Open`}>
        <span className="relative shrink-0">
          <GameIcon name="calendar" size={34} />
          {claim && <span className="badge-dot !top-[-4px] !right-[-4px] !h-4 !min-w-4 !p-0" aria-hidden />}
        </span>
        <span className="min-w-0">
          <span className="display block text-[15px] leading-tight">Today</span>
          <span className="num block text-sm leading-tight whitespace-nowrap text-ink-3">{done}/{quests.length} quests</span>
        </span>
        <span className="ml-auto flex -space-x-1.5 short:max-[900px]:hidden">{quests.map((q, i) => <QuestRing key={q.id} q={q} slot={questDef(q.id)?.slot ?? i} size={30} />)}</span>
      </button>
      {ch.open && (
        <button
          className="lift flex shrink-0 items-center gap-2 border-l-2 border-line py-2 pr-3 pl-2.5 text-left"
          onClick={() => { play('click'); onChallenge(ch.id); }}
          aria-label={`Daily challenge: ${ch.level.name}, ${objectiveText(ch.level)}. ${ch.cleared ? `${ch.stars} stars today. Play again` : 'Play'}`}
        >
          <span className="hidden min-w-0 sm:block">
            <span className="display block max-w-[9rem] truncate text-[15px] leading-tight">{ch.level.name}</span>
            <span className="block">{ch.cleared ? <Stars n={ch.stars} size={14} /> : <span className="text-sm font-bold text-ink-3">Daily challenge</span>}</span>
          </span>
          <span className="sm:hidden">{ch.cleared ? <Stars n={ch.stars} size={13} /> : <span className="display text-sm">Challenge</span>}</span>
          <span className="btn btn-primary pointer-events-none h-10 min-h-10 w-10 rounded-xl p-0"><Play size={18} fill="currentColor" strokeWidth={0} /></span>
        </button>
      )}
    </div>
    {/* phones: the nearest "next up" goal rides along; wider screens have their own card */}
    {top && onGoal && <div className="border-t-2 border-line px-3 lg:hidden"><GoalRow g={top} onGoal={onGoal} dense /></div>}
    </div>
  );
}

/** The Today panel: the seven-day track, the quests with their swap, the challenge and the egg shards. */
export function TodayPanel({ onClose, onChallenge, onDailyBoard, onEventWorld }: { onClose: () => void; onChallenge: (id: number) => void; onDailyBoard: () => void; onEventWorld: (world: number) => void }) {
  const { progress, busy } = useApp();
  const h = progress.habit;
  const now = Date.now();
  const can = canClaimDaily(progress, now);
  const today = localDay(now, h.tz);
  const next = can ? nextStreak(progress.daily.last, progress.daily.streak, h.shields, today).streak : progress.daily.streak;
  const [got, setGot] = useState<number | null>(null);
  const ch = useChallenge();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const at = Math.min(7, Math.max(1, next));

  return (
    <div className="scrim pointer-events-auto absolute inset-0 z-30 grid place-items-center overflow-y-auto p-3 sm:p-4" onClick={onClose}>
      <div className="panel float-in relative mt-9 mb-3 w-full max-w-[520px] px-4 pt-11 pb-4 sm:px-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Today">
        <div className="absolute inset-x-0 -top-7 flex justify-center"><h2 className="ribbon text-[28px]">Today</h2></div>

        {/* the seven-day track */}
        <section aria-label="Daily reward">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg">Daily reward</h3>
            <span className="flex items-center gap-1 text-sm font-bold text-ink-2" aria-label={`${h.shields} of ${MAX_SHIELDS} streak shields`}>
              {Array.from({ length: MAX_SHIELDS }, (_, i) => <GameIcon key={i} name="shield" size={24} className={i < h.shields ? '' : 'opacity-30 grayscale'} />)}
              <span className="ml-1">Shields</span>
            </span>
          </div>
          <ol className="mt-2 grid grid-cols-7 gap-1.5">
            {DAILY_REWARDS.map((c, i) => {
              const day = i + 1;
              const taken = day < at || (day === at && (!can || got !== null));
              const isToday = day === at && !taken;
              return (
                <li key={i} className="relative flex flex-col items-center gap-0.5 rounded-[14px] pt-1.5 pb-1.5" aria-label={`Day ${day}: ${c} coins${taken ? ', collected' : isToday ? ', today' : ''}`}
                  style={{ background: isToday ? 'linear-gradient(#ffe285, #ffc43d 60%)' : taken ? '#d5edbb' : 'var(--color-well)', boxShadow: isToday ? 'inset 0 -4px 0 rgba(160,90,0,0.35), 0 0 0 3px #3b2415' : 'inset 0 -4px 0 rgba(120,90,40,0.16)' }}>
                  <span className="text-[11px] font-bold text-ink-2">{isToday ? 'Today' : `Day ${day}`}</span>
                  <span className="relative grid place-items-center">
                    <GameIcon name={day === 7 ? 'chest' : 'coin'} size={day === 7 ? 30 : 24} className={taken ? 'opacity-40' : ''} />
                    {taken && <span className="absolute grid h-5 w-5 place-items-center rounded-full bg-leaf text-[#0f2e0c]"><Check size={12} strokeWidth={4} /></span>}
                  </span>
                  <span className="num text-[13px]">{c}</span>
                </li>
              );
            })}
          </ol>
          {got !== null ? (
            <p className="relative mt-3 flex min-h-[52px] items-center justify-center"><Burst n={14} dist={90} /><span className="pop display flex items-center gap-2 text-2xl">+<Coin n={got} size={34} /></span></p>
          ) : can ? (
            <button className="btn btn-gold btn-hero mt-3 min-h-[56px] w-full text-[22px]" autoFocus onClick={async () => { const c = await claimDailyReward(); if (c) { play('buy'); setGot(c); } }}>
              Collect <Coin n={DAILY_REWARDS[at - 1]!} />
            </button>
          ) : (
            <p className="mt-2 text-center text-[15px] font-bold text-ink-2">Collected. Day {Math.min(7, progress.daily.streak + 1)} is tomorrow.</p>
          )}
          <p className="mt-1.5 text-center text-sm text-ink-3">Miss a day and a shield covers it, or the track steps back one day.</p>
        </section>

        {/* quests */}
        <section className="mt-5" aria-label="Quests">
          <div className="flex items-center justify-between">
            <h3 className="text-lg">Quests</h3>
          </div>
          <ul className="stagger mt-2 grid gap-2">
            {h.quests.map((q, i) => {
              const def = questDef(q.id);
              if (!def) return null;
              const k = q.done ? 1 : Math.min(1, q.n / def.need);
              const shown = def.need > 50 ? `${Math.min(q.n, def.need).toLocaleString()} / ${def.need.toLocaleString()}` : `${Math.min(q.n, def.need)}/${def.need}`;
              return (
                <li key={q.id} className={`flex items-center gap-3 rounded-[18px] p-2.5 pr-3 ${q.done ? 'bg-[#e6f4d7] shadow-[inset_0_0_0_2px_#9be27f]' : 'tile'}`}>
                  <QuestRing q={q} slot={def.slot} size={42} />
                  <div className="min-w-0 grow">
                    <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-ink-3"><span style={{ color: SLOT_PAINT[def.slot] === '#62c24a' ? '#2f7d2c' : SLOT_PAINT[def.slot] === '#4aa8e8' ? '#1f6da3' : '#6b36b8' }}>{SLOT[def.slot]}</span></p>
                    <p className="display text-base leading-tight">{def.text}</p>
                    {!q.done && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="well h-2.5 grow overflow-hidden rounded-full" role="progressbar" aria-valuemin={0} aria-valuemax={def.need} aria-valuenow={Math.min(q.n, def.need)} aria-label={def.text}>
                          <div className="h-full rounded-full" style={{ width: `${k * 100}%`, background: SLOT_PAINT[def.slot] }} />
                        </div>
                        <span className="num shrink-0 text-xs text-ink-2">{shown}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="flex items-center gap-1">
                      <Coin n={QUEST_COINS[def.slot]} className={`text-[15px] ${q.done ? 'opacity-60' : ''}`} />
                      {def.slot === 2 && <GameIcon name="shard" size={22} label="and an egg shard" className={q.done ? 'opacity-60' : ''} />}
                    </span>
                    {q.done ? <span className="flex items-center gap-1 text-sm font-bold text-leaf-deep"><Check size={15} strokeWidth={3.5} />Done</span>
                      : !h.rerolled && (
                        <button className="btn h-9 min-h-9 gap-1 rounded-xl px-2.5 text-sm" disabled={busy} onClick={() => { play('click'); void swapQuest(i); }} aria-label={`Swap "${def.text}" for another ${SLOT[def.slot].toLowerCase()} quest`}>
                          <RefreshCw size={14} strokeWidth={3} />Swap
                        </button>
                      )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-sm text-ink-3">{h.rerolled ? 'Swap used today. ' : 'One free swap a day. '}Rewards arrive by themselves. Finish all three on three days for a streak shield.</p>
          <ShardTrade />
        </section>

        <EventCard onWorld={onEventWorld} />

        {/* the daily challenge */}
        <section className="mt-5" aria-label="Daily challenge">
          <h3 className="text-lg">Daily challenge</h3>
          {ch.open ? (
            <div className="tile mt-2 flex items-center gap-3 p-3">
              <WorldEmblem world={ch.level.world} size={48} />
              <div className="min-w-0 grow">
                <p className="display truncate text-lg leading-tight">{ch.level.name}</p>
                <p className="text-sm font-bold text-ink-2">{objectiveText(ch.level)} · same board for everyone</p>
                <p className="mt-0.5 flex items-center gap-2 text-sm text-ink-3">{ch.cleared ? <><Stars n={ch.stars} size={15} /><span className="num">Best {ch.best.toLocaleString()}</span></> : 'Not played yet today'}</p>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                <button className="btn btn-primary min-h-11 px-4 text-base" onClick={() => onChallenge(ch.id)}><Play size={16} fill="currentColor" strokeWidth={0} />{ch.cleared ? 'Again' : 'Play'}</button>
                <button className="btn min-h-10 px-3 text-sm" onClick={onDailyBoard}><Trophy size={15} strokeWidth={2.75} />Board</button>
              </div>
            </div>
          ) : (
            <p className="well mt-2 flex items-center gap-2 rounded-2xl px-4 py-3 text-[15px] text-ink-2"><Lock size={18} strokeWidth={2.75} className="shrink-0" />Opens once you clear level 1-{CHALLENGE_AFTER}.</p>
          )}
        </section>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-sm text-ink-3"><Moon size={15} strokeWidth={2.5} />New quests tomorrow</p>
        <button className="btn btn-plain mt-1 w-full text-base" onClick={onClose} autoFocus={!can}>Close</button>
      </div>
    </div>
  );
}


// ------------------------------------------------------------------ next up

const GOAL_ICON: Record<GoalKind, IconName> = { level: 'star', star: 'star', evolution: 'flame', skin: 'bag', quest: 'calendar', hatch: 'egg', challenge: 'trophy', feat: 'target' };

export function useGoals(max = 3): Goal[] {
  const { progress } = useApp();
  return useMemo(() => nextUp(progress, Date.now(), max), [progress, max]);
}

/** One "next up" goal: what it is, how near, and a tap that leads to it. */
export function GoalRow({ g, onGoal, dense = false }: { g: Goal; onGoal: (g: Goal) => void; dense?: boolean }) {
  const k = Math.min(1, g.n / Math.max(1, g.need));
  return (
    <button className={`lift flex w-full min-w-0 items-center gap-2.5 text-left ${dense ? 'min-h-11 py-1' : 'min-h-[52px] py-1.5'}`} onClick={() => { play('click'); onGoal(g); }} aria-label={`${g.text}${g.need > 1 ? `, ${Math.round(k * 100)} percent` : ''}`}>
      <GameIcon name={GOAL_ICON[g.kind]} size={dense ? 28 : 32} />
      <span className="min-w-0 grow">
        <span className={`display block truncate leading-tight ${dense ? 'text-sm' : 'text-[15px]'}`}>{g.text}</span>
        {g.need > 1 && <span className="well mt-1 block h-2 overflow-hidden rounded-full"><span className="block h-full rounded-full" style={{ width: `${k * 100}%`, background: 'linear-gradient(#9be27f, #62c24a 60%)' }} /></span>}
      </span>
      <ChevronRight size={18} strokeWidth={3} className="shrink-0 text-ink-3" />
    </button>
  );
}

/** The menu's "Next up" card on wider screens. */
export function NextUpCard({ onGoal }: { onGoal: (g: Goal) => void }) {
  const goals = useGoals(3);
  if (!goals.length) return null;
  return (
    <section className="chip float-in w-[320px] rounded-[20px] px-3.5 pt-2.5 pb-1.5" aria-label="Next up">
      <h3 className="text-base">Next up</h3>
      <div className="divide-y-2 divide-line">{goals.map((g) => <GoalRow key={g.kind + g.text} g={g} onGoal={onGoal} />)}</div>
    </section>
  );
}

// ------------------------------------------------------------------ egg shards

/** Five shards make an egg (of a world you have reached), or coins once every egg is home. */
export function ShardTrade() {
  const { progress, busy } = useApp();
  const [choosing, setChoosing] = useState(false);
  const shards = progress.habit.shards;
  const full = allEggsHome(progress);
  const eggs = EGGS.filter((e) => !eggFound(progress, e) && (progress.levels[String((e.world - 1) * 10 + 1)]?.stars ?? 0) > 0);
  const enough = shards >= SHARDS_PER_EGG;
  const can = enough && (full || eggs.length > 0);
  return (
    <div className="well mt-2 rounded-2xl p-3">
      <div className="flex items-center gap-3">
        <GameIcon name="shard" size={36} />
        <div className="min-w-0 grow">
          <p className="display text-[15px] leading-tight">{shards} egg shard{shards === 1 ? '' : 's'}</p>
          <div className="mt-1 flex gap-1" aria-hidden>{Array.from({ length: SHARDS_PER_EGG }, (_, i) => <span key={i} className="h-2 grow rounded-full" style={{ background: i < shards ? '#a466f5' : '#e2cda3' }} />)}</div>
        </div>
        <button className={`btn ${can ? 'btn-gold' : ''} min-h-11 shrink-0 px-3 text-sm`} disabled={!can || busy} onClick={() => (full ? void nest({ do: 'shards', egg: '' }).then((ok) => ok && play('buy')) : setChoosing((c) => !c))}>
          {full ? <>Trade for <Coin n={SHARD_COINS} /></> : <><GameIcon name="egg" size={20} />Trade {SHARDS_PER_EGG} for an egg</>}
        </button>
      </div>
      {!enough && <p className="mt-1.5 text-sm text-ink-3">The hard quest gives one shard a day.</p>}
      {enough && !full && eggs.length === 0 && <p className="mt-1.5 text-sm text-ink-3">Every egg of the worlds you've reached is home. Reach a new world to trade.</p>}
      {choosing && can && !full && (
        <ul className="mt-2 grid max-h-52 gap-1.5 overflow-y-auto" aria-label="Choose an egg">
          {eggs.map((e) => (
            <li key={e.id}>
              <button className="btn min-h-11 w-full justify-start px-2.5 text-[15px]" disabled={busy} onClick={async () => { if (await nest({ do: 'shards', egg: e.id })) { play('buy'); setChoosing(false); } }}>
                <WorldEmblem world={e.world} size={28} />
                <span className="truncate">{WORLDS[e.world - 1]?.name}: {e.slot === 'golden' ? 'golden egg' : e.slot === 'boss' ? "boss's egg" : 'cart egg'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ the weekly event

function RewardChip({ r, got }: { r: EventReward; got: boolean }) {
  const item = r.item ? ITEM_BY_ID.get(r.item) : undefined;
  const label = r.coins ? `${r.coins} coins` : r.shard ? 'an egg shard' : item ? `the ${item.name} skin` : '';
  return (
    <li className={`relative flex flex-col items-center gap-0.5 rounded-[14px] px-1 pt-1.5 pb-1 ${item ? 'bg-[#fff0c2] shadow-[inset_0_0_0_2px_#ffc43d]' : 'well'}`} aria-label={`${r.at} points: ${label}${got ? ', earned' : ''}`}>
      <span className={`grid h-8 place-items-center ${got ? 'opacity-45' : ''}`}>
        {r.coins ? <GameIcon name="coin" size={26} /> : r.shard ? <GameIcon name="shard" size={28} /> : item ? <ItemSwatch item={item} size={26} /> : null}
      </span>
      <span className="num text-[11px] leading-none text-ink-2">{r.coins ?? (r.shard ? '1' : 'Skin')}</span>
      <span className="num text-[10px] leading-none text-ink-3">{r.at} pts</span>
      {got && <span className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-leaf text-[#0f2e0c] shadow-[0_0_0_2px_#fff6e1]"><Check size={12} strokeWidth={4} /></span>}
    </li>
  );
}

/** This week's event: who hosts it, the points so far and the row of rewards that ends in a skin. */
export function EventCard({ onWorld }: { onWorld: (world: number) => void }) {
  const { progress } = useApp();
  const now = Date.now();
  const e = eventAt(now);
  const pts = eventPoints(progress, now);
  const line = EVENT_LINES[e.id as keyof typeof EVENT_LINES];
  const open = isUnlocked(progress, (e.world - 1) * 10 + 1);
  const k = Math.min(1, pts / EVENT_GOAL);
  return (
    <section className="mt-5" aria-label={`This week: ${e.name}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg">This week</h3>
        <span className="text-sm font-bold text-ink-3">until Sunday</span>
      </div>
      <div className="tile mt-2 overflow-hidden p-3">
        <button className="lift flex w-full items-start gap-3 text-left disabled:cursor-default" disabled={!open} onClick={() => { play('click'); onWorld(e.world); }} aria-label={`${e.name}. ${open ? `Open ${WORLDS[e.world - 1]?.name}, double coins there` : 'Its world is not open yet'}`}>
          {line ? <Portrait who={line.who} size={52} /> : <WorldEmblem world={e.world} size={52} />}
          <span className="min-w-0 grow">
            <span className="display block text-lg leading-tight">{e.name}</span>
            {line && <span className="mt-0.5 block text-sm leading-snug text-ink-2">“{line.text}”</span>}
            <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm font-bold">
              <WorldEmblem world={e.world} size={22} />
              <span>{WORLDS[e.world - 1]?.name}</span>
              <span className="rounded-full bg-honey px-2 py-px text-[12px] text-[#43260a] shadow-[0_2px_0_#c07a0c]">Double coins</span>
              {open && <ChevronRight size={16} strokeWidth={3} className="text-ink-3" />}
            </span>
          </span>
        </button>
        <div className="mt-3 flex items-center gap-2">
          <div className="well h-3 grow overflow-hidden rounded-full" role="progressbar" aria-valuemin={0} aria-valuemax={EVENT_GOAL} aria-valuenow={Math.min(pts, EVENT_GOAL)} aria-label="Event points">
            <div className="h-full rounded-full" style={{ width: `${k * 100}%`, background: 'linear-gradient(#ffe07a, #ffc43d 60%)' }} />
          </div>
          <span className="num shrink-0 text-sm">{Math.min(pts, EVENT_GOAL)}/{EVENT_GOAL} pts</span>
        </div>
        <ol className="mt-2 grid grid-cols-5 gap-1.5">{e.rewards.map((r) => <RewardChip key={r.at} r={r} got={pts >= r.at} />)}</ol>
        <p className="mt-2 text-sm text-ink-3">Every level you clear counts{open ? `, and twice in ${WORLDS[e.world - 1]?.name}` : ''}.</p>
      </div>
    </section>
  );
}
