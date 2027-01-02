# Hunter Snake: world art direction

This is the brief for the places the game happens in. It builds on [ART.md](../ART.md), which sets the "voxel toybox" style, and on the concept art in `docs/concepts/`:
- `02-overall-style`: the target for every world;
- `05-clockwork-world` and `06-reef-world`: targets for those two worlds.

Code lives in `src/render/worlds/`, and `docs/screenshots/worlds/` holds a screenshot of every world on desktop and phone.

## Rules for every world

1. **The board is a floating island of chunky bevelled tiles.**
   - Every play cell is its own block, with a chamfered edge and a thin dark gap around it, so the grid reads without drawn lines.
   - Tiles come in 2–4 variants per world, such as grass, path and stone. They are laid out in patches, not a checkerboard, and each tile gets a small, seeded tint so none look printed.
   - Around the board is a **rim**: one ring of edge tiles, some raised into boulders or posts. Outside the rim is the rest of the island, with an irregular outline. Under everything is a **cliff**: stacked blocks that taper into a rocky underside hanging over the void.
2. **Readability beats decoration.** The snake, humans, food and hazards must always stand out:
   - floor tiles are mid-value and low-saturation for their world;
   - props on the play area are never taller than a tuft (about 0.1);
   - tall props stand at least two cells outside the board;
   - nothing glows on the board except hazards.
3. **Walls are built, not boxes.** Each world has a wall set: a body, a cap and corner or end posts. A wall knows its neighbours, so runs join up and ends get a post.
4. **4–6 hero props per world**, plus filler such as tufts, pebbles and flowers. Every prop is a chunky, bevelled, silhouette-first toy.
5. **A backdrop set piece**, in the distance behind the island: mountains, a skyline, a clock face and the like. It also carries the world's light rig (key, fill and rim, set in `themes.ts`) and its **ambient life**: birds, fish, fireflies, embers, snow, leaves or bats.
6. **Story states.** `damage` runs from 0 to 1: people have come, burnt and broken things, and stolen the dragon eggs. `restored` marks a won level: the world is lush, lit and the nests hold eggs again.
   - The damage props are shared, themed per world: a camp with a smoking campfire, carts, stolen-egg crates (a slatted crate with a spotted egg peeking out), empty nests, stumps and broken wall pieces. Tiles get scorched patches.
   - Restored adds nests with eggs, flowers, banners and extra life.
7. **Performance.**
   - Static scenery is merged into one mesh per material, with vertex colours and baked ambient occlusion (darker at the ground and on undersides).
   - Tiles are instanced.
   - Animation (water, foliage sway, gears, life) runs in shaders or small instanced sets.
   - The low-quality path, used on phones, drops about half the filler, the far backdrop detail and most of the life.

## Seen from behind the snake

The play camera rides 2.8 cells up behind the snake and turns with it, so every world is designed for all four directions. `tour.ts` (world 1 and the Jungle) and `tour2.ts` (the rest) layer this over each base style.

- **Four landmarks.** Each side has its own, on a raised headland beyond the rim, with a silhouette no other side has. Players steer by them.

| World | North | East | South | West |
|---|---|---|---|---|
| Green Valley | castle | windmill hill | treehouse oak | waterfall and watermill |
| Midnight Realm | castle | moon tower | giant mushrooms | stone circle |
| Desert Sands | palace | pyramid | sandstone arch | striped pavilion |
| Frozen Tundra | ice castle | frozen waterfall | ship in the ice | snow giant |
| Volcano Core | fortress | volcano | dragon skull | fire gate |
| Emerald Jungle | temple | double waterfall | treehouse tree | serpent idol |
| Sunken Reef | shell castle | shipwreck | kelp towers | clam with a pearl |
| Crystal Caverns | crystal castle | great spires | mine | geode |
| Metro City | skyscrapers | Ferris wheel | tower crane | water tower |
| Candy Kingdom | candy castle | birthday cake | gingerbread house | sundae |
| Haunted Hollow | mansion | giant pumpkin | lantern tree | bell tower |
| Sky Islands | marble temple | airship | beanstalk | rainbow gate |
| Neon Grid | towers | hologram globe | arcade cabinet | gate |
| Clockwork Citadel | clock tower | gear works | locomotive | furnaces |
| Lunar Base | rocket | radio dish | greenhouses | saucer |

