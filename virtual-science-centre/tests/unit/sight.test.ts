import { describe, expect, it } from 'vitest';
import { hiddenBehind, insideSolid, opensTo, outOfSight, seenThroughDoors, shutOff, through, type Solid } from '../../src/world/sight';

// a hall like the Body hall: 34 m by 47 m, 10 m to the eaves, one doorway 6 m wide in the south wall
const hall: Solid = { minX: -54, maxX: -20, minZ: -92, maxZ: -45, height: 10, doors: [{ ax: -40, az: -45, bx: -34, bz: -45 }] };
// parts of the museum round it
const fair = { minX: -20, maxX: 72, minZ: -177, maxZ: -107.8, maxY: 26 };
const west = { minX: -113, maxX: -57.6, minZ: -105, maxZ: -32.2, maxY: 9 };
const east = { minX: -16, maxX: 22, minZ: -105, maxZ: -39.2, maxY: 19 };
const south = { minX: -45, maxX: -25, minZ: -20, maxZ: 10, maxY: 8 };

describe('a ray through a box on the map', () => {
  const box = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
  it('enters and leaves', () => {
    expect(through(box, -5, 5, 1, 0)).toEqual([5, 15]);
    expect(through(box, 5, 5, 0, 1)).toEqual([0, 5]);
  });
  it('misses to one side or when the box is behind', () => {
    expect(through(box, -5, 12, 1, 0)).toBeNull();
    expect(through(box, -5, 5, -1, 0)).toBeNull();
  });
});

describe('inside a closed building', () => {
  const back = { x: -30, y: 3, z: -82 };
  it('knows the eye is indoors', () => {
    expect(insideSolid(hall, back)).toBe(true);
    expect(insideSolid(hall, { x: -37, y: 3, z: -40 })).toBe(false);
    expect(insideSolid(hall, { x: -30, y: 14, z: -82 })).toBe(false);
  });
  it('shows what lies beyond the doorway', () => {
    expect(seenThroughDoors(hall, back, south)).toBe(true);
  });
  it('hides what stands to the sides and behind', () => {
    expect(seenThroughDoors(hall, back, west)).toBe(false);
    expect(seenThroughDoors(hall, back, east)).toBe(false);
    expect(seenThroughDoors(hall, back, fair)).toBe(false);
  });
  it('shows a neighbour seen at a glancing angle through the door', () => {
    // from just inside the south wall, east of the door, the line through the door runs west along the concourse
    expect(seenThroughDoors(hall, { x: -22, y: 3, z: -47 }, west)).toBe(true);
    // and from the west side it runs east
    expect(seenThroughDoors(hall, { x: -52, y: 3, z: -47 }, east)).toBe(true);
  });
  it('shows everything in front from the doorway itself', () => {
    const sill = { x: -37, y: 3, z: -45.1 };
    expect(seenThroughDoors(hall, sill, south)).toBe(true);
    expect(seenThroughDoors(hall, sill, fair)).toBe(false);
  });
});

describe('outside a closed building', () => {
  const concourse = { x: -37, y: 3, z: -35.5 };
  it('hides a part that stands wholly behind it and below its roof line', () => {
    expect(hiddenBehind(hall, concourse, fair)).toBe(true);
  });
  it('does not hide what stands beside it', () => {
    expect(hiddenBehind(hall, concourse, west)).toBe(false);
    expect(hiddenBehind(hall, concourse, east)).toBe(false);
  });
  it('does not hide what is in front of it', () => {
    expect(hiddenBehind(hall, { x: -37, y: 3, z: 20 }, south)).toBe(false);
  });
  it('does not hide something tall enough to show over the roof', () => {
    expect(hiddenBehind(hall, concourse, { ...fair, maxY: 60 })).toBe(false);
    // from far back the roof line is low in the view, so the rides show over it
    expect(hiddenBehind(hall, { x: -37, y: 3, z: 30 }, fair)).toBe(false);
  });
  it('a hall with low walls hides a doorway beyond it from the camera behind a student, which hangs just under the line of its roof', () => {
    const low: Solid = { minX: -44, maxX: -26, minZ: 20, maxZ: 36, height: 3.35, doors: [] };
    const behind = { minX: -54, maxX: -48, minZ: 45.9, maxZ: 46.1, maxY: 3 };
    expect(hiddenBehind(low, { x: -24, y: 3.05, z: 18 }, behind)).toBe(true);
    // a student who stands on something, and one who looks over a corner
    expect(hiddenBehind(low, { x: -24, y: 3.3, z: 18 }, behind)).toBe(false);
    expect(hiddenBehind(low, { x: -24, y: 3.05, z: 18 }, { ...behind, maxY: 5 })).toBe(false);
  });
  it('does not hide anything from above the roof', () => {
    expect(hiddenBehind(hall, { ...concourse, y: 12 }, fair)).toBe(false);
  });
  it('does not count on a building with a way through', () => {
    const lab: Solid = { ...hall, doors: [...hall.doors, { ax: -40, az: -92, bx: -34, bz: -92 }] };
    expect(hiddenBehind(lab, concourse, fair)).toBe(false);
  });
});

