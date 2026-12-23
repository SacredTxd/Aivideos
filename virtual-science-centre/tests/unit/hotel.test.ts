import { describe, expect, it } from 'vitest';
import { RING_AHEAD, ringOf } from '../../src/core/anchor';
import { ANCHORS, AREA, BED, DESK, ENTRANCE, FRONT, GAP, HOTEL, LOBBY, MANAGER, ROOMS, STAIR, WINDOWS } from '../../src/world/hotel/layout';
import { between } from '../../src/world/hotel/parts';

interface Room {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
const inRoom = (r: Room, x: number, z: number, margin = 0) => x >= r.minX + margin && x <= r.maxX - margin && z >= r.minZ + margin && z <= r.maxZ - margin;
const rooms: Record<string, Room> = { lobby: LOBBY, guest: ROOMS.guest, lounge: ROOMS.lounge, service: ROOMS.service, mattress: ROOMS.mattress };

describe('the Infinity Hotel: the plan', () => {
  it('keeps the hotel on its ground, behind the court', () => {
    expect(HOTEL.maxX + HOTEL.wall).toBeLessThanOrEqual(AREA.maxX);
    expect(HOTEL.minZ - HOTEL.wall).toBeGreaterThanOrEqual(AREA.minZ);
    expect(HOTEL.maxZ + HOTEL.wall).toBeLessThanOrEqual(AREA.maxZ);
    expect(FRONT.arcade).toBeLessThan(FRONT.face);
    expect(ENTRANCE.z).toBeGreaterThan(GAP.from);
    expect(ENTRANCE.z).toBeLessThan(GAP.to);
  });

  it('has rooms that do not overlap', () => {
    const list = Object.entries(rooms);
    for (const [a, p] of list)
      for (const [b, q] of list) {
        if (a >= b) continue;
        const over = p.minX < q.maxX && q.minX < p.maxX && p.minZ < q.maxZ && q.minZ < p.maxZ;
        expect(over, `${a} and ${b}`).toBe(false);
      }
  });

  it('puts every station and its ring in the right room', () => {
    const where: Record<string, Room> = { 'hotel-tv': ROOMS.lounge, 'hotel-fridge': ROOMS.service, 'hotel-washing-machine': ROOMS.service, 'hotel-bed': ROOMS.mattress, 'hotel-hilbert': LOBBY };
    for (const [id, a] of Object.entries(ANCHORS)) {
      const [x, , z] = ringOf(a);
      expect(inRoom(where[id], x, z, 0.5), id).toBe(true);
      expect(Math.hypot(x - a.x, z - a.z)).toBeCloseTo(RING_AHEAD, 3);
    }
  });

  it('wakes the student beside the bed, in their own room and clear of it', () => {
    const { x, z } = BED.wake;
    expect(inRoom(ROOMS.guest, x, z, 0.5)).toBe(true);
    expect(Math.abs(x - BED.x) > BED.l / 2 + 0.4 || Math.abs(z - BED.z) > BED.w / 2 + 0.4).toBe(true);
    expect(inRoom(ROOMS.guest, BED.x, BED.z, 0.5)).toBe(true);
  });

  it('keeps the night manager behind the desk, and the desk clear of the stairs', () => {
    expect(inRoom(LOBBY, MANAGER.x, MANAGER.z, 0.3)).toBe(true);
    expect(MANAGER.z - DESK.z).toBeGreaterThan(DESK.d / 2 + 0.3);
    expect(DESK.z - DESK.d / 2 - (STAIR.z + STAIR.r)).toBeGreaterThan(2);
  });

  it('has its windows between the outer walls and beside the door', () => {
    for (const w of WINDOWS) {
      expect(w.from).toBeGreaterThan(HOTEL.minZ);
      expect(w.to).toBeLessThan(HOTEL.maxZ);
      expect(w.to < HOTEL.door.from || w.from > HOTEL.door.to).toBe(true);
    }
  });

  it('leaves out the openings from a run of wall', () => {
    expect(between(0, 10, [{ from: 6, to: 7 }, { from: 2, to: 3 }])).toEqual([[0, 2], [3, 6], [7, 10]]);
    expect(between(0, 4, [])).toEqual([[0, 4]]);
  });
});
