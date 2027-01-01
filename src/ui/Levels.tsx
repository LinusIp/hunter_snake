import { useEffect, useMemo, useRef, useState } from 'react';
import { LEVELS, WORLDS, levelsOfWorld } from '../game/levels.ts';
import { objectiveText } from '../game/engine.ts';
import { THEMES } from '../game/themes.ts';
import { isUnlocked, totalStars } from '../shared/progress.ts';
import { useApp } from '../state/store.ts';
import { play } from '../audio/sfx.ts';
import type { LevelDef } from '../game/types.ts';
import { fromIdx, parseMap } from '../game/board.ts';
import { GRID, type Tile } from '../game/types.ts';
import { inkOn, Screen, StarIcon, Stars } from './common.tsx';
import { ITEM_BY_ID, type SkinItem } from '../shared/catalog.ts';
import { CloudFog, Crosshair, Crown, Ghost, Lock, Shield, Shrink, Sparkles, Swords, Timer, Users, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { LevelEggs } from '../story/ui/Hud.tsx';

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

const MAP_W = { wide: 5, narrow: 3 } as const;

function useNarrow(): boolean {
  const [n, setN] = useState(() => matchMedia('(max-width: 639px)').matches);
  useEffect(() => {
    const q = matchMedia('(max-width: 639px)');
    const on = () => setN(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return n;
}

/** A world is one snake: ten blocks joined into a body that winds across the board, its head on the next level. */
function WorldMap({ world, picked, onPick }: { world: number; picked: number | null; onPick: (l: LevelDef) => void }) {
  const { progress } = useApp();
  const narrow = useNarrow();
  const cols = narrow ? MAP_W.narrow : MAP_W.wide;
  const size = narrow ? 50 : 68;
  const levels = levelsOfWorld(world);
  const theme = THEMES[(WORLDS[world - 1] ?? WORLDS[0]!).theme];
  const skin = (ITEM_BY_ID.get(progress.equipped.skin) ?? ITEM_BY_ID.get('classic')) as SkinItem;
  const text = inkOn(theme.art.boardA);
  const place = (i: number) => {
    const row = Math.floor(i / cols);
    const k = i % cols;
    return { row, col: row % 2 ? cols - 1 - k : k };
  };
  const slot = size + 10; // the height every block is centred in
  const bar = Math.round(size * 0.34);
  const block = slot + (narrow ? 54 : 66); // block, stars and a two-line name
  return (
    <div className="grid grow px-3 pb-1 sm:px-5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: `minmax(${block + 2}px, 1fr)` }}>
      {levels.map((l, i) => {
        const { row, col } = place(i);
        const next = i < levels.length - 1 ? place(i + 1) : null;
        const open = isUnlocked(progress, l.id);
        const stars = progress.levels[String(l.id)]?.stars ?? 0;
        const cleared = stars > 0;
        const head = open && !cleared;
        const paint = cleared ? skin.body : head ? skin.head : '#fff6e1';
        const link = cleared ? skin.body : theme.art.trim;
        const big = l.boss_level ? slot : size;
        const right = col > 0; // the body curls around on this side
        return (
          <div key={l.id} className="relative flex flex-col items-center justify-center" style={{ gridRow: row + 1, gridColumn: col + 1 }}>
            {next && next.row !== row && (
              <span
                aria-hidden
                className="absolute"
                style={{
                  top: `calc(50% - ${block / 2 - slot / 2 + bar / 2}px)`, height: `calc(100% + ${bar}px)`, width: '50%', [right ? 'right' : 'left']: narrow ? -6 : -8,
                  border: `${bar}px solid ${link}`, [right ? 'borderLeft' : 'borderRight']: 0, borderRadius: right ? '0 22px 22px 0' : '22px 0 0 22px',
                }}
              />
            )}
            <div className="relative flex w-full flex-col items-center" style={{ height: block }}>
              {next && next.row === row && <span aria-hidden className="absolute w-full" style={{ background: link, height: bar, top: (slot - bar) / 2, [next.col > col ? 'left' : 'right']: '50%' }} />}
              <div className="relative z-10 grid shrink-0 place-items-center" style={{ height: slot }}>
                <button
                  disabled={!open}
                  onClick={() => {
                    play('click');
                    onPick(l);
                  }}
                  aria-label={`Level ${world}-${l.index}: ${l.name}${open ? `, ${stars} stars` : ', locked'}`}
                  aria-pressed={picked === l.id}
                  className="lift num relative grid place-items-center rounded-[18px] text-2xl disabled:cursor-not-allowed"
                  style={{
                    width: big, height: big, background: paint, color: open ? inkOn(paint) : '#7d634b',
                    boxShadow: `inset 0 -6px 0 rgba(0,0,0,0.2), inset 0 3px 0 rgba(255,255,255,0.28), 0 0 0 3px ${picked === l.id ? '#fff6e1' : '#2b190d'}${picked === l.id ? ', 0 0 0 7px #2b190d' : ''}`,
                  }}
                >
                  {head && (
                    <span aria-hidden className="absolute top-[14%] flex w-full justify-evenly px-[10%]">
                      {[0, 1].map((k) => <span key={k} className="grid h-4 w-4 place-items-center rounded-full bg-white"><span className="h-2 w-2 rounded-full bg-[#140c06]" /></span>)}
                    </span>
                  )}
                  <span className={head ? 'mt-5' : ''}>{!open ? <Lock size={22} strokeWidth={2.5} /> : l.boss_level && !head ? <Crown size={28} strokeWidth={2.5} /> : l.index}</span>
                </button>
              </div>
              <p className="display relative z-10 mt-1 line-clamp-2 max-w-[88px] text-center text-sm leading-[1.1] sm:max-w-[112px] sm:text-base sm:leading-[1.1]" style={{ color: text, opacity: open ? 1 : 0.78 }}>{l.name}</p>
              {cleared && <span className="relative z-10 mt-0.5 flex sm:mt-1"><Stars n={stars} size={narrow ? 15 : 17} /></span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const TILE_PAINT: Partial<Record<Tile, string>> = { pit: '#1f140c', ice: '#e9fbff', laser: '#e44d33', gate: '#ffc43d', arrowU: '#fff6e1', arrowD: '#fff6e1', arrowL: '#fff6e1', arrowR: '#fff6e1', portal: '#e0609f' };
const ARROW_TURN: Partial<Record<Tile, number>> = { arrowU: 0, arrowR: 90, arrowD: 180, arrowL: 270 };

/** The level's real board from above: walls, pits, portals, gems and where the snake starts. */
function MiniMap({ level, skin }: { level: LevelDef; skin: SkinItem }) {
  const map = useMemo(() => parseMap(level.map), [level]);
  const theme = THEMES[level.theme];
  const r = GRID;
  return (
    <svg viewBox={`${-r - 0.5} ${-r - 0.5} ${2 * r + 1} ${2 * r + 1}`} className="block max-h-full w-full rounded-[14px]" style={{ background: theme.art.boardA }} role="img" aria-label={`Map of ${level.name}`}>
      {map.tiles.map((t, i) => {
        const { x, z } = fromIdx(i);
        if (Math.max(Math.abs(x), Math.abs(z)) > r) return null;
        const even = (x + z) % 2 !== 0;
        const turn = ARROW_TURN[t];
        return (
          <g key={i}>
            {even && <rect x={x - 0.5} y={z - 0.5} width={1.01} height={1.01} fill={theme.art.boardB} />}
            {t === 'wall' && <><rect x={x - 0.5} y={z - 0.5} width={1.01} height={1.01} fill={theme.wall} /><rect x={x - 0.5} y={z - 0.5} width={1.01} height={0.68} fill={theme.wallTop} /></>}
            {t === 'portal' && <circle cx={x} cy={z} r={0.33} fill="none" stroke={TILE_PAINT.portal} strokeWidth={0.24} />}
            {turn !== undefined && <path d="M0-.32L.32.2H-.32Z" fill={TILE_PAINT[t]} transform={`translate(${x} ${z}) rotate(${turn})`} />}
            {t !== 'wall' && t !== 'portal' && turn === undefined && TILE_PAINT[t] && <rect x={x - 0.46} y={z - 0.46} width={0.92} height={0.92} rx={0.16} fill={TILE_PAINT[t]} />}
          </g>
        );
      })}
      {map.gems.map((g) => <rect key={`g${g.x},${g.z}`} x={g.x - 0.26} y={g.z - 0.26} width={0.52} height={0.52} fill="#fff6e1" stroke="#2b190d" strokeWidth={0.12} transform={`rotate(45 ${g.x} ${g.z})`} />)}
      {map.keys.map((g) => <circle key={`k${g.x},${g.z}`} cx={g.x} cy={g.z} r={0.3} fill="#ffc43d" stroke="#2b190d" strokeWidth={0.12} />)}
      {[2, 1, 0].map((k) => <rect key={k} x={map.start.x - 0.44} y={map.start.z + k - 0.44} width={0.88} height={0.88} rx={0.2} fill={k ? skin.body : skin.head} stroke="#2b190d" strokeWidth={0.12} />)}
    </svg>
  );
}

function Detail({ level, onPlay }: { level: LevelDef; onPlay: (id: number) => void }) {
  const { progress } = useApp();
  const rec = progress.levels[String(level.id)];
  return (
    <>
      <div className="min-w-0 sm:flex sm:grow sm:flex-col sm:overflow-y-auto">
        <p className="text-sm font-bold text-ink-3">Level {level.world}-{level.index}{level.boss_level ? ', boss' : ''}</p>
        <h3 className="truncate text-[22px] leading-tight sm:text-[28px] sm:whitespace-normal">{level.name}</h3>
        <p className="mt-1 text-base font-bold text-ink-2 sm:mt-2 sm:text-lg">{objectiveText(level)}</p>
        <LevelEggs levelId={level.id} progress={progress} />
        {level.tip && <p className="mt-2 hidden text-[15px] text-ink-2 sm:block">{level.tip}</p>}
        <div className="mt-4 hidden sm:block"><MiniMap level={level} skin={(ITEM_BY_ID.get(progress.equipped.skin) ?? ITEM_BY_ID.get('classic')) as SkinItem} /></div>
        <ul className="mt-4 hidden flex-wrap gap-x-4 gap-y-2 sm:flex">
          {mechanicBadges(level).map(([Icon, label]) => (
            <li key={label} className="flex items-center gap-1.5 text-[15px] font-bold"><Icon size={18} strokeWidth={2.5} className="shrink-0 text-wood" />{label}</li>
          ))}
        </ul>
        <dl className="mt-auto hidden space-y-1.5 pt-5 sm:block">
          {([1, 2, 3] as const).map((n) => (
            <div key={n} className="flex items-center justify-between">
              <dt><Stars n={n} size={18} /></dt>
              <dd className="num text-base text-ink-2">{n === 1 ? 'Clear it' : level.stars[n - 2]!.toLocaleString()}</dd>
            </div>
          ))}
          {rec && <div className="flex justify-between border-t-2 border-line pt-2 text-base"><dt className="font-bold">Your best</dt><dd className="num">{rec.best.toLocaleString()}</dd></div>}
        </dl>
      </div>
      <button className="btn btn-primary min-h-[58px] shrink-0 px-6 text-xl sm:mt-5 sm:w-full" onClick={() => onPlay(level.id)}>Start level</button>
    </>
  );
}

export function LevelSelect({ onBack, onPlay }: { onBack: () => void; onPlay: (id: number) => void }) {
  const { progress } = useApp();
  const [world, setWorld] = useState(() => currentWorld(progress.levels));
  const levels = useMemo(() => levelsOfWorld(world), [world]);
  // the next level to clear is picked from the start
  const suggested = levels.find((l) => isUnlocked(progress, l.id) && !(progress.levels[String(l.id)]?.stars)) ?? (isUnlocked(progress, levels[0]!.id) ? levels[0]! : null);
  const [picked, setPicked] = useState<LevelDef | null>(null);
  const shown = picked?.world === world ? picked : suggested;
  const w = WORLDS[world - 1]!;
  const theme = THEMES[w.theme];
  const worldStars = levels.reduce((n, l) => n + (progress.levels[String(l.id)]?.stars ?? 0), 0);
  const text = inkOn(theme.art.boardA);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    strip.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [world]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ']') setWorld((x) => Math.min(WORLDS.length, x + 1));
      if (e.key === 'ArrowLeft' || e.key === '[') setWorld((x) => Math.max(1, x - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <Screen wide title="Select level" onBack={onBack} right={<span className="num flex items-center gap-1.5 text-lg"><StarIcon size={20} />{totalStars(progress)}<span className="text-ink-3">of {LEVELS.length * 3}</span></span>}>
      <div ref={strip} className="no-bar flex shrink-0 gap-2 overflow-x-auto px-3 pt-1 pb-3 sm:grid sm:grid-cols-11 sm:px-5">
        {WORLDS.map((x) => {
          const open = isUnlocked(progress, (x.id - 1) * 10 + 1);
          const art = THEMES[x.theme].art;
          const on = world === x.id;
          return (
            <button
              key={x.id}
              onClick={() => {
                play('click');
                setWorld(x.id);
              }}
              className="lift num grid h-12 min-w-12 shrink-0 place-items-center rounded-2xl text-xl"
              style={{
                background: open ? art.boardA : '#f4e5c5', color: open ? inkOn(art.boardA) : '#7d634b',
                boxShadow: on ? 'inset 0 0 0 3px #3b2415, inset 0 -4px 0 3px rgba(59,36,21,0.18)' : `inset 0 -4px 0 ${open ? 'rgba(0,0,0,0.18)' : '#e2cda3'}`,
              }}
              aria-label={`World ${x.id}: ${x.name}${open ? '' : ', locked'}`}
              aria-pressed={on}
            >
              {x.id}
            </button>
          );
        })}
      </div>
      <div className="flex min-h-0 grow flex-col gap-3 px-3 pb-3 sm:flex-row sm:gap-5 sm:px-5 sm:pb-5">
        <div
          className="scroll-area flex min-h-0 grow flex-col rounded-[20px]"
          style={{ background: `repeating-conic-gradient(${theme.art.boardA} 0 25%, ${theme.art.boardB} 0 50%) 0 0 / 112px 112px`, boxShadow: `inset 0 0 0 4px ${theme.art.trim}` }}
        >
          <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6" style={{ color: text }}>
            <div>
              <h3 className="text-[26px] leading-tight sm:text-[34px]">{w.name}</h3>
              <p className="text-[15px] font-bold sm:text-base">{w.mechanic}</p>
            </div>
            <span className="chip num flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-base"><StarIcon size={17} />{worldStars} of 30</span>
          </div>
          <WorldMap world={world} picked={shown?.id ?? null} onPick={setPicked} />
        </div>
        <aside className="tile flex shrink-0 items-center justify-between gap-3 p-4 sm:w-[300px] sm:flex-col sm:items-stretch sm:p-6">
          {shown ? <Detail level={shown} onPlay={onPlay} /> : (
            <div>
              <h3 className="text-[22px] sm:text-[28px]">Still locked</h3>
              <p className="mt-1 text-base font-bold text-ink-2">Beat the boss of {WORLDS[world - 2]?.name ?? 'the world before'} to open {w.name}.</p>
              <p className="mt-2 hidden text-[15px] text-ink-2 sm:block">{w.blurb}</p>
            </div>
          )}
        </aside>
      </div>
    </Screen>
  );
}
