import { useEffect, useMemo, useState } from 'react';
import {
  BUNDLES, DEAL_DISCOUNT, ITEMS, ITEM_BY_ID, RARITY, bundlePrice, dailyDeals, isForSale, priceToday,
  type Item, type ItemKind, type Rarity,
} from '../shared/catalog.ts';
import { ACHIEVEMENTS, bundleCostFor } from '../shared/progress.ts';
import { equipItem, purchase, purchaseBundle, useApp } from '../state/store.ts';
import { play } from '../audio/sfx.ts';
import { Coin, ItemSwatch, RarityTag, Screen, Tabs } from './common.tsx';
import { Preview } from './Preview.tsx';
import { ThumbFactory, useThumb } from './Thumbs.tsx';
import { Crown, Package, Palette, Sparkles, Tag } from 'lucide-react';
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
  if (item.unlock.type === 'level') return `Clear level ${item.unlock.level} to earn`;
  const a = ACHIEVEMENTS.find((x) => x.id === (item.unlock as { id: string }).id);
  return a ? `Achievement: ${a.name} (${a.desc})` : 'Earned by an achievement';
}

function CardPicture({ item }: { item: Item }) {
  const url = useThumb(item.id);
  return url ? <img src={url} alt="" className="h-16 w-[86px] object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]" draggable={false} /> : <ItemSwatch item={item} size={40} />;
}

