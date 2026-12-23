import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Lid } from '../../src/world/lid';
import { HALL } from '../../src/world/tcm/layout';
import { underRoof } from '../../src/world/tcm/roof';

const midZ = (HALL.minZ + HALL.maxZ) / 2;
const at = (x: number, y = 0, z = midZ) => ({ x, y, z });
/** the follow camera, behind a student who walks in facing west */
const behind = (x: number) => at(x + 5.2, 3.1);

describe('the roof of the Chinese medicine hall', () => {
  it('comes off as soon as the student steps in between the columns of the porch', () => {
    expect(underRoof(at(HALL.porch + 0.3), behind(HALL.porch + 0.3), false, false)).toBe(false);
    expect(underRoof(at(HALL.porch - 0.1), behind(HALL.porch - 0.1), false, false)).toBe(true);
  });

  it('stays off everywhere in the hall', () => {
    for (let x = HALL.minX + 0.5; x < HALL.porch; x += 0.5)
      for (let z = HALL.minZ + 0.5; z < HALL.maxZ; z += 0.5) expect(underRoof(at(x, 0, z), at(x + 4, 2, z), false, false)).toBe(true);
  });

  it('does not flicker at the edge: it goes back on a little further out than it came off', () => {
    expect(underRoof(at(HALL.porch + 0.3), behind(HALL.porch + 0.3), true, false)).toBe(true);
    expect(underRoof(at(HALL.porch + 0.8), behind(HALL.porch + 0.8), true, false)).toBe(false);
  });

  it('is on for someone out in the court, unless the camera hangs over the hall', () => {
    expect(underRoof(at(-20), at(-15, 3), false, false)).toBe(false);
    expect(underRoof(at(-22), at(-27, 5), false, false)).toBe(true);
    // the camera under the beams, looking out at the student: nothing is in the way
    expect(underRoof(at(-22), at(-27, 2.2), false, false)).toBe(false);
  });

  it("is on in a station's fixed view, once the camera is under the beams", () => {
    expect(underRoof(at(-28), at(-28, 1.8), true, true)).toBe(false);
    // on its way down from the follow camera
    expect(underRoof(at(-28), at(-24, 4), true, true)).toBe(true);
  });
});

describe('a roof that comes off', () => {
  const make = (reducedMotion = false) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(30 * 3).fill(0), 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial());
    const lid = new Lid('roof', [{ mesh, from: 12 }], new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(1, 1, 1)), new THREE.BoxGeometry(), reducedMotion);
    lid.update(false, 0.016);
    const [ghost, shade] = lid.object.children as THREE.Mesh[];
    return { lid, mesh, ghost, shade };
  };

  it('is drawn whole, with nothing extra, while it is on', () => {
    const { lid, mesh, ghost, shade } = make();
    lid.update(false, 0.016);
    expect(mesh.geometry.drawRange.count).toBe(Infinity);
    expect([ghost.visible, shade.visible, lid.open]).toEqual([false, false, false]);
  });

  it('fades, is then left out of the drawing, and goes on casting its shadow', () => {
    const { lid, mesh, ghost, shade } = make();
    lid.update(true, 0.1);
    expect(mesh.geometry.drawRange.count).toBe(12);
    expect(ghost.visible).toBe(true);
    expect(ghost.geometry.drawRange.start).toBe(12);
    for (let i = 0; i < 5; i++) lid.update(true, 0.1);
    expect([ghost.visible, shade.visible, lid.open]).toEqual([false, true, true]);
    lid.setShadows(false);
    lid.update(true, 0.1);
    expect(shade.visible).toBe(false);
    for (let i = 0; i < 5; i++) lid.update(false, 0.1);
    expect(mesh.geometry.drawRange.count).toBe(Infinity);
    expect([ghost.visible, lid.open]).toEqual([false, false]);
  });

  it('goes at once for those who ask for less motion', () => {
    const { lid, ghost, shade } = make(true);
    lid.update(true, 0.016);
    expect([ghost.visible, shade.visible]).toEqual([false, true]);
  });
});
