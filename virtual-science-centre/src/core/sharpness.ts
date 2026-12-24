// How finely the picture is drawn: the pixels drawn for each CSS pixel. The screen of a phone has two or three pixels
// of its own for each, and the words on the exhibits can only be read if a good part of them is used. How many a
// device can draw in time is not known beforehand, so the number starts in the middle and follows the frame rate:
// down as soon as the picture lags, up again while there is time to spare. At a station the camera stands still and
// there is a lot to read, so there the picture is finer and may take longer.
import type { QualityName } from './types';

export interface Range {
  least: number;
  start: number;
  most: number;
}

/** millions of pixels a preset begins with and may go up to: a big screen has to make do with fewer for each CSS pixel */
const AREA: Record<QualityName, { start: number; most: number }> = {
  low: { start: 0.9, most: 2.3 },
  medium: { start: 1.6, most: 4 },
  high: { start: 8.3, most: 8.3 },
};
/** a screen this fine or finer is a phone's, a tablet's or a good laptop's */
const FINE = 1.5;

const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/** Between how many pixels for each CSS pixel a preset may choose. `area`: the picture's size in CSS pixels; `still`: a station is open. */
export function rangeOf(q: QualityName, dpr: number, area: number, still: boolean): Range {
  const by = (millions: number): number => Math.sqrt((millions * 1e6) / Math.max(1, area));
  if (dpr < FINE) {
    // an ordinary screen: at most its own pixels, and at low quality fewer to begin with
    const start = q === 'low' ? 0.75 : Math.min(dpr, q === 'high' ? 2 : 1);
    return { least: Math.min(start, dpr, 0.75), start, most: q === 'high' ? start : clamp(by(AREA[q].most), start, dpr) };
  }
  const least = q === 'high' ? 1.25 : 1;
  const most = clamp(by(AREA[q].most), least, still ? dpr : Math.min(dpr, 2));
  const first = q === 'high' ? 2 : still ? 2.2 : 1.5;
  return { least, most, start: clamp(Math.min(first, by(AREA[q].start * (still ? 1.7 : 1))), least, most) };
}

/** seconds a frame may take, walking about and at a station, before the picture is made coarser; and how short it must be to make it finer */
const SLOW = [1 / 38, 1 / 27];
const FAST = [1 / 52, 1 / 42];
const DOWN = 0.85;
const UP = 1.15;

export class Sharpness {
  private kept: [number | null, number | null] = [null, null];
  private span: Range = { least: 1, start: 1, most: 1 };
  private of = '';
  private still = 0;
  private frames: number[] = [];
  private time = 0;
  /** seconds of frames still to be left out: a change is itself a slow frame */
  private skip = 1.5;
  private easy = 0;
  /** what it was before it was last made finer, until that has been judged */
  private rose = 0;
  /** where a run of steps down began, how long a frame took there, and how many there have been */
  private fall: { from: number; took: number; steps: number } | null = null;
  /** seconds until it may be made finer, or coarser, again, and how long the next such wait is */
  private wait = { up: 0, down: 0 };
  private pause = { up: 20, down: 40 };

  /** @param fixed stay at the number a preset starts with (tests) */
  constructor(private fixed = false) {}

  /** The pixels to draw for each CSS pixel, for this preset, screen and view. Call before every drawing. */
  ratio(q: QualityName, dpr: number, area: number, still: boolean): number {
    const of = `${q} ${dpr} ${Math.round(area / 5000)}`;
    if (of !== this.of) {
      this.of = of;
      this.kept = [null, null];
    }
    const i = still ? 1 : 0;
    if (i !== this.still) {
      this.begin();
      this.rose = 0;
      this.fall = null;
    }
    this.still = i;
    this.span = rangeOf(q, dpr, area, still);
    return clamp((this.kept[i] ??= this.span.start), this.span.least, this.span.most);
  }

  private begin(): void {
    this.frames = [];
    this.time = this.easy = 0;
    this.skip = 0.5;
  }

  private set(to: number): void {
    this.kept[this.still] = clamp(to, this.span.least, this.span.most);
    this.begin();
  }

  /** Feed it every frame's real duration, in seconds. */
  sample(seconds: number): void {
    if (this.fixed || !(seconds > 0)) return;
    // the page was hidden, or a hall was being built
    if (seconds > 0.4) {
      this.frames = [];
      this.time = 0;
      return;
    }
    this.wait.up = Math.max(0, this.wait.up - seconds);
    this.wait.down = Math.max(0, this.wait.down - seconds);
    if (this.skip > 0) {
      this.skip -= seconds;
      return;
    }
    this.frames.push(seconds);
    this.time += seconds;
    if (this.time < 0.9 || this.frames.length < 10) return;
    // the usual frame: the slowest few are hitches, which fewer pixels would not cure
    const sorted = this.frames.sort((a, b) => a - b).slice(0, Math.ceil(this.frames.length * 0.85));
    const took = sorted.reduce((a, b) => a + b, 0) / sorted.length;
    this.frames = [];
    this.time = 0;
    this.judge(took);
  }

  private judge(took: number): void {
    const now = clamp(this.kept[this.still] ?? this.span.start, this.span.least, this.span.most);
    const { rose, fall, wait, pause } = this;
    this.rose = 0;
    if (took > SLOW[this.still]) {
      this.easy = 0;
      if (rose) {
        // finer was too much: back, and not again for a while
        wait.up = pause.up;
        pause.up = Math.min(320, pause.up * 2);
        this.set(rose);
        return;
      }
      if (wait.down) return;
      const helped = !!fall && took < fall.took * 0.93;
      const lowest = now < this.span.least + 0.01;
      if (fall && !helped && (lowest || fall.steps >= 4)) {
        // a screen shows a frame only at its next beat, so one step may change nothing. But when several steps did not help
        // (the screen itself is slow, or the work is elsewhere), the pixels may as well stay
        wait.down = pause.down;
        pause.down = Math.min(320, pause.down * 3);
        this.fall = null;
        this.set(fall.from);
      } else if (!lowest) {
        this.fall = fall && !helped ? { ...fall, steps: fall.steps + 1 } : { from: now, took, steps: 1 };
        wait.up = Math.max(wait.up, 8);
        this.set(now * DOWN);
      }
      return;
    }
    this.fall = null;
    if (took > FAST[this.still] || wait.up || now > this.span.most - 0.01) {
      this.easy = 0;
      return;
    }
    if (++this.easy < 2) return;
    this.rose = now;
    this.set(now * UP);
  }
}
