// Shadows only where they can be seen. Every shadow caster is drawn a second time, into the sun's shadow map:
// one more draw call, and its triangles again. A small thing's shadow is lost at a distance long before the
// thing itself is, so each caster under a part of the world casts only while the student is near enough for
// its size. Large things (a building, a merged batch) are near enough from anywhere inside the shadow map's reach.
import * as THREE from 'three';

const _sphere = new THREE.Sphere();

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
      // (a skinned mesh moves away from its resting shape, so its size here would be a guess: it is left alone)
      if (m.isMesh && m.castShadow && !(m as THREE.SkinnedMesh).isSkinnedMesh) list.push({ o: m, mine: false });
    });
    return (this.list = list);
  }

  /** Switch each caster by how far it is from the student. */
  update(p: THREE.Vector3): void {
    for (const c of this.casters()) {
      // the part's own code has the last word: what it switched on stays on, what it switched off is not touched
      if (c.mine && c.o.castShadow) c.mine = false;
      if (!c.mine && !c.o.castShadow) continue;
      const inst = c.o as unknown as THREE.InstancedMesh;
      if (inst.isInstancedMesh) {
        if (!inst.boundingSphere) inst.computeBoundingSphere();
        _sphere.copy(inst.boundingSphere!);
      } else {
        if (!c.o.geometry.boundingSphere) c.o.geometry.computeBoundingSphere();
        _sphere.copy(c.o.geometry.boundingSphere!);
      }
      _sphere.applyMatrix4(c.o.matrixWorld);
      const near = _sphere.center.distanceTo(p) - _sphere.radius < Math.max(this.least, _sphere.radius * this.perMetre) + (c.mine ? 0 : 2);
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
