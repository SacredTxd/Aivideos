// Where everything in the Deep sea dock stands, in metres. Plain numbers only: station data files read the anchors.
//
// The hall from east to west: the path from the campus runs between two sheds onto the quay (the land ends at
// x = -57), up a short ramp onto the pier, past two bays, to the dive platform. The research submarine stands
// on the platform's cradle with its big window to the open sea. Its cabin is a real room at the height of the
// pier, so the student walks in through the hatch; nothing is loaded and nothing is swapped.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

/** the level ground and water this hall stands on */
export const AREA: Area = LAYOUT.halls[2].area;
/** where the path from the campus arrives */
export const ENTRANCE = { x: -43, z: 1 };

/** height of the pier, the platform and the cabin floor above the quay */
export const DECK = 0.3;
/** the sea's surface (the campus draws the sea) */
export const SEA = -0.9;
/** the quay edge: land to the east, sea to the west */
export const QUAY = -57;

/** the two sheds that line the east edge, either side of the path */
export const SHED_N = { minX: -45.5, maxX: -39.8, minZ: -30.5, maxZ: -5 };
export const SHED_S = { minX: -45.5, maxX: -39.8, minZ: 7, maxZ: 32.5 };
/** the wet lab's veranda runs along the north shed's west wall, out to this x */
export const VERANDA_X = -51.2;

/** the pier from the quay to the dive platform, and its two bays */
export const PIER = { minX: -84, maxX: -56.6, minZ: -2, maxZ: 4 };
/** the ramp from the quay up to the pier: it reaches the pier's height just before the quay's kerb */
export const RAMP = { fromX: -54.4, toX: -56.6 };
export const BAY_N = { minX: -80, maxX: -72, minZ: -8, maxZ: -2 };
export const BAY_S = { minX: -80, maxX: -72, minZ: 4, maxZ: 10 };
/** the dive platform: a deck across the end of the pier and an arm along each side of the submarine */
export const PLATFORM = {
  east: { minX: -86, maxX: -84, minZ: -8, maxZ: 10 },
  north: { minX: -104, maxX: -86, minZ: -8, maxZ: -3.5 },
  south: { minX: -104, maxX: -86, minZ: 5.5, maxZ: 10 },
};

/** the research ship moored along the south quay (scenery; it cannot be boarded) */
export const SHIP = { minX: -67.6, maxX: -58.8, minZ: 11, maxZ: 31 };

/**
 * The submarine. Its hull is an oval tube along x: the bow, with the window, faces west. The cabin is the room
 * inside. Station cameras in the cabin must stay inside it: x -108.7 to -92.3, z -2.2 to 4.2, y below 3.5.
 */
export const SUB = {
  /** axis of the hull */
  z: 1,
  y: 2,
  /** half the hull's width and half its height */
  a: 4.4,
  b: 3,
  bowX: -109.8,
  sternX: -92,
  tailX: -86.2,
};
export const CABIN = { minX: -109, maxX: -92, minZ: -2.5, maxZ: 4.5, floor: DECK, ceiling: 3.7 };
/** the hatch: a doorway in the cabin's south wall, reached by a gangway from the platform's south arm */
export const HATCH = { minX: -96.2, maxX: -94.6, z: 4.5, top: 2.6 };
/** the bow window, in the cabin's west wall */
export const WINDOW = { x: -109, minZ: -1.6, maxZ: 3.6, minY: 1.15, maxY: 3.25 };
/** the dive levers on the cabin's north wall */
export const HELM = { x: -104.2, z: -2.2 };

/** true for a point inside the cabin */
export const inCabin = (x: number, z: number): boolean => x > CABIN.minX && x < CABIN.maxX && z > CABIN.minZ && z < CABIN.maxZ;

/** the hall's character */
export const SCIENTIST = { id: 'ocean-scientist', name: 'Dr Kavitha', role: 'Marine scientist', x: -50.4, z: 5.4, yaw: Math.PI / 2 };

/**
 * The small submarine of the deep dive (mini-sub.ts): the middle of its hull, over the water north of the pier, its
 * bow to the east. It hangs from a davit whose head is `head` above that.
 */
