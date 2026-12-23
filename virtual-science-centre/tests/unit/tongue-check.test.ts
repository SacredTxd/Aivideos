// The tongue reader: the matching game's rules, and the camera mirror's arithmetic on made-up tongues of every class in
// daylight, in warm, cool and dim light, with the noise of a phone camera.
import { describe, expect, it } from 'vitest';
import { rng } from '../../src/core/math';
import { MatchGame, MOST, RULES, deal, quick } from '../../src/pages/tongue-check/match.model';
import {
  MEASURED, OUTLINE, PAPER, SIZE, apart, fromLab, halfWidth, hue, likeBody, likeCoat, readPaper, readTongue, sureness, toLab, toLinear, toSrgb, type Lab, type Pixels, type Reading, type Rgb,
} from '../../src/pages/tongue-check/model';
import { ASK, BODIES, COATS, GROUPS, NAMES, SHAPES, both, tell, type Body, type Coat } from '../../src/pages/tongue-check/names';

/* ---------------- made-up pictures ---------------- */
const { w: W, h: H } = SIZE;
const LIGHTS: Record<string, Rgb> = { day: [1, 1, 1], warm: [1.05, 0.8, 0.45], cool: [0.72, 0.9, 1.15], dim: [0.36, 0.33, 0.27] };
const SKIN: Lab = [64, 12, 19];
const COATS_LAB: Record<'white' | 'yellow', Lab> = { white: [68, 4, 5], yellow: [64, 6, 26] };

interface Made {
  body: Body;
  coat: Coat;
  light: Rgb;
  marks?: boolean;
  cracks?: boolean;
  noise?: number;
  seed?: number;
}
const mix = (a: Lab, b: Lab, t: number): Lab => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Lab;
/** a colour in white light, as the camera sees it in another light */
const seen = (lab: Lab, light: Rgb, wobble: () => number): Rgb => fromLab(lab).map((c, i) => toSrgb(c * light[i]) + wobble()) as Rgb;

function picture(m: Made): { tongue: Pixels; paper: Pixels } {
  const r = rng(m.seed ?? 5);
  const noise = m.noise ?? 5;
  const wobble = () => (r() + r() - 1) * noise;
  const data = new Uint8ClampedArray(W * H * 4);
  const body = MEASURED[m.body];
  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    // tooth marks: a row of dents along both edges
    const wave = m.marks && v > 0.24 && v < 0.72 ? 0.022 * Math.sin(v * 72) : 0;
    const half = halfWidth(v) ? halfWidth(v) + wave : 0;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W - 0.5;
      const side = half ? Math.abs(u) / half : 9;
      let lab: Lab = SKIN;
      if (side < 1) {
        lab = body;
        // the coat lies in the middle and at the back, and thins out towards the edges
        const lies = Math.max(0, Math.min(1, (0.74 - side) / 0.12)) * Math.max(0, Math.min(1, (0.72 - v) / 0.1));
        const cover = { thin: 0.42, thick: 0.92, yellow: 0.8, peeled: 0.06 }[m.coat];
        lab = mix(lab, m.coat === 'yellow' ? COATS_LAB.yellow : COATS_LAB.white, lies * cover);
        if (Math.abs(u) < 0.008 && v < 0.75) lab = [lab[0] - 12, lab[1], lab[2]];
        if (m.cracks) for (const k of [0.3, 0.42, 0.55, 0.66]) if (Math.abs(u) < half * 0.62 && Math.abs(v - k - Math.abs(u) * 0.35) < 0.007) lab = [lab[0] - 20, lab[1], lab[2]];
        lab = [lab[0] - 5 * side ** 4, lab[1], lab[2]];
      }
      data.set([...seen(lab, m.light, wobble), 255], (y * W + x) * 4);
    }
  }
  return { tongue: { data, width: W, height: H }, paper: sheet(m.light, noise, r) };
}
function sheet(light: Rgb, noise = 5, r = rng(9), part = PAPER): Pixels {
  const data = new Uint8ClampedArray(30 * 30 * 4);
  for (let i = 0; i < 900; i++) data.set([...light.map((l) => toSrgb(part * l) + (r() + r() - 1) * noise), 255], i * 4);
  return { data, width: 30, height: 30 };
}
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
