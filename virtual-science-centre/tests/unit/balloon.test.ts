// The hot air balloon's model: densities, forces and flights, worked by hand and run through; the wind, the kites and the points.
import { describe, expect, it } from 'vitest';
import {
  AIR, airWeight, BalloonModel, caught, densityInside, floatsAt, HOVER, KITES, landingPoints, layerAt, LAYERS, leftOver, LOAD_WEIGHT, MAX_SCORE, POINTS, stateOf, upthrust, windAt,
} from '../../src/minigames/games/balloon.model';

/** Fly by a rule until a time, or until it is back on the ground. */
function fly(m: BalloonModel, rule: (m: BalloonModel) => void, seconds: number): number | null {
  const end = m.t + seconds;
  while (m.t < end) {
    rule(m);
    const landed = m.step(0.05, windAt(m.h));
    if (landed !== null) return landed;
  }
  return null;
}

describe('the forces near the ground', () => {
  it('has an upthrust of 30 000 N: 1.20 × 2500 × 10', () => expect(upthrust(0)).toBeCloseTo(30000, 6));
  it('carries a weight of 5000 N: 500 kg × 10 N/kg', () => expect(LOAD_WEIGHT).toBe(5000));
  it('just floats at 87 °C, when the hot air weighs 25 000 N', () => {
    // 300 K ÷ 360 K × 1.20 = 1.00 kg/m³
    expect(densityInside(0, 87)).toBeCloseTo(1, 9);
    expect(airWeight(0, 87)).toBeCloseTo(25000, 6);
    expect(leftOver(0, 87)).toBeCloseTo(0, 6);
    expect(floatsAt(0)).toBeCloseTo(87, 6);
  });
  it('has about 870 N left over at 100 °C', () => {
    expect(airWeight(0, 100)).toBeCloseTo(24129, 0);
    expect(leftOver(0, 100)).toBeCloseTo(871, 0);
  });
  it('would weigh as much inside as outside at 27 °C', () => expect(airWeight(0, 27)).toBeCloseTo(upthrust(0), 6));
});

describe('higher up', () => {
  it('has a little less upthrust: about 1000 N less at 300 m, some 3%', () => {
    expect(upthrust(0) - upthrust(300)).toBeGreaterThan(1000);
    expect(upthrust(0) - upthrust(300)).toBeLessThan(1080);
  });
  it('needs hotter air to float, 89.6 °C at 300 m', () => expect(floatsAt(300)).toBeCloseTo(89.6, 1));
});

describe('a flight', () => {
  it('stands on the ground when the student climbs in, held up partly by the ground', () => {
    const m = new BalloonModel();
    m.step(1);
    expect(m.h).toBe(0);
    expect(m.hold).toBeGreaterThan(0);
    expect(stateOf(m.now)).toBe('ground');
  });
  it('lifts off some seconds after the burner starts, not at once', () => {
    const m = new BalloonModel();
    m.burning = true;
    let t = 0;
    while (m.onGround && t < 30) {
      m.step(0.05);
      t += 0.05;
    }
    expect(t).toBeGreaterThan(3.5);
    expect(t).toBeLessThan(9);
    expect(m.temp).toBeGreaterThan(87);
  });
  it('goes on rising after the burner is off: hot air cools slowly', () => {
    const m = new BalloonModel();
    m.burning = true;
    fly(m, () => {}, 12);
    m.burning = false;
    const h = m.h;
    fly(m, () => {}, 5);
    expect(m.h).toBeGreaterThan(h + 5);
  });
  it('the burner cuts out at 120 °C and comes back below 112 °C', () => {
    const m = new BalloonModel(30);
    m.burning = true;
    let hottest = 0;
    let cut = false;
    fly(m, (x) => {
      hottest = Math.max(hottest, x.temp);
      cut ||= x.cut;
    }, 60);
    expect(cut).toBe(true);
    expect(hottest).toBeLessThan(AIR.limit + 0.5);
  });
  it('the open vent cools it by 4 °C each second', () => {
    const m = new BalloonModel(30);
    const before = m.temp;
    m.venting = true;
    m.step(1);
    expect(before - m.temp).toBeGreaterThan(4);
    expect(before - m.temp).toBeLessThan(4.4);
  });
  it('on the rope goes no higher than 30 m, and the rope then pulls down', () => {
    const m = new BalloonModel(AIR.rope);
    m.burning = true;
    fly(m, () => {}, 40);
    expect(m.h).toBeCloseTo(30, 6);
    expect(m.hold).toBeLessThan(0);
    expect(stateOf(m.now)).toBe('rope');
    expect([m.x, m.z]).toEqual([0, 0]);
  });
  it('comes down hard with the vent open all the way, and gently with a little burning', () => {
    const up = (): BalloonModel => {
      const m = new BalloonModel();
      m.burning = true;
      fly(m, () => {}, 16);
      m.burning = false;
      fly(m, () => {}, 12);
      return m;
    };
    const hard = up();
    hard.venting = true;
    expect(fly(hard, () => {}, 120)!).toBeGreaterThan(AIR.safe);
    const soft = up();
    const speed = fly(soft, (m) => {
      const want = m.h > 40 ? -3 : m.h > 12 ? -1.6 : -1;
      m.venting = m.v > want + 0.4 && m.acceleration > -0.1;
      m.burning = m.v < want;
    }, 300)!;
    expect(speed).toBeLessThan(AIR.soft + 0.5);
  });
});

describe('the wind and the kites', () => {
  it('blows another way at each height', () => {
    expect(LAYERS.map((l) => layerAt(l.from + 5).to)).toEqual(['east', 'west', 'north-east', 'south']);
    expect(windAt(30).x).toBeGreaterThan(0);
    expect(windAt(100).x).toBeLessThan(0);
    expect(windAt(200).z).toBeLessThan(0);
    expect(windAt(290).z).toBeGreaterThan(0);
  });
  it('has the kites in the three higher winds', () => expect(KITES.map((k) => layerAt(k.h).to)).toEqual(['west', 'north-east', 'south']));
  it('counts a kite within 22 m across and 16 m up or down', () => {
    expect(caught(15, 15, 10)).toBe(true);
    expect(caught(20, 15, 0)).toBe(false);
    expect(caught(0, 0, 17)).toBe(false);
  });
});

describe('the points', () => {
  it('add up to 1000 for a free flight and to 250 on the rope', () => {
    expect(MAX_SCORE).toBe(1000);
    expect(POINTS.hover + POINTS.roped).toBe(250);
    expect(HOVER.seconds).toBe(10);
  });
  it('are for a landing of up to 4 m/s', () => {
    expect([landingPoints(1.5), landingPoints(3), landingPoints(4.1)]).toEqual([200, 120, 0]);
  });
});
