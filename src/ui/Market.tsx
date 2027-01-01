import { useEffect, useMemo, useState } from 'react';
import {
  BUNDLES, DEAL_DISCOUNT, ITEMS, ITEM_BY_ID, RARITY, bundlePrice, dailyDeals, isForSale, priceToday,
  type Item, type ItemKind, type Rarity,
} from '../shared/catalog.ts';
import { ACHIEVEMENTS, bundleCostFor } from '../shared/progress.ts';
import { equipItem, purchase, purchaseBundle, useApp } from '../state/store.ts';
import { play } from '../audio/sfx.ts';
import { Burst, Coin, Counter, inkOn, ItemSwatch, RarityTag, Screen, Tabs } from './common.tsx';
import { GameIcon } from './icons.tsx';
import { Preview } from './Preview.tsx';
import { ThumbFactory, useThumb } from './Thumbs.tsx';
import { Check, Clock, Crown as CrownGlyph, Lock, Package, Shirt, Sparkles, Tag } from 'lucide-react';
import type { Look } from '../render/GameScene.tsx';

type Tab = 'deals' | 'skin' | 'hat' | 'trail' | 'bundles';

function untilReset(now: number): string {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  const ms = next.getTime() - now;
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return `${h}h ${m}m`;
}

function unlockText(item: Item): string | null {
  if (!item.unlock) return null;
  if (item.unlock.type === 'level') return `Clear level ${item.unlock.level} to earn it.`;
  const a = ACHIEVEMENTS.find((x) => x.id === (item.unlock as { id: string }).id);
  return a ? `Earned with the trophy ${a.name}: ${a.desc.toLowerCase()}.` : 'Earned with a trophy.';
}

function CardPicture({ item, size = 44 }: { item: Item; size?: number }) {
  const url = useThumb(item.id);
  return url ? <img src={url} alt="" className="relative h-full w-full object-contain" draggable={false} /> : <span className="relative"><ItemSwatch item={item} size={size} /></span>;
}

/** A small painted choice in a filter row. */
function Pill({ on, onClick, dot, children }: { on: boolean; onClick: () => void; dot?: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`display flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[15px] transition-colors duration-150 ${on ? 'bg-white text-night' : 'text-dim hover:bg-night-2'}`}>
      {dot && <span aria-hidden className="h-3.5 w-3.5 rounded-full" style={{ background: dot, boxShadow: `0 0 8px ${dot}` }} />}
      {children}
    </button>
  );
}

const BUNDLE_ITEMS = [...new Set(BUNDLES.flatMap((b) => b.items))];

const EARN: [string, string][] = [
  ['Clear a level for the first time', '50'], ['Beat a boss for the first time', '120'], ['Each new star', '25'], ['Every win', '10, plus 4 a star'], ['Trophies', '50 to 2,000'], ['Daily reward', '60 to 250'],
];

