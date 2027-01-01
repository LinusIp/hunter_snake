import { useEffect, useState } from 'react';
import { api, type BoardResponse } from '../state/api.ts';
import { askSignIn, claimDailyReward, updateSettings, useApp } from '../state/store.ts';
import { ACHIEVEMENTS, canClaimDaily, levelsCleared, totalStars } from '../shared/progress.ts';
import { DAILY_REWARDS } from '../shared/catalog.ts';
import { LEVELS } from '../game/levels.ts';
import { rename, resetPassword, signInEmail, signInGoogle, signOut } from '../state/auth.ts';
import { play } from '../audio/sfx.ts';
import { Coin, Screen, Tabs } from './common.tsx';
import { Award, CalendarCheck, Castle, Crown, Flame, Gem, Gift, Link, Medal, Shield, Shirt, Sparkles, Star, Trophy, Users, UtensilsCrossed, CalendarDays, Target, Globe } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ACH_ICON: [RegExp, LucideIcon][] = [
  [/^first$/, Castle], [/^realm|^world/, Crown], [/^allbosses$/, Trophy], [/^star/, Star], [/^castles/, UtensilsCrossed],
  [/^hunt/, Users], [/^foes/, Flame], [/^gems/, Gem], [/^combo/, Link], [/^flawless/, Shield], [/^score/, Sparkles],
  [/^wins/, Medal], [/^owned/, Shirt], [/^streak/, CalendarCheck],
];
const achIcon = (id: string): LucideIcon => ACH_ICON.find(([r]) => r.test(id))?.[1] ?? Award;

type Board = 'stars' | 'score' | 'weekly' | 'level';

