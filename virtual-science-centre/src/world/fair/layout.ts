// Where everything in the Fun fair stands, in metres. Plain numbers only: station data files read the anchors.
//
// The fair is a lawn at the head of the avenue. The roller coaster fills the north of it; its
// platform is on the south side of the track, facing the lawn. The drop tower stands in the south-east. The
// three hands-on stalls are on the lawn between them. The track itself is laid out in rides.model.ts.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'fair')!;
export const NAME: string = PART.name;
/** the level ground this part stands on */
export const AREA: Area = PART.area;
/** the opening at the head of the avenue, in the south side: 7.3 m wide here, of which the avenue's own walls leave the middle 6 m */
export const GAP = { side: 's', from: 22.35, to: 29.65 } as const;
/** where the path arrives, a few steps inside the opening */
export const ENTRANCE = { x: 26, z: -112 };

/** the fence between the lawn and the low stretch of the roller coaster's track runs along this line, east as far as FENCE_END */
export const FENCE_Z = -125.5;
export const FENCE_END = 29;

/** the roller coaster's platform: a deck beside the track, reached by a ramp from the east */
export const PLATFORM = {
  minX: -12,
  maxX: 2,
  /** its edge beside the track, and its edge towards the lawn */
  minZ: -128.1,
  maxZ: FENCE_Z,
  height: 1,
  /** the ramp runs down to the east from the end of the deck */
  rampLength: 6,
  /** the landing at the foot of the ramp, entered from the lawn through a gap in the fence */
  landingMaxX: 11,
  /** where the student stands to get on, and is put down after the ride */
  stand: { x: -6, z: -126.9, yaw: -Math.PI / 2 },
} as const;

/** the drop tower: its centre, the height of its steelwork, and the ring of seats */
export const TOWER_AT = {
  x: 57,
  z: -118.5,
  height: 50,
  /** half the width of the square mast */
  half: 0.8,
  /** the seats are this far from the centre, facing outwards; the student's seat is the one facing south */
  seatRadius: 1.95,
  /** the fence round the tower, with its gate on the south side */
  fence: 5.2,
  /** where the student stands to get on, and is put down after the ride */
  stand: { x: 57, z: -114.6, yaw: 0 },
} as const;

/** the boards that show a ride's figures: in front of the fence beside the ramp, and by the tower's gate */
export const BOARDS = {
  coaster: { x: 5, z: -124.7, yaw: 0 },
  tower: { x: 50.4, z: -115.4, yaw: 0.45 },
} as const;

/** where the man who runs the rides stands: by the ticket kiosk, facing the way in */
export const KEEPER = { x: 31.7, y: 0, z: -115.3, yaw: -1.0 };
export const KIOSK = { x: 34.4, z: -117.2 };

/**
 * Where each exhibit stands, by station id. An exhibit's front faces the way `yaw` says (0 = south, +z) and
 * its ring lies 2.6 m in front unless `ring` says otherwise. The rings of the two tall exhibits are off to one
 * side, so that the student's own character does not stand in the close view of the parts they handle. The
 * sun shines from the south-east, so fronts that face south are lit.
 */
export const ANCHORS: Record<string, Anchor> = {
  /** 1 Drop timer: a 6 m drop rig beside the drop tower, front facing south. */
  'fair-drop-timer': { x: 43.5, y: 0, z: -120.4, yaw: 0, ring: [-4, 2.2] },
  /** 2 Stopping track: a ramp and a 9 m braking track by the kart stall on the west lawn, front facing south. */
  'fair-stopping-track': { x: -3.2, y: 0, z: -121, yaw: 0, ring: [0, 3.6] },
  /** 3 High striker: the strength tester beside the path, front facing south. */
  'fair-high-striker': { x: 16, y: 0, z: -121.2, yaw: 0, ring: [-3.3, 2.6] },
};

/** the challenge post of the Lamp striker mini-game: beside the high striker, on the side of the path */
export const CHALLENGE = { id: 'lamp-striker', x: 21.6, z: -119.6, yaw: 0.5 } as const;
/** the challenge post of the Scream meter: before the fence beside the way to the roller coaster's ramp */
export const SCREAM = { id: 'scream-meter', x: 12.8, z: -124.5, yaw: 0 } as const;
