# Hunter Snake — art direction

**Style: "Voxel toybox."** The original game's voxel look, polished: bevelled cubes and chunky, rounded toy
forms on a little tabletop board, with strong silhouettes, lit like a miniature photo. Everything follows this.
When a model, skin or screen doesn't fit, it gets fixed or cut.

## Shape language
- **Rounded, never sharp by default.** Boxes are bevelled (RoundedBox, radius ≥ 15% of the short side), and spheres are squashed or stretched to give them character. Raw primitives with hard default edges are not allowed.
- **Chunky proportions.** Characters have big heads (head ≈ 40% of height), short limbs and stubby feet. Props are fat and readable.
- **Silhouette first.** Every character and skin must be recognisable as a black shape at phone size: horns, wings, ears, hats and crests stick out clearly.
- **The snake is blocky, as in the original game.** It is a chain of bevelled cubes (0.9 cells, 0.15 bevel) that glide smoothly from cell to cell. Its head is a bevelled cube too, with the face on it. The tail cubes get smaller, and accent spikes sit on every other cube. Shaped skins keep the cube body and add their parts (wings, scarf, moons, wheels), or swap the cube for a shape that is the skin's idea (wagons, crystal facets, vertebrae, rocks).
- **Faces have character.** Big glossy eyes with a white highlight, an eyelid that blinks, brows that act (angry when raging, raised when eating), nostrils, and a mouth with fangs that opens just before a bite.

## Materials
- **Clay** is the default: roughness 0.55–0.7, metalness 0, with a slight sheen. Colour comes from the palette below, never default grey.
- **Gloss** (eyes, candy, gems): roughness 0.1–0.2, with a clearcoat.
- **Metal** only for things that are metal: crowns, swords, the mech and the train.
- **Emissive** only for things that give light (lanterns, lasers, magic, lava, neon).
- **Particles** use soft round sprites, never squares.

## Light (per world)
- **Key:** a warm directional light from the upper left front, casting soft shadows (PCF, blurred).
- **Fill:** a hemisphere light, with a sky colour on top and a bounce colour from the ground.
- **Rim:** a cool directional light from behind, so silhouettes separate from the ground.
- **Post-processing (high quality only):**
  - Neutral tone mapping (ACES turned the greens khaki).
  - A gentle vignette.
  - N8AO ambient occlusion, subtle.
  - Bloom with a high threshold, so only emissive surfaces glow.
- **Low quality:** the same rig, without AO, bloom and the vignette, and with smaller shadows.

## Palette per world (ground · board A/B · accent · sky top → horizon)

| World | Ground | Board tiles | Accent | Sky |
|---|---|---|---|---|
| 1 Five Realms | meadow `#9ccf5a` | `#a6d85f` / `#95cc50` | castle pink `#fb7185` | `#ffb86b` → `#ffe3b3` |
| 2 Jungle | moss `#3f7d3a` | `#5aa65a` / `#4f9950` | gold `#facc15` | `#2f6b45` → `#9fd3a0` |
| 3 Reef | sand `#f5dfa3` | `#7fd3e8` / `#6cc6de` | coral `#fb7185` | `#0e5a86` → `#5ec4e6` |
| 4 Crystal | slate `#3b3567` | `#6f6bc9` / `#635fbb` | cyan `#67e8f9` | `#1b1740` → `#4b3f8f` |
| 5 City | asphalt `#56627a` | `#9aa6bd` / `#8e9ab2` | taxi `#facc15` | `#86b6f0` → `#dbe9fb` |
| 6 Candy | cream `#fdf0f6` | `#fbd1e6` / `#f8c2dc` | mint `#5eead4` | `#f9a8d4` → `#fde7f3` |
| 7 Haunted | loam `#2a2622` | `#4a4640` / `#423e39` | lime glow `#a3e635` | `#0b1020` → `#2b3350` |
| 8 Sky | cloud `#f1f7ff` | `#b7e8a5` / `#a8df95` | sun `#fbbf24` | `#5db7f0` → `#d6efff` |
| 9 Neon | night `#0c0a1c` | `#1e1b4b` / `#191640` | magenta `#f0abfc` | `#05040f` → `#2a0f4a` |
| 10 Clockwork | bronze `#6b3e17` | `#c98a3c` / `#bd7f33` | brass `#fde68a` | `#3d1f0b` → `#a0612b` |
| 11 Lunar | regolith `#5a5a63` | `#9ca3af` / `#8f96a3` | earth blue `#60a5fa` | `#000000` → `#1a2040` |

## Motion
- **Easing:** every movement eases (smoothstep or exponential approach). Nothing snaps except a teleport.
- **Turns:** the head leads, leans into the turn and overshoots slightly. The body follows along the spline.
- **Eating:** the jaw opens in anticipation when food is one or two cells ahead, then snaps shut with a squash; a bulge travels down the body.
- **Getting hit:** a quick shake and a red flash, then a blink while invulnerable.
- **Secondary motion:** wings, fins, scarves, whiskers and tails lag and overshoot.
- **Reduced motion:** the snake holds a still pose with no shake, and far fewer particles.

## UI

The interface has its own spec: see [DESIGN.md](DESIGN.md).

## Checking
The Playwright screenshots in `docs/screenshots/` (desktop 1280×800, phone 390×844) are reviewed for every world, every shaped skin and the market, before and after each art pass.

## Concept art (the target look)

`docs/concepts/` holds the owner's concept art; side-by-side comparisons are in `docs/screenshots/concept/`.

- **Kit:** `src/render/clay.ts` builds models from bevelled primitives, paints them with vertex colours and merges them, so each model is one mesh and repeated ones are instanced.
- **Snakes:** soft cubes packed along the path, shrinking to a thin tail. Plain skins alternate two shades. Most skins share the cute cube head; the dragon, phoenix and mech have their own.
- **Board:** every cell is a real tile with depth on an island of blocks; pits are true holes. Every world has its own island, walls, props, backdrop, life and story states in `src/render/worlds/` (see docs/worlds.md).
- **People and castles:** `People.tsx`. Castles stay the prey (levels are "Eat 5 castles"), so the apple in the concept isn't used.
- **Looking at a model:** `npm run dev`, then `/gallery.html?skin=x_dragon`, `?people` or `?level=23&from=15,16,18`. It isn't part of the build.
