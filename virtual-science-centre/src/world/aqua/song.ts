// A slow whale song for the whale hall: low moans, rising calls and long falling cries, in a phrase that comes round
// again and again as a humpback's does. It is made up here from two soft tones, not a recording.
import type { Host } from '../../core/types';
import { clamp, damp, smooth } from '../../core/math';

/** one call: from one pitch to another (Hz), how long it lasts, how loud, and the pause after it (seconds) */
type Call = [number, number, number, number, number];
const PHRASE: Call[] = [
  [140, 118, 2.6, 0.9, 1.3],
  [150, 122, 2.8, 0.9, 1.6],
  [190, 420, 1.7, 0.6, 0.9],
  [200, 460, 1.8, 0.6, 2.4],
  [520, 330, 3.2, 0.5, 1.5],
  [170, 95, 3.6, 0.9, 3.4],
  [260, 300, 1.2, 0.5, 0.6],
  [270, 610, 2.1, 0.45, 1.1],
  [430, 210, 3.4, 0.55, 4.6],
];
const LENGTH = PHRASE.reduce((s, c) => s + c[2] + c[4], 0);

/** pitch and loudness of the song t seconds in */
export function songAt(t: number): { freq: number; level: number } {
  let u = ((t % LENGTH) + LENGTH) % LENGTH;
  for (const [a, b, long, loud, rest] of PHRASE) {
    if (u < long) {
      const k = u / long;
      return { freq: a * Math.pow(b / a, smooth(0, 1, k)) * (1 + 0.012 * Math.sin(u * 23)), level: loud * smooth(0, 0.18, k) * smooth(1, 0.6, k) };
    }
    u -= long + rest;
    if (u < 0) return { freq: b, level: 0 };
  }
  return { freq: 120, level: 0 };
}

export class WhaleSong {
  private voices: ReturnType<Host['voice']>[] = [];
  private near = 0;

  update(dt: number, t: number, host: Host | null, wanted: number): void {
    // softer while a page or a chat is open
    const to = host ? wanted * (host.exploring() ? 1 : 0.4) : 0;
    this.near += (to - this.near) * damp(1.4, dt);
    if (this.near < 0.01 && !to) {
      if (this.voices.length) this.stop();
      return;
    }
    if (!this.voices.length && host && to) this.voices = [host.voice('sine', 140), host.voice('triangle', 140), host.voice('sine', 140)];
    const s = songAt(t);
    // the same call from far away, a moment later
    const e = songAt(t - 0.85);
    this.voices[0]?.set(clamp(s.level * 0.34 * this.near, 0, 1), s.freq);
    this.voices[1]?.set(clamp(s.level * 0.07 * this.near, 0, 1), s.freq * 2.01);
    this.voices[2]?.set(clamp(e.level * 0.12 * this.near, 0, 1), e.freq);
  }

  stop(): void {
    for (const v of this.voices) v.stop();
    this.voices = [];
    this.near = 0;
  }
}