export function Market({ onBack }: { onBack: () => void }) {
  const { progress, busy, account } = useApp();
  const canBuy = account.status === 'signed-in';
  const [tab, setTab] = useState<Tab>('deals');
  const [rarity, setRarity] = useState<Rarity | 'all'>('all');
  const [owned, setOwned] = useState<'all' | 'owned' | 'new'>('all');
  const [selected, setSelected] = useState<string>(progress.equipped.skin);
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
    return (
      <button
        key={i.id + (deal ? '-d' : '')}
        onClick={() => {
          play('click');
          setSelected(i.id);
        }}
        data-selected={selected === i.id}
        className={`frame lift relative flex flex-col items-center gap-1 p-2.5 text-center ${RARITY[i.rarity].order >= 3 ? 'frame-glow' : ''} ${selected === i.id ? 'bg-white/10' : ''}`}
        style={{ ['--r' as string]: RARITY[i.rarity].color }}
        aria-label={`${i.name}, ${RARITY[i.rarity].label}${mine ? ', owned' : ''}`}
      >
        {(i.rarity === 'legendary' || i.rarity === 'mythic' || i.rarity === 'exotic') && <span className="shiny pointer-events-none absolute inset-0 rounded-xl" />}
        <div className="flex h-16 items-center">
          <CardPicture item={i} />
        </div>
        <p className="display w-full truncate text-sm font-semibold">{i.name}</p>
        <div className="text-[10px]">
          {eq ? <span className="font-semibold text-emerald-300">Equipped</span> : mine ? <span className="text-slate-300">Owned</span> : i.unlock ? <span className="text-amber-300">Earned by play</span> : price !== null ? (
            <span className="flex items-center gap-1">
              {deal && <s className="text-slate-500">{i.price}</s>}
              <Coin n={price} />
            </span>
          ) : null}
        </div>
        {deal && !mine && <span className="absolute -top-2 right-1 rounded-full bg-pink-500 px-1.5 text-[10px] font-extrabold">-{DEAL_DISCOUNT * 100}%</span>}
      </button>
    );
  };

  return (
    <Screen title="Market" onBack={onBack} wide right={<Coin n={progress.coins} className="text-lg" />}>
      <ThumbFactory ids={tab === 'deals' ? deals : list.map((x) => x.id)} />
      <div className="flex min-h-0 grow flex-col md:flex-row">
        {/* preview / details */}
        <div className="flex shrink-0 flex-col border-b border-white/10 md:w-80 md:border-r md:border-b-0">
          <Preview look={look} className="h-44 w-full md:h-64" />
          {item && (
            <div className="p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg font-extrabold">{item.name}</p>
                <RarityTag rarity={item.rarity} />
              </div>
              <p className="text-xs text-slate-300">{item.desc}</p>
              <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-500">{item.kind === 'skin' ? (item.shape ? 'Shaped skin · animated' : `Skin · ${item.pattern}`) : item.kind === 'hat' ? 'Hat' : 'Trail'}</p>
              <div className="mt-3 flex gap-2">
                {isOwned(item.id) ? (
                  equippedId(item.kind) === item.id ? (
                    item.kind === 'skin' ? <span className="btn btn-ghost grow py-2 text-sm">Equipped</span> : (
                      <button className="btn btn-ghost grow py-2 text-sm" onClick={() => void equipItem(item.kind, null)}>Take off</button>
                    )
                  ) : (
                    <button className="btn btn-primary grow py-2" onClick={() => { play('click'); void equipItem(item.kind, item.id); }}>Equip</button>
                  )
                ) : item.unlock ? (
                  <p className="text-xs font-semibold text-amber-300">{unlockText(item)}</p>
                ) : isForSale(item) ? (
                  <button
                    className="btn btn-gold grow py-2"
                    disabled={busy || (canBuy && progress.coins < (priceToday(item.id, now) ?? Infinity))}
                    onClick={async () => {
                      if (await purchase(item.id)) {
                        play('buy');
                        await equipItem(item.kind, item.id);
                      }
                    }}
                  >
                    {canBuy ? 'Buy for' : 'Sign in to buy ·'} <Coin n={priceToday(item.id, now) ?? 0} className="text-amber-950" />
                  </button>
                ) : null}
              </div>
              {!isOwned(item.id) && isForSale(item) && progress.coins < (priceToday(item.id, now) ?? 0) && (
                <p className="mt-1 text-xs text-slate-400">Need {((priceToday(item.id, now) ?? 0) - progress.coins).toLocaleString()} more coins. Clear levels and earn stars!</p>
              )}
            </div>
          )}
        </div>

        {/* catalogue */}
        <div className="flex min-h-0 grow flex-col">
          <div className="flex flex-wrap items-center gap-2 p-3">
            <Tabs<Tab>
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'deals', label: <><Tag size={15} />Deals</> },
                { id: 'skin', label: <><Palette size={15} />Skins <span className="num opacity-60">{counts('skin')}</span></> },
                { id: 'hat', label: <><Crown size={15} />Hats <span className="num opacity-60">{counts('hat')}</span></> },
                { id: 'trail', label: <><Sparkles size={15} />Trails <span className="num opacity-60">{counts('trail')}</span></> },
                { id: 'bundles', label: <><Package size={15} />Bundles</> },
              ]}
            />
          </div>
          {(tab === 'skin' || tab === 'hat' || tab === 'trail') && (
            <div className="flex flex-wrap gap-1.5 px-3 pb-2 text-xs">
              {(['all', 'common', 'rare', 'epic', 'legendary', 'mythic', 'exotic'] as const).map((r) => (
                <button key={r} onClick={() => setRarity(r)} className={`rounded-full border px-2 py-0.5 font-bold ${rarity === r ? 'bg-white/20' : 'bg-black/30'}`} style={{ borderColor: r === 'all' ? '#ffffff33' : RARITY[r].color + '88', color: r === 'all' ? 'white' : RARITY[r].color }}>
                  {r === 'all' ? 'All' : RARITY[r].label}
                </button>
              ))}
              <span className="mx-1 text-white/20">|</span>
              {(['all', 'owned', 'new'] as const).map((o) => (
                <button key={o} onClick={() => setOwned(o)} className={`rounded-full border border-white/15 px-2 py-0.5 font-bold ${owned === o ? 'bg-white/20' : 'bg-black/30'}`}>
                  {o === 'all' ? 'Everything' : o === 'owned' ? 'Owned' : 'Not owned'}
                </button>
              ))}
            </div>
          )}
          <div className="scroll-area grow px-3 pb-4">
            {tab === 'deals' && (
              <div>
                <p className="mb-2 text-sm text-slate-300">Today's deals: <b className="text-pink-300">{DEAL_DISCOUNT * 100}% off</b>. New deals in <b>{untilReset(now)}</b> (midnight UTC).</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{deals.map((id) => card(ITEM_BY_ID.get(id) as Item, true))}</div>
                <h3 className="mt-5 mb-2 text-sm font-bold text-slate-200">How to earn coins</h3>
                <ul className="space-y-1 text-xs text-slate-300">
                  <li>First clear of a level: 50 coins (a boss: 120)</li>
                  <li>Each new star: 25 coins</li>
                  <li>Every win: 10 coins, plus 4 per star</li>
                  <li>Achievements: 50 to 2,000 coins</li>
                  <li>Daily reward: 60 to 250 coins, growing with your streak</li>
                </ul>
                <h3 className="mt-5 mb-2 text-sm font-bold text-slate-200">Price list</h3>
                <div className="grid grid-cols-2 gap-1 text-xs sm:grid-cols-5">
                  {(Object.keys(RARITY) as Rarity[]).map((r) => (
                    <div key={r} className="rounded-lg bg-black/30 px-2 py-1" style={{ color: RARITY[r].color }}>
                      {RARITY[r].label}: ~{RARITY[r].price.toLocaleString()}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-slate-500">Every price is fixed and shown up front. No real money, no random boxes.</p>
              </div>
            )}
            {(tab === 'skin' || tab === 'hat' || tab === 'trail') && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">{list.map((i) => card(i, deals.includes(i.id)))}</div>
            )}
            {tab === 'bundles' && (
              <div className="grid gap-3 sm:grid-cols-2">
                {BUNDLES.map((b) => {
                  const cost = bundleCostFor(progress, b.id);
                  const all = b.items.every(isOwned);
                  return (
                    <div key={b.id} className="rounded-2xl border border-white/10 bg-black/40 p-3">
                      <div className="flex items-center justify-between">
                        <p className="font-extrabold">{b.name}</p>
                        <span className="rounded-full bg-pink-500/80 px-2 text-[10px] font-extrabold">-{Math.round(b.discount * 100)}%</span>
                      </div>
                      <p className="text-xs text-slate-400">{b.desc}</p>
                      <div className="my-2 flex items-center gap-2">
                        {b.items.map((id) => {
                          const it = ITEM_BY_ID.get(id) as Item;
                          return (
                            <button key={id} onClick={() => setSelected(id)} className={`rounded-lg p-1 ${isOwned(id) ? 'opacity-50' : ''}`} title={it.name}>
                              <ItemSwatch item={it} size={30} />
                            </button>
                          );
                        })}
                      </div>
                      {all ? (
                        <p className="text-xs font-bold text-emerald-300">You own everything in this bundle</p>
                      ) : (
                        <button
                          className="btn btn-gold w-full py-2 text-sm"
                          disabled={busy || (canBuy && progress.coins < cost)}
                          onClick={async () => {
                            if (await purchaseBundle(b.id)) play('buy');
                          }}
                        >
                          Buy for <Coin n={cost} className="text-amber-950" />
                          {cost < bundlePrice(b) && <span className="text-[10px]">(you own some)</span>}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </Screen>
  );
}
