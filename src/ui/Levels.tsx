import { useEffect, useMemo, useState } from 'react';
import { LEVELS, WORLDS, levelsOfWorld } from '../game/levels.ts';
import { objectiveText } from '../game/engine.ts';
import { THEMES } from '../game/themes.ts';
import { isUnlocked, totalStars } from '../shared/progress.ts';
import { useApp } from '../state/store.ts';
import { play } from '../audio/sfx.ts';
import type { LevelDef } from '../game/types.ts';
import { Screen, Stars } from './common.tsx';
import { CloudFog, Crown, Ghost, Lock, Shield, Shrink, Sparkles, Star, Swords, Target, Timer, Users, Zap, Crosshair, Lightbulb } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

function currentWorld(levels: Record<string, { stars: number }>): number {
  const firstOpen = LEVELS.find((l) => !((levels[String(l.id)]?.stars ?? 0) > 0));
  return firstOpen?.world ?? WORLDS.length;
}

function mechanicBadges(l: LevelDef): [LucideIcon, string][] {
  const b: [LucideIcon, string][] = [];
  if (l.knights) b.push([Swords, `${l.knights} knight${l.knights > 1 ? 's' : ''}`]);
  if (l.villagers) b.push([Users, `${l.villagers} villagers`]);
  if (l.guards.length) b.push([Shield, `${l.guards.length} guard${l.guards.length > 1 ? 's' : ''}`]);
  if (l.chasers) b.push([Crosshair, `${l.chasers} tracker${l.chasers > 1 ? 's' : ''}`]);
  if (l.ghosts) b.push([Ghost, `${l.ghosts} ghost${l.ghosts > 1 ? 's' : ''}`]);
  if (l.timeLimit) b.push([Timer, `${l.timeLimit}s limit`]);
  if (l.fog) b.push([CloudFog, 'Fog']);
  if (l.shrink) b.push([Shrink, 'Shrinking arena']);
  if (l.laser) b.push([Zap, 'Lasers']);
  if (l.powerups.length) b.push([Sparkles, 'Power-ups']);
  return b;
}

/** A round badge in the world's own colours, with its number: one icon style everywhere. */
export function WorldMedal({ world, size = 44, locked }: { world: number; size?: number; locked?: boolean }) {
  const w = WORLDS[world - 1];
  const t = w ? THEMES[w.theme] : THEMES.VALLEY;
  return (
    <span
      className="num grid shrink-0 place-items-center rounded-full font-bold text-white"
      style={{
        width: size, height: size, fontSize: size * 0.42,
        background: locked ? 'rgba(255,255,255,0.08)' : `linear-gradient(160deg, ${t.art.boardA}, ${t.art.trim})`,
        boxShadow: locked ? 'inset 0 0 0 1px rgba(255,255,255,0.12)' : `inset 0 -3px 0 rgba(0,0,0,0.25), inset 0 0 0 2px rgba(255,255,255,0.25)`,
        textShadow: '0 1px 0 rgba(0,0,0,0.45)',
      }}
      aria-hidden
    >
      {locked ? <Lock size={size * 0.4} strokeWidth={2} className="text-slate-400" /> : world}
    </span>
  );
}

