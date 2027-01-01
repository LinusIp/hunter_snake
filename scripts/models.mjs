// Renders the model lab views and puts each one next to its concept art.
// Usage: node scripts/models.mjs [outdir] [name=query ...]   (needs `npm run dev` on :5173)
// With no views given it renders the standard set into docs/screenshots/models.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';

const [out = 'docs/screenshots/models', ...args] = process.argv.slice(2);
const BASE = process.env.LAB ?? 'http://localhost:5173/src/render/models/lab.html';
const STANDARD = [
  ['dragon-side', 'm=dragon&view=side&n=14', '01-dragon-sheet'],
  ['dragon-three', 'm=dragon&view=three&n=9', '01-dragon-sheet'],
  ['dragon-front', 'm=dragon&view=front&n=5', '01-dragon-sheet'],
  ['dragon-hunt', 'm=dragon&view=three&n=9&mouth=1&rage=1', '01-dragon-sheet'],
  ['dragon-breath', 'm=dragon&view=three&n=9&eat=1&eatAt=0', '01-dragon-sheet'],
  ['lime-three', 'm=lime&view=three&n=7', '02-overall-style'],
  ['phoenix-three', 'm=phoenix&view=three&n=12', '03-phoenix'],
  ['phoenix-front', 'm=phoenix&view=front&n=5', '03-phoenix'],
  ['mech-three', 'm=mech&view=three&n=12', '04-mech-serpent'],
  ['mech-faces', 'm=mech&view=front&n=4&eat=1', '04-mech-serpent'],
  ['people', 'm=people', '07-villagers-knights'],
  ['people-flee', 'm=people&act=flee', '07-villagers-knights'],
  ['apple', 'm=apple', '02-overall-style'],
  ['evolution', 'm=evo', '01-dragon-sheet'],
  ['shop-1', 'm=shop&skins=x_dragon,x_glacier,x_shadow', '09-shop-screen-v2'],
  ['shop-2', 'm=shop&skins=x_phoenix,x_sakura,x_jade', '09-shop-screen-v2'],
];
// The sculpted (Tripo) dragon parts next to the crops they were made from: node scripts/models.mjs <out> glb
const GLB = [
  ['head-front', 'm=glb&skin=x_dragon&part=head&view=front', 'dragon-parts/dragon-head-front'],
  ['head-side', 'm=glb&skin=x_dragon&part=head&view=side', 'dragon-parts/dragon-head-side'],
  ['head-34', 'm=glb&skin=x_dragon&part=head&view=three', 'dragon-parts/dragon-head-34'],
  ['block', 'm=glb&skin=x_dragon&part=block&view=three', 'dragon-parts/dragon-body-block'],
  ['tail', 'm=glb&skin=x_dragon&part=tail&view=side', 'dragon-parts/dragon-tail'],
  ['wing', 'm=glb&skin=x_dragon&part=wing&view=three', 'dragon-parts/dragon-wing'],
  ['whole', 'm=glb&skin=x_dragon&part=whole&view=three', 'dragon-parts/dragon-whole-34'],
  ['in-game', 'm=dragon&view=three&n=9', '01-dragon-sheet'],
];
const views = args[0] === 'glb' ? GLB : args.length ? args.map((a) => { const [n, qs, c] = a.split('|'); return [n, qs, c]; }) : STANDARD;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => m.type() === 'error' && logs.push(m.text()));
page.on('pageerror', (e) => logs.push(e.message));
for (const [name, qs, concept] of views) {
  await page.goto(`${BASE}?${qs}`);
  await page.waitForTimeout(Number(process.env.WAIT ?? 3500));
  const shot = `${out}/${name}.png`;
  await page.screenshot({ path: shot });
  if (concept && !process.env.NOPAIR) {
    execFileSync('python3', ['scripts/pair.py', `docs/concepts/${concept}${concept.includes('/') ? '.png' : '.webp'}`, shot, `${out}/${name}-vs-concept.webp`]);
  }
  // keep the repo light: the render is stored as webp
  execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=80)', shot, shot.replace(/\.png$/, '.webp')]);
  rmSync(shot);
  console.log('ok', name);
}
if (logs.length) console.log(logs.slice(0, 20).join('\n'));
await browser.close();
