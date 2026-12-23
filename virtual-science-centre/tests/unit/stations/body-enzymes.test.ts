import { describe, expect, it } from 'vitest';
import { ENZYME, station } from '../../../src/stations/data/body/body-enzymes';
import { BATH, EnzymeModel, TUBE_NAMES, fits, iodine, rateAt, timeToDigest, timesAsFast } from '../../../src/stations/sims/body/body-enzymes.model';
import { StationSchema } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/body/layout';

/** let whole minutes of the bench's clock pass, in small steps as the game does */
const wait = (m: EnzymeModel, minutes: number): void => {
  for (let i = 0; i < minutes * 50; i++) m.advance(ENZYME.secondsPerMinute / 50);
};

describe('the amylase bench', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.hall).toBe('body');
    expect(station.number).toBe(3);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Biology', topic: 3 });
    const a = ANCHORS['body-enzymes'];
    expect(station.position[0]).toBeCloseTo(a.x + Math.sin(a.yaw) * 2.6, 5);
    expect(station.position[2]).toBeCloseTo(a.z + Math.cos(a.yaw) * 2.6, 5);
  });

  it('has a rate that peaks at the optimum, is a tenth of that at 5 °C and is nothing once the enzyme is denatured', () => {
    expect(BATH).toEqual({ cold: 5, warm: 37, hot: 80 });
    expect(TUBE_NAMES).toEqual({ cold: '5 °C', warm: '37 °C', hot: '80 °C' });
    expect(rateAt(37)).toBeCloseTo(0.25, 12);
    expect(rateAt(5)).toBeCloseTo(0.025, 12);
    expect(rateAt(80)).toBe(0);
    expect(rateAt(60)).toBe(0);
    // rises all the way to the optimum and falls all the way after it
    for (let t = 0; t < 37; t++) expect(rateAt(t + 1)).toBeGreaterThan(rateAt(t));
    for (let t = 37; t < 60; t++) expect(rateAt(t + 1)).toBeLessThan(rateAt(t));
    expect(timeToDigest(37)).toBeCloseTo(4, 9);
    expect(timeToDigest(5)).toBeCloseTo(40, 9);
    expect(timeToDigest(80)).toBe(Infinity);
    // the points the diagram's curve is drawn through, as fractions of the highest rate
    expect(rateAt(0) / rateAt(37)).toBeCloseTo(0.0698, 3);
    expect(rateAt(15) / rateAt(37)).toBeCloseTo(0.205, 3);
    expect(rateAt(25) / rateAt(37)).toBeCloseTo(0.422, 3);
    expect(rateAt(30) / rateAt(37)).toBeCloseTo(0.604, 3);
    expect(rateAt(45) / rateAt(37)).toBeCloseTo(0.652, 3);
  });

  it('turns iodine blue-black only while starch is left', () => {
    expect(iodine(1)).toBe('blue-black');
    expect(iodine(0.01)).toBe('blue-black');
    expect(iodine(0)).toBe('yellow-brown');
  });

  it('tests nothing before the amylase is added, and each tube once a minute', () => {
    const m = new EnzymeModel();
    expect(m.step).toBe(0);
    expect(m.test('warm')).toEqual({ ok: false, why: 'not-started' });
    wait(m, 3);
    expect(m.clock).toBe(0);
    m.start();
    expect(m.test('warm')).toEqual({ ok: true, stage: 'first', minute: 0, colour: 'blue-black' });
    expect(m.test('warm')).toEqual({ ok: false, why: 'tested' });
    expect(m.refusal('cold')).toBeNull();
    wait(m, 1);
    expect(m.test('warm')).toMatchObject({ ok: true, minute: 1, colour: 'blue-black' });
  });

  it('digests the starch by 4 minutes at 37 °C, not in 10 minutes at 5 °C and never at 80 °C', () => {
    const m = new EnzymeModel();
    m.start();
    wait(m, 3.5);
    expect(m.test('warm')).toMatchObject({ minute: 3, colour: 'blue-black' });
    expect(m.fastestFound).toBe(false);
    wait(m, 0.6);
    expect(m.test('warm')).toMatchObject({ minute: 4, colour: 'yellow-brown' });
    // the other two must be tested after the same time before the three can be compared
    expect(m.fastestFound).toBe(false);
    expect(m.step).toBe(1);
    expect(m.test('cold')).toMatchObject({ minute: 4, colour: 'blue-black' });
    expect(m.test('hot')).toMatchObject({ minute: 4, colour: 'blue-black' });
    expect(m.fastestFound).toBe(true);
    expect(m.step).toBe(2);
    expect(m.canMove).toBe(false);
    expect(m.move('cold')).toBe(false);
    wait(m, 20);
    expect(m.clock).toBe(ENZYME.end);
    expect(m.minute).toBe(10);
    expect(m.test('cold')).toMatchObject({ minute: 10, colour: 'blue-black' });
    expect(m.test('hot')).toMatchObject({ minute: 10, colour: 'blue-black' });
    expect(m.tubes.cold.starch).toBeCloseTo(0.75, 9);
    expect(m.tubes.hot.starch).toBe(1);
    expect(m.tubes.warm.starch).toBe(0);
    expect(m.tubes.hot.denatured).toBe(true);
    expect(m.tubes.cold.denatured).toBe(false);
    expect(m.step).toBe(3);
  });

  it('shows that the cold enzyme works when warmed and the heated one does not', () => {
    const m = new EnzymeModel();
    m.start();
    wait(m, 10);
    m.test('warm');
    m.test('cold');
    m.test('hot');
    expect(m.canMove).toBe(true);
    expect(m.move('cold')).toBe(true);
    expect(m.move('cold')).toBe(false);
    expect(m.test('cold')).toEqual({ ok: false, why: 'move-both' });
    wait(m, 2);
    // the second clock waits for both tubes
    expect(m.clockMoved).toBe(0);
    expect(m.move('hot')).toBe(true);
    expect(m.step).toBe(4);
    expect(m.test('warm')).toEqual({ ok: false, why: 'finished' });
    expect(m.test('cold')).toEqual({ ok: true, stage: 'moved', minute: 0, colour: 'blue-black' });
    wait(m, 2.5);
    expect(m.test('cold')).toMatchObject({ minute: 2, colour: 'blue-black' });
    // three quarters of the starch was left, and at 37 °C a quarter goes each minute: 3 minutes
    wait(m, 0.6);
    expect(m.test('cold')).toMatchObject({ minute: 3, colour: 'yellow-brown' });
    expect(m.recoveryShown).toBe(false);
    expect(m.test('hot')).toMatchObject({ minute: 3, colour: 'blue-black' });
    expect(m.recoveryShown).toBe(true);
    wait(m, 10);
    expect(m.clockMoved).toBe(ENZYME.endMoved);
    expect(m.test('hot')).toMatchObject({ minute: 6, colour: 'blue-black' });
    expect(m.tubes.hot.starch).toBe(1);
    expect(m.step).toBe(5);
    expect(m.solved).toBe(false);
  });

  it('lets only starch into the active site of amylase that has not been heated', () => {
    expect(fits('starch', 'amylase')).toBe(true);
    expect(fits('protein', 'amylase')).toBe(false);
    expect(fits('starch', 'heated')).toBe(false);
    expect(fits('protein', 'heated')).toBe(false);
    const m = new EnzymeModel();
    expect(m.offer('starch', 'amylase')).toBe(true);
    expect(m.offer('starch', 'amylase')).toBe(true);
    // the one enzyme is not used up
    expect(m.digested).toBe(2);
    expect(m.keysTried).toBe(false);
    expect(m.offer('protein', 'heated')).toBe(false);
    expect(m.keysTried).toBe(false);
    expect(m.offer('protein', 'amylase')).toBe(false);
    expect(m.offer('starch', 'heated')).toBe(false);
    expect(m.keysTried).toBe(true);
    expect(m.digested).toBe(2);
  });

  it('is solved by the whole run, as the buttons do it', () => {
    const m = new EnzymeModel();
    m.start();
    wait(m, 4.4);
    for (const t of ['warm', 'cold', 'hot'] as const) m.test(t);
    wait(m, 6);
    m.move('cold');
    m.move('hot');
    wait(m, 3.4);
    m.test('cold');
    m.test('hot');
    m.offer('starch', 'amylase');
    m.offer('protein', 'amylase');
    expect(m.solved).toBe(false);
    m.offer('starch', 'heated');
    expect(m.step).toBe(6);
    expect(m.solved).toBe(true);
  });

  it('agrees with its checks', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'number' && first.answer).toBe(timesAsFast(12, 3));
    expect(timesAsFast(12, 3)).toBe(4);
    expect(second.kind === 'mcq' && second.options[second.answer]).toContain('only less active');
    expect(station.explain.join(' ')).toContain('amylase, which digests starch to maltose');
  });
});
