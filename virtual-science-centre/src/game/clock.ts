// The time of day in the centre. A day opens at ten in the morning and runs only while the student walks about: a
// minute on the clock for each second of exploring, so it stands still at a station, in a chat, in a game and behind
// a panel. In the evening the night stations open, and everyone has to be in bed at the hotel before midnight.
// It is not saved: each visit to the centre starts on the morning of a first day.

/** minutes on the clock for each second of exploring */
export const PACE = 1;
/** in minutes since midnight */
export const OPENING = 10 * 60;
/** the night stations are open from here until midnight */
export const EVENING = 19 * 60;
/** the hotel's beds are for the night */
export const BEDTIME = 20 * 60;
export const LAST_CALL = 23 * 60;
export const MIDNIGHT = 24 * 60;
/** when a student who went to bed in time wakes up, and one who did not */
export const EARLY = 8 * 60;
export const LATE = 10 * 60;

/** "7:05 pm" */
export function clockText(minutes: number): string {
  const m = Math.floor(((minutes % MIDNIGHT) + MIDNIGHT) % MIDNIGHT);
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

export class Clock {
  day = 1;
  constructor(public minutes = OPENING) {}

  /** true while the night stations are open */
  get night(): boolean {
    return this.minutes >= EVENING;
  }
  /** true from the time the hotel's beds may be used */
  get bedtime(): boolean {
    return this.minutes >= BEDTIME;
  }
  /** it is midnight: the clock waits here until the student has slept */
  get over(): boolean {
    return this.minutes >= MIDNIGHT;
  }

  tick(seconds: number): void {
    this.minutes = Math.min(MIDNIGHT, this.minutes + seconds * PACE);
  }
  /** Time that went by while the student sat still, e.g. at a film. */
  pass(minutes: number): void {
    this.minutes = Math.min(MIDNIGHT, this.minutes + minutes);
  }
  /** Let the afternoon pass: straight to the evening. Does nothing once it is evening. */
  toEvening(): void {
    this.minutes = Math.max(this.minutes, EVENING + 20);
  }
  /** A new morning. */
  wake(at = EARLY): void {
    this.day += 1;
    this.minutes = at;
  }
  /** Is a station open now? Most are open all the time. */
  open(hours: 'day' | 'night' | undefined): boolean {
    return hours === undefined || (hours === 'night') === this.night;
  }
}
