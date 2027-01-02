// What the player sees with the chase camera, looking all four ways, for reviewing worlds.
// Usage: node scripts/chase-shots.mjs <outdir> [levelIds...]   (needs `npx vite preview --port 4173`)
// Env: MOBILE=1 phone viewport, Q=low, MOOD=damage:0.5, DIRS=UP,RIGHT,DOWN,LEFT, AT=x,z (head position, default 0,0)
// REAL=1 uses the game's own camera (needed for fog levels), FOES="x,z;x,z" puts the enemies there
// The camera is posed here (the same sums as src/render/chase.ts), so shots are repeatable.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const [out = 'shots', ...ids] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const phone = !!process.env.MOBILE;
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, hasTouch: phone });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errors.push(m.text()));
await page.addInitScript((q) => {
  const levels = {};
  for (let i = 1; i <= 110; i++) levels[i] = { stars: 1, best: 1 };
  const seen = ['intro', 'ending', ...Array.from({ length: 11 }, (_, i) => [`world:${i + 1}`, `hatch:${i + 1}`, `evolve:${i + 1}`]).flat()];
  localStorage.setItem('hs_settings', JSON.stringify({ quality: q, music: false, sound: false }));
  localStorage.setItem('hs_progress_v2', JSON.stringify({ levels, story: { seen } }));
}, process.env.Q ?? (phone ? 'low' : 'high'));
// every renderer that announces itself gets the posed camera; only the full-width game canvas uses it
await page.addInitScript(() => {
  let cur;
  const patch = (gl) => {
    if (!gl || gl.__posed) return;
    gl.__posed = true;
    const render = gl.render.bind(gl);
    gl.render = (s, c) => {
      const p = window.__pose;
      const main = p && c.isPerspectiveCamera && s.children.length > 4 && gl.domElement.clientWidth > innerWidth * 0.9;
      if (main) {
        // the same sums as src/render/chase.ts
        const [fov, dist, h, far] = innerWidth < innerHeight * 0.9 ? [74, 5.2, 3.5, 3.4] : [60, 4.7, 2.8, 4];
        const cap = (v) => Math.max(-9.2, Math.min(9.2, v));
        const x = cap(p.x - p.dx * dist);
        const z = cap(p.z - p.dz * dist);
        const short = Math.max(0, dist - Math.hypot(x - p.x, z - p.z));
        const ahead = far * (1 - 0.48 * (short / dist));
        c.fov = fov;
        c.position.set(x, h + short * 0.5, z);
        c.lookAt(p.x + p.dx * ahead, -0.3, p.z + p.dz * ahead);
        c.updateProjectionMatrix();
        c.updateMatrixWorld(true);
      }
      render(s, c);
      if (main) window.__stat = `${gl.info.render.calls} calls ${Math.round(gl.info.render.triangles / 1000)}k tris`;
    };
  };
  Object.defineProperty(window, '__gl', { get: () => cur, set: (v) => { cur = v; patch(v); } });
});
const mood = process.env.MOOD ? '&' + process.env.MOOD.replace(':', '=') : '';
await page.goto(`http://localhost:${process.env.PORT ?? 4173}/?debug${mood}`);
await page.waitForFunction(() => !!window.__hs && !!window.__gl && !!window.__scene, null, { timeout: 60000 });
const foes = (process.env.FOES ?? '').split(';').filter(Boolean).map((f) => f.split(',').map(Number));
const at = (process.env.AT ?? '0,0').split(',').map(Number);
if (process.env.REAL) await page.evaluate(() => { window.__real = true; });
for (const id of (ids.length ? ids : ['1']).map(Number)) {
  await page.evaluate((id) => window.__hs.start(id), id);
  await page.waitForTimeout(900);
  // skip the countdown: the camera flies in behind the snake by itself
  if (process.env.REAL) await page.evaluate(() => { window.__hs.session.countdown = 1; });
  await page.addStyleTag({ content: '#root > div > div:not(:first-child){opacity:0!important} .z-20,.z-30,.z-40,.z-50{opacity:0!important}' });
  for (const dir of (process.env.DIRS ?? 'UP,RIGHT,DOWN,LEFT').split(',')) {
    await page.evaluate(({ dir, at, foes }) => {
      const [dx, dz] = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] }[dir];
      const ses = window.__hs.session;
      ses.setPaused(true);
      const st = ses.state;
      const seg = st.snake.map((_, i) => ({ x: at[0] - dx * i, z: at[1] - dz * i }));
      st.snake = seg;
      st.prevSnake = seg.map((s) => ({ ...s }));
      st.dir = dir;
      foes.forEach((f, i) => { const e = st.enemies[i]; if (e) { e.pos = { x: f[0], z: f[1] }; e.prev = { ...e.pos }; } });
      if (!window.__real) window.__pose = { dx, dz, x: at[0], z: at[1] };
    }, { dir, at, foes });
    await page.waitForTimeout(Number(process.env.WAIT ?? 1200));
    const tris = await page.evaluate(() => window.__stat);
    console.log(id, dir, tris);
    await page.screenshot({ path: `${out}/${String(id).padStart(3, '0')}-${dir.toLowerCase()}${phone ? '-phone' : ''}.png` });
  }
}
if (errors.length) console.log('ERRORS\n' + [...new Set(errors)].slice(0, 8).join('\n'));
await browser.close();
