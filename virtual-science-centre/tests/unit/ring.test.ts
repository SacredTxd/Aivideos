import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { StationRings, ringLook } from '../../src/stations/ring';

const plain = { complete: false, active: false, open: true };

describe('the rings that mark the stations', () => {
  it('a ring fades out with distance and its beam is seen from further off', () => {
    expect(ringLook(plain, { distance: 5, eye: 9 }, 0).ring).toBeCloseTo(0.6 + 0.75 * 0.3, 9);
    expect(ringLook(plain, { distance: 25, eye: 29 }, 0).ring).toBe(0);
    expect(ringLook(plain, { distance: 25, eye: 29 }, 0).beam).toBeCloseTo(0.75, 9);
    expect(ringLook(plain, { distance: 76, eye: 80 }, 0).beam).toBe(0);
  });
  it('the beam goes out as the student or the camera steps into it', () => {
    expect(ringLook(plain, { distance: 0.5, eye: 5 }, 0).beam).toBe(0);
    expect(ringLook(plain, { distance: 5, eye: 0.9 }, 0).beam).toBe(0);
  });
  it('a running station shows nothing, a closed one a dim ring, a finished one its tick', () => {
    expect(ringLook({ ...plain, active: true }, { distance: 1, eye: 5 }, 1)).toEqual({ ring: 0, tick: 0, glow: 0, beam: 0 });
    const closed = ringLook({ ...plain, open: false }, { distance: 5, eye: 9 }, 1);
    expect(closed).toEqual({ ring: 0.22, tick: 0, glow: 0, beam: 0 });
    expect(ringLook({ ...plain, complete: true }, { distance: 5, eye: 9 }, 1).tick).toBeCloseTo(0.95, 9);
    expect(ringLook(plain, { distance: 5, eye: 9 }, 1).tick).toBe(0);
  });
  it('draws only the copies that show, each at its own station', () => {
    const rings = new StationRings([
      { id: 'a', position: [1, 0, 2] },
      { id: 'b', position: [30, 4.2, 2] },
      { id: 'c', position: [200, 0, 2] },
    ]);
    rings.get('b')!.setComplete(true);
    const near = [2, 10, 199];
    rings.update(0, true, (i) => ({ distance: near[i], eye: near[i] + 3 }));
    const part = (n: string): THREE.InstancedMesh => rings.object.getObjectByName(n) as THREE.InstancedMesh;
    expect(['station-glow', 'station-ring', 'station-tick', 'station-beam'].map((n) => part(n).count)).toEqual([2, 2, 1, 2]);
    const m = new THREE.Matrix4();
    part('station-tick').getMatrixAt(0, m);
    expect(new THREE.Vector3().setFromMatrixPosition(m).toArray().map((x) => +x.toFixed(3))).toEqual([30, 4.235, 2]);
    rings.get('a')!.setActive(true);
    rings.update(0, true, (i) => ({ distance: near[i], eye: near[i] + 3 }));
    expect(part('station-ring').count).toBe(1);
    rings.update(0, true, () => ({ distance: Infinity, eye: 1 }));
    expect(part('station-beam').visible).toBe(false);
    rings.dispose();
  });
});
