// Every /api/* request goes to the game server (src/server/handler.ts).
import { handle, type D1Like, type Env } from '../../src/server/handler.ts';

interface PagesEnv { DB: D1Database; FIREBASE_PROJECT_ID?: string }

export const onRequest: PagesFunction<PagesEnv> = async (ctx) => {
  const env: Env = { DB: ctx.env.DB as unknown as D1Like, FIREBASE_PROJECT_ID: ctx.env.FIREBASE_PROJECT_ID };
  try {
    return await handle(ctx.request, env);
  } catch (e) {
    console.error('api error', e);
    return new Response(JSON.stringify({ error: 'Server error. Please try again.' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};
