// The deep dive and Dr Kavitha's model of the fish: every figure they show, worked by hand, and the rules of a dive.
import { describe, expect, it } from 'vitest';
import {
  ANIMALS, crushText, depthAt, DiveModel, flexAt, floorY, gasTimes, HULL, inMPa, KAVITHA, LAMP, lit, load, SEA, SPEED, strainAt, temperature,
  totalPressure, waterPressure, whereIs, WHY, WhyModel, WORLD, yAt, zoneAt, ZONES, type AnimalId, type DiveEvent, type Steer,
} from '../../src/pages/deep-dive/model';

const DOWN: Steer = { x: 0, y: 1, aim: null };
const UP: Steer = { x: 0, y: -1, aim: null };
const REST: Steer = { x: 0, y: 0, aim: null };
/** out over the cliff, where the water is deeper than the hull can go */
const OPEN = 4600;

/** Steer one way until something happens; returns all that happened. */
function run(m: DiveModel, steer: Steer, until: (m: DiveModel) => boolean, most = 120): DiveEvent[] {
  const seen: DiveEvent[] = [];
  for (let t = 0; t < most && !until(m); t += 0.05) {
    m.update(0.05, steer);
    seen.push(...m.events);
  }
  expect(until(m)).toBe(true);
  return seen;
}
const over = (x: number, depth = 0): DiveModel => {
  const m = new DiveModel();
  m.x = x;
  m.y = yAt(depth);
  return m;
};

describe('the pressure of the sea', () => {
  it('uses the density and g of the project', () => {
    expect(SEA).toEqual({ density: 1025, g: 10, air: 100_000 });
  });
  it('is depth times density times g', () => {
    // 1000 m x 1025 kg/m3 x 10 N/kg = 10 250 000 Pa = 10.25 MPa
    expect(waterPressure(1000)).toBe(10_250_000);
    expect(inMPa(waterPressure(1000))).toBe('10.25 MPa');
    // 200 m: 2 050 000 Pa. 2000 m: 20 500 000 Pa. 2600 m: 26 650 000 Pa.
    expect(inMPa(waterPressure(200))).toBe('2.05 MPa');
    expect(inMPa(waterPressure(2000))).toBe('20.50 MPa');
    expect(inMPa(waterPressure(2600))).toBe('26.65 MPa');
  });
  it('has the air pressure on top for a gas', () => {
    expect(totalPressure(0)).toBe(100_000);
    expect(totalPressure(1000)).toBe(10_350_000);
    expect(inMPa(totalPressure(1000))).toBe('10.35 MPa');
    expect(inMPa(totalPressure(0))).toBe('0.10 MPa');
    // 500 m: 5 125 000 + 100 000 = 5 225 000 Pa
    expect(inMPa(totalPressure(500))).toBe('5.23 MPa');
  });
  it('presses on the hull with the difference between outside and inside', () => {
    // outside at 2600 m: 26 650 000 + 100 000 Pa. Inside: 100 000 Pa. Difference: 26 650 000 Pa.
    expect(load(2600)).toBe(26_650_000);
    expect(crushText()).toContain('At 2600 m');
    expect(crushText()).toContain('26.65 MPa');
  });
});

