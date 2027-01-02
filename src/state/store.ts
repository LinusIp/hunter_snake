/**
 * App state: settings, player progress and the account. Progress lives in localStorage while playing
 * offline; once signed in, the server is the source of truth and every change goes through it.
 */
import { useSyncExternalStore } from 'react';
import { LEVELS } from '../game/levels.ts';
import { challengeDay, findLevel, isChallenge } from '../game/challenge.ts';
import type { EventOutcome } from '../shared/events.ts';
import { NEST_ERRORS, nestAction, type NestAction } from '../shared/nest.ts';
import { rerollQuest, rollDay, setTimeZone, type HabitOutcome } from '../shared/habits.ts';
import {
  applyChallenge, applyResult, buyBundle, buyItem, claimDaily, equip, markSeen, newProgress, sanitize,
  type Achievement, type Progress, type RunResult,
} from '../shared/progress.ts';
import type { ItemKind } from '../shared/catalog.ts';
import { CAMERA_MODES, type CameraMode } from '../render/cameras.ts';
import { api, saving, type ApiProgressResponse } from './api.ts';
import { setAudio } from '../audio/sfx.ts';

export interface Settings {
  sfx: boolean;
  music: boolean;
  quality: 'high' | 'low';
  reducedMotion: boolean;
  /** One of the four cameras (render/cameras.ts). */
  camera: CameraMode;
  dpad: boolean;
}

export type AccountStatus = 'offline' | 'connecting' | 'guest' | 'signed-in' | 'error';
export interface Account {
  status: AccountStatus;
  uid?: string;
  name?: string;
  email?: string;
  provider?: string;
  message?: string;
}

export interface Toast { id: number; text: string; icon?: string; tone?: 'good' | 'bad' | 'info' }

interface AppState {
  settings: Settings;
  progress: Progress;
  account: Account;
  toasts: Toast[];
  busy: boolean;
  /** Why we're asking the player to sign in with Google (shows the sign-in prompt), or null. */
  signInPrompt: string | null;
  /** Why the last sign-in failed. Stays on screen until the next try. */
  signInError: string | null;
}

const PROGRESS_KEY = 'hs_progress_v2';
const SETTINGS_KEY = 'hs_settings';

function defaultSettings(): Settings {
  const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { sfx: true, music: false, quality: coarse ? 'low' : 'high', reducedMotion: reduce, camera: 'chase', dpad: coarse };
}

function load<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
}

/** Progress from the original single-file game (ch_high, ch_unlocked, ch_skin), carried over once. */
export function migrateLegacy(p: Progress, get: (k: string) => string | null): boolean {
  const unlocked = parseInt(get('ch_unlocked') ?? '', 10);
  const high = parseInt(get('ch_high') ?? '', 10);
  const skin = get('ch_skin');
  let changed = false;
  if (Number.isFinite(unlocked) && unlocked > 1) {
    for (let i = 1; i < Math.min(unlocked, 6); i++) {
      if (!p.levels[String(i)]) {
        p.levels[String(i)] = { stars: 1, best: 0, bestTimeMs: 0, clears: 1 };
        changed = true;
      }
    }
  }
  if (Number.isFinite(high) && high > 0) {
    p.stats.castles = Math.max(p.stats.castles, high);
    changed = true;
  }
  if (skin && p.owned.includes(skin)) {
    p.equipped.skin = skin;
    changed = true;
  }
  return changed;
}

function initialProgress(): Progress {
  const stored = load<unknown>(PROGRESS_KEY);
  const p = stored ? sanitize(stored, LEVELS.length) : newProgress();
  if (!stored) {
    const get = (k: string) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    };
    if (migrateLegacy(p, get)) save(PROGRESS_KEY, p);
  }
  return p;
}

