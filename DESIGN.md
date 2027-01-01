# Hunter Snake UI design

**Idea: everything on screen belongs to the same toy box.** The 3D world is a board with a wooden trim standing
in a sunny landscape. The UI is made of the same things: cream cardboard, a wooden frame, painted blocks.
ART.md covers the 3D side; this file covers the interface.

Reference: the warm cream canvas and the solid single-colour cards come from the `clay` entry of the
awesome-design-md library. The wood frame, the painted blocks, the snake path and the pixel logo are our own.

## Rules that make it ours
1. **The snake is the hero.** The menu is key art: your equipped snake, posed in the world you have reached, looking
   at you. Controls sit beside it, never on top of it.
2. **Levels are a snake.** A world is ten blocks joined into one body that winds across the map. Cleared blocks are
   painted, the next one is the head, the boss block is bigger.
3. **Solid colour does the work.** A rarity is a painted tile behind the item, not a thin glowing outline. A world is
   its own board colour. No gradients on surfaces, no glass, no glow.
4. **Things are physical.** Panels sit in a wooden frame with a thick lower edge, buttons have a lip and press down
   into it.

## Colour
| Token | Value | Use |
|---|---|---|
| `paper` | `#fff6e1` | panels, chips |
| `card` | `#fffdf7` | cards on paper |
| `well` | `#f4e5c5` | inset areas, tracks, tab rows |
| `line` | `#e2cda3` | hairlines |
| `ink` | `#3b2415` | headings, text, icons |
| `ink-2` | `#5f4632` | body text |
| `ink-3` | `#7d634b` | secondary text (4.5:1 on paper and well) |
| `wood` / `wood-deep` | `#96602f` / `#5c361a` | frames and lower edges |
| `leaf` / `leaf-deep` | `#62c24a` / `#2f7d2c` | the one primary action |
| `honey` / `honey-deep` | `#ffc43d` / `#c07a0c` | coins, stars, buying |
| `brick` | `#b8351f` | danger, hearts, bosses |

Rarity paints: common `#d6bd8c`, rare `#4aa8e8`, epic `#e0609f`, legendary `#f7ad2b`, mythic `#e44d33`, exotic `#18a98f`.

## Type
- **Press Start 2P**: the logo only, as extruded voxel letters.
- **Fredoka 600**: headings, buttons, numbers.
- **Nunito 600 to 800**: everything else.
- Sizes: 40 / 28 / 20 / 16 / 14, and 13 as the smallest. No all-caps labels with wide tracking.

## Shape and space
- Radius 28 for panels, 20 for cards, 16 for buttons, full for chips. Spacing in steps of 4.
- Panel: 5px wood frame plus a 9px lower edge. Button: a 5px lower edge. Chip: a 3px lower edge.
- Every control is at least 44px tall.

## Motion
Hover lifts 2px, press sinks into the lip, panels rise 12px once (220ms). Nothing loops in the UI, nothing overshoots.
Reduced motion removes all of it.
