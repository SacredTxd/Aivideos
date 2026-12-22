import { describe, expect, it } from 'vitest';
import { ALLOY as A, station } from '../../../src/stations/data/plane/plane-alloy';
import { AlloyModel, stripMass, stripStiffness, yieldDeflection, yieldForce, Yielding } from '../../../src/stations/sims/plane/plane-alloy.model';
import { StationSchema } from '../../../src/stations/types';

const run = (m: AlloyModel, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) m.step(1 / 60);
};

describe('alloy: something that gives way past a limit', () => {
  it('the force rises with the push, force = stiffness × squeeze, up to the limit', () => {
    const y = new Yielding(320, 4);
    y.moveTo(0.005);
    expect(y.force).toBeCloseTo(1.6, 9);
    expect(y.set).toBe(0);
    y.moveTo(0.0125);
    expect(y.force).toBeCloseTo(4, 9);
    expect(y.set).toBe(0);
  });
  it('past the limit it gives way, the force stays at the limit, and what gave way stays when the push goes', () => {
    const y = new Yielding(320, 4);
    y.moveTo(0.1);
    expect(y.force).toBeCloseTo(4, 9);
    expect(y.set).toBeCloseTo(0.1 - 4 / 320, 9);
    y.release();
    expect(y.force).toBe(0);
    expect(y.pushed).toBeCloseTo(0.0875, 9);
  });
});

describe('alloy: the ball models', () => {
  it('the pure model slides at 4 N; the alloy model still holds at 40 N, ten times as large', () => {
    expect(A.lattice.goalPush).toBe(10 * A.lattice.slipPure);
    // the hardest the bar can push: 500 N/m × 0.093 m = 46.5 N, short of the 50 N that would move the alloy model
    expect(A.lattice.stiffness * A.lattice.travel).toBeCloseTo(46.5, 9);
    expect(A.lattice.stiffness * A.lattice.travel).toBeLessThan(A.lattice.slipAlloy);
    const m = new AlloyModel();
    m.move('pure', A.lattice.travel);
    expect(m.pure.force).toBeCloseTo(4, 9);
    // 4 N squeezes the spring 4 / 500 = 8 mm, so the layers slide the other 85 mm: exactly one ball along
    expect(m.pure.set).toBeCloseTo(0.085, 9);
    expect(m.pure.set).toBeCloseTo(A.lattice.atom, 9);
    expect(m.seenSlide).toBe(true);
    m.move('alloy', 0.07);
    expect(m.alloy.force).toBeCloseTo(35, 9);
    expect(m.seenHold).toBe(false);
    m.move('alloy', A.lattice.travel);
    expect(m.alloy.force).toBeCloseTo(46.5, 9);
    expect(m.alloy.set).toBe(0);
    expect(m.seenHold).toBe(true);
  });
  it('a gentle push moves nothing for good', () => {
    const m = new AlloyModel();
    m.move('pure', 0.006);
    expect(m.pure.force).toBeCloseTo(3, 9);
    m.letGo('pure');
    run(m, 1);
    expect(m.at.pure).toBe(0);
    expect(m.pure.set).toBe(0);
    expect(m.seenSlide).toBe(false);
  });
  it('let go after a slide: the bar springs back only as far as the layers, which stay where they slid to', () => {
    const m = new AlloyModel();
    m.move('pure', A.lattice.travel);
    m.letGo('pure');
    run(m, 1);
    expect(m.at.pure).toBeCloseTo(0.085, 9);
    expect(m.pure.force).toBeCloseTo(0, 9);
  });
});

