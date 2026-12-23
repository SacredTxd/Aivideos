// The pages of the Chinese medicine hall and the herb garden: what the drawers, the chart and the scroll say.
import { describe, expect, it } from 'vitest';
import { QUESTS, VISITS } from '../../src/game/data';
import { DOORS, ON_FIGURE, placeIn, VIEWS } from '../../src/pages/tcm/figure';
import { ADVICE, HERBS, KITCHEN } from '../../src/pages/tcm/herbs';
import { DRIED_IDS, FRESH_IDS } from '../../src/pages/tcm/pictures';
import { CHANNELS, findPoints, HANDS, NOT_CERTAIN, POINTS, REGIONS } from '../../src/pages/tcm/points';
import { TALES, TEN, TODAY, WAYS } from '../../src/pages/tcm/ways';
import { LAYOUT } from '../../src/world/campus/layout';

const words = (s: string): number => s.trim().split(/\s+/).length;
/** every piece of text in a value */
const texts = (x: unknown): string[] => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(texts) : []);

describe('the herbs', () => {
  it('has sixteen drawers and fourteen kitchen herbs, each with a picture', () => {
    expect(HERBS).toHaveLength(16);
    expect(KITCHEN).toHaveLength(14);
    for (const x of HERBS) expect(DRIED_IDS, x.id).toContain(x.id);
    for (const x of KITCHEN) expect(FRESH_IDS, x.id).toContain(x.id);
  });
  it('sends people to a registered physician or a doctor', () => {
    expect(ADVICE).toMatch(/registered TCM physician/);
    expect(ADVICE).toMatch(/doctor/);
  });
  it('gives every herb its names, its tradition, its science and a source', () => {
    for (const x of HERBS) for (const s of [x.name, x.zh, x.pinyin, x.latin, x.part, x.tradition, x.science, x.source]) expect(s.length, x.id).toBeGreaterThan(1);
    // the herbs that can do harm say so
    for (const id of ['mahuang', 'huanglian', 'liquorice']) expect(HERBS.find((x) => x.id === id)?.care, id).toBeTruthy();
  });
  it('has a page for everything that grows in the garden', () => {
    const page = new Set(KITCHEN.map((x) => x.id));
    for (const x of [...LAYOUT.herbs, ...LAYOUT.kitchen]) expect(page.has(x.id), x.id).toBe(true);
  });
});

