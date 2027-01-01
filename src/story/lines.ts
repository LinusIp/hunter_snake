/**
 * A short intro and outro for every level: one line each, with a speaker. Boss levels (index 10) use the boss
 * banter in data.ts instead; their entries here are null.
 */
import type { Line, SpeakerId } from './data.ts';

type L = [SpeakerId, string];
type Pair = [L, L] | null;

// One array per world, ten entries each (levels 1-10).
const W: Pair[][] = [
  // 1 · The Oasis Realms: Sir Rustbucket's camps
  [
    [['saffra', 'Those towers are raider camps. Gobble one and it falls flat!'], ['ember', 'Crunchy! Five camps down.']],
    [['ember', 'It\'s so dark… are those torches?'], ['saffra', 'Good. Raiders hate the dark more than you do.']],
    [['rustbucket', 'Sand in my boots, sand in my helmet… find that worm!'], ['ember', 'The cart tracks go north. Across the tundra!']],
    [['saffra', 'Cold slows the raiders down. It shouldn\'t slow you.'], ['ember', 'Brrr. Twelve camps! I\'m getting bigger.']],
    [['rustbucket', 'Guard the egg cart! Guard it with your— is that a snake?!'], ['ember', 'Got an egg! Hang on, little one, you\'re safe now.']],
    [['saffra', 'Those farmers were tricked. Give them a fright and they\'ll run home.'], ['ember', 'Boo! …They really do run fast.']],
    [['rustbucket', 'Build walls! Worms can\'t climb walls!'], ['ember', 'I don\'t need to climb. I just go around.']],
    [['magpie', 'Oh, you\'re following me? Adorable.'], ['ember', 'She\'s fast… but I\'m faster every day.']],
    [['rustbucket', 'Hide in the ice halls, men! It\'s… squeaky in here.'], ['saffra', 'The Captain is at the volcano. Be brave.']],
    null,
  ],
  // 2 · Emerald Jungle: Professor Pith
  [
    [['saffra', 'The cart tracks vanish into the vines. Stay sharp.'], ['ember', 'Those horns are handy for pushing leaves.']],
    [['pith', 'Fascinating! A horned snake! I must write this down.'], ['ember', 'Write down: "the snake ate my camp."']],
    [['ember', 'Raiders in the old ruins. I can hear them whispering.'], ['saffra', 'Ruins make good hiding spots. Not good enough.']],
    [['pith', 'Those farmers are my research assistants! Hands off!'], ['ember', 'Your "assistants" just ran into a monkey.']],
    [['saffra', 'An egg is in the serpent shrine. How fitting.'], ['ember', 'Egg number… a lot! Going home soon, little one.']],
    [['pith', 'Release the tracker! It has my very best nose.'], ['ember', 'Lost him in the pillars. Too slow!']],
    [['saffra', 'A maze in the treetops. Keep moving and keep calm.'], ['ember', 'Calm. Very calm. …Okay, that was scary.']],
    [['pith', 'The Lost Idol is MINE. So are those eggs.'], ['ember', 'A golden egg! The best hunters find those.']],
    [['ember', 'Roots everywhere. It\'s like a giant\'s hair.'], ['saffra', 'Something big is stomping ahead. Rest your horns.']],
    null,
  ],
  // 3 · Sunken Reef: Captain Barnacle Bess
  [
    [['saffra', 'Whirlpools link up in pairs. Dive in one, pop out the other!'], ['ember', 'Wheee! Again!']],
    [['bess', 'Arr! A snake in me reef? Batten the hatches!'], ['ember', 'Your hatches taste like seaweed.']],
    [['bess', 'Pearl divers, grab the eggs and swim for it!'], ['ember', 'Everyone swam home. Good.']],
    [['ember', 'I can hold my breath a long time. Right? Right?'], ['saffra', 'Dragons are excellent swimmers. Mostly.']],
    [['saffra', 'Bess hid an egg in the sunken ship.'], ['ember', 'Found it! Covered in barnacles, but fine.']],
    [['bess', 'Two currents, one worm. Ye\'ll be dizzy in no time!'], ['ember', 'Not dizzy. …Maybe a little.']],
    [['magpie', 'Anemones sting, you know. Just saying.'], ['ember', 'Not as much as losing your eggs, Magpie!']],
    [['bess', 'Set the sharks on it! Er, the chasers. Same thing.'], ['ember', 'A golden egg, shining in the sand!']],
    [['saffra', 'The abyss is deep. The Kraken waits at the bottom.'], ['ember', 'I\'m not scared. …Is it big?']],
    null,
  ],
  // 4 · Crystal Caverns: Lady Glimmer
  [
    [['saffra', 'On ice you slide and can\'t turn. Plan your path, then gather the gems.'], ['ember', 'Sliiide. I love ice.']],
    [['glimmer', 'Darling, those gems are MINE. Everything sparkly is mine.'], ['ember', 'Not everything. Not the eggs.']],
    [['ember', 'My frill pops out when I\'m cross. Like now!'], ['saffra', 'A good hiss is worth a hundred bites.']],
    [['glimmer', 'Guard the shard garden! Mind the flowers!'], ['ember', 'I minded them. I ate the camps instead.']],
    [['saffra', 'An egg is frozen in the mirror rink. Careful.'], ['ember', 'Thawed and safe! Hello, little one.']],
    [['glimmer', 'A tracker in my geode? How rustic.'], ['ember', 'Every gem collected. Your grotto is empty!']],
    [['glimmer', 'Farmers! Slide away from that lizard!'], ['ember', 'They slid. Right out of the cave.']],
    [['saffra', 'The amethyst deep hides a golden egg.'], ['ember', 'Purple rocks, gold egg. Got it!']],
    [['glimmer', 'My frozen heart will never melt, darling!'], ['saffra', 'Something cold and crystal is waiting. It may be one of us.']],
    null,
  ],
  // 5 · Metro City: Sergeant Clank
  [
    [['clank', 'Night shift, eyes open! Walk your beats!'], ['ember', 'Guards walk the same path every time. I noticed.']],
    [['saffra', 'Rush hour. Lots of feet, lots of places to slip through.'], ['ember', 'Slippy slithery. Nobody saw a thing.']],
    [['clank', 'No parties in my city! Especially not snake parties!'], ['ember', 'That was a pretty good party, though.']],
    [['clank', 'Hold the line! Don\'t let it out of the square!'], ['ember', 'Still here! Still wriggling!']],
    [['saffra', 'An egg cart is parked in the back alleys.'], ['ember', 'Egg rescued! The cart\'s all mine now.']],
    [['ember', 'It smells like old sandwiches down here.'], ['clank', 'The subway is CLOSED to reptiles!']],
    [['clank', 'Curfew! Everybody indoors, especially you, worm!'], ['ember', 'I\'m not a worm. I\'m a WYRMLING.']],
    [['saffra', 'A golden egg on the rooftops. Go high.'], ['ember', 'Best view in the city, and a golden egg!']],
    [['clank', 'LOCKDOWN! Nobody leaves! Including me, apparently.'], ['saffra', 'The Warden is next. Be quick, be clever.']],
    null,
  ],
  // 6 · Candy Kingdom: Chef Gâteau
  [
    [['gateau', 'Welcome to my kitchen! Please wipe your… tail.'], ['ember', 'Power-ups! These help a lot.']],
    [['saffra', 'Shields block one hit. Treat them like gold.'], ['ember', 'Gumdrops are chewy. Camps are crunchier.']],
    [['gateau', 'Taffy! Stretch and pull! Keep ze worm busy!'], ['ember', 'Magnets! Everything comes to me!']],
    [['saffra', 'Slow-mo makes the raiders move like caramel.'], ['ember', 'They were SO slow. It was funny.']],
    [['gateau', 'Ze egg for ze meringue is in ze fort! Guard it!'], ['ember', 'No meringue today, Chef. Egg\'s mine.']],
    [['ember', 'My wings are small, but I can hop!'], ['saffra', 'Hop over one wall when you really need to.']],
    [['gateau', 'Jelly traps everywhere! Ze farmers will wobble!'], ['ember', 'Wobbly farmers, all gone home.']],
    [['saffra', 'A golden egg in the frosting fort.'], ['ember', 'Frosting on the egg. Tasty… no! Not tasty!']],
    [['gateau', 'Ze carnival of combos! Nobody can eat that many!'], ['ember', 'I can. I did.']],
    null,
  ],
  // 7 · Haunted Hollow: Count Fogwick
  [
    [['saffra', 'Keys open the vault gates. The gems wait inside.'], ['ember', 'Creak creak. Spooky, but fine.']],
    [['fogwick', 'Ghosts! Real ghosts! Definitely not on strings!'], ['ember', 'That ghost has shoes.']],
    [['saffra', 'The fog lets you see only close by. Trust your nose.'], ['ember', 'My lantern\'s my belly. It\'s getting warm.']],
    [['fogwick', 'The crypt keys are cursed! Probably!'], ['ember', 'They were just keys. Dusty keys.']],
    [['magpie', 'Boo. Did I scare you?'], ['ember', 'No. I got the egg though!']],
    [['fogwick', 'A maze of bones! Very old! Very real!'], ['ember', 'Cardboard. These are cardboard bones.']],
    [['saffra', 'Two vaults, lots of fog. Take your time.'], ['ember', 'Both vaults open. Nothing scary in there.']],
    [['fogwick', 'The wailing woods will… wail at you!'], ['ember', 'A golden egg, glowing in the dark!']],
    [['fogwick', 'Tonight, the Phantom Lord rises!'], ['saffra', 'Steady, Ember. Something inside you is warming up.']],
    null,
  ],
  // 8 · Sky Islands: Admiral Gale
  [
    [['saffra', 'Wind arrows push you along. Don\'t fall off the edge!'], ['ember', 'Whoooosh! I have fire AND wind!']],
    [['gale', 'All hands! A dragon is loose in the clouds!'], ['ember', 'A DRAGON! She called me a dragon!']],
    [['ember', 'It\'s windy. My wings are flapping on their own.'], ['saffra', 'Lean into it. You\'ll learn.']],
    [['gale', 'Farmers, harvest the eggs and fly!'], ['ember', 'Those farmers fly home in a hurry.']],
    [['saffra', 'The egg is on the Admiral\'s fastest airship.'], ['ember', 'Caught it! The egg, not the ship.']],
    [['gale', 'A rainbow bridge? Cut it! …Can you cut a rainbow?'], ['ember', 'Nope. I just crossed it.']],
    [['gale', 'Storm rings! Nobody gets through the storm rings!'], ['ember', 'I\'m a little dizzy, but through!']],
    [['saffra', 'A golden egg at the sky harbor.'], ['ember', 'Golden egg, above the clouds!']],
    [['gale', 'The eye of the storm is calm. YOU will not be.'], ['saffra', 'The Roc is huge, but it\'s only a big grumpy bird.']],
    null,
  ],
  // 9 · Neon Grid: Pixel Pete
  [
    [['saffra', 'Lasers hurt while they\'re lit. Cross when they blink off.'], ['ember', 'Blink, slither, blink. Easy.']],
    [['pete', 'I\'ve got a timer on this level. Good luck, noob.'], ['ember', 'Under time. Who\'s the noob now?']],
    [['pete', 'Scanlines! Very retro! Very deadly!'], ['ember', 'Very slow. I went between them.']],
    [['pete', 'The eggs are encrypted. Like, super encrypted.'], ['ember', 'Gems in, lasers off, heist done.']],
    [['saffra', 'Pete keeps an egg behind the firewall.'], ['ember', 'Burned through! My fire, his wall.']],
    [['pete', 'Overclocking! Everything goes FAST now!'], ['ember', 'Fast is fun. Fast is my thing.']],
    [['pete', 'Packet storm! Your data is mine!'], ['ember', 'I don\'t have data. I have teeth.']],
    [['saffra', 'A golden egg glitches in and out of Glitch City.'], ['ember', 'Caught it between two glitches!']],
    [['pete', 'The mainframe is the heart of my empire!'], ['saffra', 'One more door, and then the Glitch itself.']],
    null,
  ],
  // 10 · Clockwork Citadel: Gertrude Gearsworth
  [
    [['saffra', 'The gears carry you. Ride them, don\'t fight them.'], ['ember', 'Tick… got it.']],
    [['gertrude', 'The walls close in, dearie. Tock, tock.'], ['ember', 'Tock! I\'m out.']],
    [['gertrude', 'My escapement is precise to the second.'], ['ember', 'I was precise to the camp.']],
    [['ember', 'Swing, swing… that pendulum is dizzy-making.'], ['saffra', 'The farmers are dizzy too. Good.']],
    [['gertrude', 'The mainspring powers the rocket. Keep away!'], ['ember', 'An egg was wedged in the spring! Safe now.']],
    [['gertrude', 'Trackers in the cog rooms. You\'ll never find the door.'], ['ember', 'Found three doors. Picked the best one.']],
    [['saffra', 'The gear train runs to the launch pad.'], ['ember', 'I can hear a countdown. Hurry!']],
    [['gertrude', 'The tourbillon spins forever, just like you will!'], ['ember', 'Golden egg! Don\'t spin, little one.']],
    [['gertrude', 'My grand complication! My masterpiece!'], ['saffra', 'Your wings are big now, Ember. Almost a true dragon.']],
    null,
  ],
  // 11 · Lunar Base: the Baron
  [
    [['baron', 'WHO let a dragon onto my moon?!'], ['ember', 'Low gravity. My tail keeps floating.']],
    [['saffra', 'Craters are pits. Don\'t fall in; it\'s a long way to the bottom.'], ['ember', 'Crater hopping is my new favourite thing.']],
    [['baron', 'Rovers! Patrol! Protect my magnificent collection!'], ['ember', 'Those rovers need a new driver.']],
    [['magpie', 'The dark side\'s awfully dark, worm.'], ['ember', 'I glow now. I\'m never in the dark.']],
    [['baron', 'The airlock holds the rarest egg of all!'], ['ember', 'Rarest egg: rescued!']],
    [['saffra', 'Ice and whirlpools, up here too. You\'ve seen it all before.'], ['ember', 'Everything I learned. All at once!']],
    [['baron', 'The reactor powers my museum! Don\'t touch it!'], ['ember', 'Didn\'t touch it. Ate around it.']],
    [['magpie', 'Round and round… you\'re making me dizzy.'], ['ember', 'A golden egg, orbiting the moon!']],
    [['baron', 'The eclipse! Now you can\'t see me! Ha!'], ['saffra', 'This is it, Ember. The Baron is waiting.']],
    null,
  ],
];

export interface LevelLines { intro: Line[]; outro: Line[] }

const toLine = ([who, text]: L): Line => ({ who, text });

/** Intro and outro lines for a level (global id 1..110). */
export function levelLines(levelId: number, boss?: { intro: Line[]; outro: Line[] }): LevelLines {
  const w = Math.floor((levelId - 1) / 10);
  const i = (levelId - 1) % 10;
  const pair = W[w]?.[i];
  if (pair) return { intro: [toLine(pair[0])], outro: [toLine(pair[1])] };
  return { intro: boss?.intro ?? [], outro: boss?.outro ?? [] };
}

export const _raw = W;
