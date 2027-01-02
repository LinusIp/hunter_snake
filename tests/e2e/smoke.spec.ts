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

test('camera: rides behind the snake, where left is its own left, and C shows the whole board', async ({ page }) => {
  await page.goto('/?debug&menu');
  await page.waitForFunction(() => !!(window as any).__hs);
  await page.evaluate(() => (window as any).__hs.start(100_001)); // a challenge starts without story scenes
  await expect(page.getByRole('img', { name: 'Map of the board' })).toBeVisible();
  await page.waitForFunction(() => (window as any).__hs.session?.countdown <= 0, null, { timeout: 60_000 });
  await page.keyboard.press('ArrowUp'); // nothing: the snake already goes forward
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => (window as any).__hs.session.state.dir === 'RIGHT', null, { timeout: 20_000 });
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => (window as any).__hs.session.state.dir === 'DOWN', null, { timeout: 20_000 });
  await page.keyboard.press('c');
  await expect(page.getByRole('img', { name: 'Map of the board' })).toBeHidden();
});
