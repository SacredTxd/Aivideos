import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-circuit-wall';
import {
  CARDS,
  PARALLEL,
  RIGHT_CARD,
  WALL,
  WallModel,
  ammeterReads,
  brightness,
  cardText,
  currentFor,
  inParallel,
  inSeries,
  kindOf,
  litLamps,
  powerOf,
  reading,
  seriesOf,
  solve,
  voltmeterReads,
  type Layout,
} from '../../../src/stations/sims/power/power-circuit-wall.model';

const run = (m: WallModel, seconds: number) => {
  const events: string[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) events.push(...m.step(1 / 60));
  return events;
};

describe('circuit wall: the formulas', () => {
  it('has a 6.0 V battery and 3.0 ohm lamps', () => {
    expect(WALL.emf).toBe(6);
    expect(WALL.lampOhms).toBe(3);
  });
  it('I = V / R', () => {
    expect(currentFor(6, 3)).toBe(2);
    expect(currentFor(6, 6)).toBe(1);
    expect(currentFor(6, 1.5)).toBe(4);
  });
  it('adds resistances in series and adds their reciprocals in parallel', () => {
    expect(inSeries(3, 3)).toBe(6);
    expect(inSeries(3, 3, 3)).toBe(9);
    expect(inParallel(3, 3)).toBeCloseTo(1.5, 12);
    // two resistors in parallel always have a combined resistance smaller than either
    expect(inParallel(6, 3)).toBeCloseTo(2, 12);
    expect(inParallel(6, 3)).toBeLessThan(3);
  });
  it('P = I x I x R', () => {
    expect(powerOf(2, 3)).toBe(12);
    expect(powerOf(1, 3)).toBe(3);
  });
});

describe('circuit wall: the four circuits', () => {
  it('one lamp: 3.0 ohms, 2.0 A, 6.0 V across it', () => {
    const s = solve(seriesOf(1));
    expect(s.state).toBe('on');
    expect(s.ohms).toBe(3);
    expect(s.amps).toBe(2);
    expect(s.gap.s1).toEqual({ amps: 2, volts: 6 });
    // a wire link has current in it but no potential difference across it
    expect(s.gap.s2).toEqual({ amps: 2, volts: 0 });
    expect(kindOf(seriesOf(1))).toBe('one');
  });
  it('two in series: 6.0 ohms, 1.0 A everywhere, 3.0 V across each', () => {
    const layout = seriesOf(2);
    const s = solve(layout);
    expect(s.ohms).toBe(6);
    expect(s.amps).toBe(1);
    expect(s.gap.s1.volts).toBe(3);
    expect(s.gap.s2.volts).toBe(3);
    // the potential differences add up to the battery's
    expect(s.gap.s1.volts + s.gap.s2.volts + s.gap.s3.volts).toBe(WALL.emf);
    // the same current at every socket in the path; nothing in the empty branch
    expect(ammeterReads(layout, 'main')).toBe(1);
    expect(ammeterReads(layout, 'branch1')).toBe(1);
    expect(ammeterReads(layout, 'return')).toBe(1);
    expect(ammeterReads(layout, 'branchP')).toBe(0);
    expect(kindOf(layout)).toBe('series');
  });
  it('two in parallel: 1.5 ohms, 6.0 V across each, 2.0 A in each, 4.0 A from the battery', () => {
    const s = solve(PARALLEL);
    expect(s.ohms).toBeCloseTo(1.5, 12);
    expect(s.amps).toBeCloseTo(4, 12);
    expect(s.gap.s1.volts).toBeCloseTo(6, 12);
    expect(s.gap.p.volts).toBeCloseTo(6, 12);
    expect(s.gap.s1.amps).toBeCloseTo(2, 12);
    expect(s.gap.p.amps).toBeCloseTo(2, 12);
    // the current from the battery is the sum of the currents in the branches
    expect(s.gap.s1.amps + s.gap.p.amps).toBeCloseTo(s.amps, 12);
    expect(ammeterReads(PARALLEL, 'main')).toBeCloseTo(4, 12);
    expect(ammeterReads(PARALLEL, 'return')).toBeCloseTo(4, 12);
    expect(ammeterReads(PARALLEL, 'branch1')).toBeCloseTo(2, 12);
    expect(ammeterReads(PARALLEL, 'branchP')).toBeCloseTo(2, 12);
    expect(kindOf(PARALLEL)).toBe('parallel');
  });
  it('three in series: 9.0 ohms, 0.67 A, 2.0 V across each', () => {
    const s = solve(seriesOf(3));
    expect(s.ohms).toBe(9);
    expect(s.amps).toBeCloseTo(2 / 3, 12);
    expect(reading(s.amps)).toBe('0.67');
    for (const g of ['s1', 's2', 's3'] as const) expect(s.gap[g].volts).toBeCloseTo(2, 12);
    expect(kindOf(seriesOf(3))).toBe('three');
  });
  it('a lamp in parallel is as bright as the single lamp; lamps in series are dimmer', () => {
    const watts = (layout: Layout) => powerOf(solve(layout).gap.s1.amps, WALL.lampOhms);
    expect(watts(seriesOf(1))).toBe(12);
    expect(watts(PARALLEL)).toBeCloseTo(12, 12);
    expect(watts(seriesOf(2))).toBe(3);
    expect(watts(seriesOf(3))).toBeCloseTo(4 / 3, 12);
    expect(brightness(12)).toBe(1);
    expect(brightness(3)).toBeLessThan(brightness(12));
    expect(brightness(4 / 3)).toBeLessThan(brightness(3));
    expect(brightness(0)).toBe(0);
  });
  it('the voltmeter reads 6.0 V across the battery whatever is hung', () => {
    for (const layout of [seriesOf(1), seriesOf(2), PARALLEL, seriesOf(3)]) expect(voltmeterReads(layout, 'battery')).toBe(6);
    expect(voltmeterReads(seriesOf(2), 's2')).toBe(3);
    expect(voltmeterReads(seriesOf(1), 's2')).toBe(0);
  });
});

