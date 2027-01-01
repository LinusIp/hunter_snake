// Screenshots of every UI screen at phone (390x844) and desktop (1440x900) sizes.
// Usage: npm run build && npx vite preview --port 4173 &  then  node scripts/ui-shots.mjs [outdir] [only]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'docs/screenshots/ui';
const only = process.argv[3];
const URL = process.env.URL ?? 'http://localhost:4173/';
mkdirSync(out, { recursive: true });

// a player partway through: world 1 done, two levels into world 2, some cosmetics
const levels = {};
for (let i = 1; i <= 12; i++) levels[i] = { stars: i <= 10 ? 3 : i === 12 ? 1 : 2, best: 800 + i * 120, bestTimeMs: 60000, clears: 1, feat: i <= 10 || i === 11 };
const progress = {
  v: 2, coins: 2450, owned: ['classic', 'emerald', 'moss'], equipped: { skin: 'classic', hat: null, trail: null }, levels,
  stats: { castles: 140, hunted: 12, foes: 3, gems: 20, bossesBeaten: [10], bestCombo: 4, flawlessBoss: false, runs: 20, wins: 12, coinsEarned: 2000, bestScore: 3200 },
  achievements: ['first', 'realm1', 'world1', 'star3', 'combo3', 'castles100'], daily: { last: '', streak: 2 },
  habit: {
    tz: 0, day: new Date().toISOString().slice(0, 10), rerolled: false, fullDays: 2, shards: 2, shields: 1, challengeWins: 0,
    quests: [{ id: 'castles10', n: 6, done: false }, { id: 'combo3', n: 1, done: true }, { id: 'fresh1', n: 0, done: false }],
    challenge: { day: '', best: 0, stars: 0 },
    nest: { warming: null, hatched: [], found: [], companion: 0 },
    event: { week: Math.floor((Math.floor(Date.now() / 86_400_000) - 4) / 7), points: 6 },
  },
};

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function run(kind) {
  const phone = kind === 'phone';
  const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: 1, hasTouch: phone });
  await page.addInitScript((p) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('hs_progress_v2', p); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(progress));
  page.on('pageerror', (e) => console.log(`[${kind}] pageerror ${e.message}`));
  const shot = async (name) => {
    if (only && !name.includes(only)) return;
    await page.screenshot({ path: `${out}/${kind}-${name}.png` });
  };
  const btn = (name) => page.getByRole('button', { name }).first();
  const home = async () => { await page.goto(URL + '?debug&menu'); await page.waitForTimeout(2500); };

  await page.goto(URL + '?debug');
  await page.waitForTimeout(3000);
  await shot('01-title');
  await page.getByRole('button', { name: /Tap to play/ }).click();
  await page.waitForTimeout(1200);
  await shot('02-menu');

  if (!process.env.SKIP_PLAY) {
  await btn(/^Play$/).click();
  await page.waitForTimeout(1500);
  await shot('03-levels');
  if (phone) {
    await btn(/^Level 2-3/).click();
    await page.waitForTimeout(700);
    await shot('04-prelevel');
    await btn(/^Start level$/).click();
  } else {
    await btn(/^Level 2-3/).click();
    await page.waitForTimeout(500);
    await shot('04-prelevel');
    await btn(/^Start level$/).click();
  }
  // the story may play first: skip scenes and close the world card
  for (let k = 0; k < 4; k++) {
    await page.waitForTimeout(700);
    const go = page.getByRole('button', { name: /Let's go|^Skip/ }).first();
    if (await go.isVisible().catch(() => false)) await go.click().catch(() => undefined);
    else break;
  }
  await page.waitForTimeout(600);
  await shot('05-countdown');
  await page.waitForTimeout(2600);
  await shot('06-hud');
  await btn(/^Pause$/).click();
  await page.waitForTimeout(600);
  await shot('07-pause');
  await page.evaluate(() => {
    const s = window.__hs.session;
    s.onEnd({ levelId: s.level.id, won: true, score: 2480, timeMs: 61200, stars: 3, castles: 8, hunted: 0, foes: 0, gems: 0, hitsTaken: 0, maxCombo: 4, steps: 300 }, '');
  });
  await page.waitForTimeout(2600);
  await shot('08-result-win');
  await page.evaluate(() => {
    const s = window.__hs.session;
    s.onEnd({ levelId: s.level.id, won: false, score: 640, timeMs: 30100, stars: 0, castles: 2, hunted: 0, foes: 0, gems: 0, hitsTaken: 3, maxCombo: 1, steps: 100 }, 'A knight got you.');
  });
  await page.waitForTimeout(1200);
  await shot('09-result-lose');
  }


  await home();
  await btn(/^Shop$/).click();
  await page.waitForTimeout(3500);
  await shot('10-market-deals');
  await page.getByRole('tab', { name: /Skins/ }).click();
  await page.waitForTimeout(3500);
  await shot('11-market-skins');
  await page.getByRole('tab', { name: /Bundles/ }).click();
  await page.waitForTimeout(2500);
  await shot('12-market-bundles');

  await home();
  await btn(/^Ranks$/).click();
  await page.waitForTimeout(2500);
  await shot('13-leaderboard');

  await home();
  await btn(/^Trophies$/).click();
  await page.waitForTimeout(1200);
  await shot('14-trophies');

  await home();
  await btn(/^Profile and settings/).click();
  await page.waitForTimeout(1200);
  await shot('15-profile');

  await home();
  await btn(/^Daily reward/).click();
  await page.waitForTimeout(900);
  await shot('16-today');
  await page.getByRole('region', { name: /^This week/ }).scrollIntoViewIfNeeded().catch(() => undefined);
  await page.waitForTimeout(500);
  await shot('16b-today-event');
  await btn(/^Board$/).click();
  await page.waitForTimeout(1500);
  await shot('17-leaderboard-daily');

  await home();
  await btn(/^Daily challenge/).click();
  for (let k = 0; k < 4; k++) {
    await page.waitForTimeout(700);
    const go = page.getByRole('button', { name: /Let's go|^Skip/ }).first();
    if (await go.isVisible().catch(() => false)) await go.click().catch(() => undefined);
    else break;
  }
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const s = window.__hs.session;
    s.onEnd({ levelId: s.level.id, won: true, score: 3120, timeMs: 58300, stars: 2, castles: 11, hunted: 0, foes: 0, gems: 0, hitsTaken: 1, maxCombo: 3, steps: 300 }, '');
  });
  await page.waitForTimeout(3200);
  await shot('18-result-challenge');
  await page.close();
}

for (const k of process.env.ONLY_KIND ? [process.env.ONLY_KIND] : ['phone', 'desktop']) {
  try { await run(k); } catch (e) { console.log(`[${k}] failed: ${e.message.split('\n').slice(0,6).join(' | ')}`); }
}
await browser.close();
