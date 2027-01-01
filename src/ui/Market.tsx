import { eventOfSkin, nextRun } from '../shared/events.ts';
import { useEffect, useMemo, useState } from 'react';
import {
  BUNDLES, DEAL_DISCOUNT, ITEMS, ITEM_BY_ID, RARITY, bundlePrice, dailyDeals, isForSale, priceToday,
  type Item, type ItemKind, type Rarity,
} from '../shared/catalog.ts';
import { ACHIEVEMENTS, bundleCostFor } from '../shared/progress.ts';
import { equipItem, purchase, purchaseBundle, useApp } from '../state/store.ts';
import { play } from '../audio/sfx.ts';
import { Burst, Coin, ItemSwatch, RARITY_UI, RarityTag, TitleChip } from './common.tsx';
import { ART } from './art.ts';
import { GameIcon } from './icons.tsx';
import { Preview } from './Preview.tsx';
import { ThumbFactory, useThumb } from './Thumbs.tsx';
import { Check, ChevronLeft, Clock, EyeOff, Lock, X } from 'lucide-react';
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
  if (item.unlock.type === 'event') {
    const e = eventOfSkin(item.id);
    if (!e) return null;
    const start = nextRun(e.id, Date.now());
    return start <= Date.now() ? `Earn it this week in ${e.name}.` : `Earn it in ${e.name}, back on ${new Date(start).toLocaleDateString(undefined, { day: 'numeric', month: 'long', timeZone: 'UTC' })}.`;
  }
  const a = ACHIEVEMENTS.find((x) => x.id === (item.unlock as { id: string }).id);
  return a ? `Earned with the trophy ${a.name}: ${a.desc.toLowerCase()}.` : 'Earned with a trophy.';
}

