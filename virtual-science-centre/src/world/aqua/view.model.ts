// Which room a point is in, and whether the front door can be seen from there: plain geometry, tested on its own.
import { GALLERY, HALL, LIFE, LOBBY, MOUTH, REEF, WHALE } from './layout';
import { SPRING, nearestOnTunnel, tunnelAt } from './tunnel.model';
import { TUNNEL } from './layout';

export type Room = 'outside' | 'lobby' | 'gallery' | 'life' | 'night' | 'tunnel' | 'whale';

/** The room at a point: anything within the hall's walls counts as one, so that a camera squeezed into a corner has one too, and one that hangs in the front door's opening is in the lobby. */
export function roomAt(x: number, y: number, z: number): Room {
  if (y < -0.4 && x < WHALE.maxX && x > WHALE.minX - 1) return 'whale';
  if (x < HALL.minX || x > HALL.maxX || z < HALL.minZ || z > HALL.maxZ) return y < -0.4 && x < -57 ? 'tunnel' : 'outside';
  if (y > HALL.eaves) return 'outside';
  if (x < LOBBY.minX) return 'tunnel';
  if (z < MOUTH.z) return 'lobby';
  if (x < REEF.minX - 0.05) return 'gallery';
  if (z < LIFE.maxZ + 0.2) return 'life';
  return 'night';
}

/**
 * From this place indoors, can any of the front door be seen? The walls are opaque; through the reef tank's glass one
 * looks along 18 m of water, which is taken to hide it, except from close by its end window in the lobby.
 */
export function doorInSight(x: number, z: number): boolean {
  if (z < MOUTH.z) return true;
  const D = HALL.door;
  if (x < LOBBY.minX) return false;
  if (x < REEF.minX) {
    // out of the gallery only through its mouth: the line to the nearer door post must pass west of the wing wall
    const at = (tx: number): number => x + ((tx - x) * (z - MOUTH.z)) / (z - HALL.minZ);
    return at(D.from) < MOUTH.to + 0.3;
  }
  if (z < LIFE.maxZ && x > LIFE.minX) {
    // out of the life-support room through the staff door
    const at = (tx: number): number => x + ((tx - x) * (z - MOUTH.z)) / (z - HALL.minZ);
    return at(D.to) > -45.9 && at(D.from) < -43.1;
  }
  return false;
}

/** From this place outdoors, north of the front wall, can the reef tank's end window be seen through the front door? A metre of slack on both. */
export function tankThroughDoor(x: number, z: number): boolean {
  if (z > HALL.minZ - 0.5) return true;
  const at = (doorX: number): number => x + ((doorX - x) * (REEF.minZ - z)) / (HALL.minZ - z);
  return at(HALL.door.from - 1) < REEF.maxX + 1 && at(HALL.door.to + 1) > REEF.minX - 1;
}

/** Is the point inside the tunnel's glass? */
export function inTunnel(x: number, y: number, z: number): boolean {
  const { s, off } = nearestOnTunnel(x, z);
  const f = tunnelAt(s).y;
  if (off > TUNNEL.half) return false;
  return y > f - 0.3 && (y < f + SPRING || Math.hypot(off, y - f - SPRING) < TUNNEL.half);
}

export const inGallery = (x: number, z: number): boolean => x > GALLERY.minX && x < GALLERY.maxX && z > GALLERY.minZ && z < GALLERY.maxZ;
