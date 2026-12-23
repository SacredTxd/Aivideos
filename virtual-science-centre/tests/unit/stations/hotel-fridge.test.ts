import { describe, expect, it } from 'vitest';
import { ringOf } from '../../../src/core/anchor';
import { station } from '../../../src/stations/data/hotel/hotel-fridge';
import { AIR, COLD_SIDE, COOLER, COP, Circuit, DEGREES, FridgeModel, GOAL_MINUTES, HOTTER, HOT_SIDE, KITCHEN, LOOP_TURNS, MOST_MINUTES, MOTOR, PARTS, energy, rise, route, warmth, type Part, type V3 } from '../../../src/stations/sims/hotel/hotel-fridge.model';
import { StationSchema, markCheck } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/hotel/layout';

describe('the fridge: energy', () => {
  it('gives out what it takes in and the work of its motor', () => {
    expect(COLD_SIDE).toBe(250);
    expect(MOTOR).toBe(100);
    expect(HOT_SIDE).toBe(350);
    expect(COP).toBe(2.5);
  });

  it('warms the closed kitchen by 2.0 °C in an hour with its door open', () => {
    expect(AIR).toBeCloseTo(180, 9);
    expect((HOT_SIDE - COLD_SIDE) * 3600).toBe(360_000);
    expect(rise(60)).toBeCloseTo(2, 9);
    expect(rise(10)).toBeCloseTo(1 / 3, 9);
  });

  it('cools the air in front by 10 °C and warms the air behind by 14 °C', () => {
    expect(COOLER).toBeCloseTo(10, 9);
    expect(HOTTER).toBeCloseTo(14, 9);
    // the air never gets as cold as the cold coils, nor as hot as the hot ones
    expect(KITCHEN.start - COOLER).toBeGreaterThan(DEGREES.cold);
    expect(KITCHEN.start + rise(MOST_MINUTES) + HOTTER).toBeLessThan(DEGREES.hot);
  });

  it('keeps the books of the packet at every place', () => {
    expect(energy('cold', 0)).toEqual({ taken: 0, work: 0, given: 0 });
    expect(energy('cold', 0.5)).toEqual({ taken: 125, work: 0, given: 0 });
    expect(energy('pump', 1)).toEqual({ taken: 250, work: 100, given: 0 });
    const end = energy('tube', 1);
    expect(end.taken + end.work).toBe(end.given);
  });

  it('is cold before the pump and hot after it', () => {
    expect(warmth('suction', 0.5)).toBe(DEGREES.cold);
    expect(warmth('line', 0.5)).toBe(DEGREES.gas);
    expect(warmth('hot', 0.5)).toBe(DEGREES.hot);
    expect(warmth('tube', 1)).toBe(DEGREES.cold);
    expect(DEGREES.gas).toBeGreaterThan(DEGREES.hot);
  });
});

describe('the fridge: the circuit', () => {
  const box: Record<Part, V3[]> = {
    cold: route([[0, 1, 0], [0, 2, 0], [1, 2, 0]], 0.1),
    suction: [[1, 2, 0], [2, 2, 0]],
    pump: [[2, 2, 0], [2, 1.5, 0]],
    line: [[2, 1.5, 0], [2, 1, 0]],
    hot: [[2, 1, 0], [1, 1, 0]],
    tube: [[1, 1, 0], [0, 1, 0]],
  };
  const c = new Circuit(box);
  it('passes the parts in their order, all the way round', () => {
    const seen: Part[] = [];
    for (let i = 0; i < 1000; i++) {
      const { part, u } = c.where(i / 1000);
      expect(u).toBeGreaterThanOrEqual(0);
      expect(u).toBeLessThanOrEqual(1);
      if (seen[seen.length - 1] !== part) seen.push(part);
    }
    expect(seen).toEqual(PARTS);
    expect(c.legs.reduce((a, l) => a + l.takes, 0)).toBeCloseTo(1, 9);
  });

  it('never jumps, and moves faster as a gas', () => {
    const step = (s: number) => Math.hypot(...c.point(s + 0.001).map((v, i) => v - c.point(s)[i]));
    for (let s = 0; s < 1; s += 0.001) expect(step(s)).toBeLessThan(0.02);
    expect(step(c.start('line') + 0.02)).toBeGreaterThan(2 * step(c.start('tube') + 0.02));
  });
});

describe('the fridge: the station', () => {
  it('is solved by one lap and an hour with the door open', () => {
    const m = new FridgeModel();
    m.setDoor(1);
    expect(m.door).toBe(0);
    for (let i = 0; i < 2 * LOOP_TURNS - 1; i++) m.crank(0.5);
    expect(m.looped).toBe(false);
    m.crank(0.5);
    expect(m.looped).toBe(true);
    // with the door shut the clock stands still
    m.crank(2);
    expect(m.minutes).toBe(0);
    m.setDoor(1);
    expect(m.front).toBeCloseTo(18, 9);
    for (let i = 0; i < 6; i++) {
      expect(m.solved).toBe(false);
      m.crank(1);
    }
    expect(m.minutes).toBe(GOAL_MINUTES);
    expect(m.solved).toBe(true);
    expect(m.room).toBeCloseTo(30, 9);
    expect(m.front).toBeCloseTo(20, 9);
    expect(m.back).toBeCloseTo(44, 9);
  });

  it('cannot be cranked backwards, nor past two hours', () => {
    const m = new FridgeModel();
    m.crank(-2);
    expect(m.turns).toBe(0);
    m.crank(3);
    m.setDoor(1);
    m.crank(50);
    expect(m.minutes).toBe(MOST_MINUTES);
    expect(m.room).toBeCloseTo(32, 9);
  });

  it('is a valid station at its ring', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    expect(station.position).toEqual(ringOf(ANCHORS['hotel-fridge']));
  });

  it('writes and marks the figures of the model', () => {
    const [, energyText, copText, foodText] = station.explain;
    for (const s of [`${COLD_SIDE} + ${MOTOR} = ${HOT_SIDE} J`, '360 000 J', `${AIR} kg`, `${rise(60).toFixed(1)} °C`, `${HOT_SIDE - COLD_SIDE} J every second`]) expect(energyText).toContain(s);
    expect(copText).toContain(`${COLD_SIDE} ÷ ${MOTOR} = ${COP}`);
    expect(foodText).toContain(`${DEGREES.inside} °C or below`);
    expect(markCheck(station.checks[0], 200 + 80)).toBe(true);
    expect(markCheck(station.checks[0], 200 - 80)).toBe(false);
    expect(markCheck(station.checks[1], 0)).toBe(true);
  });

  it('keeps to plain punctuation', () => {
    const text = [station.title, station.tryIt, ...station.explain, ...station.checks.flatMap((x) => [x.prompt, x.feedback, ...(x.kind === 'mcq' ? x.options : [])])].join(' ');
    expect(text).not.toMatch(/[;—!]/);
  });
});
