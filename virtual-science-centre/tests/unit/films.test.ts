// The dome theatre: its programme of fixed times, the subtitles of its films, and the numbers the films show or say.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { film as aurora } from '../../src/films/aurora';
import { SCRIPT as AURORA } from '../../src/films/aurora/script';
import { VOICE as AURORA_VOICE } from '../../src/films/aurora/voice.data';
import { film as dinosaurs, marks as dino } from '../../src/films/dinosaurs';
import { SCRIPT as DINOSAURS } from '../../src/films/dinosaurs/script';
import { CRATER, EARTH_KM, SINGAPORE as ISLAND } from '../../src/films/dinosaurs/space';
import { VOICE as DINOSAURS_VOICE } from '../../src/films/dinosaurs/voice.data';
import { film as humans, marks as walk } from '../../src/films/humans';
import { joints } from '../../src/films/humans/figure';
import * as KINDS from '../../src/films/humans/kinds';
import { back, END, GENERATION, LENGTH_KM, MOTHERS, START, YEARS } from '../../src/films/humans/line';
import { SCRIPT as HUMANS } from '../../src/films/humans/script';
import { aloft, brain, descend, PARTED, TODAY, volume } from '../../src/films/humans/stage';
import { VOICE as HUMANS_VOICE } from '../../src/films/humans/voice.data';
import { between, KL, LINE_KM, SINGAPORE } from '../../src/films/humans/world';
import { unrolled } from '../../src/films/kit/globe';
import { lay } from '../../src/films/kit/script';
import { BROUGHT, creditLines, type WordLine } from '../../src/films/kit/words';
import { bookable, LATE, nextShow, PROGRAMME, SHOW, showing, standing, ticketText } from '../../src/films/programme';
import type { Film, FilmId } from '../../src/films/types';
import { characters, quests, visits } from '../../src/game/halls/dome';
import { MIDNIGHT, OPENING } from '../../src/game/clock';

const FILMS: Record<FilmId, { film: Film; script: typeof AURORA; voice: typeof AURORA_VOICE }> = {
  aurora: { film: aurora, script: AURORA, voice: AURORA_VOICE },
  dinosaurs: { film: dinosaurs, script: DINOSAURS, voice: DINOSAURS_VOICE },
  humans: { film: humans, script: HUMANS, voice: HUMANS_VOICE },
};

describe('the programme of the dome', () => {
  const all = PROGRAMME.flatMap((s) => s.times.map((time) => ({ id: s.id, time }))).sort((a, b) => a.time - b.time);

  it('shows every film, each several times a day, while the centre is open', () => {
    expect(PROGRAMME.map((s) => s.id).sort()).toEqual(Object.keys(FILMS).sort());
    for (const s of PROGRAMME) {
      expect(s.times.length).toBeGreaterThanOrEqual(4);
      for (const t of s.times) {
        expect(t).toBeGreaterThan(OPENING);
        expect(t + SHOW).toBeLessThan(MIDNIGHT);
      }
    }
  });

  it('never shows two films at once in its one hall, even when it waits for a latecomer', () => {
    for (let i = 1; i < all.length; i++) expect(all[i].time - all[i - 1].time).toBeGreaterThanOrEqual(LATE + SHOW);
  });

  it('begins one film every hour, in turn, as Jia Hao says', () => {
    expect(all[0].time).toBe(10 * 60 + 30);
    all.forEach((s, i) => {
      expect(s.time).toBe(all[0].time + i * 60);
      expect(s.id).toBe(PROGRAMME[i % PROGRAMME.length].id);
    });
    expect(characters[0].idle[0]).toContain('three films in turn, one every hour from 10:30 am');
    const says = (quest: string): string => quests.find((q) => q.id === quest)!.offer.join(' ');
    expect([says('dome-lights'), showing('aurora').times[0]]).toEqual([expect.stringContaining('half past ten, and then every three hours'), 630]);
    expect([says('dome-double-bill'), showing('dinosaurs').times[0]]).toEqual([expect.stringContaining('half past eleven, and then every three hours'), 690]);
    expect([says('dome-long-walk'), showing('humans').times[0]]).toEqual([expect.stringContaining('half past twelve, and then every three hours'), 750]);
  });

  it('finds the next show and says what a ticket is still good for', () => {
    expect(nextShow(600)).toEqual({ film: 'aurora', time: 630, day: 0 });
    expect(nextShow(630 + LATE)).toEqual({ film: 'aurora', time: 630, day: 0 });
    expect(nextShow(630 + LATE + 1)!.film).toBe('dinosaurs');
    expect(nextShow(640, 'humans')!.time).toBe(750);
    expect(nextShow(23 * 60)).toBeNull();
    expect(bookable(750, 765)).toBe(true);
    expect(bookable(750, 766)).toBe(false);
    const ticket = { film: 'humans' as const, time: 750, day: 2 };
    expect([standing(ticket, { day: 2, minutes: 700 }), standing(ticket, { day: 2, minutes: 751 }), standing(ticket, { day: 2, minutes: 800 }), standing(ticket, { day: 3, minutes: 700 })]).toEqual(['early', 'on', 'over', 'over']);
    expect(ticketText(ticket)).toBe('12:30 pm, The long walk');
  });

  it('has a quest step for every film', () => {
    expect(visits.slice().sort()).toEqual(PROGRAMME.map((s) => `film-${s.id}`).sort());
    const asked = quests.flatMap((q) => q.steps.flatMap((s) => (s.kind === 'visit' ? s.targets : [])));
    expect(asked.slice().sort()).toEqual(visits.slice().sort());
  });
});

