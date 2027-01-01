import { chromium } from '@playwright/test';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const q of ['high', 'low']) {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  await page.addInitScript((q) => localStorage.setItem('hs_settings', JSON.stringify({ quality: q })), q);
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(4000);
  const info = await page.evaluate(() => { const gl = window.__gl; gl.info.autoReset = false; gl.info.reset(); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => { const i = gl.info; r({ calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures, progs: i.programs.length }); gl.info.autoReset = true; }))); });
  const fps = await page.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); }; requestAnimationFrame(f); }));
  console.log(q, JSON.stringify(info), 'fps@640x400', fps);
  await page.close();
}
await browser.close();