export const MINI_SUB = { x: -60.6, y: 0.55, z: -3.7, head: 3.9 };
/** the sounding winch of Find the seabed, on the pier's south edge, and the glass tank of Hold the depth, at the south end of the platform. Both face north. */
export const SOUNDING: Anchor = { x: -69.4, y: DECK, z: 3.15, yaw: Math.PI };
export const TANK: Anchor = { x: -85.4, y: DECK, z: 9.35, yaw: Math.PI };
/** the challenge posts of the two games, each beside what it is played on (on the deck, at the height DECK) */
export const CHALLENGES = [
  { id: 'find-the-seabed', x: -67.4, z: 3.1, yaw: Math.PI },
  { id: 'hold-the-depth', x: -87.3, z: 9.2, yaw: Math.PI },
] as const;

const WEST = -Math.PI / 2;
const EAST = Math.PI / 2;

/**
 * Where each exhibit stands, by station id. An exhibit's front faces the way its yaw says (0 = south) and its
 * ring lies 2.6 m in front unless `ring` moves it.
 */
export const ANCHORS: Record<string, Anchor> = {
  /* ---- on the pier, its bays and the platform: the sea is right behind each exhibit ---- */
  /** 1. north edge of the pier, 8 m out from the quay. Faces south; the probe goes into the sea to the north. */
  'ocean-depth-gauge': { x: -65, y: DECK, z: -0.9, yaw: 0 },
  /** 4. north bay, at its outer edge. Faces south; open water behind for a tall tank or a hoist. */
  'ocean-divers-air': { x: -76, y: DECK, z: -6.8, yaw: 0 },
  /** 6. south bay, at its outer edge. Faces north; open water behind for a cage on a winch. */
  'ocean-seagrass': { x: -76, y: DECK, z: 8.8, yaw: Math.PI },
  /** 13. west end of the platform's north arm, at the rail. Faces east, so the student looks west, over the open sea. */
  'ocean-detect': { x: -102.9, y: DECK, z: -5.3, yaw: EAST, ring: [0, 2.3] },

  /* ---- the wet lab: under the veranda, backs to the north shed's west wall, 7.5 m apart. All face west. ---- */
  'ocean-warming': { x: -46.8, y: 0, z: -10, yaw: WEST },
  'ocean-coral': { x: -46.8, y: 0, z: -17.5, yaw: WEST },
  'ocean-shells': { x: -46.8, y: 0, z: -25, yaw: WEST },

  /* ---- in the submarine's cabin (floor at DECK) ---- */
  /** 5. at the bow window, north half. Faces east, so the student looks west, out through the window. */
  'ocean-fading-light': { x: -107.9, y: DECK, z: -0.3, yaw: EAST },
  /** 12. at the bow window, south half. Faces east; the vent field lies ahead of the window at 2000 m. */
  'ocean-vent': { x: -107.9, y: DECK, z: 2.3, yaw: EAST },
  /** 3. north wall, amidships. Faces south. */
  'ocean-ballast': { x: -100.6, y: DECK, z: -1.6, yaw: 0, ring: [0, 2.1] },
  /** 2. north wall, aft. Faces south. */
  'ocean-hull': { x: -95, y: DECK, z: -1.6, yaw: 0, ring: [0, 2.1] },
  /** 11. south wall, forward. Faces north. */
  'ocean-sonar': { x: -103.4, y: DECK, z: 3.6, yaw: Math.PI, ring: [0, 2.1] },
  /** 7. south wall, amidships, just forward of the hatch. Faces north. */
  'ocean-food-chain': { x: -98.6, y: DECK, z: 3.6, yaw: Math.PI, ring: [0, 2.1] },
};

/** the stations whose exhibits stand in the cabin: their rigs are given the dive (see dive.ts) */
export const CABIN_STATIONS = ['ocean-hull', 'ocean-ballast', 'ocean-fading-light', 'ocean-food-chain', 'ocean-sonar', 'ocean-vent'];
