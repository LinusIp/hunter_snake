import { useEffect, useMemo, useRef, useState } from 'react';
import { LEVELS, WORLDS, levelsOfWorld } from '../game/levels.ts';
import { objectiveText } from '../game/engine.ts';
import { THEMES } from '../game/themes.ts';
import { FEAT_COINS, isUnlocked, totalStars, worldBadge } from '../shared/progress.ts';
import { featOf } from '../game/feats.ts';
import { eventAt } from '../shared/events.ts';
import { useApp } from '../state/store.ts';
import { play } from '../audio/sfx.ts';
import type { LevelDef } from '../game/types.ts';
import { fromIdx, parseMap } from '../game/board.ts';
import { GRID, type Tile } from '../game/types.ts';
import { inkOn, Screen, StarIcon, Stars, WorldEmblem } from './common.tsx';
import { GameIcon, POWER_ICON, POWER_NAME } from './icons.tsx';
import { ITEM_BY_ID, type SkinItem } from '../shared/catalog.ts';
import { Check, CloudFog, Star, Crosshair, Ghost, Info, Lock, Play, Shield, Shrink, Sparkles, Swords, Target, Timer, Users, Zap } from 'lucide-react';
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
  const block = slot + (narrow ? 60 : 72); // block, stars and a two-line name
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
                  aria-label={`Level ${world}-${l.index}: ${l.name}${open ? `, ${stars} stars${progress.levels[String(l.id)]?.feat ? ', hidden challenge done' : ''}` : ', locked'}`}
                  aria-pressed={picked === l.id}
                  className={`lift num relative grid place-items-center rounded-[18px] text-2xl disabled:cursor-not-allowed`}
                  style={{
                    width: big, height: big, color: open ? inkOn(paint) : '#9b7f5c',
                    background: `linear-gradient(180deg, color-mix(in srgb, ${paint} 62%, #fff) 0%, ${paint} 52%)`,
                    boxShadow: `inset 0 -7px 0 rgba(0,0,0,0.2), inset 0 3px 0 rgba(255,255,255,0.4), 0 0 0 3px ${picked === l.id ? '#fff6e1' : '#2b190d'}${picked === l.id ? ', 0 0 0 7px #2b190d' : ''}, 0 8px 12px -4px rgba(43,25,13,0.45)`,
                  }}
                >
                  {head && (
                    <span aria-hidden className="absolute top-[14%] flex w-full justify-evenly px-[10%]">
                      {[0, 1].map((k) => <span key={k} className="grid h-4 w-4 place-items-center rounded-full bg-white"><span className="h-2 w-2 rounded-full bg-[#140c06]" /></span>)}
                    </span>
                  )}
                  {progress.levels[String(l.id)]?.feat && <span className="absolute -top-2 -right-2" aria-hidden><GameIcon name="target" size={narrow ? 20 : 24} /></span>}
                  <span className={head ? 'mt-5' : ''}>{!open ? <Lock size={22} strokeWidth={2.75} /> : l.boss_level && !head ? <GameIcon name="crown" size={Math.round(big * 0.56)} /> : l.index}</span>
                </button>
              </div>
              <p className="display relative z-10 mt-1 line-clamp-2 max-w-[88px] text-center text-sm leading-[1.1] sm:max-w-[112px] sm:text-base sm:leading-[1.1]" style={{ color: text, opacity: open ? 1 : 0.78, order: 2 }}>{l.name}</p>
              {open && <span className="relative z-10 -mt-3 flex rounded-full bg-[#2b190d]/55 px-1 py-0.5 sm:-mt-3.5" style={{ order: 1 }}><Stars n={stars} size={narrow ? 14 : 16} /></span>}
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

