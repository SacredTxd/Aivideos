// The main building and the arrival plaza: that what stands in them fits, that the ways through are clear, that the
// sundial tells the time and that the wall of sizes is drawn to scale.
import { describe, expect, it } from 'vitest';
import { ringOf } from '../../src/core/anchor';
import type { Area } from '../../src/core/types';
import { BADGES } from '../../src/game/data';
import * as gateData from '../../src/game/halls/gate';
import * as mainData from '../../src/game/halls/main';
import { LAYOUT } from '../../src/world/campus/layout';
import { LATITUDE, SOLAR_NOON, sunAt } from '../../src/world/daylight';
import * as G from '../../src/world/gate/layout';
import { along, FROM, metres, SIZES, TO } from '../../src/world/gate/mural.model';
import { HOURS, hourMark, READABLE, read, shadowAngle, timeAt } from '../../src/world/gate/sundial.model';
import { hooks, PARTS } from '../../src/world/main/honours';
import * as M from '../../src/world/main/layout';
import { BLINK, bright, bulbs } from '../../src/world/main/marquee';
import { SITTERS } from '../../src/world/main/portraits';

const inside = (a: Area, x: number, z: number, margin = 0) => x > a.minX + margin && x < a.maxX - margin && z > a.minZ + margin && z < a.maxZ - margin;

describe('the main building', () => {
  it('has two doorways in one straight line, on the line of the avenue and within the wall of glass', () => {
    const site = LAYOUT.halls.find((h) => h.id === 'main')!;
    expect(M.DOOR.to - M.DOOR.from).toBeGreaterThan(site.gap);
    expect((M.DOOR.from + M.DOOR.to) / 2).toBeCloseTo(LAYOUT.spawn.x, 9);
    expect(M.DOOR.to - M.DOOR.from).toBeLessThanOrEqual(6);
    expect(M.DOOR.from).toBeGreaterThan(G.AVENUE.minX);
    expect(M.DOOR.to).toBeLessThan(G.AVENUE.maxX);
    expect(M.DOOR.from).toBeGreaterThan(M.GLASS.from);
    expect(M.OUTER.maxZ).toBe(LAYOUT.building.front);
    expect(M.OUTER.minZ).toBe(LAYOUT.courtStep.maxZ);
  });
  it('keeps the way through clear: only the pendulum stands on it, with room to pass on both sides', () => {
    const clear = (x: number, z: number, r: number) => x + r < M.DOOR.from || x - r > M.DOOR.to || z < M.INNER.minZ || z > M.GLASS.z;
    for (const b of M.BENCHES) expect(clear(b.x, b.z, 0.9)).toBe(true);
    expect(clear(M.DESK.x, M.DESK.z, M.DESK.radius + 0.4)).toBe(true);
    expect(clear(M.MODEL.x, M.MODEL.z, M.MODEL.width / 2 + 0.2)).toBe(true);
    const p = M.ANCHORS['main-pendulum'];
    expect(M.DOOR.to - p.x).toBeGreaterThan(1.8);
    expect(p.x - M.DOOR.from).toBeGreaterThan(1.8);
  });
  it('stands every exhibit, its ring and the staff inside its walls', () => {
    const room: Area = { minX: M.INNER.minX, maxX: M.INNER.maxX, minZ: M.INNER.minZ, maxZ: M.GLASS.z };
    for (const [id, a] of Object.entries(M.ANCHORS)) {
      const [x, , z] = ringOf(a);
      expect(inside(room, a.x, a.z, 1), id).toBe(true);
      expect(inside(room, x, z, 1), id).toBe(true);
    }
    expect(inside(room, M.HOST.x, M.HOST.z, 0.5)).toBe(true);
    expect(inside(room, M.ENTRANCE.x, M.ENTRANCE.z, 0.5)).toBe(true);
    // the desk stands between its keeper and whoever comes in
    expect(Math.hypot(M.HOST.x - M.DESK.x, M.HOST.z - M.DESK.z)).toBeLessThan(M.DESK.radius - 0.4);
  });
  it('hangs the pendulum under the middle of the dome', () => {
    const p = M.ANCHORS['main-pendulum'];
    expect([p.x, p.z]).toEqual([M.DOME.x, M.DOME.z]);
    expect(M.DOME.z - M.DOME.radius).toBeGreaterThan(M.INNER.minZ);
    expect(M.DOME.z + M.DOME.radius).toBeLessThan(M.INNER.maxZ);
  });
  it('fits the boards on their walls without one covering another', () => {
    const span = (z: number, w: number): [number, number] => [z - w / 2 - 0.15, z + w / 2 + 0.15];
    const [a, b] = [span(M.MEDALS.z, M.MEDALS.width), span(M.STAMPS.z, M.STAMPS.width)];
    expect(a[0]).toBeGreaterThan(M.INNER.minZ);
    expect(a[1]).toBeLessThan(b[0]);
    expect(b[1]).toBeLessThan(M.INNER.maxZ);
    const d = span(M.DIRECTORY.z, M.DIRECTORY.width);
    expect(d[0]).toBeGreaterThan(M.INNER.minZ);
    expect(d[1]).toBeLessThan(M.INNER.maxZ);
    // the portraits: clear of the doorway, of one another and of the mirror's corner
    const xs = [...M.PORTRAITS.xs];
    expect(xs).toHaveLength(SITTERS.length);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(1.6);
    for (const x of xs) expect(Math.abs(x - M.MID)).toBeGreaterThan(M.DOOR.to - M.MID + 0.9);
    expect(xs[0] - 0.8).toBeGreaterThan(M.MIRROR.x + M.MIRROR.width / 2 + 0.2);
  });
});

