/**
 * One play-through of a level: owns the engine state, the countdown, pause, input and the stream of
 * effects (sounds, popups, particles, shake) the renderer and HUD consume.
 */
import { createGame, drainEvents, pushDirection, pushTurn, resultOf, update, useAbility as engineUseAbility, type GameState, type LevelResult } from '../game/engine.ts';
import type { Dir, GameEvent, LevelDef, Vec } from '../game/types.ts';
import { play as playSfx, vibrate as vib } from '../audio/sfx.ts';

export interface Fx {
  kind: 'burst' | 'popup' | 'ring';
  pos: Vec;
  color: string;
  text?: string;
  count?: number;
  at: number;
}

const POWER_COLOR: Record<string, string> = { speed: '#fde047', shield: '#60a5fa', magnet: '#f87171', slow: '#5eead4', rage: '#f97316' };
const POWER_LABEL: Record<string, string> = { speed: 'SPEED!', shield: 'SHIELD!', magnet: 'MAGNET!', slow: 'SLOW-MO!', rage: 'RAGE!' };

const ABILITY_FX: Record<string, [string, string]> = {
  horn: ['#60a5fa', 'HORN GUARD!'], hiss: ['#5eead4', 'HISSSS!'], hop: ['#fde047', 'HOP!'], fire: ['#f97316', 'FIRE!'], roar: ['#fbbf24', 'ROAR!'],
};

let sessionCounter = 0;

export class Session {
  readonly id = ++sessionCounter;
  state: GameState;
  readonly level: LevelDef;
  countdown = 3000;
  paused = false;
  shake = 0;
  flash = 0;
  fx: Fx[] = [];
  banner: { text: string; until: number } | null = null;
  /** When (performance.now) the snake last ate, got hit or took a power-up: drives reaction animations. */
  react = { eat: -1e9, hit: -1e9, power: -1e9 };
  private listeners = new Set<() => void>();
  version = 0;
  private sinceBump = 0;
  private ended = false;
  onEnd: ((r: LevelResult, cause: string) => void) | null = null;
  reducedMotion = false;
  /** Demo sessions (menu background) make no sound. */
  silent = false;

  constructor(level: LevelDef, seed?: number) {
    this.level = level;
    this.state = createGame(level, seed);
  }

  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getVersion = (): number => this.version;
  private bump(): void {
    this.version++;
    for (const l of this.listeners) l();
  }

  setPaused(p: boolean): void {
    if (this.ended) return;
    this.paused = p;
    this.bump();
  }

  input(d: Dir): void {
    if (this.paused || this.countdown > 0 || this.state.status !== 'playing') return;
    const before = this.state.queue.length;
    pushDirection(this.state, d);
    if (this.state.queue.length > before) playSfx('turn');
  }

  turn(t: 'left' | 'right'): void {
    if (this.paused || this.countdown > 0 || this.state.status !== 'playing') return;
    pushTurn(this.state, t);
    playSfx('turn');
  }

  /** Use the story ability (one charge a level). */
  ability(): boolean {
    if (this.paused || this.countdown > 0 || this.state.status !== 'playing') return false;
    const ok = engineUseAbility(this.state);
    if (ok) this.bump();
    return ok;
  }

  /** Called every frame with the elapsed real time in ms. */
  tick(dtMs: number): void {
    const dt = Math.min(dtMs, 100);
    this.shake = Math.max(0, this.shake - dt / 400);
    this.flash = Math.max(0, this.flash - dt / 350);
    if (this.paused || this.ended) return;
    if (this.countdown > 0) {
      const before = Math.ceil(this.countdown / 1000);
      this.countdown -= dt;
      const after = Math.ceil(this.countdown / 1000);
      if (after !== before) {
        if (!this.silent) playSfx(after > 0 ? 'tick' : 'coin');
        this.bump();
      }
      return;
    }
    update(this.state, dt);
    const events = drainEvents(this.state);
    for (const e of events) this.handle(e);
    this.sinceBump += dt;
    if (events.length || this.sinceBump > 120) {
      this.sinceBump = 0;
      this.bump();
    }
    if (this.state.status !== 'playing' && !this.ended) {
      this.ended = true;
      const r = resultOf(this.state);
      window.setTimeout(() => this.onEnd?.(r, this.state.cause), this.state.status === 'won' ? 900 : 1100);
      this.bump();
    }
  }

  private add(fx: Omit<Fx, 'at'>): void {
    this.fx.push({ ...fx, at: performance.now() });
  }

  private shakeBy(n: number): void {
    if (!this.reducedMotion) this.shake = Math.min(1, this.shake + n);
  }

