// What the oceanarium says: every number on its signs, posters and pages, the wording rules, the direction of the food
// web's arrows, and that quests, signs and sight lines fit together.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as game from '../../src/game/halls/aqua';
import { alarm } from '../../src/world/aqua/danger-tank';
import { CATWALK, COLUMNS, DANGER, DANGER_CELLS, HALL, JELLY_TANK, KEEPER, LOBBY, NIGHT_CORNER, OCEAN_WINDOW, REEF, SCALE_LINE, SEA, SPOTTER, WHALE } from '../../src/world/aqua/layout';
import { GAUGES, healthOf, WEIGHT } from '../../src/world/aqua/life';
import { FACTS, POSTERS, WEB_LINKS, WEB_NODES } from '../../src/world/aqua/posters';
import { POSTER_SPOTS, SIGNS, STIR } from '../../src/world/aqua/rooms';
import { songAt } from '../../src/world/aqua/song';
import { bySpecies, CALF, DRAWN, SPECIES, STATUS, visitOf } from '../../src/world/aqua/species';
import { TUNNEL_LENGTH, tunnelAt } from '../../src/world/aqua/tunnel.model';
import { doorInSight, roomAt, tankThroughDoor } from '../../src/world/aqua/view.model';

const file = (path: string): string => readFileSync(new URL(`../../src/${path}`, import.meta.url), 'utf8');
/** the words painted on signs in the building's own files */
const painted = ['rooms', 'life', 'outside'].flatMap((f) => [...file(`world/aqua/${f}.ts`).matchAll(/(?:board|words|way)\((.*)$/gm)].flatMap((m) => [...m[1].matchAll(/'([^'#]{4,})'/g)].map((x) => x[1])));
const posterText = POSTERS.flatMap((p) => [p.title, p.lead, ...p.sources, ...p.blocks.flatMap((b) => [b.head, b.text, b.help ?? ''])]);
const speciesText = SPECIES.flatMap((s) => [s.name, s.size, s.food, s.breathes, s.look]);
const questText = [...game.quests.flatMap((q) => [q.title, q.summary, ...q.steps.map((s) => s.text), ...q.offer, ...q.reminder, ...q.thanks]), ...game.characters.flatMap((c) => c.idle), ...game.badges.flatMap((b) => [b.title, b.text])];
const poster = (id: string): string => {
  const p = POSTERS.find((x) => x.id === id)!;
  return [p.lead, ...p.blocks.flatMap((b) => [b.text, b.help ?? '']), ...p.sources].join(' ');
};

describe('the oceanarium: what it says', () => {
  it('keeps to the house style: no semicolons, no dashes for pauses, sulfur, British spelling', () => {
    expect(painted.length).toBeGreaterThan(20);
    for (const t of [...painted, ...posterText, ...speciesText, ...questText]) {
      expect(t, t).not.toMatch(/[;—–]/);
      expect(t, t).not.toMatch(/sulphur|color\b|center\b|behavior|program\b/i);
    }
    // no cheering in explanations
    for (const t of [...painted, ...posterText, ...speciesText]) expect(t, t).not.toMatch(/!/);
  });

  it('prints the figures of the posters as they were looked up', () => {
    const fin = poster('fin');
    expect(fin).toContain(`about ${FACTS.sharksKilled / 1e6} million sharks in ${FACTS.sharkYear}`);
    expect(fin).toContain(`About ${FACTS.sharksThreatened / 1e6} million of them were from threatened species`);
    expect(fin).toContain(`${FACTS.surveyPercent} % of people`);
    expect(fin).toContain(`${FACTS.surveyPeople} people`);
    expect(fin).toMatch(/estimates/);
    const sea = poster('threats');
    expect(sea).toContain(`${FACTS.stocksOverfished} %`);
    expect(sea).toContain(`about ${FACTS.bleachingPercent} %`);
    expect(sea).toContain(`${FACTS.plasticTonnes[0] / 1e6} to ${FACTS.plasticTonnes[1] / 1e6} million tonnes`);
  });

  it('draws every arrow of the food web from the eaten to the eater', () => {
    const level = (id: string): number => WEB_NODES.find((n) => n.id === id)!.level;
    for (const [eaten, eater] of WEB_LINKS) expect(level(eater), `${eaten} to ${eater}`).toBeGreaterThan(level(eaten));
    // energy enters through the producers alone, and every eater eats something
    expect(WEB_NODES.filter((n) => !WEB_LINKS.some(([, b]) => b === n.id)).map((n) => n.id)).toEqual(['phyto']);
    // the giants are close to the start of the web, as the poster says
    for (const id of ['whale', 'whaleshark']) expect(level(id)).toBe(3);
  });
});

describe('the oceanarium: its animals', () => {
  it('has 20 kinds, each with a sign and a visit the quests know', () => {
    expect(questText.join(' ')).toContain('twenty kinds');
    expect(SPECIES).toHaveLength(20);
    expect(SIGNS.map((s) => s.id).sort()).toEqual(SPECIES.map((s) => s.id).sort());
    for (const s of SPECIES) expect(game.visits).toContain(visitOf(s.id));
  });

  it('says how each breathes: whales and the turtle with lungs, fish with gills, jellies with neither', () => {
    for (const s of SPECIES) {
      const lungs = ['humpback', 'blue-whale', 'turtle'].includes(s.id);
      const jelly = s.id.endsWith('jelly');
      expect(s.breathes, s.id).toMatch(lungs ? /^With lungs/ : jelly ? /no lungs or gills/ : /^With gills/);
      expect(s.year === undefined, s.id).toBe(s.status === 'NE');
      expect(STATUS[s.status]).toBeTruthy();
    }
    // sharks have five pairs of gill slits, and so does the manta
    for (const id of ['blacktip', 'hammerhead', 'manta'] as const) expect(bySpecies(id).breathes).toContain('five');
  });

  it('draws nothing longer than its kind grows, and says the sizes it draws', () => {
    for (const s of SPECIES) expect(DRAWN[s.id], s.id).toBeLessThanOrEqual(s.metres + 1e-9);
    for (const [id, text] of [['clownfish', '11 cm'], ['blue-tang', '31 cm'], ['parrotfish', '40 cm'], ['angelfish', '40 cm'], ['garden-eel', '40 cm'], ['moray', '3 m'], ['turtle', '1.2 m'], ['seahorse', '17 cm'], ['blacktip', '1.6 m'], ['hammerhead', '4.3 m'], ['whale-shark', '18.8 m'], ['manta', '4.5 m'], ['trevally', '1.2 m'], ['blue-whale', '27 m'], ['moon-jelly', '40 cm'], ['crystal-jelly', '10 cm'], ['box-jelly', '9.8 cm'], ['blue-ringed', '12 cm'], ['stonefish', '60 cm']] as const) {
      const s = bySpecies(id);
      expect(s.size, id).toContain(text);
      expect(s.metres, id).toBeCloseTo(parseFloat(text) / (text.endsWith('cm') ? 100 : 1), 6);
    }
    expect(bySpecies('whale-shark').size).toContain(`about ${DRAWN['whale-shark']} m`);
    // life-size: a blue whale of 25 to 30 m, a humpback of 12 to 16 m with a calf a few months old
    expect(DRAWN['blue-whale']).toBeGreaterThanOrEqual(25);
    expect(DRAWN['blue-whale']).toBeLessThanOrEqual(30);
    expect(DRAWN.humpback).toBeGreaterThanOrEqual(12);
    expect(DRAWN.humpback).toBeLessThanOrEqual(16);
    expect(CALF).toBeGreaterThan(4);
    expect(CALF).toBeLessThan(DRAWN.humpback / 2);
  });

  it('says of each dangerous animal what it does, how to stay safe, and where it was met in Singapore', () => {
    const dangerous = SPECIES.filter((s) => s.place === 'danger');
    expect(dangerous.map((s) => s.id)).toEqual(['box-jelly', 'blue-ringed', 'stonefish']);
    for (const s of SPECIES) expect([!!s.danger, !!s.safe, !!s.here], s.id).toEqual(Array(3).fill(s.place === 'danger'));
    for (const s of dangerous) for (const t of [s.danger!, s.safe!, s.here!]) {
      expect(t, t).not.toMatch(/[;—–!]/);
      expect(t.length, t).toBeLessThanOrEqual(170);
    }
    // the ambulance's number in Singapore, on the page and on the board over the tank
    expect(bySpecies('box-jelly').safe).toContain('995');
    expect(bySpecies('blue-ringed').safe).toContain('995');
    const wall = painted.join(' ');
    for (const t of ['call 995', 'at least 30 seconds', 'plain vinegar', 'Do not rub it', 'NParks']) expect(wall).toContain(t);
    expect(bySpecies('stonefish').size).toContain(`about ${DRAWN.stonefish * 100} cm`);
  });

  it('lights the rings of the octopus as somebody comes close, and not before', () => {
    expect(alarm(3)).toBe(0);
    expect(alarm(0.6)).toBe(1);
    let was = 1;
    for (let m = 0.4; m < 3; m += 0.1) {
      expect(alarm(m)).toBeLessThanOrEqual(was + 1e-9);
      was = alarm(m);
    }
    // its sign is near enough
    const s = SIGNS.find((x) => x.id === 'blue-ringed')!;
    expect(alarm(Math.abs(s.at[0] - 0.4 - DANGER.minX) + 0.2)).toBe(1);
  });

  it('keeps the tank of dangerous animals clear of the jellies and against the wall', () => {
    expect(DANGER.maxX).toBeLessThan(NIGHT_CORNER.maxX);
    expect(DANGER.maxZ).toBeLessThan(JELLY_TANK.minZ - 0.2);
    for (const [x, z] of COLUMNS.at) expect(Math.max(DANGER.minX - x, DANGER.minZ - z)).toBeGreaterThan(COLUMNS.r + 0.6);
    DANGER_CELLS.forEach((c, i) => {
      expect(c.from).toBeGreaterThan(i ? DANGER_CELLS[i - 1].to : DANGER.minZ);
      expect(c.to).toBeLessThan(DANGER.maxZ);
    });
  });

  it('paints a scale line as long as the blue whale, inside the whale hall', () => {
    expect(SCALE_LINE.length).toBe(DRAWN['blue-whale']);
    expect(painted.join(' ')).toContain(`${SCALE_LINE.length} m long`);
    expect(SCALE_LINE.from).toBeGreaterThan(WHALE.minZ);
    expect(SCALE_LINE.from + SCALE_LINE.length).toBeLessThan(WHALE.maxZ);
  });

  it('gives the sculpture the width of a real tail: a third of the whale, 4.6 m for 14 m', () => {
    expect(painted.join(' ')).toContain('A humpback 14 m long has a tail about 4.6 m wide.');
    expect(14 * 0.165 * 2).toBeCloseTo(4.6, 1);
    expect(4.6 / 14).toBeCloseTo(1 / 3, 1);
  });

  it('sings a slow song, low as a humpback does, with rests between the calls', () => {
    let [low, high, rests] = [Infinity, 0, 0];
    for (let t = 0; t < 60; t += 0.05) {
      const s = songAt(t);
      expect(s.level).toBeGreaterThanOrEqual(0);
      expect(s.level).toBeLessThanOrEqual(1);
      if (s.level > 0.05) [low, high] = [Math.min(low, s.freq), Math.max(high, s.freq)];
      else rests++;
    }
    expect(low).toBeGreaterThan(80);
    expect(high).toBeLessThan(700);
    expect(rests).toBeGreaterThan(200);
  });
});

describe('the oceanarium: quests', () => {
  it('lists every visit its quests ask for, and reports each of them in the world', () => {
    const asked = game.quests.flatMap((q) => q.steps.filter((s) => s.kind === 'visit').flatMap((s) => s.targets));
    for (const id of asked) expect(game.visits, id).toContain(id);
    const world = file('world/aqua/index.ts');
    for (const id of ['aqua-cloudy', 'aqua-clear', 'aqua-feed']) expect(world).toContain(`did('${id}')`);
    for (const p of POSTER_SPOTS) expect(game.visits).toContain(`aqua-poster-${p.id}`);
  });

  it('runs the water keeper’s work in order: look, filter, pH, minerals, feed', () => {
    const chain = game.quests.filter((q) => q.giver === KEEPER.id);
    expect(chain).toHaveLength(5);
    chain.forEach((q, i) => {
      expect(q.requires).toBe(i ? chain[i - 1].id : undefined);
      expect(q.steps.at(-1)).toMatchObject({ kind: 'talk', targets: [KEEPER.id] });
      expect(q.title).toContain(`Water keeper ${i + 1}`);
    });
    expect(chain.flatMap((q) => q.steps.filter((s) => s.kind === 'station').flatMap((s) => s.targets))).toEqual(GAUGES.map((g) => g.station));
    expect(chain.at(-1)!.badge).toBe('water-keeper');
    expect(game.characters.map((c) => c.id)).toEqual([KEEPER.id, SPOTTER.id]);
  });

  it('clears the tank step by step as the three stations are stamped', () => {
    expect(WEIGHT.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    expect(healthOf([false, false, false])).toBe(0);
    expect(healthOf([true, false, false])).toBeCloseTo(0.6, 9);
    expect(healthOf([true, true, false])).toBeCloseTo(0.8, 9);
    expect(healthOf([true, true, true])).toBeCloseTo(1, 9);
  });
});

describe('the oceanarium: rooms and sight lines', () => {
  it('puts every sign, poster and button in the room it belongs to', () => {
    const at = { reef: 'gallery', seahorses: 'gallery', ocean: 'gallery', whales: 'whale', night: 'night', danger: 'night' } as const;
    for (const s of SIGNS) expect(roomAt(s.at[0], s.at[1], s.at[2]), s.id).toBe(at[bySpecies(s.id).place]);
    for (const p of POSTER_SPOTS) expect(roomAt(p.x, 1.5, p.z), p.id).toBe('lobby');
    // a camera that follows a student in hangs in the opening of the front door for a moment: it is indoors as soon as it is past the wall's face
    const doorway = (HALL.door.from + HALL.door.to) / 2;
    for (const in_ of [0.01, 0.1, 0.2, 0.3, 0.6]) expect(roomAt(doorway, 3, HALL.minZ + in_), `${in_} m into the wall`).toBe('lobby');
    expect(roomAt(doorway, 3, HALL.minZ - 0.01)).toBe('outside');
    expect(roomAt(STIR.x, 1, STIR.z - 0.4)).toBe('night');
    expect(roomAt(KEEPER.x, 1, KEEPER.z)).toBe('lobby');
    expect(roomAt(CATWALK.feed.x + 0.3, CATWALK.y + 1, CATWALK.feed.z)).toBe('life');
  });

  it('counts the whole walk down the tunnel as the tunnel or the whale hall', () => {
    const p = { x: 0, y: 0, z: 0, dx: 0, dz: 0 };
    for (let s = 1.2; s < TUNNEL_LENGTH - 0.4; s += 0.5) {
      tunnelAt(s, p);
      expect(['tunnel', 'whale'], `${s}`).toContain(roomAt(p.x, p.y + 1, p.z));
    }
  });

  it('never shows the front door from where the deep tank fills the view', () => {
    // (the campus's flat sea would cut through the tank, so the two are never drawn together)
    for (let z = OCEAN_WINDOW.from + 6; z <= OCEAN_WINDOW.to + 10; z += 1) for (const x of [-62.5, -60, -58]) expect(doorInSight(x, z), `${x}, ${z}`).toBe(false);
    for (const [x, z] of [[-73, 70], [-85, 70], [-48, 83]]) expect(doorInSight(x, z)).toBe(false);
    // from the entrance hall and just inside the gallery's mouth it can be seen
    for (const [x, z] of [[-51, 52], [-63.5, 58.5]]) expect(doorInSight(x, z)).toBe(true);
    // from the life-support room only through the staff door
    expect(doorInSight(-44.5, 60)).toBe(true);
    expect(doorInSight(-48, 72)).toBe(false);
  });

  it('draws the reef tank from outdoors only where a line through the front door reaches it', () => {
    // straight ahead, from the dock's opening to the doorstep
    for (const [x, z] of [[-51.2, 30], [-51.2, 45], [-54, 34], [-48, 40]]) expect(tankThroughDoor(x, z), `${x}, ${z}`).toBe(true);
    // from far along the terrace the door is seen edge on
    for (const [x, z] of [[-88, 41], [-80, 42], [-75, 44], [-60, 38]]) expect(tankThroughDoor(x, z), `${x}, ${z}`).toBe(false);
    // and every line from the eye to the tank's window that passes the doorway counts as in sight
    for (let x = -90; x <= -39; x += 3) for (let z = 28; z <= 45; z += 1.5) for (let w = REEF.minX; w <= REEF.maxX; w += 1) {
      const door = x + ((w - x) * (HALL.minZ - z)) / (REEF.minZ - z);
      if (door > HALL.door.from && door < HALL.door.to) expect(tankThroughDoor(x, z), `${x}, ${z} to ${w}`).toBe(true);
    }
  });

  it('keeps the front door wide and high enough, and the whale hall under the sea', () => {
    expect(HALL.door.to - HALL.door.from).toBeCloseTo(6, 6);
    expect(HALL.door.from).toBeGreaterThan(LOBBY.minX);
    expect(WHALE.window.top).toBeLessThan(SEA);
    // the gauge there: the floor is 5.1 m below the sea's surface
    expect(SEA - WHALE.floor).toBeCloseTo(5.1, 6);
  });
});
