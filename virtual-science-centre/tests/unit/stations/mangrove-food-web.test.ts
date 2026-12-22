import { describe, expect, it } from 'vitest';
import { WEB, station } from '../../../src/stations/data/mangrove/mangrove-food-web';
import {
  FOODS,
  GUESSES,
  LINKS,
  ORGANISMS,
  START,
  WebModel,
  advance,
  eatersOf,
  isProducer,
  judge,
  linkIndex,
  lostShare,
  settlesAt,
  trendOf,
  type Organism,
} from '../../../src/stations/sims/mangrove/mangrove-food-web.model';

/** A model with every arrow hung. */
function built(): WebModel {
  const m = new WebModel();
  for (const l of LINKS) expect(m.hang(l.eaten, l.eater).ok).toBe(true);
  return m;
}

describe('mangrove food web: the links', () => {
  it('has eight organisms and ten feeding links', () => {
    expect(ORGANISMS).toHaveLength(8);
    expect(LINKS).toHaveLength(10);
    expect(LINKS.map((l) => `${l.eaten}>${l.eater}`).sort()).toEqual(
      ['tree>crab', 'algae>prawn', 'algae>mudskipper', 'prawn>fish', 'crab>kingfisher', 'fish>kingfisher', 'crab>heron', 'mudskipper>heron', 'fish>heron', 'prawn>heron'].sort(),
    );
  });
  it('the producers are the mangrove tree and the algae, and nothing eats the two birds', () => {
    expect(ORGANISMS.filter(isProducer)).toEqual(['tree', 'algae']);
    expect(eatersOf('kingfisher')).toEqual([]);
    expect(eatersOf('heron')).toEqual([]);
  });
  it('is a web and not a single chain: some organisms have more than one food, some more than one eater', () => {
    expect(FOODS.heron).toHaveLength(4);
    expect(FOODS.kingfisher).toHaveLength(2);
    expect(eatersOf('crab')).toEqual(['kingfisher', 'heron']);
    expect(eatersOf('algae')).toEqual(['prawn', 'mudskipper']);
    // every chain starts at a producer: each consumer can be traced down to one
    const reaches = (o: Organism): boolean => isProducer(o) || FOODS[o].some(reaches);
    for (const o of ORGANISMS) expect(reaches(o), o).toBe(true);
  });
  it('an arrow holds only from the organism eaten to the organism that eats it', () => {
    for (const a of ORGANISMS)
      for (const b of ORGANISMS) expect(judge(a, b).ok, `${a}>${b}`).toBe(FOODS[b].includes(a));
  });
  it('says why a wrong arrow does not hold', () => {
    expect(judge('heron', 'crab').reason).toMatch(/Herons eat tree-climbing crabs, so the arrow goes the other way/);
    expect(judge('crab', 'tree').reason).toMatch(/the arrow goes the other way/);
    expect(judge('algae', 'tree').reason).toMatch(/producers: they make their own food by photosynthesis/);
    expect(judge('tree', 'prawn').reason).toBe('In this food web prawns do not eat mangrove leaves.');
    expect(judge('kingfisher', 'heron').reason).toBe('In this food web herons do not eat kingfishers.');
    expect(judge('crab', 'crab').ok).toBe(false);
    expect(judge('tree', 'crab').reason).toBe('Tree-climbing crabs eat mangrove leaves.');
  });
});

describe('mangrove food web: the crabs removed', () => {
  const end = settlesAt(['crab']);
  it('nothing changes while nothing is removed', () => {
    expect(settlesAt([])).toEqual(START);
    expect(advance(START, 3, [])).toEqual(START);
  });
  it('works out where each population settles', () => {
    // the tree's only eater here is the crab: 1 + 0.4 x 1
    expect(end.tree).toBeCloseTo(1.4, 10);
    // neither of the algae's eaters is removed
    expect(end.algae).toBe(1);
    expect(end.crab).toBe(0);
    // the kingfisher loses 1 of 2 food sources: 1 - 0.4 x 1/2
    expect(lostShare('kingfisher', ['crab'])).toBe(0.5);
    expect(end.kingfisher).toBeCloseTo(0.8, 10);
    // the heron loses 1 of 4: 1 - 0.4 x 1/4
    expect(lostShare('heron', ['crab'])).toBe(0.25);
    expect(end.heron).toBeCloseTo(0.9, 10);
    // the small fish are eaten more by the kingfisher (0.2 x 1/2, all on its one food left)
    // and by the heron (0.2 x 1/4, split among its three foods left)
    expect(end.fish).toBeCloseTo(1 - 0.1 - 0.05 / 3, 10);
    // prawns and mudskippers are eaten a little more by the heron only
    expect(end.prawn).toBeCloseTo(1 - 0.05 / 3, 10);
    expect(end.mudskipper).toBeCloseTo(1 - 0.05 / 3, 10);
  });
  it('the consumer with more food sources is affected less', () => {
    expect(end.heron).toBeGreaterThan(end.kingfisher);
    expect(1 - end.heron).toBeCloseTo((1 - end.kingfisher) / 2, 10);
  });
  it('gives each change its word', () => {
    expect(trendOf(end.tree)).toBe('more');
    expect(trendOf(end.algae)).toBe('same');
    expect(trendOf(end.prawn)).toBe('same');
    expect(trendOf(end.mudskipper)).toBe('same');
    expect(trendOf(end.fish)).toBe('slightly-fewer');
    expect(trendOf(end.heron)).toBe('slightly-fewer');
    expect(trendOf(end.kingfisher)).toBe('fewer');
    expect(trendOf(end.crab)).toBe('none');
  });
  it('a consumer whose only food is removed dies out, as in a single chain', () => {
    expect(settlesAt(['prawn']).fish).toBe(0);
    expect(settlesAt(['tree']).crab).toBe(0);
    expect(settlesAt(['algae']).prawn).toBe(0);
  });
  it('moves towards where it settles, the same however the time is cut up', () => {
    const start = { ...START, crab: 0 };
    const whole = advance(start, WEB.seasons, ['crab']);
    let parts = start;
    for (let i = 0; i < 80; i++) parts = advance(parts, WEB.seasons / 80, ['crab']);
    for (const o of ORGANISMS) expect(parts[o]).toBeCloseTo(whole[o], 9);
    // after one response time, 1/e of the change is still to come
    expect(advance(start, WEB.responseSeasons, ['crab']).kingfisher).toBeCloseTo(0.8 + 0.2 / Math.E, 10);
    // after the board's four seasons each word is already the word it settles at
    for (const o of ORGANISMS) expect(trendOf(whole[o]), o).toBe(trendOf(end[o]));
  });
});

