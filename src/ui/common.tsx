import type { ReactNode } from 'react';
import { RARITY, type HatItem, type Item, type Pattern, type SkinItem, type TrailItem } from '../shared/catalog.ts';
import { play } from '../audio/sfx.ts';
import { ChevronLeft } from 'lucide-react';

export function Coin({ n, className = '' }: { n: number; className?: string }) {
  return (
    <span className={`num inline-flex items-center gap-1 font-semibold text-amber-300 ${className}`}>
      <span aria-hidden className="relative inline-block h-[1em] w-[1em] rounded-full bg-gradient-to-b from-amber-200 to-amber-500 shadow-[inset_0_-2px_0_rgba(146,64,14,0.55),0_0_0_1.5px_rgba(180,83,9,0.9)]">
        <span className="absolute inset-[28%] rounded-full border border-amber-700/50" />
      </span>
      <span>{n.toLocaleString()}</span>
    </span>
  );
}

export function Stars({ n, size = 'text-base', of = 3 }: { n: number; size?: string; of?: number }) {
  return (
    <span className={`${size} tracking-tight`} aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={i < n ? 'text-yellow-300 drop-shadow-[0_0_4px_rgba(253,224,71,0.6)]' : 'text-white/20'}>★</span>
      ))}
    </span>
  );
}

export function RarityTag({ rarity }: { rarity: Item['rarity'] }) {
  const r = RARITY[rarity];
  return (
    <span className="display rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: r.color, background: r.color + '1f', border: `1px solid ${r.color}55` }}>
      {r.label}
    </span>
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

const HAT_EMOJI: Record<HatItem['model'], string> = {
  crown: '👑', horns: '😈', tophat: '🎩', wizard: '🧙', halo: '😇', party: '🥳', viking: '⚔️', pirate: '🏴‍☠️', cowboy: '🤠',
  antenna: '👽', bow: '🎀', flower: '🌼', chef: '👨‍🍳', beanie: '🧢', headphones: '🎧', shades: '🕶️', mohawk: '🦔', unicorn: '🦄',
  wings: '🪽', tiara: '💎', astronaut: '🧑‍🚀', pumpkin: '🎃',
};
const TRAIL_EMOJI: Record<TrailItem['effect'], string> = {
  sparkle: '✨', fire: '🔥', bubbles: '🫧', hearts: '💕', stars: '🌟', snow: '❄️', leaves: '🍃', pixels: '👾', smoke: '💨', rainbow: '🌈',
  lightning: '⚡', notes: '🎶', coins: '🪙', petals: '🌸', ghosts: '👻', confetti: '🎊',
};

const SHAPE_EMOJI: Record<string, string> = {
  dragon: '🐉', phoenix: '🔥', mech: '🤖', crystal: '💎', skeleton: '💀', kraken: '🐙', eel: '⚡', galaxy: '🌌', ninja: '🥷',
  train: '🚂', plush: '🧸', gummy: '🍬', bee: '🐝', tiger: '🐯', ghost: '👻', cactus: '🌵', golem: '🌋', unicorn: '🦄',
};

export function ItemSwatch({ item, size = 44 }: { item: Item; size?: number }) {
  if (item.kind === 'skin' && item.shape)
    return (
      <div className="relative">
        <SkinSwatch skin={item} size={size} />
        <span className="absolute -top-2 -left-2 drop-shadow" style={{ fontSize: size * 0.5 }} aria-hidden>{SHAPE_EMOJI[item.shape]}</span>
      </div>
    );
  if (item.kind === 'skin') return <SkinSwatch skin={item} size={size} />;
  const emoji = item.kind === 'hat' ? HAT_EMOJI[item.model] : TRAIL_EMOJI[item.effect];
  const color = item.kind === 'hat' ? item.color : item.color;
  return (
    <div className="grid place-items-center rounded-xl" style={{ width: size * 1.3, height: size, background: `radial-gradient(circle, ${color}55, transparent 70%)` }} aria-hidden>
      <span style={{ fontSize: size * 0.62, lineHeight: 1 }}>{emoji}</span>
    </div>
  );
}

export function Screen({ title, onBack, children, right, wide }: { title: string; onBack: () => void; children: ReactNode; right?: ReactNode; wide?: boolean }) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-stretch justify-center p-2 sm:items-center sm:p-4">
      <div className={`panel float-in flex max-h-full w-full flex-col overflow-hidden rounded-3xl ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <button
            className="btn btn-ghost h-10 w-10 shrink-0 rounded-full"
            onClick={() => {
              play('click');
              onBack();
            }}
            aria-label="Back"
          >
            <ChevronLeft size={22} strokeWidth={2} />
          </button>
          <h2 className="grow truncate text-xl font-semibold tracking-wide text-white sm:text-2xl">{title}</h2>
          {right}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto rounded-full bg-black/35 p-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => {
            play('click');
            onChange(t.id);
          }}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${value === t.id ? 'bg-white text-slate-900 shadow' : 'text-slate-300 hover:bg-white/10'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
