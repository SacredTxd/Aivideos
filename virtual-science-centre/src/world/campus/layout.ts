// Where everything on the campus sits, in metres. +x is east, +z is south. Both the grey-box campus and the
// finished one build from these numbers, so quests, stations and tests keep working when the art changes.
export const LAYOUT = {
  /** walkable area; a hedge or wall closes every side */
  bounds: { minX: -38, maxX: 38, minZ: -19, maxZ: 34 },
  /** the player starts on the forecourt a few steps out of the entrance, facing south */
  spawn: { x: 0, z: -11.5, yaw: 0 },
  /** entrance building: the front wall is at z = front, with the doors in the middle */
  building: { x: 0, front: -19, width: 30, depth: 12, height: 9 },
  /** paved forecourt */
  plaza: { minX: -13, maxX: 13, minZ: -19, maxZ: -1 },
  /** centre sign with the campus map */
  totem: { x: 0, z: -7 },
  /** east-west promenade, 4 m wide, joining the two side gateways */
  promenade: { minX: -36, maxX: 36, minZ: -1, maxZ: 3 },
  /** main path south to the launch pad gateway, 4 m wide */
  mainPath: { minX: -2, maxX: 2, minZ: 3, maxZ: 31 },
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
  /** the class leaderboard screen on the forecourt, west of the totem, facing the entrance */
  leaderboard: { x: -3.6, z: -8.2, yaw: Math.PI - 0.45 },
  swing: { x: 23, z: 18 },
  hotBench: { x: 9, z: 9 },
  gateways: [
    { id: 'plane', name: 'Aviation hangar', x: 36.5, z: 1, yaw: -Math.PI / 2 },
    { id: 'rocket', name: 'Launch pad', x: 0, z: 32.5, yaw: Math.PI },
    { id: 'ocean', name: 'Deep sea dock', x: -36.5, z: 1, yaw: Math.PI / 2 },
  ],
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
} as const;

export type GatewayId = (typeof LAYOUT.gateways)[number]['id'];
