# Hunter Snake: The Stolen Clutch (story bible)

> A hatchling snake chases egg thieves across eleven worlds, grows into a dragon, and brings the stolen clutch home.

Tone: a Saturday-morning cartoon. Raiders are bumbling and vain, and they run away shrieking. Nobody gets hurt on screen.
The game's "eating" stays as it is now: a cartoon gulp and a puff of stars, no gore. Fire scares people off and
singes mustaches; it never burns anyone.

---

## 1. Premise

In the middle of a great desert lies **the Oasis of Saffra**: palms, a spring-fed pool, and a ring of warm
sandstone nests where the dragons lay their eggs. The old dragon **Saffra** guards it. Once a generation the
dragons lay **the Great Clutch** of 33 eggs.

One night **Baron Bartholomew Bristlewhisker** arrives with his company of raiders. He is a vain collector with
a colossal mustache, and he wants the rarest treasure in the world for his *Museum of Magnificent Me*. His men
trample the gardens, torch the palms and cart the eggs away. Saffra fights them off, but in the smoke the clutch
is split up and carried off in every direction, to the Baron's lieutenants in eleven lands.

One egg rolls free and cracks open in the ashes. Out comes **Ember**, a hatchling so small she looks like a
little green snake. She's the player. Saffra is too old to follow the raiders, so she sends Ember instead:

> **Saffra:** "Small as you are, you have dragon fire in you somewhere. Follow the cart tracks. Bring them home."

Ember hunts the raiders world by world. With each lieutenant she beats, she **evolves**, from a snake into a
true dragon. In the last world she leads the hatched dragons in the fight back, and the oasis is restored.

### Why the game's pieces fit

| Game thing | Story meaning |
| --- | --- |
| Castles you eat | Raider **camps and watchtowers** built on stolen land. Gulping one knocks it flat, and it's a cartoon crunch. |
| Knights (hunters) | The Baron's **Tin Helmets**: clanky, boastful, and terrified of being nibbled. |
| Villagers (hunt levels) | **Torch-waving farmers** the Baron tricked ("dragons eat crops!"). They flee; a "catch" sends them running home. |
| Guards (Metro City) | **Spear guards** on fixed patrols. |
| Trackers / chasers | **Bloodhound riders** who follow Ember's scent. |
| Ghosts | Count Fogwick's **bedsheet illusions**. |
| Bosses | The Baron's eleven **lieutenants**, or the beasts and machines they tricked or built. |
| Rage power-up | **Dragon fire**: while it's lit, raiders are scared stiff and can be gobbled. |

## 2. Cast

| Character | Who | Voice |
| --- | --- | --- |
| **Ember** (player) | A brave, hungry hatchling. She starts as a snake and ends as the Oasis Guardian. | Short, plucky lines. "Hey! Those are my brothers and sisters!" |
| **Saffra** | The elder dragon of the oasis. Speaks over the **ember-link**, a warm glow in Ember's chest. | Calm, warm, a little funny. |
| **The Magpie** | A hooded egg-thief and the Baron's best sneak. She always escapes with some eggs at the end of a world. | Smug, quick, sing-song. Switches sides at the end. |
| **Baron Bristlewhisker** | The mustached boss. Calls himself "the Hunter King". | Pompous, says "Bah!", loves his mustache. |
| **Hatchlings** | The rescued eggs, once hatched: one named baby dragon per world (see §5). | Squeaks and tiny cheers. |

### The Baron's lieutenants (one villain per world)

| World | Land | Villain (speaker) | Boss on the board | Gag |
| --- | --- | --- | --- | --- |
| 1 | The Oasis Realms | **Sir Rustbucket**, the Knight Captain | the Knight Captain | His armour squeaks. He led the raid and won't stop bragging about it. |
| 2 | Emerald Jungle | **Professor Pith**, explorer | the Jungle Golem | He woke a stone golem with the wrong spell and rides it everywhere. |
| 3 | Sunken Reef | **Captain Barnacle Bess**, pirate | the Kraken | She bosses the Kraken around with a whistle. Freed, it takes Ember's side. |
| 4 | Crystal Caverns | **Lady Glimmer**, gem collector | the Crystal Wyrm | She froze a dragon cousin into a crystal guard dog. |
| 5 | Metro City | **Sergeant Clank** | the Mecha Warden | The city's guards answer to his robot, which he steers with a remote. |
| 6 | Candy Kingdom | **Chef Gâteau** | the Gummy King | He wants a dragon egg for "ze world's greatest meringue". He is stopped well before that. |
| 7 | Haunted Hollow | **Count Fogwick**, stage magician | the Phantom Lord | The ghosts are bedsheets on strings, and the Phantom Lord is his best trick. |
| 8 | Sky Islands | **Admiral Gale** | the Storm Roc | She runs an airship fleet pulled by a grumpy giant bird. |
| 9 | Neon Grid | **Pixel Pete**, hacker | the Glitch | He locked the eggs in a vault of lasers and timers. |
| 10 | Clockwork Citadel | **Gertrude Gearsworth**, clockmaker | the Gear Titan | She builds the Baron's rocket and a titan to guard it. |
| 11 | Lunar Base | **Baron Bristlewhisker** | the Hunter King | He flies the last eggs to his moon museum. |

