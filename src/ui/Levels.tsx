import { useEffect, useMemo, useState } from 'react';
import { LEVELS, WORLDS, levelsOfWorld } from '../game/levels.ts';
import { objectiveText } from '../game/engine.ts';
import { THEMES } from '../game/themes.ts';
import { isUnlocked, totalStars } from '../shared/progress.ts';
import { useApp } from '../state/store.ts';
import { play } from '../audio/sfx.ts';
import type { LevelDef } from '../game/types.ts';
import { Screen, Stars } from './common.tsx';

function currentWorld(levels: Record<string, { stars: number }>): number {
  const firstOpen = LEVELS.find((l) => !((levels[String(l.id)]?.stars ?? 0) > 0));
  return firstOpen?.world ?? WORLDS.length;
}

function mechanicBadges(l: LevelDef): string[] {
  const b: string[] = [];
  if (l.knights) b.push(`⚔️ ${l.knights}`);
  if (l.villagers) b.push(`🧑‍🌾 ${l.villagers}`);
  if (l.guards.length) b.push(`💂 ${l.guards.length}`);
  if (l.chasers) b.push(`🏹 ${l.chasers}`);
  if (l.ghosts) b.push(`👻 ${l.ghosts}`);
  if (l.timeLimit) b.push(`⏱ ${l.timeLimit}s`);
  if (l.fog) b.push('🌫️ fog');
  if (l.shrink) b.push('🔻 shrink');
  if (l.laser) b.push('🔴 lasers');
  if (l.powerups.length) b.push('✨ power-ups');
  return b;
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
      title="SELECT LEVEL"
      onBack={onBack}
      right={<span className="text-sm font-bold text-yellow-300">★ {totalStars(progress)}/{LEVELS.length * 3}</span>}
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
                className={`flex shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-xs transition-all ${world === x.id ? 'border-emerald-400 bg-emerald-500/20' : 'border-white/10 bg-black/30 hover:bg-white/10'} ${open ? '' : 'opacity-50'}`}
                aria-label={`World ${x.id}: ${x.name}`}
              >
                <span className="text-2xl">{open ? x.icon : '🔒'}</span>
                <span className="mt-1 font-bold">W{x.id}</span>
                <span className="text-[10px] text-yellow-300">★{stars}</span>
              </button>
            );
          })}
        </div>

        {w && (
          <div className="mb-4 rounded-2xl p-4" style={{ background: `linear-gradient(135deg, ${theme.sky}cc, ${theme.ground}99)` }}>
            <div className="flex items-center gap-3">
              <span className="text-4xl drop-shadow">{w.icon}</span>
              <div className="grow">
                <p className="pixel-font text-xs text-white drop-shadow sm:text-sm">WORLD {w.id}</p>
                <p className="text-lg font-extrabold text-white drop-shadow sm:text-xl">{w.name}</p>
                <p className="text-xs font-semibold text-white/90 drop-shadow">{w.mechanic} — {w.blurb}</p>
              </div>
              <div className="text-right text-sm font-bold text-yellow-200 drop-shadow">★ {worldStars}/30</div>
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
                className={`relative flex flex-col items-start rounded-xl border p-3 text-left transition-all ${open ? 'border-white/10 bg-black/45 hover:scale-[1.03] hover:border-emerald-400/60 hover:bg-black/60' : 'cursor-not-allowed border-white/5 bg-black/30 opacity-45'} ${l.boss_level ? 'col-span-2 sm:col-span-1 border-red-400/40 bg-red-950/40' : ''} ${isNext ? 'ring-2 ring-emerald-400/70' : ''}`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-2xl">{open ? l.icon : '🔒'}</span>
                  <span className="font-mono text-[10px] text-slate-400">{world}-{l.index}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm font-bold leading-tight">{l.name}</p>
                <Stars n={rec?.stars ?? 0} size="text-sm" />
                {isNext && <span className="absolute -top-2 right-2 rounded-full bg-emerald-500 px-2 text-[10px] font-extrabold text-emerald-950">NEW</span>}
                {l.boss_level && <span className="absolute -top-2 left-2 rounded-full bg-red-500 px-2 text-[10px] font-extrabold">BOSS</span>}
              </button>
            );
          })}
        </div>
      </div>

      {picked && (
        <div className="pointer-events-auto absolute inset-0 z-20 grid place-items-center bg-black/50 p-4" onClick={() => setPicked(null)}>
          <div className="panel float-in w-full max-w-sm rounded-3xl p-6 text-center" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={picked.name}>
            <div className="text-5xl">{picked.icon}</div>
            <p className="pixel-font mt-2 text-[10px] text-emerald-400">WORLD {picked.world} · LEVEL {picked.index}</p>
            <h3 className="mt-1 text-xl font-extrabold">{picked.name}</h3>
            <p className="mt-2 text-base font-bold text-amber-200">🎯 {objectiveText(picked)}</p>
            {picked.tip && <p className="mt-2 text-sm text-slate-300">💡 {picked.tip}</p>}
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {mechanicBadges(picked).map((b) => (
                <span key={b} className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{b}</span>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-400">★★ {picked.stars[0].toLocaleString()} pts · ★★★ {picked.stars[1].toLocaleString()} pts</p>
            {progress.levels[String(picked.id)] && (
              <p className="mt-1 text-xs text-slate-300">Best: <b>{progress.levels[String(picked.id)]?.best.toLocaleString()}</b> <Stars n={progress.levels[String(picked.id)]?.stars ?? 0} size="text-xs" /></p>
            )}
            <div className="mt-5 flex flex-col gap-2">
              <button className="btn btn-primary py-3 text-lg" autoFocus onClick={() => onPlay(picked.id)}>▶ START</button>
              <button className="btn py-2 text-sm text-slate-300" onClick={() => setPicked(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </Screen>
  );
}
