// Where everything on the campus sits, in metres. +x is east, +z is south. Both the grey-box campus and the
// finished one build from these numbers, so quests, stations and tests keep working when the art changes.
import type { Anchor } from '../../core/types';

export const LAYOUT = {
  /** the ground of the campus itself. Nothing closes it: the student walks off it on every side, on to the next part (see GROUNDS below) */
  bounds: { minX: -38, maxX: 38, minZ: -32.5, maxZ: 34 },
  /** the player starts at the tram stop on the arrival plaza, facing the main building straight ahead */
  spawn: { x: 58.6, z: 68.4, yaw: Math.PI },
  /** main building: the front wall is at z = front, with the doors in the middle, facing the arrival plaza; a second pair of doors opens at the back on to the court */
  building: { x: 58.6, front: 50.5, width: 30, depth: 12, height: 9 },
  /**
   * The court: the lawn round the main building, part of the campus. A paved walk along its north side takes up the
   * south walk and passes the back doors, and a path down its west side is the way round the building to the plaza.
   */
  court: { minX: 39.2, maxX: 78, minZ: 30.4, maxZ: 50.7 },
  /** the green: open lawn with trees between the hangar, the court and the hotel's garden */
  green: { minX: 78, maxX: 113, minZ: 29.4, maxZ: 47 },
  /** the walk past the main building's back doors, taken on across the green to the dome theatre */
  domeWalk: { minX: 81.6, maxX: 113.6, minZ: 30.4, maxZ: 33.6 },
  courtWalk: { minX: 39.2, maxX: 73.6, minZ: 30.4, maxZ: 33.6 },
  courtStep: { minX: 53.6, maxX: 63.6, minZ: 33.6, maxZ: 38.5 },
  courtPass: { minX: 39.7, maxX: 42.7, minZ: 33.6, maxZ: 66.6 },
  /** the paved square in the middle of the campus */
  plaza: { minX: -13, maxX: 13, minZ: -19, maxZ: -1 },
  /** the broad walk north from the square to the concourse, with an arch over it */
  northWalk: { minX: -6, maxX: 6, minZ: -32.5, maxZ: -19 },
  arch: { x: 0, z: -25.6, span: 16.4 },
  /** centre sign with the campus map */
  totem: { x: 0, z: -7 },
  /** east-west promenade, 4 m wide, running on to the hangar in the east and the dock in the west */
  promenade: { minX: -36, maxX: 36, minZ: -1, maxZ: 3 },
  /** main path south to the launch pad, 4 m wide */
  mainPath: { minX: -2, maxX: 2, minZ: 3, maxZ: 31 },
  /** the way in: from the court of the main building along the campus's south side to the main path */
  southWalk: { minX: 2, maxX: 39.2, minZ: 30.4, maxZ: 33.4 },
  /** herb garden and playground, either side of the main path, with a short link path each at z = 15 */
  garden: { minX: -28, maxX: -5, minZ: 6, maxZ: 24 },
  playground: { minX: 5, maxX: 28, minZ: 6, maxZ: 24 },
  linkZ: 15,
  /** seesaw pivot; the beam runs east-west */
  seesaw: { x: 15, z: 13 },
  /** the seesaw station's camera looks north at the beam from here */
  seesawShot: { position: [15, 2.1, 19.8], target: [15, 0.95, 13], fov: 42 },
  /** the seesaw station's ring, south-west of the beam so the player stands clear of the camera's view */
  seesawRing: { x: 10.4, z: 14.6 },
  /** the challenge post for the Balance rush mini-game, east of the beam and clear of the station camera's view */
  challenge: { id: 'balance-rush', x: 19.8, z: 15.2 },
  /** the challenge post of the run round the campus, on the square between the pool and the promenade */
  dash: { id: 'island-dash', x: -7.4, z: -4.1, yaw: 0.9 },
  /** the class leaderboard screen on the square, west of the totem, facing north */
  leaderboard: { x: -3.6, z: -8.2, yaw: Math.PI - 0.45 },
  /** the swing and the two benches of the hot bench station (the exhibits stand at their anchors below; the plain campus uses these) */
  swing: { x: 23.4, z: 18.6 },
  hotBench: { x: 8.1, z: 8.6 },
  /** the land ends at the quay, a straight line from z = -107 to z = 96, where the beach begins; the sea lies west of it */
  quayX: -57,
  /**
   * The way north. Two paths 4 m wide run from the promenade to the north concourse, one each side of the square and
   * its broad walk. The concourse runs behind the dock and the hangar from the quay to the east end; the avenue leaves
   * it northwards for the fun fair.
   */
  north: {
    paths: [
      { minX: -25.65, maxX: -21.65, minZ: -32.5, maxZ: -1 },
      { minX: 21.65, maxX: 25.65, minZ: -32.5, maxZ: -1 },
    ],
    concourse: { minX: -57, maxX: 113, minZ: -38.5, maxZ: -32.5 },
    avenue: { minX: 23, maxX: 29, minZ: -107, maxZ: -38.5 },
  },
  /**
   * The halls and outdoor parts. x and z are the middle of the opening each is entered by, `gap` metres wide, and
   * `side` is the side of its own ground that the opening is in; yaw faces whoever walks in. `from` is what
   * lies outside the opening: the campus, the north concourse, the avenue, or another part by its id. The opening is where
   * the paved way arrives and the part's name stands. It is not the only way in: every part is open to its neighbours along
   * the whole of the edge they share. `area` is the level ground the part stands on. A part `from` the lawn stands inside the campus itself: a
   * path of its own leads to it from the main path. West of the quay line there is no land: the dock and the mangrove build their own floors.
   */
  halls: [
    { id: 'plane', name: 'Aviation hangar', short: 'Aviation hangar', from: 'campus', side: 'w', gap: 7.3, x: 38.6, z: 1, yaw: -Math.PI / 2, area: { minX: 39.2, maxX: 113, minZ: -31, maxZ: 29.4 } },
    { id: 'rocket', name: 'Launch pad', short: 'Launch pad', from: 'campus', side: 'n', gap: 7.3, x: 0, z: 34.6, yaw: Math.PI, area: { minX: -36, maxX: 36, minZ: 35.2, maxZ: 105 } },
    { id: 'ocean', name: 'Deep sea dock', short: 'Deep sea dock', from: 'campus', side: 'e', gap: 7.3, x: -38.6, z: 1, yaw: Math.PI / 2, area: { minX: -113, maxX: -39.2, minZ: -31, maxZ: 33 } },
    // the first row north of the concourse, west to east
    { id: 'body', name: 'Body hall', short: 'Body hall', from: 'concourse', side: 's', gap: 7.3, x: -37, z: -38.7, yaw: 0, area: { minX: -56, maxX: -18, minZ: -105, maxZ: -39.2 } },
    { id: 'chem', name: 'Chemistry works', short: 'Chemistry works', from: 'concourse', side: 's', gap: 7.3, x: 3, z: -38.7, yaw: 0, area: { minX: -16, maxX: 22, minZ: -105, maxZ: -39.2 } },
    { id: 'light', name: 'Light and sound hall', short: 'Light and sound', from: 'concourse', side: 's', gap: 7.3, x: 49, z: -38.7, yaw: 0, area: { minX: 30, maxX: 68, minZ: -105, maxZ: -39.2 } },
    { id: 'power', name: 'Power station', short: 'Power station', from: 'concourse', side: 's', gap: 7.3, x: 91.5, z: -38.7, yaw: 0, area: { minX: 70, maxX: 113, minZ: -105, maxZ: -39.2 } },
    // at the head of the avenue
    { id: 'fair', name: 'Fun fair', short: 'Fun fair', from: 'avenue', side: 's', gap: 7.3, x: 26, z: -107.4, yaw: 0, area: { minX: -20, maxX: 72, minZ: -177, maxZ: -107.8 } },
    // on the coast, at the west end of the concourse
    { id: 'mangrove', name: 'Mangrove boardwalk and water works', short: 'Mangrove boardwalk', from: 'concourse', side: 'e', gap: 6, x: -57.3, z: -35.5, yaw: Math.PI / 2, area: { minX: -113, maxX: -57.6, minZ: -105, maxZ: -32.2 } },
    // on the campus's south-west lawn, beside the herb garden: the hall at its west end and the exercise court in front of it
    { id: 'tcm', name: 'Chinese medicine hall', short: 'Chinese medicine', from: 'lawn', side: 'e', gap: 2.4, x: -12, z: 25.7, yaw: Math.PI / 2, area: { minX: -37.6, maxX: -12.4, minZ: 24.3, maxZ: 33.8 } },
    // the main building, straight ahead of whoever arrives: from the plaza in at the front, out at the back to the campus
    { id: 'main', name: 'Main building', short: 'Main building', from: 'gate', side: 's', gap: 3.4, x: 58.6, z: 50.1, yaw: 0, area: { minX: 43.6, maxX: 73.6, minZ: 38.5, maxZ: 50.1 } },
    // south of it and east of the launch pad: the plaza where visitors arrive, with the hotel and the camp beside it
    { id: 'gate', name: 'Arrival plaza', short: 'Arrival plaza', from: 'campus', side: 'n', gap: 3, x: 41.2, z: 50.4, yaw: Math.PI, area: { minX: 39.2, maxX: 78, minZ: 50.7, maxZ: 80 } },
    // on the coast south of the dock, entered from its quay
    { id: 'aqua', name: 'Oceanarium', short: 'Oceanarium', from: 'ocean', side: 'n', gap: 6, x: -51.2, z: 33.6, yaw: Math.PI, area: { minX: -92, maxX: -38, minZ: 34.2, maxZ: 96 } },
    { id: 'hotel', name: 'Infinity Hotel', short: 'Infinity Hotel', from: 'gate', side: 'w', gap: 6, x: 78.6, z: 63, yaw: -Math.PI / 2, area: { minX: 79.2, maxX: 113, minZ: 47, maxZ: 80 } },
    { id: 'camp', name: 'Stargazers\' camp', short: 'Stargazers\' camp', from: 'gate', side: 'n', gap: 6, x: 69, z: 80.6, yaw: Math.PI, area: { minX: 39.2, maxX: 113, minZ: 81.2, maxZ: 121 } },
    // east of the hangar: the dome theatre at the end of the walk across the green, and north of it the flying field at the end of the concourse
    { id: 'dome', name: 'Dome theatre', short: 'Dome theatre', from: 'campus', side: 'w', gap: 6, x: 113.3, z: 32, yaw: -Math.PI / 2, area: { minX: 113.6, maxX: 159.6, minZ: 10, maxZ: 54 } },
    { id: 'sky', name: 'Flying field', short: 'Flying field', from: 'concourse', side: 'w', gap: 6, x: 113.3, z: -35.5, yaw: -Math.PI / 2, area: { minX: 113.6, maxX: 169.6, minZ: -66, maxZ: 9.4 } },
    // on the coast south of the oceanarium: sand on the land side, and as far out as one can wade
    { id: 'beach', name: 'Sunset beach', short: 'Beach', from: 'aqua', side: 'n', gap: 2.2, x: -37.7, z: 96.3, yaw: Math.PI, area: { minX: -84, maxX: -36.6, minZ: 96.6, maxZ: 152 } },
  ],
  /** the beach walk: the strip behind the launch pad's south bank, from the stargazers' camp to the beach */
  beachWalk: { minX: -36.6, maxX: 39.2, minZ: 105.6, maxZ: 121 },
  /** the boardwalk that leads down to the beach from the dock's quay, between the oceanarium and the launch pad's west bank */
  beachPath: { minX: -38.9, maxX: -36.5, minZ: 35.2, maxZ: 100.4 },
  /** the path to the Chinese medicine hall's court, along the herb garden's south side */
  courtPath: { minX: -12.4, maxX: -2, minZ: 24.5, maxZ: 26.9 },
  /**
   * Ways through between neighbours that save a walk round: a tunnel through the launch pad's east bank from the way past the
   * main building, a door in the hangar's south wall onto the green, and a footbridge from the mangrove boardwalk's far
   * stretch to the Body hall's garden. Each is the paved strip itself.
   */
  shortcuts: {
    pad: { minX: 26.5, maxX: 39.8, minZ: 51.9, maxZ: 54.9 },
    hangar: { minX: 73.6, maxX: 81.6, minZ: 29.2, maxZ: 33.6 },
    bridge: { minX: -98.5, maxX: -54.4, minZ: -80, maxZ: -77.6 },
  },
  npcs: [
    { id: 'guide', name: 'Kai', role: 'Centre guide', x: 2.8, z: -8.2, yaw: -0.5 },
    { id: 'gardener', name: 'Mr Rahim', role: 'Gardener', x: -12.5, z: 10.5, yaw: 0.9 },
  ],
  /** herb beds for the herb hunt; ids match the quest data */
  herbs: [
    { id: 'pandan', name: 'Pandan', x: -22, z: 10 },
    { id: 'butterfly-pea', name: 'Butterfly pea', x: -25, z: 18 },
    { id: 'lemongrass', name: 'Lemongrass', x: -17, z: 21 },
    { id: 'mint', name: 'Mint', x: -10, z: 19 },
    { id: 'laksa-leaf', name: 'Laksa leaf', x: -17.5, z: 14 },
  ],
  /** the nine pots of kitchen herbs on their bench along the garden's south side, for the second herb hunt */
  kitchen: [
    { id: 'chilli', name: 'Chilli', x: -15.0, z: 22.35 },
    { id: 'basil', name: 'Basil', x: -14.28, z: 22.35 },
    { id: 'curry-leaf', name: 'Curry leaf', x: -13.56, z: 22.35 },
    { id: 'coriander', name: 'Coriander', x: -12.84, z: 22.35 },
    { id: 'thai-basil', name: 'Thai basil', x: -12.12, z: 22.35 },
    { id: 'ginger', name: 'Ginger', x: -11.4, z: 22.35 },
    { id: 'spring-onion', name: 'Spring onion', x: -10.68, z: 22.35 },
    { id: 'turmeric', name: 'Turmeric', x: -9.96, z: 22.35 },
    { id: 'rosemary', name: 'Rosemary', x: -9.24, z: 22.35 },
  ],
  /** the stand with the herb book, between the lemongrass and that bench: with a yaw of 0 it would face north */
  herbBook: { x: -15.3, z: 20.9, yaw: -1.1 },
} as const;

