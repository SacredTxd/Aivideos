// Interface sounds, made in the browser with a few oscillators: no sample files and nothing fetched.
// Sound stays off until the student first clicks, taps or presses a key, as browsers require.
export type SoundName = 'click' | 'open' | 'close' | 'talk' | 'xp' | 'quest' | 'badge' | 'stamp' | 'right' | 'wrong' | 'find' | 'pop' | 'ping' | 'bell' | 'hiss' | 'thud' | 'splash' | 'tick' | 'whoosh' | 'arrive';

type AudioCtor = typeof AudioContext;

/** overall loudness at full volume; the sounds are meant to sit quietly under the game */
const LEVEL = 0.32;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let volume = 0.7;
let muted = false;
const lastPlayed = new Map<SoundName, number>();

const gainNow = (): number => (muted ? 0 : volume * volume * LEVEL);

function unlock(): void {
  try {
    if (!ctx) {
      const Ctor: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = gainNow();
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
    master = null;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true, passive: true });
}

/** Set the overall volume (0..1) and whether sound is muted. */
export function setVolume(v: number, mute: boolean): void {
  volume = Math.min(1, Math.max(0, v));
  muted = mute;
  if (ctx && master) master.gain.setTargetAtTime(gainNow(), ctx.currentTime, 0.03);
}

/** One enveloped oscillator. `at` is seconds from now; `slideTo` glides the pitch. */
function tone(freq: number, at: number, seconds: number, gain: number, type: OscillatorType = 'sine', slideTo?: number): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(gain, t + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(env).connect(master);
  osc.start(t);
  osc.stop(t + seconds + 0.03);
}

/** A wooden bar struck with a soft mallet: the note and a short, quiet overtone two octaves up. */
function mallet(freq: number, at: number, gain: number): void {
  tone(freq, at, 0.36, gain);
  tone(freq * 4, at, 0.07, gain * 0.22);
}

/** A small bell: the note with two quieter, faster-fading partials. */
function bell(freq: number, at: number, gain: number): void {
  tone(freq, at, 0.9, gain);
  tone(freq * 2.76, at, 0.45, gain * 0.2);
  tone(freq * 5.4, at, 0.2, gain * 0.08);
}

/** A short burst of filtered noise, for the thud of the stamp. */
function thud(at: number, seconds: number, gain: number, cutoff: number): void {
  if (!ctx || !master) return;
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let seed = 1234567;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = seed / 2147483648 - 1;
    }
  }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(filter).connect(env).connect(master);
  src.start(t);
  src.stop(t + seconds + 0.02);
}

// notes
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const A5 = 880;
const C6 = 1046.5;
const E6 = 1318.5;
const G6 = 1568;

