import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hs_settings', JSON.stringify({ quality: 'low', sfx: false })));
});

test('menu, level select, play, pause, result', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?debug&menu');
  await expect(page.getByRole('heading', { name: 'HUNTER' })).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('Select level')).toBeVisible();
  await page.getByRole('button', { name: /Green Valley/ }).click();
  await page.getByRole('button', { name: 'Start level' }).click();
  // first play: the story intro, then the world card
  await expect(page.getByRole('dialog', { name: 'The Stolen Clutch' })).toBeVisible();
  await page.getByRole('button', { name: /Skip/ }).click();
  await page.getByRole('button', { name: "Let's go!" }).click();
  await expect(page.getByText('Eat 5 castles')).toBeVisible();
  // wait for the countdown to finish, then steer
  await page.waitForFunction(() => (window as any).__hs?.session?.countdown <= 0, null, { timeout: 60_000 });
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => (window as any).__hs.session.state.dir === 'LEFT', null, { timeout: 10_000 });
  await page.keyboard.press('Escape');
  await expect(page.getByText('Paused', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Resume/ }).click();
  await expect(page.getByText('Paused', { exact: true })).toBeHidden();
  // let the snake crash into the wall
  await expect(page.getByText(/Not this time|Level clear/)).toBeVisible({ timeout: 100_000 });
  expect(errors).toEqual([]);
});

test('market, trophies, leaderboard and profile open', async ({ page }) => {
  await page.goto('/?menu');
  await page.getByRole('button', { name: /Shop/ }).click();
  await expect(page.getByRole('region', { name: 'Shop' })).toBeVisible();
  await page.getByRole('tab', { name: /Skins/ }).click();
  await expect(page.getByRole('button', { name: /Emerald/ })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: /Trophies/ }).click();
  await expect(page.getByText('First Bite')).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: /Ranks/ }).click();
  await expect(page.getByText('Leaderboard', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: /Profile and settings/ }).click();
  await expect(page.getByText('Profile & settings')).toBeVisible();
});

test('story: intro plays through, the Nest opens, seen cutscenes are remembered', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('hs_story_auto', '0'));
  await page.goto('/?menu');
  await page.getByRole('button', { name: /dragon eggs rescued/ }).click();
  await expect(page.getByText('The Nest')).toBeVisible();
  await page.getByRole('tab', { name: /Ember/ }).click();
  await page.getByRole('button', { name: 'The Stolen Clutch' }).click();
  const intro = page.getByRole('dialog', { name: 'The Stolen Clutch' });
  await expect(intro).toBeVisible();
  // click through every line of every shot
  for (let i = 0; i < 40 && (await intro.isVisible()); i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
  }
  await expect(intro).toBeHidden();
  const seen = await page.evaluate(() => JSON.parse(localStorage.getItem('hs_progress_v2') ?? '{}').story?.seen);
  expect(seen).toContain('intro');
  expect(errors).toEqual([]);
});

test('the title card leads to the menu', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Tap to play/ }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('daily challenge: plays as its own level, without powers, and today has three quests', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?debug&menu');
  await page.waitForFunction(() => !!(window as any).__hs);
  const id = 100_000 + Math.floor((Date.now() - Date.UTC(2027, 0, 1)) / 86_400_000);
  await page.evaluate((level) => (window as any).__hs.start(level), id);
  await expect(page.getByText('Daily', { exact: true })).toBeVisible();
  // run into the wall: a result that isn't one of the 110 levels must still show
  await expect(page.getByText(/Not this time|Level clear/)).toBeVisible({ timeout: 100_000 });
  const saved = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(saved).toContain('quests');
  expect(errors).toEqual([]);
});

test('the nest: a clutch that is home can be warmed, and hatches', async ({ page }) => {
  await page.addInitScript(() => {
    const levels = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [String(i + 1), { stars: 3, best: 1000, bestTimeMs: 60_000, clears: 1 }]));
    if (!localStorage.getItem('hs_progress_v2')) localStorage.setItem('hs_progress_v2', JSON.stringify({ levels, story: { seen: ['intro'] } }));
  });
  await page.goto('/?menu');
  await page.getByRole('button', { name: /dragon eggs rescued/ }).click();
  await page.getByRole('button', { name: 'Put in the nest' }).click();
  await expect(page.getByRole('progressbar', { name: 'Warmth' })).toBeVisible();
  // four hours later
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('hs_progress_v2')!);
    p.habit.nest.warming.since -= 4 * 3_600_000;
    localStorage.setItem('hs_progress_v2', JSON.stringify(p));
  });
  await page.reload();
  await page.getByRole('button', { name: /dragon eggs rescued/ }).click();
  await page.getByRole('button', { name: 'Hatch Pip' }).click();
  await expect(page.getByRole('dialog', { name: 'Pip hatched!' })).toBeVisible();
  await page.getByRole('button', { name: /Skip/ }).click();
  await expect(page.getByRole('button', { name: 'Pip is with you' })).toBeVisible();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
});

