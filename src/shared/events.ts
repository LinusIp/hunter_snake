/**
 * The weekly event: one world is in the spotlight from Monday to Sunday (UTC). Levels there pay double coins, every
 * level cleared anywhere gives event points, and the points open a short row of rewards that ends in a skin. The
 * events take turns, so a skin missed this week comes round again. A few levels a day are plenty.
 */
import type { Progress } from './progress.ts';

export interface EventReward { at: number; coins?: number; shard?: boolean; item?: string }
export interface WeeklyEvent { id: string; name: string; world: number; blurb: string; skin: string; rewards: EventReward[] }

const track = (skin: string): EventReward[] => [
  { at: 2, coins: 40 },
  { at: 5, coins: 60 },
  { at: 9, shard: true },
  { at: 14, coins: 120 },
  { at: 20, item: skin },
];

/** In the order they come round. */
export const EVENTS: WeeklyEvent[] = [
  { id: 'frost', name: 'Frost Week', world: 4, blurb: 'The crystal caves glitter with fresh ice.', skin: 'ev_frost', rewards: track('ev_frost') },
  { id: 'bloom', name: 'Jungle Bloom', world: 2, blurb: 'Every vine in the jungle is in flower.', skin: 'ev_bloom', rewards: track('ev_bloom') },
  { id: 'sugar', name: 'Sugar Rush', world: 6, blurb: 'The candy kingdom has baked too much again.', skin: 'ev_sugar', rewards: track('ev_sugar') },
  { id: 'tide', name: 'High Tide', world: 3, blurb: 'Warm currents bring the whole reef to life.', skin: 'ev_tide', rewards: track('ev_tide') },
  { id: 'lantern', name: 'Lantern Nights', world: 7, blurb: 'The ghosts have hung up their lanterns.', skin: 'ev_lantern', rewards: track('ev_lantern') },
  { id: 'brass', name: 'Brass Parade', world: 10, blurb: 'The clockwork band marches round the citadel.', skin: 'ev_brass', rewards: track('ev_brass') },
];

/** The whole row is open at this many points. */
export const EVENT_GOAL = 20;
export const EVENT_POINT = 1;
/** Points for a level in the spotlight world. */
export const EVENT_POINT_HOME = 2;

const DAY = 86_400_000;
/** Weeks since Monday 5 January 1970. */
export const weekNumber = (now: number): number => Math.floor((Math.floor(now / DAY) - 4) / 7);
export const eventOfWeek = (week: number): WeeklyEvent => EVENTS[((week % EVENTS.length) + EVENTS.length) % EVENTS.length]!;
export const eventAt = (now: number): WeeklyEvent => eventOfWeek(weekNumber(now));
/** When an event is on next (its Monday, UTC), or this week's Monday if it's on now. */
export function nextRun(id: string, now: number): number {
  for (let w = weekNumber(now); ; w++) {
    const start = (w * 7 + 4) * DAY;
    if (eventAt(start).id === id) return start;
    if (w > weekNumber(now) + EVENTS.length) return start;
  }
}
export const eventOfSkin = (itemId: string): WeeklyEvent | undefined => EVENTS.find((e) => e.skin === itemId);

export const eventPoints = (p: Progress, now: number): number => (p.habit.event.week === weekNumber(now) ? p.habit.event.points : 0);

export interface EventOutcome { points: number; bonus: number; rewards: EventReward[] }

/** Counts a cleared level: points, and the spotlight world's double coins. Rewards are paid at once. */
export function eventProgress(p: Progress, world: number, coins: number, now: number): EventOutcome {
  const e = eventAt(now);
  const week = weekNumber(now);
  if (p.habit.event.week !== week) p.habit.event = { week, points: 0 };
  const home = world === e.world;
  const before = p.habit.event.points;
  const after = before + (home ? EVENT_POINT_HOME : EVENT_POINT);
  p.habit.event.points = after;
  const bonus = home ? coins : 0;
  let paid = bonus;
  const rewards = e.rewards.filter((r) => r.at > before && r.at <= after);
  for (const r of rewards) {
    paid += r.coins ?? 0;
    if (r.shard) p.habit.shards++;
    if (r.item) {
      // the skin is already theirs from an earlier round: coins instead
      if (p.owned.includes(r.item)) paid += 200;
      else p.owned.push(r.item);
    }
  }
  p.coins += paid;
  p.stats.coinsEarned += paid;
  return { points: after, bonus, rewards };
}
