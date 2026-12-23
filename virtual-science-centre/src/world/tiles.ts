// One merged mesh that is still culled piece by piece. The campus is a handful of merged meshes, each one draw call
// and each as wide as the whole site, so the graphics card used to be sent every tree and lamp-post of it even with
// all but a corner behind the camera. Here the triangles of such a mesh are sorted into square tiles on the map and
// drawn as a `BatchedMesh`: still one draw call (`WEBGL_multi_draw`), but only the tiles in view, in the picture
// and in the shadow map alike. The picture is the same; nothing is thinned out or loaded late.
import * as THREE from 'three';

export interface Tiled {
  mesh: THREE.BatchedMesh;
  /** the instances that hold the triangles from `tail` on, to be shown and hidden on their own */
  tail: number[];
}

/** The triangles of a geometry by tile: each entry lists the three corner numbers of its triangles. */
export function sortIntoTiles(g: THREE.BufferGeometry, cell: number, tail = Infinity): { corners: number[]; tail: boolean }[] {
  const p = g.attributes.position;
  const at = (i: number): number => (g.index ? g.index.getX(i) : i);
  const count = g.index ? g.index.count : p.count;
  const tiles = new Map<string, { corners: number[]; tail: boolean }>();
  for (let i = 0; i + 2 < count; i += 3) {
    const a = at(i);
    const b = at(i + 1);
    const c = at(i + 2);
    const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3;
    const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
    const last = a >= tail;
    const key = `${last ? 'tail' : ''}${Math.floor(x / cell)},${Math.floor(z / cell)}`;
    let t = tiles.get(key);
    if (!t) tiles.set(key, (t = { corners: [], tail: last }));
    t.corners.push(a, b, c);
  }
  return [...tiles.values()];
}

/** The corners of one tile as a geometry of its own, with every attribute of the whole. */
function pick(g: THREE.BufferGeometry, corners: number[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  const shared = !!g.index;
  const from: number[] = [];
  const index: number[] = [];
  if (shared) {
    const seen = new Map<number, number>();
    for (const c of corners) {
      let n = seen.get(c);
      if (n === undefined) {
        seen.set(c, (n = from.length));
        from.push(c);
      }
      index.push(n);
    }
  } else from.push(...corners);
  for (const [name, attribute] of Object.entries(g.attributes)) {
    const a = attribute as THREE.BufferAttribute;
    const n = a.itemSize;
    const array = new (a.array.constructor as new (length: number) => THREE.TypedArray)(from.length * n);
    for (let i = 0; i < from.length; i++) for (let k = 0; k < n; k++) array[i * n + k] = a.array[from[i] * n + k];
    out.setAttribute(name, new THREE.BufferAttribute(array, n, a.normalized));
  }
  if (shared) out.setIndex(index);
  return out;
}

/**
 * The same mesh in tiles of `cell` metres. The mesh handed in is not changed; it may be dropped (and its geometry
 * disposed of) afterwards. @param tail the first vertex of a last part that must be possible to hide on its own
 */
export function tiled(mesh: THREE.Mesh, cell = 24, tail = Infinity): Tiled {
  const g = mesh.geometry;
  const tiles = sortIntoTiles(g, cell, tail).map((t) => ({ geometry: pick(g, t.corners), tail: t.tail }));
  const sum = (of: (x: THREE.BufferGeometry) => number): number => tiles.reduce((n, t) => n + of(t.geometry), 0);
  const out = new THREE.BatchedMesh(Math.max(1, tiles.length), Math.max(3, sum((x) => x.attributes.position.count)), g.index ? sum((x) => x.index!.count) : 0, mesh.material as THREE.Material);
  const last: number[] = [];
  const still = new THREE.Matrix4();
  for (const t of tiles) {
    const id = out.addInstance(out.addGeometry(t.geometry));
    out.setMatrixAt(id, still);
    if (t.tail) last.push(id);
    t.geometry.dispose();
  }
  // the surfaces are solid and the depth buffer sorts them, so the order does not matter
  out.sortObjects = false;
  out.perObjectFrustumCulled = true;
  out.name = mesh.name;
  out.castShadow = mesh.castShadow;
  out.receiveShadow = mesh.receiveShadow;
  out.renderOrder = mesh.renderOrder;
  out.position.copy(mesh.position);
  out.quaternion.copy(mesh.quaternion);
  out.scale.copy(mesh.scale);
  // (every tile stands where its corners say, so the mesh's points can be read as those of one plain mesh: see far.ts)
  out.userData = { ...mesh.userData, tiled: true, tail: last };
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return { mesh: out, tail: last };
}
