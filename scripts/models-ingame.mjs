// node scripts/models-ingame.mjs <dev-url> <out-prefix>: menu and level 12 for Dragon and Emerald, low quality
import { chromium } from '@playwright/test';
const [url, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all((process.env.SKINS ?? 'x_dragon,classic').split(',').map(async (skin) => {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const levels = {}; for (let i = 1; i <= 11; i++) levels[i] = { stars: 3, best: 100, bestTimeMs: 30000, clears: 1 };
  const prog = { v: 2, coins: 200, owned: ['classic', skin], equipped: { skin, hat: null, trail: null }, levels, stats: { castles: 0, hunted: 0, foes: 0, gems: 0, bossesBeaten: [], bestCombo: 1, flawlessBoss: false, runs: 0, wins: 0, coinsEarned: 0, bestScore: 0 }, achievements: [], daily: { last: '', streak: 0 }, story: { seen: ['intro', 'world:1', 'world:2'] } };
  await page.addInitScript(([p]) => { localStorage.setItem('hs_progress_v2', p); localStorage.setItem('hs_settings', JSON.stringify({ quality: 'low', sfx: false })); }, [JSON.stringify(prog)]);
  await page.goto(url + '?debug');
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${out}-${skin}-menu.png` });
  await page.evaluate(() => window.__hs.start(12));
  await page.waitForFunction(() => window.__hs?.session?.countdown <= 0, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}-${skin}-level12.png` });
  await page.close();
}));
await browser.close();
