import { useEffect, useState } from 'react';
import { api, type BoardResponse } from '../state/api.ts';
import { askSignIn, claimDailyReward, updateSettings, useApp } from '../state/store.ts';
import { ACHIEVEMENTS, canClaimDaily, levelsCleared, totalStars } from '../shared/progress.ts';
import { DAILY_REWARDS } from '../shared/catalog.ts';
import { LEVELS } from '../game/levels.ts';
import { rename, resetPassword, signInEmail, signInGoogle, signOut } from '../state/auth.ts';
import { play } from '../audio/sfx.ts';
import { Burst, Coin, Screen, StarIcon, Stars, Tabs, Toggle, WorldEmblem } from './common.tsx';
import { useChallenge } from './Today.tsx';
import { GameIcon, TROPHY_PAINT } from './icons.tsx';
import { Award, CalendarCheck, Castle, Check, Crown, Flame, Gem, Link, Medal, Shield, Shirt, Sparkles, Star, Trophy, Users, UtensilsCrossed } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ACH_ICON: [RegExp, LucideIcon][] = [
  [/^first$/, Castle], [/^realm|^world/, Crown], [/^allbosses$/, Trophy], [/^star/, Star], [/^castles/, UtensilsCrossed],
  [/^hunt/, Users], [/^foes/, Flame], [/^gems/, Gem], [/^combo/, Link], [/^flawless/, Shield], [/^score/, Sparkles],
  [/^wins/, Medal], [/^owned/, Shirt], [/^streak/, CalendarCheck],
];
const achIcon = (id: string): LucideIcon => ACH_ICON.find(([r]) => r.test(id))?.[1] ?? Award;

type Board = 'stars' | 'score' | 'weekly' | 'level' | 'daily';

