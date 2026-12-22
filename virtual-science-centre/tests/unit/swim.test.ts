// The diver's swim at the Deep sea dock: the limits of the water and every figure the depth chip shows.
import { describe, expect, it } from 'vitest';
import { GAUGE } from '../../src/stations/data/ocean/ocean-depth-gauge';
import { depthText, kPaText, liquidKPa } from '../../src/stations/sims/ocean/ocean-depth-gauge.model';
import { lightRGB } from '../../src/stations/sims/ocean/ocean-fading-light.model';
import { ANCHORS, BAY_N, BAY_S, PIER, PLATFORM, QUAY, SEA } from '../../src/world/ocean/layout';
import { FINDS, HEADS, LADDER, SWIM, confine, confineCamera, diverDepth, diverPressure, eyeGain, floorDepth, floorY, headY, inWater, piles, room, seaLight, solids, swimGauge } from '../../src/world/ocean/swim.model';

const A = SWIM.area;
const shapes = solids();
/** feet of an upright diver whose middle is `depth` metres down */
const feetAt = (depth: number): number => SEA - depth - SWIM.middle;
/** the chip, with its non-breaking spaces written as ordinary ones */
const chip = (feetY: number): { label: string; value: string } => {
  const g = swimGauge(feetY);
  return { label: g.label.replace(/\u00a0/g, ' '), value: g.value.replace(/\u00a0/g, ' ') };
};

describe('the depth chip', () => {
  it('uses the depth gauge station\'s seawater and g', () => {
    expect(GAUGE.density).toBe(1025);
    expect(GAUGE.g).toBe(10);
  });

  it('works the liquid pressure as h x density x g', () => {
    // 10 m x 1025 kg/m3 x 10 N/kg = 102 500 Pa = 102.5 kPa
    expect(diverPressure(10)).toBeCloseTo(102.5, 9);
    // 5 m: 51 250 Pa; 18 m: 184 500 Pa; 0.8 m: 8200 Pa
    expect(diverPressure(5)).toBeCloseTo(51.25, 9);
    expect(diverPressure(18)).toBeCloseTo(184.5, 9);
    expect(diverPressure(0.8)).toBeCloseTo(8.2, 9);
    for (const d of [0, 0.8, 3.3, 6.2, 12.3, 17.5, 20]) expect(diverPressure(d)).toBeCloseTo((d * 1025 * 10) / 1000, 9);
    expect(diverPressure(7)).toBe(liquidKPa(7));
  });

  it('reads 10.0 m and 102.5 kPa at 10 m, in the station\'s own words and figures', () => {
    expect(chip(feetAt(10))).toEqual({ label: 'Depth · liquid pressure', value: '10.0 m · 102.5 kPa' });
    expect(chip(feetAt(12.3)).value).toBe('12.3 m · 126.1 kPa');
    expect(chip(feetAt(18)).value).toBe('18.0 m · 184.5 kPa');
    expect(chip(feetAt(0.8)).value).toBe('0.8 m · 8.2 kPa');
    expect(chip(feetAt(5)).value).toBe(`${depthText(5)} · ${kPaText(liquidKPa(5))}`);
  });

  it('works the pressure from the depth it shows, so the two figures always agree', () => {
    // 12.34 m shows as 12.3 m, and 12.3 m x 1025 x 10 = 126 075 Pa, shown as 126.1 kPa
    expect(chip(feetAt(12.34)).value).toBe('12.3 m · 126.1 kPa');
    // figures that end in 5 are rounded up: 2.6 m is 26 650 Pa, 1.0 m is 10 250 Pa, 17.4 m is 178 350 Pa
    expect(chip(feetAt(2.6)).value).toBe('2.6 m · 26.7 kPa');
    expect(chip(feetAt(1)).value).toBe('1.0 m · 10.3 kPa');
    expect(chip(feetAt(17.4)).value).toBe('17.4 m · 178.4 kPa');
    expect(chip(feetAt(6.2)).value).toBe('6.2 m · 63.6 kPa');
    for (let n = 5; n <= 200; n++) {
      // n tenths of a metre: n x 1025 Pa exactly, shown in kPa to one decimal place
      const [depth, pressure] = chip(feetAt(n / 10)).value.split(' · ');
      expect(depth).toBe(`${(n / 10).toFixed(1)} m`);
      const pascals = n * 1025;
      const tenthsOfKPa = (pascals - (pascals % 100)) / 100 + (pascals % 100 >= 50 ? 1 : 0);
      expect(pressure).toBe(`${Math.floor(tenthsOfKPa / 10)}.${tenthsOfKPa % 10} kPa`);
    }
  });

  it('never parts a figure from its unit, so a narrow chip breaks the line only at the dot', () => {
    expect(swimGauge(feetAt(12.3))).toEqual({ label: 'Depth · liquid\u00a0pressure', value: '12.3\u00a0m · 126.1\u00a0kPa' });
  });

  it('measures the depth to the middle of the diver\'s body and never shows a depth above the surface', () => {
    expect(diverDepth(SEA - 5 - 0.9)).toBeCloseTo(5, 9);
    expect(diverDepth(SEA + 3)).toBe(0);
  });
});

