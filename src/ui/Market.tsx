import { useEffect, useMemo, useState } from 'react';
import {
  BUNDLES, DEAL_DISCOUNT, ITEMS, ITEM_BY_ID, RARITY, bundlePrice, dailyDeals, isForSale, priceToday,
  type Item, type ItemKind, type Rarity,
} from '../shared/catalog.ts';
import { ACHIEVEMENTS, bundleCostFor } from '../shared/progress.ts';
import { equipItem, purchase, purchaseBundle, useApp } from '../state/store.ts';
import { play } from '../audio/sfx.ts';
import { Coin, inkOn, ItemSwatch, RarityTag, Screen, Tabs } from './common.tsx';
import { Preview } from './Preview.tsx';
import { ThumbFactory, useThumb } from './Thumbs.tsx';
import { Check } from 'lucide-react';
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
  return url ? <img src={url} alt="" className="h-full w-full object-contain" draggable={false} /> : <ItemSwatch item={item} size={44} />;
}

/** A small painted choice in a filter row. */
function Pill({ on, onClick, dot, children }: { on: boolean; onClick: () => void; dot?: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`display flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[15px] ${on ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-well'}`}>
      {dot && <span aria-hidden className="h-3.5 w-3.5 rounded-[5px]" style={{ background: dot }} />}
      {children}
    </button>
  );
}

