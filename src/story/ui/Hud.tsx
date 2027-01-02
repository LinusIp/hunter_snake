import { isLetter } from '../../ui/keys.ts';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Session } from '../../state/session.ts';
import { ABILITIES, SPEAKERS, type Line } from '../data.ts';
import { EGG_TOTAL, eggFound, eggsOnLevel } from '../logic.ts';
import type { Progress } from '../../shared/progress.ts';
import type { AbilityKind } from '../../game/engine.ts';
import { ArtImage, Portrait } from './Portrait.tsx';
import { eggIcon } from '../art.ts';
import { ABILITY_ICON } from './icons.ts';
import { GameIcon } from '../../ui/icons.tsx';

/** "12/33" with an egg: the egg counter, as a chip. Clickable when given onClick (opens the Nest). */
export function EggCounter({ n, onClick, className = '' }: { n: number; onClick?: () => void; className?: string }) {
  const label = `${n} of ${EGG_TOTAL} dragon eggs rescued`;
  const body = (
    <>
      <GameIcon name="egg" size={26} />
      <span className="num">{n}<span className="text-ink-3">/{EGG_TOTAL}</span></span>
    </>
  );
  if (!onClick) return <span className={`inline-flex items-center gap-1 ${className}`} role="img" aria-label={label}>{body}</span>;
  return (
    <button className={`inline-flex cursor-pointer items-center gap-1 ${className}`} onClick={onClick} aria-label={`${label}. Open the Nest`} title="The Nest: your rescued eggs">
      {body}
    </button>
  );
}

/**
 * A speaker's line shown over the game without stopping it: the level intro during the countdown, the outro on the
 * result screen. Lines longer than one are shown in turn. Tapping moves on; it hides by itself at the end.
 */
export function LineToast({ lines, stage, className = '', hold = 4200, onDone }: { lines: Line[]; stage: number; className?: string; hold?: number; onDone?: () => void }) {
  const [k, setK] = useState(0);
  const line = lines[k];
  useEffect(() => {
    setK(0);
  }, [lines]);
  useEffect(() => {
    if (!line) {
      onDone?.();
      return;
    }
    const t = window.setTimeout(() => setK((x) => x + 1), hold + line.text.length * 25);
    return () => window.clearTimeout(t);
  }, [line, hold, onDone]);
  if (!line) return null;
  const sp = SPEAKERS[line.who];
  return (
    <button
      key={k}
      className={`chip float-in pointer-events-auto flex max-w-[min(92vw,520px)] cursor-pointer items-center gap-3 rounded-[22px] py-2 pr-4 pl-2 text-left ${className}`}
      onClick={() => setK(k + 1)}
      aria-label={`${sp.name || 'Story'}: ${line.text}. Dismiss`}
    >
      <Portrait who={line.who} stage={stage} size={44} />
      <span className="min-w-0">
        {sp.name && <span className="display block text-[15px] leading-tight" style={{ color: sp.side === 'raider' ? '#b8351f' : undefined }}>{sp.name}</span>}
        <span className="block text-[15px] leading-snug font-bold">{line.text}</span>
      </span>
    </button>
  );
}

/**
 * The story ability button (one charge a level): Space, F or Shift on a keyboard. Hidden before the first
 * evolution.
 */
export function AbilityButton({ session, dpad, pads }: { session: Session; dpad: boolean; /** the two turn buttons are in the corners */ pads?: boolean }) {
  useSyncExternalStore(session.subscribe, session.getVersion);
  const s = session.state;
  const kind = s.ability as AbilityKind | null;
  useEffect(() => {
    if (!kind) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === ' ' || isLetter(e, 'f') || e.key === 'Shift') {
        e.preventDefault();
        session.ability();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [session, kind]);
  if (!kind) return null;
  const a = ABILITIES[kind];
  const icon = ABILITY_ICON[kind];
  const armed = kind === 'hop' && s.time < s.hopUntil;
  const left = s.abilityCharges;
  return (
    <button
      className={`pointer-events-auto absolute ${pads ? 'right-5 bottom-32 short:right-28 short:bottom-5' : dpad ? 'bottom-60 right-6' : 'bottom-6 right-6'} flex h-[72px] w-[72px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full ${left > 0 ? 'btn btn-gold' : 'chip opacity-60'} ${armed ? 'outline-4 outline-offset-2 outline-ink' : ''}`}
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      onPointerDown={(e) => {
        e.preventDefault();
        session.ability();
      }}
      disabled={left <= 0}
      aria-label={`${a.name}: ${a.desc} ${left > 0 ? (armed ? 'Armed.' : 'Ready.') : 'Used.'} Key: Space or F.`}
      title={`${a.name} (Space / F): ${a.desc}`}
    >
      <GameIcon name={icon} size={30} />
      <span className="text-[13px] leading-none font-extrabold">{armed ? 'Armed' : left > 0 ? a.name.split(' ')[0] : 'Used'}</span>
      {left > 0 && <span className="badge-dot" aria-hidden>{left}</span>}
    </button>
  );
}

/** "An egg is hidden here" for the level detail panel: which eggs a level holds and whether they're home. */
export function LevelEggs({ levelId, progress }: { levelId: number; progress: Progress }) {
  const eggs = eggsOnLevel(levelId);
  if (!eggs.length) return null;
  return (
    <ul className="mt-2 flex flex-col gap-1">
      {eggs.map((e) => {
        const got = eggFound(progress, e);
        return (
          <li key={e.id} className="flex items-center gap-1.5 text-[15px] font-bold">
            <ArtImage d={eggIcon(e.slot === 'golden')} size={28} className={got ? '' : 'opacity-50 grayscale'} />
            {got ? (e.slot === 'golden' ? 'Golden egg rescued' : 'Egg rescued') : e.slot === 'golden' ? 'A golden egg: win with 3 stars to rescue it' : 'A dragon egg: clear the level to rescue it'}
          </li>
        );
      })}
    </ul>
  );
}