describe('the reef floor', () => {
  it('lies about 6 m down under the dock and about 18 m down at the foot of the reef', () => {
    for (const a of [PIER, BAY_N, BAY_S, PLATFORM.east, PLATFORM.north, PLATFORM.south]) {
      for (const [x, z] of [[a.minX + 0.5, a.minZ + 0.5], [a.maxX - 0.5, a.maxZ - 0.5], [(a.minX + a.maxX) / 2, (a.minZ + a.maxZ) / 2]]) {
        if (x > A.maxX - 1 || x < A.minX) continue;
        expect(floorDepth(x, z)).toBeGreaterThan(5.6);
        expect(floorDepth(x, z)).toBeLessThan(6.8);
      }
    }
    for (let x = A.minX + 1; x <= A.maxX - 1; x += 1.3) for (let z = A.minZ; z <= SWIM.slopeTo; z += 0.9) {
      expect(floorDepth(x, z)).toBeGreaterThan(17.4);
      expect(floorDepth(x, z)).toBeLessThan(18.6);
    }
  });

  it('only ever slopes down towards the north across the reef', () => {
    for (let x = A.minX + 1; x <= A.maxX - 1; x += 2.1) {
      let before = floorDepth(x, A.maxZ);
      for (let z = A.maxZ - 2; z >= A.minZ; z -= 2) {
        const d = floorDepth(x, z);
        expect(d).toBeGreaterThan(before - 0.7);
        before = d;
      }
    }
  });

  it('is never deeper than a diver may go, anywhere a diver can be', () => {
    let deepest = 0;
    for (let x = A.minX; x <= A.maxX; x += 0.5) for (let z = A.minZ; z <= A.maxZ; z += 0.5) deepest = Math.max(deepest, floorDepth(x, z));
    expect(deepest).toBeLessThan(SWIM.maxDepth);
    expect(deepest).toBeGreaterThan(18);
  });

  it('falls away beyond the buoy line and climbs to the quay wall', () => {
    expect(floorDepth(-90, A.minZ - 8)).toBeGreaterThan(30);
    expect(floorDepth(A.minX - 8, -10)).toBeGreaterThan(25);
    expect(floorDepth(QUAY - 1.2, 0)).toBeCloseTo(0.6, 6);
    expect(floorY(-90, -25)).toBeCloseTo(SEA - floorDepth(-90, -25), 9);
  });
});

