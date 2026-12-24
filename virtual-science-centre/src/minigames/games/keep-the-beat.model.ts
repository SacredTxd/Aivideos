// Keep the beat on plain numbers: the pulse rate through a sprint, the moments of the beats, and the points for
// squeezing the heart at those moments. No three.js here.

/** beats in a minute: at rest, at the top of the sprint, and at the end of the game */
export const RATES = { rest: 70, sprint: 155, end: 85 } as const;
/** seconds from the start of the game to the last beat */
export const LONG = 40;
/** the pulse rate at some moments, in seconds and beats per minute; between them it changes evenly */
const PLAN: [t: number, rate: number][] = [[0, RATES.rest], [9, RATES.rest], [19, RATES.sprint], [27, RATES.sprint], [38, RATES.end], [LONG, RATES.end]];
/** the first beat, after a moment to look */
export const LEAD = 2.6;

export type Part = 'rest' | 'faster' | 'sprint' | 'slower';
export const partAt = (t: number): Part => (t < PLAN[1][0] ? 'rest' : t < PLAN[2][0] ? 'faster' : t < PLAN[3][0] ? 'sprint' : 'slower');

/** The pulse rate at a moment, in beats per minute. */
export function rateAt(t: number): number {
  if (t <= 0) return PLAN[0][1];
  for (let i = 1; i < PLAN.length; i++) {
    const [a, b] = [PLAN[i - 1], PLAN[i]];
    if (t <= b[0]) return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
  }
  return PLAN[PLAN.length - 1][1];
}

/** The moment of every beat: each comes one beat of the pulse rate after the one before it. */
export const BEATS: number[] = (() => {
  const out: number[] = [];
  const dt = 0.001;
  let k = 1;
  for (let i = Math.round(LEAD / dt); i <= LONG / dt; i++) {
    if (k >= 1) {
      out.push(i * dt);
      k -= 1;
    }
    k += (rateAt(i * dt) / 60) * dt;
  }
  return out;
})();

/** seconds off a beat: up to FULL a squeeze earns everything, from WINDOW on nothing, and between them evenly less */
export const FULL = 0.05;
export const WINDOW = 0.19;
/** points that an extra squeeze costs */
export const EXTRA = 10;
export const TOP = 1000;

export const qualityOf = (off: number): number => Math.min(1, Math.max(0, (WINDOW - Math.abs(off)) / (WINDOW - FULL)));

export type Call = 'on' | 'early' | 'late' | 'extra' | 'missed';
export interface Mark {
  at: number;
  /** null while it is still to come */
  call: Exclude<Call, 'extra'> | null;
  quality: number;
}

export class BeatGame {
  t = 0;
  readonly marks: Mark[] = BEATS.map((at) => ({ at, call: null, quality: 0 }));
  extras = 0;
  /** squeezes of the student, for the trace: the moment and how it went */
  readonly squeezes: { at: number; call: Call }[] = [];
  /** the last thing that happened */
  last: { at: number; call: Call } | null = null;
  private next = 0;

  /** the clock goes on; a mark that nobody squeezed for is missed */
  tick(dt: number): void {
    this.t += dt;
    while (this.next < this.marks.length && this.marks[this.next].at < this.t - WINDOW) {
      const m = this.marks[this.next++];
      if (m.call) continue;
      m.call = 'missed';
      this.last = { at: this.t, call: 'missed' };
    }
  }

  /** The student squeezes the heart now. The nearest beat that is still free counts. */
  squeeze(): Call {
    let best: Mark | null = null;
    for (let i = this.next; i < this.marks.length && this.marks[i].at <= this.t + WINDOW; i++) {
      const m = this.marks[i];
      if (!m.call && (!best || Math.abs(m.at - this.t) < Math.abs(best.at - this.t))) best = m;
    }
    const call: Call = !best ? 'extra' : Math.abs(this.t - best.at) <= FULL ? 'on' : this.t < best.at ? 'early' : 'late';
    if (!best) this.extras++;
    else {
      best.call = call as Mark['call'];
      best.quality = qualityOf(this.t - best.at);
    }
    this.last = { at: this.t, call };
    this.squeezes.push(this.last);
    return call;
  }

  get hits(): number {
    return this.marks.filter((m) => m.call && m.call !== 'missed').length;
  }
  get onBeat(): number {
    return this.marks.filter((m) => m.call === 'on').length;
  }
  get done(): boolean {
    return this.t >= LONG + 0.4;
  }
  get score(): number {
    const sum = this.marks.reduce((n, m) => n + m.quality, 0);
    return Math.max(0, Math.round((TOP * sum) / this.marks.length - EXTRA * this.extras));
  }
}

/** The height of the pulse trace, 0 to 1, `s` seconds after a beat: a quick rise, a slower fall with a small second bump. */
export function pulseShape(s: number): number {
  if (s < 0) return 0;
  const bump = (at: number, wide: number): number => Math.exp(-(((s - at) / wide) ** 2));
  return Math.min(1, bump(0.1, 0.055) + 0.32 * bump(0.24, 0.06));
}