const storedSettings = load<Partial<Settings>>(SETTINGS_KEY);
// an older version called its second camera 'board'
if (storedSettings?.camera && !CAMERA_MODES.includes(storedSettings.camera)) storedSettings.camera = 'turn';
let state: AppState = {
  settings: { ...defaultSettings(), ...(storedSettings ?? {}) },
  progress: typeof localStorage !== 'undefined' ? initialProgress() : newProgress(),
  account: { status: 'offline' },
  toasts: [],
  busy: false,
  signInPrompt: null, signInError: null,
};
setAudio({ sfx: state.settings.sfx, music: state.settings.music });

const listeners = new Set<() => void>();
function set(patch: Partial<AppState>): void {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}
export const getState = (): AppState => state;
export function useApp(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

// ------------------------------------------------------------------ settings

export function updateSettings(patch: Partial<Settings>): void {
  const settings = { ...state.settings, ...patch };
  save(SETTINGS_KEY, settings);
  setAudio({ sfx: settings.sfx, music: settings.music });
  set({ settings });
}

// ------------------------------------------------------------------ toasts

let toastId = 0;
export function toast(text: string, icon?: string, tone: Toast['tone'] = 'info'): void {
  const t = { id: ++toastId, text, icon, tone };
  set({ toasts: [...state.toasts, t].slice(-4) });
  window.setTimeout(() => set({ toasts: state.toasts.filter((x) => x.id !== t.id) }), 3200);
}

function announce(achievements: Achievement[]): void {
  for (const a of achievements) toast(`${a.name} — +${a.coins} coins`, a.icon, 'good');
}

// ------------------------------------------------------------------ progress

const cloud = (): boolean => state.account.status === 'guest' || state.account.status === 'signed-in';

function setProgress(p: Progress): void {
  save(PROGRESS_KEY, p);
  set({ progress: p });
}

export function adoptServerProgress(r: ApiProgressResponse): void {
  const p = sanitize(r.progress, LEVELS.length);
  // cutscenes watched here whose save is still on its way to the server stay watched
  const mine = state.progress.story.seen.filter((id) => !p.story.seen.includes(id));
  if (mine.length) {
    markSeen(p, mine);
    if (cloud()) void api.story(p.story.seen).catch(() => undefined);
  }
  setProgress(p);
}

export interface FinishOutcome { coins: number; stars: number; prevStars: number; newBest: boolean; achievements: Achievement[]; unlocked: string[]; habits: HabitOutcome; feat: boolean; event: EventOutcome | null; rejected?: string }

export async function finishLevel(r: RunResult): Promise<FinishOutcome> {
  const boss = !!findLevel(r.levelId)?.boss_level;
  // apply locally first, so the result screen is instant
  const p = structuredClone(state.progress);
  setTimeZone(p, new Date().getTimezoneOffset());
  const now = Date.now();
  const out = isChallenge(r.levelId) ? applyChallenge(p, r, challengeDay(r.levelId), now) : applyResult(p, r, boss, now);
  setProgress(p);
  announce(out.achievements);
  const local: FinishOutcome = { ...out, stars: r.stars };
  if (!cloud()) return local;
  try {
    const res = await api.result(r);
    adoptServerProgress(res);
    return { ...local, coins: res.outcome?.coins ?? local.coins, habits: res.habits ?? local.habits };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Could not save to the cloud';
    toast(msg, '⚠️', 'bad');
    return { ...local, rejected: msg };
  }
}

async function mutate(local: (p: Progress) => { ok: boolean; achievements?: Achievement[]; error?: string }, remote: () => Promise<ApiProgressResponse>): Promise<boolean> {
  if (cloud()) {
    set({ busy: true });
    try {
      const res = await remote();
      adoptServerProgress(res);
      announce((res.achievements ?? []) as Achievement[]);
      return true;
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong', '⚠️', 'bad');
      return false;
    } finally {
      set({ busy: false });
    }
  }
  const p = structuredClone(state.progress);
  const r = local(p);
  if (!r.ok) {
    if (r.error) toast(r.error, '⚠️', 'bad');
    return false;
  }
  setProgress(p);
  announce(r.achievements ?? []);
  return true;
}

export const BUY_SIGN_IN = 'Sign in with Google to buy and keep your skins';

export function setSignInError(message: string | null): void {
  set({ signInError: message });
}

export function askSignIn(reason: string | null): void {
  set({ signInPrompt: reason, signInError: null });
}

/** Buying needs a Google account: purchases live on the server, so they follow you to any device. */
function needsAccount(): boolean {
  if (state.account.status === 'signed-in') return false;
  askSignIn(BUY_SIGN_IN);
  return true;
}

const BUY_ERRORS: Record<string, string> = { coins: 'Not enough coins', owned: 'You already own that', not_for_sale: 'That is not for sale', unknown: 'Unknown item' };

export function purchase(id: string): Promise<boolean> {
  if (needsAccount()) return Promise.resolve(false);
  return mutate(
    (p) => {
      const r = buyItem(p, id, Date.now());
      return r.ok ? { ok: true, achievements: r.achievements } : { ok: false, error: BUY_ERRORS[r.error] };
    },
    () => api.buy({ itemId: id }),
  );
}

export function purchaseBundle(id: string): Promise<boolean> {
  if (needsAccount()) return Promise.resolve(false);
  return mutate(
    (p) => {
      const r = buyBundle(p, id);
      return r.ok ? { ok: true, achievements: r.achievements } : { ok: false, error: BUY_ERRORS[r.error] };
    },
    () => api.buy({ bundleId: id }),
  );
}

export function equipItem(kind: ItemKind, id: string | null): Promise<boolean> {
  // equip is instant locally, then synced
  const p = structuredClone(state.progress);
  if (!equip(p, kind, id)) return Promise.resolve(false);
  setProgress(p);
  // an earlier answer may have put the old look back meanwhile; the last one in line has the final word
  if (cloud()) void api.equip(kind, id).then((r) => { if (!saving()) adoptServerProgress(r); }).catch(() => undefined);
  return Promise.resolve(true);
}

export async function claimDailyReward(): Promise<number> {
  let coins = 0;
  const before = state.progress.coins;
  const ok = await mutate(
    (p) => {
      const r = claimDaily(p, Date.now());
      coins = r.coins;
      return r.ok ? { ok: true, achievements: r.achievements } : { ok: false, error: 'Already claimed today' };
    },
    () => api.daily(),
  );
  if (ok && cloud()) coins = state.progress.coins - before;
  return ok ? coins : 0;
}

// ------------------------------------------------------------------ each day

/** Starts a new day's quests when the date has changed. Call on opening the app and when it comes back into view. */
export function refreshDay(): void {
  const p = structuredClone(state.progress);
  setTimeZone(p, new Date().getTimezoneOffset());
  if (rollDay(p, Date.now())) setProgress(p);
}

/** Swap an unfinished quest for another, once a day. */
export function swapQuest(index: number): Promise<boolean> {
  return mutate((p) => ({ ok: rerollQuest(p, index, Date.now()), error: "You've already swapped a quest today." }), () => api.reroll(index));
}

/** Warm a clutch, hatch it, pick a companion, or trade egg shards. */
export function nest(action: NestAction): Promise<boolean> {
  return mutate((p) => {
    const r = nestAction(p, action, Date.now());
    return r.ok ? r : { ok: false, error: NEST_ERRORS[r.error] };
  }, () => api.nest(action));
}

// ------------------------------------------------------------------ story

/** Record story cutscenes as watched: instantly on this device, then on the server. */
export function markStorySeen(...ids: string[]): void {
  const p = structuredClone(state.progress);
  if (!markSeen(p, ids)) return;
  setProgress(p);
  if (cloud()) void api.story(p.story.seen).catch(() => undefined);
}

// ------------------------------------------------------------------ account

export function setAccount(a: Account): void {
  set({ account: a });
}

/** After signing out, this device starts fresh (the account's progress stays in the cloud). */
export function resetLocalProgress(): void {
  setProgress(newProgress());
}

export function localProgressForMigration(): Progress {
  return state.progress;
}
