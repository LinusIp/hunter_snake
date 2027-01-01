# Hunter Snake UI art: asset list and Tripo prompts

Every element below already exists in the game as CSS or SVG, so the game never waits on these images.
When an image arrives it replaces the drawn version, and the drawn version stays as the fallback.

## How to make them
1. In Tripo (studio.tripo3d.ai), use **text to image** (or text to 3D, then render the front view).
2. Paste the **style line** first, then the element's prompt. Keep the style line identical for every image, so the set matches.
3. Square, 1024 × 1024, one object centred with some margin around it, **plain white background**, no text, no letters.
   (I cut the background out and make transparent WebP files.)
4. Upload the images in this session, named by the **file** column (for example `icon-coin.png`). Any format is fine.

### Style line (paste before every prompt)
> Soft clay toy render, chunky rounded shapes, matte clay with a soft glossy highlight on top, warm sunny light from the upper left, gentle ambient occlusion, saturated but friendly colours, cute and premium mobile game icon, three-quarter front view, single object centred, plain white background, no text, no ground shadow.

This is the look of `docs/concepts/02-overall-style.webp`: cube snake, grass and sand tiles, warm sun.
The shop follows `09-shop-screen-v2.webp` (it replaced 08): a fire-lit stone room, a gold title chip, a stone pedestal with a gold ring, rarity-tinted cards. Rarity colours: common gray, rare blue, epic purple, legendary gold, mythic pink, exotic teal.

## Priority 1: icons (shown everywhere)
| File | Size in game | Prompt (after the style line) |
|---|---|---|
| `icon-coin` | 24 to 64 px | A thick gold coin with a rounded rim and a small raised crown emblem in the centre, honey yellow `#ffc43d` with darker amber edges, facing front. |
| `icon-star` | 18 to 120 px | A plump five-pointed star with rounded tips, glossy honey yellow `#ffc43d`, thick amber outline edge, tiny white shine on one arm. |
| `icon-star-empty` | 18 to 120 px | The same plump five-pointed star with rounded tips, but empty and dull: light brown clay `#b98a52`, matte, no shine, slightly sunken centre. |
| `icon-heart` | 20 to 40 px | A plump rounded heart, glossy tomato red `#e44d33`, darker red edge, small white shine at the top left. |
| `icon-heart-empty` | 20 to 40 px | The same plump heart, empty: pale beige clay `#eddcb8`, matte, no shine. |
| `icon-egg` | 24 to 64 px | A speckled snake egg, cream with soft green spots, resting upright, glossy. |
| `icon-gem` | 24 to 48 px | A chunky cut gem, rounded facets, rose pink `#e0609f` with a bright white highlight. |
| `icon-key` | 24 to 48 px | A chunky toy key with a round bow, honey gold `#ffc43d`. |
| `icon-lock` | 24 to 48 px | A chunky toy padlock, warm brown wood `#96602f` body with a cream shackle. |
| `icon-gift` | 24 to 64 px | A small gift box with a fat ribbon bow, honey yellow box, red ribbon. |
| `icon-trophy` | 24 to 96 px | A chunky gold trophy cup with two round handles on a short brown wooden base. |
| `icon-crown` | 24 to 64 px | A chunky toy crown with three rounded points, gold with small red and blue round gems. |
| `icon-skull` | 48 to 96 px | A cute, friendly rounded skull, cream clay, big round eye holes, not scary. |
| `icon-shop` | 24 to 48 px | A small market stall with a striped red and cream awning and a wooden counter. |
| `icon-medal` | 24 to 48 px | A round gold medal with a red and blue striped ribbon. |
| `icon-settings` | 24 to 48 px | A chunky rounded cog wheel, cream clay with a brown centre. |

### Power-ups (HUD chips and the level card)
| File | Prompt |
|---|---|
| `power-speed` | A chunky lightning bolt, glossy yellow `#ffc43d` with an orange edge. |
| `power-shield` | A round toy shield, sky blue `#4aa8e8` with a cream rim and a small star in the middle. |
| `power-magnet` | A chunky horseshoe magnet, coral red `#f08a78` with cream tips. |
| `power-slow` | A cute snail with a swirl shell, mint `#6fd3c0` shell, cream body. |
| `power-rage` | A round flame, orange `#ff8a3c` with a yellow heart, cute angry eyebrows. |

## Priority 2: buttons, panels and card frames (9-slice)
Make these **flat front view**, not three-quarter. I slice them so they stretch to any width.

