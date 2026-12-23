import { describe, expect, it } from 'vitest';
import { ringOf } from '../../../src/core/anchor';
import { station } from '../../../src/stations/data/hotel/hotel-washing-machine';
import { AT_BEST, CLEAN, CREASES, CUP, DRY, ENOUGH, GOAL, LATENT, LEFT, RADIUS, SLOWER, SOAKED, SPEEDS, SPIN, TOO_MUCH, WasherModel, acceleration, drying, leftAt, omega, removed, spinEnergy, timesG, verdict, type Speed } from '../../../src/stations/sims/hotel/hotel-washing-machine.model';
import { StationSchema, markCheck } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/hotel/layout';

const run = (m: WasherModel, seconds: number) => {
  const seen: string[] = [];
  for (let t = 0; t < seconds; t += 0.05) {
    const e = m.tick(0.05);
    if (e) seen.push(e);
  }
  return seen;
};

describe('the washing machine: detergent', () => {
  it('cleans better up to 50 ml and no better after that', () => {
    expect(removed(0)).toBe(20);
    expect(removed(25)).toBeCloseTo(57.5, 9);
    expect(Math.round(removed(25))).toBe(58);
    expect(removed(ENOUGH)).toBe(AT_BEST);
    expect(removed(CUP)).toBe(AT_BEST);
  });

  it('calls 50 and 60 ml right, 40 too little and 70 too much', () => {
    expect([40, 50, 60, 70].map(verdict)).toEqual(['too little', 'right', 'right', 'too much']);
    expect(removed(40)).toBeLessThan(CLEAN);
    expect(TOO_MUCH).toBeGreaterThan(ENOUGH);
  });
});

describe('the washing machine: spin', () => {
  it('works the acceleration at 1200 revolutions a minute', () => {
    expect(RADIUS).toBe(0.25);
    expect(omega(1200)).toBeCloseTo(125.66, 2);
    expect(Math.round(acceleration(1200))).toBe(3948);
    expect(Math.round(timesG(1200))).toBe(395);
  });

  it('works the other speeds on the wheel', () => {
    expect(SPEEDS.map((s) => Math.round(acceleration(s)))).toEqual([439, 1755, 3948, 5373]);
    expect(SPEEDS.map((s) => Math.round(timesG(s)))).toEqual([44, 175, 395, 537]);
    // half the speed, a quarter of the acceleration
    expect(acceleration(800) / acceleration(400)).toBeCloseTo(4, 9);
  });

  it('leaves less water the faster it spins, by the table', () => {
    expect(leftAt(0)).toBe(SOAKED);
    for (const s of SPEEDS) expect(leftAt(s)).toBeCloseTo(LEFT[s], 9);
    expect(leftAt(1000)).toBeCloseTo((LEFT[800] + LEFT[1200]) / 2, 9);
    // the shares of the dry mass that makers give for cotton
    expect([800, 1200, 1400].map((s) => Math.round((LEFT[s as Speed] / DRY) * 100))).toEqual([70, 53, 50]);
    expect(SPEEDS.filter((s) => LEFT[s] < GOAL)).toEqual([1200, 1400]);
    expect(SPEEDS.map((s) => CREASES[s].marks)).toEqual([0, 1, 2, 4]);
  });

  it('saves more energy in the dryer than the spin costs', () => {
    expect(LEFT[800] - LEFT[1200]).toBeCloseTo(0.85, 9);
    expect(drying(0.85)).toBeCloseTo(1.921, 3);
    expect(LEFT[1200] - LEFT[1400]).toBeCloseTo(0.15, 9);
    expect(spinEnergy).toBeCloseTo(0.24, 9);
    expect(drying(0.85)).toBeGreaterThan(spinEnergy);
  });
});

describe('the washing machine: the station', () => {
  const wash = (m: WasherModel, ml: number) => {
    for (let i = 0; i < ml / 10; i++) m.pour(10);
    expect(m.start()).toBe(true);
    expect(run(m, 5.5)).toEqual(['washed']);
  };
  it('sends the load back when the dose is wrong', () => {
    const m = new WasherModel();
    expect(m.start()).toBe(false);
    wash(m, 20);
    expect(m.phase).toBe('pour');
    wash(m, 90);
    expect(m.phase).toBe('pour');
    expect(m.last).toBe(90);
    wash(m, 50);
    expect(m.phase).toBe('spin');
  });

  it('is solved by five pours, a wash and three speeds', () => {
    const m = new WasherModel();
    wash(m, 50);
    for (const s of [400, 800, 1200] as const) {
      expect(m.solved).toBe(false);
      m.ask(s);
      expect(run(m, 6)).toEqual(['measured']);
      expect(m.water).toBe(LEFT[s]);
    }
    expect(m.solved).toBe(true);
  });

  it('does not take 1400, and wants a new load after it', () => {
    const m = new WasherModel();
    wash(m, 60);
    for (const s of [400, 800, 1400]) {
      m.ask(s);
      run(m, 6);
    }
    expect(m.measured.size).toBe(3);
    expect(m.solved).toBe(false);
    m.ask(1200);
    expect(run(m, 6)).toEqual([]);
    expect(m.water).toBe(LEFT[1400]);
    m.load();
    expect(m.water).toBe(SOAKED);
    m.ask(1200);
    run(m, 6);
    expect(m.solved).toBe(true);
  });

  it('is a valid station at its ring', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    expect(station.position).toEqual(ringOf(ANCHORS['hotel-washing-machine']));
    expect(station.enrichment).toBe(true);
  });

  it('writes and marks the figures of the model', () => {
    const [soap, , spin, energy] = station.explain;
    for (const t of [`${Math.round(removed(25))} %`, `${ENOUGH} ml removed ${AT_BEST} %`]) expect(soap).toContain(t);
    for (const t of [`${omega(1200).toFixed(1)} rad/s`, `${Math.round(acceleration(1200))} m/s²`, `${Math.round(timesG(1200))} times g`, `${RADIUS} m`, `${SLOWER} times slower`]) expect(spin).toContain(t);
    for (const t of [`${LATENT} MJ`, `${(LEFT[1200] - LEFT[1400]).toFixed(2)} kg more`, `0.85 × ${LATENT} = ${drying(0.85).toFixed(1)} MJ`, `${spinEnergy.toFixed(2)} MJ (${SPIN.power} W for ${SPIN.minutes} minutes)`]) expect(energy).toContain(t);
    expect(station.tryIt).toContain(`${GOAL} kg`);
    expect(markCheck(station.checks[0], 1)).toBe(true);
    expect(markCheck(station.checks[1], drying(LEFT[1400]))).toBe(true);
    expect(markCheck(station.checks[1], LEFT[1400] + LATENT)).toBe(false);
  });

  it('keeps to plain punctuation', () => {
    const text = [station.title, station.tryIt, ...station.explain, ...station.checks.flatMap((x) => [x.prompt, x.feedback, ...(x.kind === 'mcq' ? x.options : [])])].join(' ');
    expect(text).not.toMatch(/[;—!]/);
  });
});
