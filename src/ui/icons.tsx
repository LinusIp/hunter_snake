import { useId, useState, type ReactNode } from 'react';
import { ART } from './art.ts';

/**
 * Game icons drawn as little clay toys: an extruded lower edge, a soft top-lit body and a shine.
 * Each one is replaced by its Tripo picture from public/ui/ when that is listed in art.ts,
 * and falls back to this drawing if the picture is missing or fails to load.
 */
export type IconName =
  | 'coin' | 'star' | 'star-empty' | 'heart' | 'heart-empty' | 'egg' | 'gem' | 'key' | 'lock' | 'gift' | 'trophy'
  | 'crown' | 'skull' | 'medal' | 'chest' | 'bolt' | 'shield' | 'magnet' | 'snail' | 'flame' | 'clock' | 'bag' | 'shard' | 'calendar' | 'wing' | 'target';

type Paint = { top: string; base: string; edge: string };
const P: Record<string, Paint> = {
  gold: { top: '#ffe07a', base: '#ffc43d', edge: '#b86e08' },
  red: { top: '#ff8a72', base: '#e44d33', edge: '#8f2413' },
  cream: { top: '#ffffff', base: '#fff1d2', edge: '#b98a52' },
  dull: { top: '#f3e6c8', base: '#e2cda3', edge: '#b39366' },
  wood: { top: '#c08450', base: '#96602f', edge: '#5c361a' },
  blue: { top: '#8fd0ff', base: '#4aa8e8', edge: '#1f6da3' },
  pink: { top: '#ff9cc9', base: '#e0609f', edge: '#95275f' },
  coral: { top: '#ffb3a5', base: '#f08a78', edge: '#a64332' },
  mint: { top: '#a9f0e2', base: '#6fd3c0', edge: '#2d8b79' },
  orange: { top: '#ffc27a', base: '#ff8a3c', edge: '#b24d0c' },
  green: { top: '#9be27f', base: '#62c24a', edge: '#2f7d2c' },
  silver: { top: '#f3f6f7', base: '#c9d2d6', edge: '#7b8a91' },
  bronze: { top: '#f7c08f', base: '#e39a5c', edge: '#9a5624' },
};

/** One clay part: the shape drawn three times, as its lower edge, its body and (optionally) a shine. */
function Part({ d, paint, id, shine, depth = 2.6 }: { d: string; paint: Paint; id: string; shine?: string; depth?: number }) {
  return (
    <>
      <path d={d} fill={paint.edge} transform={`translate(0 ${depth})`} />
      <path d={d} fill={`url(#${id})`} stroke={paint.edge} strokeWidth={1.4} strokeLinejoin="round" />
      {shine && <path d={shine} fill="#fff" opacity={0.55} />}
    </>
  );
}

function Grad({ id, paint }: { id: string; paint: Paint }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={paint.top} />
      <stop offset="0.6" stopColor={paint.base} />
    </linearGradient>
  );
}

const STAR = 'M24 6L29.6 17.8L42.5 19.5L33 28.4L35.5 41.3L24 35L12.5 41.3L15 28.4L5.5 19.5L18.4 17.8Z';
const HEART = 'M24 41C11 32 5 25 5 17.5C5 11.5 9.5 7 15 7C19 7 22 9.2 24 12.5C26 9.2 29 7 33 7C38.5 7 43 11.5 43 17.5C43 25 37 32 24 41Z';

