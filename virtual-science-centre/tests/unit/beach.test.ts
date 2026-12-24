// The beach: the shape of the sand, the wading depth, what stands where, and the wind that the flags, the kites, the
// palms and the smoke follow.
import { describe, expect, it } from 'vitest';
import { breeze } from '../../src/stations/sims/beach/beach-breeze.model';
import { BREEZE, setBreeze } from '../../src/world/beach/breeze';
import { fireAt } from '../../src/world/beach/fire';
import { ANCHORS, AREA, BUOYS, CHOIR, ENTRANCE, FIRE, inSight, KEEPER, PALMS, SEA, SINGER, STAGE, WALK } from '../../src/world/beach/layout';
import { bareSand, profile, sandAt, shoreX } from '../../src/world/beach/shore';
import { makeNoise } from '../../src/world/campus/base/kit';
import { SEA_Y } from '../../src/world/campus/base/ground';
import { LAYOUT } from '../../src/world/campus/layout';
import { closed, outline, within } from '../../src/world/edges';

const noise = makeNoise(77);
const Z = Array.from({ length: 52 }, (_, i) => AREA.minZ + 1 + i);

describe('the sand', () => {
  it('uses the sea level of the campus', () => {
    expect(SEA).toBe(SEA_Y);
  });

  it('slopes gently all the way from the dry beach into the water, so that one can walk in and out anywhere', () => {
    for (const z of Z)
      for (let x = AREA.minX; x < -44; x += 0.5) {
        const rise = sandAt(x + 0.5, z, noise) - sandAt(x, z, noise);
        // never steeper than 1 in 2.5, up or down
        expect(Math.abs(rise), `x ${x}, z ${z}`).toBeLessThan(0.2);
      }
  });

  it('is level where the way in ends, dry at the quay line and under water beyond the edge', () => {
    expect(sandAt(ENTRANCE.x, ENTRANCE.z, noise)).toBeLessThan(0.1);
    for (const z of Z.filter((v) => v < 145)) {
      expect(sandAt(-57.4, z, noise)).toBeGreaterThan(-0.35);
      expect(sandAt(shoreX(z) - 1, z, noise)).toBeLessThan(SEA);
      expect(sandAt(shoreX(z) + 1, z, noise)).toBeGreaterThan(SEA);
    }
    expect(profile(0)).toBe(SEA);
  });

  it('is about waist deep at the line of buoys, as the notice says, and never deeper than that inside it', () => {
    const deep = Z.filter((z) => z < 140).map((z) => SEA - sandAt(BUOYS, z, noise));
    expect(Math.max(...deep)).toBeLessThan(1.1);
    expect(Math.max(...deep)).toBeGreaterThan(0.75);
    // and knee deep a few metres in
    for (const z of [105, 115, 125]) {
      const knee = SEA - sandAt(shoreX(z) - 7, z, noise);
      expect(knee).toBeGreaterThan(0.3);
      expect(knee).toBeLessThan(0.55);
    }
  });

  it('gives way to grass at the back of the beach, and lies open round the stations', () => {
    expect(bareSand(-60, 120, noise)).toBe(1);
    for (const a of Object.values(ANCHORS)) expect(bareSand(a.x, a.z, noise)).toBe(1);
    expect(bareSand(-34, 130, noise)).toBeLessThan(0.3);
  });
});

describe('what stands on the beach', () => {
  it('stands on its ground, on dry sand', () => {
    for (const [x, z] of [...Object.values(ANCHORS), KEEPER, SINGER, CHOIR, FIRE, { x: STAGE.minX, z: STAGE.maxZ }].map((p) => [p.x, p.z])) {
      expect(x).toBeGreaterThan(AREA.minX);
      expect(x).toBeLessThan(AREA.maxX);
      expect(z).toBeGreaterThan(AREA.minZ);
      expect(z).toBeLessThan(AREA.maxZ);
      expect(sandAt(x, z, noise)).toBeGreaterThan(-0.15);
    }
  });

  it('is joined to the dock by the path beside the oceanarium, to the launch pad and to the camp', () => {
    const camp = LAYOUT.halls.find((h) => h.id === 'camp')!.area;
    // down the path, across the beach and along the walk, with nothing closed on the way
    for (let z = 34; z <= 100; z += 0.5) expect(within(-37.7, z), `path at z ${z}`).toBe(true);
    for (let x = -42; x <= camp.minX + 2; x += 0.5) expect(within(x, 113), `walk at x ${x}`).toBe(true);
    const walls = outline();
    for (const [x, z] of [[-37.7, 60], [-37.7, 96], [-36.5, 113], [0, 113], [camp.minX, 113], [0, WALK.minZ]]) expect(walls.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ), `${x}, ${z}`).toBe(false);
  });

  it('is closed by the buoys in the west, the headland in the south and the dunes in the south-east', () => {
    const edge = closed(AREA);
    expect(edge.some((c) => c.side === 'w' && c.at === BUOYS)).toBe(true);
    expect(edge.some((c) => c.side === 's' && c.at === AREA.maxZ)).toBe(true);
    expect(edge.some((c) => c.side === 'e' && c.at === AREA.maxX && c.from >= WALK.maxZ - 0.5)).toBe(true);
  });
});