describe('alloy: the bend test', () => {
  it('the force that bends a strip for good: F = s b t² / (6 L)', () => {
    // 30 MPa × 0.020 m × (0.002 m)² / (6 × 0.40 m) = 1.0 N, and ten times that for the alloy
    expect(yieldForce(A.strip.yieldPure)).toBeCloseTo((30e6 * 0.02 * 0.002 * 0.002) / 2.4, 9);
    expect(yieldForce(A.strip.yieldPure)).toBeCloseTo(1.0, 9);
    expect(yieldForce(A.strip.yieldAlloy)).toBeCloseTo(10.0, 9);
  });
  it('both strips are equally stiff, so they reach their limits at different deflections', () => {
    // 3 E I / L³ with I = b t³ / 12 = 1.333e-11 m⁴: 43.75 N/m
    expect(stripStiffness()).toBeCloseTo(43.75, 6);
    expect(yieldDeflection(A.strip.yieldPure)).toBeCloseTo(0.022857, 5);
    expect(yieldDeflection(A.strip.yieldAlloy)).toBeCloseTo(0.22857, 4);
    expect(yieldForce(A.strip.yieldPure) / stripStiffness()).toBeCloseTo(yieldDeflection(A.strip.yieldPure), 9);
    // the handle's travel is past the pure strip's limit and short of the alloy's
    expect(A.strip.travel).toBeGreaterThan(yieldDeflection(A.strip.yieldPure));
    expect(A.strip.travel).toBeLessThan(yieldDeflection(A.strip.yieldAlloy));
  });
  it('pushed down 150 mm together: the pure strip gives way at 1.0 N, the alloy strip carries 6.6 N', () => {
    const m = new AlloyModel();
    m.move('bend', A.strip.travel);
    expect(m.stripPure.force).toBeCloseTo(1.0, 9);
    expect(m.stripAlloy.force).toBeCloseTo(43.75 * 0.15, 9);
    expect(Math.round(m.stripAlloy.force * 10) / 10).toBe(6.6);
    expect(m.stripAlloy.set).toBe(0);
    expect(m.stripPure.set).toBeCloseTo(0.15 - 0.022857, 5);
  });
  it('let go: the pure strip stays bent 127 mm and the alloy strip springs right back', () => {
    const m = new AlloyModel();
    m.move('bend', A.strip.travel);
    m.letGo('bend');
    run(m, 1);
    expect(m.at.bend).toBe(0);
    expect(m.stripAlloy.pushed).toBe(0);
    expect(Math.round(m.stripPure.pushed * 1000)).toBe(127);
    expect(m.seenBend).toBe(true);
  });
  it('a small bend that both strips spring back from does not count', () => {
    const m = new AlloyModel();
    m.move('bend', 0.02);
    m.letGo('bend');
    run(m, 1);
    expect(m.stripPure.set).toBe(0);
    expect(m.seenBend).toBe(false);
  });
});

describe('alloy: densities', () => {
  it('the alloy is hardly denser than pure aluminium, and both are about a third of steel', () => {
    expect(A.density.alloy / A.density.pure).toBeLessThan(1.05);
    expect(A.density.pure / A.density.steel).toBeGreaterThan(0.3);
    expect(A.density.pure / A.density.steel).toBeLessThan(0.37);
    // one test strip, 400 mm × 20 mm × 2 mm = 16 cm³: 43.2 g pure, 44.8 g alloy
    expect(stripMass(A.density.pure)).toBeCloseTo(43.2, 6);
    expect(stripMass(A.density.alloy)).toBeCloseTo(44.8, 6);
  });
});

describe('alloy: the experiment and the station', () => {
  it('can be done with the buttons alone', () => {
    const m = new AlloyModel();
    m.run('pure');
    run(m, 3);
    expect(m.seenSlide).toBe(true);
    m.run('alloy');
    run(m, 3);
    expect(m.seenHold).toBe(true);
    expect(m.solved).toBe(false);
    m.run('bend');
    run(m, 3);
    expect(m.running).toBe(null);
    expect(m.solved).toBe(true);
  });
  it('starting again puts the layers back and fits a fresh strip, and keeps the finds', () => {
    const m = new AlloyModel();
    m.run('pure');
    run(m, 3);
    m.run('bend');
    run(m, 3);
    m.again();
    expect(m.pure.set).toBe(0);
    expect(m.stripPure.set).toBe(0);
    expect(m.at.pure).toBe(0);
    expect(m.seenSlide).toBe(true);
    expect(m.seenBend).toBe(true);
  });
  it('is a valid station and its text agrees with the model', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    const why = station.checks[0];
    if (why.kind !== 'mcq') throw new Error('the first check should be multiple choice');
    expect(why.options[why.answer]).toContain('disrupt the regular arrangement');
    const steel = station.checks[1];
    if (steel.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(steel.options[steel.answer]).toContain('lower density');
    expect(station.explain[3]).toContain(`${A.lattice.slipPure} N`);
    expect(station.explain[3]).toContain(`${A.lattice.goalPush} N`);
    expect(station.explain[2]).toContain('2.7 g/cm³');
    expect(A.density.pure / 1000).toBe(2.7);
    expect(steel.feedback).toContain(`${A.density.alloy / 1000} g/cm³`);
    expect(steel.feedback).toContain(`${A.density.steel / 1000} g/cm³`);
  });
});
