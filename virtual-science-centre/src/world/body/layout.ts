// Where everything in the Body hall stands, in metres. Plain numbers only: station data files read the anchors.
//
// The hall is a giant child to walk into, who lies reading on the ground north of the concourse. The passages and
// chambers inside are in rooms.ts, and the shape of the body too.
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

/** The four bases of DNA: the colour each has all over the gallery, and the base each pairs with. */
export type Base = 'A' | 'T' | 'C' | 'G';
export const BASE_COLOURS: Record<Base, number> = { A: 0x2e9e5b, T: 0xd9483b, C: 0x2f7fe0, G: 0xd98f00 };
export const BASE_PAIR: Record<Base, Base> = { A: 'T', T: 'A', C: 'G', G: 'C' };

/* ------------------------------------------------------------------------------------------------------------
 * THE GIANT BODY (version 3). A child lies on their front, head to the south, reading: chin on the ground, mouth
 * wide open at ground level. Lying like that with the head to the south, the body's LEFT side is to the EAST.
 * Way 1 goes in at the mouth and forks in the throat; way 2 goes in at a round door in the east flank, to the heart.
 *
 * Everything in the body is measured from its middle line: `east(b)` is the x of a place b metres to the body's
 * left (east), and `north(v)` the z of a place v metres north of z = 0 (so v grows from the head to the feet).
 * Two floors: 0, and UPPER for the oesophagus (from the chest on), the stomach and the first loop of the small intestine,
 * which pass behind (in this pose: above) the left bronchus and the transverse colon, as they do in a real body.
 * ------------------------------------------------------------------------------------------------------------ */

/** x of the body's middle line */
export const MIDDLE = -39;
export const east = (b: number): number => MIDDLE + b;
export const north = (v: number): number => -v;
/** height of the upper floor */
export const UPPER = 2.8;
/** height of the landing half way down the small intestine */
export const LANDING = 1.5;

/** a place given by b and v, for the lists below */
const at = (b: number, v: number, yaw: number, y = 0) => ({ x: +east(b).toFixed(3), y, z: north(v), yaw });
const FACES = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 } as const;

/**
 * Where each exhibit stands: its origin on the floor and the way its front faces (yaw 0 faces south, towards
 * +z; yaw pi/2 faces east; yaw -pi/2 faces west). The ring is 2.6 m in front. Each has room for an exhibit
 * 3 m wide, 1.2 m deep behind its origin and 3 m clear in front of it, with nothing overhead below 2.6 m.
 */
export const ANCHORS: Record<string, Anchor> = {
  // 1, in the right ventricle of the heart hall, with its back to the ventricle's far (north) wall
  'body-heart': at(3.15, 79.0, FACES.south),
  // 2, in the left lung, against its outer (east) wall
  'body-lungs': at(10.4, 64.4, FACES.west),
  // 3, in the duodenum, the first part of the small intestine, on the upper floor; the liver rises behind it and the pancreas lies beside it
  'body-enzymes': at(-5.5, 84.1, FACES.east, UPPER),
  // 4, outside, at the muscles of the left upper arm (the machine is cranked by hand)
  'body-exercise': at(15.2, 52.5, FACES.east),
  // 5, outside at the left side of the waist, by the window that shows the kidney
  'body-dialysis': at(14.1, 84.2, FACES.east),
  // 6, outside at the right knee
  'body-reflex': at(-10.0, 100.75, FACES.west),
  // 7 and 8, on the east side beside the cell nucleus with the giant DNA helix, in the north-east corner of the garden
  'body-dna': at(18.9, 93.6, FACES.west),
  'body-punnett': at(18.9, 89.6, FACES.west),
  // 9, on the landing of the small intestine, 1.5 m up, with its back to the landing's east wall
  'body-villi': at(6.75, 92.3, FACES.west, LANDING),
  // 10, in the upper lobe of the right lung, against its outer (west) wall, among the alveoli
  'body-air-sacs': at(-10.4, 62.0, FACES.east),
  // 11, outside beside the face, under the left eye, on the plaza before the mouth
  'body-eye': at(8.3, 47.6, FACES.south),
  // 12, 13 and 14, the benches of the dental corner: on the lawn behind the clinic's screen, between the head and the right arm
  'body-fluoride': { ...at(-9.95, 51.0, 1.2), ring: [0, 1.9] },
  'body-whitening': { ...at(-8.2, 56.1, FACES.south), ring: [0, 2.0] },
  'body-floss': { ...at(-6.5, 52.7, -1.05), ring: [0, 1.9] },
};
/** the benches of the dental corner are 1.6 m wide, and the student stands nearer to them than to the other exhibits */
export const BENCHES = ['body-fluoride', 'body-whitening', 'body-floss'] as const;
/** the paving of that corner, from the way through the clinic's screen to the last bench, and its lamp */
export const DENTAL_CORNER = { b0: -9.0, b1: -6.6, v0: 48.45, v1: 55.4, lamp: { b: -10.0, v: 53.6 } } as const;