export function Market({ onBack }: { onBack: () => void }) {
  const { progress, busy, account } = useApp();
  const canBuy = account.status === 'signed-in';
  const [tab, setTab] = useState<Tab>('deals');
  const [rarity, setRarity] = useState<Rarity | 'all'>('all');
  const [owned, setOwned] = useState<'all' | 'owned' | 'new'>('all');
  const [selected, setSelected] = useState<string>(progress.equipped.skin);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  const deals = useMemo(() => dailyDeals(now), [now]);
  const item = ITEM_BY_ID.get(selected);
  const isOwned = (id: string) => progress.owned.includes(id);

  const list = useMemo(() => {
    if (tab === 'deals' || tab === 'bundles') return [];
    return ITEMS.filter((i) => i.kind === tab)
      .filter((i) => rarity === 'all' || i.rarity === rarity)
      .filter((i) => owned === 'all' || (owned === 'owned' ? progress.owned.includes(i.id) : !progress.owned.includes(i.id)))
      .sort((a, b) => RARITY[a.rarity].order - RARITY[b.rarity].order || a.price - b.price);
  }, [tab, rarity, owned, progress.owned]);

  // try-on: the selected item over what's equipped
  const look: Look = { ...progress.equipped };
  if (item) {
    if (item.kind === 'skin') look.skin = item.id;
    if (item.kind === 'hat') look.hat = item.id;
    if (item.kind === 'trail') look.trail = item.id;
  }

  const equippedId = (kind: ItemKind) => (kind === 'skin' ? progress.equipped.skin : progress.equipped[kind]);
  const counts = (kind: ItemKind) => `${ITEMS.filter((i) => i.kind === kind && progress.owned.includes(i.id)).length}/${ITEMS.filter((i) => i.kind === kind).length}`;

  const card = (i: Item, deal = false) => {
    const price = priceToday(i.id, now);
    const mine = isOwned(i.id);
    const eq = equippedId(i.kind) === i.id;
    const on = selected === i.id;
    const r = RARITY[i.rarity];
    return (
      <button
        key={i.id + (deal ? '-d' : '')}
        onClick={() => {
          play('click');
          setSelected(i.id);
        }}
        aria-pressed={on}
        className="rcard lift flex flex-col p-2 pb-2.5 text-left"
        style={{ ['--r' as string]: r.color }}
        aria-label={`${i.name}, ${r.label}${eq ? ', equipped' : mine ? ', owned' : price !== null && !i.unlock ? `, ${price} coins` : ''}`}
      >
        <span className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-[14px]">
          <span className="glow" aria-hidden />
          <CardPicture item={i} />
        </span>
        <span className="absolute top-2.5 left-2.5 rounded-full px-2 py-0.5 font-display text-xs" style={{ background: r.color, color: inkOn(r.color) }}>{r.label}</span>
        {deal && !mine && <span className="num absolute top-2.5 right-2.5 rounded-lg bg-[#e44d33] px-1.5 py-0.5 text-xs text-white shadow-[0_2px_0_#8f2413]">-{DEAL_DISCOUNT * 100}%</span>}
        {eq && <span className="absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-leaf text-[#0f2e0c] shadow-[0_0_0_3px_#1a1e33]"><Check size={17} strokeWidth={3.5} /></span>}
        <span className="display mt-1.5 w-full truncate px-1 text-base leading-tight text-white">{i.name}</span>
        <span className="mt-0.5 flex h-6 items-center gap-1 px-1 text-[15px] font-bold text-dim">
          {eq ? <><Check size={15} strokeWidth={3} />Equipped</> : mine ? <><Check size={15} strokeWidth={3} />Owned</> : i.unlock ? <><Lock size={14} strokeWidth={2.75} />Earned by play</> : price !== null ? <span className="flex items-baseline gap-2"><Coin n={price} className="text-white" />{deal && <s className="num text-sm">{i.price.toLocaleString()}</s>}</span> : null}
        </span>
      </button>
    );
  };

  const price = item ? priceToday(item.id, now) ?? 0 : 0;
  const short = !!item && !isOwned(item.id) && isForSale(item) && canBuy && progress.coins < price;
  const grid = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4';
  const glow = item ? RARITY[item.rarity].color : '#d6bd8c';
  const buy = async () => {
    if (!item) return;
    if (await purchase(item.id)) {
      play('buy');
      setRevealed(item.id);
      await equipItem(item.kind, item.id);
    }
  };

  return (
    <Screen title="Shop" icon="bag" onBack={onBack} wide dark right={<Counter icon="coin" value={progress.coins.toLocaleString()} label={`${progress.coins} coins`} className="text-ink" />}>
      <ThumbFactory ids={tab === 'deals' ? deals : tab === 'bundles' ? BUNDLE_ITEMS : list.map((x) => x.id)} />
      <div className="flex min-h-0 grow flex-col gap-3 px-3 pb-3 md:flex-row md:gap-5 md:px-5 md:pb-5">
        {/* the stage: the item on a lit pedestal */}
        <div className="relative flex shrink-0 overflow-hidden rounded-[22px] bg-[#151829] md:w-[360px] md:flex-col" style={{ boxShadow: 'inset 0 0 0 2px #2d3254' }}>
          <div aria-hidden className="pointer-events-none absolute inset-0 transition-[background] duration-300" style={{ background: `radial-gradient(70% 55% at 50% 45%, color-mix(in srgb, ${glow} 38%, transparent), transparent 70%)` }} />
          <Preview look={look} glow={glow} className="relative h-[170px] w-[44%] shrink-0 md:h-auto md:min-h-0 md:w-full md:grow" />
          {item && (
            <div className="relative flex min-w-0 grow flex-col justify-center p-3 md:grow-0 md:items-center md:p-5 md:pt-0 md:text-center">
              <h3 className="text-xl leading-tight text-white md:text-[28px]">{item.name}</h3>
              <span className="mt-1.5"><RarityTag rarity={item.rarity} /></span>
              <p className="mt-1.5 line-clamp-2 text-[15px] text-dim md:mt-2 md:line-clamp-none md:text-base">{item.unlock && !isOwned(item.id) ? unlockText(item) : item.desc}</p>
              <div className="mt-3 flex w-full md:mt-4">
                {isOwned(item.id) ? (
                  equippedId(item.kind) === item.id ? (
                    item.kind === 'skin' ? <span className="display flex min-h-[52px] grow items-center justify-center gap-2 rounded-2xl bg-[#151829] text-lg text-[#9be27f] shadow-[inset_0_0_0_2px_#2f7d2c]"><Check size={20} strokeWidth={3} />Equipped</span> : (
                      <button className="btn min-h-[52px] grow text-base" onClick={() => void equipItem(item.kind, null)}>Take off</button>
                    )
                  ) : (
                    <button className="btn btn-primary min-h-[52px] grow text-lg" onClick={() => { play('click'); void equipItem(item.kind, item.id); }}>Equip</button>
                  )
                ) : isForSale(item) ? (
                  <button className="btn btn-gold btn-hero min-h-[58px] grow text-[22px] md:min-h-[66px] md:text-[26px]" disabled={busy || short} onClick={() => void buy()} aria-label={canBuy ? `Buy for ${price} coins` : undefined}>
                    {canBuy ? <><Coin n={price} className="text-[1.05em]" /><span className="opacity-60" aria-hidden>·</span>Buy</> : 'Sign in to buy'}
                  </button>
                ) : (
                  <span className="display flex min-h-[52px] grow items-center justify-center gap-2 rounded-2xl bg-[#151829] px-3 text-base text-dim"><Lock size={18} strokeWidth={2.75} />Earned by play</span>
                )}
              </div>
              {short && <p className="mt-2 text-[15px] text-dim">You need {(price - progress.coins).toLocaleString()} more coins.</p>}
            </div>
          )}
        </div>

        {/* the shelves */}
        <div className="flex min-h-0 min-w-0 grow flex-col">
          <div className="flex shrink-0 pb-2">
            <Tabs<Tab>
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'deals', label: <><Tag size={17} strokeWidth={2.5} />Deals</> },
                { id: 'skin', label: <><Shirt size={17} strokeWidth={2.5} />Skins <span className="num opacity-70">{counts('skin')}</span></> },
                { id: 'hat', label: <><CrownGlyph size={17} strokeWidth={2.5} />Hats <span className="num opacity-70">{counts('hat')}</span></> },
                { id: 'trail', label: <><Sparkles size={17} strokeWidth={2.5} />Trails <span className="num opacity-70">{counts('trail')}</span></> },
                { id: 'bundles', label: <><Package size={17} strokeWidth={2.5} />Bundles</> },
              ]}
            />
          </div>
          {(tab === 'skin' || tab === 'hat' || tab === 'trail') && (
            <div className="no-bar flex shrink-0 items-center gap-0.5 overflow-x-auto pb-2">
              <select className="field display mr-1.5 min-h-11 shrink-0 text-[15px]" value={owned} onChange={(e) => setOwned(e.target.value as typeof owned)} aria-label="Show">
                <option value="all">All items</option>
                <option value="owned">Owned</option>
                <option value="new">Not owned</option>
              </select>
              {(['all', ...Object.keys(RARITY)] as ('all' | Rarity)[]).map((r) => (
                <Pill key={r} on={rarity === r} onClick={() => setRarity(r)} dot={r === 'all' ? undefined : RARITY[r].color}>{r === 'all' ? 'All' : RARITY[r].label}</Pill>
              ))}
            </div>
          )}
          <div className="scroll-area -mx-2 grow px-2 pt-2 pb-3">
            {tab === 'deals' && (
              <>
                <p className="mb-3 flex items-center gap-2 text-base text-dim"><Clock size={18} strokeWidth={2.5} className="shrink-0" />{DEAL_DISCOUNT * 100}% off until the shelf changes in <b className="num text-white">{untilReset(now)}</b></p>
                <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">{deals.map((id) => card(ITEM_BY_ID.get(id) as Item, true))}</div>
                <h3 className="mt-8 flex items-center gap-2 text-xl text-white"><GameIcon name="coin" size={28} />How to earn coins</h3>
                <dl className="mt-2 grid gap-x-10 sm:grid-cols-2">
                  {EARN.map(([what, n]) => (
                    <div key={what} className="flex items-baseline justify-between gap-4 border-b-2 border-night-line py-2.5 text-base"><dt className="text-dim">{what}</dt><dd className="num shrink-0 text-white">{n}</dd></div>
                  ))}
                </dl>
                <p className="mt-4 text-[15px] text-dim">Every price is fixed and shown up front. No real money and no random boxes.</p>
              </>
            )}
            {(tab === 'skin' || tab === 'hat' || tab === 'trail') && (list.length > 0
              ? <div className={grid}>{list.map((i) => card(i, deals.includes(i.id)))}</div>
              : (
                <div className="grid justify-items-center gap-4 py-14 text-center">
                  <p className="text-lg text-dim">Nothing matches these filters.</p>
                  <button className="btn px-6 text-base" onClick={() => { setRarity('all'); setOwned('all'); }}>Show all items</button>
                </div>
              ))}
            {tab === 'bundles' && (
              <div className="grid gap-4 lg:grid-cols-2">
                {BUNDLES.map((b) => <Bundle key={b.id} b={b} owned={isOwned} onPick={setSelected} />)}
              </div>
            )}
          </div>
        </div>
      </div>
      {revealed && <Reveal id={revealed} onClose={() => setRevealed(null)} />}
    </Screen>
  );
}

