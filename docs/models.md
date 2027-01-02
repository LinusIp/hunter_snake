# Models

The snakes, skins and people are drawn in `src/render` (the models agent's area). There are two sources for
their geometry:

1. **Procedural models** (`src/render/models/`, `Shapes.tsx`, `People.tsx`). They are always available and
   are also the fallback.
2. **Sculpted parts** made with Tripo image-to-3D from crops of the concept art. These replace the
   procedural parts of a skin once they load.

**Block snakes** (`BlockSnake.tsx`, `BlockHead.tsx`): every skin without a sculpted model. Crisp cubes in two strongly
alternating shades, packed along the path with no gaps, and a cube head with a framed face panel. This is the game's
original look and it must stay that way: no underside band, no connectors, no pillow shapes. Check all of them at
once with `lab.html?m=plain&from=0` (then 24, 48, 72, 96).

**Hatchlings** (`Hatchling.tsx`): `<Hatchling world={1..11} still? hop? />`, the rescued baby dragons of `src/story/data.ts`. It stands
on its origin, about one unit tall, facing -z. See them with `lab.html?m=hatch` (`&world=`, `&yaw=`, `&hop=1`).

Compare any model with its concept:

- Procedural models: `node scripts/models.mjs` writes `docs/screenshots/models/*-vs-concept.webp`.
- Sculpted parts: `node scripts/models.mjs docs/screenshots/models/glb glb` does the same for the parts.

Both need `npm run dev`.

## Sculpted parts (Tripo GLB)

### How to add a skin's parts

1. Make one GLB per part in Tripo, from the crops in `docs/concepts/dragon-parts/`:

   | File | Made from | What it is |
   |---|---|---|
   | `head.glb` | `dragon-head-front.png`, `dragon-head-side.png` | the head, looking forward |
   | `block.glb` | `dragon-body-block.png` | one body block with its gold plate and maroon belly band |
   | `tail.glb` | `dragon-tail.png` | the tail tip with the spike |
   | `wing.glb` | `dragon-wing.png` | one (right) wing; the left one is its mirror |
   | `whole.glb` | `dragon-whole-34.png` | the whole dragon, upright, in the shop pose |

2. Put them in `assets/models-src/<skin id>/` (for example `assets/models-src/x_dragon/head.glb`). That
   folder is not committed.
3. Run `node scripts/glb.mjs x_dragon`. For each part it:
   - simplifies the mesh;
   - resizes the textures to 1024 px (head, whole) or 512 px (block, tail, wing) and converts them to WebP;
   - quantises the vertices and compresses them with meshopt;
   - normalises the part to the game's axes (below).

   It writes `public/models/<skin>/<part>.glb` and lists the part in `public/models/manifest.json`, then
   prints each part's size and the skin's total against the 1.5 MB budget.
4. Commit `public/models/`.

### Fixing a badly placed part

If a part comes out the wrong way round or the wrong size, add `assets/models-src/<skin>/parts.json` with
overrides per part and run the script again. For example:

```json
{ "head": { "rotateY": 0 }, "wing": { "rotateY": 90, "fit": ["y", 1.4] }, "block": { "ratio": 0.15, "tex": 256 } }
```

The keys mean:

- `rotateY` / `rotateX`: degrees. Tripo models usually face +z, and the head has to face -z.
- `fit`: `[axis, length]`, the size the part is scaled to.
- `at`: where its bounding box sits. Each axis takes `'c'` for centred, or a value for one face, such as
  `minY: -0.45`.
- `ratio`: how much of the mesh to keep when simplifying.
- `tex`: the texture size in pixels.

### Axes and defaults

The game's axes: y up, the head looking down -z, and one body block is a 0.9 cube on a 1.0 grid, with the floor
at y = -0.5.

| Part | Scaled to | Placed |
|---|---|---|
| head | 1.2 wide | centred in x, bottom at y = -0.45, back of the skull at z = 0.55 (it meets the first block) |
| block | 0.9 wide | centred |
| tail | 0.9 wide, then scaled with the taper | front at z = 0, spike towards +z |
| wing | longest side 1.7 | root at x = 0; it is flapped about its root and mirrored for the other side |
| whole | 2.4 tall | standing on y = 0, centred |

### How the game uses them

See `src/render/models/Glb.tsx`.

- `useSkinParts(skin)` loads a skin's parts lazily the first time the skin is drawn. Until they arrive, or if a
  file fails to load, the procedural parts stay on screen.
- **Block:** an instanced mesh per material, on exactly the procedural blocks' matrices: the same taper, body
  wave, gulp bulge and tail wag.
- **Head:** `GlbHead` squashes and stretches open when food is ahead and snaps on the bite. Its blink is a quick
  squash, because a baked face has no lids. The flame breath still comes out of the mouth.
- **Wing:** `GlbWings` flaps about the root, in step with the speed, and tucks in when hit.
- **Whole:** `GlbShowcase` plays a gentle idle (breathing, a slow turn) for the pedestal, the thumbnails and
  cut-scenes. Until the file loads it shows a fallback you pass in.

## The six sculpted dragons

Crimson, Glacier, Phoenix, Shadow, Sakura and Jade are sculpted in code, not assembled from primitives.

- `scripts/sculpt/`: each part is a smooth blend of shapes (a signed distance field) built to coordinates
  measured off the concept. `node scripts/sculpt/build.mjs [part]` meshes it, bakes its ambient shading and
  writes `public/models/sculpt/*.glb`. Edit the numbers in `crimson-head.mjs`, `phoenix-head.mjs`,
  `phoenix-body.mjs`, `body.mjs` or the relatives' own files.
- `src/render/models/dragons.ts`: colours, eyes and options per dragon. Meshes carry region weights, not
  colours, so one sculpt serves several skins.
- `src/render/models/SculptDragon.tsx`: lays the blocks along the board path or a posed spine, and animates.
- `crystals.ts` (Glacier's ice), `frost.ts` (its snow clay, frosted webs and eye, painted for whatever head and wing
  load) and `plumage.ts` (feather wings, crests, tail plumes) are built at run time.
- On the board: `path.ts` is the line the body lies along (every corner a quarter circle), and `bends.ts` bends each
  block round it, and curls and folds the wings, in the vertex shader. `FLIGHT` in `SculptDragon.tsx` says how wings lie
  in the air; in play they stay low and swept back, so they never hide the cells beside the head.
- Low quality draws the lighter twin of a mesh where the file has one (`head-low`, `block-low`, ...), and coarser
  leaves. `node scripts/cost.mjs [skin ...]` counts triangles and draw calls for both qualities.
- `mane` in `plumage.ts` closes the feathered heads' flame from behind. The crest stands up straighter in play
  (`raised`) than in the poses, which match the concept.
- The bat wing's struts (`body.mjs`) and the wings of the sheet poses (`poses.ts`) were solved together from the outlines
  in the sheet's three views, to about a pixel; `bends.ts` repeats the struts for folding. Change them together.
- Crimson's and Glacier's body blocks: `chest` in `poses.ts` raises the belly's seam up the flank, `slim` narrows the belly.
  The sheet's three views do not agree about the seam, so the turned pose and the lab's front view have their own.
  `splay` turns Glacier's far ice horn clear of its crest in the three-quarter pose.
- The Phoenix is painted (`paint.ts`, `public/models/sculpt/phoenix-paint.webp`): its face, crest and ear leaves take
  their colours from the concept itself, and the scene's light only leans on them. `python3 scripts/sculpt/phoenix-paint.py`
  lays the picture on the face again; run it after changing `phoenix-head.mjs` or the head's place in `POSE`. The leaves'
  tiles were projected once, leaf by leaf, and are only carried over.
- The Phoenix's blocks are two pillows each, a red back and a gilded belly (`pillows` in `phoenix-body.mjs`,
  `phoenix-pillows.glb`). The board draws both as one `block`; in `POSE` every pillow has its own place, size and wedge
  (`Spine.pillows`), fitted to their outlines traced off the concept. `gild` in `plumage.ts` shades them by which way the
  clay faces the camera, so the picture's light stays on them under any sun. `STUDIO` adds the concept's key light and
  fine grain to the gem. In a strong light the tone mapping hides changes of brightness: grain and shading there have to
  change the hue.
