import { expect, test } from '@playwright/test';
import { handle, type Env } from '../../src/server/handler.ts';
import { fakeD1 } from '../support/fakeD1.ts';

// The real server code answers /api; sign-in is a fake Firebase that hands out "fake.<kind>.<uid>" tokens.
test('a guest who taps Buy signs in with Google, keeps their progress and buys a skin', async ({ page }) => {
  const env: Env = { DB: fakeD1() };
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const request = new Request(req.url(), { method: req.method(), headers: req.headers(), body: req.method() === 'POST' ? req.postData() ?? '' : undefined });
    const res = await handle(request, env, {
      verify: async (h) => {
        const m = /^Bearer fake\.(anon|google)\.(\w+)$/.exec(h ?? '');
        return m ? { ok: true, account: { uid: m[2]!, email: m[1] === 'google' ? 'ana@example.com' : '', name: 'Ana', guest: m[1] === 'anon' } } : { ok: false, status: 401, message: 'Sign in' };
      },
    });
    await route.fulfill({ status: res.status, headers: { 'content-type': 'application/json' }, body: await res.text() });
  });
  await page.addInitScript(() => {
    localStorage.setItem('hs_settings', JSON.stringify({ quality: 'low', sfx: false }));
    // a guest who already earned coins on this device
    localStorage.setItem('hs_progress_v2', JSON.stringify({ v: 2, coins: 900, owned: ['classic'], levels: { '1': { stars: 2, best: 1500, bestTimeMs: 30000, clears: 1 } } }));
    let user: { uid: string; isAnonymous: boolean; email: string | null } | null = null;
    let cb: ((u: unknown) => void) | null = null;
    const wrap = () => (user ? { ...user, getIdToken: async () => `fake.${user!.isAnonymous ? 'anon' : 'google'}.${user!.uid}` } : null);
    (window as any).__hsFakeAuth = {
      ready: async () => undefined,
      current: wrap,
      onChange: (f: (u: unknown) => void) => (cb = f),
      guest: async () => {
        user = { uid: 'guest42', isAnonymous: true, email: null };
        cb?.(wrap());
      },
      // linking keeps the same user id, like Firebase's linkWithPopup
      google: async () => {
        user = { uid: user?.uid ?? 'g1', isAnonymous: false, email: 'ana@example.com' };
        return 'done';
      },
      email: async () => undefined,
      reset: async () => undefined,
      signOut: async () => {
        user = null;
        cb?.(null);
      },
    };
  });
  await page.goto('/?menu');
  await page.getByRole('button', { name: /Profile and settings/ }).click();
  await expect(page.getByText(/Playing as a guest/)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  await page.getByRole('button', { name: /Shop/ }).click();
  await page.getByRole('tab', { name: /Skins/ }).click();
  await page.getByRole('button', { name: /^Moss/ }).click();
  await page.getByRole('button', { name: /Sign in to buy/ }).click();
  await expect(page.getByRole('dialog', { name: 'Sign in' })).toContainText('Sign in with Google to buy and keep your skins');
  await page.getByRole('button', { name: /Continue with Google/ }).click();
  await expect(page.getByRole('dialog', { name: 'Sign in' })).toBeHidden();

  // the guest's coins came along (migrated on first sign-in, same user id)
  const buy = page.getByRole('button', { name: /Buy for/ });
  await expect(buy).toBeVisible();
  await buy.click();
  // wait for Moss itself to be equipped (another card already says "Equipped")
  await expect(page.getByRole('button', { name: /^Moss, .*equipped/ })).toBeVisible();
  // equipping is sent in the background after the purchase; wait until the server has it
  const read = () => env.DB.prepare('SELECT guest, progress FROM players WHERE uid = ?').bind('guest42').first<{ guest: number; progress: string }>();
  await expect.poll(async () => JSON.parse((await read())?.progress ?? '{}').equipped?.skin, { timeout: 15_000 }).toBe('moss');
  const row = await read();
  expect(row?.guest).toBe(0);
  const saved = JSON.parse(row!.progress);
  expect(saved.owned).toContain('moss');
  expect(saved.equipped.skin).toBe('moss');
  expect(saved.levels['1'].stars).toBe(2);
});

test('a sign-in that fails says why, and the message stays', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('hs_settings', JSON.stringify({ quality: 'low', sfx: false }));
    (window as any).__hsFakeAuth = {
      ready: async () => undefined, current: () => null, onChange: () => undefined, guest: async () => undefined,
      google: async () => { throw Object.assign(new Error('blocked'), { code: 'auth/popup-blocked' }); },
      email: async () => undefined, reset: async () => undefined, signOut: async () => undefined,
    };
  });
  await page.goto('/?menu');
  await page.getByRole('button', { name: /Profile and settings/ }).click();
  await page.getByRole('button', { name: /Continue with Google/ }).click();
  const alert = page.getByRole('alert').filter({ hasText: 'Allow pop-ups' });
  await expect(alert).toBeVisible();
  await page.waitForTimeout(7000); // longer than any toast
  await expect(alert).toBeVisible();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
});
