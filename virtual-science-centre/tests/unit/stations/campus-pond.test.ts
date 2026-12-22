import { describe, expect, it } from 'vitest';
import { PONDLIFE, station } from '../../../src/stations/data/campus/campus-pond';
import { CHAIN, FOOD, PondModel, WATCHED, advance, checkChain, settlesAt, shownCount, trendOf, type Levels, type Organism } from '../../../src/stations/sims/campus/campus-pond.model';

const START: Levels = { algae: 1, tadpoles: 1, fish: 1, kingfisher: 1 };
const NO_TADPOLES: Levels = { ...START, tadpoles: 0 };

/** A model with the chain built, the tadpoles out and the three right predictions made. */
function ready(): PondModel {
  const m = new PondModel();
  for (const o of CHAIN) m.place(o);
  m.check();
  m.scoop(PONDLIFE.start.tadpoles);
  m.predict('algae', 'more');
  m.predict('fish', 'fewer');
  m.predict('kingfisher', 'fewer');
  return m;
}

describe('pond food chain', () => {
  it('the chain runs from the producer to the last consumer, each one the food of the next', () => {
    expect(CHAIN).toEqual(['algae', 'tadpoles', 'fish', 'kingfisher']);
    expect(FOOD.algae).toBe(null);
    for (let i = 1; i < CHAIN.length; i++) expect(FOOD[CHAIN[i]]).toBe(CHAIN[i - 1]);
  });
  it('accepts only the right order', () => {
    expect(checkChain(CHAIN).right).toBe(true);
    const others: Organism[][] = [
      ['kingfisher', 'fish', 'tadpoles', 'algae'],
      ['algae', 'fish', 'tadpoles', 'kingfisher'],
      ['algae', 'tadpoles', 'kingfisher', 'fish'],
      ['tadpoles', 'algae', 'fish', 'kingfisher'],
    ];
    for (const o of others) expect(checkChain(o).right).toBe(false);
  });
  it('says why an order is wrong', () => {
    // backwards: a consumer first
    expect(checkChain(['kingfisher', 'fish', 'tadpoles', 'algae']).reason).toMatch(/starts with a producer/);
    expect(checkChain(['kingfisher', 'fish', 'tadpoles', 'algae']).wrong).toEqual([0, 1, 2, 3]);
    // fish straight after algae
    const swapped = checkChain(['algae', 'fish', 'tadpoles', 'kingfisher']);
    expect(swapped.reason).toMatch(/Small fish eat tadpoles, not algae/);
    expect(swapped.reason).toMatch(/from the organism that is eaten to the organism that eats it/);
    expect(swapped.wrong).toEqual([1, 2]);
    expect(checkChain(['algae', 'tadpoles', 'kingfisher', 'fish']).reason).toMatch(/A kingfisher eats small fish, not tadpoles/);
  });
  it('tiles in the wrong space go back to the tray and the right ones stay', () => {
    const m = new PondModel();
    m.place('algae');
    m.place('fish');
    m.place('tadpoles');
    expect(m.check()).toBe(null); // not full yet
    m.place('kingfisher');
    expect(m.check()?.right).toBe(false);
    expect(m.order).toEqual(['algae', null, null, 'kingfisher']);
    expect(m.chainRight).toBe(false);
    m.place('tadpoles');
    m.place('fish');
    expect(m.check()?.right).toBe(true);
    expect(m.chainRight).toBe(true);
    expect(m.takeBack('algae')).toBe(false);
  });
});

