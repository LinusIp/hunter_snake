import { useEffect, useState, type ReactNode } from 'react';
import { GameIcon, type IconName } from './icons.tsx';
import { ART } from './art.ts';
import { WORLDS } from '../game/levels.ts';
import { THEMES } from '../game/themes.ts';
import { RARITY, type Item, type Pattern, type SkinItem, type TrailItem } from '../shared/catalog.ts';
import { play } from '../audio/sfx.ts';
import { ArrowLeft, Building2, Candy, Castle, Cloud, Cog, Gem, Lock, Moon, Shell, TreePalm, Coins, Crown, Droplets, Flame, Flower2, Ghost, Grid2x2, Heart, Leaf, Music, PartyPopper, Rainbow, Snowflake, Sparkles, Star, Wind, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** Coins: a clay coin token; the number stays in the text colour. */
export function Coin({ n, className = '', size }: { n: number; className?: string; size?: number }) {
  return (
    <span className={`num inline-flex items-center gap-1.5 ${className}`}>
      <GameIcon name="coin" size={size ?? 0} className={size ? '' : 'h-[1.15em] w-[1.15em]'} />
      <span>{n.toLocaleString()}</span>
    </span>
  );
}

export function StarIcon({ on = true, size = 18 }: { on?: boolean; size?: number }) {
  return <GameIcon name={on ? 'star' : 'star-empty'} size={size} />;
}

export function Stars({ n, size = 18, of = 3 }: { n: number; size?: number; of?: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => <StarIcon key={i} on={i < n} size={size} />)}
    </span>
  );
}

/** A counter pill for the top bar: an icon sitting on the left end, the number on the right. */
export function Counter({ icon, value, label, className = '', onClick }: { icon: IconName; value: ReactNode; label: string; className?: string; onClick?: () => void }) {
  const body = (
    <>
      <GameIcon name={icon} size={38} className="absolute -left-1 top-1/2 -translate-y-1/2" />
      <span className="num text-lg leading-none">{value}</span>
    </>
  );
  const cls = `chip relative flex h-11 items-center rounded-full pr-4 pl-11 ${className}`;
  if (onClick) return <button className={`${cls} on-scene lift cursor-pointer`} onClick={onClick} aria-label={label}>{body}</button>;
  return <span className={cls} role="group" aria-label={label}>{body}</span>;
}

/** A short celebratory burst of clay bits and a ring, for rewards. Hidden under reduced motion. */
export function Burst({ colors = ['#ffc43d', '#62c24a', '#e44d33', '#4aa8e8', '#fff6e1'], n = 14, dist = 80, delay = 0 }: { colors?: string[]; n?: number; dist?: number; delay?: number }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span className="ring-fx" style={{ ['--delay' as string]: `${delay}s` }} />
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          className="particle"
          style={{
            ['--a' as string]: `${(360 / n) * i + (i % 2) * 9}deg`, ['--d' as string]: `${-dist * (0.75 + ((i * 37) % 10) / 20)}px`,
            ['--c' as string]: colors[i % colors.length], ['--s' as string]: `${7 + ((i * 53) % 6)}px`, ['--delay' as string]: `${delay}s`,
            borderRadius: i % 3 === 0 ? '50%' : '3px',
          }}
        />
      ))}
    </span>
  );
}

/** A number that counts up to its value once, quickly. Shows the value at once under reduced motion. */
export function CountUp({ to, ms = 900, delay = 0 }: { to: number; ms?: number; delay?: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('.reduced-motion');
    if (still) return setV(to);
    let raf = 0;
    const t0 = performance.now() + delay;
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      setV(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]);
  return <>{v.toLocaleString()}</>;
}

/** Ink or cream, whichever reads on this colour. */
export function inkOn(hex: string): string {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0]! + 0.7152 * v[1]! + 0.0722 * v[2]! > 0.23 ? '#3b2415' : '#fff6e1';
}

