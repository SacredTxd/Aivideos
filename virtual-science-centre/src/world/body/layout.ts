// Where everything in the Body hall stands, in metres. Plain numbers only: station data files read the anchors.
//
// The hall is one bright gallery north of the concourse, entered through a wide doorway in its south wall.
// Giant organs stand in it as walk-in models: a heart cut open down its front in the middle of the floor,
// a pair of lungs inside a rib cage against the east wall, and a gut to walk through along the west wall.
// At the north end is the genes gallery: a spiral ramp winds up round a giant DNA double helix to a mezzanine.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'body')!;

export const NAME: string = PART.name;
/** the level ground of the part */
export const AREA: Area = PART.area;
/** the opening on the concourse, in the south side of the ground: from x to x */
export const GAP = { side: 's', from: -40.65, to: -33.35 } as const;
/** just inside the opening */
export const ENTRANCE = { x: -37, z: -43.5 };

/** The building: the middle lines of its walls, its height, and the doorway in the south wall. */
export const HALL = {
  minX: -54,
  maxX: -20,
  minZ: -92,
  maxZ: -45,
  height: 10,
  /** thickness of the walls */
  wall: 0.4,
  door: { from: -40, to: -34, height: 4.4 },
} as const;

/**
 * The giant heart. It is drawn as a textbook draws it, seen from the front: the heart's right side is on the
 * visitor's left (the west). `x` is the middle of the septum and `face` the flat cut face, which looks south.
 * Across the face, u = x - HEART.x. The two ventricles stand on the floor; the two atria are above them.
 */
export const HEART = {
  x: -37,
  face: -61,
  /** from the cut face to the back of the heart */
  depth: 5.2,
  /** how far back the chambers are hollowed out */
  hollow: 3.6,
  /** the ventricles' ceiling, and the atria's floor above it (the level of the walkway) */
  ceiling: 2.7,
  upper: 3.1,
  /** the atria's ceiling and the top of the heart */
  atriaTop: 5.2,
  top: 5.95,
  /** each chamber across the face: from u to u */
  rv: [-2.8, -0.3],
  lv: [0.3, 2.2],
  ra: [-2.9, -1.2],
  la: [1.2, 2.75],
  /** the two arteries leave between the atria: from u to u */
  pulmonary: [-0.9, -0.3],
  aorta: [0.3, 0.9],
  /** half the width of the heart at its widest */
  half: 3.4,
} as const;

/** The walkway across the front of the heart at the level of the atria, and the ramp up to its east end. */
export const WALKWAY = {
  minX: -40.4,
  maxX: -32.1,
  minZ: -61,
  maxZ: -59.4,
  y: HEART.upper,
  /** the ramp runs south from the walkway's east end, down to the floor at lowZ */
  rampMinX: -33.7,
  rampMaxX: -32.1,
  rampLowZ: -51.4,
} as const;

/** The lungs in their rib cage, against the east wall and facing west: the middle of the pair. */
export const LUNGS = { x: -23.2, z: -63.5, minX: -26.1, maxX: -20.2, minZ: -67, maxZ: -60 } as const;

/**
 * The gut, a passage to walk through along the west wall, from the lips at its south end. Each point is the
 * middle of the floor, half the width inside and the height inside.
 */
export const GUT = {
  path: [
    { x: -49.8, z: -56.6, w: 2.6, h: 3.4 },
    { x: -50.1, z: -58.2, w: 3.7, h: 4.2 },
    { x: -50.1, z: -60.0, w: 3.7, h: 4.4 },
    { x: -50.0, z: -61.8, w: 3.4, h: 4.0 },
    { x: -49.6, z: -63.4, w: 1.5, h: 3.2 },
    { x: -49.4, z: -65.5, w: 1.15, h: 3.0 },
    { x: -49.4, z: -67.5, w: 1.15, h: 3.0 },
    { x: -49.9, z: -69.3, w: 2.6, h: 3.8 },
    { x: -50.3, z: -71.2, w: 3.0, h: 4.0 },
    { x: -49.8, z: -73.0, w: 2.2, h: 3.6 },
    { x: -48.6, z: -74.6, w: 1.1, h: 2.9 },
    { x: -48.0, z: -76.4, w: 1.05, h: 2.8 },
    { x: -49.6, z: -77.9, w: 1.05, h: 2.8 },
    { x: -51.6, z: -78.8, w: 1.05, h: 2.8 },
    { x: -52.2, z: -80.6, w: 1.05, h: 2.8 },
    { x: -50.8, z: -82.0, w: 1.05, h: 2.8 },
    { x: -48.6, z: -82.2, w: 1.05, h: 2.8 },
    { x: -46.6, z: -81.6, w: 1.1, h: 2.8 },
    { x: -44.9, z: -81.0, w: 1.25, h: 2.9 },
  ],
  /** the parts, by the points they run between: mouth, gullet, stomach, small intestine */
  mouth: [0, 4],
  gullet: [4, 6],
  stomach: [6, 10],
  intestine: [10, 18],
} as const;

