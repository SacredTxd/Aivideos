import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-sound-scope';
import {
  MYSTERY,
  SCOPE,
  SOUND,
  STRING,
  ScopeModel,
  divisionsOf,
  fading,
  frequencyFrom,
  frequencyOf,
  heightOf,
  lengthFor,
  loudnessOf,
  periodMs,
  traceAt,
  wavelengthOf,
  working,
} from '../../../src/stations/sims/light/light-sound-scope.model';

describe('sound scope: the string', () => {
  it('sounds 250 Hz at 0.80 m, 400 Hz at 0.50 m and 500 Hz at 0.40 m', () => {
    expect(frequencyOf(0.8)).toBeCloseTo(250, 9);
    expect(frequencyOf(0.5)).toBeCloseTo(400, 9);
    expect(frequencyOf(0.4)).toBeCloseTo(500, 9);
    expect(frequencyOf(1.0)).toBeCloseTo(200, 9);
  });

  it('at the same tension frequency × length is the same at every length: halving the length doubles the frequency', () => {
    for (let l = STRING.shortest; l <= STRING.longest + 1e-9; l += STRING.step) expect(frequencyOf(l) * l).toBeCloseTo(200, 9);
    expect(frequencyOf(0.4)).toBeCloseTo(2 * frequencyOf(0.8), 9);
    expect(lengthFor(400)).toBeCloseTo(0.5, 9);
    expect(lengthFor(frequencyOf(0.62))).toBeCloseTo(0.62, 9);
  });

  it('a shorter string gives a higher frequency', () => {
    let last = 0;
    for (let l = STRING.longest; l >= STRING.shortest - 1e-9; l -= STRING.step) {
      expect(frequencyOf(l)).toBeGreaterThan(last);
      last = frequencyOf(l);
    }
  });

  it('every note the bridge can make is one a person can hear', () => {
    expect(frequencyOf(STRING.longest)).toBeGreaterThan(SOUND.lowest);
    expect(frequencyOf(STRING.shortest)).toBeLessThan(SOUND.highest);
    expect(SOUND.lowest).toBe(20);
    expect(SOUND.highest).toBe(20000);
  });
});