describe('the limits of the water', () => {
  const settle = (x: number, y: number, z: number, tilt = 0) => {
    const p = { x, y, z };
    const turned = confine(p, shapes, tilt);
    return { p, turned };
  };

  it('keeps an upright diver\'s feet off the sand and the head under the surface', () => {
    for (let x = A.minX + 2; x < A.maxX - 2; x += 3.7) for (let z = A.minZ + 2; z < A.maxZ - 2; z += 3.1) {
      const low = settle(x, -80, z).p;
      expect(low.y).toBeGreaterThanOrEqual(floorY(low.x, low.z) + SWIM.clear - 1e-9);
      const high = settle(x, 5, z).p;
      expect(high.y + SWIM.tall).toBeLessThanOrEqual(SEA + 1e-9);
    }
  });

  it('lets a diver lying flat pass closer to the sand and to the surface', () => {
    expect(room(0).below).toBeCloseTo(SWIM.middle + SWIM.clear, 9);
    expect(room(0).above).toBeCloseTo(SWIM.tall - SWIM.middle, 9);
    expect(room(Math.PI / 2).below).toBeCloseTo(SWIM.body, 9);
    expect(room(1.9).above).toBeCloseTo(SWIM.body, 9);
    const flat = settle(-90, -80, -26, Math.PI / 2).p;
    expect(flat.y + SWIM.middle - floorY(flat.x, flat.z)).toBeCloseTo(SWIM.body, 6);
  });

  it('never lets the diver deeper than 20 m, and the deepest sand keeps them shallower still', () => {
    let deepest = 0;
    for (let x = A.minX - 6; x < A.maxX + 6; x += 0.9) for (let z = A.minZ - 6; z < A.maxZ + 6; z += 0.9) {
      for (const tilt of [0, 1.2, 1.9]) deepest = Math.max(deepest, diverDepth(settle(x, -200, z, tilt).p.y));
    }
    expect(deepest).toBeLessThanOrEqual(SWIM.maxDepth);
    expect(deepest).toBeLessThan(18.6);
    expect(deepest).toBeGreaterThan(17.5);
    // the cap itself: with no sand in the way the middle of the body stops 20 m down
    expect(Math.max(floorY(-90, -26) + room(0).below, SEA - SWIM.maxDepth)).toBeGreaterThanOrEqual(SEA - 20);
  });

  it('turns the diver back at the buoy line and at the other edges', () => {
    expect(settle(-90, -8, A.minZ - 3)).toMatchObject({ turned: 'deep', p: { z: A.minZ } });
    expect(settle(A.minX - 3, -8, -10)).toMatchObject({ turned: 'deep', p: { x: A.minX } });
    expect(settle(A.maxX + 3, -4, -20)).toMatchObject({ turned: 'edge', p: { x: A.maxX } });
    expect(settle(-70, -4, A.maxZ + 3)).toMatchObject({ turned: 'edge', p: { z: A.maxZ } });
    expect(settle(-90, -8, -15).turned).toBeNull();
  });

  it('keeps the diver out of every rock, coral head and pile', () => {
    for (const s of shapes) {
      const y = s.kind === 'ball' ? s.y : (Math.max(s.bottom, floorY(s.x, s.z)) + SEA) / 2;
      const { p } = settle(s.x + 0.05, y - SWIM.middle, s.z + 0.05, 1.2);
      const cy = p.y + SWIM.middle;
      const gap = s.kind === 'ball' ? Math.hypot(p.x - s.x, cy - s.y, p.z - s.z) : Math.hypot(p.x - s.x, p.z - s.z);
      expect(gap).toBeGreaterThanOrEqual(s.r + SWIM.body - 1e-6);
    }
  });

  it('leaves the water at the ladder\'s foot open, and the ladder clear of the two exhibits on the bays', () => {
    const foot = { ...LADDER.foot };
    expect(confine(foot, shapes)).toBeNull();
    expect(foot).toEqual(LADDER.foot);
    expect(inWater(LADDER.foot)).toBe(true);
    expect(LADDER.foot.y + SWIM.tall).toBeLessThan(SEA);
    for (const id of ['ocean-divers-air', 'ocean-seagrass', 'ocean-depth-gauge']) {
      const a = ANCHORS[id];
      expect(Math.hypot(a.x - LADDER.top.x, a.z - LADDER.top.z)).toBeGreaterThan(15);
    }
    // on the platform's north arm, at its outer edge
    expect(LADDER.z).toBe(PLATFORM.north.minZ);
    expect(LADDER.top.x).toBeGreaterThan(PLATFORM.north.minX + 2);
    expect(LADDER.top.x).toBeLessThan(PLATFORM.north.maxX - 2);
    expect(LADDER.top.z).toBeGreaterThan(PLATFORM.north.minZ + 0.5);
    expect(LADDER.top.z).toBeLessThan(PLATFORM.north.maxZ - 0.5);
  });

  it('knows when a diver has been taken out of the water', () => {
    expect(inWater({ x: -90, y: -8, z: -15 })).toBe(true);
    expect(inWater({ x: 0, y: 0, z: 0 })).toBe(false);
    expect(inWater({ x: -99, y: 0.3, z: -6.9 })).toBe(false);
    expect(inWater({ x: -90, y: -8, z: 30 })).toBe(false);
  });

  it('keeps the camera between the sand and the surface', () => {
    const up = { x: -90, y: 3, z: -15 };
    confineCamera(up);
    expect(up.y).toBeLessThan(SEA);
    const down = { x: -90, y: -40, z: -15 };
    confineCamera(down);
    expect(down.y).toBeGreaterThan(floorY(-90, -15));
    // and out of every rock and coral head
    for (const h of HEADS) {
      const inside = { x: h.x + 0.2, y: headY(h) + 0.3, z: h.z - 0.1 };
      confineCamera(inside, shapes);
      expect(Math.hypot(inside.x - h.x, inside.y - headY(h), inside.z - h.z)).toBeGreaterThan(h.r);
    }
  });
});

