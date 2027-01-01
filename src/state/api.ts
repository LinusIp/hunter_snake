/** The game server (Cloudflare Pages Functions under /api). */
import type { Progress, RunResult } from '../shared/progress.ts';
import type { HabitOutcome } from '../shared/habits.ts';
import type { NestAction } from '../shared/nest.ts';
import type { ItemKind } from '../shared/catalog.ts';

export interface ApiProgressResponse {
  progress: Progress;
  achievements?: { id: string; name: string; icon: string; coins: number }[];
  outcome?: { coins: number; stars: number };
  habits?: HabitOutcome;
}
export interface MeResponse extends ApiProgressResponse {
  profile: { uid: string; name: string; guest: boolean; migrated: boolean };
}
export interface BoardEntry { rank: number; name: string; value: number; me?: boolean; extra?: number }
export interface BoardResponse { board: string; entries: BoardEntry[]; me?: BoardEntry | null; players?: number }

type TokenSource = () => Promise<string | null>;
let tokenSource: TokenSource = async () => null;
export function setTokenSource(fn: TokenSource): void {
  tokenSource = fn;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await tokenSource();
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-tz': String(new Date().getTimezoneOffset()) };
  if (token) headers.authorization = 'Bearer ' + token;
  let res: Response;
  try {
    res = await fetch('/api/' + path, { ...init, headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } });
  } catch {
    throw new Error('Offline: could not reach the server');
  }
  const isJson = (res.headers.get('content-type') ?? '').includes('application/json');
  if (!isJson) throw new Error('The game server is not available right now');
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(body.error ?? `Server error (${res.status})`);
  return body as T;
}

const post = <T>(path: string, data: unknown) => call<T>(path, { method: 'POST', body: JSON.stringify(data) });

export const api = {
  health: () => call<{ ok: boolean }>('health'),
  me: () => call<MeResponse>('me'),
  migrate: (progress: Progress) => post<MeResponse>('migrate', { progress }),
  result: (r: RunResult) => post<ApiProgressResponse>('result', r),
  buy: (b: { itemId?: string; bundleId?: string }) => post<ApiProgressResponse>('buy', b),
  equip: (kind: ItemKind, id: string | null) => post<ApiProgressResponse>('equip', { kind, id }),
  daily: () => post<ApiProgressResponse>('daily', {}),
  reroll: (index: number) => post<ApiProgressResponse>('reroll', { index }),
  nest: (action: NestAction) => post<ApiProgressResponse>('nest', action),
  story: (seen: string[]) => post<ApiProgressResponse>('story', { seen }),
  rename: (name: string) => post<MeResponse>('name', { name }),
  /** The daily challenge's board; `day` is a UTC date, today by default. */
  dailyBoard: (day?: string) => call<BoardResponse>(`leaderboard?board=daily${day ? '&day=' + day : ''}`),
  board: (board: string, level?: number) => call<BoardResponse>(`leaderboard?board=${encodeURIComponent(board)}${level ? '&level=' + level : ''}`),
};