describe('out of sight', () => {
  it('never lets a part be hidden by its own building', () => {
    const inside = { x: -30, y: 3, z: -82 };
    expect(outOfSight([hall], [hall], inside, west)).toBe(false);
    expect(outOfSight([hall], [], inside, west)).toBe(true);
  });
  it('is false where no building is in the way', () => {
    expect(outOfSight([hall], [], { x: 0, y: 3, z: 0 }, south)).toBe(false);
  });
});

describe('the name that floats over a place', () => {
  const at = (x: number, z: number, y = 3.4) => ({ x, y, z });
  it('is not drawn across a building that the place lies behind, on the ground or half way up', () => {
    expect(shutOff([hall], at(-60, -70, 2), at(-10, -70))).toBe(true);
    expect(shutOff([hall], at(-37, -30, 2), at(-37, -100))).toBe(true);
  });
  it('is drawn beside the building, in front of it and over its roof', () => {
    expect(shutOff([hall], at(-60, -30, 2), at(-10, -36))).toBe(false);
    expect(shutOff([hall], at(-37, -20, 2), at(-37, -40))).toBe(false);
    expect(shutOff([hall], at(-60, -70, 14), at(-10, -70, 16))).toBe(false);
  });
  it('is drawn if it hangs on the building itself, whose own walls then decide', () => {
    expect(shutOff([hall], at(-37, -20, 2), at(-37, -45.2))).toBe(false);
    expect(shutOff([hall], at(-37, -20, 2), at(-37, -60))).toBe(false);
  });
  it('is seen from inside only through a doorway', () => {
    expect(shutOff([hall], at(-37, -60, 2), at(-37, -30))).toBe(false);
    expect(shutOff([hall], at(-37, -60, 2), at(0, -60))).toBe(true);
    expect(shutOff([hall], at(-25, -60, 2), at(-25, -30))).toBe(true);
  });
});

describe('looking in at a doorway from outside', () => {
  const twoDoors: Solid = { ...hall, doors: [...hall.doors, { ax: -20, az: -70, bx: -20, bz: -66 }] };
  it('finds the doorway that opens towards the eye, as far as it can be made out', () => {
    expect(opensTo(hall, { x: -37, y: 3, z: -30 }, 45)).toEqual(hall.doors);
    expect(opensTo(hall, { x: -37, y: 3, z: 5 }, 45)).toEqual([]);
    // measured to the nearest part of the opening, not to its middle
    expect(opensTo(hall, { x: -34, y: 3, z: -0.5 }, 45)).toHaveLength(1);
  });
  it('never through the building: a door in the far wall does not count', () => {
    expect(opensTo(hall, { x: -37, y: 3, z: -100 }, 80)).toEqual([]);
    expect(opensTo(twoDoors, { x: -10, y: 3, z: -68 }, 45)).toEqual([twoDoors.doors[1]]);
  });
  it('and not from inside, where the doorways lead out', () => {
    expect(opensTo(hall, { x: -30, y: 3, z: -82 }, 45)).toEqual([]);
  });
});
