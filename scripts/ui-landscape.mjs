// Menu and play at a phone held sideways (844x390) and upright (390x844). Usage: node scripts/ui-landscape.mjs <outdir>
import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const out = process.argv[2];
for (const [w, h, tag] of (process.env.SIZES ? JSON.parse(process.env.SIZES) : [[844, 390, 'land'], [390, 844, 'port']])) {
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true });
  await p.addInitScript(() => { const lv = {}; for (let i = 1; i <= 17; i++) lv[i] = { stars: 2, best: 900 }; localStorage.setItem('hs_progress_v2', JSON.stringify({ v: 2, coins: 900, owned: ['classic'], equipped: { skin: 'classic', hat: null, trail: null }, levels: lv, stats: { castles: 0, hunted: 0, foes: 0, gems: 0, bossesBeaten: [10], bestCombo: 1, flawlessBoss: false, runs: 0, wins: 0, coinsEarned: 0, bestScore: 0 }, achievements: [], daily: { last: '', streak: 0 }, story: { seen: ['intro', 'w1', 'w2', 'w3', 'stage1', 'stage2'] } })); localStorage.setItem('hs_settings', JSON.stringify({ quality: 'low', dpad: false })); });
  await p.goto('http://localhost:4173/?debug&menu'); await p.waitForTimeout(3000);
  await p.screenshot({ path: `${out}/${tag}-menu.png` });
  await p.evaluate(() => window.__hs.start(8)); await p.waitForTimeout(1500);
  for (let k = 0; k < 4; k++) { const go = p.getByRole('button', { name: /Let's go|^Skip/ }).first(); if (await go.isVisible().catch(() => false)) { await go.click().catch(() => 0); await p.waitForTimeout(800); } }
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/${tag}-play.png` });
  await p.close();
}
await b.close();
