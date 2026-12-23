// The time of day in the centre: how the clock runs, when the night stations and the beds are open, and the morning after.
import { describe, expect, it } from 'vitest';
import { BEDTIME, Clock, EARLY, EVENING, LATE, MIDNIGHT, OPENING, clockText } from '../../src/game/clock';

describe('the clock', () => {
  it('opens at ten in the morning and runs a minute for each second of exploring', () => {
    const c = new Clock();
    expect(c.minutes).toBe(OPENING);
    c.tick(90);
    expect(clockText(c.minutes)).toBe('11:30 am');
  });

  it('opens the night stations in the evening and the beds an hour later', () => {
    const c = new Clock(EVENING - 1);
    expect([c.night, c.open('night'), c.open('day'), c.open(undefined)]).toEqual([false, false, true, true]);
    c.tick(1);
    expect([c.night, c.open('night'), c.open('day'), c.open(undefined)]).toEqual([true, true, false, true]);
    expect(c.bedtime).toBe(false);
    c.tick(BEDTIME - EVENING);
    expect(c.bedtime).toBe(true);
  });

  it('waits at midnight until the student has slept', () => {
    const c = new Clock(MIDNIGHT - 2);
    c.tick(500);
    expect([c.minutes, c.over, c.night]).toEqual([MIDNIGHT, true, true]);
    c.wake(LATE);
    expect([c.day, c.minutes, c.over, c.night]).toEqual([2, LATE, false, false]);
    c.minutes = BEDTIME;
    c.wake();
    expect([c.day, c.minutes]).toEqual([3, EARLY]);
  });

  it('lets the afternoon pass, but never turns the clock back', () => {
    const c = new Clock();
    c.toEvening();
    expect(c.night).toBe(true);
    expect(c.minutes).toBeLessThan(BEDTIME);
    c.minutes = 23 * 60;
    c.toEvening();
    expect(c.minutes).toBe(23 * 60);
  });

  it('writes the time as a clock says it', () => {
    expect([0, 7 * 60 + 5, 12 * 60, 13 * 60 + 40, EVENING, MIDNIGHT].map(clockText)).toEqual(['12:00 am', '7:05 am', '12:00 pm', '1:40 pm', '7:00 pm', '12:00 am']);
  });
});