describe('sound scope: the screen', () => {
  it('shows 10 ms across: 10 divisions at 1.0 ms each', () => {
    expect(SCOPE.divisions * SCOPE.msPerDivision).toBe(10);
  });

  it('a period is 1 ÷ f: 250 Hz takes 4.0 ms, 400 Hz 2.5 ms and 500 Hz 2.0 ms', () => {
    expect(periodMs(250)).toBeCloseTo(4.0, 9);
    expect(periodMs(400)).toBeCloseTo(2.5, 9);
    expect(periodMs(500)).toBeCloseTo(2.0, 9);
    expect(divisionsOf(250)).toBeCloseTo(4.0, 9);
    expect(divisionsOf(500)).toBeCloseTo(2.0, 9);
    // ...and back again
    expect(frequencyFrom(4.0)).toBeCloseTo(250, 9);
    expect(frequencyFrom(2.5)).toBeCloseTo(400, 9);
    expect(frequencyFrom(2.0)).toBeCloseTo(500, 9);
  });

  it('more waves fit on the screen for a higher note: 2.5 at 250 Hz, 5 at 500 Hz', () => {
    expect(SCOPE.divisions / divisionsOf(250)).toBeCloseTo(2.5, 9);
    expect(SCOPE.divisions / divisionsOf(400)).toBeCloseTo(4, 9);
    expect(SCOPE.divisions / divisionsOf(500)).toBeCloseTo(5, 9);
  });

  it('every length the bridge can stop at has a period on a tenth of a division, so the marker can sit on it', () => {
    for (let k = 0; k <= Math.round((STRING.longest - STRING.shortest) / STRING.step); k++) {
      const d = divisionsOf(frequencyOf(STRING.shortest + k * STRING.step));
      expect(Math.abs(d * 10 - Math.round(d * 10))).toBeLessThan(1e-6);
      expect(d).toBeGreaterThanOrEqual(SCOPE.first);
      expect(d).toBeLessThanOrEqual(SCOPE.last);
    }
  });

  it('the trace starts on the middle line going up, peaks after a quarter of a period and is back after one period', () => {
    const f = 250;
    const h = 1.2;
    expect(traceAt(f, h, 0)).toBeCloseTo(0, 9);
    expect(traceAt(f, h, 0.1)).toBeGreaterThan(0);
    expect(traceAt(f, h, 1.0)).toBeCloseTo(h, 9);
    expect(traceAt(f, h, 2.0)).toBeCloseTo(0, 9);
    expect(traceAt(f, h, 3.0)).toBeCloseTo(-h, 9);
    expect(traceAt(f, h, 4.0)).toBeCloseTo(0, 9);
    // the next wave is the same as the first
    for (const ms of [0.3, 1.1, 2.6]) expect(traceAt(f, h, ms + periodMs(f))).toBeCloseTo(traceAt(f, h, ms), 9);
  });

  it('a bigger pull gives a taller trace, in proportion, and the trace always fits the screen', () => {
    expect(heightOf(STRING.soft)).toBeCloseTo(0.6, 9);
    expect(heightOf(STRING.middle)).toBeCloseTo(1.2, 9);
    expect(heightOf(STRING.loud)).toBeCloseTo(2.0, 9);
    expect(heightOf(10)).toBeCloseTo(2 * heightOf(5), 9);
    expect(heightOf(STRING.maxPull)).toBeLessThan(SCOPE.rows / 2);
  });

  it('the height of the trace does not change the period, nor the length the height', () => {
    const model = new ScopeModel();
    model.pluck(STRING.soft);
    const soft = { ...model.note! };
    model.pluck(STRING.loud);
    const loud = { ...model.note! };
    expect(loud.frequency).toBe(soft.frequency);
    expect(heightOf(loud.pull)).toBeGreaterThan(heightOf(soft.pull));
    model.slide(0.4);
    model.pluck(STRING.loud);
    expect(model.note!.frequency).toBeCloseTo(500, 9);
    expect(heightOf(model.note!.pull)).toBe(heightOf(loud.pull));
  });

  it('the note dies away: half the amplitude every 0.8 s, and gone below a fiftieth', () => {
    expect(fading(0)).toBe(1);
    expect(fading(STRING.half)).toBeCloseTo(0.5, 9);
    expect(fading(2 * STRING.half)).toBeCloseTo(0.25, 9);
    expect(fading(4)).toBeGreaterThan(0);
    expect(fading(5)).toBe(0);
    let last = 1;
    for (let t = 0.1; t < 5; t += 0.1) {
      expect(fading(t)).toBeLessThanOrEqual(last);
      last = fading(t);
    }
  });
});

describe('sound scope: plucking and sliding', () => {
  it('a pull of 4 cm or less is soft, 8 cm or more is loud', () => {
    expect(loudnessOf(3)).toBe('soft');
    expect(loudnessOf(4)).toBe('soft');
    expect(loudnessOf(6)).toBe('middle');
    expect(loudnessOf(8)).toBe('loud');
    expect(loudnessOf(12)).toBe('loud');
  });

  it('a touch that hardly moves the string makes no note; a pull cannot pass 12 cm', () => {
    const model = new ScopeModel();
    expect(model.pluck(0.4)).toBe('none');
    expect(model.note).toBeNull();
    model.hold(30);
    expect(model.pull).toBe(STRING.maxPull);
    expect(model.release()).toBe('loud');
    expect(model.note!.pull).toBe(12);
    expect(model.pull).toBe(0);
  });

  it('holding the string stops the note that was sounding, and so does moving the bridge', () => {
    const model = new ScopeModel();
    model.pluck(5);
    expect(model.note).not.toBeNull();
    model.hold(3);
    expect(model.note).toBeNull();
    model.release();
    expect(model.note!.pull).toBe(3);
    model.slide(0.6);
    expect(model.note).toBeNull();
  });

  it('the bridge settles every 2 cm between 0.30 m and 1.00 m, and the buttons step 10 cm', () => {
    const model = new ScopeModel();
    model.slide(0.513);
    expect(model.length).toBe(0.52);
    model.slide(0.1);
    expect(model.length).toBe(STRING.shortest);
    model.slide(3);
    expect(model.length).toBe(STRING.longest);
    model.slide(STRING.length);
    for (const want of [0.7, 0.6, 0.5, 0.4, 0.3, 0.3]) {
      model.slide(model.length - STRING.button);
      expect(model.length).toBe(want);
    }
  });

  it('the marker settles on tenths of a division and the buttons step half a division', () => {
    const model = new ScopeModel();
    expect(model.marker).toBe(1.0);
    model.mark(3.96);
    expect(model.marker).toBe(4.0);
    expect(model.markerMs).toBe(4.0);
    model.mark(0);
    expect(model.marker).toBe(SCOPE.first);
    model.mark(99);
    expect(model.marker).toBe(SCOPE.last);
    model.mark(1.0);
    for (const want of [1.5, 2.0, 2.5]) {
      model.mark(model.marker + SCOPE.button);
      expect(model.marker).toBe(want);
    }
  });
});