export function Leaderboard({ onBack, initial = 'stars' }: { onBack: () => void; initial?: Board }) {
  const { account } = useApp();
  const [board, setBoard] = useState<Board>(initial);
  const [level, setLevel] = useState(1);
  const [data, setData] = useState<BoardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const online = account.status === 'guest' || account.status === 'signed-in';

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    (board === 'daily' ? api.dailyBoard() : api.board(board, board === 'level' ? level : undefined))
      .then((d) => live && setData(d))
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : 'Could not load the leaderboard'));
    return () => {
      live = false;
    };
  }, [board, level, account.uid]);

  const value = (n: number) => <span className="num flex shrink-0 items-center gap-1.5 text-lg">{n.toLocaleString()}{board === 'stars' && <StarIcon size={18} />}</span>;
  const row = (e: { rank: number; name: string; value: number; me?: boolean }) => (
    <li key={e.rank + e.name} className={`flex min-h-[58px] items-center gap-3 rounded-2xl px-3 ${e.me ? 'bg-[#d5edbb] shadow-[inset_0_0_0_2px_#62c24a]' : 'odd:bg-well/60'}`}>
      <span className="num w-9 shrink-0 text-center text-lg text-ink-3">{e.rank}</span>
      <Avatar name={e.name} />
      <span className="grow truncate text-lg font-bold">{e.name}{e.me ? ' (you)' : ''}</span>
      {value(e.value)}
    </li>
  );
  const top = data?.entries.slice(0, 3) ?? [];
  return (
    <Screen title="Leaderboard" icon="trophy" onBack={onBack}>
      <div className="flex shrink-0 flex-wrap items-center gap-3 px-3 pb-3 sm:px-5">
        <Tabs<Board>
          value={board}
          onChange={setBoard}
          tabs={[{ id: 'daily', label: 'Daily' }, { id: 'stars', label: 'Stars' }, { id: 'score', label: 'Total score' }, { id: 'weekly', label: 'This week' }, { id: 'level', label: 'One level' }]}
        />
        {board === 'level' && (
          <select className="field display min-w-0 grow text-base" value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-label="Level">
            {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.world}-{l.index} {l.name}</option>)}
          </select>
        )}
      </div>
      <div className="scroll-area min-h-[320px] grow px-3 pb-5 sm:px-5">
        {board === 'daily' && <DailyHeader />}
        {!online && !error && <p className="well mb-3 rounded-2xl px-4 py-3 text-base">You're playing offline, so your scores aren't on the board yet.</p>}
        {error && (
          <div className="grid justify-items-center gap-2 px-4 py-12 text-center">
            <GameIcon name="trophy" size={72} className="opacity-80 grayscale-[0.4]" />
            <p className="display mt-2 text-2xl">The board is out of reach</p>
            <p className="max-w-[36ch] text-base text-ink-2">{error}. Your stars and scores are safe on this device.</p>
          </div>
        )}
        {!data && !error && <div aria-label="Loading" role="status" className="space-y-2">{Array.from({ length: 6 }, (_, i) => <div key={i} className="well shine-sweep h-[58px] rounded-2xl" style={{ opacity: 1 - i * 0.12 }} />)}</div>}
        {data && data.entries.length === 0 && (
          <div className="grid justify-items-center gap-2 px-4 py-12 text-center">
            <GameIcon name="crown" size={64} />
            <p className="display mt-1 text-2xl">First place is empty</p>
            <p className="text-base text-ink-2">Clear a level and take it.</p>
          </div>
        )}
        {top.length > 0 && (
          // the podium: second, first, third
          <ol className="mx-auto mb-4 grid max-w-[520px] grid-cols-3 items-end gap-2" aria-label="Top three">
            {[1, 0, 2].map((i) => {
              const e = top[i];
              if (!e) return <li key={i} />;
              const paint = [TROPHY_PAINT.gold, TROPHY_PAINT.silver, TROPHY_PAINT.bronze][i]!;
              return (
                <li key={i} className="float-in min-w-0 text-center" style={{ order: [1, 0, 2].indexOf(i), animationDelay: `${[0.16, 0.08, 0.24][i]}s` }}>
                  <div className="flex flex-col items-center">
                    {i === 0 && <GameIcon name="crown" size={34} className="-mb-2" />}
                    <Avatar name={e.name} size={i === 0 ? 56 : 46} ring={paint.base} />
                  </div>
                  <p className="display mt-1 truncate px-1 text-lg leading-tight">{e.name}</p>
                  {e.me && <p className="text-sm font-bold text-leaf-deep">You</p>}
                  <div className="mt-2 flex flex-col items-center rounded-t-[18px] pt-3" style={{ background: `linear-gradient(180deg, ${paint.top}, ${paint.base} 45%)`, height: [128, 96, 78][i], boxShadow: `inset 0 4px 0 rgba(255,255,255,0.45), inset 0 -8px 0 rgba(0,0,0,0.08), 0 4px 0 ${paint.edge}` }}>
                    <span className="num text-[34px] leading-none" style={{ color: paint.edge }}>{i + 1}</span>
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

/** A medal: gold with a ribbon once earned, a dull clay disc before. */
function MedalBadge({ icon: Icon, done, size = 60 }: { icon: LucideIcon; done: boolean; size?: number }) {
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden>
      {done && (
        <svg viewBox="0 0 60 60" className="absolute inset-0 overflow-visible">
          <path d="M18 34L10 58L19 53L24 60L30 40Z" fill="#e44d33" />
          <path d="M42 34L50 58L41 53L36 60L30 40Z" fill="#4aa8e8" />
        </svg>
      )}
      <span
        className="relative grid place-items-center rounded-full"
        style={{
          width: size * 0.86, height: size * 0.86, color: done ? '#7a4306' : '#a08660',
          background: done ? 'radial-gradient(circle at 35% 28%, #fff3c4 0%, #ffc43d 45%, #e59c17 100%)' : 'radial-gradient(circle at 35% 28%, #fbf1dc 0%, #e8d6b0 60%)',
          boxShadow: done ? 'inset 0 0 0 3px #ffd867, inset 0 -5px 0 rgba(140,70,0,0.35), 0 4px 0 #b86e08' : 'inset 0 -4px 0 rgba(120,90,40,0.18), 0 3px 0 #c9a873',
        }}
      >
        <Icon size={size * 0.4} strokeWidth={2.5} />
      </span>
    </span>
  );
}

export function Trophies({ onBack }: { onBack: () => void }) {
  const { progress } = useApp();
  const got = ACHIEVEMENTS.filter((a) => progress.achievements.includes(a.id)).length;
  const facts: [string, string][] = [
    ['Stars', `${totalStars(progress)} of ${LEVELS.length * 3}`], ['Levels cleared', `${levelsCleared(progress)} of ${LEVELS.length}`],
    ['Castles eaten', progress.stats.castles.toLocaleString()], ['Best combo', `${progress.stats.bestCombo}x`],
  ];
  // earned first, then the rest by reward
  const list = [...ACHIEVEMENTS].sort((a, b) => Number(progress.achievements.includes(b.id)) - Number(progress.achievements.includes(a.id)) || a.coins - b.coins);
  return (
    <Screen wide title="Trophies" icon="medal" onBack={onBack} right={<span className="num flex items-center gap-2 text-lg"><GameIcon name="trophy" size={26} />{got}<span className="text-ink-3">of {ACHIEVEMENTS.length}</span></span>}>
      <div className="scroll-area grow px-3 pb-5 sm:px-5">
        <div className="well rounded-[20px] px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <p className="display text-lg">Cabinet</p>
            <p className="num text-base text-ink-2">{Math.round((got / ACHIEVEMENTS.length) * 100)}%</p>
          </div>
          <div className="mt-2 h-3.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={ACHIEVEMENTS.length} aria-valuenow={got} aria-label="Trophies earned">
            <div className="h-full rounded-full" style={{ width: `${(got / ACHIEVEMENTS.length) * 100}%`, background: 'linear-gradient(#ffe07a, #ffc43d 60%)', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.12)' }} />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-y-3 sm:grid-cols-4">
            {facts.map(([k, v]) => (
              <div key={k} className="flex flex-col-reverse"><dt className="text-[15px] font-bold text-ink-3">{k}</dt><dd className="num text-2xl leading-tight">{v}</dd></div>
            ))}
          </dl>
        </div>
        <ul className="stagger mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => {
            const done = progress.achievements.includes(a.id);
            return (
              <li key={a.id} className={`flex items-center gap-3.5 rounded-[20px] p-3 ${done ? 'bg-[#fff0c2] shadow-[inset_0_0_0_2px_#ffd867,0_4px_0_#e8b64a]' : 'tile'}`}>
                <MedalBadge icon={achIcon(a.id)} done={done} />
                <div className="min-w-0 grow">
                  <p className="display text-lg leading-tight">{a.name}</p>
                  <p className="text-[15px] leading-snug text-ink-2">{a.desc}</p>
                </div>
                {done ? <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-leaf text-[#0f2e0c]" aria-label="Earned"><Check size={19} strokeWidth={3.5} /></span> : <Coin n={a.coins} className="shrink-0 text-base" />}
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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="scrim pointer-events-auto absolute inset-0 z-30 grid place-items-center overflow-y-auto p-4" onClick={onClose}>
      <div className="panel float-in relative mt-8 w-full max-w-[480px] px-5 pt-11 pb-4 sm:px-7" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Daily reward">
        <div className="absolute inset-x-0 -top-7 flex justify-center"><h2 className="ribbon text-[28px]">Daily reward</h2></div>
        <p className="text-center text-base text-balance text-ink-2">Come back every day and it grows. Miss a day and it starts over.</p>
        {/* a week of blocks; the seventh is the chest */}
        <ol className="stagger mt-5 grid grid-cols-4 gap-2.5">
          {DAILY_REWARDS.map((c, i) => {
            const day = i + 1;
            const at = Math.min(7, next);
            const taken = day < at || (day === at && (!can || got !== null));
            const today = day === at && !taken;
            const chest = day === 7;
            return (
              <li
                key={i}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-[18px] pt-2 pb-2.5 ${chest ? 'col-span-2' : ''}`}
                style={{
                  background: today ? 'linear-gradient(#ffe285, #ffc43d 60%)' : taken ? '#d5edbb' : chest ? '#fff0c2' : 'var(--color-well)',
                  boxShadow: today ? 'inset 0 -5px 0 rgba(160,90,0,0.35), 0 0 0 4px #3b2415, 0 0 0 8px rgba(255,196,61,0.35)' : 'inset 0 -5px 0 rgba(120,90,40,0.16)',
                }}
                aria-label={`Day ${day}: ${c} coins${taken ? ', collected' : today ? ', today' : ''}`}
              >
                <span className="text-sm font-bold text-ink-2">{today ? 'Today' : `Day ${day}`}</span>
                <span className={`relative grid place-items-center ${today ? 'breathe' : ''}`}>
                  <GameIcon name={chest ? 'chest' : 'coin'} size={chest ? 52 : 34} className={taken ? 'opacity-45' : ''} />
                  {taken && <span className="absolute inset-0 grid place-items-center"><span className="grid h-7 w-7 place-items-center rounded-full bg-leaf text-[#0f2e0c] shadow-[0_0_0_3px_#d5edbb]"><Check size={17} strokeWidth={3.5} /></span></span>}
                </span>
                <span className="num text-base">{c}</span>
              </li>
            );
          })}
        </ol>
        {got !== null ? (
          <p className="relative mt-6 flex min-h-[64px] items-center justify-center gap-2">
            <Burst n={16} dist={110} />
            <span className="pop display flex items-center gap-2 text-[28px]">+<Coin n={got} size={40} /></span>
          </p>
        ) : can ? (
          <button
            className="btn btn-gold btn-hero mt-6 min-h-[64px] w-full text-[24px]"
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
          <p className="mt-6 flex items-center justify-center gap-2 text-center text-lg font-bold"><CalendarCheck size={22} strokeWidth={2.5} className="text-leaf-deep" />Claimed. Day {Math.min(7, streak + 1)} opens tomorrow.</p>
        )}
        <button className="btn btn-plain mt-2 w-full text-base" onClick={onClose} autoFocus={!can}>Close</button>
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
            <div className="mb-4 flex items-center gap-4">
              <Avatar name={account.name ?? 'Guest'} size={64} ring={account.status === 'signed-in' ? '#62c24a' : '#e2cda3'} />
              <div className="min-w-0">
                <p className="display truncate text-[24px] leading-tight">{account.name ?? (online ? 'Guest' : 'Player')}</p>
                <p className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-bold ${account.status === 'signed-in' ? 'bg-[#d5edbb] text-leaf-deep' : 'bg-well text-ink-2'}`}>
                  <span className={`h-2 w-2 rounded-full ${account.status === 'signed-in' ? 'bg-leaf-deep' : account.status === 'error' ? 'bg-brick' : 'bg-ink-3'}`} aria-hidden />
                  {account.status === 'signed-in' ? 'Google account' : account.status === 'guest' ? 'Guest' : account.status === 'connecting' ? 'Connecting' : account.status === 'error' ? 'Not saving online' : 'Offline'}
                </p>
              </div>
            </div>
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
  const { signInError } = useApp();
  return (
    <>
    <button
      className="btn min-h-[56px] w-full text-lg"
      disabled={busy}
      aria-busy={busy}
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
    {/* stays until the next try: a message that slips away leaves people stuck */}
    {signInError && !busy && <p role="alert" className="mt-3 rounded-2xl bg-[#ffe3dc] px-4 py-3 text-left text-base font-bold text-[#8f2413]">{signInError}</p>}
    </>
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
        <GameIcon name="bag" size={64} className="mx-auto mb-3" />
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

const AVATAR = ['#62c24a', '#4aa8e8', '#e0609f', '#f7ad2b', '#e44d33', '#18a98f', '#8b6cf0', '#ff8a3c'];
/** A round badge with the player's first letter, in a colour picked from their name. */
export function Avatar({ name, size = 38, ring }: { name: string; size?: number; ring?: string }) {
  const h = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const c = AVATAR[h % AVATAR.length]!;
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full font-display text-white" style={{ width: size, height: size, fontSize: size * 0.46, background: `radial-gradient(circle at 35% 28%, color-mix(in srgb, ${c} 55%, #fff), ${c} 60%)`, boxShadow: `inset 0 -${size * 0.08}px 0 rgba(0,0,0,0.18)${ring ? `, 0 0 0 3px ${ring}` : ''}`, WebkitTextStroke: `${size * 0.05}px rgba(0,0,0,0.25)`, paintOrder: 'stroke fill' }}>
      {(name.trim()[0] ?? '?').toUpperCase()}
    </span>
  );
}

/** Above the daily board: today's challenge, the same for everyone. */
function DailyHeader() {
  const ch = useChallenge();
  return (
    <div className="tile mb-3 flex items-center gap-3 p-3">
      <WorldEmblem world={ch.level.world} size={44} />
      <div className="min-w-0">
        <p className="text-sm font-bold text-ink-3">Today's challenge</p>
        <p className="display truncate text-lg leading-tight">{ch.level.name}</p>
      </div>
      {ch.cleared && <span className="ml-auto shrink-0"><Stars n={ch.stars} size={18} /></span>}
    </div>
  );
}