/** The moment after buying: the card turns over in a burst of light. */
function Reveal({ id, onClose }: { id: string; onClose: () => void }) {
  const it = ITEM_BY_ID.get(id);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!it) return null;
  const r = RARITY[it.rarity];
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-[#0c0e1c]/80 p-6" onClick={onClose} role="dialog" aria-label={`New ${it.kind}: ${it.name}`}>
      <div className="grid justify-items-center gap-5 text-center" onClick={(e) => e.stopPropagation()}>
        <p className="pop display text-[30px] text-white" style={{ animationDelay: '0.35s' }}>New {it.kind}!</p>
        <div className="relative">
          <Burst n={18} dist={150} colors={[r.color, '#fff', '#ffc43d']} delay={0.3} />
          <div className="rcard flip-in flex w-[220px] flex-col p-3 pb-4" style={{ ['--r' as string]: r.color }}>
            <span className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-[14px]"><span className="glow" aria-hidden /><CardPicture item={it} size={60} /></span>
            <span className="display mt-2 text-[22px] text-white">{it.name}</span>
            <span className="mt-1 self-center"><RarityTag rarity={it.rarity} /></span>
          </div>
        </div>
        <button className="btn btn-primary min-h-[54px] w-[220px] text-xl" onClick={onClose} autoFocus>Nice!</button>
      </div>
    </div>
  );
}

