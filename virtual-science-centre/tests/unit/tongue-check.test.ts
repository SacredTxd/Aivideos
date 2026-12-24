// The tongue reader: the matching game's rules, and the camera mirror's arithmetic on made-up tongues of every class in
// daylight, in warm, cool and dim light, with the noise of a phone camera.
import { describe, expect, it } from 'vitest';
import { MatchGame, MOST, RULES, deal, quick } from '../../src/pages/tongue-check/match.model';
import {
  MEASURED, OUTLINE, PAPER, SIZE, apart, fromLab, halfWidth, hue, likeBody, likeCoat, readPaper, readTongue, sureness, toLab, toLinear, toSrgb, type Lab, type Pixels, type Reading, type Rgb, type Seen,
} from '../../src/pages/tongue-check/model';
import { ASK, BODIES, COATS, FACTS, GROUPS, NAMES, SHAPES, WORDS, both, tell, tradition, wordsIn, type Coat, type Feature } from '../../src/pages/tongue-check/names';
import { Kept, findings, inShort } from '../../src/pages/tongue-check/result';
import { LIGHTS, SKIN, picture, sheet, type Made } from '../tongues';

const { w: W, h: H } = SIZE;

const read = (m: Made): Reading => {
  const p = picture(m);
  const got = readTongue(p.tongue, readPaper(p.paper));
  if ('fault' in got) throw new Error(`no reading: ${got.fault}`);
  return got;
};

describe('the colour arithmetic', () => {
  it('turns white into L* 100, black into 0, and back again', () => {
    const white = toLab(1, 1, 1);
    expect(white[0]).toBeCloseTo(100, 3);
    expect(Math.hypot(white[1], white[2])).toBeLessThan(0.05);
    expect(toLab(0, 0, 0)[0]).toBeCloseTo(0, 6);
    // the pure sRGB red has the known value L* 53.2, a* 80.1, b* 67.2
    const red = toLab(1, 0, 0);
    expect(red[0]).toBeCloseTo(53.24, 1);
    expect(red[1]).toBeCloseTo(80.09, 1);
    expect(red[2]).toBeCloseTo(67.2, 1);
    for (const lab of [...Object.values(MEASURED), SKIN]) expect(apart(toLab(...fromLab(lab)), lab)).toBeLessThan(0.01);
    for (const v of [0, 7, 100, 255]) expect(toSrgb(toLinear(v))).toBeCloseTo(v, 3);
  });
  it('the measured averages lie close together: pale and light red are only about 5 units apart', () => {
    expect(apart(MEASURED.pale, MEASURED.lightred)).toBeCloseTo(4.8, 1);
    for (const a of BODIES) for (const b of BODIES) if (a !== b) expect(apart(MEASURED[a], MEASURED[b])).toBeLessThan(12.1);
  });
  it('skin has another hue than a tongue', () => {
    expect(hue(SKIN)).toBeGreaterThan(50);
    for (const b of BODIES) expect(Math.abs(hue(MEASURED[b]))).toBeLessThan(30);
  });
  it('the outline is widest above its middle, closes at the tip and stays inside the picture', () => {
    expect(halfWidth(0.02)).toBe(0);
    expect(halfWidth(0.97)).toBe(0);
    expect(halfWidth(OUTLINE.tip)).toBeCloseTo(0, 6);
    for (let v = 0.06; v < 0.94; v += 0.02) expect(halfWidth(v)).toBeLessThanOrEqual(OUTLINE.half + 1e-9);
  });
});

describe('the sheet of paper', () => {
  it('gives the colour of the light', () => {
    for (const light of Object.values(LIGHTS)) {
      const p = readPaper(sheet(light));
      expect(p.fault).toBeNull();
      if (light[0] * PAPER < 0.98) p.light.forEach((l, i) => expect(l).toBeCloseTo(Math.min(1, light[i] * PAPER), 1));
    }
  });
  it('is refused in the dark, and when something patchy or strongly coloured is held up instead', () => {
    expect(readPaper(sheet([0.1, 0.1, 0.09])).fault).toBe('dark');
    expect(readPaper(sheet([1, 0.24, 0.2])).fault).toBe('missing');
    const half = sheet([1, 1, 1]);
    for (let i = 0; i < 450; i++) (half.data as Uint8ClampedArray).set([40, 36, 30, 255], i * 4);
    expect(readPaper(half).fault).toBe('missing');
  });
  it('says so when it is over-exposed', () => {
    expect(readPaper(sheet([1.5, 1.5, 1.5])).bleached).toBe(true);
    expect(readPaper(sheet([1, 1, 1])).bleached).toBe(false);
  });
});