function draw(name: IconName, u: string): { defs: [string, Paint][]; body: ReactNode } {
  const g = (k: string) => `${u}-${k}`;
  switch (name) {
    case 'coin':
      return {
        defs: [['a', P.gold!]],
        body: (
          <>
            <Part d="M24 5a19 19 0 1 0 0.01 0Z" paint={P.gold!} id={g('a')} depth={3.2} />
            <circle cx="24" cy="24" r="12.5" fill="none" stroke="#b86e08" strokeWidth="2" opacity="0.55" />
            <path d="M15.5 30.5V20.5L19.8 24.5L24 17L28.2 24.5L32.5 20.5V30.5Z" fill="#b86e08" strokeLinejoin="round" stroke="#b86e08" strokeWidth="1.6" transform="translate(0 1.4)" />
            <path d="M15.5 30.5V20.5L19.8 24.5L24 17L28.2 24.5L32.5 20.5V30.5Z" fill="#ffe285" strokeLinejoin="round" stroke="#d8900f" strokeWidth="1.6" />
            <path d="M12 15a14 14 0 0 1 9-6" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
          </>
        ),
      };
    case 'star':
    case 'star-empty': {
      const p = name === 'star' ? P.gold! : P.dull!;
      return {
        defs: [['a', p]],
        body: <Part d={STAR} paint={p} id={g('a')} shine={name === 'star' ? 'M17 20.5c2-1 4-1.2 5.5-0.8l-1.2 3c-1.6-0.3-3 0-4.3 0.5Z' : undefined} depth={3} />,
      };
    }
    case 'heart':
    case 'heart-empty': {
      const p = name === 'heart' ? P.red! : P.dull!;
      return { defs: [['a', p]], body: <Part d={HEART} paint={p} id={g('a')} shine={name === 'heart' ? 'M10 15c0.5-3 3-5 6-5c1 0 1.5 1.5 0.2 1.9c-2 0.6-3.4 2-3.8 3.8c-0.4 1.4-2.6 1-2.4-0.7Z' : undefined} /> };
    }
    case 'egg':
      return {
        defs: [['a', P.cream!]],
        body: (
          <>
            <Part d="M24 5C33 5 39 20 39 28C39 37 32 43 24 43C16 43 9 37 9 28C9 20 15 5 24 5Z" paint={P.cream!} id={g('a')} />
            {[[18, 20, 2.6], [28, 16, 2], [30, 30, 3], [19, 33, 2.2], [25, 25, 1.6]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#7fcf63" />)}
            <ellipse cx="17" cy="14" rx="3" ry="4.5" fill="#fff" opacity="0.8" transform="rotate(25 17 14)" />
          </>
        ),
      };
    case 'shard':
      return {
        defs: [['a', P.cream!]],
        body: (
          <>
            <Part d="M11 22L16 17L20 23L25 16L30 22L35 17L38 22C39 25 39 27 39 29C39 37 32 43 24 43C16 43 9 37 9 29C9 27 9.5 24.5 11 22Z" paint={P.cream!} id={g('a')} />
            {[[18, 31, 2.6], [29, 27, 2.2], [26, 37, 2]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#7fcf63" />)}
            <path d="M14 27c0-2 1-3.5 2.5-4.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.8" />
          </>
        ),
      };
    case 'calendar':
      return {
        defs: [['a', P.cream!], ['b', P.red!]],
        body: (
          <>
            <Part d="M9 12H39a3 3 0 0 1 3 3V39a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V15a3 3 0 0 1 3-3Z" paint={P.cream!} id={g('a')} />
            <Part d="M9 12H39a3 3 0 0 1 3 3V21H6V15a3 3 0 0 1 3-3Z" paint={P.red!} id={g('b')} depth={1.4} />
            <path d="M15 7v8M33 7v8" stroke="#5c361a" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M24 25.5l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7Z" fill="#ffc43d" stroke="#b86e08" strokeWidth="1" strokeLinejoin="round" />
          </>
        ),
      };
    case 'wing':
      return {
        defs: [['a', P.blue!], ['b', P.cream!]],
        body: (
          <>
            <Part d="M7 31C7 18 18 7 35 7C39 7 42 8 43 9.5C37 11.5 33 14.5 31 18C36 17 40 18 42 20C36 21.5 31 24.5 29 27.5C32 27.5 35 28.5 37 30.5C31 31.5 26 33.5 23 36.5C19 41 7 41 7 31Z" paint={P.blue!} id={g('a')} shine="M12 27c0-7 5-13 12-15.5c1-.3 1.4 1 .5 1.5C18 16 14.5 21 14 27c-.1 1.5-2 1.5-2 0Z" />
            <path d="M15 33c3-6 9-10 16-12M14 28c3-7 9-12 17-14" stroke="#1f6da3" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.5" />
          </>
        ),
      };
    case 'target':
      return {
        defs: [['a', P.red!], ['b', P.cream!]],
        body: (
          <>
            <Part d="M24 5a19 19 0 1 0 0.01 0Z" paint={P.red!} id={g('a')} />
            <circle cx="24" cy="24" r="13" fill="#fff6e1" />
            <circle cx="24" cy="24" r="8" fill="#e44d33" />
            <circle cx="24" cy="24" r="3.4" fill="#fff6e1" />
            <path d="M11 17c1.5-4 4.5-7 8.5-8.4" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.7" />
          </>
        ),
      };
    case 'gem':
      return {
        defs: [['a', P.pink!]],
        body: (
          <>
            <Part d="M14 8H34L43 19L24 42L5 19Z" paint={P.pink!} id={g('a')} />
            <path d="M5 19H43M14 8L19 19L24 42L29 19L34 8M19 19L24 8L29 19" stroke="#95275f" strokeWidth="1.3" strokeLinejoin="round" fill="none" opacity="0.5" />
            <path d="M15 10L12 17H17Z" fill="#fff" opacity="0.75" />
          </>
        ),
      };
    case 'key':
      return {
        defs: [['a', P.gold!]],
        body: (
          <>
            <Part d="M21 20.5H42V27H38V32H33V27H21Z" paint={P.gold!} id={g('a')} />
            <Part d="M15 11a12.5 12.5 0 1 0 0.01 0Z" paint={P.gold!} id={g('a')} />
            <circle cx="15" cy="23.5" r="4.6" fill="#b86e08" />
            <path d="M7.5 19c0.8-2.6 2.6-4.4 5-5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.6" />
          </>
        ),
      };
    case 'lock':
      return {
        defs: [['a', P.cream!], ['b', P.wood!]],
        body: (
          <>
            <Part d="M14 22V16a10 10 0 0 1 20 0V22H28.5V16a4.5 4.5 0 0 0-9 0V22Z" paint={P.cream!} id={g('a')} />
            <Part d="M11 21H37a3 3 0 0 1 3 3V38a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V24a3 3 0 0 1 3-3Z" paint={P.wood!} id={g('b')} shine="M12 25h14v2.5H12Z" />
            <path d="M24 29a3 3 0 0 1 1.6 5.5V37h-3.2V34.5A3 3 0 0 1 24 29Z" fill="#3b2415" />
          </>
        ),
      };
    case 'gift':
      return {
        defs: [['a', P.gold!], ['b', P.red!]],
        body: (
          <>
            <Part d="M9 20H39V39a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3Z" paint={P.gold!} id={g('a')} />
            <Part d="M6 14a2 2 0 0 1 2-2H40a2 2 0 0 1 2 2V21H6Z" paint={P.gold!} id={g('a')} shine="M9 14h20v2H9Z" />
            <path d="M21 12H27V42H21Z" fill={`url(#${g('b')})`} />
            <Part d="M24 12C19 4 11 5 12 9.5C13 13 20 12.5 24 12ZM24 12C29 4 37 5 36 9.5C35 13 28 12.5 24 12Z" paint={P.red!} id={g('b')} depth={1.6} />
          </>
        ),
      };
    case 'trophy':
      return {
        defs: [['a', P.gold!], ['b', P.wood!]],
        body: (
          <>
            <path d="M12 12H7a5 5 0 0 0 5 11M36 12h5a5 5 0 0 1-5 11" stroke="#b86e08" strokeWidth="4" fill="none" strokeLinecap="round" />
            <Part d="M11 6H37V16C37 24 31 30 24 30C17 30 11 24 11 16Z" paint={P.gold!} id={g('a')} shine="M15 10h3v8c0 2-1 2-2 1c-0.8-0.8-1-2-1-3Z" />
            <path d="M21 29H27L28 35H20Z" fill="#c98210" />
            <Part d="M14 35H34a2 2 0 0 1 2 2V42H12V37a2 2 0 0 1 2-2Z" paint={P.wood!} id={g('b')} depth={2} />
          </>
        ),
      };
    case 'crown':
      return {
        defs: [['a', P.gold!]],
        body: (
          <>
            <Part d="M6 16L15 24L24 9L33 24L42 16L38 38H10Z" paint={P.gold!} id={g('a')} shine="M11 22l3 3-1.5 8h-2Z" />
            <circle cx="24" cy="31" r="3.4" fill="#e44d33" stroke="#8f2413" strokeWidth="1" />
            <circle cx="15" cy="32" r="2.4" fill="#4aa8e8" stroke="#1f6da3" strokeWidth="1" />
            <circle cx="33" cy="32" r="2.4" fill="#4aa8e8" stroke="#1f6da3" strokeWidth="1" />
          </>
        ),
      };
    case 'skull':
      return {
        defs: [['a', P.cream!]],
        body: (
          <>
            <Part d="M24 5C35 5 42 12 42 21C42 27 39 30 35 32V38a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V32C9 30 6 27 6 21C6 12 13 5 24 5Z" paint={P.cream!} id={g('a')} shine="M12 17c1-4 4-7 8-8" />
            <ellipse cx="16.5" cy="22" rx="5" ry="5.6" fill="#3b2415" />
            <ellipse cx="31.5" cy="22" rx="5" ry="5.6" fill="#3b2415" />
            <circle cx="18" cy="20.4" r="1.6" fill="#fff" />
            <circle cx="33" cy="20.4" r="1.6" fill="#fff" />
            <path d="M22 30l2-3 2 3Z" fill="#3b2415" />
            <path d="M19 41v-4M24 41v-4M29 41v-4" stroke="#b98a52" strokeWidth="1.6" strokeLinecap="round" />
          </>
        ),
      };
    case 'medal':
      return {
        defs: [['a', P.gold!]],
        body: (
          <>
            <path d="M13 3H21L27 20H19Z" fill="#e44d33" />
            <path d="M35 3H27L21 20H29Z" fill="#4aa8e8" />
            <Part d="M24 17a12.5 12.5 0 1 0 0.01 0Z" paint={P.gold!} id={g('a')} />
            <path d="M24 23.5l2 4.2 4.5 0.6-3.3 3.1 0.8 4.5-4-2.2-4 2.2 0.8-4.5-3.3-3.1 4.5-0.6Z" fill="#fff3c4" stroke="#b86e08" strokeWidth="0.9" strokeLinejoin="round" />
          </>
        ),
      };
    case 'chest':
      return {
        defs: [['a', P.wood!], ['b', P.gold!]],
        body: (
          <>
            <Part d="M8 16C8 9 13 6 24 6S40 9 40 16V20H8Z" paint={P.wood!} id={g('a')} shine="M12 12c2-2 6-3 10-3v2c-4 0-7 1-9 2.4Z" />
            <Part d="M7 20H41V38a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3Z" paint={P.wood!} id={g('a')} />
            <path d="M7 20H41V24H7Z" fill="#ffc43d" stroke="#b86e08" strokeWidth="1" />
            <Part d="M20 18H28V28a4 4 0 0 1-8 0Z" paint={P.gold!} id={g('b')} depth={1.6} />
            <circle cx="24" cy="26" r="1.8" fill="#5c361a" />
          </>
        ),
      };
    case 'bolt':
      return { defs: [['a', P.gold!]], body: <Part d="M28 3L9 27H22L18 45L39 19H26Z" paint={P.gold!} id={g('a')} shine="M25 8l-9 12h3Z" /> };
    case 'shield':
      return {
        defs: [['a', P.blue!], ['b', P.cream!]],
        body: (
          <>
            <Part d="M24 4L41 10V22C41 32 34 40 24 44C14 40 7 32 7 22V10Z" paint={P.cream!} id={g('b')} />
            <path d="M24 9L36 13.5V22.5C36 30 31 36 24 39C17 36 12 30 12 22.5V13.5Z" fill={`url(#${g('a')})`} stroke="#1f6da3" strokeWidth="1.2" />
            <path d="M24 16l2.2 4.6 5 0.7-3.6 3.5 0.9 5-4.5-2.4-4.5 2.4 0.9-5-3.6-3.5 5-0.7Z" fill="#fff6e1" />
          </>
        ),
      };
    case 'magnet':
      return {
        defs: [['a', P.coral!], ['b', P.cream!]],
        body: (
          <>
            <Part d="M8 22C8 12 15 6 24 6S40 12 40 22V30H31V22C31 17.5 28 15 24 15S17 17.5 17 22V30H8Z" paint={P.coral!} id={g('a')} shine="M11 20c0.5-5 3.5-9 8-10.5" />
            <Part d="M8 30H17V40H8ZM31 30H40V40H31Z" paint={P.cream!} id={g('b')} />
          </>
        ),
      };
    case 'snail':
      return {
        defs: [['a', P.cream!], ['b', P.mint!]],
        body: (
          <>
            <Part d="M4 38C4 34 8 33 12 33H34C38 33 40 29 40 24V16a3 3 0 0 1 6 0V28C46 36 41 41 33 41H8C5.5 41 4 40 4 38Z" paint={P.cream!} id={g('a')} />
            <Part d="M22 8a14 14 0 1 0 0.01 0Z" paint={P.mint!} id={g('b')} shine="M12 16c1.5-3 4-5 7-5.8" />
            <path d="M22 22m-2 0a2 2 0 1 1 4 0a5 5 0 1 1-9 0a8 8 0 1 1 15 0" stroke="#2d8b79" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <circle cx="43" cy="14" r="1.6" fill="#3b2415" />
          </>
        ),
      };
    case 'flame':
      return {
        defs: [['a', P.orange!], ['b', P.gold!]],
        body: (
          <>
            <Part d="M24 3C27 11 38 16 38 29C38 37 32 44 24 44S10 37 10 29C10 22 14 18 17 14C18 19 20 21 22 21C22 14 21 9 24 3Z" paint={P.orange!} id={g('a')} />
            <path d="M24 22C27 27 31 29 31 34C31 38.5 28 41 24 41S17 38.5 17 34C17 29 21 27 24 22Z" fill={`url(#${g('b')})`} />
            <path d="M18 31l4 1.5M30 31l-4 1.5" stroke="#8a3a08" strokeWidth="1.8" strokeLinecap="round" />
          </>
        ),
      };
    case 'clock':
      return {
        defs: [['a', P.cream!]],
        body: (
          <>
            <Part d="M24 5a19 19 0 1 0 0.01 0Z" paint={P.cream!} id={g('a')} />
            <circle cx="24" cy="24" r="14.5" fill="none" stroke="#e2cda3" strokeWidth="2" />
            <path d="M24 14V24L31 28" stroke="#3b2415" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        ),
      };
    case 'bag':
      return {
        defs: [['a', P.gold!], ['b', P.wood!]],
        body: (
          <>
            <path d="M17 17V13a7 7 0 0 1 14 0v4" stroke="#5c361a" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <Part d="M9 16H39L41 39a3 3 0 0 1-3 3.3H10A3 3 0 0 1 7 39Z" paint={P.gold!} id={g('a')} shine="M12 20h3l-1 12h-2.6Z" />
            <rect x="19" y="24" width="10" height="10" rx="3" fill="#c98210" />
          </>
        ),
      };
  }
}

/** A drawn clay icon, or its Tripo picture once one is listed in art.ts. */
export function GameIcon({ name, size = 24, className = '', label }: { name: IconName; size?: number; className?: string; label?: string }) {
  const u = useId().replace(/:/g, '');
  const [broken, setBroken] = useState(false);
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  const file = ART.icons[name];
  if (file && !broken) {
    return <img src={file} width={size || undefined} height={size || undefined} alt={label ?? ''} aria-hidden={label ? undefined : true} className={`inline-block shrink-0 object-contain ${className}`} onError={() => setBroken(true)} draggable={false} />;
  }
  const { defs, body } = draw(name, u);
  return (
    <svg viewBox="0 0 48 48" width={size || undefined} height={size || undefined} className={`inline-block shrink-0 overflow-visible ${className}`} {...a11y}>
      <defs>{defs.map(([k, p]) => <Grad key={k} id={`${u}-${k}`} paint={p} />)}</defs>
      {body}
    </svg>
  );
}

export const POWER_ICON: Record<string, IconName> = { speed: 'bolt', shield: 'shield', magnet: 'magnet', slow: 'snail', rage: 'flame' };
export const POWER_NAME: Record<string, string> = { speed: 'Speed', shield: 'Shield', magnet: 'Magnet', slow: 'Slow-mo', rage: 'Rage' };
export const TROPHY_PAINT = { gold: P.gold!, silver: P.silver!, bronze: P.bronze! };
