// Where everything in the main building stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'main')!;
const { x, front, width, depth, height } = LAYOUT.building;
export const NAME = SITE.name;
/** the ground inside its walls */
export const AREA: Area = SITE.area;
/** where a student has just come in from the arrival plaza */
export const ENTRANCE = { x, z: front - 2.3 };

/** the line through both doorways and the pendulum */
export const MID = x;
/** the outer faces of the building */
export const OUTER = { minX: x - width / 2, maxX: x + width / 2, minZ: front - depth, maxZ: front, height } as const;
/** the inner faces of its walls, and the ceiling */
export const WALL = 0.3;
export const INNER = { minX: OUTER.minX + WALL, maxX: OUTER.maxX - WALL, minZ: OUTER.minZ + WALL, maxZ: OUTER.maxZ - WALL, ceiling: 7.9 } as const;
/** the wall of glass in the middle of the front, a little behind the stone wings */
export const GLASS = { from: x - 8.5, to: x + 8.5, z: front - 0.25, top: 7.4 } as const;
/** both doorways: the front one in the wall of glass, the back one straight behind it, so the way through is a straight line */
export const DOOR = { from: x - 2.55, to: x + 2.55, height: 3.3 } as const;
/** the glass dome over the middle of the hall */
export const DOME = { x, z: front - 6, radius: 4.5, drum: 0.8, rise: 3.5 } as const;

/** Where each exhibit stands, by station id. The pendulum hangs under the dome and swings north and south, so the way through passes on either side of it. */
export const ANCHORS: Record<string, Anchor> = {
  'main-pendulum': { x, y: 0, z: front - 6, yaw: Math.PI / 2, ring: [0, 3.4] },
};

/** the information desk, and the member of staff behind it */
export const DESK = { x: x + 7.6, z: front - 2.3, yaw: -1.05, radius: 1.35 } as const;
export const HOST = { id: 'main-host', name: 'Ms Devi', role: 'Information desk', x: x + 7.85, z: front - 2.15, yaw: -1.05 } as const;

/** the west wall: the student's own medals on hooks, and their stamps by part of the museum */
export const MEDALS = { x: INNER.minX, z: front - 8.5, width: 5.7, height: 3.25, y: 2.3 } as const;
export const STAMPS = { x: INNER.minX, z: front - 3.2, width: 3.9, height: 3.25, y: 2.3 } as const;
/** the lit sign over both of them, with its row of theatre bulbs: as low as the boards let it, so that it is in the picture when they are */
export const SIGN = { x: INNER.minX, z: front - 6.15, width: 10.2, height: 2.7, y: 5.5 } as const;
/** the changing mirror on the north wall of the west wing */
export const MIRROR = { x: x - 12.1, z: INNER.minZ, width: 1.5, height: 2.45 } as const;
/** the lit directory on the east wall, and the model of the museum on its table before it */
export const DIRECTORY = { x: INNER.maxX, z: front - 6.4, width: 6.6, height: 3.4, y: 2.75 } as const;
export const MODEL = { x: x + 11.75, z: front - 7.2, width: 2.1, length: 2.6, top: 0.78 } as const;
/** the leaderboard screen, on the inside of the front wall in the east wing */
export const BOARDS = { x: x + 12.85, z: INNER.maxZ, width: 2.5, height: 1.5, y: 2.05 } as const;
/** the portraits on the north wall, three either side of the way out to the grounds */
export const PORTRAITS = { xs: [x - 8.6, x - 6.55, x - 4.5, x + 4.5, x + 6.55, x + 8.6], z: INNER.minZ } as const;
/** the benches that face the pendulum from the west */
export const BENCHES = [
  { x: x - 6.9, z: front - 8.2, yaw: Math.PI / 2 },
  { x: x - 6.9, z: front - 3.8, yaw: Math.PI / 2 },
] as const;