/** Rarity as the interface paints it (docs/concepts/09): gray, blue, purple, gold, pink, teal. */
export const RARITY_UI: Record<Item['rarity'], { color: string; deep: string }> = {
  common: { color: '#a3acb8', deep: '#4b5360' },
  rare: { color: '#3d9bf5', deep: '#154f8f' },
  epic: { color: '#a466f5', deep: '#4f2597' },
  legendary: { color: '#ffc43d', deep: '#8a5a06' },
  mythic: { color: '#f45fa8', deep: '#8c1f58' },
  exotic: { color: '#1fc4a6', deep: '#0b6a5a' },
};

export function RarityTag({ rarity, small = false }: { rarity: Item['rarity']; small?: boolean }) {
  const r = RARITY_UI[rarity];
  return (
    <span className={`display inline-block shrink-0 rounded-full uppercase tracking-[0.04em] ${small ? 'px-2 py-px text-[11px]' : 'px-3 py-0.5 text-[13px]'}`} style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${r.color} 70%, #fff), ${r.color} 60%)`, color: inkOn(r.color) === '#3b2415' ? '#2a1a08' : '#fff', boxShadow: `0 2px 0 ${r.deep}` }}>
      {RARITY[rarity].label}
    </span>
  );
}

/** The title as chunky clay letters, each tipped a little, like toy blocks set down by hand. */
const TIP = [-4, 3, -2, 4, -3, 2, -3, 3, -2, 4, -4];
export function Logo({ className = '' }: { className?: string }) {
  if (ART.logo) return <h1 className={className}><img src={ART.logo} alt="Hunter Snake" className="mx-auto block w-full max-w-[520px] sm:mx-0" /></h1>;
  const word = (w: string, c: string, x: string, k: number) => (
    <span aria-hidden>
      {[...w].map((ch, i) => <span key={i} className="l" style={{ ['--c' as string]: c, ['--x' as string]: x, ['--r' as string]: `${TIP[(i + k) % TIP.length]}deg`, ['--y' as string]: `${(i + k) % 2 ? -0.02 : 0.02}em` }}>{ch}</span>)}
    </span>
  );
  return (
    <h1 className={`logo ${className}`} aria-label="Hunter Snake">
      {word('HUNTER', '#7ad35e', '#2f7d2c', 0)}
      {word('SNAKE', '#fff6e1', '#c9a873', 3)}
    </h1>
  );
}

function patternCss(p: Pattern, base: string, accent: string): string {
  switch (p) {
    case 'stripes':
    case 'candy': return `repeating-linear-gradient(45deg, ${base} 0 6px, ${accent} 6px 10px)`;
    case 'zebra': return `repeating-linear-gradient(100deg, ${base} 0 5px, ${accent} 5px 8px)`;
    case 'bands': return `repeating-linear-gradient(90deg, ${base} 0 8px, ${accent} 8px 11px)`;
    case 'gradient':
    case 'holo': return `linear-gradient(135deg, ${accent}, ${base})`;
    case 'rainbow': return 'linear-gradient(90deg,#ef4444,#f59e0b,#eab308,#22c55e,#3b82f6,#a855f7)';
    case 'scales': return `radial-gradient(circle at 50% 0, transparent 5px, ${accent}88 6px, transparent 7px) 0 0/10px 8px, ${base}`;
    case 'diamond': return `conic-gradient(from 45deg, ${accent} 25%, ${base} 0 50%, ${accent} 0 75%, ${base} 0) 0 0/10px 10px`;
    case 'spots': return `radial-gradient(circle, ${accent} 3px, transparent 4px) 0 0/12px 12px, ${base}`;
    case 'checker': return `conic-gradient(${accent} 25%, ${base} 0 50%, ${accent} 0 75%, ${base} 0) 0 0/12px 12px`;
    case 'camo': return `radial-gradient(ellipse at 30% 30%, ${accent} 20%, transparent 21%) 0 0/14px 12px, radial-gradient(ellipse at 70% 60%, #0003 20%, transparent 21%) 0 0/16px 14px, ${base}`;
    case 'lava': return `radial-gradient(circle at 30% 40%, ${accent}, transparent 40%), linear-gradient(135deg, #1c1917, ${base} 60%, #1c1917)`;
    case 'galaxy': return `radial-gradient(circle at 20% 30%, #fff 1px, transparent 2px) 0 0/9px 11px, radial-gradient(circle at 60% 40%, ${accent}, transparent 50%), ${base}`;
    case 'neon': return `linear-gradient(${base === accent ? '#0f172a' : '#020617'}, #020617), ${base}`;
    case 'metal': return `linear-gradient(135deg, ${accent}, ${base} 45%, ${accent} 55%, ${base})`;
    case 'ice': return `linear-gradient(135deg, #ffffffcc, ${base} 60%)`;
    default: return base;
  }
}