- **Floors** (`floors.ts`): a round plaza in the middle, roads from it towards the landmarks, and patches between. No dark single tiles and nothing target-shaped: those read as pits and pickups.
- **Walls** (`walls.ts`): five or more pieces per world with different silhouettes, each filling its cell and under 1 cell tall. Cells that touch share a piece; lone cells and about one in five of a run get an accent. No piece may look like a creature.
- **Near the board:** nothing tall within 3 cells of it, because the camera can stand 1.2 cells outside.
- **Horizon:** `range()` rings of hills and peaks, so no direction ends in empty sky.
- **Cost:** triangles that no camera position can face are dropped when the world is built (`Kit.build`).
- **Review:** `scripts/chase-shots.mjs` shows what the player sees in all four directions.

## The worlds

### 1. Five Realms: Green Valley (concept `02-overall-style`)
The five realms are one world in five moods, all on the same island kit.

- **Island:** grass-topped earth blocks. The green top drips over the brown sides. A pond on the back-left spills off the island edge as a **waterfall**.
- **Tiles:** grass in two greens, a sandy path, and lavender-grey stone with speckles.
- **Walls:** grey stone blocks with a mossy grass cap.
- **Hero props:**
  - rounded pines (three stacked cones);
  - round bushes;
  - a **toy castle** with orange cone roofs and a banner;
  - a wooden dock and bridge;
  - a windmill;
  - white daisies and lily pads.
- **Backdrop:** a pastel peach sky, fat soft clouds, and small floating islets with pines.
- **Light:** warm soft key.
- **Life:** birds circling, butterflies, drifting leaves.
- **Damage:** burnt pines, a trampled brown path, tents, a campfire, carts of stolen eggs and a broken bridge.
- **Restored:** flowers and nests with eggs in the pines.

The other four realms use the same kit in a new mood:

- **Midnight Realm:**
  - tiles and walls: moonlit violet grass, blue stone, and walls with glowing runes;
  - props: glowing mushrooms, lanterns on posts, gothic spires, and a big moon;
  - life: fireflies.
- **Desert Sands: the oasis.**
  - Island: sandstone blocks, with an oasis pool where the valley's pond is.
  - Tiles: sand and terracotta.
  - Props:
    - palms;
    - barrel cacti;
    - clay pots;
    - striped tents;
    - mesas in the distance.
  - Life: heat shimmer dust.
  - Damage: the pool dries to cracked mud.
- **Frozen Tundra:**
  - tiles and walls: snow-capped blocks, ice tiles and ice-brick walls;
  - props: snowy pines, an igloo, a frozen pond and icebergs in the distance;
  - life: snowfall.
- **Volcano Core:**
  - tiles and walls: basalt blocks with glowing cracks, and obsidian walls;
  - the lava river replaces the pond and falls as a lava-fall;
  - props: obsidian spikes, and a volcano cone with a smoke plume behind;
  - life: embers.

### 2. Emerald Jungle
- **Island:** mossy stone and dark-soil blocks, with roots hanging under the island.
- **Tiles:** moss stone, leaf-litter soil and carved temple slab.
- **Walls:** carved temple blocks with a vine drape and moss on top.
- **Hero props:**
  - broad-leaf palms;
  - giant ferns;
  - a big red rafflesia flower;
  - a stone idol head;
  - a stepped pyramid (backdrop);
  - hanging vines.
- **Light:** green-gold dappled key.
- **Life:** butterflies and falling leaves.
- **Damage:** loggers. Stumps, stacked logs, a camp and cages.

### 3. Sunken Reef (concept `06-reef-world`)
- **Island:** raised grey stone blocks ring the board, with pebbles in the gaps and a stone arch.
- **Tiles:** glassy turquoise water tiles with moving caustics, plus sand tiles.
- **Walls:** stacked rounded stones with coral tufts.
- **Portals:** whirlpools in a stone ring.
- **Hero props:**
  - branching coral (orange and pink);
  - purple fan coral;
  - purple tube sponges;
  - anemones;
  - kelp that sways;
  - a starfish.
