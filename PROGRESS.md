# Progress

## Milestone 1 — Port and foundation (done)
- Vite + React + TypeScript project; R3F, drei, three and Tailwind from npm (no CDN import map). PWA manifest, icons, service worker.
- Deterministic engine with seeded RNG; original rules kept (castles, hunters, 3 hearts, invincibility frames).
- The original game is kept in `legacy/`.

## Milestone 2 — Levels (done)
- 110 levels in 11 worlds (the original 5 realms are levels 1–5, unchanged).
- Mechanics: walls and layouts, villagers who flee (hunt them), trackers that path-find, patrolling guards, ghosts through walls,
  portals, ice, wind/conveyor arrows, pits, lasers, keys and gates, gems, power-ups (speed, shield, magnet, slow-mo, rage),
  combos, time limits, survival, shrinking arena, fog of war, 11 bosses.
- Every level is checked by tests: well-formed map, reachable keys/gems, and a bot that wins it.
- 1–3 stars per level by score.

## Milestone 3 — Cosmetics and market (done)
- 101 skins (83 patterned + 18 shaped, animated "Exotic" skins: dragon with flapping wings, phoenix, mech, crystal, bone, sea serpent, electric eel, galaxy wyrm with moons, ninja with scarf, train with turning wheels, plush, gummy, bee, tiger, phantom, cactus, magma golem, unicorn), 23 hats, 16 trails over 6 rarity tiers; procedural patterns and materials; 3D try-on preview that plays the animations.
- Reaction animations for every skin: a gulp bulge after eating, head squash, hit shake, blinking, body wave, tail wag. Still pose under reduced motion; less per-segment animation on low quality.
- Daily deals (30% off, same for everyone), 9 bundles, fixed price list, coins from levels/stars/achievements/daily reward.

## Milestone 4 — Accounts, cloud saves, leaderboards (done in code)
- Firebase Auth like Atlas: guest first, "Continue with Google" links the guest (same user id, nothing lost); popup with redirect fallback. Buying needs a Google account (server refuses guests). Tested end to end with a fake Firebase and the real server code.
- Pages Function + D1: progress, purchases and daily reward are server-side; results pass plausibility checks and a rate limit.
- Leaderboards: stars, total score, weekly, per level. Display names with an abuse filter. Local progress migrates on first sign-in.

## UI redesign: board-game toy box (done)
- One design spec (`DESIGN.md`): paper and wood surfaces, painted blocks, Fredoka and Nunito, pixel font for the logo only.
- Menu is a posed 3D scene in the world the player has reached, with the equipped snake up front.
- Levels are one snake: ten joined blocks in the equipped skin's colours, its head on the next level, and a mini-map of the real board beside it.
- Market tiles are painted by rarity around 3D pictures, with a wooden try-on stand. Leaderboard has a podium; the daily reward is a week of blocks.
- Leaves and trail particles are drawn shapes, not the device's emoji.

## Dragon and Clockwork rework (done)
- Dragon: curved scalloped wings that bend as they beat, one dark plate per block, sand-coloured belly and jaw, swept horns, glowing eyes. Plain colour instead of a scale print.
- Every blocky snake is one chain now: a smaller block joins each pair. Eyelids were flipped (eyes sat shut); fixed.
- Clockwork Citadel: dark iron floor with brass rivets, brass blocks with brown caps.

## Matching the owner's concept art (done)
- Rebuilt the dragon, default snake, phoenix, mech, all people and castles, the board, and the Valley, Reef and Clockwork worlds after `docs/concepts/`.
- Low quality draws roughly 150,000 to 450,000 triangles a frame including shadows, measured in a desktop browser. Not yet tried on a real phone.

## Reasons to come back every day (in progress)
Plan and rules: `docs/retention.md`.
- Done: three daily quests, a streak that steps back instead of resetting, a daily challenge with its own leaderboard, the egg incubator, egg shards, a hatchling that follows the snake, the Next up card, hidden challenges, world badges and weekly events.
- Not started: opt-in reminders (needs a small scheduled Worker).

## New art and fixes (done)
- All 11 worlds rebuilt as one system (`src/render/worlds/`); each heals as its levels are cleared. Sculpted Dragon and Phoenix; four more dragons are held back in `DRAFTS` (`src/shared/catalog.ts`). Story scenes use the game's own models.
- The dragons weigh about as much as the classic snake at low quality, which phones get by default (60-68 draws a frame against 56), and about 40% more triangles at high. Not timed on a real phone.
- Four cameras (`src/render/cameras.ts`): chase, free (mouse drag turns it, wheel zooms), flat from above, and the whole board turning with the snake. C or 1-4 in play, or the pause menu. Chase and turning steer with left/right only; free steers by what you see. One stroke of a swipe is one turn, however long. Two-finger turning and pinching are checked with simulated touches, not on a real phone.
- The play camera shows every cell on wide windows; the nearest two rows used to be below the screen edge.
- Changes to the save are sent one at a time, so they can't undo each other. The server only saves over the progress it read, and starts again from the newer save otherwise, so two devices on one account keep both changes.

## Deployment
- Cloudflare Pages project `hunter-snake` (GitHub integration, production branch `main`) and D1 `hunter-snake-db` (bound as `DB`) exist.
- Waiting on: merge of `claude/hunter-snake-v2` into `main` (needs the user's approval), then Firebase authorized domain `hunter-snake.pages.dev`, then making the repo private.