describe('the reef\'s furniture', () => {
  it('stands every rock, coral head and thing to find on the reef, inside the limits', () => {
    for (const h of HEADS) {
      expect(h.x).toBeGreaterThan(A.minX + 1);
      expect(h.x).toBeLessThan(A.maxX - 1);
      expect(h.z).toBeGreaterThan(A.minZ + 1);
      expect(h.z).toBeLessThan(SWIM.slopeFrom - 1);
      // part of each is buried in the sand and part stands clear
      expect(headY(h) - h.r).toBeLessThan(floorY(h.x, h.z));
      expect(headY(h) + h.r).toBeGreaterThan(floorY(h.x, h.z) + 0.3);
    }
    for (const f of FINDS) {
      expect(f.x).toBeGreaterThan(A.minX + 1);
      expect(f.x).toBeLessThan(A.maxX - 1);
      expect(f.z).toBeGreaterThan(A.minZ + 1);
      expect(f.z).toBeLessThan(A.maxZ - 1);
    }
    expect(FINDS.map((f) => f.id)).toEqual(['reef-clam', 'reef-sea-fan', 'reef-brain-coral', 'reef-ray', 'reef-turtle']);
    expect(new Set(FINDS.map((f) => f.name)).size).toBe(FINDS.length);
  });

  it('puts the brain coral to find on the brain coral itself', () => {
    const brain = HEADS.find((h) => h.kind === 'brain')!;
    const find = FINDS.find((f) => f.id === 'reef-brain-coral')!;
    expect([find.x, find.z]).toEqual([brain.x, brain.z]);
    expect(find.within).toBeGreaterThan(brain.r + SWIM.body);
  });

  it('carries on each of the dock\'s piles, under the decks they hold up', () => {
    const list = piles();
    expect(list.length).toBeGreaterThan(30);
    for (const p of list) {
      const under = [PIER, BAY_N, BAY_S, PLATFORM.east, PLATFORM.north, PLATFORM.south].some((a) => p.x > a.minX && p.x < a.maxX && p.z > a.minZ && p.z < a.maxZ);
      expect(under).toBe(true);
    }
    // none stands where the diver comes down the ladder
    for (const p of list) expect(Math.hypot(p.x - LADDER.foot.x, p.z - LADDER.foot.z)).toBeGreaterThan(0.3 + SWIM.body + 0.3);
  });
});

describe('the light under water', () => {
  it('keeps the Fading light station\'s balance of colours at every depth', () => {
    for (const d of [0, 2, 5, 10, 18]) {
      const [r, g, b] = lightRGB(d);
      const k = eyeGain(d);
      const seen = seaLight(d);
      expect(seen[0]).toBeCloseTo(Math.min(1, r * k), 9);
      expect(seen[1]).toBeCloseTo(Math.min(1, g * k), 9);
      expect(seen[2]).toBeCloseTo(Math.min(1, b * k), 9);
    }
    expect(seaLight(0)).toEqual([1, 1, 1]);
    expect(eyeGain(0)).toBeCloseTo(1, 9);
  });

  it('loses red first, then green, and keeps blue the longest', () => {
    const at5 = lightRGB(5);
    const at18 = lightRGB(18);
    expect(at5[0]).toBeLessThan(at5[1]);
    expect(at5[1]).toBeLessThan(at5[2]);
    expect(at18[0]).toBeLessThan(at18[1]);
    expect(at18[1]).toBeLessThan(at18[2]);
    // red: about 18% is left at 5 m and under 1% at 18 m, so a red coral is duller at 5 m and has almost no red to reflect at 18 m
    expect(at5[0]).toBeCloseTo(0.6 * 0.5 ** (5 / 1.5) + 0.4 * 0.5 ** (5 / 3), 9);
    expect(at5[0]).toBeGreaterThan(0.15);
    expect(at5[0]).toBeLessThan(0.22);
    expect(at18[0]).toBeLessThan(0.01);
    // the picture is drawn a little brighter than the light as the eye adapts, never dimmer
    expect(eyeGain(18)).toBeGreaterThan(eyeGain(5));
    expect(eyeGain(5)).toBeGreaterThan(1);
    expect(eyeGain(18)).toBeLessThan(1.4);
  });
});