describe('the gas in the swim bladder', () => {
  it('takes 103.5 times the space from 1000 m to the surface', () => {
    // p1 V1 = p2 V2: V2 / V1 = 10.35 / 0.10 = 103.5
    expect(gasTimes(1000, 0)).toBeCloseTo(103.5, 9);
    expect(gasTimes(1000, 1000)).toBe(1);
    // half the space again at the way down: the product stays the same
    expect(totalPressure(300) * gasTimes(1000, 300)).toBeCloseTo(totalPressure(1000), 3);
  });
  it('gives way in the model at three times its space', () => {
    // 10.35 MPa / 3 = 3.45 MPa in all, 3.35 MPa of it from the water: 3 350 000 / 10 250 = 326.8 m
    expect(WHY.bursts).toBe(3);
    const m = new WhyModel();
    expect([m.depth, m.volume, m.burst]).toEqual([1000, 1, false]);
    let at = 1;
    while (!m.burst && at > 0) m.moveTo((at -= 0.001));
    expect(m.burst).toBe(true);
    expect(m.burstAt).toBeCloseTo(326.83, 2);
    expect(m.depth).toBeLessThanOrEqual(m.burstAt);
    expect(m.depth).toBeGreaterThan(320);
    m.moveTo(0);
    expect(m.volume).toBeCloseTo(103.5, 6);
    expect(m.pressure).toBe(100_000);
    m.again();
    expect([m.at, m.burst]).toEqual([1, false]);
  });
  it('is read right at the marks beside the water', () => {
    const m = new WhyModel();
    // 500 m: 5.125 + 0.1 = 5.225 MPa, 10.35 / 5.225 = 1.98 times. 100 m: 1.125 MPa, 9.2 times. 10 m: 0.2025 MPa, 51.1 times.
    for (const [depth, times] of [[500, 1.98], [200, 4.81], [100, 9.2], [50, 16.9], [10, 51.1]]) {
      m.moveTo(WHY.scale.find(([d]) => d === depth)![1]);
      expect(m.depth).toBeCloseTo(depth, 6);
      expect(m.volume).toBeCloseTo(times, 1);
    }
  });
});

describe('the picture and the gauge', () => {
  it('goes from depth to the picture and back', () => {
    for (const d of [0, 7, 50, 123, 200, 640, 1000, 1999, 2300, 2600, 4000]) expect(depthAt(yAt(d))).toBeCloseTo(d, 6);
  });
  it('names the zones at their true depths', () => {
    expect(ZONES.map((z) => [z.id, z.from, z.to])).toEqual([['sunlit', 0, 200], ['twilight', 200, 1000], ['midnight', 1000, 4000], ['abyss', 4000, 6000]]);
    expect([0, 199, 200, 999, 1000, 3999, 4000].map((d) => zoneAt(d).id)).toEqual(['sunlit', 'sunlit', 'twilight', 'twilight', 'midnight', 'midnight', 'abyss']);
  });
  it('gets colder all the way down', () => {
    let last = 100;
    for (let d = 0; d <= 4000; d += 50) {
      expect(temperature(d)).toBeLessThan(last);
      last = temperature(d);
    }
    expect(Math.round(temperature(0))).toBe(29);
    expect(Math.round(temperature(1000))).toBe(4);
  });
  it('has sea deeper than the hull can go, but only past the cliff', () => {
    expect(depthAt(floorY(OPEN))).toBeGreaterThan(4000);
    for (let x = WORLD.minX; x < 3600; x += 20) expect(depthAt(floorY(x))).toBeLessThan(HULL.design);
  });
});

describe('the hull', () => {
  it('is green, amber and red in order', () => {
    expect([0, 1999, 2000, 2299, 2300, 2600].map(strainAt)).toEqual(['green', 'green', 'amber', 'amber', 'red', 'red']);
    expect([flexAt(2000), flexAt(2300), flexAt(2600)]).toEqual([0, 0.5, 1]);
    expect(HULL.near).toBeLessThan(HULL.design);
    expect(HULL.design).toBeLessThan(HULL.fish);
    expect(HULL.fish).toBeLessThan(HULL.crush);
  });
  it('warns, bends, catches a fish, buckles and gives way, in that order', () => {
    const m = over(OPEN);
    const seen = run(m, DOWN, (q) => q.phase === 'over');
    const order: DiveEvent[] = ['left', 'near', 'limit', 'fish', 'buckle', 'caught', 'crush', 'over'];
    const places = order.map((e) => seen.indexOf(e));
    expect(places.every((p) => p >= 0)).toBe(true);
    expect(places.indexOf(seen.indexOf('near'))).toBe(1);
    expect(seen.indexOf('limit')).toBeLessThan(seen.indexOf('fish'));
    expect(seen.indexOf('caught')).toBeLessThan(seen.indexOf('crush'));
    expect(seen.filter((e) => e === 'rivet').length).toBeGreaterThanOrEqual(8);
    expect(seen.filter((e) => e === 'creak').length).toBeGreaterThan(2);
    expect(m.deepest).toBeGreaterThanOrEqual(2600);
    expect(m.deepest).toBeLessThan(2620);
  });
  it('leaves time to turn back: about ten seconds from the limit to the end at full speed', () => {
    const seconds = (yAt(HULL.crush) - yAt(HULL.design)) / SPEED.down;
    expect(seconds).toBeGreaterThan(4);
    expect(seconds).toBeLessThan(12);
  });
  it('never bends above its design depth, and keeps its dents afterwards', () => {
    const m = over(OPEN, 1700);
    run(m, DOWN, (q) => q.depth > 1950);
    expect(m.dent).toBe(0);
    run(m, DOWN, (q) => q.depth > 2250);
    expect(m.dent).toBeGreaterThan(0.3);
    const seen = run(m, UP, (q) => q.depth < 1500);
    expect(seen).toContain('eased');
    run(m, REST, (q) => q.t > 60);
    expect(m.dent).toBeGreaterThan(0.2);
    expect(m.phase).toBe('dive');
  });
});

