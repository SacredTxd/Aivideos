import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { HOLD, HOVER, HoldModel, UPTHRUST, linesOf, weightOf } from '../../src/minigames/games/hold-the-depth.model';
import { HOVER_BALLAST } from '../../src/stations/sims/ocean/ocean-ballast.model';

const run = (m: HoldModel, seconds: number, dt = 1 / 60) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) m.step(dt);
};
/** a steady player: every `beat` seconds, one click in or out, towards the speed that brings the model to the middle */
const play = (m: HoldModel, beat: number, gain: number) => {
  m.start();
  while (!m.over) {
    const want = Math.max(-0.4, Math.min(0.4, (m.middle - m.depth) * gain));
    const target = HOVER + (want * HOLD.resistance) / HOLD.g;
    if (target - m.ballast > HOLD.click / 2) m.letIn(HOLD.click);
    else if (m.ballast - target > HOLD.click / 2) m.blowOut(HOLD.click);
    run(m, beat);
  }
};

describe('the forces on the model', () => {
  it('are worked from its mass and its volume', () => {
    // upthrust: 1025 kg/m³ × 0.010 m³ × 10 N/kg
    expect(UPTHRUST).toBeCloseTo(102.5);
    // weight with empty tanks: 7.75 kg × 10 N/kg, and with full tanks: 12.75 kg × 10 N/kg
    expect(weightOf(0)).toBeCloseTo(77.5);
    expect(weightOf(5)).toBeCloseTo(127.5);
    // it hovers with 10.25 kg - 7.75 kg of water in the tanks
    expect(HOVER).toBeCloseTo(2.5);
    expect(HOVER / HOLD.click).toBeCloseTo(10);
    // the water in full tanks takes less room than the hull has: 5 kg ÷ 1025 kg/m³ = 4.9 litres of 10
    expect(HOLD.full / HOLD.density).toBeLessThan(HOLD.volume / 2);
    // the station's submarine hovers half full too
    expect(HOVER_BALLAST).toBe(1000);
  });

  it('sink it, hold it and lift it as the ballast station says', () => {
    const m = new HoldModel(3);
    m.start();
    run(m, 1);
    expect(m.state).toBe('floating');
    expect(m.upthrust).toBeCloseTo(m.weight);
    // floating, it rides higher than when its top is just under
    expect(m.drawn).toBeLessThan(m.depth);
    m.letIn(3);
    run(m, 1.5);
    expect(m.state).toBe('sinking');
    expect(m.weight).toBeGreaterThan(m.upthrust);
    expect(m.upthrust).toBeCloseTo(102.5);
    // steady speed: resultant 5 N against 30 N for each m/s
    expect(m.speed).toBeCloseTo(5 / 30, 2);
    m.blowOut(0.5);
    run(m, 2);
    expect(m.ballast).toBeCloseTo(HOVER);
    expect(m.state).toBe('hovering');
    expect(m.weight).toBeCloseTo(m.upthrust);
    const at = m.depth;
    run(m, 3);
    expect(m.depth).toBeCloseTo(at, 2);
    m.blowOut(1);
    run(m, 1);
    expect(m.state).toBe('rising');
    m.letIn(10);
    expect(m.ballast).toBe(HOLD.full);
    run(m, 5);
    expect(m.state).toBe('bottom');
    expect(m.depth).toBeCloseTo(HOLD.water - HOLD.hull);
  });

  it('come out the same at 20 and at 120 frames a second', () => {
    const a = new HoldModel(3);
    const b = new HoldModel(3);
    for (const [m, dt] of [[a, 1 / 20], [b, 1 / 120]] as const) {
      m.start();
      m.letIn(3.25);
      run(m, 3, dt);
    }
    expect(a.depth).toBeCloseTo(b.depth, 3);
  });
});

describe('the wheel and the pump', () => {
  it('move water in clicks of 0.25 kg however the hand moves', () => {
    const m = new HoldModel(3);
    for (let i = 0; i < 60; i++) m.letIn(HOLD.perTurn / 60);
    expect(m.ballast).toBeCloseTo(1.5);
    for (let i = 0; i < 30; i++) m.blowOut(HOLD.perPush / 30);
    expect(m.ballast).toBeCloseTo(1);
    m.blowOut(9);
    expect(m.ballast).toBe(0);
  });
});

describe('the lines', () => {
  it('stand in five places, 12 s each, always inside the water and always a real move apart', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const l = linesOf(seed);
      expect(l).toHaveLength(5);
      l.forEach((at, i) => {
        expect(at - HOLD.half).toBeGreaterThan(0);
        expect(at + HOLD.half).toBeLessThan(HOLD.water);
        if (i) expect(Math.abs(at - l[i - 1])).toBeGreaterThanOrEqual(HOLD.jump - 1e-9);
      });
      // a model left floating at the surface scores nothing for the first stay
      expect(l[0] - (HOLD.half - HOLD.hull)).toBeGreaterThan(HOLD.hull);
    }
  });

  it('move every 12 s', () => {
    const m = new HoldModel(5);
    m.start();
    run(m, 11.9);
    expect([m.round, m.middle]).toEqual([1, m.lines[0]]);
    expect(m.movesIn).toBeCloseTo(0.1, 1);
    run(m, 0.8);
    expect([m.round, m.middle]).toEqual([2, m.lines[1]]);
    run(m, 47);
    expect(m.round).toBe(5);
    expect(m.movesIn).toBeNull();
  });
});

describe('the points', () => {
  it('are 1000 × time between the lines ÷ 60 s', () => {
    const m = new HoldModel(5);
    m.inside = 18;
    expect(m.score).toBe(300);
    m.inside = 27;
    expect(m.score).toBe(450);
    m.inside = 36;
    expect(m.score).toBe(600);
    m.inside = 60;
    expect(m.score).toBe(1000);
  });

  it('leave a model that is left alone with next to nothing', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const m = new HoldModel(seed);
      m.start();
      run(m, 61);
      expect(m.over).toBe(true);
      expect(m.score).toBeLessThan(300);
    }
  });

  it('give a steady player gold and a slow one at least bronze, with no jump of the clock', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const good = new HoldModel(seed);
      play(good, 0.2, 1.6);
      expect(good.time).toBe(60);
      expect(good.score, `seed ${seed}`).toBeGreaterThan(600);
      expect(good.score).toBeLessThan(1000);
      const slow = new HoldModel(seed);
      play(slow, 0.8, 0.5);
      expect(slow.score, `slow, seed ${seed}`).toBeGreaterThan(300);
      expect(good.stays.reduce((a, b) => a + b, 0)).toBeCloseTo(good.inside);
    }
  });

  it('match the rules of the game', () => {
    const g = MINIGAMES.find((x) => x.id === 'hold-the-depth')!;
    expect(g.maxScore).toBe(HOLD.maxScore);
    expect(g.seconds).toBe(HOLD.seconds);
    expect(g.medals).toEqual({ bronze: 300, silver: 450, gold: 600 });
    expect(g.requires).toBe('ocean-ballast');
  });
});
