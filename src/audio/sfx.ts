/**
 * Sound effects and a light music loop, synthesised with the Web Audio API (no files to download).
 */
type Sfx = 'eat' | 'gem' | 'key' | 'hunt' | 'hurt' | 'die' | 'win' | 'power' | 'shield' | 'portal' | 'boss' | 'click' | 'buy' | 'coin' | 'turn' | 'shrink' | 'gates' | 'tick';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let sfxOn = true;
let musicOn = true;
let musicTimer: number | null = null;

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.12;
    musicGain.connect(master);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setAudio(opts: { sfx?: boolean; music?: boolean }): void {
  if (opts.sfx !== undefined) sfxOn = opts.sfx;
  if (opts.music !== undefined) {
    musicOn = opts.music;
    if (!musicOn) stopMusic();
  }
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0, dest?: AudioNode): void {
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(dest ?? master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur: number, vol: number, freq = 1200, delay = 0): void {
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t);
}

export function play(name: Sfx, combo = 1): void {
  if (!sfxOn) return;
  const up = Math.min(combo, 5) - 1;
  switch (name) {
    case 'eat': tone(520 + up * 90, 0.12, 'square', 0.12, 400); tone(780 + up * 120, 0.1, 'triangle', 0.08, 300, 0.05); break;
    case 'gem': tone(1200, 0.1, 'sine', 0.12); tone(1600, 0.15, 'sine', 0.1, 0, 0.06); break;
    case 'key': tone(880, 0.1, 'triangle', 0.12); tone(1320, 0.2, 'triangle', 0.1, 0, 0.08); break;
    case 'hunt': tone(300 + up * 60, 0.15, 'sawtooth', 0.08, 500); noise(0.08, 0.15, 3000); break;
    case 'hurt': tone(220, 0.25, 'sawtooth', 0.15, -150); noise(0.2, 0.25, 800); break;
    case 'die': tone(400, 0.6, 'sawtooth', 0.14, -340); noise(0.5, 0.2, 600, 0.05); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'square', 0.09, 0, i * 0.11)); break;
    case 'power': tone(400, 0.3, 'sine', 0.12, 900); tone(600, 0.3, 'triangle', 0.06, 900, 0.05); break;
    case 'shield': tone(700, 0.2, 'sine', 0.12, -200); noise(0.1, 0.1, 5000); break;
    case 'portal': tone(300, 0.25, 'sine', 0.12, 600); tone(900, 0.25, 'sine', 0.06, -500); break;
    case 'boss': tone(120, 0.4, 'sawtooth', 0.15, -60); noise(0.3, 0.3, 400); tone(600, 0.2, 'square', 0.08, 300, 0.1); break;
    case 'click': tone(660, 0.05, 'triangle', 0.08); break;
    case 'buy': [784, 988, 1319].forEach((f, i) => tone(f, 0.12, 'triangle', 0.1, 0, i * 0.07)); break;
    case 'coin': tone(988, 0.08, 'square', 0.07); tone(1319, 0.14, 'square', 0.07, 0, 0.07); break;
    case 'turn': tone(220, 0.03, 'triangle', 0.03); break;
    case 'shrink': tone(160, 0.35, 'square', 0.08, -40); break;
    case 'gates': tone(200, 0.4, 'sawtooth', 0.08, 200); tone(400, 0.3, 'triangle', 0.08, 300, 0.15); break;
    case 'tick': tone(1000, 0.04, 'square', 0.05); break;
  }
}

// ---------------------------------------------------------------- music: a gentle arpeggio loop

const SCALES: Record<string, number[]> = {
  bright: [0, 2, 4, 7, 9, 12],
  dark: [0, 3, 5, 7, 10, 12],
  mystic: [0, 2, 3, 7, 8, 12],
};

export function startMusic(mood: 'bright' | 'dark' | 'mystic' = 'bright', root = 220): void {
  stopMusic();
  if (!musicOn) return;
  const c = ac();
  if (!c || !musicGain) return;
  const scale = SCALES[mood] as number[];
  let step = 0;
  const pattern = [0, 2, 4, 2, 5, 3, 4, 1];
  const beat = 0.22;
  const schedule = () => {
    if (!musicOn || !ctx || !musicGain) return;
    for (let i = 0; i < 8; i++) {
      const n = scale[pattern[(step + i) % pattern.length] as number] as number;
      const f = root * Math.pow(2, n / 12);
      tone(f, beat * 0.9, 'triangle', 0.5, 0, i * beat, musicGain);
      if (i % 4 === 0) tone(root / 2, beat * 3, 'sine', 0.6, 0, i * beat, musicGain);
    }
    step = (step + 3) % pattern.length;
  };
  schedule();
  musicTimer = window.setInterval(schedule, beat * 8 * 1000);
}

export function stopMusic(): void {
  if (musicTimer !== null) window.clearInterval(musicTimer);
  musicTimer = null;
}

export function vibrate(ms: number): void {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}