describe('sound scope: reading the period', () => {
  it('needs a trace', () => {
    const model = new ScopeModel();
    model.mark(4.0);
    expect(model.read()).toBe('no-trace');
  });

  it('takes the end of the first complete wave, and says what is wrong with half a wave or two', () => {
    const model = new ScopeModel();
    model.pluck(6);
    model.mark(2.0);
    expect(model.read()).toBe('half');
    model.mark(8.0);
    expect(model.read()).toBe('two');
    model.mark(3.5);
    expect(model.read()).toBe('short');
    model.mark(4.5);
    expect(model.read()).toBe('long');
    expect(model.readings).toHaveLength(0);
    model.mark(4.0);
    expect(model.read()).toBe('right');
    expect(model.readings).toEqual([{ length: 0.8, period: 4.0, frequency: 250 }]);
    expect(working(model.readings[0])).toBe('f = 1 ÷ T = 1 ÷ 0.0040 s = 250 Hz');
    // the same length again adds nothing
    expect(model.read()).toBe('again');
    expect(model.readings).toHaveLength(1);
  });

  it('the trace stays to be read after the note has died away', () => {
    const model = new ScopeModel();
    model.pluck(6);
    model.step(6);
    expect(model.level).toBe(0);
    model.mark(4.0);
    expect(model.read()).toBe('right');
  });

  it('the working for 0.40 m and 0.50 m', () => {
    const model = new ScopeModel();
    model.slide(0.4);
    model.pluck(6);
    model.mark(2.0);
    expect(model.read()).toBe('right');
    expect(model.readings[0].frequency).toBeCloseTo(500, 9);
    expect(working(model.readings[0])).toBe('f = 1 ÷ T = 1 ÷ 0.0020 s = 500 Hz');
    model.slide(0.5);
    model.pluck(6);
    model.mark(2.5);
    expect(model.read()).toBe('right');
    expect(working(model.readings[1])).toBe('f = 1 ÷ T = 1 ÷ 0.0025 s = 400 Hz');
  });
});

