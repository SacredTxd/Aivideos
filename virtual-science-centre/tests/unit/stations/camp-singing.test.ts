import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/camp/camp-singing';
import { echoDistance, echoTime, frequency, FULL_LENGTH, lengthAt, LISTENER, loudness, OPEN, ROCK, SHORTEST, SIGNS, SingingModel, SLOW, SOUND, wavelength } from '../../../src/stations/sims/camp/camp-singing.model';
import { ECHO } from '../../../src/world/camp/layout';

const run = (m: SingingModel, seconds: number) => {
  for (let i = 0; i < seconds * 50; i++) m.step(0.02);
};

describe('the string', () => {
  it('sounds at 110 Hz open and at twice that when it is half as long', () => {
    expect(FULL_LENGTH).toBeCloseTo(1.32, 9);
    expect(frequency(1.32)).toBeCloseTo(110, 9);
    expect(frequency(0.66)).toBeCloseTo(220, 9);
    // the other marks: 0.88 m gives 165 Hz, 0.99 m gives 146.7 Hz
    expect(frequency(lengthAt(8))).toBeCloseTo(165, 9);
    expect(frequency(lengthAt(9))).toBeCloseTo(146.67, 2);
    expect(OPEN % 2).toBe(0);
    expect(OPEN / 2).toBeGreaterThan(SHORTEST);
  });
  it('sends out waves of the right length', () => {
    expect(wavelength(110)).toBeCloseTo(3.09, 2);
    expect(wavelength(220)).toBeCloseTo(1.545, 3);
  });
  it('shows about one swing in two seconds, slowed 200 times', () => {
    expect(110 / SLOW).toBeCloseTo(0.55, 9);
    // the sound then takes 4.7 m ÷ 1.7 m/s = 2.8 s of the picture to reach the owl
    expect((LISTENER / SOUND) * SLOW).toBeCloseTo(2.76, 2);
  });
});

describe('the echo', () => {
  it('takes 0.50 s to the rock face 85 m away and back', () => {
    expect(echoTime(ROCK)).toBeCloseTo(0.5, 9);
    expect(echoDistance(0.5)).toBeCloseTo(85, 9);
    // the wrong signs: not halved, and the speed divided by the time
    expect(340 * 0.5).toBe(170);
    expect(340 / 0.5).toBe(680);
    expect([...SIGNS].sort((a, b) => a - b)).toEqual([85, 170, 680]);
  });
  it('is measured to where the rock face stands in the camp', () => {
    expect(ECHO.distance).toBe(ROCK);
  });
});

describe('the station', () => {
  it('needs a soft and a loud note, the octave and the distance', () => {
    const m = new SingingModel();
    m.pluck(0.4);
    expect(m.heard).toBeNull();
    run(m, 2.9);
    expect(m.heard?.hz).toBeCloseTo(110, 9);
    m.pluck(1);
    run(m, 2.9);
    expect(m.soft && m.loud && m.open).toBe(true);
    expect(m.sung).toBe(false);
    m.marks = 7;
    m.pluck(1);
    run(m, 2.9);
    expect(m.octave).toBe(false);
    m.marks = 6;
    m.pluck(1);
    run(m, 2.9);
    expect(m.heard?.hz).toBeCloseTo(220, 9);
    expect(m.sung).toBe(true);
    m.strike();
    run(m, 0.4);
    expect(m.timed).toBe(false);
    run(m, 0.2);
    expect(m.timed).toBe(true);
    expect(m.clap).toBeCloseTo(0.5, 9);
    expect(m.hang(170)).toBe(false);
    expect(m.solved).toBe(false);
    expect(m.hang(85)).toBe(true);
    expect(m.solved).toBe(true);
  });
  it('tells soft from loud', () => {
    expect(loudness(0.4)).toBe('soft');
    expect(loudness(1)).toBe('loud');
  });
});

describe('the checks', () => {
  it('works out the second cliff', () => {
    // 340 m/s x 0.80 s ÷ 2
    const c = station.checks[1];
    if (c.kind !== 'number') throw new Error('the second check should be a number');
    expect(echoDistance(0.8)).toBeCloseTo(c.answer, 9);
    expect(c.answer).toBe(136);
  });
  it('opens only at night', () => {
    expect(station.hours).toBe('night');
  });
});