export function SkinSwatch({ skin, size = 44 }: { skin: SkinItem; size?: number }) {
  const glow = ['glow', 'neon', 'lava', 'galaxy', 'holo'].includes(skin.pattern);
  const seg = (s: number, key: number) => (
    <div
      key={key}
      style={{
        width: size * s, height: size * s, borderRadius: '22%',
        background: patternCss(skin.pattern, skin.body, skin.accent),
        boxShadow: `inset 0 -3px 0 rgba(0,0,0,0.25)${glow ? `, 0 0 10px ${skin.accent}88` : ''}`,
        border: skin.pattern === 'neon' ? `2px solid ${skin.head}` : undefined,
      }}
    />
  );
  return (
    <div className="flex items-end gap-0.5" style={{ height: size }} aria-hidden>
      <div
        style={{
          width: size * 0.62, height: size * 0.62, borderRadius: '30% 30% 22% 22%', position: 'relative',
          background: skin.pattern === 'rainbow' ? '#ef4444' : patternCss(skin.pattern === 'bands' ? 'solid' : skin.pattern, skin.head, skin.accent),
          boxShadow: `inset 0 -3px 0 rgba(0,0,0,0.25)${glow ? `, 0 0 12px ${skin.head}` : ''}`,
        }}
      >
        {[20, 62].map((l) => (
          <div key={l} style={{ position: 'absolute', top: '18%', left: `${l}%`, width: '20%', height: '22%', background: '#fff', borderRadius: '50%' }}>
            <div style={{ position: 'absolute', top: '25%', left: '25%', width: '50%', height: '60%', background: skin.eye, borderRadius: '50%' }} />
          </div>
        ))}
      </div>
      {seg(0.42, 1)}
      {seg(0.36, 2)}
      {seg(0.3, 3)}
    </div>
  );
}

const TRAIL_ICON: Record<TrailItem['effect'], LucideIcon> = {
  sparkle: Sparkles, fire: Flame, bubbles: Droplets, hearts: Heart, stars: Star, snow: Snowflake, leaves: Leaf, pixels: Grid2x2, smoke: Wind, rainbow: Rainbow,
  lightning: Zap, notes: Music, coins: Coins, petals: Flower2, ghosts: Ghost, confetti: PartyPopper,
};

/** Flat stand-in for an item: trails are three marks fading away; skins and hats use it until their 3D picture is ready. */
export function ItemSwatch({ item, size = 44 }: { item: Item; size?: number }) {
  if (item.kind === 'skin') return <SkinSwatch skin={item} size={size} />;
  const Icon = item.kind === 'hat' ? Crown : TRAIL_ICON[item.effect];
  if (item.kind === 'hat') return <Icon size={size * 0.8} strokeWidth={2} color="#fff6e1" aria-hidden />;
  return (
    <span className="inline-flex items-center" style={{ gap: size * 0.08 }} aria-hidden>
      {[0.42, 0.62, 0.92].map((k) => <Icon key={k} size={size * k} strokeWidth={2.25} color="#fff6e1" opacity={0.25 + k * 0.8} />)}
    </span>
  );
}