function CardPicture({ item, size = 44 }: { item: Item; size?: number }) {
  const url = useThumb(item.id);
  return url ? <img src={url} alt="" className="relative h-full w-full object-contain" draggable={false} /> : <span className="relative"><ItemSwatch item={item} size={size} /></span>;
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
    const r = RARITY_UI[i.rarity];
    return (
      <button
        key={i.id + (deal ? '-d' : '')}
        onClick={() => {
          play('click');
          setSelected(i.id);
        }}
        aria-pressed={on}
        className="scard lift flex flex-col items-center p-2 pb-3 text-center"
        style={{ ['--r' as string]: r.color, ['--rd' as string]: r.deep }}
        aria-label={`${i.name}, ${RARITY[i.rarity].label}${eq ? ', equipped' : mine ? ', owned' : price !== null && !i.unlock ? `, ${price} coins` : ''}`}
      >
        <span className="relative grid aspect-[5/4] w-full place-items-center overflow-hidden rounded-[14px]">
          <span aria-hidden className="absolute inset-[12%_18%_22%] rounded-full" style={{ background: `radial-gradient(closest-side, color-mix(in srgb, ${r.color} 60%, transparent), transparent)` }} />
          <CardPicture item={i} />
        </span>
        {deal && !mine && <span className="num absolute top-2 left-2 rounded-lg bg-[#e44d33] px-1.5 py-0.5 text-xs text-white shadow-[0_2px_0_#8f2413]">-{DEAL_DISCOUNT * 100}%</span>}
        {eq && <span className="absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-leaf text-[#0f2e0c] shadow-[0_0_0_3px_rgba(0,0,0,0.35)]"><Check size={17} strokeWidth={3.5} /></span>}
        <span className="display mt-1 w-full truncate px-1 text-[17px] leading-tight text-white [text-shadow:0_2px_0_rgba(0,0,0,0.45)]">{i.name}</span>
        <span className="mt-1"><RarityTag rarity={i.rarity} small /></span>
        <span className="price-chip mt-2 text-[15px]">
          {eq ? <><Check size={16} strokeWidth={3} className="ml-1.5 text-[#9be27f]" />Equipped</> : mine ? <><Check size={16} strokeWidth={3} className="ml-1.5 text-[#9be27f]" />Owned</> : i.unlock ? <><Lock size={15} strokeWidth={2.75} className="ml-1.5" />Earn it</> : price !== null ? <><GameIcon name="coin" size={24} />{price.toLocaleString()}{deal && <s className="text-xs opacity-60">{i.price.toLocaleString()}</s>}</> : null}
        </span>
      </button>
    );
  };

  const price = item ? priceToday(item.id, now) ?? 0 : 0;
  const short = !!item && !isOwned(item.id) && isForSale(item) && canBuy && progress.coins < price;
  const grid = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4';
  const buy = async () => {
    if (!item) return;
    if (await purchase(item.id)) {
      play('buy');
      setRevealed(item.id);
      await equipItem(item.kind, item.id);
    }
  };
  const TITLE: Record<Tab, string> = { deals: 'Deals', skin: 'Skins', hat: 'Hats', trail: 'Trails', bundles: 'Bundles' };
  const back = () => { play('click'); onBack(); };

  const hero = item && (
    <div className="flex shrink-0 flex-col items-center md:w-[380px] md:justify-center md:pb-5">
      <div className="relative aspect-[6/5] w-full max-w-[420px]">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[6%] mx-auto h-[70%] w-[90%] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(255,170,40,0.45), transparent)' }} />
        <Preview look={look} glow="#ffc43d" className="absolute inset-0" />
        {/* the crown emblem on the pedestal's face */}
        <span aria-hidden className="absolute bottom-[9%] left-1/2 grid h-12 w-12 -translate-x-1/2 place-items-center" style={{ clipPath: 'polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0 50%)', background: 'linear-gradient(180deg, #5b4b45, #3a2e2b)' }}>
          <GameIcon name="crown" size={30} />
        </span>
      </div>
      <div className="flex w-full flex-col items-center px-4 text-center">
        <h3 className="text-[32px] leading-tight font-bold text-white [text-shadow:0_3px_0_rgba(0,0,0,0.5)] md:text-[36px]" style={{ WebkitTextStroke: '1px rgba(0,0,0,0.35)' }}>{item.name}</h3>
        <span className="mt-1.5"><RarityTag rarity={item.rarity} /></span>
        <p className="mt-2 line-clamp-2 min-h-[1.5em] text-base text-[#e9dccb]">{item.unlock && !isOwned(item.id) ? unlockText(item) : item.desc}</p>
        <div className="mt-4 flex w-full max-w-[340px]">
          {isOwned(item.id) ? (
            equippedId(item.kind) === item.id ? (
              item.kind === 'skin' ? <span className="display flex min-h-[60px] grow items-center justify-center gap-2 rounded-[20px] bg-black/35 text-xl text-[#9be27f] shadow-[inset_0_0_0_2px_#4fae38]"><Check size={22} strokeWidth={3} />Equipped</span> : (
                <button className="btn min-h-[60px] grow text-lg" onClick={() => void equipItem(item.kind, null)}>Take off</button>
              )
            ) : (
              <button className="btn btn-primary btn-hero min-h-[64px] grow" onClick={() => { play('click'); void equipItem(item.kind, item.id); }}>
                <span className="text-stroke text-[26px]" style={{ ['--stroke' as string]: '#1d5a1b' }}>Equip</span>
              </button>
            )
          ) : isForSale(item) ? (
            <button className="btn btn-gold btn-hero shine-sweep min-h-[66px] grow" disabled={busy || short} onClick={() => void buy()} aria-label={canBuy ? `Buy for ${price} coins` : undefined}>
              {canBuy ? <span className="num flex items-center gap-2.5 text-[30px]"><GameIcon name="coin" size={40} />{price.toLocaleString()}</span> : <span className="text-[22px]">Sign in to buy</span>}
            </button>
          ) : (
            <span className="display flex min-h-[60px] grow items-center justify-center gap-2 rounded-[20px] bg-black/35 px-3 text-base text-[#e9dccb]"><Lock size={18} strokeWidth={2.75} />Earned by play</span>
          )}
        </div>
        {short && <p className="mt-2 text-[15px] text-[#e9dccb]">You need {(price - progress.coins).toLocaleString()} more coins.</p>}
      </div>
    </div>
  );

  const shelves = (
    <>
      <div className="no-bar flex shrink-0 gap-1.5 overflow-x-auto pb-2" role="tablist" aria-label="Shelves">
        {(['deals', 'skin', 'hat', 'trail', 'bundles'] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => { play('click'); setTab(t); }} className={`display flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[15px] transition-colors duration-150 ${tab === t ? 'bg-white/90 text-[#2a1d22]' : 'bg-white/8 text-[#e9dccb] hover:bg-white/15'}`}>
            {TITLE[t]}{t !== 'deals' && t !== 'bundles' && <span className="num text-[13px] opacity-65">{counts(t)}</span>}
          </button>
        ))}
      </div>
      {(tab === 'skin' || tab === 'hat' || tab === 'trail') && (
        <div className="no-bar flex shrink-0 items-center gap-1.5 overflow-x-auto pb-2">
          {(['all', ...Object.keys(RARITY)] as ('all' | Rarity)[]).map((r) => (
            <button key={r} onClick={() => setRarity(r)} aria-pressed={rarity === r} className={`display flex min-h-10 shrink-0 items-center rounded-full px-4 text-[15px] ${rarity === r ? 'gold-pill-on' : 'bg-white/8 text-[#e9dccb] hover:bg-white/15'}`}>
              {r === 'all' ? 'All' : RARITY[r].label}
            </button>
          ))}
          <button onClick={() => setOwned(owned === 'new' ? 'all' : 'new')} aria-pressed={owned === 'new'} className={`display ml-1 flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[15px] ${owned === 'new' ? 'gold-pill-on' : 'bg-white/8 text-[#e9dccb] hover:bg-white/15'}`}>
            <EyeOff size={16} strokeWidth={2.5} />Hide owned
          </button>
        </div>
      )}
      <div className="pt-2 pb-3">
        {tab === 'deals' && (
          <>
            <p className="mb-3 flex items-center gap-2 text-base text-[#e9dccb]"><Clock size={18} strokeWidth={2.5} className="shrink-0" />{DEAL_DISCOUNT * 100}% off until the shelf changes in <b className="num text-white">{untilReset(now)}</b></p>
            <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">{deals.map((id) => card(ITEM_BY_ID.get(id) as Item, true))}</div>
            <h3 className="mt-8 flex items-center gap-2 text-xl text-white"><GameIcon name="coin" size={28} />How to earn coins</h3>
            <dl className="mt-2 grid gap-x-10 sm:grid-cols-2">
              {EARN.map(([what, n]) => (
                <div key={what} className="flex items-baseline justify-between gap-4 border-b border-white/12 py-2.5 text-base"><dt className="text-[#e9dccb]">{what}</dt><dd className="num shrink-0 text-white">{n}</dd></div>
              ))}
            </dl>
            <p className="mt-4 text-[15px] text-[#cbbba6]">Every price is fixed and shown up front. No real money and no random boxes.</p>
          </>
        )}
        {(tab === 'skin' || tab === 'hat' || tab === 'trail') && (list.length > 0
          ? <div className={grid}>{list.map((i) => card(i, deals.includes(i.id)))}</div>
          : (
            <div className="grid justify-items-center gap-4 py-14 text-center">
              <p className="text-lg text-[#e9dccb]">Nothing matches these filters.</p>
              <button className="btn px-6 text-base" onClick={() => { setRarity('all'); setOwned('all'); }}>Show all items</button>
            </div>
          ))}
        {tab === 'bundles' && (
          <div className="grid gap-4 lg:grid-cols-2">
            {BUNDLES.map((b) => <Bundle key={b.id} b={b} owned={isOwned} onPick={setSelected} />)}
          </div>
        )}
      </div>
    </>
  );

  return (
    <section className="dark pointer-events-auto absolute inset-0 overflow-hidden" aria-label="Shop">
      <FireRoom />
      <ThumbFactory ids={tab === 'deals' ? deals : tab === 'bundles' ? BUNDLE_ITEMS : list.map((x) => x.id)} />
      <div className="float-in relative mx-auto flex h-full max-w-6xl flex-col gap-3 p-2 pb-3 sm:p-5" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}>
        <header className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <button className="glass-btn h-12 w-12 shrink-0" onClick={back} aria-label="Back"><ChevronLeft size={30} strokeWidth={3} /></button>
          <div className="min-w-0 grow"><TitleChip>{TITLE[tab]}</TitleChip></div>
          <span className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-black/45 pr-4 pl-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]" role="group" aria-label={`${progress.coins} coins`}>
            <GameIcon name="coin" size={38} /><span className="num text-xl text-white">{progress.coins.toLocaleString()}</span>
          </span>
          <button className="glass-btn hidden h-12 w-12 shrink-0 sm:inline-grid" onClick={back} aria-label="Close shop"><X size={28} strokeWidth={3} /></button>
        </header>
        <div className="glass flex min-h-0 grow flex-col overflow-hidden md:flex-row">
          {/* phones: one scroll with the stage on top; wider: the stage beside the shelves */}
          <div className="scroll-area flex min-h-0 grow flex-col md:flex-row md:overflow-hidden">
            {hero}
            <div className="flex min-w-0 grow flex-col px-3 pt-3 md:m-3 md:ml-0 md:overflow-y-auto md:rounded-[22px] md:bg-black/25 md:px-4 md:pt-4 scroll-area">{shelves}</div>
          </div>
        </div>
      </div>
      {revealed && <Reveal id={revealed} onClose={() => setRevealed(null)} />}
    </section>
  );
}

