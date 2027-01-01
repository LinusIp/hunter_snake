// Screenshots of every world for docs/screenshots/worlds/.
// Usage: node scripts/worlds-shots.mjs [outdir] [levelIds...]   (needs `npx vite preview --port 4173`)
// Env: MOBILE=1 for a phone viewport, Q=low for the low-quality path, MOOD=damage:0.8 | MOOD=restored
import { chromium } from '@playwright/test';
const [out = 'docs/screenshots/worlds', ...ids] = process.argv.slice(2);
const levels = ids.length ? ids.map(Number) : [1, 2, 3, 4, 5, 11, 21, 31, 41, 51, 61, 71, 81, 91, 101];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const vp = process.env.MOBILE ? { width: 390, height: 844 } : process.env.W ? { width: Number(process.env.W), height: Number(process.env.H) } : { width: 1280, height: 800 };
const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1, hasTouch: !!process.env.MOBILE });
const logs = [];
await page.addInitScript((q) => localStorage.setItem('hs_settings', JSON.stringify({ quality: q, music: false, sound: false })), process.env.Q ?? 'high');
// every level unlocked (except in MENU mode, which sets its own progress per shot)
if (!process.env.MENU) await page.addInitScript(() => {
  const levels = {};
  for (let i = 1; i <= 110; i++) levels[String(i)] = { stars: 1, best: 1 };
  const cur = JSON.parse(localStorage.getItem('hs_progress_v2') ?? '{}');
  localStorage.setItem('hs_progress_v2', JSON.stringify({ ...cur, levels }));
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
page.on('console', (m) => m.type() === 'error' && logs.push(`[error] ${m.text()}`));
const mood = process.env.MOOD ?? '';
// the story's cutscenes open over the game: mark them all as seen
const SEEN = ['intro', 'ending', ...Array.from({ length: 11 }, (_, i) => `world:${i + 1}`), ...Array.from({ length: 11 }, (_, i) => `hatch:${i + 1}`), ...Array.from({ length: 8 }, (_, i) => `evolve:${i + 1}`)];
await page.addInitScript((seen) => {
  const cur = JSON.parse(localStorage.getItem('hs_progress_v2') ?? '{}');
  localStorage.setItem('hs_progress_v2', JSON.stringify({ ...cur, story: { seen } }));
}, SEEN);
const skipStory = async () => {
  const b = page.getByText('Skip', { exact: true });
  for (let i = 0; i < 6 && (await b.count()); i++) {
    await b.first().click({ timeout: 1500 }).catch(() => undefined);
    await page.waitForTimeout(200);
  }
};
await page.goto(`http://localhost:4173/?debug${mood ? '&' + mood.replace(':', '=') : ''}`);
if (!process.env.MENU) await page.waitForFunction(() => !!window.__hs, null, { timeout: 30000 });
else await page.waitForTimeout(2000);
for (const id of levels) {
  if (process.env.MENU) {
    // the menu shows the first level without stars: star everything before `id`
    await page.evaluate((id) => {
      const levels = {};
      for (let i = 1; i < id; i++) levels[String(i)] = { stars: 1, best: 1 };
      localStorage.setItem('hs_progress_v2', JSON.stringify({ ...JSON.parse(localStorage.getItem('hs_progress_v2') ?? '{}'), levels }));
    }, id);
    await page.evaluate(() => localStorage.setItem('hs_menu_only', '1'));
    await page.reload();
    await page.waitForTimeout(1500);
    await skipStory();
    await page.waitForTimeout(Number(process.env.WAIT ?? 3000));
    await page.addStyleTag({ content: '.z-20{opacity:0!important}' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/menu${String(id).padStart(3, '0')}${process.env.MOBILE ? '-phone' : ''}.png` });
    continue;
  }
  await skipStory();
  await page.evaluate((id) => window.__hs.start(id), id);
  await page.waitForTimeout(700);
  await skipStory();
  await page.evaluate(() => { window.__hs.session?.setPaused(true); });
  await page.addStyleTag({ content: '.z-20{opacity:0!important}' });
  await page.waitForTimeout(Number(process.env.WAIT ?? 2500));
  const tag = process.env.TAG ? '-' + process.env.TAG : '';
  const info = await page.evaluate(async () => {
    const gl = window.__gl;
    if (!gl) return '';
    window.__hs.session?.setPaused(false);
    gl.info.autoReset = false;
    gl.info.reset();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const r = gl.info.render;
    const out = `${r.calls} calls, ${Math.round(r.triangles / 1000)}k tris (2 frames)`;
    gl.info.autoReset = true;
    window.__hs.session?.setPaused(true);
    return out;
  });
  console.log(`level ${id}: ${info}`);
  await page.screenshot({ path: `${out}/level${String(id).padStart(3, '0')}${process.env.MOBILE ? '-phone' : ''}${tag}.png` });
}
console.log(logs.slice(0, 20).join('\n'));
await browser.close();