const SOUNDS: Record<SoundName, () => void> = {
  click: () => tone(720, 0, 0.05, 0.22, 'triangle'),
  open: () => {
    mallet(C5, 0, 0.26);
    mallet(G5, 0.07, 0.26);
  },
  close: () => {
    mallet(G5, 0, 0.22);
    mallet(C5, 0.07, 0.22);
  },
  talk: () => tone(330, 0, 0.08, 0.2, 'triangle', 400),
  xp: () => {
    bell(C6, 0, 0.26);
    bell(G6, 0.09, 0.16);
  },
  quest: () => {
    mallet(C5, 0, 0.3);
    mallet(E5, 0.1, 0.3);
    mallet(G5, 0.2, 0.32);
  },
  badge: () => {
    mallet(C5, 0, 0.3);
    mallet(E5, 0.09, 0.3);
    mallet(G5, 0.18, 0.3);
    bell(C6, 0.3, 0.3);
    bell(E6, 0.42, 0.14);
  },
  stamp: () => {
    tone(150, 0, 0.2, 0.7, 'sine', 55);
    thud(0, 0.09, 0.4, 900);
    bell(A5, 0.14, 0.14);
  },
  right: () => {
    mallet(G5, 0, 0.32);
    mallet(C6, 0.1, 0.32);
  },
  wrong: () => {
    tone(311, 0, 0.18, 0.2, 'triangle');
    tone(262, 0.14, 0.26, 0.2, 'triangle');
  },
  find: () => {
    mallet(A5, 0, 0.26);
    mallet(E6, 0.08, 0.22);
  },
  // sounds of the exhibits
  pop: () => {
    tone(520, 0, 0.07, 0.34, 'sine', 170);
    thud(0, 0.04, 0.16, 2600);
  },
  ping: () => tone(1480, 0, 0.5, 0.22, 'sine', 1440),
  bell: () => bell(G5, 0, 0.26),
  hiss: () => thud(0, 0.22, 0.12, 6500),
  thud: () => thud(0, 0.16, 0.42, 380),
  splash: () => {
    thud(0, 0.2, 0.2, 1800);
    thud(0.06, 0.24, 0.12, 4200);
  },
  tick: () => tone(1900, 0, 0.025, 0.14, 'square'),
  whoosh: () => thud(0, 0.24, 0.2, 900),
  // into a new part of the museum: a rising chord as the name comes up, and a bright bell as its tick is drawn
  arrive: () => {
    thud(0, 0.5, 0.12, 1400);
    tone(C5 / 4, 0, 1.4, 0.3, 'triangle');
    [C5 / 2, G5 / 2, C5, E5, G5].forEach((f, i) => mallet(f, 0.08 + i * 0.1, 0.24));
    bell(C6, 1.05, 0.24);
    bell(E6, 1.15, 0.18);
    bell(G6, 1.25, 0.12);
  },
};

/** A sound that goes on until it is stopped, for an exhibit that hums, rings or roars: set its loudness (0..1) and pitch as it runs. */
export interface Voice {
  set(level: number, freq?: number): void;
  stop(): void;
}

/**
 * Start a continuous tone ('sine', 'triangle', 'square', 'sawtooth') or filtered noise ('noise', where freq is
 * the cutoff). It is silent until `set` gives it a level, follows the volume setting, and is safe to call
 * before the student has clicked anything (it then stays silent).
 */
export function voice(kind: OscillatorType | 'noise', freq: number): Voice {
  const silent: Voice = { set() {}, stop() {} };
  if (!ctx || !master || ctx.state !== 'running') return silent;
  try {
    const env = ctx.createGain();
    env.gain.value = 0;
    env.connect(master);
    let osc: OscillatorNode | null = null;
    let filter: BiquadFilterNode | null = null;
    let src: AudioScheduledSourceNode;
    if (kind === 'noise') {
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let seed = 7654321;
      for (let i = 0; i < data.length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        data[i] = seed / 2147483648 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      noise.connect(filter).connect(env);
      src = noise;
    } else {
      osc = ctx.createOscillator();
      osc.type = kind;
      osc.frequency.value = freq;
      osc.connect(env);
      src = osc;
    }
    src.start();
    let stopped = false;
    return {
      set(level, f) {
        if (stopped || !ctx) return;
        env.gain.setTargetAtTime(Math.min(1, Math.max(0, level)) * 0.5, ctx.currentTime, 0.04);
        if (f !== undefined) (osc ? osc.frequency : filter!.frequency).setTargetAtTime(f, ctx.currentTime, 0.04);
      },
      stop() {
        if (stopped || !ctx) return;
        stopped = true;
        env.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
        src.stop(ctx.currentTime + 0.2);
        setTimeout(() => env.disconnect(), 400);
      },
    };
  } catch {
    return silent;
  }
}

/** Play a short interface sound. Safe to call before the student has clicked anything (it stays silent until then). */
export function play(name: SoundName): void {
  if (!ctx || !master || ctx.state !== 'running' || muted || volume <= 0) return;
  // the same sound twice within a moment would only make it louder
  const now = ctx.currentTime;
  if (now - (lastPlayed.get(name) ?? -1) < 0.05) return;
  lastPlayed.set(name, now);
  try {
    SOUNDS[name]();
  } catch {}
}