/** a piece of level ground, in metres */
export interface Ground {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
/**
 * Everything the student may walk on, laid side by side: the campus, the court, the green, the concourse, the avenue, the beach walk
 * and the ground of every part. The student walks freely from each to the next. Only the outer edge of all of it together is closed (see
 * `src/world/edges.ts`).
 */
export const GROUNDS: Ground[] = [LAYOUT.bounds, LAYOUT.court, LAYOUT.green, LAYOUT.north.concourse, LAYOUT.north.avenue, LAYOUT.beachWalk, ...LAYOUT.halls.map((h) => h.area)];

/**
 * Where each outdoor exhibit stands, by station id (the seesaw is older than this list and has its own
 * entries above). A station's ring position is `ringOf(CAMPUS_ANCHORS[id])`.
 */
export const CAMPUS_ANCHORS: Record<string, Anchor> = {
  /** the hand generator on the east side of the square, its handle towards the middle (the pool is on the west side) */
  'campus-generator': { x: 6.8, y: 0, z: -12.6, yaw: -Math.PI / 2 },
  /** playground */
  'campus-swing': { x: 23.4, y: 0, z: 18.6, yaw: -Math.PI / 2, ring: [-3.5, 0.3] },
  'campus-hot-bench': { x: 8.1, y: 0, z: 8.6, yaw: 0, ring: [2.9, 1.3] },
  /** herb garden and pond */
  'campus-butterfly-pea': { x: -9.6, y: 0, z: 10.6, yaw: 0 },
  'campus-pandan': { x: -19.9, y: 0, z: 7.4, yaw: 0, ring: [0.9, 2.3] },
  'campus-pond': { x: -22.9, y: 0, z: 15.2, yaw: 0 },
};