function Bundle({ b, owned, onPick }: { b: (typeof BUNDLES)[number]; owned: (id: string) => boolean; onPick: (id: string) => void }) {
  const { progress, busy, account } = useApp();
  const canBuy = account.status === 'signed-in';
  const cost = bundleCostFor(progress, b.id);
  const top = b.items.map((id) => ITEM_BY_ID.get(id) as Item).sort((x, y) => RARITY[y.rarity].order - RARITY[x.rarity].order)[0]!;
  return (
    <div className="rcard p-4" style={{ ['--r' as string]: RARITY[top.rarity].color }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xl leading-tight text-white">{b.name}</h3>
          <p className="mt-0.5 text-[15px] text-dim">{b.desc}</p>
        </div>
        <span className="num shrink-0 rounded-lg bg-[#e44d33] px-2 py-0.5 text-sm text-white shadow-[0_2px_0_#8f2413]">-{Math.round(b.discount * 100)}%</span>
      </div>
      <div className="mt-3 flex gap-2.5">
        {b.items.map((id) => {
          const it = ITEM_BY_ID.get(id) as Item;
          return (
            <button key={id} onClick={() => onPick(id)} className="rcard lift relative grid aspect-[4/3] min-w-0 flex-1 place-items-center overflow-hidden" style={{ ['--r' as string]: RARITY[it.rarity].color }} aria-label={`Try on ${it.name}`} title={it.name}>
              <CardPicture item={it} />
              {owned(id) && <span className="absolute top-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-leaf text-[#0f2e0c]"><Check size={15} strokeWidth={3.5} /></span>}
            </button>
          );
        })}
      </div>
      {b.items.every(owned) ? (
        <p className="display mt-3 flex min-h-[46px] items-center gap-2 text-base text-[#9be27f]"><Check size={19} strokeWidth={3} />All yours</p>
      ) : (
        <button
          className="btn btn-gold mt-3 min-h-[52px] w-full text-lg"
          disabled={busy || (canBuy && progress.coins < cost)}
          onClick={async () => {
            if (await purchaseBundle(b.id)) play('buy');
          }}
        >
          Buy for <Coin n={cost} />
          {cost < bundlePrice(b) && <span className="text-sm">for what's missing</span>}
        </button>
      )}
    </div>
  );
}
