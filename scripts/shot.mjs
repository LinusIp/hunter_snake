// Usage: node scripts/shot.mjs <url> <outdir> [actions...]
import { chromium } from '@playwright/test';
const [url = 'http://localhost:4173/', out = 'shots', ...steps] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const vp = process.env.MOBILE ? { width: 390, height: 844 } : process.env.W ? { width: Number(process.env.W), height: Number(process.env.H) } : { width: 960, height: 600 };
const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1, hasTouch: !!process.env.MOBILE });
const logs = [];
if (process.env.Q) await page.addInitScript((q) => localStorage.setItem('hs_settings', JSON.stringify({ quality: q })), process.env.Q);
if (process.env.SEED) await page.addInitScript((p) => localStorage.setItem('hs_progress_v2', p), process.env.SEED);
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto(url);
await page.waitForTimeout(2500);
let n = 0;
const snap = async (name) => page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${name}.png` });
for (const s of steps) {
  const i = s.indexOf('=');
  const cmd = i < 0 ? s : s.slice(0, i);
  const arg = i < 0 ? '' : s.slice(i + 1);
  if (cmd === 'click') await page.getByText(arg, { exact: false }).first().click();
  else if (cmd === 'role') await page.getByRole('button', { name: arg.startsWith('^') ? new RegExp(arg) : arg }).first().click();
  else if (cmd === 'key') await page.keyboard.press(arg);
  else if (cmd === 'wait') await page.waitForTimeout(Number(arg));
  else if (cmd === 'snap') await snap(arg);
  else if (cmd === 'eval') await page.evaluate(arg);
  else if (cmd === 'until') await page.waitForFunction(arg, null, { timeout: 90_000 });
}
console.log(logs.filter((l) => !l.includes('GPU stall')).slice(0, 30).join('\n'));
await browser.close();