/** Mixes a paint with paper, for large areas behind the snake. */
function tint(hex: string, k: number): string {
  const paper = [255, 246, 225];
  return '#' + [1, 3, 5].map((i, j) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k + paper[j]! * (1 - k)).toString(16).padStart(2, '0')).join('');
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
    const paint = RARITY[i.rarity].color;
    return (
      <button
        key={i.id + (deal ? '-d' : '')}
        onClick={() => {
          play('click');
          setSelected(i.id);
        }}
        aria-pressed={on}
        className={`lift relative flex flex-col rounded-[20px] bg-card p-1.5 pb-2.5 text-left ${on ? 'shadow-[0_0_0_4px_var(--color-ink)]' : 'shadow-[0_0_0_2px_var(--color-line),0_4px_0_2px_var(--color-line)]'}`}
        aria-label={`${i.name}, ${RARITY[i.rarity].label}${mine ? ', owned' : ''}`}
      >
        <span className="grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-[15px]" style={{ background: paint }}><CardPicture item={i} /></span>
        {deal && !mine && <span className="num absolute top-3 left-3 rounded-lg bg-brick px-2 py-0.5 text-sm text-paper">{DEAL_DISCOUNT * 100}% off</span>}
        {eq && <span className="absolute top-3 right-3 grid h-7 w-7 place-items-center rounded-full bg-leaf text-[#12330f] shadow-[0_0_0_3px_#fffdf7]"><Check size={17} strokeWidth={3.5} /></span>}
        <span className="display mt-2 w-full truncate px-1.5 text-base leading-tight">{i.name}</span>
        <span className="mt-0.5 flex h-6 items-center px-1.5 text-[15px] font-bold text-ink-3">
          {eq ? 'Equipped' : mine ? 'Owned' : i.unlock ? 'Earned by play' : price !== null ? <span className="flex items-baseline gap-2"><Coin n={price} className="text-ink" />{deal && <s className="num text-sm">{i.price.toLocaleString()}</s>}</span> : null}
        </span>
      </button>
    );
  };

  const price = item ? priceToday(item.id, now) ?? 0 : 0;
  const short = !!item && !isOwned(item.id) && isForSale(item) && canBuy && progress.coins < price;
  const grid = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4';

  return (
    <Screen title="Market" onBack={onBack} wide right={<Coin n={progress.coins} className="text-xl" />}>
      <ThumbFactory ids={tab === 'deals' ? deals : tab === 'bundles' ? BUNDLE_ITEMS : list.map((x) => x.id)} />
      <div className="flex min-h-0 grow flex-col gap-3 px-3 pb-3 md:flex-row md:gap-5 md:px-5 md:pb-5">
        {/* the try-on stand */}
        <div className="tile flex shrink-0 overflow-hidden md:w-[320px] md:flex-col">
          <Preview look={look} glow={item ? RARITY[item.rarity].color : '#d6bd8c'} paint={tint(item ? RARITY[item.rarity].color : '#d6bd8c', 0.6)} className="h-[168px] w-[42%] shrink-0 md:h-auto md:min-h-0 md:w-full md:grow" />
          {item && (
            <div className="flex min-w-0 grow flex-col justify-center p-3 md:grow-0 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <h3 className="text-xl leading-tight md:text-[26px]">{item.name}</h3>
                <RarityTag rarity={item.rarity} />
              </div>
              <p className="mt-1 line-clamp-2 text-[15px] text-ink-2 md:mt-2 md:line-clamp-none md:text-base">{item.unlock && !isOwned(item.id) ? unlockText(item) : item.desc}</p>
              <div className="mt-3 flex md:mt-4">
                {isOwned(item.id) ? (
                  equippedId(item.kind) === item.id ? (
                    item.kind === 'skin' ? <span className="display well flex min-h-[46px] grow items-center justify-center gap-2 rounded-2xl text-base"><Check size={19} strokeWidth={3} />Equipped</span> : (
                      <button className="btn grow text-base" onClick={() => void equipItem(item.kind, null)}>Take off</button>
                    )
                  ) : (
                    <button className="btn btn-primary grow text-lg" onClick={() => { play('click'); void equipItem(item.kind, item.id); }}>Equip</button>
                  )
                ) : isForSale(item) ? (
                  <button
                    className="btn btn-gold grow text-base md:min-h-[54px] md:text-lg"
                    disabled={busy || short}
                    onClick={async () => {
                      if (await purchase(item.id)) {
                        play('buy');
                        await equipItem(item.kind, item.id);
                      }
                    }}
                  >
                    {canBuy ? <>Buy for <Coin n={price} /></> : 'Sign in to buy'}
                  </button>
                ) : null}
              </div>
              {short && <p className="mt-2.5 text-[15px] text-ink-2">You need {(price - progress.coins).toLocaleString()} more coins.</p>}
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
                { id: 'deals', label: 'Deals' },
                { id: 'skin', label: <>Skins <span className="num opacity-75">{counts('skin')}</span></> },
                { id: 'hat', label: <>Hats <span className="num opacity-75">{counts('hat')}</span></> },
                { id: 'trail', label: <>Trails <span className="num opacity-75">{counts('trail')}</span></> },
                { id: 'bundles', label: 'Bundles' },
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
          <div className="scroll-area -mx-1.5 grow px-1.5 pt-1.5 pb-3">
            {tab === 'deals' && (
              <>
                <p className="mb-3 text-base text-ink-2">{DEAL_DISCOUNT * 100}% off until the shelf changes in <b className="text-ink">{untilReset(now)}</b>.</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">{deals.map((id) => card(ITEM_BY_ID.get(id) as Item, true))}</div>
                <h3 className="mt-8 text-xl">How to earn coins</h3>
                <dl className="mt-2 grid gap-x-10 sm:grid-cols-2">
                  {EARN.map(([what, n]) => (
                    <div key={what} className="flex items-baseline justify-between gap-4 border-b-2 border-line py-2.5 text-base"><dt>{what}</dt><dd className="num shrink-0">{n}</dd></div>
                  ))}
                </dl>
                <p className="mt-4 text-[15px] text-ink-3">Every price is fixed and shown up front. No real money and no random boxes.</p>
              </>
            )}
            {(tab === 'skin' || tab === 'hat' || tab === 'trail') && (list.length > 0
              ? <div className={grid}>{list.map((i) => card(i, deals.includes(i.id)))}</div>
              : (
                <div className="grid justify-items-center gap-4 py-14 text-center">
                  <p className="text-lg text-ink-2">Nothing matches these filters.</p>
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
    </Screen>
  );
}

function Bundle({ b, owned, onPick }: { b: (typeof BUNDLES)[number]; owned: (id: string) => boolean; onPick: (id: string) => void }) {
  const { progress, busy, account } = useApp();
  const canBuy = account.status === 'signed-in';
  const cost = bundleCostFor(progress, b.id);
  return (
    <div className="tile p-4">
      <div className="flex gap-2.5">
        {b.items.map((id) => {
          const it = ITEM_BY_ID.get(id) as Item;
          return (
            <button key={id} onClick={() => onPick(id)} className="lift relative grid aspect-[4/3] min-w-0 flex-1 place-items-center overflow-hidden rounded-[15px]" style={{ background: RARITY[it.rarity].color, color: inkOn(RARITY[it.rarity].color) }} aria-label={`Try on ${it.name}`} title={it.name}>
              <CardPicture item={it} />
              {owned(id) && <span className="absolute top-2 right-2 grid h-6 w-6 place-items-center rounded-full bg-card text-ink"><Check size={15} strokeWidth={3.5} /></span>}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <h3 className="text-xl leading-tight">{b.name}</h3>
        <span className="num shrink-0 rounded-lg bg-brick px-2 py-0.5 text-sm text-paper">{Math.round(b.discount * 100)}% off</span>
      </div>
      <p className="mt-0.5 text-[15px] text-ink-2">{b.desc}</p>
      {b.items.every(owned) ? (
        <p className="display mt-3 flex min-h-[46px] items-center gap-2 text-base text-leaf-deep"><Check size={19} strokeWidth={3} />All yours</p>
      ) : (
        <button
          className="btn btn-gold mt-3 w-full text-base"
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