describe('made-up tongues', () => {
  for (const [name, light] of Object.entries(LIGHTS)) {
    it(`every body colour and every coat is found in ${name} light`, () => {
      for (const body of BODIES)
        for (const coat of COATS) {
          const got = read({ body, coat, light });
          expect(got.body.best, `${body} body with ${coat} coat`).toBe(body);
          expect(got.coat.best, `${coat} coat on ${body}`).toBe(coat);
          expect(apart(got.colour, MEASURED[body]), 'the correction brings the colour back').toBeLessThan(6);
        }
    }, 40_000);
    it(`cracks and tooth marks are found in ${name} light, and not where there are none`, () => {
      for (const body of BODIES)
        for (const coat of ['thin', 'thick', 'yellow'] as Coat[]) {
          const plain = read({ body, coat, light });
          expect([plain.marks, plain.cracks], `plain ${body}, ${coat}`).toEqual(['no', 'no']);
          expect(read({ body, coat, light, marks: true }).marks, `marks on ${body}, ${coat}`).toBe('yes');
          expect(read({ body, coat, light, cracks: true }).cracks, `cracks on ${body}, ${coat}`).toBe('yes');
        }
    }, 40_000);
  }
  it('without the paper the light would be taken for the tongue: warm light alone turns the answer', () => {
    const p = picture({ body: 'purple', coat: 'thin', light: LIGHTS.warm });
    const wrong = readTongue(p.tongue, readPaper(sheet([1, 1, 1])));
    expect('fault' in wrong || wrong.body.best !== 'purple').toBe(true);
    const right = readTongue(p.tongue, readPaper(p.paper));
    expect('body' in right && right.body.best).toBe('purple');
  });
  it('a face, a sheet of paper or a dark picture in the outline is not called a tongue', () => {
    const flat = (lab: Lab): Pixels => {
      const data = new Uint8ClampedArray(W * H * 4);
      const c = fromLab(lab).map(toSrgb);
      for (let i = 0; i < W * H; i++) data.set([...c, 255], i * 4);
      return { data, width: W, height: H };
    };
    const paper = readPaper(sheet([1, 1, 1]));
    for (const lab of [SKIN, [45, 14, 22], [90, 0, 1], [5, 2, 1], [50, -20, 10], [60, 5, 5]] as Lab[]) expect(readTongue(flat(lab), paper), String(lab)).toEqual({ fault: 'tongue' });
    expect(readTongue(flat(MEASURED.red), readPaper(sheet([0.05, 0.05, 0.05])))).toEqual({ fault: 'dark' });
  });
  it('the skin of a face in the small box is not taken for white paper', () => {
    // light, middle and dark skin, in daylight and in warm light
    for (const light of [LIGHTS.day, LIGHTS.warm])
      for (const skin of [[70, 11, 17], SKIN, [50, 14, 22]] as Lab[])
        for (const body of BODIES) {
          const p = picture({ body, coat: 'thin', light });
          const face = readPaper(sheet(fromLab(skin).map((c, i) => (c * light[i]) / PAPER) as Rgb));
          expect(readTongue(p.tongue, face), `${body} ${skin}`).toHaveProperty('fault');
        }
    // an average tongue sends back 21 % of the light, and white paper about four times as much
    const [r, g, b] = fromLab(MEASURED.lightred);
    const part = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
    expect(part).toBeCloseTo(0.21, 2);
    expect(PAPER / part).toBeCloseTo(3.8, 1);
  });
  it('is never more than fairly sure, and not sure when a colour lies between two classes', () => {
    expect(sureness(1)).toBe('fairly sure');
    expect(sureness(0.5)).toBe('not very sure');
    expect(sureness(0.2)).toBe('cannot tell');
    const between = MEASURED.pale.map((v, i) => (v + MEASURED.lightred[i]) / 2) as Lab;
    expect(sureness(likeBody(between).sure)).not.toBe('fairly sure');
    expect(sureness(likeBody([50, 60, 40]).sure)).toBe('cannot tell');
    // an over-exposed paper makes every answer less sure
    for (const b of BODIES) expect(likeBody(MEASURED[b], 2.5).sure).toBeLessThan(likeBody(MEASURED[b]).sure);
    expect(likeCoat(0.6, 0.9, 0).sure).toBeCloseTo(0.5, 5);
  });
});

