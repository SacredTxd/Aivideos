import { describe, expect, it } from 'vitest';
import { BELLJAR, station } from '../../../src/stations/data/body/body-lungs';
import { LungModel, RIGHT_PREDICTION, compare, dm3, flowAt, kPa, pressureOf, volumeOf } from '../../../src/stations/sims/body/body-lungs.model';
import { StationSchema } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/body/layout';

const run = (m: LungModel, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / 0.02); i++) m.update(0.02);
};
/** Move a handle steadily over `seconds`, as a hand or a button does. */
const stroke = (m: LungModel, which: 'diaphragm' | 'ribs', to: number, seconds: number) => {
  const from = m[which];
  const n = Math.round(seconds / 0.02);
  for (let i = 1; i <= n; i++) {
    const x = from + ((to - from) * i) / n;
    if (which === 'diaphragm') m.setDiaphragm(x);
    else m.setRibs(x);
    m.update(0.02);
  }
};

describe('the bell-jar lungs', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.hall).toBe('body');
    expect(station.number).toBe(2);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Biology', topic: 6 });
    const a = ANCHORS['body-lungs'];
    expect(station.position[0]).toBeCloseTo(a.x + Math.sin(a.yaw) * 2.6, 5);
    expect(station.position[2]).toBeCloseTo(a.z + Math.cos(a.yaw) * 2.6, 5);
  });

  it('makes the lungs bigger when the diaphragm flattens and when the ribs swing up and out', () => {
    expect(BELLJAR.atmospheric).toBe(101);
    expect(volumeOf(0, 0)).toBe(2.5);
    expect(volumeOf(1, 0)).toBeCloseTo(2.8, 10);
    expect(volumeOf(0, 1)).toBeCloseTo(2.7, 10);
    expect(volumeOf(1, 1)).toBeCloseTo(3.0, 10);
    expect(volumeOf(2, -1)).toBeCloseTo(2.8, 10);
    // the figures the task quotes
    expect(dm3(volumeOf(1, 0))).toBe('2.80 dm³');
    expect(dm3(volumeOf(0, 1))).toBe('2.70 dm³');
    expect(dm3(BELLJAR.diaphragm)).toBe('0.30 dm³');
    expect(dm3(BELLJAR.ribs)).toBe('0.20 dm³');
    expect(dm3(BELLJAR.rest)).toBe('2.50 dm³');
  });

  it('lowers the pressure when the same air fills a bigger volume, and raises it in a smaller one', () => {
    // pressure x volume stays the same: 101 kPa x 2.5 dm³ = p x 2.8 dm³, so p = 90.2 kPa
    expect(pressureOf(2.5, 2.8)).toBeCloseTo((101 * 2.5) / 2.8, 10);
    expect(pressureOf(2.5, 2.8)).toBeCloseTo(90.18, 2);
    expect(compare(pressureOf(2.5, 2.8))).toBe('below');
    // 101 kPa x 2.8 dm³ = p x 2.5 dm³, so p = 113.1 kPa
    expect(pressureOf(2.8, 2.5)).toBeCloseTo(113.12, 2);
    expect(compare(pressureOf(2.8, 2.5))).toBe('above');
    expect(pressureOf(2.5, 2.5)).toBe(101);
    expect(compare(101)).toBe('equal');
    expect(compare(101.1)).toBe('equal');
    expect(compare(100.7)).toBe('below');
    expect(kPa(101)).toBe('101.0 kPa');
    expect(kPa(pressureOf(2.5, 2.8))).toBe('90.2 kPa');
  });

  it('moves air in when the pressure inside is below atmospheric, and out when it is above', () => {
    expect(flowAt(101)).toBe(0);
    expect(flowAt(96)).toBeCloseTo(0.5, 10);
    expect(flowAt(96)).toBeGreaterThan(0);
    expect(flowAt(106)).toBeLessThan(0);
    const m = new LungModel();
    m.setDiaphragm(1);
    expect(m.volume).toBeCloseTo(2.8, 10);
    expect(m.pressure).toBeCloseTo(90.18, 2);
    expect(m.moving).toBe('in');
    run(m, 3);
    // air came in until the pressure inside was atmospheric again: 0.3 dm³ more air than before
    expect(m.pressure).toBeCloseTo(101, 2);
    expect(m.air - BELLJAR.rest).toBeCloseTo(0.3, 3);
    expect(m.moving).toBe('none');
    m.setDiaphragm(0);
    expect(m.pressure).toBeCloseTo(113.12, 1);
    expect(m.moving).toBe('out');
    run(m, 3);
    expect(m.pressure).toBeCloseTo(101, 2);
    expect(m.air).toBeCloseTo(2.5, 3);
  });

  it('dips less when the diaphragm is pulled slowly, because air comes in as it moves', () => {
    const quick = new LungModel();
    stroke(quick, 'diaphragm', 1, 0.2);
    const slow = new LungModel();
    stroke(slow, 'diaphragm', 1, 2);
    expect(quick.lowest).toBeLessThan(slow.lowest);
    expect(slow.lowest).toBeLessThan(BELLJAR.atmospheric);
    expect(quick.lowest).toBeGreaterThan(pressureOf(2.5, 2.8));
  });

  it('takes the student through the five steps, and keeps the ribs locked until they have said what will happen', () => {
    const m = new LungModel();
    expect(m.step).toBe(0);
    expect(m.ribsLocked).toBe(true);
    m.setRibs(1);
    expect(m.ribs).toBe(0);
    stroke(m, 'diaphragm', 1, 0.9);
    expect(m.lowest).toBeLessThan(BELLJAR.atmospheric - 1);
    run(m, 1.5);
    expect(m.step).toBe(1);
    stroke(m, 'diaphragm', 0, 0.9);
    expect(m.highest).toBeGreaterThan(BELLJAR.atmospheric + 1);
    run(m, 1.5);
    expect(m.step).toBe(2);
    expect(m.ribsLocked).toBe(true);
    m.predict('rises');
    expect(m.step).toBe(3);
    expect(m.predictionRight).toBe(false);
    m.predict('falls');
    expect(m.prediction).toBe('rises');
    expect(m.ribsLocked).toBe(false);
    stroke(m, 'ribs', 1, 0.9);
    // whatever was said, the pressure fell: a bigger volume means a lower pressure
    expect(m.lowest).toBeLessThan(BELLJAR.atmospheric - 1);
    run(m, 1.5);
    expect(m.step).toBe(4);
    expect(m.volume).toBeCloseTo(2.7, 10);
    expect(m.solved).toBe(false);
    stroke(m, 'ribs', 0, 0.9);
    run(m, 1.5);
    expect(m.step).toBe(5);
    expect(m.solved).toBe(true);
    expect(RIGHT_PREDICTION).toBe('falls');
    const right = new LungModel();
    right.step = 2;
    right.predict('falls');
    expect(right.predictionRight).toBe(true);
  });

  it('does not count a step until the air has stopped moving', () => {
    const m = new LungModel();
    m.setDiaphragm(1);
    m.update(0.02);
    expect(m.step).toBe(0);
    run(m, 2);
    expect(m.step).toBe(1);
    // a half pull is not a breath
    const half = new LungModel();
    half.setDiaphragm(0.5);
    run(half, 3);
    expect(half.step).toBe(0);
  });

  it('quotes the composition of inspired and expired air', () => {
    expect(BELLJAR.inspired).toEqual({ oxygen: 21, carbonDioxide: 0.04 });
    expect(BELLJAR.expired).toEqual({ oxygen: 16, carbonDioxide: 4 });
    // 4% is 100 times 0.04%, as the feedback says
    expect(BELLJAR.expired.carbonDioxide / BELLJAR.inspired.carbonDioxide).toBeCloseTo(100, 10);
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toContain('falls below atmospheric pressure');
    expect(second.kind === 'mcq' && second.options[second.answer]).toContain('16%');
    expect(second.kind === 'mcq' && second.options[second.answer]).toContain('0.04%');
    expect(second.feedback).toContain('100 times');
    expect(station.explain.join(' ')).toContain('21% oxygen and 0.04% carbon dioxide');
    expect(station.explain.join(' ')).toContain('16% oxygen and 4% carbon dioxide');
    expect(station.explain.join(' ')).toContain('model values');
  });
});
