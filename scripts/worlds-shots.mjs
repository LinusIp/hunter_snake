// Screenshots of every world for docs/screenshots/worlds/.
// Usage: node scripts/worlds-shots.mjs [outdir] [levelIds...]   (needs `npx vite preview --port 4173`)
// Env: MOBILE=1 for a phone viewport, Q=low for the low-quality path, MOOD=damage:0.8 | MOOD=restored
import { chromium } from '@playwright/test';
const [out = 'docs/screenshots/worlds', ...ids] = process.argv.slice(2);
const levels = ids.length ? ids.map(Number) : [1, 2, 3, 4, 5, 11, 21, 31, 41, 51, 61, 71, 81, 91, 101];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const vp = process.env.MOBILE ? { width: 390, height: 844 } : { width: 1280, height: 800 };
const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1, hasTouch: !!process.env.MOBILE });
const logs = [];
await page.addInitScript((q) => localStorage.setItem('hs_settings', JSON.stringify({ quality: q, music: false, sound: false })), process.env.Q ?? 'high');
// every level unlocked
await page.addInitScript(() => {
  const levels = {};
  for (let i = 1; i <= 110; i++) levels[String(i)] = { stars: 1, best: 1 };
  const cur = JSON.parse(localStorage.getItem('hs_progress_v2') ?? '{}');
  localStorage.setItem('hs_progress_v2', JSON.stringify({ ...cur, levels }));
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
page.on('console', (m) => m.type() === 'error' && logs.push(`[error] ${m.text()}`));
const mood = process.env.MOOD ?? '';
await page.goto(`http://localhost:4173/?debug${mood ? '&' + mood.replace(':', '=') : ''}`);
await page.waitForFunction(() => !!window.__hs, null, { timeout: 30000 });
for (const id of levels) {
  await page.evaluate((id) => window.__hs.start(id), id);
  await page.waitForTimeout(700);
  await page.evaluate(() => { window.__hs.session?.setPaused(true); });
  await page.addStyleTag({ content: '.z-20{opacity:0!important}' });
  await page.waitForTimeout(Number(process.env.WAIT ?? 2500));
  const tag = process.env.TAG ? '-' + process.env.TAG : '';
  await page.screenshot({ path: `${out}/level${String(id).padStart(3, '0')}${process.env.MOBILE ? '-phone' : ''}${tag}.png` });
}
console.log(logs.slice(0, 20).join('\n'));
await browser.close();
