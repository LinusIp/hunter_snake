# Coming back every day

The goal: a game people are glad to open each day. Ten to twenty minutes covers a day's dailies, and missing a day never
feels like a punishment.

## Ground rules

- No real money, no ads, no loot boxes, no paid randomness. Streak shields and egg shards are earned by playing only.
- No pressure: no flashing countdowns, no "last chance", no losing everything after one missed day. Things that leave
  come back.
- Rewards arrive by themselves when earned. There's no claim button to forget.
- The server decides. The browser runs the same rules (`src/shared/habits.ts`) so the game works offline, but a signed-in
  player's rewards come from the server's own count.
- Not yet measured: whether any of this works. We have no analytics, on purpose, so judge it by playing.

## Stages

| Stage | What | State |
|---|---|---|
| 1 | Daily quests, forgiving streak with shields, daily challenge with its own leaderboard | Rules, server and tests done; screens with the UI agent |
| 2 | "Next up" card; egg incubator and baby dragon companion (uses egg shards) | Rules, server, tests and a plain nest screen done; the card and the 3D companion to come |
| 3 | Mastery: hidden challenge per level, badge per world | Rules, server and tests done; screens with the UI agent |
| 4 | Weekly event with its reward row and an earned skin; events rotate and return | Rules, server and tests done; screens with the UI agent |
| 5 | Opt-in daily reminder (Web Push), at most one a day | Planned |

## Stage 1: the rules

**Days.** Quests and the streak roll over at the player's own midnight (the browser sends its time zone as `x-tz`). A
stored day only moves forward, so switching time zones can't replay one. The challenge follows UTC, as it is the same
for everyone.

**Quests.** Three a day: easy (40 coins), medium (60), hard (90 and an egg shard). They are picked from the date, never
two of the same kind, and only ones the player can already do. One free swap a day. Lost runs still count for what was
eaten. 190 coins a day is roughly what a few level clears give, so dailies help without replacing play.

**Streak.** The seven-day track pays 60 to 250 coins and stays at 250 after day seven. A missed day is covered by a
shield if there is one, otherwise it costs one step. Every third day with all three quests done earns a shield; two can
be held.

**Daily challenge.** Opens after level 5. One generated level a day (`src/game/challenge.ts`), same map and same random
seed for everyone, story powers off. First clear 80 coins, each star 20 once a day. It has its own leaderboard and gives
no campaign stars. The server takes only the day's own level, or the one that was on when the run began.

## Stage 2: the rules

**Incubator** (`src/shared/nest.ts`). When a world's three eggs are home, its clutch can go in the nest. It warms for
four hours, or three level clears, or a mix: waiting and playing both work. One clutch at a time. A warm clutch waits
as long as it takes; hatching it plays the story's little scene.

**Companion.** A hatchling can follow the snake. Looks only: no perk, so the leaderboards stay fair.

**Egg shards.** Five bring home a missing egg the player picks, from a world already reached. Once all 33 eggs are home,
five shards are worth 300 coins. Nothing is random.

**Next up** (`src/shared/next-up.ts`). `nextUp(progress, now)` gives the three goals closest to done: an egg, the next
evolution, a quest, the nearest star, a skin. Playing the next level is always one of them.

## Stage 3: the rules

**Hidden challenges** (`src/game/feats.ts`). Every level has one: beat a time, reach a 4x combo, or don't get hit. It
shows once the level is cleared, pays 40 coins once, and can be stumbled on in a first run. The times are half as long
again as the test bot's, and the bot manages all 110.

**World badges.** `worldBadge(progress, world)`: bronze for clearing all ten levels, silver for all 30 stars, gold for
all ten hidden challenges as well.

## Stage 4: the rules

**Weekly event** (`src/shared/events.ts`). From Monday to Sunday (UTC) one world is in the spotlight: Frost Week, Jungle
Bloom, Sugar Rush, High Tide, Lantern Nights, Brass Parade, then round again. Clears in that world pay double coins.
Any cleared level gives one point, two in the spotlight world, so players who haven't reached it can still finish.
Rewards come at 2, 5, 9, 14 and 20 points; the last is a skin that is never sold. Missed it? It's back in six weeks, and
the shop says on which day. Twenty points is about three levels a day.

## Data

- `progress.habit`: time zone, day, quests, swap used, full days, shards, shields, challenge best.
- Table `daily_scores(day, uid, score, time_ms, at)`, created on first use.
- `progress.habit.nest`: what is warming, who has hatched, eggs found with shards, the companion.
- API: `POST /api/nest {do: warm|hatch|companion|shards, ...}`, `POST /api/reroll {index}`, `GET /api/leaderboard?board=daily[&day=YYYY-MM-DD]`, and `habits` in the
  `POST /api/result` reply (which quests just finished).
