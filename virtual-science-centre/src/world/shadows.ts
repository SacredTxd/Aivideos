// Shadows only where they can be seen. Every shadow caster is drawn a second time, into the sun's shadow map:
// one more draw call, and its triangles again. A small thing's shadow is lost at a distance long before the
// thing itself is, so each caster under a part of the world casts only while the student is near enough for
// its size. Large things (a building, a merged batch) are near enough from anywhere inside the shadow map's reach.
import * as THREE from 'three';

const _sphere = new THREE.Sphere();
const _box = new THREE.Box3();
const _at = new THREE.Vector3();

/**
 * Nothing further than this from the student casts a shadow, however large. Distance is measured to the
 * caster's box, not its middle, so one merged batch that runs the length of a pier counts as near only where
 * the pier is.
 */
const FAR = 28;
/** a character's shadow is a small blob: it is kept only this near */
const FIGURE = 16;

interface Caster {
  o: THREE.Mesh;
  /** true while it is this class that has switched the shadow off */
  mine: boolean;
}

export class NearShadows {
  private list: Caster[] | null = null;

  /**
   * @param root everything under it that casts a shadow when first looked at is looked after
   * @param perMetre a caster's shadow is kept out to this many times its radius…
   * @param least …and never less far than this, in metres
   */
  constructor(private root: THREE.Object3D, private perMetre = 10, private least = 12) {}

  private casters(): Caster[] {
    if (this.list) return this.list;
    const list: Caster[] = [];
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.castShadow) list.push({ o: m, mine: false });
    });
    return (this.list = list);
  }

  /** Switch each caster by how far it is from the student. */
  update(p: THREE.Vector3): void {
    for (const c of this.casters()) {
      // the part's own code has the last word: what it switched on stays on, what it switched off is not touched
      if (c.mine && c.o.castShadow) c.mine = false;
      if (!c.mine && !c.o.castShadow) continue;
      let near: boolean;
      if ((c.o as THREE.SkinnedMesh).isSkinnedMesh) {
        // a character moves away from its resting shape, so it is judged by where it stands
        near = _at.setFromMatrixPosition(c.o.matrixWorld).distanceTo(p) < FIGURE + (c.mine ? 0 : 2);
      } else {
        const inst = c.o as unknown as THREE.InstancedMesh;
        if (inst.isInstancedMesh) {
          if (!inst.boundingSphere) inst.computeBoundingSphere();
          if (!inst.boundingBox) inst.computeBoundingBox();
          _sphere.copy(inst.boundingSphere!);
          _box.copy(inst.boundingBox!);
        } else {
          if (!c.o.geometry.boundingSphere) c.o.geometry.computeBoundingSphere();
          if (!c.o.geometry.boundingBox) c.o.geometry.computeBoundingBox();
          _sphere.copy(c.o.geometry.boundingSphere!);
          _box.copy(c.o.geometry.boundingBox!);
        }
        _sphere.applyMatrix4(c.o.matrixWorld);
        _box.applyMatrix4(c.o.matrixWorld);
        near = _box.distanceToPoint(p) < Math.min(FAR, Math.max(this.least, _sphere.radius * this.perMetre)) + (c.mine ? 0 : 2);
      }
      if (near === c.mine) {
        c.o.castShadow = near;
        c.mine = !near;
      }
    }
  }

  /** No shadows from anything here: the student is too far from the whole part. */
  none(): void {
    for (const c of this.casters()) {
      if (c.mine && c.o.castShadow) c.mine = false;
      if (!c.mine && c.o.castShadow) {
        c.o.castShadow = false;
        c.mine = true;
      }
    }
  }
}
