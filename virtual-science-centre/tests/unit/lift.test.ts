// The gates of the launch pad's lift: they hold back whoever steps into the empty shaft or off the end of the arm, and
// nobody anywhere else in the museum.
import { describe, expect, it } from 'vitest';
import { TUNNEL_LENGTH, tunnelAt } from '../../src/world/aqua/tunnel.model';
import { WHALE } from '../../src/world/aqua/layout';
import { GANTRY, ROCKET } from '../../src/world/rocket/layout';
import { HIGH, LOW, SHAFT, heldAt } from '../../src/world/rocket/lift.model';

const [cx, cz] = [GANTRY.lift.x, GANTRY.lift.z];
const CARS = [
  { y: LOW, moving: false },
  { y: HIGH, moving: false },
  { y: 17, moving: true },
];

describe('the gates of the launch pad\'s lift', () => {
  it('keep a student out of the shaft at both landings while the car is away or moving', () => {
    for (const y of [0, 0.8, HIGH]) {
      const back = heldAt({ x: cx, y, z: cz }, { y: y < 3 ? HIGH : LOW, moving: false }, true);
      expect(back, `at ${y} m`).not.toBeNull();
      expect(back!).toBeGreaterThan(SHAFT.maxX);
      expect(back!).toBeLessThan(GANTRY.maxX);
      expect(heldAt({ x: cx, y, z: cz }, { y, moving: true }, true)).not.toBeNull();
      // and what they are put back to is outside: the rule does not hold them again
      expect(heldAt({ x: back!, y, z: cz }, { y: y < 3 ? HIGH : LOW, moving: false }, true)).toBeNull();
    }
  });

  it('let the student stand in the car when it is there', () => {
    expect(heldAt({ x: cx, y: 0, z: cz }, { y: LOW, moving: false }, true)).toBeNull();
    expect(heldAt({ x: cx, y: HIGH, z: cz }, { y: HIGH, moving: false }, true)).toBeNull();
  });

  it('let them jump in the standing car, at both landings', () => {
    // a jump takes the feet 0.81 m up
    for (const y of [LOW, HIGH]) for (let up = 0; up <= 0.85; up += 0.05) expect(heldAt({ x: cx, y: y + up, z: cz }, { y, moving: false }, true), `${up.toFixed(2)} m over the floor at ${y} m`).toBeNull();
  });

  it('stop the student at the end of the arm only while the rocket is away', () => {
    const end = { x: GANTRY.arm.maxX - 0.3, y: HIGH, z: ROCKET.z };
    expect(heldAt(end, CARS[1], true)).toBeNull();
    expect(heldAt(end, CARS[1], false)).toBeCloseTo(GANTRY.arm.maxX - 0.6);
  });

  it('hold nobody in the whale tunnel or the whale hall, which run lower than the ground on the same line', () => {
    for (const car of CARS)
      for (const home of [true, false]) {
        for (let s = 0; s <= TUNNEL_LENGTH; s += 0.25) {
          const p = tunnelAt(s);
          for (const off of [-1.7, 0, 1.7]) expect(heldAt({ x: p.x - p.dz * off, y: p.y, z: p.z + p.dx * off }, car, home), `${s} m down the tunnel`).toBeNull();
        }
        for (let z = WHALE.minZ; z <= WHALE.maxZ; z++) expect(heldAt({ x: (WHALE.minX + WHALE.maxX) / 2, y: WHALE.floor, z }, car, home)).toBeNull();
      }
  });

  it('hold nobody anywhere else in the museum, on the ground, below it or in the air', () => {
    const tower = (x: number, z: number): boolean => x > GANTRY.minX - 1 && x < GANTRY.arm.maxX + 2 && z > GANTRY.minZ - 1 && z < GANTRY.maxZ + 1;
    for (const car of CARS)
      for (const home of [true, false])
        for (let x = -110; x <= 170; x += 2)
          for (let z = 60; z <= 100; z += 1)
            for (const y of [-6, -3, -0.7, 0, 2, 7.5, 34.5, HIGH, 60]) if (!tower(x, z)) expect(heldAt({ x, y, z }, car, home)).toBeNull();
  });
});