describe.each(Object.entries(FILMS))('the subtitles of %s', (id, { film, script, voice }) => {
  const line = lay(script, voice);

  it('has a recording for every line, with a start for each of its subtitles', () => {
    expect(film.id).toBe(id);
    for (const l of script) {
      expect(voice[l.id], l.id).toBeDefined();
      expect(voice[l.id].starts).toHaveLength(l.say.length);
      expect(voice[l.id].starts.every((s, i, a) => s >= 0 && s < voice[l.id].seconds && (i === 0 || s > a[i - 1]))).toBe(true);
    }
    expect(Object.keys(voice).sort()).toEqual(script.map((l) => l.id).sort());
  });

  it('shows one subtitle at a time, long enough to read, and all of them inside the film', () => {
    expect(film.captions).toEqual(line.captions);
    film.captions.forEach((c, i) => {
      expect(c.from).toBeGreaterThanOrEqual(i ? film.captions[i - 1].to : 0);
      expect(c.to - c.from, c.text).toBeGreaterThan(0.7);
      expect(c.text.length, c.text).toBeLessThanOrEqual(90);
    });
    expect(film.captions.at(-1)!.to).toBeLessThan(film.seconds);
  });

  it('has its sound in the folder the game loads it from', () => {
    const file = `public/films/${film.sound}`;
    expect(existsSync(file)).toBe(true);
    // 112 kbit a second: the sound is as long as the film
    expect(readFileSync(file).length / 14000).toBeCloseTo(film.seconds, -0.5);
  });
});

describe('the credits', () => {
  it('end with the line that every film ends with, set apart and as large as the small print', () => {
    const own: WordLine[] = [
      { text: 'A film', size: 100 },
      { text: 'A film of the Dome theatre', size: 50, font: 'body', weight: 600 },
      { text: 'Narrated by a computer voice', size: 44, font: 'body', weight: 600, gap: 30 },
    ];
    const lines = creditLines(own);
    expect(BROUGHT).toBe('Brought to you by chermistry.com');
    expect(lines.slice(0, -1)).toEqual(own);
    expect(lines.at(-1)).toEqual({ text: BROUGHT, size: 44, font: 'body', weight: 700, gap: 31 });
    // the film's own lines are left as they were
    expect(own).toHaveLength(3);
  });

  it.each(Object.keys(FILMS))('of %s are built with the kit, which adds the line', (id) => {
    const source = readFileSync(`src/films/${id}/index.ts`, 'utf8');
    expect(source).toMatch(/import \{[^}]*\bcredits as makeCredits\b[^}]*\} from '\.\.\/kit\/words'/);
    expect(source.match(/const credits = makeCredits\(/g)).toHaveLength(1);
    // the line is written in one place only
    expect(source).not.toContain('Brought to you');
  });
});

describe('a line that is not recorded yet', () => {
  it('gets its time from its letters', () => {
    const t = lay([{ id: 'x', gap: 2, say: ['Twelve words', 'and more'] }], {});
    expect(t.at('x')).toBe(2);
    expect(t.end('x')).toBeCloseTo(2 + 21 / 14.5 + 0.35, 6);
    expect(() => t.at('y')).toThrow();
  });
});

