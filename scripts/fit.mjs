// Overlays a dragon (or one sculpted part) on its concept at the same framing. Needs a dev server.
//   node scripts/fit.mjs <out.png> [view ...]
// Each row: concept | render | half-and-half blend | silhouettes (grey = both, red = concept only, blue = render only).
// Prints the silhouettes' overlap (IoU). Environment:
//   PORT   the dev server's port (5173)
//   SHEET  the turnaround sheet for the sheet-* and row views (docs/concepts/01-dragon-sheet.webp)
//   Q      extra lab parameters, e.g. skin=x_glacier, or live=1&mouth=1 for a reaction
//   CARD   column,row of the shop card for the sheet-card view
//   ZOOM   x,y,size as fractions of the frame: crops every column to that square, to study a detail
//   SIZE   pixels per picture (500)
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
const [out, ...v] = process.argv.slice(2);
const PORT = process.env.PORT ?? 5173;
// view -> concept file, and the square of it (in its own pixels) that the camera frames
const P = 'docs/concepts/dragon-parts/dragon-';
const SHEET = process.env.SHEET ?? 'docs/concepts/01-dragon-sheet.webp';
const HATCH = 'docs/concepts/11-evo-1-hatchling-sheet.webp';
const CROP = {
  front: [P + 'head-front.png'], side: [P + 'head-side.png'], three: [P + 'head-34.png'], close: ['docs/concepts/01-dragon-sheet.webp', 8, 728, 270], top: [P + 'head-34.png'], back: [P + 'head-34.png'],
  'sheet-front': [SHEET, -111, -23, 514], 'sheet-side': [SHEET, 245, -23, 514], 'sheet-three': [SHEET, 615, -23, 514], row: [SHEET, 0, 100, 1029],
  // Ember's sheet; ember-top and ember-back have no concept (shown beside the front view)
  'ember-front': [HATCH, -34, 15, 400], 'ember-side': [HATCH, 300, 15, 400], 'ember-three': [HATCH, 640, 15, 400], 'ember-row': [HATCH, 130, 180, 700], 'ember-face': [HATCH, 14, 599, 476], 'ember-top': [HATCH, -34, 15, 400], 'ember-back': [HATCH, -34, 15, 400],
  'sheet-phoenix': ['docs/concepts/03-phoenix.webp'],
  // its head alone, at the same angle
  'sheet-phead': ['docs/concepts/03-phoenix.webp', 420, 20, 460],
  // a shop card: CARD=column,row
  'sheet-card': ['docs/concepts/09-shop-screen-v2.webp', ...((c) => [452 + c[0] * 181, 232 + c[1] * 308, 166])((process.env.CARD ?? '0,0').split(',').map(Number))],
};
const views = v.length ? v : ['front', 'side', 'three'];
for (const w of views) rmSync(`${out}.${w}.png`, { force: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(views.map(async (view) => {
  const page = await browser.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: process.env.ZOOM ? Number(process.env.DPR ?? 2) : 1 });
  const seen = new Set();
  const log = (t) => { if (seen.size < 4 && !seen.has(t)) { seen.add(t); console.log(view, t.slice(0, 600)); } };
  page.on('pageerror', (e) => log(e.stack));
  page.on('console', (m) => m.type() === 'error' && log(m.text()));
  try {
    await page.goto(`http://localhost:${PORT}/src/render/models/lab.html?m=fit&view=${view}&${process.env.Q ?? ''}`, { timeout: 20000 });
    await page.waitForFunction(() => window.__ready, null, { timeout: 30000, polling: 200 });
    await page.screenshot({ path: `${out}.${view}.png` });
  } catch (e) { console.log(view, 'failed:', String(e).slice(0, 200)); }
  await page.close();
}));
await browser.close();
process.stdout.write(execFileSync('python3', ['-c', `
import sys, os
import numpy as np
from PIL import Image
out=sys.argv[1]; rows=sys.argv[2:]
N=int(os.environ.get('SIZE','500')); Z=os.environ.get('ZOOM')
o=Image.new('RGB',(4*N,N*len(rows)))
# what belongs to each view on the sheets (sheet pixels: keep these boxes, then drop those)
KEEP={'sheet-front':([(0,0,288,470)],[]),'sheet-side':([(262,0,730,470)],[(672,0,730,412)]),'sheet-three':([(676,0,1024,470)],[(676,412,730,470)]),'row':([(0,472,1024,700)],[]),
  'ember-front':([(0,0,295,405)],[]),'ember-side':([(300,0,690,405)],[]),'ember-three':([(700,0,1024,405)],[]),'ember-row':([(130,400,830,660)],[]),'ember-face':([(15,667,488,1005)],[]),'ember-top':([(0,0,295,405)],[]),'ember-back':([(0,0,295,405)],[])}
def mask(im):
  # the studio backdrop is a pale warm grey: anything darker or more colourful is the model
  a=np.asarray(im.convert('RGB')).astype(float); mx=a.max(2); mn=a.min(2)
  return ((mx-mn)>52)|(mx<120)
for i,r in enumerate(rows):
  view,crop=r.split('='); c=crop.split(',')
  a=Image.open(c[0]).convert('RGB'); bg=a.getpixel((min(a.width-1,20),min(a.height-1,300))) if 'card' not in view else (40,30,60)
  if view in KEEP:
    k,d=KEEP[view]; q=Image.new('RGB',a.size,bg)
    for r in k: q.paste(a.crop(r),r[:2])
    for r in d: q.paste(bg,r)
    a=q
  if len(c)>1:
    x,y,w=map(int,c[1:]); q=Image.new('RGB',(w,w),bg); q.paste(a,(-x,-y)); a=q
  b=Image.open(f'{out}.{view}.png').convert('RGB')
  if Z:
    zx,zy,zs=map(float,Z.split(',')); a=a.crop((int(zx*a.width),int(zy*a.height),int((zx+zs)*a.width),int((zy+zs)*a.height))); b=b.crop((int(zx*b.width),int(zy*b.height),int((zx+zs)*b.width),int((zy+zs)*b.height)))
  a=a.resize((N,N),Image.LANCZOS); b=b.resize((N,N),Image.LANCZOS)
  A=mask(a); B=mask(b); s=np.full((N,N,3),245,np.uint8); s[A&B]=(150,150,150); s[A&~B]=(225,40,40); s[B&~A]=(40,80,225)
  o.paste(a,(0,i*N)); o.paste(b,(N,i*N)); o.paste(Image.blend(a,b,.5),(2*N,i*N)); o.paste(Image.fromarray(s),(3*N,i*N))
  if not Z: print(f'{view}: silhouette overlap {(A&B).sum()/max(1,(A|B).sum()):.3f}')
o.save(out)`, out, ...views.filter((w) => existsSync(`${out}.${w}.png`)).map((w) => `${w}=${CROP[w].join()}`)]));