## 3. Evolution

Ember evolves after certain boss wins. Her stage comes from progress (bosses beaten), so it can't fall out of
sync with the save. Each stage brings one **ability**.

| Stage | Form | Reached by beating | Used in worlds | Ability (one charge per level) |
| --- | --- | --- | --- | --- |
| 0 | **Hatchling Snake**: tiny, green, egg-tooth | (start) | 1 | none |
| 1 | **Horned Snake**: little horns, a scaly crest | World 1 boss (Knight Captain) | 2–3 | **Horn Guard**: a shield that blocks one hit |
| 2 | **Frilled Wyrmling**: neck frill, stubby legs | World 3 boss (Kraken) | 4–5 | **Frill Hiss**: every raider freezes in fright for 6s (slow-mo) |
| 3 | **Winged Drake**: small membrane wings | World 5 boss (Mecha Warden) | 6–7 | **Wing Hop**: hop over one wall or pit square straight ahead |
| 4 | **Fire Drake**: glowing belly, smoky nostrils | World 7 boss (Phantom Lord) | 8–10 | **Fire Breath**: 6s of dragon fire (rage) that scares raiders into snacks |
| 5 | **Elder Dragon**: full wings, golden horns | World 10 boss (Gear Titan) | 11 | **Dragon Roar**: Horn Guard and Frill Hiss together |
| 6 | **Oasis Guardian**: crowned, a mane of palm fronds | World 11 boss (the Baron) | replays, endless | Dragon Roar |

**Balance rules**

- Every level must be winnable **without** abilities. The level tests have the bot play every level without using
  them, so this stays true automatically.
- Each ability has **one charge per level**. You use it with a button (E / Shift on keyboard, a 🐉 button on
  touch). It never triggers itself.
- Each ability reuses an existing power-up effect (shield, slow, rage), so the engine gets no new rules. The only
  new rule is Wing Hop: it moves the head two squares in one step when the square ahead is a wall or pit and the
  square after it is safe. If that landing isn't safe, the hop doesn't happen and the charge isn't spent.
- Star targets stay as they are; the bot calibrates them without abilities. A run that uses an ability is
  reported to the server as usual. Nothing in the run checks depends on abilities.
- Replaying an earlier world with a later form is allowed. Everyone likes to come back stronger.

## 4. Eggs (the collectible thread)

There are **33 eggs** in the Great Clutch, **three per world**. An egg is recovered by meeting a condition on a
set level, which makes recovery part of the save and keeps it honest on the server:

| Egg | Where | Condition |
| --- | --- | --- |
| Egg A, "the cart egg" | Level 5 of the world | Clear it |
| Egg B, "the boss's egg" | Level 10 (boss) | Clear it |
| Egg C, "the golden egg" | Level 8 of the world | Clear it with **3 stars** |

The HUD and level select show an **egg counter** (🥚 12/33). The **Egg Gallery**, the Nest, reached from the menu,
shows the 33 sockets grouped by world. Once a world's three eggs are all home, the clutch goes **in the nest** to
warm. It takes four hours, or three level clears, or a mix of both; only one clutch warms at a time (rules:
`docs/retention.md`). Saffra says: "Snug in the nest. Keep them warm, little one: play a little, rest a little,
and they'll hatch." When it's warm, the player **hatches** it in the Nest. That plays a short scene, and out comes
the world's baby dragon, who can then follow Ember as a companion (looks only):