describe('the words', () => {
  it('every feature has a name, a way to tell it and a traditional reading, without a semicolon or a long dash', () => {
    for (const f of [...BODIES, ...COATS, ...SHAPES]) {
      expect(tell(f)).toContain('Tradition reads it as');
      expect(tell(f)).not.toMatch(/[;—]/);
    }
    for (const g of GROUPS) expect(g.note).not.toMatch(/[;—]/);
    expect(both('red', 'yellow')).toBe('Red, yellow coat');
    expect(NAMES.lightred.reads).toBe('healthy');
    expect(ASK).toBe('If something worries you, ask a doctor or a registered TCM physician.');
  });
});

describe('the meaning beside each finding', () => {
  const guesses = <T>(list: readonly T[]) => list.flatMap((best) => list.filter((next) => next !== best).flatMap((next) => [0.9, 0.5, 0.2].map((sure) => ({ best, next, sure }))));
  const seen: Seen[] = ['yes', 'no', 'unclear'];
  const reading = (part: Partial<Reading>): Reading => ({ body: { best: 'lightred', next: 'pale', sure: 0.9 }, coat: { best: 'thin', next: 'thick', sure: 0.9 }, marks: 'no', cracks: 'no', colour: MEASURED.lightred, bleached: false, ...part });
  const every: Reading[] = [
    ...guesses(BODIES).flatMap((body) => [true, false].map((bleached) => reading({ body, bleached }))),
    ...guesses(COATS).map((coat) => reading({ coat })),
    ...seen.flatMap((marks) => seen.map((cracks) => reading({ marks, cracks }))),
    ...guesses(BODIES).flatMap((body) => guesses(COATS).map((coat) => reading({ body, coat, marks: 'yes', cracks: 'yes' }))),
  ];
  const words = (got: Reading): string[] => findings(got).flatMap((f) => [f.name, ...f.saw, ...f.means.flatMap((m) => [m.tradition, ...m.words]), ...f.also]);

  it('covers everything the mirror can report, in the words of the picture book', () => {
    const met = new Set<Feature>();
    for (const got of every) {
      const list = findings(got);
      expect(list.map((f) => f.part).filter((p, i, all) => all.indexOf(p) === i)).toEqual(['Colour', 'Coat', 'Edges and top']);
      for (const f of list) {
        expect(f.name && f.saw.length && f.means.length, f.part).toBeTruthy();
        for (const m of f.means) {
          met.add(m.feature);
          expect(m.tradition).toBe(`Tradition: ${NAMES[m.feature].reads}.`);
          expect(m.tradition).toBe(tradition(m.feature));
          // what doctors say about it stands with it
          if (FACTS[m.feature]) expect(f.also).toContain(FACTS[m.feature]);
        }
      }
      expect(list[0].means[0].feature).toBe(got.body.best);
      expect(list[1].means[0].feature).toBe(got.coat.best);
      // a name that is only just the nearest is told together with the next one
      expect(list[0].means).toHaveLength(got.body.sure > 0.66 ? 1 : 2);
      expect(inShort(got)).toHaveLength(list.length);
    }
    // everything but a swollen tongue, which the mirror says it cannot tell
    expect([...met].sort()).toEqual([...BODIES, ...COATS, ...SHAPES].filter((f) => f !== 'swollen').sort());
    for (const got of every) expect(words(got).filter((w) => w === 'The mirror cannot tell whether a tongue is swollen.')).toHaveLength(1);
  });
  it('explains each word of the tradition once, in the result that uses it', () => {
    for (const got of every) {
      const used = new Set(findings(got).flatMap((f) => f.means.flatMap((m) => wordsIn(m.feature))));
      const told = findings(got).flatMap((f) => f.means.flatMap((m) => m.words));
      expect(told.slice().sort()).toEqual([...used].map((w) => WORDS[w]).sort());
    }
    expect(wordsIn('marks')).toEqual(['qi', 'damp', 'spleen']);
    expect(wordsIn('lightred')).toEqual([]);
  });
  it('is written in plain, short sentences', () => {
    for (const text of new Set(every.flatMap(words))) {
      expect(text).not.toMatch(/[;—]/);
      for (const sentence of text.split(/(?<=[.!?]) /)) expect(sentence.split(' ').length, sentence).toBeLessThanOrEqual(22);
    }
  });
  it('is the one source of the notes in the picture book', () => {
    const notes = GROUPS.map((g) => g.note).join(' ');
    for (const f of Object.values(FACTS)) expect(notes).toContain(f);
    expect(notes).toContain(WORDS.spleen);
  });
  it('a look is kept until the next one or until it is wiped, and then its pixels are gone too', () => {
    const kept = new Kept();
    const take = (body: Made['body']) => {
      const p = picture({ body, coat: 'thin', light: LIGHTS.day });
      const paper = readPaper(p.paper);
      return { got: readTongue(p.tongue, paper) as Reading, zone: p.tongue, paper };
    };
    const [first, second] = [take('red'), take('pale')];
    kept.take(first);
    expect(kept.taken).toBe(first);
    expect(findings(kept.taken!.got)[0].name).toBe('Red');
    kept.take(second);
    expect(kept.taken).toBe(second);
    expect(first.zone.data.every((v) => v === 0)).toBe(true);
    kept.forget();
    expect(kept.taken).toBeNull();
    expect(second.zone.data.every((v) => v === 0)).toBe(true);
  });
});