describe('the wind on the beach', () => {
  it('is the breeze of the station’s own model at the hour of the clock', () => {
    for (let m = 8 * 60; m <= 24 * 60; m += 20) {
      setBreeze(m, 0);
      expect(BREEZE.value).toBeCloseTo(breeze(m), 12);
    }
  });

  it('streams to the land from late morning to early evening, hangs slack around eight, and blows weakly out to sea late at night', () => {
    for (const h of [11, 13, 15, 17, 18]) {
      setBreeze(h * 60, 0);
      expect(BREEZE.value, `${h} h`).toBeGreaterThan(0.6);
    }
    setBreeze(20 * 60, 0);
    expect(Math.abs(BREEZE.value)).toBeLessThan(0.15);
    for (const h of [22, 23]) {
      setBreeze(h * 60, 0);
      expect(BREEZE.value, `${h} h`).toBeLessThan(-0.25);
      expect(BREEZE.value, `${h} h`).toBeGreaterThan(-0.6);
    }
  });

  it('eases over when the clock is set to another hour', () => {
    setBreeze(14 * 60, 0);
    setBreeze(23 * 60, 0.1);
    expect(BREEZE.value).toBeGreaterThan(0.5);
    for (let i = 0; i < 100; i++) setBreeze(23 * 60, 0.1);
    expect(BREEZE.value).toBeCloseTo(breeze(23 * 60), 3);
    BREEZE.value = 0;
  });

  it('finds the campfire burning before its station opens at 7 pm', () => {
    expect(fireAt(15 * 60)).toBe(0);
    expect(fireAt(18 * 60 + 52)).toBe(1);
    expect(fireAt(19 * 60)).toBe(1);
  });
});

describe('what can be seen of the beach', () => {
  it('is not drawn from the campus and the quay, where buildings and banks stand before it', () => {
    for (const [x, z] of [[-41, 29], [-46, 27], [0, 0], [-30, 30], [30, 20]]) expect(inSight({ x, y: 3, z }), `${x}, ${z}`).toBe('none');
  });

  it('shows its end from the boardwalk, and all of it from everywhere near and from above', () => {
    expect(inSight({ x: -37.7, y: 3, z: 60 })).toBe('path');
    for (const [x, y, z] of [[-37.7, 3, 90], [-60, 3, 120], [-20, 3, 112], [60, 3, 100], [-35, 5, 60], [-60, 3, 20], [0, 9, 0]]) expect(inSight({ x, y, z }), `${x}, ${y}, ${z}`).toBe('all');
  });
});

describe('the palms', () => {
  it('leave both stations in full view of whoever comes up to them, from the camera on a phone too', () => {
    for (const [id, a] of Object.entries(ANCHORS))
      for (const [x, z, , lean, by] of PALMS)
        // the foot of the trunk and its top, which leans towards the west
        for (const t of [0, 0.5, 1]) {
          const px = x - Math.cos((lean * Math.PI) / 180) * by * t - a.x;
          const pz = z + Math.sin((lean * Math.PI) / 180) * by * t - a.z;
          const side = px * Math.cos(a.yaw) - pz * Math.sin(a.yaw);
          const ahead = px * Math.sin(a.yaw) + pz * Math.cos(a.yaw);
          if (ahead > 0 && ahead < 14) expect(Math.abs(side), `${id}: palm at ${x}, ${z}`).toBeGreaterThan(3);
        }
  });
});