describe('the hall of honours', () => {
  it('has a hook for every badge, all on the board and none on top of another', () => {
    for (const n of [1, 8, BADGES.length, 40, 60]) {
      const at = hooks(n);
      expect(at).toHaveLength(n);
      for (const p of at) {
        expect(Math.abs(p.x)).toBeLessThan(M.MEDALS.width / 2 - 0.1);
        expect(p.y - 0.45).toBeGreaterThan(-M.MEDALS.height / 2);
        expect(p.y).toBeLessThan(M.MEDALS.height / 2 - 0.4);
      }
      expect(new Set(at.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`)).size).toBe(n);
    }
  });
  it('has the lit sign above its boards, clear of their frames, of the ceiling and of the end walls', () => {
    const [low, high] = [M.SIGN.y - M.SIGN.height / 2, M.SIGN.y + M.SIGN.height / 2];
    for (const b of [M.MEDALS, M.STAMPS]) {
      expect(low).toBeGreaterThan(b.y + b.height / 2 + 0.1);
      expect(Math.abs(b.z - M.SIGN.z)).toBeLessThan(M.SIGN.width / 2);
    }
    expect(high).toBeLessThan(M.INNER.ceiling - 0.2);
    expect(M.SIGN.z - M.SIGN.width / 2).toBeGreaterThan(M.INNER.minZ + 0.2);
    expect(M.SIGN.z + M.SIGN.width / 2).toBeLessThan(M.INNER.maxZ - 0.2);
  });
  it('runs the light round the sign without a seam, and never faster than is safe to look at', () => {
    const at = bulbs();
    expect(at.length % 4).toBe(0);
    const gaps = at.map(([x, y], i) => Math.hypot(x - at[(i + 1) % at.length][0], y - at[(i + 1) % at.length][1]));
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.012);
    for (const [x, y] of at) expect(Math.abs(x) < M.SIGN.width / 2 && Math.abs(y) < M.SIGN.height / 2).toBe(true);
    // not more than three flashes in a second
    expect(1 / BLINK).toBeLessThan(3);
    // the brightest bulb hands on to its neighbour
    const lead = (t: number) => [0, 1, 2, 3].reduce((a, b) => (bright(b, t) > bright(a, t) ? b : a));
    expect([0, 1, 2, 3, 4].map((k) => lead((k * BLINK) / 4))).toEqual([0, 1, 2, 3, 0]);
  });
  it('lists every station once, under its own part', () => {
    const ids = PARTS.flatMap((p) => p.stations);
    expect(new Set(ids).size).toBe(ids.length);
    expect(PARTS.find((p) => p.id === 'main')!.stations).toContain('main-pendulum');
  });
});

describe('the scientists on the wall', () => {
  it('are six people, each with a saying and where it comes from, in plain punctuation', () => {
    expect(new Set(SITTERS.map((s) => s.id)).size).toBe(6);
    for (const s of SITTERS) {
      expect(s.source.length).toBeGreaterThan(5);
      expect(`${s.did} ${s.life}`).not.toMatch(/[;—]/);
    }
  });
});

describe('the arrival plaza', () => {
  it('has its three openings where the layout puts them', () => {
    const [gate, hotel, camp] = ['gate', 'hotel', 'camp'].map((id) => LAYOUT.halls.find((h) => h.id === id)!);
    expect([(G.PASS.from + G.PASS.to) / 2, G.PASS.to - G.PASS.from].map((v) => +v.toFixed(3))).toEqual([gate.x, gate.gap]);
    expect([(G.HOTEL_GAP.from + G.HOTEL_GAP.to) / 2, G.HOTEL_GAP.to - G.HOTEL_GAP.from]).toEqual([hotel.z, hotel.gap]);
    expect([(G.CAMP_GAP.from + G.CAMP_GAP.to) / 2, G.CAMP_GAP.to - G.CAMP_GAP.from]).toEqual([camp.x, camp.gap]);
  });
  it('puts the student down on the pavement at the stop, clear of the tram, the street and everything else', () => {
    const s = LAYOUT.spawn;
    expect(inside(G.AREA, s.x, s.z, 1)).toBe(true);
    expect(s.z).toBeLessThan(G.STREET.minZ - 0.8);
    for (const p of [G.SUNDIAL, G.KIOSK, G.HOST, G.PLAN, G.SHELTER]) expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(4);
    expect(Math.hypot(s.x - G.SUNDIAL.x, s.z - G.SUNDIAL.z)).toBeLessThan(15);
  });
  it('keeps the tram on its street and the street out of the ways on', () => {
    expect(G.TRAM.z - G.TRAM.width / 2).toBeGreaterThan(G.STREET.minZ);
    expect(G.TRAM.x + G.TRAM.length / 2).toBeLessThan(G.STREET.maxX);
    expect(G.STREET.maxX).toBeLessThan(G.CAMP_GAP.from - 2);
    expect(G.STREET.minZ).toBeGreaterThan(G.HOTEL_GAP.to + 2);
  });
  it('sends the new student to Kai, and nothing in the lines of the two hosts is about science', () => {
    const q = gateData.quests[0];
    expect(q.steps[0]).toMatchObject({ kind: 'talk', targets: ['guide'] });
    expect(q.offer.length).toBeLessThanOrEqual(3);
    expect(q.offer.join(' ')).toMatch(/midnight/);
    for (const d of [gateData, mainData]) for (const quest of d.quests) expect([...quest.offer, ...quest.thanks, ...quest.reminder].join(' ')).not.toMatch(/[;—]/);
  });
});

describe('the sundial', () => {
  it('throws the shadow of its rod on the right time, all day long', () => {
    for (let t = 7.5 * 60; t <= 18.5 * 60; t += 15) {
      const sun = sunAt(t);
      if (sun.y < READABLE) continue;
      expect(shadowAngle(sun, LATITUDE), String(t)).toBeCloseTo(hourMark(t), 6);
    }
  });
  it('has its shadow at the lowest point when the Sun is highest, a few minutes after one o\'clock', () => {
    expect(hourMark(SOLAR_NOON)).toBe(0);
    // Singapore keeps the time of 120° E and lies at 103.8° E: 16.2° at 4 minutes a degree is 65 minutes after noon
    expect((120 - 103.8) * 4).toBeCloseTo(64.8, 6);
    expect(SOLAR_NOON - 12 * 60).toBeGreaterThan(62);
    expect(SOLAR_NOON - 12 * 60).toBeLessThan(66);
  });
  it('moves 15° an hour, from the west in the morning to the east in the afternoon', () => {
    for (let i = 1; i < HOURS.length; i++) expect(hourMark(HOURS[i] * 60) - hourMark(HOURS[i - 1] * 60)).toBeCloseTo(15, 9);
    expect(hourMark(9 * 60)).toBeLessThan(0);
    expect(hourMark(16 * 60)).toBeGreaterThan(0);
    expect(timeAt(hourMark(605))).toBeCloseTo(605, 9);
    expect(read(607)).toBe(605);
  });
});

describe('the wall of sizes', () => {
  it('stands everything where its size falls, each metre a factor of ten, from the atom to the Sun', () => {
    for (let i = 1; i < SIZES.length; i++) expect(metres(SIZES[i])).toBeGreaterThan(metres(SIZES[i - 1]));
    for (const s of SIZES) {
      expect(s.size[0]).toBeGreaterThanOrEqual(1);
      expect(s.size[0]).toBeLessThan(10);
      expect(along(metres(s)), s.id).toBeGreaterThan(0.3);
      expect(along(metres(s)), s.id).toBeLessThan(TO - FROM - 0.3);
    }
    expect(along(1) - along(0.1)).toBeCloseTo(1, 12);
    // it fits on the court, between the way round the building and the green
    expect(G.MURAL.minX).toBeGreaterThan(LAYOUT.courtPass.maxX);
    expect(G.MURAL.minX + TO - FROM).toBeLessThan(LAYOUT.court.maxX);
  });
  it('gives the same size in everyday units', () => {
    const units: Record<string, number> = { nm: 1e-9, 'µm': 1e-6, mm: 1e-3, cm: 1e-2, m: 1, km: 1e3 };
    for (const s of SIZES) {
      const [, n, million, unit] = /^([\d. ]+?)( million)? (nm|µm|mm|cm|m|km)$/.exec(s.everyday)!;
      const value = Number(n.replace(/ /g, '')) * (million ? 1e6 : 1) * units[unit];
      expect(value / metres(s), s.id).toBeCloseTo(1, 1);
    }
  });
});