describe('circuit wall: the other arrangements', () => {
  it('has no current with a gap of the row empty', () => {
    expect(solve({ s1: null, p: null, s2: 'link', s3: 'link' })).toMatchObject({ state: 'open', amps: 0 });
    expect(solve({ s1: 'lamp', p: null, s2: null, s3: 'link' })).toMatchObject({ state: 'open', amps: 0 });
    expect(kindOf({ s1: 'lamp', p: null, s2: null, s3: 'link' })).toBe('open');
    expect(litLamps({ s1: 'lamp', p: null, s2: null, s3: 'link' })).toEqual([]);
  });
  it('lights a single lamp hung in the branch', () => {
    const s = solve({ s1: null, p: 'lamp', s2: 'link', s3: 'link' });
    expect(s.amps).toBe(2);
    expect(s.gap.p).toEqual({ amps: 2, volts: 6 });
    expect(s.gap.s1).toEqual({ amps: 0, volts: 0 });
  });
  it('a link beside a lamp carries all the current: the lamp is short-circuited and stays dark', () => {
    const layout: Layout = { s1: 'lamp', p: 'link', s2: 'lamp', s3: 'link' };
    const s = solve(layout);
    expect(s.ohms).toBe(3);
    expect(s.amps).toBe(2);
    expect(s.gap.s1).toEqual({ amps: 0, volts: 0 });
    expect(s.gap.p).toEqual({ amps: 2, volts: 0 });
    expect(litLamps(layout)).toEqual(['s2']);
    expect(kindOf(layout)).toBe('one');
  });
  it('two in parallel in series with a third: 4.5 ohms, 1.3 A', () => {
    const layout: Layout = { s1: 'lamp', p: 'lamp', s2: 'lamp', s3: 'link' };
    const s = solve(layout);
    expect(s.ohms).toBeCloseTo(4.5, 12);
    expect(s.amps).toBeCloseTo(6 / 4.5, 12);
    expect(reading(s.amps)).toBe('1.3');
    expect(s.gap.s1.amps).toBeCloseTo(s.amps / 2, 12);
    expect(s.gap.s1.volts + s.gap.s2.volts).toBeCloseTo(6, 12);
    expect(kindOf(layout)).toBe('mixed');
  });
  it('names a path of wire alone a short circuit', () => {
    expect(solve({ s1: 'link', p: null, s2: 'link', s3: 'link' }).state).toBe('short');
  });
});

