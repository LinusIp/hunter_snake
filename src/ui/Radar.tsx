import { useEffect, useRef } from 'react';
import type { Session } from '../state/session.ts';
import { fromIdx } from '../game/board.ts';
import { GRID, SIZE } from '../game/types.ts';
import { THEMES } from '../game/themes.ts';
import type { ThemeId } from '../game/types.ts';

/** Holes are water or lava in most lands (render/Board.tsx). */
const WATER = '#2f8fd0';
const PIT: Partial<Record<ThemeId, string>> = { VALLEY: WATER, NIGHT: WATER, DESERT: '#1fa3ad', FROZEN: WATER, JUNGLE: '#17a08c', REEF: '#0a3f78', CRYSTAL: '#2f6fe0', SKY: '#2f86e0', CANDY: '#8a4a20', VOLCANO: '#ff7a1a' };

/** The whole board from above, small: the chase camera only sees what lies ahead. */
export function Radar({ session, head, body }: { session: Session; head: string; body: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const theme = THEMES[session.level.theme];
    const K = 12; // pixels a cell
    c.width = c.height = SIZE * K;
    const at = (v: number) => (v + GRID) * K;
    const dot = (x: number, z: number, r: number, fill: string, ring = '#2b190d') => {
      g.beginPath();
      g.arc(at(x) + K / 2, at(z) + K / 2, r * K, 0, Math.PI * 2);
      g.fillStyle = ring;
      g.fill();
      g.beginPath();
      g.arc(at(x) + K / 2, at(z) + K / 2, r * K - 2, 0, Math.PI * 2);
      g.fillStyle = fill;
      g.fill();
    };
    const draw = () => {
      const s = session.state;
      g.clearRect(0, 0, c.width, c.height);
      const h = s.snake[0];
      const fog = session.level.fog;
      const seen = (x: number, z: number) => !fog || !h || Math.hypot(x - h.x, z - h.z) <= fog + 2;
      s.tiles.forEach((t, i) => {
        if (t === 'floor') return;
        const { x, z } = fromIdx(i);
        g.fillStyle = t === 'wall' || t === 'gate' ? theme.wallTop : t === 'pit' ? PIT[session.level.theme] ?? '#1c1210' : t === 'ice' ? '#bfe9ff' : t === 'portal' ? '#c06be0' : t === 'laser' ? '#ff5a4a' : '#ffd23f';
        const pad = t === 'wall' || t === 'pit' ? 0 : 2;
        g.fillRect(at(x) + pad, at(z) + pad, K - pad * 2, K - pad * 2);
      });
      for (const p of s.pickups) if (seen(p.pos.x, p.pos.z)) dot(p.pos.x, p.pos.z, 0.62, '#ffc43d');
      for (const e of s.enemies) if (seen(e.pos.x, e.pos.z)) dot(e.pos.x, e.pos.z, e.kind === 'boss' ? 1 : 0.6, e.kind === 'villager' ? '#9be27f' : '#ff4b3a');
      // a pale edge all round the body, so a dark snake shows on a dark land and a white one on snow
      g.fillStyle = '#2b190d';
      for (const p of s.snake) g.fillRect(at(p.x) - 4, at(p.z) - 4, K + 8, K + 8);
      g.fillStyle = '#fff6e1';
      for (const p of s.snake) g.fillRect(at(p.x) - 2, at(p.z) - 2, K + 4, K + 4);
      for (let i = s.snake.length - 1; i >= 0; i--) {
        const p = s.snake[i]!;
        g.fillStyle = i ? body : head;
        g.fillRect(at(p.x) + 1, at(p.z) + 1, K - 2, K - 2);
      }
      if (h) {
        g.lineWidth = 3;
        g.strokeStyle = '#ffffff';
        g.strokeRect(at(h.x) - 1, at(h.z) - 1, K + 2, K + 2);
      }
    };
    draw();
    return session.subscribe(draw);
  }, [session, head, body]);
  const theme = THEMES[session.level.theme];
  return <canvas ref={ref} role="img" aria-label="Map of the board" className="pointer-events-none block h-[104px] w-[104px] rounded-[16px] shadow-[0_0_0_3px_#2b190d,0_6px_14px_rgba(0,0,0,0.35)] sm:h-[148px] sm:w-[148px] short:h-[96px] short:w-[96px]" style={{ background: theme.art.boardA, opacity: 0.92 }} />;
}
