import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-waves';
import { periodOf, restOf, speedOf, wavelengthOf, WAVES, WaveModel, type Kind } from '../../../src/stations/sims/light/light-waves.model';

const FRAME = 1 / 60;
const run = (model: WaveModel, seconds: number, each?: (t: number) => void): void => {
  for (let i = 0; i < Math.round(seconds / FRAME); i++) {
    each?.(model.time);
    model.step(FRAME);
  }
};
/** where the spring is furthest to the far side now: the crests, found from the shape of the spring itself */
const crests = (model: WaveModel, kind: Kind = 'across'): number[] => {
  const step = 0.001;
  const reach = 100; // a crest is the highest point for 0.1 m either way
  const y: number[] = [];
  for (let i = 0; i * step <= WAVES.length; i++) y.push(model.at(i * step, kind));
  const out: number[] = [];
  for (let i = reach; i < y.length - reach; i++) {
    if (y[i] < 0.01) continue;
    let top = true;
    for (let j = i - reach; j <= i + reach && top; j++) if (y[j] > y[i] || (y[j] === y[i] && j < i)) top = false;
    if (top) out.push(i * step);
  }
  return out;
};
/** the gap between each coil and the next, in m */
const gaps = (model: WaveModel): number[] => {
  const out: number[] = [];
  for (let i = 0; i + 1 < WAVES.coils; i++) out.push(restOf(i + 1) + model.at(restOf(i + 1), 'along') - restOf(i) - model.at(restOf(i), 'along'));
  return out;
};