export function Leaderboard({ onBack }: { onBack: () => void }) {
  const { account } = useApp();
  const [board, setBoard] = useState<Board>('stars');
  const [level, setLevel] = useState(1);
  const [data, setData] = useState<BoardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const online = account.status === 'guest' || account.status === 'signed-in';

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    api
      .board(board, board === 'level' ? level : undefined)
      .then((d) => live && setData(d))
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : 'Could not load the leaderboard'));
    return () => {
      live = false;
    };
  }, [board, level, account.uid]);

  const unit = board === 'stars' ? '★' : 'pts';
  return (
    <Screen title="Leaderboard" onBack={onBack}>
      <div className="flex flex-wrap items-center gap-2 p-3">
        <Tabs<Board>
          value={board}
          onChange={setBoard}
          tabs={[
            { id: 'stars', label: <><Star size={15} />Stars</> },
            { id: 'score', label: <><Trophy size={15} />Total score</> },
            { id: 'weekly', label: <><CalendarDays size={15} />This week</> },
            { id: 'level', label: <><Target size={15} />Per level</> },
          ]}
        />
        {board === 'level' && (
          <select className="rounded-lg border border-white/15 bg-black/50 px-2 py-1 text-sm" value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-label="Level">
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.world}-{l.index} {l.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="scroll-area grow px-3 pb-4">
        {!online && <p className="mb-3 rounded-xl bg-amber-500/15 p-3 text-sm text-amber-200">You're playing offline, so your scores aren't on the board yet. {account.message ?? ''}</p>}
        {error && <p className="p-4 text-center text-sm text-red-300">{error}</p>}
        {!data && !error && <p className="p-6 text-center text-slate-400">Loading…</p>}
        {data && data.entries.length === 0 && <p className="p-6 text-center text-slate-400">No scores yet. Be the first!</p>}
        {data && (
          <ol className="space-y-1">
            {data.entries.map((e) => (
              <li key={e.rank + e.name} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${e.me ? 'bg-emerald-500/20 ring-1 ring-emerald-400/60' : 'bg-black/30'}`}>
                <span
                  className={`num grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${e.rank > 3 ? 'text-slate-400' : 'text-slate-900'}`}
                  style={e.rank <= 3 ? { background: ['#fcd34d', '#e2e8f0', '#f0a060'][e.rank - 1], boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.2)' } : undefined}
                >
                  {e.rank}
                </span>
                <span className="grow truncate font-semibold">{e.name}{e.me ? ' (you)' : ''}</span>
                <span className="num font-semibold text-yellow-200">{e.value.toLocaleString()} {unit}</span>
              </li>
            ))}
          </ol>
        )}
        {data?.me && !data.entries.some((e) => e.me) && (
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-emerald-500/20 px-3 py-2">
            <span className="w-8 text-center font-mono font-bold">{data.me.rank}</span>
            <span className="grow truncate font-semibold">{data.me.name} (you)</span>
            <span className="font-mono font-bold text-yellow-200">{data.me.value.toLocaleString()} {unit}</span>
          </div>
        )}
        {data?.players !== undefined && <p className="mt-3 text-center text-xs text-slate-500">{data.players.toLocaleString()} players ranked</p>}
      </div>
    </Screen>
  );
}

export function Trophies({ onBack }: { onBack: () => void }) {
  const { progress } = useApp();
  const got = ACHIEVEMENTS.filter((a) => progress.achievements.includes(a.id)).length;
  return (
    <Screen title="Trophies" onBack={onBack} right={<span className="text-sm font-bold text-amber-300">{got}/{ACHIEVEMENTS.length}</span>}>
      <div className="scroll-area grow p-3">
        <div className="mb-3 grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
          <Stat label="Stars" value={`${totalStars(progress)}/${LEVELS.length * 3}`} />
          <Stat label="Levels cleared" value={`${levelsCleared(progress)}/${LEVELS.length}`} />
          <Stat label="Castles eaten" value={progress.stats.castles.toLocaleString()} />
          <Stat label="Best combo" value={`x${progress.stats.bestCombo}`} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {ACHIEVEMENTS.map((a) => {
            const done = progress.achievements.includes(a.id);
            return (
              <div key={a.id} className={`flex items-center gap-3 rounded-xl border p-3 ${done ? 'border-amber-400/40 bg-amber-500/10' : 'border-white/5 bg-black/30 opacity-70'}`}>
                {(() => {
                  const Icon = achIcon(a.id);
                  return (
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${done ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950' : 'bg-white/8 text-slate-400'}`} style={done ? { boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.2)' } : undefined}>
                      <Icon size={20} strokeWidth={2} />
                    </span>
                  );
                })()}
                <div className="grow">
                  <p className="font-bold">{a.name}</p>
                  <p className="text-xs text-slate-300">{a.desc}</p>
                </div>
                <span className="text-xs">{done ? <span className="font-semibold text-emerald-300">Earned</span> : <Coin n={a.coins} />}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/30 p-2">
      <p className="text-[10px] uppercase tracking-wider text-slate-400">{label}</p>
      <p className="num text-xl font-semibold">{value}</p>
    </div>
  );
}

export function DailyReward({ onClose }: { onClose: () => void }) {
  const { progress } = useApp();
  const can = canClaimDaily(progress, Date.now());
  const streak = progress.daily.streak;
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const next = can ? (progress.daily.last === yesterday ? streak + 1 : 1) : streak;
  const [got, setGot] = useState<number | null>(null);
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center bg-[#05070f]/70 p-4" onClick={onClose}>
      <div className="panel float-in w-full max-w-md rounded-3xl p-6 text-center" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Daily reward">
        <div className="flex justify-center"><span className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950" style={{ boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.25)' }}><Gift size={30} strokeWidth={2} /></span></div>
        <h3 className="mt-3 text-2xl font-semibold">Daily reward</h3>
        <p className="mt-1 text-sm text-slate-300">Come back every day. The streak grows your reward.</p>
        <div className="mt-4 grid grid-cols-7 gap-1">
          {DAILY_REWARDS.map((c, i) => {
            const day = i + 1;
            const active = day === Math.min(7, next);
            const past = day < Math.min(7, next) || (!can && day <= Math.min(7, streak));
            return (
              <div key={i} className={`rounded-xl p-1.5 text-[11px] ${active && can ? 'bg-amber-500/25 ring-2 ring-amber-300' : past ? 'bg-emerald-500/15' : 'bg-black/30'}`}>
                <p className="display font-semibold">Day {day}</p>
                <p className="num font-semibold text-amber-300">{c}</p>
              </div>
            );
          })}
        </div>
        {got !== null ? (
          <p className="pop mt-5 text-2xl">+<Coin n={got} /></p>
        ) : can ? (
          <button
            className="btn btn-gold mt-5 w-full py-3 text-lg"
            autoFocus
            onClick={async () => {
              const c = await claimDailyReward();
              if (c) {
                play('buy');
                setGot(c);
              }
            }}
          >
            Claim
          </button>
        ) : (
          <p className="mt-5 text-sm text-slate-300">Claimed today. Streak: <b>{streak} day{streak === 1 ? '' : 's'}</b>. Come back tomorrow!</p>
        )}
        <button className="btn mt-2 w-full py-2 text-sm text-slate-400" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

export function Profile({ onBack }: { onBack: () => void }) {
  const { account, settings } = useApp();
  const [name, setName] = useState(account.name ?? '');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [mode, setMode] = useState<'link' | 'signin'>('link');
  const [showEmail, setShowEmail] = useState(false);
  useEffect(() => setName(account.name ?? ''), [account.name]);
  const online = account.status === 'guest' || account.status === 'signed-in';
  const toggle = (label: string, on: boolean, fn: () => void, hint?: string) => (
    <button className="flex w-full items-center justify-between rounded-xl bg-black/30 px-4 py-3 text-left" onClick={fn} role="switch" aria-checked={on}>
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-xs text-slate-400">{hint}</span>}
      </span>
      <span className={`h-6 w-11 rounded-full p-0.5 transition-colors ${on ? 'bg-emerald-500' : 'bg-white/20'}`}>
        <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
  return (
    <Screen title="Profile & settings" onBack={onBack}>
      <div className="scroll-area grow space-y-5 p-4">
        <section>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Account</h3>
          <div className="rounded-2xl bg-black/30 p-4">
            <p className="text-sm">
              {account.status === 'signed-in' && <>✅ Signed in{account.email ? <> as <b>{account.email}</b></> : null}. Your progress is saved to the cloud.</>}
              {account.status === 'guest' && <>👤 Playing as a <b>guest</b>. Sign in with Google to buy skins and keep everything on any device. Your guest progress comes with you.</>}
              {account.status === 'connecting' && <>⏳ Connecting…</>}
              {account.status === 'offline' && <>📴 Playing offline. Progress is saved on this device only.</>}
              {account.status === 'error' && <>⚠️ Cloud save unavailable: {account.message}. Progress is saved on this device.</>}
            </p>
            {online && (
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void rename(name.trim());
                }}
              >
                <label className="sr-only" htmlFor="pname">Display name</label>
                <input id="pname" className="grow rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} placeholder="Display name" />
                <button className="btn btn-ghost px-3 text-sm" type="submit">Save name</button>
              </form>
            )}
            {online && <p className="mt-1 text-[11px] text-slate-500">Shown on the leaderboard. 3 to 16 letters, numbers, spaces, - or _.</p>}
            {account.status !== 'signed-in' && (
              <div className="mt-4 space-y-2">
                <GoogleButton />
                <p className="text-center text-[11px] text-slate-500">Needed to buy skins and keep them on any device.</p>
                {!showEmail && <button className="w-full text-xs text-slate-400 underline underline-offset-4" onClick={() => setShowEmail(true)}>Use email and password instead</button>}
                {showEmail && <div className="flex gap-2 text-xs">
                  <button className={`rounded-full px-3 py-1 ${mode === 'link' ? 'bg-white/20' : ''}`} onClick={() => setMode('link')}>Create with email</button>
                  <button className={`rounded-full px-3 py-1 ${mode === 'signin' ? 'bg-white/20' : ''}`} onClick={() => setMode('signin')}>Sign in with email</button>
                </div>}
                {showEmail && <form
                  className="space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void signInEmail(email.trim(), pw, mode === 'link');
                  }}
                >
                  <label className="sr-only" htmlFor="email">Email</label>
                  <input id="email" type="email" autoComplete="email" className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required />
                  <label className="sr-only" htmlFor="pw">Password</label>
                  <input id="pw" type="password" autoComplete={mode === 'link' ? 'new-password' : 'current-password'} className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password (6+ characters)" minLength={6} required />
                  <div className="flex gap-2">
                    <button className="btn btn-primary grow py-2 text-sm" type="submit">{mode === 'link' ? 'Create account' : 'Sign in'}</button>
                    {mode === 'signin' && <button type="button" className="btn btn-ghost px-3 text-xs" onClick={() => email && void resetPassword(email)}>Forgot?</button>}
                  </div>
                </form>}
              </div>
            )}
            {account.status === 'signed-in' && (
              <button className="btn btn-ghost mt-3 w-full py-2 text-sm" onClick={() => void signOut()}>Sign out</button>
            )}
          </div>
        </section>
        <section>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Settings</h3>
          <div className="space-y-2">
            {toggle('Sound effects', settings.sfx, () => updateSettings({ sfx: !settings.sfx }))}
            {toggle('Music', settings.music, () => updateSettings({ music: !settings.music }))}
            {toggle('High quality graphics', settings.quality === 'high', () => updateSettings({ quality: settings.quality === 'high' ? 'low' : 'high' }), 'Shadows and more effects. Turn off for smoother play on older phones.')}
            {toggle('Reduced motion', settings.reducedMotion, () => updateSettings({ reducedMotion: !settings.reducedMotion }), 'No screen shake, fewer particles.')}
            {toggle('On-screen arrows', settings.dpad, () => updateSettings({ dpad: !settings.dpad }), 'Swipe anywhere works too.')}
          </div>
        </section>
        <section className="text-xs text-slate-400">
          <h3 className="mb-2 font-bold uppercase tracking-wider">Controls</h3>
          <p>Arrows or W/S to steer, A/D to turn left/right, Q/E to rotate the camera, Esc to pause. On touch screens, swipe.</p>
          <p className="mt-2">Hunter Snake is free. No ads, no trackers, no real-money purchases.</p>
        </section>
      </div>
    </Screen>
  );
}

export function GoogleButton({ label = 'Continue with Google', onDone }: { label?: string; onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn w-full bg-white py-3 text-slate-900 hover:bg-slate-100"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const ok = await signInGoogle();
        setBusy(false);
        if (ok) onDone?.();
      }}
    >
      <svg aria-hidden width="20" height="20" viewBox="0 0 48 48">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {busy ? 'Opening Google…' : label}
    </button>
  );
}

/** Shown when a guest tries to buy: buying and keeping skins needs a Google account. */
export function SignInPrompt() {
  const { signInPrompt, account } = useApp();
  if (!signInPrompt) return null;
  const close = () => askSignIn(null);
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 grid place-items-center bg-[#05070f]/75 p-4" onClick={close}>
      <div className="panel float-in w-full max-w-sm rounded-3xl p-6 text-center" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Sign in">
        <div className="flex justify-center"><span className="grid h-16 w-16 place-items-center rounded-full bg-white text-slate-900"><Globe size={28} strokeWidth={2} /></span></div>
        <h3 className="mt-3 text-lg font-extrabold">{signInPrompt}</h3>
        <p className="mt-2 text-sm text-slate-300">
          Your skins, coins, stars and trophies are saved to your Google account, so they follow you to any device.
          {account.status === 'guest' ? ' Everything you earned as a guest comes with you.' : ''}
        </p>
        <div className="mt-5">
          <GoogleButton onDone={close} />
        </div>
        {account.status === 'error' && <p className="mt-3 text-xs text-amber-300">{account.message}</p>}
        <button className="btn mt-2 w-full py-2 text-sm text-slate-400" onClick={close}>Not now</button>
      </div>
    </div>
  );
}