- **Backdrop:** sunken stone pillars fading into blue.
- **Light:** god-rays from above, cyan rim light.
- **Life:** schools of fish and rising bubbles.
- **Damage:** bleached white coral, fishing nets, an anchor and crates.

### 4. Crystal Caverns
- **Island:** dark cave rock with crystal clusters bursting from the cliff.
- **Tiles:** slate, slate with crystal veins, and polished amethyst.
- **Walls:** rock blocks with a crystal crown.
- **Hero props:**
  - giant crystal spires (cyan and magenta);
  - glowing mushrooms;
  - geodes;
  - mine-cart rails;
  - stalagmites.
- **Backdrop:** a cave ceiling of stalactites and distant glowing veins.
- **Light:** cool key with a strong cyan rim.
- **Life:** floating glow motes.
- **Damage:** a mine. Carts of crystals, pickaxes, lanterns and shattered spires.

### 5. Metro City
- **Island:** a toy city block: paving-slab tiles on a concrete base with a kerb.
- **Tiles:** light paving, darker paving and park grass.
- **Walls:** concrete barriers with yellow and black stripes.
- **Hero props:**
  - toy buildings with lit windows;
  - street lamps;
  - trees in planters;
  - a fire hydrant;
  - benches;
  - traffic cones.
- **Backdrop:** a skyline of block towers.
- **Light:** bright noon.
- **Life:** pigeons.
- **Damage:** construction. Bulldozer, scaffolds, cones and barrier tape.

### 6. Candy Kingdom
- **Island:** cake blocks: sponge sides with a pink or mint frosting top that drips.
- **Tiles:** strawberry frosting, mint and wafer.
- **Walls:** wafer blocks with a whipped-cream cap and sprinkles.
- **Hero props:**
  - lollipops;
  - candy canes;
  - gumdrop bushes;
  - a cupcake house;
  - a donut;
  - a chocolate river with a chocolate fall.
- **Backdrop:** candy mountains and cotton-candy clouds.
- **Light:** pastel.
- **Life:** falling sprinkles.
- **Damage:** bitten candy, broken canes and sacks of loot.

### 7. Haunted Hollow
- **Island:** dark loam with dead-grass tops, and a crooked cliff.
- **Tiles:** dead grass, cobbles and grave soil.
- **Walls:** crumbling brick with an iron spike fence on top.
- **Hero props:**
  - twisted dead trees;
  - tombstones;
  - glowing jack-o'-lanterns;
  - an iron fence;
  - a crooked mansion (backdrop);
  - a big green moon.
- **Light:** cold blue key with lime glow.
- **Life:** bats and wisps.
- **Damage:** dug-up graves and torches.
- **Restored:** warm lanterns and flowers.

### 8. Sky Islands
- **Island:** grass blocks on white cloud-stone, wrapped underneath in cloud puffs.
- **Tiles:** grass, white cloud-stone and wooden deck planks.
- **Walls:** white marble blocks with a gold band.
- **Hero props:**
  - pinwheel windmills;
  - hot-air balloons;
  - a rainbow arch;
  - birdhouses on poles;
  - floating mini-islets.
- **Backdrop:** a sea of clouds below and more islets.
- **Life:** birds and drifting clouds.
- **Damage:** an airship docked with crates, and broken bridges.

### 9. Neon Grid
- **Island:** a hovering dark platform with a glowing ring underneath.
- **Tiles:** dark glossy panels with emissive edge lines; lighter panels on a 4×4 rhythm.
- **Walls:** dark blocks with neon cyan edges.
- **Hero props:**
  - neon palms;
  - hologram pyramids;
  - speaker stacks;
  - pylons with glowing rings.
- **Backdrop:** a striped synthwave sun and a grid floor running to the horizon.
- **Life:** rising data motes.
- **Damage:** broken flickering panels and hazard barricades.