/** The fire-lit stone room behind the shop: torches, a crown banner, all soft and out of focus. */
function FireRoom() {
  if (ART.shopRoom) return <div aria-hidden className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${ART.shopRoom}), linear-gradient(#2a1a14, #1c120e)` }} />;
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[#241610]">
      <div className="absolute inset-0" style={{
        background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0 3px, transparent 3px 64px), repeating-linear-gradient(90deg, rgba(0,0,0,0.22) 0 3px, transparent 3px 112px), linear-gradient(180deg, #4a2e20 0%, #3a2418 55%, #1c110c 100%)',
        filter: 'blur(3px)',
      }} />
      <div className="absolute top-[3%] left-1/2 h-[34%] w-[min(22vw,180px)] -translate-x-1/2 rounded-b-lg" style={{ background: 'linear-gradient(180deg, #8f1f1a, #b3302a 60%, #7a1713)', filter: 'blur(2.5px)', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 88%, 0 100%)' }}>
        <svg viewBox="0 0 48 48" className="absolute top-[30%] left-1/2 w-1/2 -translate-x-1/2 opacity-80"><path d="M6 16L15 24L24 9L33 24L42 16L38 38H10Z" fill="#e8a93a" /></svg>
      </div>
      <div className="fire-glow absolute top-[8%] left-[2%] h-[46%] w-[30%] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(255,150,40,0.75), rgba(255,90,20,0.25) 55%, transparent)' }} />
      <div className="fire-glow absolute top-[8%] right-[2%] h-[46%] w-[30%] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(255,150,40,0.75), rgba(255,90,20,0.25) 55%, transparent)', animationDelay: '-1.3s' }} />
      <div className="absolute inset-x-0 bottom-0 h-[30%]" style={{ background: 'radial-gradient(60% 100% at 50% 100%, rgba(255,140,50,0.35), transparent 70%)' }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(90% 80% at 50% 45%, transparent 40%, rgba(10,5,3,0.65) 100%)' }} />
    </div>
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
  const r = RARITY_UI[it.rarity];
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-[#0c0e1c]/80 p-6" onClick={onClose} role="dialog" aria-label={`New ${it.kind}: ${it.name}`}>
      <div className="grid justify-items-center gap-5 text-center" onClick={(e) => e.stopPropagation()}>
        <p className="pop display text-[30px] text-white" style={{ animationDelay: '0.35s' }}>New {it.kind}!</p>
        <div className="relative">
          <Burst n={18} dist={150} colors={[r.color, '#fff', '#ffc43d']} delay={0.3} />
          <div className="scard flip-in flex w-[220px] flex-col p-3 pb-4" style={{ ['--r' as string]: r.color, ['--rd' as string]: r.deep }}>
            <span className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-[14px]"><CardPicture item={it} size={60} /></span>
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
    <div className="scard p-4" style={{ ['--r' as string]: RARITY_UI[top.rarity].color, ['--rd' as string]: RARITY_UI[top.rarity].deep }}>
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
            <button key={id} onClick={() => onPick(id)} className="scard lift relative grid aspect-[4/3] min-w-0 flex-1 place-items-center overflow-hidden" style={{ ['--r' as string]: RARITY_UI[it.rarity].color, ['--rd' as string]: RARITY_UI[it.rarity].deep }} aria-label={`Try on ${it.name}`} title={it.name}>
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
          className="btn btn-gold btn-hero mt-3 min-h-[56px] w-full text-xl"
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