describe('pond without its tadpoles', () => {
  it('nothing changes while the tadpoles are still there', () => {
    const later = advance(START, 12);
    for (const w of WATCHED) expect(later[w]).toBeCloseTo(1, 9);
    expect(settlesAt(START)).toEqual({ algae: 1, fish: 1, kingfisher: 1 });
  });
  it('with no tadpoles the algae increase and the small fish decrease', () => {
    const goal = settlesAt(NO_TADPOLES);
    expect(goal.algae).toBeCloseTo(1.8, 9);
    expect(goal.fish).toBeCloseTo(0.25, 9);
    const w12 = advance(NO_TADPOLES, 12);
    expect(w12.algae).toBeGreaterThan(1.7);
    expect(w12.fish).toBeLessThan(0.3);
    // by hand: each moves towards its level as 1 - e^(-weeks / response time)
    expect(w12.algae).toBeCloseTo(1.8 - 0.8 * Math.exp(-12 / 2), 2);
    expect(w12.fish).toBeCloseTo(0.25 + 0.75 * Math.exp(-12 / 3), 2);
  });
  it('the kingfishers decrease too, but only after the fish have', () => {
    const w2 = advance(NO_TADPOLES, 2);
    expect(1 - w2.fish).toBeGreaterThan(0.3);
    expect(1 - w2.kingfisher).toBeLessThan(0.1);
    const w12 = advance(NO_TADPOLES, 12);
    expect(w12.kingfisher).toBeLessThan(0.75);
    expect(w12.kingfisher).toBeGreaterThan(w12.fish);
    // every change keeps its direction all the way
    let last = NO_TADPOLES;
    for (let w = 1; w <= 12; w++) {
      const now = advance(NO_TADPOLES, w);
      expect(now.algae).toBeGreaterThan(last.algae);
      expect(now.fish).toBeLessThan(last.fish);
      expect(now.kingfisher).toBeLessThan(last.kingfisher);
      last = now;
    }
  });
  it('gives the same pond however the weeks are cut up', () => {
    let a = NO_TADPOLES;
    for (let i = 0; i < 240; i++) a = advance(a, 0.05);
    const b = advance(NO_TADPOLES, 12);
    for (const w of WATCHED) expect(a[w]).toBeCloseTo(b[w], 3);
  });
  it('what is drawn: 10 algae patches become 18, 6 fish become 2, and 2 kingfishers become 1', () => {
    const w12 = advance(NO_TADPOLES, 12);
    expect(shownCount('algae', 1)).toBe(10);
    expect(shownCount('algae', w12.algae)).toBe(18);
    expect(shownCount('fish', w12.fish)).toBe(2);
    expect(shownCount('kingfisher', w12.kingfisher)).toBe(1);
    expect(trendOf('algae', w12.algae)).toBe('more');
    expect(trendOf('fish', w12.fish)).toBe('fewer');
    expect(trendOf('kingfisher', w12.kingfisher)).toBe('fewer');
    // the fish are seen to fall before a kingfisher leaves
    const weekOf = (test: (l: Levels) => boolean) => {
      for (let w = 0.25; w <= 12; w += 0.25) if (test(advance(NO_TADPOLES, w))) return w;
      return Infinity;
    };
    const fishFall = weekOf((l) => trendOf('fish', l.fish) === 'fewer');
    const birdLeaves = weekOf((l) => trendOf('kingfisher', l.kingfisher) === 'fewer');
    expect(fishFall).toBeLessThan(birdLeaves);
    expect(birdLeaves).toBeLessThanOrEqual(12);
  });
  it('follows the steps in order: chain, net, predictions, then the wheel', () => {
    const m = new PondModel();
    expect(m.scoop(3)).toBe(false); // the chain comes first
    for (const o of CHAIN) m.place(o);
    m.check();
    expect(m.predict('algae', 'more')).toBe(false); // tadpoles still in
    expect(m.scoop(5)).toBe(true);
    expect(m.tadpoles).toBe(7);
    expect(m.canRun()).toBe(false);
    m.scoop(7);
    expect(m.scooped).toBe(true);
    expect(m.canRun()).toBe(false); // no predictions yet
    m.cyclePrediction('algae');
    expect(m.prediction.algae).toBe('more');
    m.cyclePrediction('fish');
    m.cyclePrediction('fish');
    expect(m.prediction.fish).toBe('fewer');
    m.predict('kingfisher', 'same');
    expect(m.canRun()).toBe(true);
    m.run(5);
    expect(m.predict('kingfisher', 'fewer')).toBe(false); // too late to change a prediction
    expect(m.solved).toBe(false);
    m.run(20);
    expect(m.week).toBe(PONDLIFE.weeks);
    expect(m.solved).toBe(true);
    expect(m.score()).toBe(2);
  });
  it('scores the right predictions 3 of 3, and can be restored for another go', () => {
    const m = ready();
    for (let i = 0; i < 48; i++) m.run(0.25);
    expect(m.finished).toBe(true);
    expect(m.score()).toBe(3);
    expect(WATCHED.map((w) => m.trend(w))).toEqual(['more', 'fewer', 'fewer']);
    m.restore();
    expect(m.week).toBe(0);
    expect(m.tadpoles).toBe(PONDLIFE.start.tadpoles);
    expect(m.levels).toEqual(START);
    expect(m.solved).toBe(true);
    expect(m.chainRight).toBe(true);
  });
  it('the second check is right by the same reasoning: with no fish, tadpoles increase and kingfishers decrease', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toMatch(/from the organism that is eaten to the organism that eats it/);
    expect(second.kind === 'mcq' && second.options[second.answer]).toBe('Tadpoles increase and kingfishers decrease');
    // fish eat tadpoles; kingfishers eat fish
    expect(FOOD.fish).toBe('tadpoles');
    expect(FOOD.kingfisher).toBe('fish');
    expect(settlesAt({ ...START, fish: 0 }).kingfisher).toBeLessThan(1);
  });
});