  private handle(e: GameEvent): void {
    const play = (n: Parameters<typeof playSfx>[0], c?: number) => { if (!this.silent) playSfx(n, c); };
    const vibrate = (ms: number) => { if (!this.silent) vib(ms); };
    switch (e.t) {
      case 'eat':
        this.react.eat = performance.now();
        play('eat', e.combo);
        this.add({ kind: 'burst', pos: e.pos, color: '#fbbf24', count: 18 });
        this.add({ kind: 'popup', pos: e.pos, color: e.combo > 1 ? '#f472b6' : '#fde047', text: `+${e.points}${e.combo > 1 ? `  x${e.combo}` : ''}` });
        this.shakeBy(0.12);
        break;
      case 'gem':
        play('gem');
        this.add({ kind: 'burst', pos: e.pos, color: '#67e8f9', count: 14 });
        this.add({ kind: 'popup', pos: e.pos, color: '#67e8f9', text: `+${e.points}` });
        break;
      case 'key':
        play('key');
        this.add({ kind: 'ring', pos: e.pos, color: '#fde047' });
        this.add({ kind: 'popup', pos: e.pos, color: '#fde047', text: e.left > 0 ? `🗝️ ${e.left} left` : '🗝️ All keys!' });
        break;
      case 'gates':
        play('gates');
        this.banner = { text: 'The gates are open!', until: performance.now() + 2000 };
        this.shakeBy(0.3);
        break;
      case 'hunt':
        this.react.eat = performance.now();
        play('hunt');
        this.add({ kind: 'burst', pos: e.pos, color: e.kind === 'villager' ? '#fca5a5' : '#f97316', count: 22 });
        this.add({ kind: 'popup', pos: e.pos, color: '#fca5a5', text: `+${e.points}` });
        this.shakeBy(0.2);
        vibrate(20);
        break;
      case 'hurt':
        this.react.hit = performance.now();
        play('hurt');
        this.add({ kind: 'burst', pos: e.pos, color: '#ef4444', count: 26 });
        this.flash = 1;
        this.shakeBy(0.6);
        vibrate(80);
        break;
      case 'shield':
        play('shield');
        this.add({ kind: 'ring', pos: e.pos, color: '#60a5fa' });
        this.add({ kind: 'popup', pos: e.pos, color: '#93c5fd', text: 'BLOCKED!' });
        this.shakeBy(0.25);
        break;
      case 'power':
        this.react.power = performance.now();
        play('power');
        this.add({ kind: 'ring', pos: e.pos, color: POWER_COLOR[e.power] ?? '#fff' });
        this.add({ kind: 'popup', pos: e.pos, color: POWER_COLOR[e.power] ?? '#fff', text: POWER_LABEL[e.power] ?? '' });
        break;
      case 'portal':
        play('portal');
        this.add({ kind: 'ring', pos: e.from, color: '#22d3ee' });
        this.add({ kind: 'ring', pos: e.to, color: '#f0abfc' });
        break;
      case 'bossHit':
        play('boss');
        this.add({ kind: 'burst', pos: e.pos, color: '#f97316', count: 40 });
        this.add({ kind: 'popup', pos: e.pos, color: '#fb923c', text: e.hpLeft > 0 ? `HIT! ${e.hpLeft} left` : 'DEFEATED!' });
        this.shakeBy(0.8);
        vibrate(120);
        break;
      case 'shrink':
        play('shrink');
        this.shakeBy(0.35);
        this.banner = { text: 'The arena shrinks!', until: performance.now() + 1500 };
        break;
      case 'die':
        play('die');
        this.shakeBy(1);
        this.flash = 1;
        vibrate(200);
        break;
      case 'ability': {
        this.react.power = performance.now();
        play('power');
        const color = ABILITY_FX[e.ability]?.[0] ?? '#fff';
        this.add({ kind: 'ring', pos: e.pos, color });
        this.add({ kind: 'popup', pos: e.pos, color, text: ABILITY_FX[e.ability]?.[1] ?? '' });
        if (e.ability !== 'hop') this.shakeBy(0.3);
        break;
      }
      case 'win':
        play('win');
        break;
    }
  }
}

/**
 * The menu's key art: the player's snake posed on an open board in the given theme, looking at the camera,
 * with a castle, a fleeing villager and a knight around it. Nothing is simulated; idle animations still run.
 */
export function makeHero(level: LevelDef): Session {
  const s = new Session({ ...level, map: undefined, guards: [], knights: 0, villagers: 0, ghosts: 0, chasers: 0, boss: undefined, powerups: [], fog: undefined, shrink: undefined, laser: undefined }, 7);
  s.silent = true;
  const st = s.state;
  const path: [number, number][] = [[1, 4], [1, 3], [1, 2], [2, 2], [3, 2], [3, 1], [3, 0], [2, 0], [1, 0], [0, 0], [0, -1], [0, -2]];
  st.snake = path.map(([x, z]) => ({ x, z }));
  st.prevSnake = st.snake.map((p) => ({ ...p }));
  st.dir = 'DOWN';
  const at = (x: number, z: number) => ({ pos: { x, z }, prev: { x, z } });
  st.enemies = [
    { id: 9001, kind: 'villager', facing: 'DOWN', nextMoveAt: Infinity, ...at(5, 4) },
    { id: 9002, kind: 'knight', facing: 'DOWN', nextMoveAt: Infinity, ...at(5, -2) },
  ];
  st.pickups = [{ id: 9003, kind: 'castle', pos: { x: -1, z: -4 } }];
  return s;
}
