// The student on the seesaw as one of the loads: every weight and moment the station can show, the promise that
// every mass can be balanced, and the promise that the mass goes nowhere.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { emptyCloudSave, sanitiseCloud } from '../../shared/progress';
import { emptySave, sanitise } from '../../src/progress/store';
import { SEESAW, SEESAW_RIDE as RIDE } from '../../src/stations/data/campus';
import { readMass, weightWorking } from '../../src/stations/sims/seesawMass';
import { Beam } from '../../src/stations/sims/seesawModel';
import { RiderModel } from '../../src/stations/sims/seesawRider';

const make = () => new RiderModel(new Beam(0.2));
const run = (m: RiderModel, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) m.step(1 / 60);
};
const masses = Array.from({ length: RIDE.maxKg - RIDE.minKg + 1 }, (_, i) => RIDE.minKg + i);

describe('from mass to weight', () => {
  it('weight = mass x g with g = 10 N/kg: 45 kg x 10 N/kg = 450 N', () => {
    const m = make();
    expect(m.kg).toBe(50);
    expect(m.weight).toBe(500);
    m.setMass(45);
    expect(m.weight).toBe(450);
    expect(weightWorking(45)).toBe('45 kg × 10 N/kg = 450 N');
    // one sandbag is 25 kg, so 250 N is printed on it; two are 500 N
    expect(m.load).toBe(250);
    m.setCount(2);
    expect(m.load).toBe(500);
  });
  it('takes whole kilograms from 20 to 150 and leaves the mass alone for anything else', () => {
    const m = make();
    for (const kg of [20, 150, 73]) expect(m.setMass(kg)).toBe(true);
    for (const kg of [19, 151, 0, -40, 62.5, NaN, Infinity]) expect(m.setMass(kg)).toBe(false);
    expect(m.kg).toBe(73);
  });
  it('reads what people type', () => {
    expect(readMass('62')).toBe(62);
    expect(readMass(' 62 kg ')).toBe(62);
    expect(readMass('62.4')).toBe(62);
    expect(readMass('62,5')).toBe(63);
    for (const t of ['', 'abc', '-5', '6 2', '1e3']) expect(readMass(t)).toBeNull();
  });
});

describe('the moments', () => {
  it('500 N x 1.5 m = 750 N m anticlockwise against 250 N x 2.0 m = 500 N m clockwise: the student goes down', () => {
    const m = make();
    expect(m.anticlockwise).toBe(750);
    expect(m.clockwise).toBe(500);
    expect(m.resultant).toBe(-250);
    expect(m.balanced).toBe(false);
    run(m, 4);
    expect(m.solved).toBe(false);
  });
  it('sitting closer in lets one 250 N sandbag balance 500 N: 500 N x 1.0 m = 250 N x 2.0 m', () => {
    const beam = new Beam(0.2);
    const m = new RiderModel(beam);
    m.nudgeSeat(-1);
    expect(m.seat).toBe(1);
    expect(m.anticlockwise).toBe(500);
    expect(m.clockwise).toBe(500);
    expect(m.balanced).toBe(true);
    run(m, 6);
    expect(Math.abs(beam.tilt)).toBeLessThan(0.02);
    expect(m.solved).toBe(true);
  });
  it('73 kg at 0.5 m: 730 N x 0.5 m = 365 N m, and 250 N x 1.46 m = 365 N m', () => {
    const m = make();
    m.setMass(73);
    m.setSeat(0.5);
    expect(m.anticlockwise).toBe(365);
    expect(m.balancePlace).toBe(1.46);
    m.setBags(1.43);
    expect(m.bagsAt).toBe(1.46);
    expect(m.clockwise).toBe(365);
    expect(m.balanced).toBe(true);
  });
  it('150 kg needs the seat close in and both sandbags: 1500 N x 0.5 m = 500 N x 1.5 m = 750 N m', () => {
    const m = make();
    m.setMass(150);
    m.setSeat(0.5);
    expect(m.anticlockwise).toBe(750);
    expect(m.reach).toBe('past the end');
    m.setCount(2);
    expect(m.reach).toBe('on the beam');
    expect(m.balancePlace).toBe(1.5);
  });
  it('the beam turns towards the larger moment and tips right over, however small the difference', () => {
    for (const [kg, seat, bags, sign] of [[50, 1.0, 2.1, 1], [50, 1.0, 1.9, -1], [73, 0.5, 1.5, 1], [73, 0.5, 1.4, -1]] as const) {
      const beam = new Beam(0.2);
      const m = new RiderModel(beam);
      m.setMass(kg);
      m.setSeat(seat);
      m.bagsAt = bags;
      expect(Math.sign(m.resultant)).toBe(sign);
      run(m, 6);
      expect(beam.tilt).toBeCloseTo(sign * 0.2);
    }
  });
});