describe('the acupuncture chart', () => {
  it('has twenty-four points and at least one on each of the fourteen channels', () => {
    expect(POINTS).toHaveLength(24);
    expect(new Set(POINTS.map((p) => p.code)).size).toBe(24);
    expect(Object.keys(CHANNELS)).toHaveLength(14);
    for (const c of Object.keys(CHANNELS)) expect(POINTS.some((p) => p.channel === c), c).toBe(true);
    for (const p of POINTS) expect(p.code.startsWith(p.channel), p.code).toBe(true);
  });
  it('draws every point on its close picture, inside the edge', () => {
    for (const p of POINTS) {
      const at = placeIn(p.region, p.at);
      expect(at, p.code).not.toBeNull();
      expect(at!.x).toBeGreaterThan(0.4);
      expect(at!.x).toBeLessThan(VIEWS[p.region].w - 0.4);
    }
  });
  it('keeps the measures of the standard', () => {
    const at = (code: string) => POINTS.find((p) => p.code === code)!.at;
    // the navel is 29.6 cun down on this figure, the wrist crease 12 cun from the elbow, the knee-eye about 55
    expect(at('ST25')).toMatchObject({ x: 2, y: 29.6 });
    expect(at('CV12').y).toBeCloseTo(29.6 - 4, 5);
    expect(at('CV4').y).toBeCloseTo(29.6 + 3, 5);
    expect(at('PC6').y).toBeCloseTo(12 - 2, 5);
    expect(at('TE5').y).toBeCloseTo(12 - 2, 5);
    expect(at('LU7').y).toBeCloseTo(12 - 1.5, 0);
    expect(at('BL23').x).toBeCloseTo(1.5, 5);
    expect(at('ST36').y - 54.9).toBeCloseTo(3, 5);
  });
  it('keeps the points of one picture far enough apart to press', () => {
    for (const a of POINTS)
      for (const b of POINTS) {
        if (a.code >= b.code || a.region !== b.region) continue;
        const [p, q] = [placeIn(a.region, a.at)!, placeIn(b.region, b.at)!];
        // on the smallest screen a picture is still about 14 pixels to the cun
        expect(Math.hypot(p.x - q.x, p.y - q.y) * 14, `${a.code} and ${b.code}`).toBeGreaterThan(20);
      }
  });
  it('opens every part from the whole figure', () => {
    for (const r of REGIONS) expect(DOORS.some((d) => d.region === r.id), r.id).toBe(true);
    for (const code of Object.keys(ON_FIGURE)) expect(POINTS.some((p) => p.code === code), code).toBe(true);
  });
  it('finds a point by code, by name without tones and by its characters', () => {
    const first = (s: string) => findPoints(s).map((p) => p.code);
    expect(first('pc6')).toEqual(['PC6']);
    expect(first('hegu')).toEqual(['LI4']);
    expect(first('Hégǔ')).toEqual(['LI4']);
    expect(first('zu san li')).toEqual(['ST36']);
    expect(first('涌泉')).toEqual(['KI1']);
    expect(first('renzhong')).toEqual(['GV26']);
    expect(first('')).toHaveLength(24);
    expect(first('nothing here')).toEqual([]);
  });
  it('says what is not certain, names a source where trials are described, and leaves needles to trained hands', () => {
    for (const p of POINTS) if (p.trials) expect(p.source, p.code).toBeTruthy();
    expect(POINTS.filter((p) => p.trials).length).toBeLessThan(POINTS.length / 2);
    expect(NOT_CERTAIN).toMatch(/^Not certain/);
    expect(HANDS).toMatch(/Only trained hands use needles/);
  });
});

describe('the scroll', () => {
  it('has the four ways in their order, 60 to 110 words each', () => {
    expect(WAYS.map((w) => w.zh).join('')).toBe('望闻问切');
    for (const w of WAYS) {
      const n = words(w.text.join(' '));
      expect(n, w.id).toBeGreaterThanOrEqual(60);
      expect(n, w.id).toBeLessThanOrEqual(110);
      expect(w.source.length).toBeGreaterThan(5);
    }
    expect(TEN).toHaveLength(10);
  });
  it('tells three old stories and shows a strip that changes only with glucose', () => {
    expect(TALES).toHaveLength(3);
    expect(TODAY.cups.map((c) => c.glucose)).toEqual([0, 2]);
    expect(TODAY.key[TODAY.cups[0].glucose].name).toBe('None');
    expect(TODAY.key[TODAY.cups[1].glucose].name).toBe('A lot');
  });
});

describe('the wording and the quests', () => {
  it('has no semicolon, no dash used as a comma and no American spelling', () => {
    for (const s of [...texts(HERBS), ...texts(KITCHEN), ...texts(POINTS), ...texts(WAYS), ...texts(TALES), ...texts(TODAY), ADVICE, HANDS, NOT_CERTAIN]) {
      expect(s).not.toMatch(/[;\u2014\u2013]/);
      // the names of American institutes keep their own spelling
      expect(s.replace(/(National|Cancer) Center/g, '')).not.toMatch(/\b(color|center|sulphur|flavor|diarrhea|anemia|tumor|fiber)\b/i);
    }
  });
  it('reports what a quest asks for', () => {
    for (const id of ['tcm-saw-drawers', 'tcm-saw-chart', 'tcm-saw-scroll']) {
      expect(VISITS).toContain(id);
      expect(QUESTS.some((q) => q.steps.some((s) => s.targets.includes(id))), id).toBe(true);
    }
  });
});