describe('sound scope: the mystery note and the goal', () => {
  it('the mystery note is 400 Hz: 2.5 ms a wave, from 0.50 m, with a trace 1.2 divisions high', () => {
    expect(MYSTERY.frequency).toBe(400);
    expect(periodMs(MYSTERY.frequency)).toBeCloseTo(2.5, 9);
    expect(lengthFor(MYSTERY.frequency)).toBeCloseTo(0.5, 9);
    expect(heightOf(MYSTERY.pull)).toBeCloseTo(1.2, 9);
    expect(loudnessOf(MYSTERY.pull)).toBe('middle');
  });

  it('is not judged before two frequencies are found', () => {
    const model = new ScopeModel();
    model.slide(0.5);
    model.pluck(MYSTERY.pull);
    expect(model.compare).toBeNull();
    expect(model.matched).toBe(false);
  });

  it('the whole station by the buttons: loud and soft, two frequencies, then the match', () => {
    const model = new ScopeModel();
    expect(model.pluck(STRING.soft)).toBe('soft');
    expect(model.compared).toBe(false);
    expect(model.pluck(STRING.loud)).toBe('loud');
    expect(model.compared).toBe(true);
    // 0.80 m: marker from 1.0 to 4.0 in six presses
    for (let k = 0; k < 6; k++) model.mark(model.marker + SCOPE.button);
    expect(model.read()).toBe('right');
    expect(model.found).toBe(false);
    // 0.70 m: 3.5 divisions, 286 Hz
    model.slide(model.length - STRING.button);
    model.pluck(STRING.loud);
    model.mark(model.marker - SCOPE.button);
    expect(model.read()).toBe('right');
    expect(model.readings[1].period).toBe(3.5);
    expect(Math.round(model.readings[1].frequency)).toBe(286);
    expect(model.found).toBe(true);
    expect(model.solved).toBe(false);
    // the mystery: too long a string is lower, too short is higher
    model.pluck(STRING.middle);
    expect(model.compare).toBe('lower');
    model.slide(0.4);
    model.pluck(STRING.middle);
    expect(model.compare).toBe('higher');
    // the right length, but too soft and then too loud
    model.slide(0.5);
    model.pluck(STRING.soft);
    expect(model.compare).toBe('softer');
    model.pluck(STRING.loud);
    expect(model.compare).toBe('louder');
    expect(model.matched).toBe(false);
    model.pluck(STRING.middle);
    expect(model.compare).toBe('matched');
    expect(model.solved).toBe(true);
    // a later pluck does not undo it
    model.pluck(STRING.loud);
    expect(model.compare).toBeNull();
    expect(model.solved).toBe(true);
  });

  it('a pull within 1 cm of 6 cm matches by hand; 4.9 cm and 7.1 cm do not', () => {
    for (const [pull, want] of [[4.9, false], [5, true], [6.4, true], [7, true], [7.1, false]] as const) {
      const model = new ScopeModel();
      model.readings.push({ length: 0.8, period: 4, frequency: 250 }, { length: 0.4, period: 2, frequency: 500 });
      model.slide(0.5);
      model.pluck(pull);
      expect(model.matched).toBe(want);
    }
  });
});

describe('sound scope station', () => {
  it('the checks are right', () => {
    const [calc, change] = station.checks;
    if (calc.kind !== 'number' || change.kind !== 'mcq') throw new Error('the checks changed kind');
    // 5.0 divisions at 1.0 ms each
    expect(calc.answer).toBeCloseTo(frequencyFrom(5.0 * SCOPE.msPerDivision), 9);
    expect(calc.answer).toBe(200);
    expect(calc.unit).toBe('Hz');
    expect(calc.feedback).toContain('200 Hz');
    expect(change.options[change.answer]).toContain('shorter');
    expect(change.options[change.answer]).toContain('just as far');
  });

  it('the station is the sixth of the hall and says what the model says', () => {
    expect(station.id).toBe('light-sound-scope');
    expect(station.hall).toBe('light');
    expect(station.number).toBe(6);
    expect(station.title.endsWith('?')).toBe(true);
    const text = station.explain.join(' ');
    expect(text).toContain(`${STRING.length.toFixed(2)} m`);
    expect(text).toContain(`${frequencyOf(STRING.length)} Hz`);
    expect(text).toContain(`1 ÷ 0.0040 s = ${frequencyFrom(4.0)} Hz`);
    expect(text).toContain(`1 ÷ 0.0020 s = ${frequencyFrom(2.0)} Hz`);
    expect(text).toContain(`1 ÷ 0.0025 s = ${MYSTERY.frequency} Hz`);
    expect(text).toContain(`${lengthFor(MYSTERY.frequency).toFixed(2)} m`);
    expect(text).toContain(`${SOUND.speed} m/s`);
    expect(text).toContain('20 Hz to 20 000 Hz');
    expect(text).toContain('longitudinal');
    expect(text).toContain('ultrasound');
    expect(text).toContain(`${STRING.maxPull} cm`);
  });

  it('a 500 Hz note in air has a wavelength of 0.66 m', () => {
    expect(wavelengthOf(500)).toBeCloseTo(0.66, 9);
  });
});