describe('the fish in the rail', () => {
  it('is caught a little past the limit and bursts at the surface', () => {
    const m = over(OPEN, 1900);
    run(m, DOWN, (q) => q.fish === 'caught');
    expect(m.caughtAt).toBeGreaterThanOrEqual(HULL.fish);
    expect(m.caughtAt).toBeLessThan(HULL.crush);
    expect(m.gas).toBe(1);
    const seen = run(m, UP, (q) => q.fish === 'burst');
    expect(seen).toContain('burst');
    expect(m.depth).toBeLessThanOrEqual(HULL.burst);
    run(m, UP, (q) => q.atSurface);
    // from about 2200 m the gas would take more than 200 times the space
    expect(m.gas).toBeGreaterThan(200);
    expect(m.gas).toBeCloseTo((m.caughtAt * 10_250 + 100_000) / 100_000, 6);
  });
  it('does not come to a submarine that keeps to its depth', () => {
    const m = over(OPEN, 1700);
    run(m, DOWN, (q) => q.depth > 2080);
    run(m, UP, (q) => q.atSurface);
    expect(m.fish).toBe('none');
  });
});

describe('steering', () => {
  it('starts afloat by the pier and comes back to the surface', () => {
    const m = new DiveModel();
    expect(m.atSurface).toBe(true);
    run(m, DOWN, (q) => q.depth > 5);
    expect(m.atSurface).toBe(false);
    run(m, UP, (q) => q.atSurface);
  });
  it('never goes into the seabed, wherever it is steered', () => {
    const m = new DiveModel();
    for (let t = 0; t < 90 && m.phase === 'dive'; t += 0.05) {
      m.update(0.05, { x: 1, y: t % 9 < 6 ? 0.8 : -0.5, aim: null });
      expect(m.y).toBeLessThanOrEqual(floorY(m.x) - 40);
      expect(m.x).toBeLessThanOrEqual(WORLD.maxX);
    }
    expect(m.x).toBeGreaterThan(3000);
  });
  it('points the lamp the way it goes, or where the pointer is', () => {
    const m = over(OPEN, 500);
    run(m, { x: -1, y: 0, aim: null }, (q) => q.x < OPEN - 200);
    expect(Math.cos(m.aim)).toBeLessThan(-0.9);
    expect(m.heading).toBe(-1);
    m.update(0.5, { x: 0, y: 0, aim: 0.6 });
    m.update(0.5, { x: 0, y: 0, aim: 0.6 });
    expect(m.aim).toBeCloseTo(0.6, 1);
  });
});

