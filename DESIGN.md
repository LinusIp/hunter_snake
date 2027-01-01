# Hunter Snake UI design

**Idea: everything on screen is a clay toy from the same box.** The 3D world is soft clay tiles floating in a sunny sky
(`docs/concepts/02-overall-style.webp`). The interface is made of the same stuff: cream card, a wooden frame, and chunky
clay blocks that are lit from above and press down into a lip. The shop is the one exception: a dark velvet stage inside the
fire-lit stone room behind a dark glass panel, where the item stands on a stone pedestal with a gold ring
(`docs/concepts/09-shop-screen-v2.webp`, which replaced 08).
ART.md covers the 3D side; this file covers the interface. `docs/ui-assets.md` lists the Tripo pictures that can replace
the drawn icons.

## Rules that make it ours
1. **The snake is the hero.** The menu is key art: your equipped snake, posed in the world you have reached. Controls sit
   beside it, never on top of it.
2. **Levels are a snake.** A world is ten blocks joined into one body that winds across the map. Cleared blocks are painted
   in your skin, the next one is the head (with eyes), the boss block is bigger and wears a crown.
3. **Clay, not glass.** Surfaces get a soft top light (a short vertical gradient) and a thick lower edge. No glassmorphism,
   no thin glowing outlines on the light screens. Glow lives only in the shop, where rarity is light.
4. **Things are physical.** Panels sit in a wooden frame with a thick lower edge; buttons have a lip and sink into it;
   ribbons hang across the top of dialogs.
5. **Nothing depends on a picture.** Every icon is drawn in SVG (`src/ui/icons.tsx`); Tripo pictures replace them when they
   are listed in `src/ui/art.ts`, and the drawing comes back if a picture fails.

## Colour
| Token | Value | Use |
|---|---|---|
| `paper` | `#fff6e1` | panels, chips |
| `card` | `#fffdf7` | cards on paper, button faces |
| `well` | `#f4e5c5` | inset areas, tracks, tab rows |
| `line` | `#e2cda3` | hairlines, empty tracks |
| `ink` | `#3b2415` | headings, text, icons |
| `ink-2` | `#5f4632` | body text |
| `ink-3` | `#7d634b` | secondary text (4.5:1 on paper and well) |
| `wood` / `wood-deep` | `#96602f` / `#5c361a` | frames and lower edges |
| `leaf` / `leaf-deep` | `#62c24a` / `#2f7d2c` | the one primary action, progress |
| `honey` / `honey-deep` | `#ffc43d` / `#c07a0c` | coins, stars, buying |
| `sky` / `sky-deep` | `#4aa8e8` / `#1f6da3` | shields, secondary accents |
| `brick` | `#b8351f` | danger, hearts, bosses, the "new" dot |
| `night` / `night-2` / `night-line` | `#1d2136` / `#2a2f4a` / `#3c4265` | the shop stage |

Rarity paints in the interface (`RARITY_UI` in common.tsx, from concept 09): common gray `#a3acb8`, rare blue `#3d9bf5`,
epic purple `#a466f5`, legendary gold `#ffc43d`, mythic pink `#f45fa8`, exotic teal `#1fc4a6`. In the shop a rarity is
the card's frame and the tint of its body; the chosen card gets a gold glow.

## Type
- **Fredoka 700**: the logo, as chunky letters with a dark outline and an extruded lower edge, each tipped a little.
- **Fredoka 600**: headings, buttons, numbers (`.display`, `.num`). White with a dark stroke (`.text-stroke`) on big green buttons.
- **Nunito 600 to 800**: everything else.
- Sizes: 40 / 28 / 20 / 16 / 14, and 13 as the smallest. No all-caps labels with wide tracking.

## Shape and space
- Radius 28 for panels, 20 for cards, 16 for buttons, full for chips. Spacing in steps of 4.
- Panel: 5px wood frame plus a 9px lower edge. Button: a 5px lip (7px for `.btn-hero`). Chip: a 3px lip.
- Every control is at least 44px tall; game controls (arrows) are 64px.

## Components (shared; `src/story/` uses these, keep names stable)
| Class or component | What it is |
|---|---|
| `.panel`, `.panel-dark` | framed board; the dark one is the shop stage (add `.dark` to restyle buttons, tabs and fields inside) |
| `.chip`, `.tile`, `.well`, `.scrim` | small raised pill, card on paper, inset area, dialog backdrop |
| `.btn` + `.btn-primary` / `.btn-gold` / `.btn-blue` / `.btn-red` / `.btn-plain` | clay buttons; add `.btn-hero` for the one big action on a screen |
| `.ribbon`, `.ribbon-green` | a title ribbon across the top edge of a dialog |
| `.title-chip` / `TitleChip` | the gold title on a dark chip; every `Screen` uses it |
| `.glass`, `.glass-btn` | the shop's dark glass panel and its round dark buttons |
| `.scard` with `--r`, `--rd` | a shop card: rarity frame and tint; `aria-pressed='true'` gives the gold glow |
| `.price-chip`, `.gold-pill-on` | a dark price pill with a coin; the active filter pill in gold |
| `.badge-dot` | the red "something new" dot on a button |
| `Screen` | a full screen: framed board, back button, title, optional `icon` and `dark` |
| `GameIcon name=…` | clay icons: coin, star, heart, gem, key, lock, gift, trophy, crown, skull, medal, chest, egg, power-ups |
| `Counter` (pass `onClick` to make it a button), `Coin`, `Stars`, `WorldEmblem`, `Avatar` | top-bar counters, coin amounts, star rows, world medallions, player badges |
| `TodayCard`, `TodayPanel`, `useChallenge` (Today.tsx) | the menu's Today card, the Today dialog (track, quests, challenge), today's challenge state |
| `Burst`, `CountUp` | reward particles and a counting number (both still under reduced motion) |

## Motion
Every animation has a job. Timing tokens: press 70ms, quick 140ms, enter 260ms; ease `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- **Press**: hover lifts 2px, press sinks into the lip.
- **Enter**: panels rise 14px and fade (260ms); lists stagger by 40ms.
- **Reward**: stars slam in one by one with a burst, the score counts up, coins pop with a burst, "New best!" is stamped on.
- **Reveal**: a bought item's card turns over in a burst.
- **Attention**: only two things loop, and only when something is waiting for you: the ready daily gift breathes, and
  "Tap to play" bobs. Loading rows shimmer.
- **Reduced motion** (the OS setting or the in-game toggle): entrances become a 150ms fade, loops and particles are gone,
  numbers show their final value at once.

## Daily play (docs/retention.md)
- Calm by design: no red, no countdowns, no claim buttons for quests (they pay by themselves). "New quests tomorrow" is the only time cue.
- Quest sizes have their own paint: easy green, medium blue, hard purple. The hard one shows the egg shard.
- After a daily challenge the main action is the daily board; "Menu" sits beside "Play again".

## Accessibility
- Focus: a 3px ink outline with a 3px offset (white over the 3D scene and in the shop).
- Every icon-only button has a label; drawn icons are hidden from screen readers unless they carry meaning (hearts, stars).
- Text contrast is at least 4.5:1: ink on paper is 13:1, `ink-3` on `well` is 4.6:1, `text-dim` on `night` is 8:1.
