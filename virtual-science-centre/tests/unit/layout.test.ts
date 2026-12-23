// The layout of the museum's grounds: every part is listed everywhere it must be, no two grounds overlap, and
// each part's opening sits on the edge of its own ground where the way to it arrives.
import { describe, expect, it } from 'vitest';
import { HALL_DATA } from '../../src/game/data';
import { loadStations } from '../../src/stations/registry';
import { StationSchema } from '../../src/stations/types';
import { HALL_COLOURS } from '../../src/world/campus/base/signs';
import { LAYOUT } from '../../src/world/campus/layout';

const L = LAYOUT;
const ids: string[] = L.halls.map((h) => h.id);
type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };
const overlap = (a: Rect, b: Rect): boolean => a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;

describe('the museum layout', () => {
  it('lists the campus and fifteen parts, each once, in the order the stations and the game data use', () => {
    expect(ids).toEqual(['plane', 'rocket', 'ocean', 'body', 'chem', 'light', 'power', 'fair', 'mangrove', 'tcm', 'main', 'gate', 'aqua', 'hotel', 'camp']);
    expect(StationSchema.shape.hall.options).toEqual(['campus', ...ids]);
    expect(HALL_DATA).toHaveLength(ids.length);
    // the registry sorts by part in the same order
    const order = loadStations().map((s) => ['campus', ...ids].indexOf(s.hall));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('gives every part a colour of its own that carries white text', () => {
    const luminance = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const mains = ids.map((id) => HALL_COLOURS[id].main);
    expect(new Set([...mains, '#2f7d3b']).size).toBe(ids.length + 1);
    // WCAG contrast of white on the colour, at least 4.5 to 1
    for (const id of ids) expect(1.05 / (luminance(HALL_COLOURS[id].main) + 0.05), id).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps every ground clear of the campus, the paved ways north and every other ground', () => {
    const N = L.north;
    // (the main building's front is on the campus's own edge, and the way in from the gate runs up to it)
    const others: [string, Rect][] = [['campus', L.bounds], ['concourse', N.concourse], ['avenue', N.avenue], ...N.paths.map((r, i): [string, Rect] => [`path ${i}`, r])];
    // one hall stands on the campus's own lawn: clear of everything that is laid out there
    const onLawn: [string, Rect][] = [['garden', L.garden], ['promenade', L.promenade], ['main path', L.mainPath], ['court path', L.courtPath], ['way in', L.southWalk], ['playground', L.playground]];
    L.halls.forEach((a, i) => {
      const from: string = a.from;
      for (const [name, r] of from === 'lawn' ? [...others.slice(1), ...onLawn] : others) expect(overlap(a.area, r), `${a.id} and the ${name}`).toBe(false);
      for (const b of L.halls.slice(i + 1)) expect(overlap(a.area, b.area), `${a.id} and ${b.id}`).toBe(false);
    });
    // the way in crosses the lawn clear of everything else that is laid out there
    for (const [name, r] of [['garden', L.garden], ['playground', L.playground], ['court path', L.courtPath]] as [string, Rect][]) expect(overlap(L.southWalk, r), name).toBe(false);
    // the building stands clear of the concourse behind it
    expect(L.building.front - L.building.depth).toBeGreaterThan(N.concourse.maxZ);
  });

  it('puts each opening on the edge of its own ground, on the side that is named, where its way arrives', () => {
    const N = L.north;
    for (const g of L.halls) {
      const a = g.area;
      const side: string = g.side;
      const edge = side === 'n' ? a.minZ : side === 's' ? a.maxZ : side === 'w' ? a.minX : a.maxX;
      const across = side === 'n' || side === 's' ? g.z : g.x;
      // the opening is in the thickness of the wall, which stands 1 m outside the ground
      expect(Math.abs(across - edge), g.id).toBeLessThanOrEqual(1);
      const along = side === 'n' || side === 's' ? g.x : g.z;
      const [lo, hi] = side === 'n' || side === 's' ? [a.minX, a.maxX] : [a.minZ, a.maxZ];
      expect(along - g.gap / 2, g.id).toBeGreaterThanOrEqual(lo);
      expect(along + g.gap / 2, g.id).toBeLessThanOrEqual(hi);
      // what lies outside the opening
      const from: string = g.from;
      if (from === 'lawn') {
        const [B, P] = [L.bounds, L.courtPath];
        expect(a.minX > B.minX && a.maxX < B.maxX && a.minZ > B.minZ && a.maxZ < B.maxZ, g.id).toBe(true);
        // the path runs from the main path to the opening
        expect([P.minX, P.maxX], g.id).toEqual([a.maxX, L.mainPath.minX]);
        expect([P.minZ, P.maxZ].map((z) => +z.toFixed(3)), g.id).toEqual([g.z - g.gap / 2, g.z + g.gap / 2].map((z) => +z.toFixed(3)));
      } else if (from === 'campus') {
        const B = L.bounds;
        expect(g.x >= B.minX - 1 && g.x <= B.maxX + 1 && g.z >= B.minZ - 1 && g.z <= B.maxZ + 1, g.id).toBe(true);
      } else if (ids.includes(from)) {
        // a part that lies behind another one: their openings face each other across the thickness of the two walls
        const b = L.halls.find((h) => h.id === from)!.area;
        expect(g.x >= b.minX - 1 && g.x <= b.maxX + 1 && g.z >= b.minZ - 1 && g.z <= b.maxZ + 1, g.id).toBe(true);
      } else if (from === 'concourse') {
        const C = N.concourse;
        if (side === 's') {
          expect(a.maxZ, g.id).toBeLessThan(C.minZ);
          expect(C.minZ - a.maxZ, g.id).toBeLessThanOrEqual(1);
          expect(g.x - g.gap / 2 >= C.minX && g.x + g.gap / 2 <= C.maxX, g.id).toBe(true);
        } else {
          expect(Math.abs(a.maxX - C.minX), g.id).toBeLessThanOrEqual(1);
          expect([g.z - g.gap / 2, g.z + g.gap / 2], g.id).toEqual([C.minZ, C.maxZ]);
        }
      } else {
        const A = N.avenue;
        expect(Math.abs(a.maxZ - A.minZ), g.id).toBeLessThanOrEqual(1);
        expect(g.x, g.id).toBeCloseTo((A.minX + A.maxX) / 2, 5);
      }
    }
  });

  it('starts the student on the arrival plaza, facing the gate, with a paved way on to the main path', () => {
    const gate = L.halls.find((h) => h.id === 'gate')!;
    const S = L.spawn;
    expect(S.x > gate.area.minX && S.x < gate.area.maxX && S.z > gate.area.minZ && S.z < gate.area.maxZ).toBe(true);
    // facing it to within a quarter of a turn (0 = south, a quarter turn = east)
    const to = Math.atan2(gate.x - S.x, gate.z - S.z);
    expect(Math.abs(Math.atan2(Math.sin(to - S.yaw), Math.cos(to - S.yaw)))).toBeLessThan(0.4);
    const W = L.southWalk;
    expect(W.minX).toBe(L.mainPath.maxX);
    expect(W.maxX).toBe(gate.area.minX);
    expect(gate.z - gate.gap / 2).toBeCloseTo(W.minZ, 5);
    expect(gate.z + gate.gap / 2).toBeGreaterThan(W.maxZ);
    expect(W.maxZ).toBeLessThan(L.mainPath.maxZ + 3);
  });

  it('opens the north hedge where the two paths run, clear of the entrance building', () => {
    const half = L.building.width / 2;
    L.north.openings.forEach((o, i) => {
      const r = L.north.paths[i];
      expect(o.to - o.from).toBeCloseTo(7.3, 5);
      expect(o.z).toBe(L.bounds.minZ);
      expect(r.minX).toBeGreaterThan(o.from);
      expect(r.maxX).toBeLessThan(o.to);
      expect(Math.min(Math.abs(o.from), Math.abs(o.to))).toBeGreaterThan(L.building.x + half);
      // from the promenade to the concourse
      expect(r.maxZ).toBe(L.promenade.minZ);
      expect(r.minZ).toBe(L.north.concourse.maxZ);
    });
    // the avenue leaves the concourse and the land ends at the quay
    expect(L.north.avenue.maxZ).toBe(L.north.concourse.minZ);
    expect(L.north.concourse.minX).toBe(L.quayX);
  });
});
