// Overlays a sculpted part on its concept crop: node scripts/fit.mjs <out.png> [view ...]   (needs npm run dev)
// Each row: concept | render | half-and-half blend, at the same framing.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
const [out, ...v] = process.argv.slice(2);
// view -> concept file, and the square of it (in its own pixels) that the camera frames
const P = 'docs/concepts/dragon-parts/dragon-';
const SHEET = process.env.SHEET ?? 'docs/concepts/01-dragon-sheet.webp';
const CROP = {
  front: [P + 'head-front.png'], side: [P + 'head-side.png'], three: [P + 'head-34.png'],
  'sheet-front': [SHEET, -111, -23, 514], 'sheet-side': [SHEET, 245, -23, 514], 'sheet-three': [SHEET, 615, -23, 514], row: [SHEET, 0, 100, 1029],
  'sheet-phoenix': ['docs/concepts/03-phoenix.webp'],
  // a shop card: CARD=column,row
  'sheet-card': ['docs/concepts/09-shop-screen-v2.webp', ...((c) => [452 + c[0] * 181, 232 + c[1] * 308, 166])((process.env.CARD ?? '0,0').split(',').map(Number))],
};
const views = v.length ? v : ['front', 'side', 'three'];
// node scripts/fit.mjs out.png ... with SHEET=docs/concepts/12-... Q=skin=x_glacier for the other sheet
for (const w of views) rmSync(`${out}.${w}.png`, { force: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(views.map(async (view) => {
  const t0 = Date.now();
  const page = await browser.newPage({ viewport: { width: 560, height: 560 } });
  const seen = new Set();
  const log = (t) => { if (seen.size < 4 && !seen.has(t)) { seen.add(t); console.log(view, t.slice(0, 600)); } };
  page.on('pageerror', (e) => log(e.stack));
  page.on('console', (m) => m.type() === 'error' && log(m.text()));
  await page.goto(`http://localhost:5173/src/render/models/lab.html?m=fit&view=${view}&${process.env.Q ?? ''}`, { timeout: 15000 });
  try {
    await page.waitForFunction(() => window.__ready, null, { timeout: 18000, polling: 200 });
    await page.screenshot({ path: `${out}.${view}.png` });
  } catch { console.log(view, 'not ready in time'); }
  console.log(view, Date.now() - t0, 'ms');
  await page.close();
}));
await browser.close();
execFileSync('python3', ['-c', `
import sys
from PIL import Image
out=sys.argv[1]; rows=sys.argv[2:]
o=Image.new('RGB',(1500,500*len(rows)))
for i,r in enumerate(rows):
  view,crop=r.split('='); c=crop.split(',')
  a=Image.open(c[0]).convert('RGB')
  if len(c)>1: x,y,w=map(int,c[1:]); a=a.crop((x,y,x+w,y+w))
  a=a.resize((500,500)); b=Image.open(f'{out}.{view}.png').convert('RGB').resize((500,500))
  o.paste(a,(0,i*500)); o.paste(b,(500,i*500)); o.paste(Image.blend(a,b,.5),(1000,i*500))
o.save(out)`, out, ...views.filter((w) => existsSync(`${out}.${w}.png`)).map((w) => `${w}=${CROP[w].join()}`)]);
