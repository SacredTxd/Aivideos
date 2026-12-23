// The class's music: slow plucked notes on a five-note scale over a low, quiet drone, made up as it goes along from
// a seed. It is this game's own, and it keeps the beat the movements are timed to.
import { rng } from '../core/math';
import type { SimContext } from '../stations/sims/types';

type Voice = ReturnType<SimContext['voice']>;
/** seconds between notes: sixteen to a movement */
const BEAT = 0.875;
/** G A C D E, over two octaves */
const SCALE = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];

export class ClassMusic {
  private strings: { voice: Voice; at: number; f: number; loud: number }[];
  private drone: Voice;
  private beat = -1;
  private note = 4;
  private r: () => number;

  constructor(voice: SimContext['voice'], seed: number) {
    this.r = rng(seed || 1);
    // three strings taken in turn, so that a note rings on under the next two
    this.strings = [0, 1, 2].map(() => ({ voice: voice('triangle', SCALE[4]), at: -9, f: SCALE[4], loud: 0 }));
    this.drone = voice('sine', 98);
  }

  /** `t`: seconds since the class began. `loud` 0 to 1 fades the music in and out. */
  update(t: number, loud: number): void {
    const beat = Math.floor(t / BEAT);
    if (beat !== this.beat && t >= 0) {
      this.beat = beat;
      const strong = beat % 4 === 0;
      if (strong || this.r() < 0.62) {
        // small steps up and down, drawn back to the middle of the scale, and home on every sixteenth beat
        const step = Math.round((this.r() - 0.5) * 4 + (4.5 - this.note) * 0.18);
        this.note = beat % 16 === 0 ? 5 : Math.max(0, Math.min(SCALE.length - 1, this.note + (step || 1)));
        const s = this.strings[beat % this.strings.length];
        s.at = t;
        s.f = SCALE[this.note];
        s.loud = strong ? 0.17 : 0.12;
      }
    }
    for (const s of this.strings) {
      const age = t - s.at;
      const level = age < 0 ? 0 : Math.min(1, age / 0.02) * Math.exp(-age * 1.9);
      s.voice.set(level * s.loud * loud, s.f);
    }
    this.drone.set(0.035 * loud);
  }

  stop(): void {
    for (const s of this.strings) s.voice.stop();
    this.drone.stop();
  }
}