### 10. Clockwork Citadel (concept `05-clockwork-world`)
- **Island:** a riveted iron platform on girders.
- **Tiles:** dark iron plates with corner rivets, and a brass inspection plate now and then.
- **Walls:** brass panels between dark iron corner posts, with brass knob finials.
- **Hero props:**
  - crates;
  - a gate with two lanterns;
  - big gears turning;
  - pipes;
  - a lamp post.
- **Backdrop:** a giant clock face and gears in amber haze.
- **Light:** amber.
- **Life:** steam puffs and sparks.
- **Damage:** broken gears, scattered bolts and smoke.

### 11. Lunar Base
- **Island:** a grey regolith slab with craters and metal base panels.
- **Tiles:** regolith, dimpled regolith and metal deck.
- **Walls:** base modules with blue light strips.
- **Hero props:**
  - habitat domes;
  - a radio dish;
  - a rover;
  - a flag;
  - moon rocks;
  - antennas with blinking lights.
- **Backdrop:** the Earth and stars.
- **Light:** hard white key with a blue rim.
- **Life:** slow dust and blinking beacons.
- **Damage:** the Hunter King's siege. Drills and crates.

## Story hooks

`src/render/worlds/mood.ts` holds the world's mood:

```ts
import { setWorldMood } from './render/worlds/mood.ts';
setWorldMood({ damage: 0.7 });       // people have been here
setWorldMood({ restored: true });    // level won: everything regrows
```

- `damage` (0..1) turns on damage props and burnt variants, in seeded order, so more damage means more of them.
- `restored` overrides damage.
- The scene rebuilds its static mesh only when the damage crosses a tenth.

For previews, `?damage=0.8` or `?restored` in the URL set the starting mood. `<WorldScene damage={…} restored={…} />` overrides the shared mood for one scene, such as a preview.

What the mood changes:

| | damage (in seeded order, more with more damage) | restored |
|---|---|---|
| Trees | burnt to charcoal, or cut to stumps and log piles | full, some with a nest of eggs |
| Nests | empty | eggs back (three spotted dragon eggs) |
| Camps | 1–3 tents with a smoking campfire (flickering light) | none |
| Loot | carts of stolen eggs, logs, crystals or sacks; stacks of egg crates | none |
| World extras | broken fences and gears, bleached coral, nets and anchors, bulldozers and scaffolds, drills, hazard barricades | flowers, banners, extra life, golden sparkles |
| Board | grass tiles scorched dry, walls sooted and cracked with rubble | clean |
| Water | the Desert oasis dries to mud past 0.6 | full |
| Life | halved | ×1.6 |

## Screenshots

`docs/screenshots/worlds/` is regenerated with `scripts/worlds-shots.mjs` (see its header); the shots are converted to webp to keep the repository small. Run `npx vite preview --port 4173` first.

- `levelNNN.webp`: desktop, 1280×800, high quality.
- `levelNNN-phone.webp`: 390×844, low quality.
- `menuNNN.webp`: the menu's low showcase camera in that world.
- `-damaged` and `-restored`: the story states.
- `compare-*.webp`: each concept next to the game.

## Floors next to pools and lava

Falling into a pool or a lava crack ends the run, so no tile you can walk on may be taken for one. Keep blue, teal and orange glow off the floor in every world; accents are terracotta, ochre, cream, moss, lavender or snow. Ice is frosty white, never blue.

Arrow pads are violet (amber in Clockwork), so they don't match the drops in Sky Islands. `src/render/worlds/pools.ts` draws the edges: a lip of stones just under the floor's top, lilies on warm water, floes on cold, a glowing line where lava meets its crust, and clouds round the drops in Sky Islands. All of it stays inside the pool's own cells.

## Fog levels

`src/render/worlds/haze.tsx`. From above, a dark sheet hides everything beyond the level's radius. Behind the snake the air closes in instead: at least 5.5 cells in front of the head are clear, then everything fades out over 4.5 more, with only the tallest landmarks showing faintly above. Dangerous enemies show glowing eyes before they come out of the haze (amber for knights, red for hunters and bosses, green for ghosts); villagers don't.
