import { useEffect, useState } from 'react';
import { api, type BoardResponse } from '../state/api.ts';
import { askSignIn, claimDailyReward, updateSettings, useApp } from '../state/store.ts';
import { ACHIEVEMENTS, canClaimDaily, levelsCleared, totalStars } from '../shared/progress.ts';
import { DAILY_REWARDS } from '../shared/catalog.ts';
import { LEVELS } from '../game/levels.ts';
import { rename, resetPassword, signInEmail, signInGoogle, signOut } from '../state/auth.ts';
import { play } from '../audio/sfx.ts';
import { Coin, Screen, StarIcon, Tabs, Toggle } from './common.tsx';
import { Award, CalendarCheck, Castle, Check, Crown, Flame, Gem, Link, Medal, Shield, Shirt, Sparkles, Star, Trophy, Users, UtensilsCrossed } from 'lucide-react';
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

  const value = (n: number) => <span className="num flex shrink-0 items-center gap-1.5 text-lg">{n.toLocaleString()}{board === 'stars' && <StarIcon size={18} />}</span>;
  const row = (e: { rank: number; name: string; value: number; me?: boolean }) => (
    <li key={e.rank + e.name} className={`flex min-h-[54px] items-center gap-4 px-3 ${e.me ? 'rounded-2xl bg-[#d5edbb]' : 'border-b-2 border-line last:border-0'}`}>
      <span className="num w-10 shrink-0 text-center text-lg text-ink-3">{e.rank}</span>
      <span className="grow truncate text-lg font-bold">{e.name}{e.me ? ' (you)' : ''}</span>
      {value(e.value)}
    </li>
  );
  const top = data?.entries.slice(0, 3) ?? [];
  return (
    <Screen title="Leaderboard" onBack={onBack}>
      <div className="flex shrink-0 flex-wrap items-center gap-3 px-3 pb-3 sm:px-5">
        <Tabs<Board>
          value={board}
          onChange={setBoard}
          tabs={[{ id: 'stars', label: 'Stars' }, { id: 'score', label: 'Total score' }, { id: 'weekly', label: 'This week' }, { id: 'level', label: 'One level' }]}
        />
        {board === 'level' && (
          <select className="field display min-w-0 grow text-base" value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-label="Level">
            {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.world}-{l.index} {l.name}</option>)}
          </select>
        )}
      </div>
      <div className="scroll-area min-h-[320px] grow px-3 pb-5 sm:px-5">
        {!online && !error && <p className="well mb-3 rounded-2xl px-4 py-3 text-base">You're playing offline, so your scores aren't on the board yet.</p>}
        {error && (
          <div className="grid justify-items-center gap-2 px-4 py-12 text-center">
            <Trophy size={52} strokeWidth={1.75} className="text-wood" />
            <p className="display text-2xl">The board is out of reach</p>
            <p className="max-w-[36ch] text-base text-ink-2">{error}. Your stars and scores are safe on this device.</p>
          </div>
        )}
        {!data && !error && <div aria-label="Loading" className="space-y-2">{Array.from({ length: 6 }, (_, i) => <div key={i} className="well h-[54px] rounded-2xl" />)}</div>}
        {data && data.entries.length === 0 && <p className="px-4 py-14 text-center text-lg text-ink-2">No scores yet. Clear a level and take first place.</p>}
        {top.length > 0 && (
          // the podium: second, first, third
          <ol className="mx-auto mb-4 grid max-w-[520px] grid-cols-3 items-end gap-2" aria-label="Top three">
            {[1, 0, 2].map((i) => {
              const e = top[i];
              if (!e) return <li key={i} />;
              const paint = ['#ffc43d', '#c9d2d6', '#e39a5c'][i]!;
              return (
                <li key={i} className="min-w-0 text-center" style={{ order: [1, 0, 2].indexOf(i) }}>
                  <p className="display truncate px-1 text-lg leading-tight">{e.name}</p>
                  {e.me && <p className="text-sm font-bold text-leaf-deep">You</p>}
                  <div className="mt-2 flex flex-col items-center rounded-t-[18px] pt-3" style={{ background: paint, height: [132, 100, 80][i], boxShadow: 'inset 0 6px 0 rgba(255,255,255,0.35)' }}>
                    <span className="num text-[34px] leading-none">{i + 1}</span>
                    <span className="mt-1">{value(e.value)}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {data && data.entries.length > 3 && <ol>{data.entries.slice(3).map(row)}</ol>}
        {data?.me && !data.entries.some((e) => e.me) && <ol className="mt-3">{row({ ...data.me, me: true })}</ol>}
        {data?.players !== undefined && data.players > 0 && <p className="mt-4 text-center text-[15px] text-ink-3">{data.players.toLocaleString()} {data.players === 1 ? 'player' : 'players'} ranked</p>}
      </div>
    </Screen>
  );
}

export function Trophies({ onBack }: { onBack: () => void }) {
  const { progress } = useApp();
  const got = ACHIEVEMENTS.filter((a) => progress.achievements.includes(a.id)).length;
  const facts: [string, string][] = [
    ['Stars', `${totalStars(progress)} of ${LEVELS.length * 3}`], ['Levels cleared', `${levelsCleared(progress)} of ${LEVELS.length}`],
    ['Castles eaten', progress.stats.castles.toLocaleString()], ['Best combo', `${progress.stats.bestCombo}x`],
  ];
  return (
    <Screen wide title="Trophies" onBack={onBack} right={<span className="num flex items-center gap-2 text-lg"><Trophy size={20} strokeWidth={2.5} className="text-honey-deep" />{got}<span className="text-ink-3">of {ACHIEVEMENTS.length}</span></span>}>
      <div className="scroll-area grow px-3 pb-5 sm:px-5">
        <dl className="well grid grid-cols-2 gap-y-3 rounded-[20px] px-2 py-4 sm:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse px-3"><dt className="text-[15px] font-bold text-ink-3">{k}</dt><dd className="num text-2xl leading-tight">{v}</dd></div>
          ))}
        </dl>
        <ul className="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((a) => {
            const done = progress.achievements.includes(a.id);
            const Icon = achIcon(a.id);
            return (
              <li key={a.id} className="flex items-center gap-3.5 border-b-2 border-line py-3">
                <span className={`grid h-[54px] w-[54px] shrink-0 place-items-center rounded-[17px] ${done ? 'bg-honey text-[#5a3404]' : 'bg-well text-[#a08660]'}`} style={{ boxShadow: `inset 0 -5px 0 ${done ? 'rgba(160,90,0,0.35)' : 'rgba(120,90,40,0.14)'}${done ? ', inset 0 3px 0 rgba(255,255,255,0.4)' : ''}` }}>
                  <Icon size={26} strokeWidth={2.25} />
                </span>
                <div className="min-w-0 grow">
                  <p className="display text-lg leading-tight">{a.name}</p>
                  <p className="text-[15px] leading-snug text-ink-2">{a.desc}</p>
                </div>
                {done ? <Check size={22} strokeWidth={3.5} className="shrink-0 text-leaf-deep" aria-label="Earned" /> : <Coin n={a.coins} className="shrink-0 text-base" />}
              </li>
            );
          })}
        </ul>
      </div>
    </Screen>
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
    <div className="scrim pointer-events-auto absolute inset-0 z-30 grid place-items-center p-4" onClick={onClose}>
      <div className="panel float-in w-full max-w-[480px] p-5 sm:p-7" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Daily reward">
        <h2 className="text-center text-[32px] leading-none">Daily reward</h2>
        <p className="mt-2 text-center text-base text-balance text-ink-2">Play every day and it grows. Miss a day and it starts over.</p>
        {/* a week of blocks; the seventh is the big one */}
        <ol className="mt-5 grid grid-cols-4 gap-2.5">
          {DAILY_REWARDS.map((c, i) => {
            const day = i + 1;
            const at = Math.min(7, next);
            const taken = day < at || (day === at && (!can || got !== null));
            const today = day === at && !taken;
            return (
              <li
                key={i}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-[18px] py-3 ${day === 7 ? 'col-span-2' : ''} ${today ? 'bg-honey' : taken ? 'bg-[#d5edbb]' : 'bg-well'}`}
                style={{ boxShadow: today ? 'inset 0 -5px 0 rgba(160,90,0,0.35), 0 0 0 4px #3b2415' : 'inset 0 -5px 0 rgba(120,90,40,0.16)' }}
              >
                <span className="text-sm font-bold text-ink-2">{today ? 'Today' : `Day ${day}`}</span>
                {taken ? <Check size={28} strokeWidth={3.5} className="text-leaf-deep" aria-label={`${c} coins, collected`} /> : <Coin n={c} className={day === 7 ? 'text-[26px]' : 'text-xl'} />}
              </li>
            );
          })}
        </ol>
        {got !== null ? (
          <p className="pop display mt-6 flex min-h-[58px] items-center justify-center gap-2 text-2xl">You got <Coin n={got} /></p>
        ) : can ? (
          <button
            className="btn btn-gold mt-6 min-h-[58px] w-full text-xl"
            autoFocus
            onClick={async () => {
              const c = await claimDailyReward();
              if (c) {
                play('buy');
                setGot(c);
              }
            }}
          >
            Claim <Coin n={DAILY_REWARDS[Math.min(7, next) - 1]!} />
          </button>
        ) : (
          <p className="mt-6 text-center text-lg font-bold">Claimed. Day {Math.min(7, streak + 1)} opens tomorrow.</p>
        )}
        <button className="btn btn-plain mt-2 w-full text-base" onClick={onClose}>Close</button>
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
  return (
    <Screen title="Profile & settings" onBack={onBack}>
      <div className="scroll-area grow space-y-7 px-3 pt-1 pb-6 sm:px-5">
        <section>
          <div className="tile p-4 sm:p-5">
            <p className="text-base">
              {account.status === 'signed-in' && <>Signed in{account.email ? <> as <b>{account.email}</b></> : null}. Your progress is saved online.</>}
              {account.status === 'guest' && <>Playing as a guest. Sign in to buy skins and keep everything on any device. What you've earned so far comes with you.</>}
              {account.status === 'connecting' && <>Connecting…</>}
              {account.status === 'offline' && <>Playing offline. Progress is saved on this device only.</>}
              {account.status === 'error' && <>Online saving isn't working: {account.message}. Progress is saved on this device.</>}
            </p>
            {online && (
              <form
                className="mt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void rename(name.trim());
                }}
              >
                <label className="display text-base" htmlFor="pname">Name on the leaderboard</label>
                <div className="mt-1.5 flex gap-2.5">
                  <input id="pname" className="field min-w-0 grow text-base" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} aria-describedby="pname-hint" />
                  <button className="btn px-5 text-base" type="submit">Save name</button>
                </div>
                <p id="pname-hint" className="mt-2 text-sm text-ink-3">3 to 16 letters, numbers, spaces, - or _</p>
              </form>
            )}
            {account.status !== 'signed-in' && (
              <div className="mt-5">
                <GoogleButton />
                {!showEmail && <button className="btn btn-plain mt-2 w-full text-base" onClick={() => setShowEmail(true)}>Use email instead</button>}
                {showEmail && (
                  <form
                    className="mt-5 space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void signInEmail(email.trim(), pw, mode === 'link');
                    }}
                  >
                    <Tabs<'link' | 'signin'> value={mode} onChange={setMode} tabs={[{ id: 'link', label: 'New account' }, { id: 'signin', label: 'I have one' }]} />
                    <div>
                      <label className="display text-base" htmlFor="email">Email</label>
                      <input id="email" type="email" autoComplete="email" className="field mt-1.5 w-full text-base" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div>
                      <label className="display text-base" htmlFor="pw">Password</label>
                      <input id="pw" type="password" autoComplete={mode === 'link' ? 'new-password' : 'current-password'} className="field mt-1.5 w-full text-base" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="6 characters or more" minLength={6} required />
                    </div>
                    <button className="btn btn-primary w-full text-lg" type="submit">{mode === 'link' ? 'Create account' : 'Sign in'}</button>
                    {mode === 'signin' && <button type="button" className="btn btn-plain w-full text-base" onClick={() => email && void resetPassword(email)}>Email me a new password</button>}
                  </form>
                )}
              </div>
            )}
            {account.status === 'signed-in' && <button className="btn mt-5 w-full text-base" onClick={() => void signOut()}>Sign out</button>}
          </div>
        </section>
        <section>
          <h3 className="text-xl">Settings</h3>
          <div className="mt-1 divide-y-2 divide-line">
            <Toggle label="Sound effects" on={settings.sfx} onChange={() => updateSettings({ sfx: !settings.sfx })} />
            <Toggle label="Music" on={settings.music} onChange={() => updateSettings({ music: !settings.music })} />
            <Toggle label="High quality graphics" hint="Turn off for smoother play on older phones." on={settings.quality === 'high'} onChange={() => updateSettings({ quality: settings.quality === 'high' ? 'low' : 'high' })} />
            <Toggle label="Reduced motion" hint="No screen shake and fewer particles." on={settings.reducedMotion} onChange={() => updateSettings({ reducedMotion: !settings.reducedMotion })} />
            <Toggle label="On-screen arrows" hint="Swiping works too." on={settings.dpad} onChange={() => updateSettings({ dpad: !settings.dpad })} />
          </div>
        </section>
        <section>
          <h3 className="text-xl">Controls</h3>
          <dl className="mt-1 divide-y-2 divide-line text-base">
            {[['Steer', 'Arrow keys, W and S, or swipe'], ['Turn left or right', 'A and D'], ['Rotate the camera', 'Q and E'], ['Pause', 'Esc']].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-2.5"><dt className="font-bold">{k}</dt><dd className="text-right text-ink-2">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-4 text-[15px] text-ink-3">Hunter Snake is free. No ads, no trackers, no real-money purchases.</p>
        </section>
      </div>
    </Screen>
  );
}

export function GoogleButton({ label = 'Continue with Google', onDone }: { label?: string; onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn min-h-[54px] w-full text-lg"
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
    <div className="scrim pointer-events-auto absolute inset-0 z-50 grid place-items-center p-4" onClick={close}>
      <div className="panel float-in w-full max-w-[420px] p-6 text-center sm:p-7" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Sign in">
        <h2 className="text-[26px] leading-tight text-balance">{signInPrompt}</h2>
        <p className="mt-3 text-base text-ink-2">
          Skins, coins, stars and trophies follow your Google account to any device.
          {account.status === 'guest' ? " What you've earned as a guest comes with you." : ''}
        </p>
        <div className="mt-6"><GoogleButton onDone={close} /></div>
        {account.status === 'error' && <p className="mt-3 text-[15px] font-bold text-brick">{account.message}</p>}
        <button className="btn btn-plain mt-2 w-full text-base" onClick={close}>Not now</button>
      </div>
    </div>
  );
}