/** The gold title on a dark chip (docs/concepts/09). */
export function TitleChip({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <h2 className={`title-chip ${className}`}><span className="truncate">{children}</span></h2>;
}

/** A full screen: a framed board with a back button and a title. `dark` is the market's night stage. */
export function Screen({ title, onBack, children, right, wide, dark }: { title: string; onBack: () => void; children: ReactNode; right?: ReactNode; wide?: boolean; dark?: boolean; icon?: IconName }) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-stretch justify-center p-2 pb-4 sm:items-center sm:p-6" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}>
      <section className={`${dark ? 'panel-dark dark' : 'panel'} float-in flex max-h-full w-full flex-col overflow-hidden ${wide ? 'max-w-6xl sm:h-[min(100%,820px)]' : 'max-w-3xl'}`} aria-label={title}>
        <header className="flex shrink-0 items-center gap-3 px-3 py-3 sm:px-5 sm:py-4">
          <button
            className="btn h-12 w-12 shrink-0"
            onClick={() => {
              play('click');
              onBack();
            }}
            aria-label="Back"
          >
            <ArrowLeft size={24} strokeWidth={2.75} />
          </button>
          <div className="flex min-w-0 grow items-center">
            <h2 className="title-chip min-w-0"><span className="truncate">{title}</span></h2>
          </div>
          {right}
        </header>
        {children}
      </section>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="well no-bar flex max-w-full gap-1 overflow-x-auto rounded-2xl p-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => {
            play('click');
            onChange(t.id);
          }}
          className={`flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-[15px] whitespace-nowrap transition-colors duration-150 ${value === t.id ? 'tab-on' : 'tab-off'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** An on/off row. */
export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: () => void }) {
  return (
    <button className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left" onClick={onChange} role="switch" aria-checked={on}>
      <span>
        <span className="block text-base font-bold">{label}</span>
        {hint && <span className="block text-sm text-ink-3">{hint}</span>}
      </span>
      <span aria-hidden className={`h-8 w-14 shrink-0 rounded-full p-1 transition-colors duration-150 ${on ? 'bg-leaf' : 'bg-line'}`} style={{ boxShadow: 'inset 0 2px 0 rgba(0,0,0,0.14)' }}>
        <span className={`block h-6 w-6 rounded-full shadow-[0_2px_0_rgba(59,36,21,0.35)] transition-transform duration-150 ${on ? 'translate-x-6' : ''}`} style={{ background: 'linear-gradient(#fff, #f4e5c5)' }} />
      </span>
    </button>
  );
}

const WORLD_GLYPH: LucideIcon[] = [Castle, TreePalm, Shell, Gem, Building2, Candy, Ghost, Cloud, Zap, Cog, Moon];

/** A world's round medallion: its board colour, a rim in its trim, a glyph; or its Tripo picture. */
export function WorldEmblem({ world, size = 48, locked = false }: { world: number; size?: number; locked?: boolean }) {
  const w = WORLDS[world - 1] ?? WORLDS[0]!;
  const art = THEMES[w.theme].art;
  const pic = ART.worlds[world];
  const Glyph = WORLD_GLYPH[world - 1] ?? Castle;
  if (pic && !locked) return <img src={pic} alt="" aria-hidden width={size} height={size} className="shrink-0 object-contain" draggable={false} />;
  const face = locked ? '#e2cda3' : art.boardA;
  return (
    <span
      aria-hidden
      className="relative grid shrink-0 place-items-center rounded-full"
      style={{
        width: size, height: size, color: locked ? '#9b7f5c' : inkOn(face),
        background: `radial-gradient(circle at 35% 28%, color-mix(in srgb, ${face} 55%, #fff) 0%, ${face} 55%)`,
        boxShadow: `inset 0 0 0 ${Math.max(3, size * 0.08)}px ${locked ? '#c9a873' : art.trim}, inset 0 -${size * 0.1}px 0 ${size * 0.08}px rgba(0,0,0,0.18), 0 ${size * 0.06}px 0 rgba(43,25,13,0.45)`,
      }}
    >
      {locked ? <Lock size={size * 0.4} strokeWidth={2.75} /> : <Glyph size={size * 0.46} strokeWidth={2.5} />}
    </span>
  );
}
