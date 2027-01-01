import { beforeEach, describe, expect, it } from 'vitest';
import { resetKeyCache, verifyIdToken } from '../../src/server/auth.ts';

const PROJECT = 'atlas-6680b';
const b64url = (b: ArrayBuffer | Uint8Array | string) =>
  Buffer.from(typeof b === 'string' ? b : new Uint8Array(b as ArrayBuffer)).toString('base64url');

let keys: CryptoKeyPair;
let jwk: JsonWebKey;
async function token(claims: Record<string, unknown>, kid = 'k1'): Promise<string> {
  const h = b64url(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' }));
  const p = b64url(JSON.stringify(claims));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keys.privateKey, new TextEncoder().encode(h + '.' + p));
  return `${h}.${p}.${b64url(sig)}`;
}
const now = Date.UTC(2027, 0, 1);
const base = (extra: Record<string, unknown> = {}) => ({
  aud: PROJECT, iss: 'https://securetoken.google.com/' + PROJECT, sub: 'user-1',
  iat: now / 1000 - 10, exp: now / 1000 + 3600, auth_time: now / 1000 - 10, ...extra,
});
const fetchFn = async () => new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1', alg: 'RS256' }] }), { headers: { 'cache-control': 'max-age=3600' } });
const check = (t: string) => verifyIdToken('Bearer ' + t, PROJECT, { fetchFn, now, allowGuests: true });

beforeEach(async () => {
  resetKeyCache();
  keys = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwk = await crypto.subtle.exportKey('jwk', keys.publicKey);
});

describe('Firebase token check', () => {
  it('accepts a Google sign-in', async () => {
    const r = await check(await token(base({ email: 'a@b.c', name: 'Ana', firebase: { sign_in_provider: 'google.com' } })));
    expect(r).toMatchObject({ ok: true, account: { uid: 'user-1', email: 'a@b.c' } });
    expect(r.ok && r.account.guest).toBeFalsy();
  });
  it('accepts a guest, marked as a guest', async () => {
    const r = await check(await token(base({ firebase: { sign_in_provider: 'anonymous' } })));
    expect(r.ok && r.account.guest).toBe(true);
  });
  it('rejects other projects, expired tokens, bad signatures and unknown keys', async () => {
    expect((await check(await token(base({ aud: 'other' })))).ok).toBe(false);
    expect((await check(await token(base({ exp: now / 1000 - 3600 })))).ok).toBe(false);
    const t = await token(base());
    expect((await check(t.slice(0, -4) + 'AAAA')).ok).toBe(false);
    expect((await check(await token(base(), 'nope'))).ok).toBe(false);
    expect((await verifyIdToken(null, PROJECT, { fetchFn, now })).ok).toBe(false);
  });
});
