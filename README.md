# Hunter Snake 3D

A 3D snake game: eat castles, dodge the hunters, beat the bosses. 110 levels in 11 worlds, 140 cosmetics (including 18 shaped, animated skins),
cloud saves, achievements and worldwide leaderboards. Free, no ads, no trackers, no real money.

Play: https://hunter-snake.pages.dev

## Develop

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests: engine, all 110 levels are winnable (a bot plays them), server API
npm run build      # typecheck + production build to dist/
npm run test:e2e   # Playwright smoke test against the build (uses the preinstalled Chromium)
```

## How it is built

- `src/game/` — the simulation (pure TypeScript): engine, board, seeded map generator, the 110 levels, themes, a bot.
- `src/render/` — React Three Fiber: procedural 3D models for the snake, hats, trails, characters, castles, scenery.
- `src/ui/` — screens: menu, level select, HUD, market, leaderboards, trophies, profile.
- `src/shared/` — rules shared by the game and the server: catalogue and prices, progress, achievements, run checks.
- `src/server/` + `functions/api/` — the API, a Cloudflare Pages Function with a D1 database.
- `legacy/` — the original single-file game.

## Hosting (Cloudflare)

Cloudflare Pages project `hunter-snake`, built from this repository's `main` branch (`npm run build`, output `dist`).
D1 database `hunter-snake-db` is bound as `DB`. Sign-in uses the Firebase project `atlas-6680b`; the domain
`hunter-snake.pages.dev` must be listed in Firebase → Authentication → Settings → Authorized domains.