| World | Hatchling | Look |
| --- | --- | --- |
| 1 | **Pip** | sandy gold, a date-palm leaf on its head |
| 2 | **Mossy** | green, covered in moss |
| 3 | **Coral** | pink, with a shell helmet |
| 4 | **Prism** | see-through crystal scales |
| 5 | **Rivet** | steel blue, with goggles |
| 6 | **Sprinkles** | pastel, spotted like candy |
| 7 | **Wisp** | pale, glows in the dark |
| 8 | **Zephyr** | cloud white, big ears |
| 9 | **Byte** | neon stripes |
| 10 | **Tick** | bronze, with a tail like a spring |
| 11 | **Luna** | silver, with a crescent mark |

Hatched allies appear in the gallery, can follow the snake, and appear in the ending. Each one also unlocks a **cosmetic**, proposed as a
"buddy" that rides on the snake's back or a matching trail, in the catalog under `unlock: { type: 'story', ... }`.
That needs the catalog owner; until it lands, allies live in the gallery only.

## 5. Oasis damage

Every world begins **damaged**: scorch marks, toppled palms, raider banners, smoke. Beating a world's boss
**restores** it: banners down, flowers back, a hatchling waving. World 1 is the oasis itself. Its state shows on
the menu as the "home" scene, which heals a little after every boss (`restoredCount` from 0 to 11).
It's fully green after the ending.

## 6. Story beats

### Intro cutscene (first launch, before level 1)

1. *Night. The oasis glows: palms, the pool, a ring of nests.* **Saffra:** "Sleep, little ones. The Great Clutch is safe with me."
2. *Torches on the dunes. A mustache silhouette.* **Baron:** "Magnificent! Dragon eggs, for my museum! Men, fetch!"
3. *Chaos: Tin Helmets trample gardens, farmers wave torches, the Magpie sneaks eggs into sacks.* **Magpie:** "Thirty-three shiny eggs, one sneaky me. Ta-ta!"
4. *Saffra roars; the raiders scatter in every direction with the eggs.* **Saffra:** "Thieves! Come back!"
5. *Morning. Ash. One egg wobbles, cracks, and out pops a tiny green snake.* **Ember:** "…Hi?"
6. **Saffra:** "Small as you are, you have dragon fire in you somewhere. Follow the cart tracks. Bring them home."

### World cards (at the first level of each world)

A full-screen card with the world's name, its villain's portrait and one line:

1. **The Oasis Realms.** "The raiders are still camped on our land. Chase them out!"
2. **Emerald Jungle.** "The cart tracks vanish into the vines. Something big is stomping in there."
3. **Sunken Reef.** "A pirate ship sails off with a net full of eggs."
4. **Crystal Caverns.** "Eggs glitter in the crystal walls. Careful: the ice won't let you turn."
5. **Metro City.** "The eggs are on a truck to the city. Guards everywhere."
6. **Candy Kingdom.** "Chef Gâteau has ordered eggs. Dragon eggs."
7. **Haunted Hollow.** "Ghosts? Hmm. Those ghosts have shoes."
8. **Sky Islands.** "Airships carry the eggs above the clouds. Time to grow wings."
9. **Neon Grid.** "The eggs are locked behind lasers and a ticking clock."
10. **Clockwork Citadel.** "A rocket is being built. Destination: the moon."
11. **Lunar Base.** "The Baron's museum floats on the moon. The last eggs are there."

### Boss banter (before and after each boss fight)

| World | Before | After (defeated) |
| --- | --- | --- |
| 1 | **Sir Rustbucket:** "Halt! I led the raid and I'd do it ag— *squeak*— again!" | "My armour! It's full of sand!" *clanks away* |
| 2 | **Prof. Pith:** "Behold my golem! I'm 80% sure I can steer it." | "It's going the wrong way! Left, you boulder!" |
| 3 | **Barnacle Bess:** "Kraken, fetch!" *tweet* | **Kraken** bubbles happily and takes Ember's side. **Bess:** "Traitorous calamari!" |
| 4 | **Lady Glimmer:** "Such a *pretty* wyrm, frozen forever. Guard!" | The crystal cracks and the Wyrm shakes itself free. "Cousin! Thank you." |
| 5 | **Sgt. Clank:** "Warden, detain that lizard!" | "Who put the batteries in backwards? WHO?" |
| 6 | **Chef Gâteau:** "Ze gummy king will keep ze eggs for me, yes?" | "My soufflé of evil… deflated." |
| 7 | **Count Fogwick:** "Behold the Phantom Lord! Ooooo!" | "Please don't tell anyone it's a bedsheet." |
| 8 | **Admiral Gale:** "Roc! Blow that worm off my sky!" | The Roc sneezes and flies home. "Fine! I'll walk!" |
| 9 | **Pixel Pete:** "You can't beat the Glitch. It's got *lag*." | "Rage quit! I'm rage quitting!" |
| 10 | **Gertrude:** "Too late, dearie. The rocket launches on the hour!" | *The rocket lifts off anyway.* "Well, you're late, aren't you?" |
| 11 | **Baron:** "You! The worm! In my museum? Bah! I am the Hunter King!" | "My mustache! You singed my magnificent mustache!" |