export function LevelSelect({ onBack, onPlay }: { onBack: () => void; onPlay: (id: number) => void }) {
  const { progress } = useApp();
  const [world, setWorld] = useState(() => currentWorld(progress.levels));
  const [picked, setPicked] = useState<LevelDef | null>(null);
  const levels = useMemo(() => levelsOfWorld(world), [world]);
  const w = WORLDS[world - 1];
  const theme = w ? THEMES[w.theme] : THEMES.VALLEY;
  const worldStars = levels.reduce((n, l) => n + (progress.levels[String(l.id)]?.stars ?? 0), 0);
  const worldOpen = isUnlocked(progress, levels[0]?.id ?? 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (picked) return;
      if (e.key === 'ArrowRight' || e.key === ']') setWorld((x) => Math.min(WORLDS.length, x + 1));
      if (e.key === 'ArrowLeft' || e.key === '[') setWorld((x) => Math.max(1, x - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picked]);

  return (
    <Screen
      title="Select level"
      onBack={onBack}
      right={<span className="num flex items-center gap-1 text-sm font-semibold text-yellow-300"><Star size={15} fill="currentColor" strokeWidth={0} />{totalStars(progress)}/{LEVELS.length * 3}</span>}
    >
      <div className="scroll-area grow p-3 sm:p-5">
        {/* world picker */}
        <div className="mb-3 flex gap-2 overflow-x-auto pb-2">
          {WORLDS.map((x) => {
            const open = isUnlocked(progress, (x.id - 1) * 10 + 1);
            const stars = levelsOfWorld(x.id).reduce((n, l) => n + (progress.levels[String(l.id)]?.stars ?? 0), 0);
            return (
              <button
                key={x.id}
                onClick={() => {
                  play('click');
                  setWorld(x.id);
                }}
                className={`lift flex shrink-0 flex-col items-center gap-1 rounded-2xl border px-2.5 py-2 ${world === x.id ? 'border-white/40 bg-white/12' : 'border-white/8 bg-black/25'}`}
                aria-label={`World ${x.id}: ${x.name}${open ? '' : ', locked'}`}
                aria-pressed={world === x.id}
              >
                <WorldMedal world={x.id} size={40} locked={!open} />
                <span className="num flex items-center gap-0.5 text-xs font-semibold text-yellow-300"><Star size={11} fill="currentColor" strokeWidth={0} />{stars}</span>
              </button>
            );
          })}
        </div>

        {w && (
          <div className="mb-4 rounded-3xl p-5" style={{ background: `linear-gradient(120deg, ${theme.art.skyTop}, ${theme.art.trim})`, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15)' }}>
            <div className="flex items-center gap-4">
              <WorldMedal world={w.id} size={56} />
              <div className="min-w-0 grow">
                <p className="num text-xs font-semibold tracking-[0.16em] text-white/80 uppercase">World {w.id}</p>
                <h3 className="text-2xl font-semibold text-white">{w.name}</h3>
                <p className="text-sm text-white/85">{w.mechanic}. {w.blurb}</p>
              </div>
              <div className="num flex shrink-0 items-center gap-1 rounded-full bg-black/30 px-3 py-1 text-sm font-semibold text-yellow-200"><Star size={14} fill="currentColor" strokeWidth={0} />{worldStars}/30</div>
            </div>
          </div>
        )}
        {!worldOpen && <p className="mb-3 text-center text-sm text-slate-400">Beat the boss of world {world - 1} to open this world.</p>}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
          {levels.map((l) => {
            const open = isUnlocked(progress, l.id);
            const rec = progress.levels[String(l.id)];
            const isNext = open && !rec?.stars;
            return (
              <button
                key={l.id}
                disabled={!open}
                onClick={() => {
                  play('click');
                  setPicked(l);
                }}
                aria-label={`Level ${world}-${l.index}: ${l.name}${open ? `, ${rec?.stars ?? 0} stars` : ', locked'}`}
                className={`lift relative flex min-h-28 flex-col items-start gap-1 rounded-2xl border p-3 text-left ${open ? (l.boss_level ? 'border-rose-400/35 bg-[#2a1220]' : 'border-white/10 bg-[#161d33]') : 'cursor-not-allowed border-white/5 bg-[#111729] opacity-60'} ${isNext ? 'ring-2 ring-emerald-400/80' : ''}`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className={`num grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${l.boss_level ? 'bg-rose-500/90 text-white' : 'bg-white/10 text-white'}`}>
                    {!open ? <Lock size={14} /> : l.boss_level ? <Crown size={15} strokeWidth={2} /> : l.index}
                  </span>
                  {isNext && <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-950">NEXT</span>}
                </div>
                <p className="display mt-1 line-clamp-2 text-base font-semibold leading-tight">{l.name}</p>
                <span className="mt-auto"><Stars n={rec?.stars ?? 0} size="text-sm" /></span>
              </button>
            );
          })}
        </div>
      </div>

      {picked && (
        <div className="pointer-events-auto absolute inset-0 z-20 grid place-items-center bg-[#05070f]/75 p-4 backdrop-blur-[2px]" onClick={() => setPicked(null)}>
          <div className="panel float-in w-full max-w-sm rounded-3xl p-6 text-center" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={picked.name}>
            <div className="flex justify-center"><WorldMedal world={picked.world} size={60} /></div>
            <p className="num mt-3 text-xs font-semibold tracking-[0.16em] text-emerald-300 uppercase">World {picked.world} · Level {picked.index}</p>
            <h3 className="mt-1 text-2xl font-semibold">{picked.name}</h3>
            <p className="mt-3 flex items-center justify-center gap-2 text-base font-semibold text-amber-200"><Target size={18} />{objectiveText(picked)}</p>
            {picked.tip && <p className="mt-2 flex items-start justify-center gap-2 text-sm text-slate-300"><Lightbulb size={16} className="mt-0.5 shrink-0 text-amber-300" />{picked.tip}</p>}
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {mechanicBadges(picked).map(([Icon, label]) => (
                <span key={label} className="flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1 text-xs text-slate-200"><Icon size={13} strokeWidth={2} />{label}</span>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-white/5 py-2"><Stars n={2} size="text-sm" /><p className="num mt-0.5 text-slate-300">{picked.stars[0].toLocaleString()} pts</p></div>
              <div className="rounded-xl bg-white/5 py-2"><Stars n={3} size="text-sm" /><p className="num mt-0.5 text-slate-300">{picked.stars[1].toLocaleString()} pts</p></div>
            </div>
            {progress.levels[String(picked.id)] && (
              <p className="mt-1 text-xs text-slate-300">Best: <b>{progress.levels[String(picked.id)]?.best.toLocaleString()}</b> <Stars n={progress.levels[String(picked.id)]?.stars ?? 0} size="text-xs" /></p>
            )}
            <div className="mt-5 flex flex-col gap-2">
              <button className="btn btn-primary py-3 text-lg" autoFocus onClick={() => onPlay(picked.id)}>Start level</button>
              <button className="btn py-2 text-sm text-slate-300" onClick={() => setPicked(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </Screen>
  );
}
