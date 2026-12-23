import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { coarse } from '../../src/world/coarse';

const painted = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.4), 3));
  return g;
};

describe('a coarser copy for far off', () => {
  it('has far fewer triangles, stands in the same place and keeps its colour', () => {
    const ball = painted(new THREE.SphereGeometry(4, 64, 48));
    const far = coarse(ball, 0.8);
    expect(far.index!.count).toBeLessThan(ball.index!.count / 4);
    expect(far.index!.count).toBeGreaterThan(300);
    far.computeBoundingBox();
    expect(far.boundingBox!.max.y).toBeGreaterThan(3.7);
    expect(far.boundingBox!.max.y).toBeLessThanOrEqual(4.001);
    for (const v of far.attributes.color.array) expect(v).toBeCloseTo(0.4, 5);
  });
  it('faces the same way: the triangles still turn outwards and the normals are one unit long', () => {
    const far = coarse(painted(new THREE.SphereGeometry(4, 64, 48)), 0.8);
    const [a, b, c, n] = [0, 1, 2, 3].map(() => new THREE.Vector3());
    let out = 0;
    const p = far.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < far.index!.count; i += 3) {
      a.fromBufferAttribute(p, far.index!.getX(i));
      b.fromBufferAttribute(p, far.index!.getX(i + 1));
      c.fromBufferAttribute(p, far.index!.getX(i + 2));
      n.crossVectors(b.clone().sub(a), c.clone().sub(a));
      if (n.dot(a) > 0) out++;
    }
    expect(out / (far.index!.count / 3)).toBeGreaterThan(0.99);
    for (let i = 0; i < far.attributes.normal.count; i++) expect(n.fromBufferAttribute(far.attributes.normal as THREE.BufferAttribute, i).length()).toBeCloseTo(1, 5);
  });
  it('does not close up a thin wall', () => {
    const wall = painted(new THREE.BoxGeometry(6, 4, 0.1, 12, 8, 1));
    const far = coarse(wall, 0.9);
    const n = far.attributes.normal;
    const facing = Array.from({ length: n.count }, (_, i) => Math.round(n.getZ(i)));
    expect(facing).toContain(1);
    expect(facing).toContain(-1);
  });
});
