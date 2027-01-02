// Shoots any views of the model lab into one picture, for angles that have no concept. Needs a dev server.
//   node scripts/look.mjs <out.png> "m=fit&skin=x_jade&view=chase&go=1" ["..." ...]
// Environment: PORT (5173), SIZE pixels per picture (480), WAIT milliseconds before the shot once loaded (600).
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
const [out, ...qs] = process.argv.slice(2);
const N = Number(process.env.SIZE ?? 480);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const files = await Promise.all(qs.map(async (q, i) => {
  const page = await browser.newPage({ viewport: { width: N, height: N } });
  page.on('pageerror', (e) => console.log(q, e.message.slice(0, 400)));
  page.on('console', (m) => m.type() === 'error' && console.log(q, m.text().slice(0, 600))); // a shader that fails to compile only hides its mesh
  await page.goto(`http://localhost:${process.env.PORT ?? 5173}/src/render/models/lab.html?${q}`);
  if (/m=fit/.test(q)) await page.waitForFunction(() => window.__ready, null, { timeout: 40000, polling: 200 }).catch(() => console.log(q, 'never became ready'));
  await page.waitForTimeout(Number(process.env.WAIT ?? 600));
  await page.screenshot({ path: `${out}.${i}.png` });
  await page.close();
  return `${out}.${i}.png`;
}));
await browser.close();
execFileSync('python3', ['-c', `
import sys, os
from PIL import Image
out=sys.argv[1]; fs=sys.argv[2:]; n=${N}; c=min(4,len(fs)) if len(fs)!=6 else 3
o=Image.new('RGB',(n*c,n*((len(fs)+c-1)//c)))
for i,f in enumerate(fs): o.paste(Image.open(f).convert('RGB'),((i%c)*n,(i//c)*n)); os.remove(f)
o.save(out)
`, out, ...files]);
