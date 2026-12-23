import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARROW, ForceArrow } from '../../src/stations/arrows';

describe('a force arrow', () => {
  it('is not shown until it has been given a place and a length', () => {
    const a = new ForceArrow(ARROW.push);
    expect(a.object.visible).toBe(false);
    a.set(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0), 0.4);
    expect(a.object.visible).toBe(true);
    a.set(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 0);
    expect(a.object.visible).toBe(false);
  });
});