describe('mangrove food web: the board', () => {
  it('a wrong arrow does not stay up and the same arrow cannot be hung twice', () => {
    const m = new WebModel();
    expect(m.hang('crab', 'tree').ok).toBe(false);
    expect(m.count).toBe(0);
    expect(m.hang('tree', 'crab').ok).toBe(true);
    expect(m.hung[linkIndex('tree', 'crab')]).toBe(true);
    expect(m.hang('tree', 'crab')).toEqual({ ok: false, reason: 'That arrow is already up.' });
    expect(m.count).toBe(1);
  });
  it('the crabs cannot come off before the web is complete and a prediction is made', () => {
    const m = new WebModel();
    expect(m.remove()).toBe(false);
    expect(m.predict('same')).toBe(false);
    for (const l of LINKS.slice(1)) m.hang(l.eaten, l.eater);
    expect(m.complete).toBe(false);
    expect(m.remove()).toBe(false);
    m.hang(LINKS[0].eaten, LINKS[0].eater);
    expect(m.complete).toBe(true);
    expect(m.remove()).toBe(false);
    expect(m.predict('same')).toBe(true);
    expect(m.remove()).toBe(true);
    // the prediction cannot be changed once the crabs are off
    expect(m.predict('none')).toBe(false);
  });
  it('the prediction arrow steps through four answers and round again', () => {
    const m = built();
    const seen = [];
    for (let i = 0; i < 5; i++) {
      m.cyclePrediction();
      seen.push(m.prediction);
    }
    expect(seen).toEqual([...GUESSES, GUESSES[0]]);
    expect(GUESSES).toEqual(['more', 'same', 'slightly-fewer', 'none']);
  });
  it('is solved once the seasons have run, whatever was predicted, and says whether the prediction matched', () => {
    for (const guess of GUESSES) {
      const m = built();
      m.predict(guess);
      m.remove();
      expect(m.solved).toBe(false);
      for (let i = 0; i < 400 && m.canRun(); i++) m.run(0.05 * (WEB.seasons / WEB.seconds));
      expect(m.finished).toBe(true);
      expect(m.season).toBe(WEB.seasons);
      expect(m.solved).toBe(true);
      expect(m.trend('heron')).toBe('slightly-fewer');
      expect(m.trend('kingfisher')).toBe('fewer');
      expect(m.trend('tree')).toBe('more');
      expect(m.matched).toBe(guess === 'slightly-fewer');
    }
  });
  it('putting the crabs back restores the start and keeps the web', () => {
    const m = built();
    m.predict('same');
    m.remove();
    m.run(WEB.seasons);
    m.restore();
    expect(m.levels).toEqual(START);
    expect(m.removed).toBe(false);
    expect(m.prediction).toBe(null);
    expect(m.complete).toBe(true);
    expect(m.solved).toBe(true);
    expect(m.canPredict()).toBe(true);
  });
});

describe('mangrove food web: the station', () => {
  it('is station 1 of the mangrove, for Biology topic 11', () => {
    expect(station.id).toBe('mangrove-food-web');
    expect(station.hall).toBe('mangrove');
    expect(station.number).toBe(1);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Biology', code: 'K325', topic: 11 });
  });
  it('the checks agree with the web', () => {
    const [arrow, heron] = station.checks;
    // herons eat crabs, so the arrow from the crab to the heron is right and shows energy passing to the heron
    expect(judge('crab', 'heron').ok).toBe(true);
    expect(arrow.kind === 'mcq' && arrow.options[arrow.answer]).toMatch(/Energy passes from the crab to the heron/);
    // the heron's other three foods are the ones the answer names
    expect(FOODS.heron.filter((f) => f !== 'crab').sort()).toEqual(['fish', 'mudskipper', 'prawn']);
    expect(heron.kind === 'mcq' && heron.options[heron.answer]).toMatch(/mudskippers, small fish and prawns/);
    expect(trendOf(settlesAt(['crab']).heron)).toBe('slightly-fewer');
  });
  it('the explanation uses the syllabus words and says the web is simplified', () => {
    const text = station.explain.join(' ');
    for (const word of ['food web', 'food chains', 'producers', 'consumers', 'photosynthesis', 'direction in which energy flows', 'simplified']) expect(text).toContain(word);
  });
});
