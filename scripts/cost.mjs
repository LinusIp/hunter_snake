// Counts what a dragon costs to draw on the board: triangles and draw calls, in the picture and in its shadow map.
//   PORT=5173 node scripts/cost.mjs [skin ...]
import { chromium } from '@playwright/test';
const skins = process.argv.slice(2);
if (!skins.length) skins.push('x_dragon', 'x_glacier', 'x_phoenix', 'x_shadow', 'x_sakura', 'x_jade');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const skin of skins) for (const low of [0, 1]) {
  const page = await browser.newPage({ viewport: { width: 64, height: 64 } });
  await page.addInitScript(() => {
    // one frame's draws, by the program's kind: only the shadow pass draws with depth alone
    const P = WebGL2RenderingContext.prototype;
    const now = { calls: 0, tris: 0, shadowCalls: 0, shadowTris: 0 };
    let shadow = false;
    const bind = P.bindFramebuffer;
    P.bindFramebuffer = function (t, f) { shadow = !!f; return bind.call(this, t, f); };
    const count = (mode, n, times) => { if (mode !== 4) { now[shadow ? 'shadowCalls' : 'calls']++; return; } now[shadow ? 'shadowCalls' : 'calls']++; now[shadow ? 'shadowTris' : 'tris'] += (n / 3) * times; };
    for (const [k, at, times] of [['drawElements', 1], ['drawArrays', 2], ['drawElementsInstanced', 1, 4], ['drawArraysInstanced', 2, 3]]) {
      const own = P[k];
      P[k] = function (...a) { count(a[0], a[at], times ? a[times] : 1); return own.apply(this, a); };
    }
    const raf = window.requestAnimationFrame.bind(window);
    window.__cost = null;
    window.requestAnimationFrame = (f) => raf((t) => { f(t); window.__cost = { ...now }; for (const k in now) now[k] = 0; });
  });
  const at = (n) => `http://localhost:${process.env.PORT ?? 5173}/src/render/models/lab.html?m=fit&skin=${skin}&view=board-back&go=1&live=1&low=${low}&n=${n}`;
  await page.goto(at(8));
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000, polling: 200 });
  await page.waitForTimeout(700);
  // a settled frame: the same as the one before (the first ones also paint the sky's light)
  let c = null;
  for (let was = ''; !c || !c.calls || JSON.stringify(c) !== was; await page.waitForTimeout(250)) { was = JSON.stringify(c); c = await page.evaluate(() => window.__cost); }
  // the lab's floor is one call of two triangles
  console.log(`${skin.padEnd(10)} ${low ? 'low ' : 'high'}  picture ${c.calls - 1} calls, ${Math.round(c.tris - 2)} triangles   shadow ${c.shadowCalls} calls, ${Math.round(c.shadowTris)} triangles`);
  await page.close();
}
await browser.close();