describe('the numbers of The last day of the dinosaurs', () => {
  it('lets the asteroid cross the air in a few seconds: 50 km at more than 11 km/s', () => {
    expect(50 / 11.1).toBeCloseTo(4.5, 1);
    expect(dino.hit).toBeGreaterThan(dino.cut.strike);
  });
  it('draws the crater 180 km wide and Singapore 50 km long on one scale', () => {
    expect(CRATER * 2 * EARTH_KM).toBeCloseTo(180, 6);
    expect(ISLAND * EARTH_KM).toBeCloseTo(50, 6);
  });
});

describe('the numbers of The long walk', () => {
  it('has a line of mothers 280 km long: 7 million years, 25 years each, a metre apart', () => {
    expect([YEARS, GENERATION]).toEqual([7_000_000, 25]);
    expect(MOTHERS).toBe(280_000);
    expect(LENGTH_KM).toBe(280);
    expect(LINE_KM).toBe(LENGTH_KM);
    expect(back(START)).toBe(0);
    expect(back(END)).toBe(1);
  });

  it('reaches from Singapore nearly to Kuala Lumpur', () => {
    const d = between(SINGAPORE, KL);
    expect(d).toBeGreaterThan(300);
    expect(d).toBeLessThan(320);
    expect(LINE_KM / d).toBeGreaterThan(0.85);
    expect(LINE_KM / d).toBeLessThan(1);
    // a degree along the equator is 111 km
    expect(between([0, 0], [1, 0])).toBeCloseTo(111.2, 0);
  });

  it('parts the branches of the tree in the right order, on one scale of time', () => {
    expect(PARTED.orang).toBeGreaterThan(PARTED.gorilla);
    expect(PARTED.gorilla).toBeGreaterThan(PARTED.us);
    expect(PARTED.us).toBeGreaterThan(PARTED.bonobo);
    expect(aloft(0)).toBe(TODAY);
    expect((aloft(0) - aloft(PARTED.orang)) / (aloft(0) - aloft(PARTED.us))).toBeCloseTo(2, 6);
  });

  it('stands Lucy at about a metre, the people of Flores little taller, and Homo erectus as tall as people now', () => {
    const tall = (k: Parameters<typeof joints>[0]): number => joints(k).height;
    // (without her hair)
    expect(tall(KINDS.LUCY)).toBeGreaterThan(1.02);
    expect(tall(KINDS.LUCY)).toBeLessThan(1.13);
    expect(tall(KINDS.FLORES)).toBeGreaterThan(1.0);
    expect(tall(KINDS.FLORES)).toBeLessThan(1.16);
    expect(tall(KINDS.ERECTUS)).toBeGreaterThan(1.55);
    expect(tall(KINDS.ERECTUS)).toBeLessThan(1.85);
    expect(tall(KINDS.NEANDERTHAL)).toBeLessThan(tall(KINDS.SAPIENS));
  });

  it('gives Lucy, Homo erectus and Homo sapiens longer legs for their arms, step by step', () => {
    const ratio = (k: typeof KINDS.LUCY): number => (k.thigh + k.shin) / (k.upper + k.fore);
    expect(ratio(KINDS.APE)).toBeLessThan(ratio(KINDS.LUCY));
    expect(ratio(KINDS.LUCY)).toBeLessThan(ratio(KINDS.ERECTUS));
  });

  it('models every brain with the volume it stands for', () => {
    for (const cm3 of [450, 900, 1350]) expect(volume(brain([0.5, 0.45, 0.65], cm3, 3)) * 1e6).toBeCloseTo(cm3, 3);
  });

  it('shows natural selection: the trait spreads because its owners leave more children, not because anybody changes', () => {
    const { trait, parent } = descend(13, 15, 41);
    const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / a.length;
    expect(mean(trait[12])).toBeGreaterThan(mean(trait[0]) + 0.25);
    for (let g = 1; g < 13; g++) {
      expect(parent[g].every((i) => i >= 0 && i < 15)).toBe(true);
      // a child is close to its parent
      trait[g].forEach((x, i) => expect(Math.abs(x - trait[g - 1][parent[g][i]])).toBeLessThan(0.2));
    }
  });

  it('puts the lights of our cousins out one after another', () => {
    expect(walk.out1).toBeLessThan(walk.out2);
    expect(walk.out2).toBeLessThan(walk.out3);
    expect(walk.out3).toBeLessThan(walk.cut.wall);
  });
});

describe('a coastline over the date line', () => {
  it('is unrolled, so that it can be filled in one piece', () => {
    const flat = unrolled([[178, 60], [-179, 61], [-178, 59], [179, 58]]);
    for (let i = 1; i < flat.length; i++) expect(Math.abs(flat[i][0] - flat[i - 1][0])).toBeLessThan(180);
  });
});
