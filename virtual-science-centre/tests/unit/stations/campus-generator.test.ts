import { describe, expect, it } from 'vitest';
import { GENERATOR, station } from '../../../src/stations/data/campus/campus-generator';
import { GeneratorModel, emfAt, frequency, peakEmf } from '../../../src/stations/sims/campus/campus-generator.model';

describe('hand generator', () => {
  it('gives a peak of 2.0 V for each turn a second: N B A x 2 pi x rate', () => {
    expect(GENERATOR.turns * GENERATOR.field * GENERATOR.area).toBeCloseTo(0.32, 10);
    expect(peakEmf(1)).toBeCloseTo(2.011, 3);
    expect(peakEmf(2)).toBeCloseTo(2 * peakEmf(1), 10);
    expect(peakEmf(-1.5)).toBeCloseTo(peakEmf(1.5), 10);
  });
  it('is zero with the coil at right angles to the field and greatest with it parallel', () => {
    expect(emfAt(1, 0)).toBeCloseTo(0, 10);
    expect(emfAt(1, Math.PI / 2)).toBeCloseTo(peakEmf(1), 10);
    expect(emfAt(1, Math.PI)).toBeCloseTo(0, 10);
  });
  it('changes direction every half turn', () => {
    expect(emfAt(1, Math.PI / 2)).toBeGreaterThan(0);
    expect(emfAt(1, (3 * Math.PI) / 2)).toBeLessThan(0);
    expect(emfAt(1, Math.PI / 2 + Math.PI)).toBeCloseTo(-emfAt(1, Math.PI / 2), 10);
  });
  it('one turn is one cycle, so the frequency equals the turns each second', () => {
    expect(frequency(3)).toBe(3);
    const check = station.checks[1];
    expect(check.kind === 'number' && check.answer).toBe(frequency(3));
  });
  it('doubling the speed doubles the peak and the frequency, as the first check says', () => {
    expect(peakEmf(3) / peakEmf(1.5)).toBeCloseTo(2, 10);
    expect(frequency(3) / frequency(1.5)).toBe(2);
    const check = station.checks[0];
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/peak value doubles and its frequency doubles/);
  });
  it('the lamp is full at 1.5 turns a second or more, and the slow button is not enough', () => {
    expect(peakEmf(1.5)).toBeGreaterThan(GENERATOR.lampVolts);
    expect(peakEmf(GENERATOR.fast)).toBeGreaterThan(GENERATOR.lampVolts);
    expect(peakEmf(GENERATOR.slow)).toBeLessThan(GENERATOR.lampVolts);
  });
  it('is solved by keeping the lamp bright for three seconds, by hand or by the button', () => {
    const byButton = new GeneratorModel();
    byButton.setAuto(GENERATOR.fast);
    for (let i = 0; i < 100 && !byButton.solved; i++) byButton.step(0.05, false);
    expect(byButton.solved).toBe(true);

    const byHand = new GeneratorModel();
    for (let i = 0; i < 120 && !byHand.solved; i++) {
      byHand.push(2 * Math.PI * 1.8 * 0.05); // 1.8 turns a second
      byHand.step(0.05, true);
    }
    expect(byHand.solved).toBe(true);
    expect(byHand.rate).toBeCloseTo(1.8, 1);

    const tooSlow = new GeneratorModel();
    tooSlow.setAuto(GENERATOR.slow);
    for (let i = 0; i < 200; i++) tooSlow.step(0.05, false);
    expect(tooSlow.solved).toBe(false);
  });
  it('keeps the fastest hand turn on the scale of the meter and the screen', () => {
    // 0.32 x 2 pi x 2.4 = 4.83 V, inside the 5 V scale, so the wave on the screen is never cut flat
    expect(peakEmf(GENERATOR.maxRate)).toBeCloseTo(4.825, 2);
    expect(peakEmf(GENERATOR.maxRate)).toBeLessThan(GENERATOR.fullScale);
    expect(peakEmf(GENERATOR.fast)).toBeLessThan(GENERATOR.fullScale);
    const m = new GeneratorModel();
    for (let i = 0; i < 200; i++) {
      m.push(10); // a wild drag: far more than the handle allows
      m.step(0.05, true);
    }
    expect(Math.abs(m.rate)).toBeLessThanOrEqual(GENERATOR.maxRate + 1e-9);
  });
  it('slows to a stop when the handle is let go, and the bright time starts again', () => {
    const m = new GeneratorModel();
    m.setAuto(GENERATOR.fast);
    for (let i = 0; i < 30; i++) m.step(0.05, false);
    expect(m.bright).toBeGreaterThan(0);
    m.setAuto(null);
    for (let i = 0; i < 200; i++) m.step(0.05, false);
    expect(m.rate).toBe(0);
    expect(m.bright).toBe(0);
  });
});