- The haze and the embers round its tail are points in `FloatCloud.tsx`; none on low quality.
- `SHUT` in `SculptDragon.tsx` says how folded wings lie: the Phoenix's down its flanks, its relatives' on the back.
- Closed eyes: `lids.ts`. The lid takes the face's colours (`lid` in `dragons.ts`) with a lash line, and the open eye's
  outline goes while it is shut. `&shut=1` in the lab holds the eyes closed. A shader that fails to compile only hides its
  mesh, so compare open eyes too; `look.mjs` prints such errors.
- Poses: `STANCE` (the sheets' stance) and `COIL` (the shop cards) in `ShopPose.tsx`.

Compare with the concept (needs `npm run dev`):

```
node scripts/fit.mjs out.png front side three                      # Crimson's head crops
node scripts/fit.mjs out.png sheet-front sheet-side sheet-three row
SHEET=docs/concepts/12-skin-glacier-sheet.webp Q=skin=x_glacier node scripts/fit.mjs out.png sheet-side
Q=skin=x_phoenix node scripts/fit.mjs out.png sheet-phoenix
CARD=2,1 Q=skin=x_jade node scripts/fit.mjs out.png sheet-card     # column,row of the shop card
```

Add `&cam=yaw,pitch,x,y,z,height` to `Q` to look from anywhere else (the top, the back, a close-up).

Each row of the result is the concept, the render, and the two blended.

Angles without a concept (from behind, as the third-person camera sees the snake; from above; a turn) come from
`node scripts/look.mjs out.png "m=fit&skin=x_jade&view=chase&go=1&live=1" ...`. Views: `chase`, `chase-near`, `back`,
`board-back`, `board-front`, or `cam=yaw,pitch,x,y,z,height`; `turn=1` (or 2, tighter) bends the body, `walk=1` lets it
run round a loop, `t=0.5` stops it halfway between two cells, `fast=1`, `low=1`, `dead=1` and `eaten=0.3` do as they say,
and `bg=3a1f6b` sets the backdrop.

The poses are in `poses.ts`.

### The Phoenix's relatives: Shadow, Sakura and Jade

Their only concept is their card. Each has a head and a body block of its own (`scripts/sculpt/<name>-head.mjs` and
`<name>-body.mjs`), its colours and eyes in `dragons.ts` (`EyePaint.plain` is the relatives' way to paint the round eye),
and everything else in `src/render/models/kin/<name>*`. `SculptDragon.tsx` does all that moves: it lays and turns the
blocks, folds and beats the wings, swings the tail, moves the face. A relative only says what its parts look like,
through one interface, `Kin` in `kin/index.ts`:

| Member | What it is |
|---|---|
| `Head` | a component: everything the head wears (horns with `Both`, crest, ears, blossoms), in head space |
| `feathers` | `wing`, `arm?` and `plume` geometry, with `halo?`, `clay?` (when not `featherClay`) and `shine?` |
| `finish?` | last touches to a clay: called once for each of `head`, `body`, `ink`, `eye`, `arm`, `feather` |
| `trims?` | ornaments on body blocks: named meshes of its own block file, and which blocks wear them |
| `press?` | how long a block is drawn against its share of the body (1.11) |
| `pose`, `card` | how it stands on its card, and its card's camera: the height it looks at, and the height of its frame (`shop`: a wider one for the shop's picture) |
| `Body?` | the posed body in one piece, instead of the blocks (Shadow's coil) |
| `Air?` | what hangs or falls round it, besides the spec's `particles` |

- Everything is told `low` (low quality), and `Head`, `Body` and `Air` also `play` (on the board, seen from behind).
  Seen from behind, nothing the head wears may hide the squares straight ahead: what stands higher than the skull has to
  lie further back (y - 0.45 z, in head space, is how high it looks). Shadow does it with geometry of its own for play
  (`laid`, `laidCrest`, and `folding` for the ears). Sakura's crest lies down (`LYING` in `kin/sakura.tsx`), with lower,
  slimmer horns (`HORN_LOW`; the card's would point at the camera and look like stubs) and rows of its own petals (`NAPE`)
  over the nape. Jade has leaf rows of its own. A pose shows none of this, so the cards stay as they were traced.
- Low quality swaps in the `-low` meshes of a GLB by itself; geometry made at run time takes `low`. In play a dragon has
  to stay under about 24,000 triangles there (`node scripts/cost.mjs`).
- The wings' materials are made once per wing and patched to fold (`flapping`), so `feathers.clay` has to return a new one
  each time. Clay with its colours on its vertices goes through `keeping` (`sculpt.ts`), so that it keeps them in every land.
- A `finish` that patches a shader has to give the material a `customProgramCacheKey` of its own; otherwise another dragon
  with the same clay may be drawn by the patched program, or the patch may not show at all.
- `gilt` (`kin/gilt.ts`) is the two-coloured body clay of Shadow and Sakura; Jade finishes its own.
- A pose with `turns` bends its blocks into pieces of a ring (`bend: 'ring'` in `sculptClay`), so they meet face to face. On
  the board `bends.ts` turns the blocks, for all dragons alike.
- `shot` (`kin/shot.ts`) turns pixels of a card into places and directions, through that card's camera. The `sheet-card` view
  and the shop (`portrait`) use the same `card` numbers, so no `cam` is needed: Shadow's card is `CARD=2,0`, Sakura's
  `1,1`, Jade's `2,1`.

Shadow's pose is generated by `scripts/sculpt/shadow-pose.mjs`: edit the numbers there.

### What the third-person camera needs (decided 2027-01-02; overrides older numbers)

The real camera: landscape, a 60 degree lens 4.7 cells behind the head and 2.8 above it, aimed 4 cells ahead; upright
phone, 74 degrees, 5.2 behind, 3.5 above, aimed 3.4 ahead. It backs off up to 1.2 cells as the snake grows, swings round
with each turn in about 0.3 s, and comes as close as 2 cells at the board's edge. The lab's chase views should match.

Wings in play (`calm` false), all six dragons: folded back along the body and low, no wider than about 1.3 cells in
total, because spread wings hide the cells beside the head, where the player looks before a turn. A small flutter that
quickens with speed; the full spread only for moments (just after eating, raging), eased in and out. The menu, the shop
and the poses (`calm` true) keep the full spread. The backs of the heads and the back plates matter most from here.

## Dragon proportions and palette

These are for the older block dragon, now the fallback while the sculpt loads. Measured from `docs/concepts/01-dragon-sheet.webp`, side row. The colours are sampled in light and
shade.

### Proportions

| Measure | Concept | Procedural model |
|---|---|---|
| head length / block length | ≈ 2.0 | 1.9 (skull 0.96 + snout 0.84, ×1.1) |
| head height / block height | ≈ 1.35 | 1.2 |
| head width / block width | ≈ 1.2 | 1.2 |
| eye diameter / head height | ≈ 0.33 | 0.36 |
| horn length / head length | ≈ 0.55, curving back, ridged | 0.5, 7 ridges |
| blocks, head to tail | 14 | as many as the snake is long |
| last block / first block | ≈ 0.35 | 0.38 (`thin`) |
| taper | flat for the first third, then even | full size, then a smooth run over the last 11 blocks |
| gold plate / block top | ≈ 0.55 × 0.5, thick and bevelled | 0.54 × 0.5 × 0.17, bevel 0.065 |
| belly band | the lower ≈ 35 % | the lower 36 % |
| tail spike length / last block | ≈ 1.3 | 1.3 (0.62 cone with a collar) |
| wing height above the back / block height | ≈ 1.3 | 1.35 (knuckle at 0.74, tips to 1.2 out) |

### Palette

| Part | Concept (lit / shade) | Model |
|---|---|---|
| body | `#ba4a3c` / `#973126` | top `#b5392b`, alternate `#9c2f25` |
| belly band | `#6b211a` | `#63191a` |
| plate | `#b0845a` | `#b98c52` |
| tail spike | `#916339` | `#a6773f` |
| iris | `#e5a858` (amber, with a darker rim) | `#f29a1d`, painted gradient |
| wing membrane | `#6f352a` | `#86261f` |
| wing bone | beige | `#d9b68c` |
| horn | brown, lighter ridges | `#6b3f1d` to `#a87a45` |

The surface is satin clay: roughness 0.62, sheen 0.55, no noise textures.