| File | Prompt |
|---|---|
| `btn-green` | A wide rounded rectangle button made of soft glossy clay, leaf green `#62c24a`, thick darker green `#2f7d2c` lower lip, white shine strip along the top, front view, empty, no text. |
| `btn-gold` | The same wide rounded rectangle clay button in honey yellow `#ffc43d` with an amber `#c07a0c` lower lip, white shine strip along the top, front view, empty, no text. |
| `btn-cream` | The same wide rounded rectangle clay button in cream `#fffdf7` with a tan `#c9a873` lower lip, front view, empty, no text. |
| `panel-wood` | A large rounded rectangle board: cream paper `#fff6e1` centre inside a thick carved wooden frame `#96602f` with a deeper brown lower edge, front view, empty centre, no text. |
| `card-common` | A rounded vertical game card, glossy frame in cool gray `#a3acb8`, the inside a dark gray tinted panel, empty, front view, no text. |
| `card-rare` | The same rounded vertical card in blue `#3d9bf5`: blue frame, dark blue tinted inside, soft blue glow around the edge. |
| `card-epic` | The same card in purple `#a466f5`: purple frame, dark purple inside, soft purple glow. |
| `card-legendary` | The same card in gold `#ffc43d`: gold frame, dark amber inside, warm gold glow and tiny sparkles at the corners. |
| `card-mythic` | The same card in pink `#f45fa8`: pink frame, dark magenta inside, soft pink glow. |
| `card-exotic` | The same card in teal `#1fc4a6`: teal frame, dark teal inside, soft teal glow. |
| `title-chip` | A wide empty rounded dark-brown plaque, glossy, thick bevel, front view, for a gold title to sit on, no text. |

## Priority 3: shop stage, worlds and rewards
| File | Prompt |
|---|---|
| `shop-pedestal` | A round grey-brown stone pedestal, two stacked rounded tiers, a glowing gold ring of light set into the top, a hexagonal stone badge with a gold crown on the front, seen slightly from above, empty top. |
| `shop-room` | Landscape 16:9, 1920 × 1080, no objects in front: a warm medieval stone hall at night lit by wall torches on both sides, a red banner with a gold crown hanging in the centre, soft bokeh, out of focus, cosy clay style. (No background cut: used as the shop's backdrop.) |
| `world-1` … `world-11` | A round clay medallion badge with a raised picture, one per world: 1 a little castle on green grass, 2 jungle ruins with vines, 3 a seashell and coral on blue water, 4 a pink and cyan crystal cluster, 5 small city towers, 6 a lollipop and candy, 7 a cute ghost and a lantern, 8 a floating island with clouds, 9 a neon lightning grid, 10 a brass clockwork gear, 11 a moon with a small flag. Each with a thick rim in the world's colour. |
| `badge-3stars` | A round gold rosette badge with three small stars. |
| `trophy-bronze` / `trophy-silver` / `trophy-gold` | The chunky trophy cup, in bronze `#e39a5c`, silver `#c9d2d6` and gold `#ffc43d`. |
| `medal-locked` | A round medal in dull beige clay with a small padlock in the middle. |
| `medal-earned` | A round gold medal with a ribbon and a bright shine. |
| `chest-daily` | A small rounded wooden treasure chest, lid open, gold coins spilling out, warm glow inside. |
| `coin-pile` | A small pile of the gold coins from `icon-coin`. |

## Priority 4: logo and splash
| File | Prompt |
|---|---|
| `logo` | The words "HUNTER SNAKE" as chunky rounded clay letters, HUNTER in leaf green `#62c24a` and SNAKE in cream `#fff6e1`, both with a thick dark brown outline and a deep extruded lower edge, a small green cube snake with a cute face curling around the S, front view, plain white background. (The one prompt where text is wanted. If the letters come out wrong, skip it; the drawn logo stays.) |
| `splash` | Landscape 16:9 scene, 1920 × 1080: the clay toy world from the concept art, floating grass and sand tile islands in a sunny sky with soft clouds, a cute green cube snake with big eyes and a little tongue curled on the front island next to a red apple, a small castle with orange roofs in the back right, a waterfall, empty space in the upper left third for the logo. |
| `splash-portrait` | The same scene in portrait 9:16, 1080 × 1920, snake in the lower half, empty sky in the top third for the logo. |

## What happens when they arrive
- Cut out, trimmed, and saved as WebP (and AVIF for the big ones) at 1x and 2x of their largest size, into `public/ui/`.
- Listed in `src/ui/art.ts`. The game only asks for listed images, so nothing 404s, and a missing or broken image falls back to the drawn one.