After each boss the **Magpie** pops in: "Nice try, worm! *I've* still got some." *poof.* The exception is world
11 (see the ending).

### Evolution cutscenes

These play after the boss that grants a new stage: the silhouette glows, a short spin, then the new form with its
name and ability card.

- → **Horned Snake**: **Saffra:** "Horns! You're tougher than you look." *Ability: Horn Guard*
- → **Frilled Wyrmling**: **Ember:** "Hsss! Whoa, did that come out of me?" *Ability: Frill Hiss*
- → **Winged Drake**: **Saffra:** "Wings, little one. Only small ones, but they'll carry you over a wall." *Ability: Wing Hop*
- → **Fire Drake**: **Ember:** "*hic* …Fire!" **Saffra:** "Now they'll run." *Ability: Fire Breath*
- → **Elder Dragon**: **Saffra:** "You're nearly as big as me. Go. Bring the last of them home." *Ability: Dragon Roar*
- → **Oasis Guardian**: plays in the ending.

### Level lines

Every level has a short **intro** and **outro**. Each line has a speaker and a portrait, and is one or two lines
long. They sit in `src/story/lines.ts`. They mostly come from Saffra, Ember or the world's villain, with the
Magpie now and then. The intro appears over the countdown and never blocks play for long.

### Ending (after the Hunter King)

1. *The moon museum. Glass cases full of eggs.* **Baron:** "Bah! Fine! Take them! My mustache needs a trim anyway."
2. **Magpie** *(pulling off her hood)*: "You know what? Stealing eggs from a kid isn't a good look. Here's the last one." *She hands over the final egg.*
3. *The whole clutch hatches. Eleven little dragons and their siblings fly home behind Ember.*
4. **The dragons fight back.** *A parade over every world, with the raiders running from the flying clutch. Comic, not cruel.*
5. *The oasis: palms regrow, the pool fills, nests glow.* Ember evolves into the **Oasis Guardian**.
6. **Saffra:** "The Great Clutch is home. And it has a new guardian." **Ember:** "…Can I still eat castles?" **Saffra:** "*Raider* castles. Go on."
7. Credits. "Thanks for playing! Find every golden egg to hatch all eleven allies."

If the player reaches the ending with eggs still missing, Saffra adds: "Some eggs are still out there. The golden
ones hide where the best hunters win."

## 7. Save data

This lives in `Progress.story`, synced with the server like the rest of the save:

```ts
story: {
  seen: string[];    // cutscene ids already watched: 'intro', 'world:3', 'evolve:2', 'ending', ...
  name?: string;     // reserved: rename Ember (not used yet)
}
```

**Eggs, stage and restored worlds are not stored.** They're worked out from `progress.levels`, which the server
already checks, so they can't be faked or fall out of sync. `seen` is cosmetic, and the server takes it through
a small `POST story` route (ids validated against the known list).

## 8. Interfaces the story needs from the other agents

- **Models**: `<Dragon stage={0..6} />` and/or `<Snake stage={0..6} />`, one visual per stage from §3. A still
  portrait export would help too: `renderPortrait(stage)`, or a small canvas in the UI. Until then the story UI
  uses emoji/SVG portraits.
- **Worlds**: a `damage: boolean` / `restored: boolean` (or `damage: 0..1`) prop on the scenery for a world,
  and a menu "home" oasis that takes `restoredCount` (0–11). The story module gives
  `worldRestored(progress, world)` and `restoredCount(progress)`.
- **UI**: a slot in the menu for the **Nest** (egg gallery) button, the egg counter in the HUD and level select,
  and a hook where the level intro runs before the countdown. The story module exports the components.
- **Engine**: `useAbility(state, ability)` and one ability charge per level. This is the only engine change.