describe('every mass can be balanced', () => {
  it('for each kilogram from 20 to 150, some seat and some number of sandbags do it, on the beam and to the centimetre', () => {
    for (const kg of masses) {
      let ways = 0;
      for (const seat of RIDE.seats)
        for (let bags = 1; bags <= RIDE.bags; bags++) {
          const m = make();
          m.setMass(kg);
          m.setSeat(seat);
          m.setCount(bags);
          // worked by hand here, without the model: d = (10 × kg × seat) ÷ (250 × bags), in centimetres
          const cm = (10 * kg * seat * 100) / (250 * bags);
          const fits = cm >= RIDE.bagMin * 100 - 1e-6 && cm <= RIDE.bagMax * 100 + 1e-6;
          expect(m.reach === 'on the beam', `${kg} kg at ${seat} m, ${bags} bag(s)`).toBe(fits);
          if (!fits) continue;
          ways++;
          expect(Math.abs(cm - Math.round(cm)), `${kg} kg at ${seat} m, ${bags} bag(s)`).toBeLessThan(1e-9);
          // slid there by hand (a finger is 4 cm out), and stepped there with the button from either end
          m.setBags(cm / 100 + (cm > 215 ? -0.04 : 0.04));
          expect(m.balanced, `${kg} kg at ${seat} m, ${bags} bag(s)`).toBe(true);
          expect(m.clockwise).toBeCloseTo(10 * kg * seat, 9);
          for (const [from, step] of [[RIDE.bagMin, 1], [RIDE.bagMax, -1]] as const) {
            m.bagsAt = from;
            for (let i = 0; i < 40 && !m.balanced; i++) m.nudgeBags(step);
            expect(m.balanced, `${kg} kg at ${seat} m, ${bags} bag(s), from ${from} m`).toBe(true);
          }
        }
      expect(ways, `${kg} kg`).toBeGreaterThan(0);
    }
  });
  it('sitting closer in never hurts: from 40 kg up, the 0.5 m mark and both sandbags always work', () => {
    for (const kg of masses.filter((k) => k >= 40)) {
      const m = make();
      m.setMass(kg);
      m.setSeat(0.5);
      m.setCount(2);
      expect(m.reach).toBe('on the beam');
      expect(m.balancePlace).toBeCloseTo(kg / 100, 9);
    }
  });
});

describe('moving about', () => {
  it('the seat keeps to the numbered marks', () => {
    const m = make();
    m.setSeat(1.2);
    expect(m.seat).toBe(1.0);
    m.setSeat(9);
    expect(m.seat).toBe(2.0);
    expect(m.canSeat(1)).toBe(false);
    m.nudgeSeat(1);
    expect(m.seat).toBe(2.0);
    m.setSeat(-3);
    expect(m.seat).toBe(0.5);
    expect(m.canSeat(-1)).toBe(false);
  });
  it('the sandbags stop on the 0.1 m marks and where the beam is level, and stay on the beam', () => {
    const m = make();
    m.setMass(73);
    m.setSeat(0.5);
    m.setBags(1.93);
    expect(m.bagsAt).toBe(1.9);
    m.setBags(1.4);
    m.nudgeBags(1);
    expect(m.bagsAt).toBe(1.46);
    m.nudgeBags(1);
    expect(m.bagsAt).toBe(1.5);
    m.nudgeBags(-1);
    m.nudgeBags(-1);
    expect(m.bagsAt).toBe(1.4);
    m.setBags(7);
    expect(m.bagsAt).toBe(RIDE.bagMax);
    expect(m.canBags(1)).toBe(false);
    m.setBags(0);
    expect(m.bagsAt).toBe(RIDE.bagMin);
    expect(m.canBags(-1)).toBe(false);
  });
  it('one or two sandbags, never none', () => {
    const m = make();
    m.setCount(0);
    expect(m.bags).toBe(1);
    m.setCount(5);
    expect(m.bags).toBe(2);
  });
  it('the marks used are the ones painted on the beam', () => {
    for (const s of RIDE.seats) expect(Math.round(s / SEESAW.step) * SEESAW.step).toBeCloseTo(s, 9);
  });
});

describe('the mass goes nowhere', () => {
  it('is forgotten when the experiment ends', () => {
    const m = make();
    m.setMass(87);
    m.forget();
    expect(m.kg).toBe(RIDE.startKg);
  });
  it('has no place in the save or in what is sent to the class', () => {
    const extra = { kg: 87, mass: 87, weight: 870, settings: { mass: 87 }, stamps: { 'campus-seesaw': { firstTry: 2, kg: 87 } } };
    for (const kept of [sanitise({ ...emptySave(), ...extra }), sanitiseCloud({ ...emptyCloudSave(), ...extra })]) expect(JSON.stringify(kept)).not.toMatch(/87/);
  });
  it('is read by the seesaw’s own files and by no other', () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]));
    const users = ['src', 'shared', 'api/src'].flatMap(files).filter((f) => f.endsWith('.ts') && /from '[^']*(seesawRider|seesawMass)'/.test(readFileSync(f, 'utf8')));
    expect(users.map((f) => f.replace(/\\/g, '/')).sort()).toEqual(['src/stations/sims/seesaw.ts']);
    // and those files neither store nor send anything
    for (const f of [...users, 'src/stations/sims/seesawRider.ts', 'src/stations/sims/seesawMass.ts', 'src/stations/sims/seesawModel.ts']) expect(readFileSync(f, 'utf8')).not.toMatch(/localStorage|sessionStorage|indexedDB|fetch\(|sendBeacon|XMLHttpRequest|console\.|store\./);
  });
});
