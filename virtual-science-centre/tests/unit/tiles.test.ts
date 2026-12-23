import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { sortIntoTiles, tiled } from '../../src/world/tiles';

/** some boxes in a row along x, merged, 10 m apart from x = 5 on */
function row(n: number, indexed: boolean): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < n; i++) {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const g = indexed ? box : box.toNonIndexed();
    g.translate(5 + i * 10, 0.5, 5);
    const from = pos.length / 3;
    pos.push(...(g.attributes.position.array as Float32Array));
    for (let k = 0; k < g.attributes.position.count; k++) col.push(i / n, 0, 1);
    if (indexed) for (const k of g.index!.array) index.push(from + k);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Uint8BufferAttribute(col.map((c) => Math.round(c * 255)), 3, true));
  if (indexed) out.setIndex(index);
  return out;
}

describe('a merged mesh in tiles', () => {
  it('puts every triangle in the tile its middle lies in', () => {
    const tiles = sortIntoTiles(row(6, false), 20);
    // boxes at 5, 15 | 25, 35 | 45, 55
    expect(tiles).toHaveLength(3);
    expect(tiles.map((t) => t.corners.length / 3)).toEqual([24, 24, 24]);
  });

  for (const indexed of [false, true]) {
    it(`draws all of it in one call, ${indexed ? 'with' : 'without'} shared corners`, () => {
      const whole = new THREE.Mesh(row(6, indexed), new THREE.MeshStandardMaterial({ vertexColors: true }));
      whole.name = 'row';
      whole.castShadow = true;
      const { mesh, tail } = tiled(whole, 20);
      expect(tail).toEqual([]);
      expect(mesh.instanceCount).toBe(3);
      expect([mesh.name, mesh.castShadow, mesh.receiveShadow]).toEqual(['row', true, false]);
      const drawn = mesh.geometry.index ?? mesh.geometry.attributes.position;
      expect(drawn.count / 3).toBe(72);
      // the colour keeps its kind and its values: whole numbers from 0 to 255 that are read as 0 to 1
      expect(mesh.geometry.attributes.color.normalized).toBe(true);
      const blue = Array.from({ length: mesh.geometry.attributes.color.count }, (_, i) => mesh.geometry.attributes.color.getZ(i));
      expect(new Set(blue)).toEqual(new Set([1]));
      // and the mesh as a whole knows how far it reaches
      expect(mesh.boundingBox!.min.x).toBeCloseTo(4.5, 5);
      expect(mesh.boundingBox!.max.x).toBeCloseTo(55.5, 5);
      mesh.dispose();
    });
  }

  it('keeps a last part that can be hidden on its own', () => {
    const g = row(6, false);
    const { mesh, tail } = tiled(new THREE.Mesh(g, new THREE.MeshStandardMaterial()), 20, 36 * 5);
    // the sixth box shares its tile with the fifth, but not its instance
    expect(mesh.instanceCount).toBe(4);
    expect(tail).toHaveLength(1);
    const range = mesh.getGeometryRangeAt(mesh.getGeometryIdAt(tail[0]))!;
    expect(range.count / 3).toBe(12);
    mesh.setVisibleAt(tail[0], false);
    expect(mesh.getVisibleAt(tail[0])).toBe(false);
  });
});
