// The oceanarium in numbers: the tunnel's line and slope, and every swim path clear of glass, rock and the surface.
import { describe, expect, it } from 'vitest';
import { ANCHORS, AREA, CATWALK, GALLERY, HALL, LIFE, LOBBY, OCEAN, REEF, SCALE_LINE, TUNNEL, WHALE } from '../../src/world/aqua/layout';
import { OCEAN_PATHS, REEF_PATHS, SEA_PATHS, Track, roomInOcean, roomInReef, roomInSea, type SwimPath } from '../../src/world/aqua/paths.model';
import { treadAt, UNDER } from '../../src/world/aqua/stairs.model';
import { TUNNEL_LENGTH, TUNNEL_SLOPE, tunnelAt } from '../../src/world/aqua/tunnel.model';

const p = { x: 0, y: 0, z: 0 };
/** the least room anywhere along a path, for the middle of the shoal and for its outermost fish */
function least(path: SwimPath, room: (x: number, y: number, z: number, half: [number, number]) => number): { room: number; at: string } {
  const track = new Track(path.points);
  let best = { room: Infinity, at: '' };
  for (let s = 0; s < track.length; s += 0.2) {
    track.point(s, p);
    for (const [du, dv] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, y, z] = [p.x + du * path.spread[0], p.y + dv * path.spread[1], p.z];
      const r = room(x, y, z, path.half);
      if (r < best.room) best = { room: r, at: `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})` };
    }
  }
  return best;
}

describe('the oceanarium: the building', () => {
  it('keeps every room on its own ground', () => {
    for (const r of [LOBBY, GALLERY, LIFE, OCEAN, REEF, WHALE, HALL]) {
      expect(r.minX).toBeGreaterThanOrEqual(AREA.minX);
      expect(r.maxX).toBeLessThanOrEqual(AREA.maxX);
      expect(r.minZ).toBeGreaterThanOrEqual(AREA.minZ);
      expect(r.maxZ).toBeLessThanOrEqual(AREA.maxZ);
    }
  });

  it('gives each station 3 m of width, 1.2 m behind and 3 m in front, inside the life-support room', () => {
    const at = Object.values(ANCHORS);
    expect(at).toHaveLength(3);
    for (const a of at) {
      expect(a.yaw).toBeCloseTo(Math.PI / 2, 6);
      expect(a.x - 1.2).toBeGreaterThanOrEqual(LIFE.minX);
      expect(a.x + 3).toBeLessThanOrEqual(LIFE.maxX);
      expect(a.z - 1.5).toBeGreaterThanOrEqual(LIFE.minZ);
      expect(a.z + 1.5).toBeLessThanOrEqual(LIFE.maxZ);
    }
    for (let i = 1; i < at.length; i++) expect(at[i].z - at[i - 1].z).toBeGreaterThanOrEqual(3);
  });

  it('runs the tunnel in one piece from the gallery to the whale hall, on an even slope', () => {
    const a = tunnelAt(0);
    expect([a.x, a.y, a.z]).toEqual([TUNNEL.startX, 0, TUNNEL.startZ]);
    const b = tunnelAt(TUNNEL_LENGTH);
    expect(b.x).toBeCloseTo(TUNNEL.endX, 6);
    expect(b.y).toBeCloseTo(WHALE.floor, 6);
    expect(b.z).toBeCloseTo(TUNNEL.endZ, 6);
    // no jump anywhere, and never steeper than 10 degrees or so
    for (let s = 0; s < TUNNEL_LENGTH - 0.1; s += 0.1) {
      const [u, v] = [tunnelAt(s), tunnelAt(s + 0.1)];
      expect(Math.hypot(u.x - v.x, u.z - v.z)).toBeLessThan(0.101);
      expect(Math.hypot(v.dx, v.dz)).toBeCloseTo(1, 6);
    }
    expect((Math.atan(TUNNEL_SLOPE) * 180) / Math.PI).toBeLessThan(10.5);
  });

  it('has room for the scale line on the whale hall’s floor', () => {
    expect(SCALE_LINE.from).toBeGreaterThan(WHALE.minZ);
    expect(SCALE_LINE.from + SCALE_LINE.length).toBeLessThan(WHALE.maxZ);
  });
});

describe('the oceanarium: nobody swims into anything', () => {
  for (const [name, path] of Object.entries(REEF_PATHS)) it(`reef tank: ${name}`, () => {
    const l = least(path, roomInReef);
    expect(l.room, l.at).toBeGreaterThan(0);
  });
  for (const [name, path] of Object.entries(OCEAN_PATHS)) it(`ocean tank: ${name}`, () => {
    const l = least(path, roomInOcean);
    expect(l.room, l.at).toBeGreaterThan(0);
  });
  for (const [name, path] of Object.entries(SEA_PATHS)) it(`open sea: ${name}`, () => {
    const l = least(path, (x, y, _z, half) => roomInSea(x, y, half));
    expect(l.room, l.at).toBeGreaterThan(0);
  });
});

describe('the stairs to the feeding platform', () => {
  it('climb from the floor to the platform, with nothing solid in the way of the student', () => {
    const S = CATWALK.stairs;
    expect(treadAt(S.from)).toBe(0);
    expect(treadAt(S.to)).toBeCloseTo(CATWALK.y);
    // no steeper than a person walks up: under 25 degrees
    expect(Math.atan2(CATWALK.y, S.to - S.from) * (180 / Math.PI)).toBeLessThan(25);
    expect(UNDER.length).toBeGreaterThan(3);
    for (const u of UNDER) {
      expect(u.height).toBeGreaterThan(0.1);
      expect(u.height).toBeLessThan(treadAt(u.z0) - 0.25);
      expect(u.z1).toBeLessThanOrEqual(S.to);
    }
  });
});