/** The level's hidden challenge: secret until the first clear, then shown, with a tick once done. */
function HiddenChallenge({ level }: { level: LevelDef }) {
  const { progress } = useApp();
  const rec = progress.levels[String(level.id)];
  const feat = featOf(level.id);
  if (!feat) return null;
  const known = (rec?.stars ?? 0) > 0;
  const done = !!rec?.feat;
  return (
    <div className={`mt-3 flex items-center gap-2.5 rounded-2xl px-3 py-2 ${done ? 'bg-[#e6f4d7] shadow-[inset_0_0_0_2px_#9be27f]' : 'well'}`}>
      <GameIcon name="target" size={28} className={known ? '' : 'opacity-50 grayscale'} />
      <div className="min-w-0 grow">
        <p className="text-xs font-bold text-ink-3">Hidden challenge{known && !done ? ` · ${FEAT_COINS} coins` : ''}</p>
        <p className="display text-[15px] leading-tight">{known ? feat.text : 'Clear the level to reveal it'}</p>
      </div>
      {done && <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-leaf text-[#0f2e0c]" aria-label="Done"><Check size={16} strokeWidth={3.5} /></span>}
    </div>
  );
}

/** The pre-level card: what to do, what's in the way, what each star needs. */
export function PreLevel({ level, onPlay }: { level: LevelDef; onPlay: (id: number) => void }) {
  const { progress } = useApp();
  const rec = progress.levels[String(level.id)];
  const got = rec?.stars ?? 0;
  const powers = level.powerups;
  return (
    <>
      <div className="min-w-0 sm:flex sm:grow sm:flex-col sm:overflow-y-auto">
        <div className="flex items-center gap-2">
          <span className="num rounded-lg bg-[#2b190d] px-2 py-0.5 text-sm text-paper">{level.world}-{level.index}</span>
          {level.boss_level && <span className="display flex items-center gap-1 rounded-lg bg-brick px-2 py-0.5 text-sm text-paper"><GameIcon name="crown" size={16} />Boss</span>}
        </div>
        <h3 className="mt-1.5 text-[24px] leading-tight sm:text-[28px]">{level.name}</h3>
        <p className="mt-1 flex items-center gap-2 text-base font-bold text-ink-2 sm:text-lg"><Target size={20} strokeWidth={2.5} className="shrink-0 text-brick" />{objectiveText(level)}</p>
        <LevelEggs levelId={level.id} progress={progress} />
        <ol className="mt-4 grid grid-cols-3 gap-2" aria-label="Star goals">
          {([1, 2, 3] as const).map((n) => (
            <li key={n} className={`relative flex flex-col items-center gap-1 rounded-2xl py-2 ${n <= got ? 'bg-[#fff0c2] shadow-[inset_0_0_0_2px_#ffc43d]' : 'well'}`}>
              <span className="flex -space-x-1.5">{Array.from({ length: n }, (_, k) => <StarIcon key={k} size={20} />)}</span>
              <span className="num text-sm text-ink-2">{n === 1 ? 'Clear it' : level.stars[n - 2]!.toLocaleString()}</span>
              {n <= got && <span className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-leaf text-[#0f2e0c] shadow-[0_0_0_2px_#fffdf7]" aria-label="Earned"><Check size={13} strokeWidth={4} /></span>}
            </li>
          ))}
        </ol>
        <HiddenChallenge level={level} />
        <div className="mx-auto mt-4 hidden w-full max-w-[200px] sm:block [@media(max-height:760px)]:!hidden"><MiniMap level={level} skin={(ITEM_BY_ID.get(progress.equipped.skin) ?? ITEM_BY_ID.get('classic')) as SkinItem} /></div>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="In this level">
          {mechanicBadges(level).filter(([, t]) => t !== 'Power-ups').map(([Icon, label]) => (
            <li key={label} className="chip flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-sm font-bold"><Icon size={16} strokeWidth={2.5} className="shrink-0 text-wood" />{label}</li>
          ))}
          {powers.map((p) => (
            <li key={p} className="chip flex min-h-8 items-center gap-1 rounded-full pr-2.5 pl-1 text-sm font-bold"><GameIcon name={POWER_ICON[p]!} size={22} />{POWER_NAME[p]}</li>
          ))}
        </ul>
        {rec && <p className="mt-4 flex justify-between border-t-2 border-line pt-2 text-base"><span className="font-bold text-ink-2">Your best</span><span className="num">{rec.best.toLocaleString()}</span></p>}
      </div>
      <button className="btn btn-primary btn-hero mt-4 w-full shrink-0 text-[24px] sm:mt-5" onClick={() => onPlay(level.id)}>
        <span className="text-stroke flex items-center gap-2" style={{ ['--stroke' as string]: '#1d5a1b' }}><Play size={22} fill="#fff" stroke="#1d5a1b" strokeWidth={3} />Start level</span>
      </button>
    </>
  );
}

export function LevelSelect({ onBack, onPlay, initialWorld }: { onBack: () => void; onPlay: (id: number) => void; initialWorld?: number | null }) {
  const { progress } = useApp();
  const [world, setWorld] = useState(() => initialWorld ?? currentWorld(progress.levels));
  const spotlight = eventAt(Date.now()).world;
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
  const narrow = useNarrow();
  const [sheet, setSheet] = useState(false);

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
    <Screen wide title="Select level" icon="star" onBack={onBack} right={<span className="num flex items-center gap-1.5 text-lg"><StarIcon size={22} />{totalStars(progress)}<span className="hidden text-ink-3 sm:inline">of {LEVELS.length * 3}</span></span>}>
      <div ref={strip} className="no-bar flex shrink-0 gap-2 overflow-x-auto px-3 pt-1 pb-3 sm:grid sm:grid-cols-11 sm:px-5">
        {WORLDS.map((x) => {
          const open = isUnlocked(progress, (x.id - 1) * 10 + 1);
                    const on = world === x.id;
          const badge = worldBadge(progress, x.id);
          return (
            <button
              key={x.id}
              onClick={() => {
                play('click');
                setWorld(x.id);
              }}
              className={`lift relative grid min-h-14 min-w-14 shrink-0 place-items-center rounded-2xl pb-1 ${on ? 'bg-card shadow-[0_0_0_3px_#3b2415,0_4px_0_3px_#3b2415]' : ''}`}
              aria-label={`World ${x.id}: ${x.name}${open ? '' : ', locked'}${badge ? `, ${badge} badge` : ''}${x.id === spotlight ? ', double coins this week' : ''}`}
              aria-pressed={on}
              title={x.name}
            >
              <WorldEmblem world={x.id} size={44} locked={!open} />
              <span className="num absolute -bottom-1 rounded-full bg-[#2b190d] px-1.5 text-xs leading-[18px] text-paper">{x.id}</span>
              {badge && <span className="absolute -top-1 -left-1"><BadgeMedal badge={badge} /></span>}
              {x.id === spotlight && <span className="num absolute -top-1.5 -right-1.5 rounded-full bg-honey px-1 text-[11px] leading-[16px] text-[#43260a] shadow-[0_2px_0_#c07a0c]" aria-hidden>2x</span>}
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
            <span className="hidden sm:block"><WorldEmblem world={world} size={56} /></span>
            <div className="min-w-0 grow">
              <h3 className="truncate text-[24px] leading-tight sm:text-[34px]">{w.name}</h3>
              <p className="truncate text-[15px] font-bold sm:text-base">{w.mechanic}</p>
            </div>
            <span className="flex shrink-0 items-center gap-2">{world === spotlight && <span className="display rounded-full bg-honey px-2.5 py-1 text-sm text-[#43260a] shadow-[0_2px_0_#c07a0c]" title={`${eventAt(Date.now()).name}: double coins here this week`}>Double coins</span>}{worldBadge(progress, world) && <span title={`${worldBadge(progress, world)} badge`}><BadgeMedal badge={worldBadge(progress, world)!} size={30} /></span>}<span className="chip num flex h-9 items-center gap-1.5 rounded-full pr-3.5 pl-2 text-base"><StarIcon size={22} />{worldStars}/30</span></span>
          </div>
          <WorldMap world={world} picked={shown?.id ?? null} onPick={(l) => { setPicked(l); if (narrow) setSheet(true); }} />
        </div>
        <aside className="tile flex shrink-0 items-center justify-between gap-3 p-3 sm:w-[320px] sm:flex-col sm:items-stretch sm:p-6">
          {shown && narrow ? (
            <>
              <button className="flex min-h-12 min-w-0 grow flex-col items-start text-left" onClick={() => setSheet(true)} aria-label={`Level ${shown.world}-${shown.index}, ${shown.name}. Show details`}>
                <span className="flex items-center gap-1.5 text-sm font-bold text-ink-3"><span className="num">{shown.world}-{shown.index}</span><Stars n={progress.levels[String(shown.id)]?.stars ?? 0} size={14} /></span>
                <span className="display w-full truncate text-xl leading-tight">{shown.name}</span>
                <span className="flex items-center gap-1 text-sm font-bold text-ink-2"><Info size={15} strokeWidth={2.5} />Details</span>
              </button>
              <button className="btn btn-primary min-h-[56px] shrink-0 px-5 text-xl" onClick={() => onPlay(shown.id)}><Play size={20} fill="currentColor" strokeWidth={0} />Start</button>
            </>
          ) : shown ? <PreLevel level={shown} onPlay={onPlay} /> : (
            <div>
              <h3 className="text-[22px] sm:text-[28px]">Still locked</h3>
              <p className="mt-1 text-base font-bold text-ink-2">Beat the boss of {WORLDS[world - 2]?.name ?? 'the world before'} to open {w.name}.</p>
              <p className="mt-2 hidden text-[15px] text-ink-2 sm:block">{w.blurb}</p>
            </div>
          )}
        </aside>
      </div>
      {sheet && shown && narrow && (
        <div className="scrim absolute inset-0 z-10 flex items-end" onClick={() => setSheet(false)}>
          <div className="panel sheet-up max-h-[88%] w-full overflow-y-auto rounded-b-none p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]" role="dialog" aria-label={`Level ${shown.world}-${shown.index}: ${shown.name}`} onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto -mt-1 mb-3 h-1.5 w-12 rounded-full bg-line" aria-hidden />
            <PreLevel level={shown} onPlay={onPlay} />
            <button className="btn btn-plain mt-2 w-full text-base" onClick={() => setSheet(false)}>Close</button>
          </div>
        </div>
      )}
    </Screen>
  );
}

const BADGE_PAINT = { bronze: ['#f7c08f', '#e39a5c', '#9a5624'], silver: ['#f3f6f7', '#c9d2d6', '#7b8a91'], gold: ['#fff3c4', '#ffc43d', '#b86e08'] } as const;
/** A world's mastery medal: bronze (all cleared), silver (all stars), gold (all hidden challenges too). */
export function BadgeMedal({ badge, size = 20 }: { badge: 'bronze' | 'silver' | 'gold'; size?: number }) {
  const [top, base, edge] = BADGE_PAINT[badge];
  return (
    <span aria-hidden className="grid place-items-center rounded-full" style={{ width: size, height: size, background: `radial-gradient(circle at 35% 30%, ${top}, ${base} 60%)`, boxShadow: `0 0 0 2px ${edge}, 0 2px 0 2px rgba(43,25,13,0.35)` }}>
      <Star size={size * 0.55} strokeWidth={0} fill={edge} />
    </span>
  );
}
