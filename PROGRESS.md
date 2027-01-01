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
- 83 skins, 23 hats, 16 trails over 5 rarity tiers; procedural patterns and materials; 3D try-on preview.
- Daily deals (30% off, same for everyone), 9 bundles, fixed price list, coins from levels/stars/achievements/daily reward.

## Milestone 4 — Accounts, cloud saves, leaderboards (done in code)
- Firebase Auth (guest → Google or email), tokens verified on the server.
- Pages Function + D1: progress, purchases and daily reward are server-side; results pass plausibility checks and a rate limit.
- Leaderboards: stars, total score, weekly, per level. Display names with an abuse filter. Local progress migrates on first sign-in.

## Next
- Deploy and verify live; tune star thresholds; more polish.
