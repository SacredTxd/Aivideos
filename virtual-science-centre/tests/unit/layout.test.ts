// The layout of the museum's grounds: every part is listed everywhere it must be, no two grounds overlap, and
// each part's opening sits on the edge of its own ground where the way to it arrives.
import { describe, expect, it } from 'vitest';
import { HALL_DATA } from '../../src/game/data';
import { loadStations } from '../../src/stations/registry';
import { StationSchema } from '../../src/stations/types';
import { HALL_COLOURS } from '../../src/world/campus/base/signs';
import { bare } from '../../src/world/campus/base/rim';
import { LAYOUT } from '../../src/world/campus/layout';
import { PLACES, placeOf } from '../../src/world/campus/order';
import { outline, SHORE, within } from '../../src/world/edges';
import { PARTS } from '../../src/ui/places';

const L = LAYOUT;
const ids: string[] = L.halls.map((h) => h.id);
type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };
const overlap = (a: Rect, b: Rect): boolean => a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;

describe('the museum layout', () => {
  it('lists the campus and eighteen parts, each once, in the order the stations and the game data use', () => {
    expect(ids).toEqual(['plane', 'rocket', 'ocean', 'body', 'chem', 'light', 'power', 'fair', 'mangrove', 'tcm', 'main', 'gate', 'aqua', 'hotel', 'camp', 'dome', 'sky', 'beach']);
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
    // (the main building stands on the court, which is laid out in the arrival plaza's test below)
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
        // (the court round the main building and the green are part of the campus)
        const on = (B: Rect) => g.x >= B.minX - 1 && g.x <= B.maxX + 1 && g.z >= B.minZ - 1 && g.z <= B.maxZ + 1;
        expect(on(L.bounds) || on(L.court) || on(L.green), g.id).toBe(true);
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
          expect(Math.abs(side === 'e' ? a.maxX - C.minX : a.minX - C.maxX), g.id).toBeLessThanOrEqual(1);
          expect([g.z - g.gap / 2, g.z + g.gap / 2], g.id).toEqual([C.minZ, C.maxZ]);
        }
      } else {
        const A = N.avenue;
        expect(Math.abs(a.maxZ - A.minZ), g.id).toBeLessThanOrEqual(1);
        expect(g.x, g.id).toBeCloseTo((A.minX + A.maxX) / 2, 5);
      }
    }
  });

  it('starts the student on the arrival plaza, with the main building straight ahead and paved ways through it and past it to the campus', () => {
    const [gate, main] = ['gate', 'main'].map((id) => L.halls.find((h) => h.id === id)!);
    const [S, B] = [L.spawn, L.building];
    expect(S.x > gate.area.minX && S.x < gate.area.maxX && S.z > gate.area.minZ && S.z < gate.area.maxZ).toBe(true);
    // the doors are dead ahead: on the student's own line, and the student faces them (0 = south, a half turn = north)
    expect([S.x, S.yaw]).toEqual([B.x, Math.PI]);
    expect(S.z - B.front).toBeGreaterThan(12);
    expect(S.z - B.front).toBeLessThan(25);
    expect([main.from, main.x]).toEqual(['gate', B.x]);
    // the building stands between the plaza and the hangar, on the court
    expect(main.area.maxZ).toBeLessThan(gate.area.minZ);
    expect(main.area.minX > L.court.minX && main.area.maxX < L.court.maxX && main.area.minZ > L.court.minZ && main.area.maxZ < L.court.maxZ).toBe(true);
    // out at the back: the step, the walk along the court, and the way in to the main path
    const [step, walk, pass, W] = [L.courtStep, L.courtWalk, L.courtPass, L.southWalk];
    expect([step.minZ, step.maxZ]).toEqual([walk.maxZ, B.front - B.depth]);
    expect((step.minX + step.maxX) / 2).toBe(B.x);
    expect([W.minX, W.maxX]).toEqual([L.mainPath.maxX, walk.minX]);
    expect([W.minZ, W.maxZ].map((z) => z >= walk.minZ && z <= walk.maxZ)).toEqual([true, true]);
    // or round its west end
    expect(pass.minZ).toBe(walk.maxZ);
    expect(pass.maxZ).toBeGreaterThan(gate.area.minZ);
    expect(pass.maxX).toBeLessThan(main.area.minX);
  });

  it('runs its two paths and the broad walk north from the campus to the concourse, and the avenue on from there', () => {
    for (const r of L.north.paths) {
      expect(r.maxZ).toBe(L.promenade.minZ);
      expect(r.minZ).toBe(L.north.concourse.maxZ);
    }
    expect([L.northWalk.maxZ, L.northWalk.minZ]).toEqual([L.plaza.minZ, L.north.concourse.maxZ]);
    // the avenue leaves the concourse and the land ends at the quay
    expect(L.north.avenue.maxZ).toBe(L.north.concourse.minZ);
    expect(L.north.concourse.minX).toBe(L.quayX);
  });

  it('has three ways through between neighbours that save a walk round, each from one ground to the next', () => {
    const area = (id: string): Rect => L.halls.find((h) => h.id === id)!.area;
    const { pad, hangar, bridge } = L.shortcuts;
    expect(overlap(pad, area('rocket')) && pad.maxX >= L.courtPass.minX && pad.maxX < L.courtPass.maxX).toBe(true);
    expect(overlap(hangar, L.green)).toBe(true);
    expect(overlap(bridge, area('mangrove')) && overlap(bridge, area('body'))).toBe(true);
    for (const r of [pad, hangar, bridge]) expect(Math.min(r.maxX - r.minX, r.maxZ - r.minZ)).toBeGreaterThan(2);
  });
});