describe('the lamp and the logbook', () => {
  it('lights a cone and nothing beside or behind it', () => {
    expect(lit(200, 0, 0, 0, 0)).toBe(1);
    expect(lit(-60, 0, 0, 0, 0)).toBe(0);
    expect(lit(200, 200, 0, 0, 0)).toBe(0);
    expect(lit(LAMP.reach + 1, 0, 0, 0, 0)).toBe(0);
    expect(lit(-200, 0, 0, 0, Math.PI)).toBe(1);
  });
  it('writes down each animal after a second in the light, and all of them make a full logbook', () => {
    const m = new DiveModel();
    const seen: DiveEvent[] = [];
    for (const a of ANIMALS) {
      let held = 0;
      while (!m.found.has(a.id) && held < 6) {
        const p = whereIs(a, m.t);
        const y = p.y - (a.onBed ? a.half[1] : 0);
        m.x = p.x - 190;
        m.y = Math.min(y - 40, floorY(m.x - 46) - 55, floorY(m.x + 46) - 55);
        [m.vx, m.vy, m.face, m.heading] = [0, 0, 1, 1];
        const aim = Math.atan2(y - m.lampY, p.x - m.lampX);
        m.aim = aim;
        m.update(1 / 60, { x: 0, y: 0, aim });
        seen.push(...m.events);
        held += 1 / 60;
      }
      expect(m.found.has(a.id), a.name).toBe(true);
      expect(held, a.name).toBeGreaterThanOrEqual(LAMP.hold - 0.05);
    }
    expect(m.full).toBe(true);
    expect(seen.filter((e) => e === 'found')).toHaveLength(ANIMALS.length);
    expect(seen.filter((e) => e === 'full')).toHaveLength(1);
  });
  it('goes on from the logbook of the dive before', () => {
    const m = new DiveModel(['whale'] as AnimalId[]);
    expect(m.found.size).toBe(1);
  });
});

describe('the animals', () => {
  // the depths each is known from, in metres (sources in the builder's report)
  const RANGE: Record<AnimalId, [number, number]> = {
    shark: [0, 75], trevally: [0, 146], sunfish: [0, 600], swordfish: [0, 1000], hatchetfish: [200, 800], lanternfish: [300, 1500], squid: [300, 1000],
    isopod: [310, 2300], siphonophore: [700, 1000], vampire: [600, 900], whale: [0, 1200], viperfish: [500, 2500], anglerfish: [100, 4500], gulper: [500, 3000],
    hagfish: [103, 2743], dumbo: [1000, 7000], seapig: [1000, 6770], tripod: [878, 4720], rattail: [200, 2600],
  };
  it('are at least fourteen, each within its true depths and above the crush depth', () => {
    expect(ANIMALS.length).toBeGreaterThanOrEqual(14);
    expect(new Set(ANIMALS.map((a) => a.id)).size).toBe(ANIMALS.length);
    for (const a of ANIMALS) {
      expect(a.depth, a.name).toBeGreaterThanOrEqual(RANGE[a.id][0]);
      expect(a.depth, a.name).toBeLessThanOrEqual(RANGE[a.id][1]);
      expect(a.depth, a.name).toBeLessThan(HULL.design);
    }
  });
  it('that lie on the seabed are where the ground is as deep as the logbook says', () => {
    for (const a of ANIMALS.filter((q) => q.onBed)) expect(Math.abs(depthAt(floorY(a.x)) - a.depth), a.name).toBeLessThan(25);
  });
  it('that swim keep clear of the ground', () => {
    for (const a of ANIMALS.filter((q) => !q.onBed)) for (let t = 0; t < 300; t += 0.5) {
      const p = whereIs(a, t);
      for (const s of [-1, 0, 1]) expect(floorY(p.x + s * a.half[0]) - p.y - a.half[1], `${a.name} at ${Math.round(p.x)}`).toBeGreaterThan(0);
    }
  });
});

describe('the words', () => {
  const all = [...KAVITHA.lines, ...ANIMALS.flatMap((a) => [a.name, a.line, a.size]), crushText()];
  it('are short and plain, with British spelling', () => {
    expect(KAVITHA.lines.length).toBeLessThanOrEqual(6);
    for (const s of all) expect(s).not.toMatch(/[;—!]|color\b|center\b|gray|behavior|sulphur/);
  });
});