/**
 * The red blood cell coaster, in the left ventricle. `platform`: the middle of the boarding platform's floor, facing
 * the car. `car`: the parked car's origin on the rails (its +z looks along the track, into the tunnel).
 * `tunnel`: where the rails enter the opaque mouth of the aorta, and the way they run there. The rails go on 3 m
 * into the dark beyond it, straight on.
 */
export const COASTER = {
  platform: at(7.7, 77.6, FACES.east),
  car: at(10.2, 77.3, FACES.north, 0.3),
  tunnel: at(10.2, 80.0, FACES.north, 0.3),
} as const;

/** The hand pump of the coaster, on the platform beside the fence, and the challenge post of the ride. */
export const PUMP = { x: east(8.3), z: north(78.9) } as const;
export const RIDE_POST = { id: 'blood-run', x: east(6.8), z: north(78.75), yaw: 0.5 } as const;
/** The challenge post of Keep the beat, in the left atrium, where the whole heart is seen. */
export const BEAT_POST = { id: 'keep-the-beat', x: east(9.5), z: north(73.55), yaw: 0 } as const;

/**
 * The digestive coaster, on the plaza at the other corner of the mouth, clear of the way in over the tongue: the car
 * (its +z looks to the middle of the mouth), where the student stands before and after, and the challenge post.
 */
export const GUT_CAR = { x: east(-4.35), z: north(43.35), yaw: 2.12 } as const;
export const GUT_STAND = { x: east(-4.45), z: north(41.95), yaw: Math.PI } as const;
export const GUT_POST = { id: 'digestive-defender', x: east(-3.15), z: north(42.4), yaw: 0 } as const;

/**
 * The dental clinic, between the mouth and the right hand: a tiled floor with the dentist's chair in the middle, a
 * stand for each of the six jobs, and the challenge post of the clinic hours. `CLINIC_STAND` is where the student
 * stands while the close-up is on.
 */
export const CLINIC = { b0: -9.75, b1: -5.05, v0: 44.1, v1: 48.45, top: 0.05 } as const;
/** the low screen behind it, with the name over it: the middle of the sign is `sign` metres up. Between its two panels a way leads through to the benches */
export const CLINIC_SCREEN = { b0: -9.5, b1: -5.3, v: 48.36, high: 1.1, sign: 3.05 } as const;
export const CLINIC_CHAIR = at(-7.4, 46.25, 0.12, CLINIC.top);
export const CLINIC_STAND = at(-6.35, 46.2, -2.33, CLINIC.top);
export const CLINIC_POST = { id: 'dental-clinic', x: east(-9.15), z: north(43.6), yaw: 0.1 } as const;
export const DENTIST = { id: 'body-dentist', name: 'Dr Amira', role: 'Dentist', x: east(-6.35), y: CLINIC.top, z: north(47.97), yaw: -0.25 } as const;
/** the stands, each with the job that it opens; they face the chair and a little the plaza */
export const CLINIC_ROWS: readonly number[] = [44.65, 46.2, 47.75];
export const CLINIC_JOBS = [
  { job: 'check', ...at(-9.3, CLINIC_ROWS[2], 1.0, CLINIC.top) },
  { job: 'scale', ...at(-9.3, CLINIC_ROWS[1], 1.0, CLINIC.top) },
  { job: 'deep', ...at(-9.3, CLINIC_ROWS[0], 1.0, CLINIC.top) },
  { job: 'fill', ...at(-5.5, CLINIC_ROWS[2], -1.0, CLINIC.top) },
  { job: 'seal', ...at(-5.5, CLINIC_ROWS[1], -1.0, CLINIC.top) },
  { job: 'crown', ...at(-5.5, CLINIC_ROWS[0], -1.0, CLINIC.top) },
] as const;

/** The hall's character, on the plaza at the corner of the mouth. */
export const NURSE = { id: 'body-nurse', name: 'Nurse Hui Min', role: 'Nurse educator', x: east(4.1), z: north(43.6), yaw: -0.35 } as const;

/** The challenge post of the Quick catch mini-game: by the path, next to the reflex station with its ruler. */
export const CHALLENGE = { id: 'quick-catch', x: east(-12.3), z: north(98.3), yaw: -Math.PI / 2 } as const;

/**
 * The cell nucleus beside the body: the genes gallery. A spiral ramp starts at the south point of the circle and
 * climbs anticlockwise (seen from above) round a model of DNA, through `climb` degrees, then runs level for `level`
 * degrees to a look-out. The turn of the model to its width is as in DNA: 3.4 nm to a turn, 2 nm across.
 */
export const NUCLEUS = {
  x: east(16.9),
  z: north(100.9),
  inner: 1.4,
  outer: 3.8,
  climb: 400,
  level: 50,
  rise: 3.6,
  strand: 0.95,
  turn: 3.2,
  top: 6.4,
  /** the envelope: its radius, the height of its wall, and its opening in degrees of the ramp's circle */
  envelope: 4.05,
  wall: 1.0,
  open: [-50, 0],
} as const;
