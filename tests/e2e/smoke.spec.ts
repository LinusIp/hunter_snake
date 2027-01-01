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
  await expect(page.getByText('Eat 5 castles')).toBeVisible();
  // wait for the countdown to finish, then steer
  await page.waitForFunction(() => (window as any).__hs?.session?.countdown <= 0, null, { timeout: 30_000 });
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => (window as any).__hs.session.state.dir === 'LEFT', null, { timeout: 10_000 });
  await page.keyboard.press('Escape');
  await expect(page.getByText('Paused', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Resume/ }).click();
  await expect(page.getByText('Paused', { exact: true })).toBeHidden();
  // let the snake crash into the wall
  await expect(page.getByText(/Not this time|Level clear/)).toBeVisible({ timeout: 45_000 });
  expect(errors).toEqual([]);
});

test('market, trophies, leaderboard and profile open', async ({ page }) => {
  await page.goto('/?menu');
  await page.getByRole('button', { name: /Shop/ }).click();
  await expect(page.getByText('Shop', { exact: true })).toBeVisible();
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

test('the title card leads to the menu', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Tap to play/ }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});