describe('the matching game', () => {
  it('deals six rounds of four tongues with four different names, the same for the same seed', () => {
    for (let seed = 1; seed < 40; seed++) {
      const rounds = deal(seed);
      expect(rounds).toHaveLength(RULES.rounds);
      for (const r of rounds) {
        expect(r.cards).toHaveLength(4);
        expect(new Set(r.trays.map((t) => t.name)).size).toBe(4);
        expect(r.trays.map((t) => t.card).sort()).toEqual([0, 1, 2, 3]);
        expect(r.paper).toBe(r.cards.some((c) => c.light !== 'day'));
        // the name fits its own tongue and no other
        for (const c of r.cards) for (const d of r.cards) expect(c.is.every((f) => Object.values(d.look).includes(f as never)), `${seed} ${r.title}`).toBe(c.id === d.id);
      }
      expect(deal(seed)).toEqual(rounds);
    }
  });
  it('gives 10, 5, 2 and 0 points, and up to 10 for a quick round without a mistake', () => {
    expect([0, 10, 11, 12, 20, 29, 30, 99].map(quick)).toEqual([10, 10, 10, 9, 5, 1, 0, 0]);
    const g = new MatchGame(3, 0);
    expect(g.place(0, 1, 1)).toMatchObject({ right: false, points: 0 });
    expect(g.place(0, 0, 1)).toMatchObject({ right: true, points: 5 });
    expect(g.place(0, 0, 1)).toBeNull();
    g.place(1, 2, 1);
    g.place(1, 3, 1);
    expect(g.place(1, 1, 1)).toMatchObject({ points: 2 });
    g.place(2, 3, 1);
    g.place(2, 3, 1);
    g.place(2, 3, 1);
    expect(g.place(2, 2, 1)).toMatchObject({ points: 0 });
    g.next(2);
    expect(g.at).toBe(0);
    expect(g.place(3, 3, 2)).toMatchObject({ points: 10 });
    expect([g.score, g.bonus, g.roundOver]).toEqual([17, 0, true]);
    g.next(2);
    expect(g.at).toBe(1);
  });
  it('a perfect and quick game gives 300 points, and that is the most there is', () => {
    const g = new MatchGame(8, 100);
    let now = 100;
    while (!g.over) {
      for (const c of [...g.round.cards]) g.place(c.id, c.id, (now += 1));
      g.next(now);
    }
    expect(g.score).toBe(300);
    expect(MOST).toBe(6 * (4 * 10 + 10));
    expect(g.clean).toBe(24);
  });
  it('a wrong name says how that name is told, without giving the answer away', () => {
    const g = new MatchGame(3, 0);
    const c = g.round.cards.find((x) => x.is[0] === 'pale')!;
    const t = g.round.cards.find((x) => x.is[0] === 'red')!;
    expect(g.place(c.id, t.id, 1)!.say).toBe('Not this one. Red: a stronger red than most tongues.');
  });
});