describe('the numbers of the places', () => {
  it('give the arrival plaza 1 and the main building 2, and every place one number of its own', () => {
    expect(placeOf('gate').number).toBe(1);
    expect(placeOf('main').number).toBe(2);
    expect(PLACES.map((p) => p.number)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1));
    expect(PLACES.map((p) => p.id).sort()).toEqual(['campus', ...ids].sort());
  });
  it('are the ones the map, the passport and the tags use', () => {
    expect(PARTS.map((p) => p.id)).toEqual(['campus', ...ids]);
    for (const p of PARTS) expect([p.number, p.name], p.id).toEqual([placeOf(p.id).number, placeOf(p.id).name]);
  });
});

describe('the edge of the museum', () => {
  const N = L.north;
  const grounds: [string, Rect][] = [['campus', L.bounds], ['court', L.court], ['green', L.green], ['concourse', N.concourse], ['avenue', N.avenue], ['beach walk', L.beachWalk], ...L.halls.map((h): [string, Rect] => [h.id, h.area])];

  it('closes no way from one ground to the next: every place can be walked to from the stop, straight across the grass', () => {
    // a grid of points 2 m apart on everything the edge leaves open, filled from the student's first steps
    const at = (x: number, z: number): string => `${x},${z}`;
    const start: [number, number] = [58, 68];
    const seen = new Set([at(...start)]);
    const todo = [start];
    while (todo.length) {
      const [x, z] = todo.pop()!;
      for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
        const key = at(x + dx, z + dz);
        if (seen.has(key) || !within(x + dx, z + dz)) continue;
        seen.add(key);
        todo.push([x + dx, z + dz]);
      }
    }
    for (const [name, r] of grounds)
      for (let x = Math.ceil(r.minX / 2) * 2; x <= r.maxX; x += 2) for (let z = Math.ceil(r.minZ / 2) * 2; z <= r.maxZ; z += 2) expect(seen.has(at(x, z)), `${name} at ${x}, ${z}`).toBe(true);
  });

  it('stands only outside: no closed stretch lies on a ground or between two of them', () => {
    const edges = outline();
    expect(edges.length).toBeGreaterThan(8);
    for (const e of edges) {
      for (const [name, r] of grounds) expect(overlap({ minX: e.minX + 0.01, maxX: e.maxX - 0.01, minZ: e.minZ + 0.01, maxZ: e.maxZ - 0.01 }, r), `${name} ${JSON.stringify(e)}`).toBe(false);
      // and beyond it there is no more ground close by
      const [dx, dz] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[e.side];
      const [x, z] = [(e.minX + e.maxX) / 2 + dx * 1.2, (e.minZ + e.maxZ) / 2 + dz * 1.2];
      expect(within(x, z), JSON.stringify(e)).toBe(false);
    }
  });

  it('leaves the shore open where the footbridge from the boardwalk comes in', () => {
    const b = L.shortcuts.bridge;
    for (const s of SHORE) expect(s.minX < b.maxX && s.maxX > b.minX && s.minZ < b.maxZ && s.maxZ > b.minZ).toBe(false);
  });

  it('is marked all along on land: what no part marks with a hedge or fence of its own gets the hedge', () => {
    const own = bare();
    expect(own.length).toBeGreaterThan(5);
    // the east side of the dome theatre and the flying field, the south side of the beach walk
    for (const id of ['dome', 'sky']) {
      const a = L.halls.find((h) => h.id === id)!.area;
      expect(own.some((c) => c.side === 'e' && c.at === a.maxX && c.from <= a.minZ + 0.5 && c.to >= a.maxZ - 0.5), id).toBe(true);
    }
    const walk = L.beachWalk;
    expect(own.some((c) => c.side === 's' && c.at === walk.maxZ && c.from <= walk.minX + 0.5 && c.to >= walk.maxX - 0.5)).toBe(true);
    // the beach has its own dunes, boulders and buoys, so no hedge stands on the sand
    const beach = L.halls.find((h) => h.id === 'beach')!.area;
    expect(own.some((c) => (c.side === 's' && c.at === beach.maxZ && c.from < beach.maxX - 1) || (c.side === 'e' && c.at === beach.maxX) || c.at === beach.minX)).toBe(false);
  });
});