test('this week: the event card opens its world in level select', async ({ page }) => {
  await page.addInitScript(() => {
    const levels = Object.fromEntries(Array.from({ length: 110 }, (_, i) => [String(i + 1), { stars: 1, best: 1000, bestTimeMs: 60_000, clears: 1 }]));
    localStorage.setItem('hs_progress_v2', JSON.stringify({ levels, story: { seen: ['intro', 'ending'] } }));
  });
  await page.goto('/?menu');
  await page.getByRole('button', { name: 'Daily' }).last().click();
  await page.getByRole('button', { name: /double coins there/ }).click();
  await expect(page.getByText('Select level')).toBeVisible();
  await expect(page.getByText('Double coins').first()).toBeVisible();
});

test('cameras: four to choose from, each with its own steering, and the mouse turns the free one', async ({ page }) => {
  await page.goto('/?debug&menu');
  await page.waitForFunction(() => !!(window as any).__hs);
  await page.evaluate(() => (window as any).__hs.start(100_001)); // a challenge starts without story scenes
  const map = page.getByRole('img', { name: 'Map of the board' });
  await expect(map).toBeVisible();
  await page.waitForFunction(() => (window as any).__hs.session?.countdown <= 0, null, { timeout: 60_000 });
  // what the last key asked for; the game crawls here (about a picture a second), so don't wait for the turn itself
  const heads = async (dir: string) => expect(await page.evaluate(() => { const s = (window as any).__hs.session.state; return s.queue.at(-1) ?? s.dir; })).toBe(dir);
  const fresh = (dir: string) => page.evaluate((d) => { const s = (window as any).__hs.session; s.state.queue.length = 0; s.state.dir = d; s.state.nextStepAt = 1e9; }, dir);
  await fresh('UP'); // stand still, so nothing crashes while the cameras change
  const camera = () => page.evaluate(() => JSON.parse(localStorage.getItem('hs_settings')!).camera);
  // 1, behind the snake: up does nothing, right is the snake's own right
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await heads('RIGHT');
  // 3, from above: down is down
  await fresh('RIGHT');
  await page.keyboard.press('3');
  await expect(map).toBeHidden();
  await expect(page.getByText('From above')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await heads('DOWN');
  await fresh('DOWN'); // D is the snake's own right in every camera
  await page.keyboard.press('d');
  await heads('LEFT');
  // 2, free: half a turn with the right button, and the arrows follow
  await fresh('DOWN');
  await page.keyboard.press('2');
  await page.mouse.move(400, 400);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(400 + Math.round(Math.PI / 0.006), 400, { steps: 6 });
  await page.mouse.up({ button: 'right' });
  await page.keyboard.press('ArrowLeft'); // seen from behind, left on the screen is the board's right
  await heads('RIGHT');
  // C goes on to the next one and round again
  await page.keyboard.press('3');
  await page.keyboard.press('c');
  expect(await camera()).toBe('turn');
  await page.keyboard.press('c');
  expect(await camera()).toBe('chase');
});

test('a long swipe turns the snake once, in every camera', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem('hs_settings', JSON.stringify({ quality: 'low', dpad: false })));
  await page.goto('/?debug&menu');
  await page.waitForFunction(() => !!(window as any).__hs);
  await page.evaluate(() => (window as any).__hs.start(100_001));
  await page.waitForFunction(() => (window as any).__hs.session?.countdown <= 0, null, { timeout: 60_000 });
  const cdp = await context.newCDPSession(page);
  const swipe = async (...stops: [number, number][]) => {
    await page.evaluate(() => { const s = (window as any).__hs.session.state; s.nextStepAt = 1e12; s.queue.length = 0; s.dir = 'UP'; });
    let [x, y] = [190, 400];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (const [dx, dy] of stops) {
      for (let i = 0; i < 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: (x += dx / 5), y: (y += dy / 5) }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    return page.evaluate(() => (window as any).__hs.session.state.queue.join());
  };
  for (const [key, own] of [['1', true], ['2', false], ['3', false], ['4', true]] as const) {
    await page.keyboard.press(key);
    await page.waitForTimeout(300);
    expect(await swipe([150, 0]), `camera ${key}, right`).toBe('RIGHT');
    expect(await swipe([-150, 0]), `camera ${key}, left`).toBe('LEFT');
    expect(await swipe([0, -150]), `camera ${key}, up`).toBe('');
    // there and back is two turns: the snake's own, or the two sides of the board around a step down
    if (own) expect(await swipe([100, 0], [-100, 0]), `camera ${key}, there and back`).toBe('RIGHT,UP');
    else expect(await swipe([100, 0], [0, 100]), `camera ${key}, round a corner`).toBe('RIGHT,DOWN');
  }
  await context.close();
});
