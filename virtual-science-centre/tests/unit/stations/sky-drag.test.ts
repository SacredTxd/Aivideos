import { describe, expect, it } from 'vitest';
import { DRAG, station } from '../../../src/stations/data/sky/sky-drag';
import { dragOn, DragModel, reading } from '../../../src/stations/sims/sky/sky-drag.model';

const text = [station.tryIt, ...station.explain, ...station.checks.map((c) => c.feedback)].join(' ');
const wait = (m: DragModel, seconds: number): number => {
  let taken = 0;
  for (let t = 0; t < seconds; t += 1 / 60) if (m.step(1 / 60)) taken++;
  return taken;
};

describe('drag station: the figures', () => {
  it('at 20 m/s: ½ × 1.2 × 20² × Cd × area', () => {
    // ½ × 1.2 × 400 = 240 N for each m² at Cd = 1
    expect(0.5 * 1.2 * 20 ** 2).toBeCloseTo(240, 9);
    expect(dragOn('plate', 20)).toBeCloseTo(240 * 1.2 * 0.1, 9); // 28.8 N
    expect(dragOn('ball', 20)).toBeCloseTo(12, 9);
    expect(dragOn('drop', 20)).toBeCloseTo(2.4, 9);
    expect(dragOn('large', 20)).toBeCloseTo(57.6, 9);
  });
  it('writes the whole table as the panel does', () => {
    const table = DRAG.order.map((s) => DRAG.speeds.map((v) => reading(dragOn(s, v)).replace('\u00a0', ' ')));
    expect(table).toEqual([
      ['7.2 N', '28.8 N', '64.8 N'],
      ['3.0 N', '12.0 N', '27.0 N'],
      ['0.6 N', '2.4 N', '5.4 N'],
      ['14.4 N', '57.6 N', '129.6 N'],
    ]);
  });
  it('twice the speed gives four times the drag, twice the area twice the drag', () => {
    for (const s of DRAG.order) expect(dragOn(s, 20) / dragOn(s, 10)).toBeCloseTo(4, 9);
    for (const v of DRAG.speeds) expect(dragOn('large', v) / dragOn('plate', v)).toBeCloseTo(2, 9);
  });
  it('every reading fits on the dial', () => {
    for (const s of DRAG.order) for (const v of DRAG.speeds) expect(dragOn(s, v)).toBeLessThan(DRAG.full);
  });
  it('the text gives the same numbers', () => {
    expect(text).toContain('7.2 N on the flat plate at 10 m/s, and 28.8 N at 20 m/s');
    expect(text).toContain('28.8 N on the flat plate, 12 N on the ball and only 2.4 N on the teardrop');
    expect(text).toContain('In this model');
    const { plate, ball, drop, large } = DRAG.shapes;
    expect(new Set([plate.area, ball.area, drop.area]).size).toBe(1);
    expect(large.area).toBe(2 * plate.area);
  });
});

describe('drag station: how it is worked', () => {
  it('takes a reading once the arm hangs still, and only once', () => {
    const m = new DragModel();
    wait(m, 3);
    expect(m.of('plate', 10)).toBeNull();
    m.hang('plate');
    expect(wait(m, 4)).toBe(1);
    expect(m.of('plate', 10)).toBeCloseTo(7.2, 9);
    expect(m.shown).toBeCloseTo(7.2, 1);
    expect(wait(m, 4)).toBe(0);
  });
  it('needs all four shapes at 20 m/s and one of them at 10 m/s', () => {
    const m = new DragModel();
    m.setGear(1);
    for (const s of DRAG.order) {
      expect(m.solved).toBe(false);
      m.hang(s);
      wait(m, 5);
    }
    expect(m.left).toEqual([]);
    expect(m.solved).toBe(false);
    m.setGear(0);
    wait(m, 5);
    expect(m.twoSpeeds).toBe(true);
    expect(m.solved).toBe(true);
  });
  it('has three speeds and no more', () => {
    const m = new DragModel();
    m.setGear(9);
    expect(m.wanted).toBe(30);
    m.setGear(-1);
    expect(m.wanted).toBe(10);
  });
});

describe('drag station: the checks', () => {
  it('a faster cyclist meets more air resistance, a flat diver more than one head first', () => {
    const [bike, divers] = station.checks;
    expect(bike.kind === 'mcq' && bike.options[bike.answer]).toBe('It gets larger');
    expect(divers.kind === 'mcq' && divers.options[divers.answer]).toBe('The air resistance is larger on the diver who lies flat');
  });
});