/**
 * The genes gallery's spiral ramp. It starts on the floor at the south point of the circle heading east,
 * climbs anticlockwise (seen from above: south, east, north; the right-handed sense of the DNA model) through `climb` degrees to the height of the mezzanine, and then runs
 * level for `level` degrees to its end, just past the north point, where the mezzanine meets it.
 */
export const HELIX = {
  x: -37,
  z: -80.5,
  /** the walking deck lies between these two radii */
  inner: 1.95,
  outer: 3.45,
  climb: 500,
  level: 60,
  rise: 4.2,
  /** the DNA model in the middle: radius of its two strands, the height of one full turn and its top */
  strand: 1.2,
  turn: 2.8,
  top: 8.9,
} as const;

/** The four bases of DNA: the colour each has all over the gallery, and the base each pairs with. */
export type Base = 'A' | 'T' | 'C' | 'G';
export const BASE_COLOURS: Record<Base, number> = { A: 0x2e9e5b, T: 0xd9483b, C: 0x2f7fe0, G: 0xd98f00 };
export const BASE_PAIR: Record<Base, Base> = { A: 'T', T: 'A', C: 'G', G: 'C' };

/** The mezzanine along the north wall. Its floor is at y; the spiral ramp arrives at the middle of its edge. */
export const MEZZANINE = { minX: -53.8, maxX: -20.2, minZ: -91.8, maxZ: -84, y: HELIX.rise } as const;

/**
 * Where each exhibit stands: its origin on the floor and the way its front faces (yaw 0 faces south, towards
 * +z; yaw pi/2 faces east; yaw -pi/2 faces west). The ring is 2.6 m in front. Each has room for an exhibit
 * 3 m wide and about 0.9 m deep behind its origin, and 2.6 m tall unless a note says otherwise.
 */
export const ANCHORS: Record<string, Anchor> = {
  // 1, at the foot of the giant heart, on its right side (the visitor's left); the heart rises behind it to the north-east
  'body-heart': { x: -43.9, y: 0, z: -60.6, yaw: 0 },
  // 2, in front of the rib cage; the lungs rise behind it. Vessels cross overhead from 3.5 m up
  'body-lungs': { x: -27.4, y: 0, z: -63.5, yaw: -Math.PI / 2 },
  // 3, inside the mouth of the gut, against its west side. The arched lining is 3 m high at the back of the exhibit
  'body-enzymes': { x: -52.6, y: 0, z: -60, yaw: Math.PI / 2 },
  // 4, the gym corner, against the west wall south of the gut. The capillaries hang on the wall above, from 4.6 m up
  'body-exercise': { x: -51.8, y: 0, z: -50.5, yaw: Math.PI / 2 },
  // 5, the clinic bay, against the east wall north of the lungs
  'body-dialysis': { x: -22.2, y: 0, z: -74.5, yaw: -Math.PI / 2 },
  // 6, the nerve bay, against the east wall by the door
  'body-reflex': { x: -22.2, y: 0, z: -50.5, yaw: -Math.PI / 2 },
  // 7, on the floor at the foot of the DNA helix, east of the spiral ramp. The ramp's deck passes 0.6 m behind the exhibit, 0.7 m up
  'body-dna': { x: -32.0, y: 0, z: -80.5, yaw: Math.PI / 2 },
  // 8, on the mezzanine, against the north wall
  'body-punnett': { x: -28.5, y: MEZZANINE.y, z: -90.8, yaw: 0 },
};

/** The hall's character, inside the doorway on the west side. */
export const NURSE = { id: 'body-nurse', name: 'Nurse Hui Min', role: 'Nurse educator', x: -41.4, z: -48.2, yaw: 0.95 } as const;

/** The challenge post of the Quick catch mini-game: against the east wall, north of the nerve bay and on the side of its ruler. */
export const CHALLENGE = { id: 'quick-catch', x: -22.9, z: -54, yaw: -Math.PI / 2 } as const;