describe('wave machine', () => {
  it('speed = frequency x wavelength: 2.0 Hz with 0.50 m and 4.0 Hz with 0.25 m both give 1.0 m/s', () => {
    expect(speedOf(2, 0.5)).toBeCloseTo(1, 12);
    expect(speedOf(4, 0.25)).toBeCloseTo(1, 12);
    expect(wavelengthOf(WAVES.speed, 2)).toBeCloseTo(0.5, 12);
    expect(wavelengthOf(WAVES.speed, 4)).toBeCloseTo(0.25, 12);
    expect(periodOf(2)).toBeCloseTo(0.5, 12);
    expect(periodOf(4)).toBeCloseTo(0.25, 12);
    expect(WAVES.speed).toBe(1);
    // the spring: 81 coils 5 cm apart, the marked one at the 2.0 m mark
    expect(restOf(1) - restOf(0)).toBeCloseTo(0.05, 12);
    expect(restOf(WAVES.coils - 1)).toBeCloseTo(4, 12);
    expect(restOf(WAVES.marked)).toBeCloseTo(2, 12);
  });

  it('each coil copies the end of the spring, later by its distance divided by the speed', () => {
    const model = new WaveModel();
    model.shake('across', 2);
    run(model, 3);
    const t = model.time;
    for (const x of [0, 0.3, 1, 1.5, 2.25]) {
      // the end follows 0.14 m x sin(2 pi x 2 Hz x t): a coil x m along is x / 1.0 s behind
      expect(model.at(x, 'across')).toBeCloseTo(0.14 * Math.sin(2 * Math.PI * 2 * (t - x / WAVES.speed)), 3);
    }
    // the front of the wave has travelled 3.0 m in 3.0 s: beyond it the spring is still at rest
    expect(Math.abs(model.at(2.9, 'across'))).toBeGreaterThan(0.01);
    expect(model.at(3.2, 'across')).toBe(0);
    expect(model.at(4, 'across')).toBe(0);
    // and it reaches the far end, 4.0 m away, after 4.0 s
    run(model, 1.2);
    expect(Math.abs(model.at(3.9, 'across'))).toBeGreaterThan(0.01);
  });

  it('side to side at 2 Hz: a transverse wave of amplitude 0.14 m whose crests are 0.50 m apart on the spring', () => {
    const model = new WaveModel();
    model.shake('across', 2);
    run(model, 6);
    const tops = crests(model);
    expect(tops.length).toBeGreaterThanOrEqual(7);
    for (let i = 1; i < tops.length; i++) expect(tops[i] - tops[i - 1]).toBeCloseTo(0.5, 2);
    for (const x of tops) expect(model.at(x, 'across')).toBeCloseTo(0.14, 3);
    // nothing moves along the spring: the vibrations are at right angles to the direction of travel
    for (let i = 0; i < WAVES.coils; i++) expect(model.at(restOf(i), 'along')).toBe(0);
    const r = model.reading!;
    expect(r.kind).toBe('across');
    expect(r.shakes).toBe(3);
    expect(r.seconds).toBeCloseTo(1.5, 3);
    expect(r.frequency).toBeCloseTo(2, 2);
    expect(r.wavelength).toBeCloseTo(0.5, 3);
    expect(speedOf(r.frequency, r.wavelength)).toBeCloseTo(1, 6);
    // the marks drawn on the ruler stand at the crests of the spring
    const marks = model.marks();
    expect(marks.length).toBeGreaterThanOrEqual(7);
    for (const x of marks) expect(tops.some((c) => Math.abs(c - x) < 0.01)).toBe(true);
    expect(model.made).toEqual({ across: true, along: false });
    expect(model.speeds.length).toBe(1);
    expect(model.solved).toBe(false);
  });

  it('side to side at 4 Hz: twice the frequency, half the wavelength, the same speed', () => {
    const model = new WaveModel();
    model.shake('across', 4);
    run(model, 6);
    const tops = crests(model);
    expect(tops.length).toBeGreaterThanOrEqual(15);
    for (let i = 1; i < tops.length; i++) expect(tops[i] - tops[i - 1]).toBeCloseTo(0.25, 2);
    const r = model.reading!;
    expect(r.frequency).toBeCloseTo(4, 2);
    expect(r.wavelength).toBeCloseTo(0.25, 3);
    expect(speedOf(r.frequency, r.wavelength)).toBeCloseTo(1, 6);
  });

  it('to and fro: a longitudinal wave, with compressions one wavelength apart and no coil passing another', () => {
    for (const [f, lambda] of [[2, 0.5], [4, 0.25]] as const) {
      const model = new WaveModel();
      model.shake('along', f);
      run(model, 6.03);
      // nothing moves across the table: the vibrations are parallel to the direction of travel
      for (let i = 0; i < WAVES.coils; i++) expect(model.at(restOf(i), 'across')).toBe(0);
      const g = gaps(model);
      expect(Math.min(...g)).toBeGreaterThan(0.01);
      expect(Math.min(...g)).toBeLessThan(0.03); // compressions: closer than the 5 cm of the spring at rest
      expect(Math.max(...g)).toBeGreaterThan(0.07); // rarefactions: further apart
      const r = model.reading!;
      expect(r.kind).toBe('along');
      expect(r.frequency).toBeCloseTo(f, 2);
      expect(r.wavelength).toBeCloseTo(lambda, 3);
      // each mark on the ruler stands where the coils are closest together
      const marks = model.marks().filter((x) => x > 0.1 && x < 3.9);
      expect(marks.length).toBeGreaterThanOrEqual(6);
      for (let i = 1; i < marks.length; i++) expect(marks[i] - marks[i - 1]).toBeCloseTo(lambda, 3);
      const squeeze = (x: number): number => (model.at(x + 0.005, 'along') - model.at(x - 0.005, 'along')) / 0.01;
      for (const x of marks) {
        expect(squeeze(x)).toBeLessThan(-0.45);
        expect(squeeze(x)).toBeLessThanOrEqual(squeeze(x + lambda / 8) + 1e-6);
        expect(squeeze(x)).toBeLessThanOrEqual(squeeze(x - lambda / 8) + 1e-6);
        // half a wavelength on is a rarefaction: the coils are stretched apart
        if (x + lambda / 2 < 3.9) expect(squeeze(x + lambda / 2)).toBeGreaterThan(0.45);
      }
    }
  });

  it('the wave transfers energy, not matter: the marked coil only vibrates about its place and ends where it began', () => {
    for (const kind of ['across', 'along'] as const) {
      const model = new WaveModel();
      const x = restOf(WAVES.marked);
      model.shake(kind, 2);
      run(model, 3);
      // over two whole periods the coil is as much to one side of its place as to the other
      let sum = 0;
      let reach = 0;
      let n = 0;
      run(model, 1, () => {
        sum += model.at(x, kind);
        reach = Math.max(reach, Math.abs(model.at(x, kind)));
        n++;
      });
      expect(sum / n).toBeCloseTo(0, 3);
      expect(reach).toBeCloseTo(WAVES.swing[kind][2], 2);
      // let go: the last of the wave passes, and every coil is back where it started
      model.hand(null);
      run(model, 5);
      for (let i = 0; i < WAVES.coils; i++) expect(model.at(restOf(i), kind)).toBe(0);
    }
  });

  it('the buttons alone reach the goal: both kinds of wave, and the speed at two frequencies', () => {
    const model = new WaveModel();
    model.shake('across', 2);
    run(model, 3);
    expect(model.made.across).toBe(true);
    expect(model.speeds.map((s) => s.frequency.toFixed(1))).toEqual(['2.0']);
    expect(model.solved).toBe(false);
    model.shake('along', 4);
    run(model, 2.5);
    expect(model.made.along).toBe(true);
    expect(model.speeds.map((s) => s.frequency.toFixed(1))).toEqual(['2.0', '4.0']);
    expect(model.speeds.map((s) => s.wavelength.toFixed(2))).toEqual(['0.50', '0.25']);
    for (const s of model.speeds) expect(speedOf(s.frequency, s.wavelength)).toBeCloseTo(1, 6);
    expect(model.solved).toBe(true);
  });

  it('the same frequency twice counts once: the speed must be found at two different frequencies', () => {
    const model = new WaveModel();
    model.shake('across', 2);
    run(model, 3);
    model.shake('along', 2);
    run(model, 3);
    expect(model.made).toEqual({ across: true, along: true });
    expect(model.speeds.length).toBe(1);
    expect(model.solved).toBe(false);
    model.shake('across', 4);
    run(model, 3);
    expect(model.solved).toBe(true);
  });

  it('a hand with its own steady rhythm is timed: 1.6 shakes each second gives 1.6 Hz and 0.625 m', () => {
    const model = new WaveModel();
    run(model, 6, (t) => model.hand('across', 0.1 * Math.sin(2 * Math.PI * 1.6 * t)));
    const r = model.reading!;
    expect(r.frequency).toBeCloseTo(1.6, 1);
    expect(r.wavelength).toBeCloseTo(0.625, 2);
    expect(speedOf(r.frequency, r.wavelength)).toBeCloseTo(1, 6);
    const tops = crests(model);
    expect(tops.length).toBeGreaterThanOrEqual(5);
    for (let i = 1; i < tops.length; i++) expect(tops[i] - tops[i - 1]).toBeCloseTo(0.625, 1);
    expect(model.made.across).toBe(true);
    // letting go ends the reading
    model.hand(null);
    run(model, 0.5);
    expect(model.reading).toBeNull();
    expect(model.shaking).toBeNull();
  });

  it('an unsteady hand gives no reading, and a hand that moves too little is not counted as shaking', () => {
    const model = new WaveModel();
    // shakes that take 0.3 s, then 0.7 s, in turn
    run(model, 6, (t) => {
      const phase = t % 1;
      model.hand('across', 0.1 * Math.sin(2 * Math.PI * (phase < 0.3 ? phase / 0.3 : (phase - 0.3) / 0.7)));
    });
    expect(model.reading).toBeNull();
    expect(model.made.across).toBe(false);
    const still = new WaveModel();
    run(still, 4, (t) => still.hand('across', 0.01 * Math.sin(2 * Math.PI * 2 * t)));
    expect(still.reading).toBeNull();
  });

  it('however wildly the handle is moved to and fro, the coils never pass one another', () => {
    const model = new WaveModel();
    let least = Infinity;
    run(model, 8, (t) => {
      model.hand('along', Math.sin(t * 37) > 0 ? 1 : -1);
      least = Math.min(least, ...gaps(model));
    });
    expect(least).toBeGreaterThan(0.01);
    // the handle cannot leave its slot
    expect(Math.abs(model.endAt.along)).toBeLessThanOrEqual(WAVES.along + 1e-9);
    model.hand('across', 5);
    run(model, 1);
    expect(model.endAt.across).toBeCloseTo(WAVES.across, 6);
  });

  it('the checks: 4.0 Hz x 0.25 m = 1.0 m/s, and a to-and-fro wave is longitudinal', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'number' && first.answer).toBe(speedOf(4, 0.25));
    expect(first.kind === 'number' && first.unit).toBe('m/s');
    expect(second.kind === 'mcq' && second.options[second.answer]).toBe('Longitudinal: the coils vibrate parallel to the direction in which the wave travels');
    expect(station.explain[3]).toContain('2.0 Hz gave a wavelength of 0.50 m');
    expect(station.explain[3]).toContain('4.0 Hz gave 0.25 m');
    expect(station.explain[3]).toContain('1.0 m/s');
    expect(station.explain[0]).toContain('2.0 m mark');
  });
});