describe('circuit wall: the cards', () => {
  it('each card is what one, two and three lamps in series really read', () => {
    expect(CARDS.map((c) => c.lamps)).toEqual([1, 2, 3]);
    expect(cardText(0)).toBe('2.0 A, and 6.0 V across each');
    expect(cardText(1)).toBe('1.0 A, and 3.0 V across each');
    expect(cardText(2)).toBe('0.67 A, and 2.0 V across each');
    expect(CARDS[RIGHT_CARD].lamps).toBe(3);
  });
  it('writes readings to two significant figures', () => {
    expect(reading(2)).toBe('2.0');
    expect(reading(0)).toBe('0.0');
    expect(reading(2 / 3)).toBe('0.67');
    expect(reading(4 / 3)).toBe('1.3');
    expect(reading(1.5)).toBe('1.5');
  });
});

describe('circuit wall: the goal', () => {
  it('starts with a link in the second and third gaps, no lamp, and the ammeter beside the battery', () => {
    const m = new WallModel();
    expect(m.layout).toEqual({ s1: null, p: null, s2: 'link', s3: 'link' });
    expect(m.socket).toBe('main');
    expect(m.kind).toBe('open');
    expect(run(m, 2)).toEqual([]);
    expect(m.solved).toBe(false);
  });
  it('needs every circuit read, a prediction, and the three-lamp test', () => {
    const m = new WallModel();
    m.layout = seriesOf(1);
    expect(run(m, 1.5)).toEqual(['one']);
    expect(m.oneAmps).toBe(2);

    m.layout = seriesOf(2);
    expect(run(m, 1.5)).toEqual(['series-amps']);
    expect(m.seriesDone).toBe(false);
    m.socket = 'return';
    expect(run(m, 1.5)).toEqual(['series-amps']);
    m.across = 's1';
    expect(run(m, 1.5)).toEqual(['series-volts']);
    expect(m.seriesVolts).toBe(3);
    expect(m.seriesDone).toBe(true);

    m.layout = { ...PARALLEL };
    expect(run(m, 1.5).sort()).toEqual(['parallel-main', 'parallel-volts']);
    expect(m.parallelMain).toBeCloseTo(4, 12);
    expect(m.parallelVolts).toBeCloseTo(6, 12);
    expect(m.parallelDone).toBe(false);
    m.socket = 'branchP';
    expect(run(m, 1.5)).toEqual(['parallel-branch']);
    expect(m.parallelBranch).toBeCloseTo(2, 12);
    expect(m.parallelDone).toBe(true);
    expect(m.solved).toBe(false);

    // three lamps before a prediction do not count
    m.layout = seriesOf(3);
    expect(run(m, 1.5)).toEqual([]);
    m.predict(0);
    m.predict(RIGHT_CARD);
    expect(m.prediction).toBe(0);
    expect(m.predictionRight).toBe(false);
    m.socket = 'main';
    expect(run(m, 1.5)).toEqual(['three']);
    expect(m.threeAmps).toBeCloseTo(2 / 3, 12);
    expect(m.solved).toBe(true);
  });
  it('does not count a reading before the meter has stayed put for a moment', () => {
    const m = new WallModel();
    m.layout = seriesOf(1);
    expect(run(m, WALL.dwell * 0.5)).toEqual([]);
    expect(m.oneDone).toBe(false);
  });
  it('does not count the ammeter in a branch with no current, or the voltmeter across a link or the battery', () => {
    const m = new WallModel();
    m.layout = seriesOf(2);
    m.socket = 'branchP';
    m.across = 's3';
    expect(run(m, 1.5)).toEqual([]);
    m.across = 'battery';
    expect(run(m, 1.5)).toEqual([]);
    expect(m.seriesPlaces.size).toBe(0);
    expect(m.seriesVolts).toBe(null);
  });
  it('reads nothing while the plug or the clips are in the hand', () => {
    const m = new WallModel();
    m.layout = seriesOf(1);
    m.socket = null;
    expect(m.amps).toBe(0);
    expect(m.volts).toBe(0);
    expect(run(m, 1.5)).toEqual([]);
  });
});

describe('circuit wall: the checks', () => {
  it('three 4.0 ohm resistors in series on 6.0 V carry 0.50 A', () => {
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(currentFor(6, inSeries(4, 4, 4)));
    expect(inSeries(4, 4, 4)).toBe(12);
  });
  it('two 6.0 ohm lamps in parallel on 6.0 V take 2.0 A from the battery', () => {
    const check = station.checks[1];
    expect(check.kind === 'number' && check.answer).toBeCloseTo(currentFor(6, inParallel(6, 6)), 12);
    expect(inParallel(6, 6)).toBeCloseTo(3, 12);
    expect(currentFor(6, 6) + currentFor(6, 6)).toBe(2);
  });
});
