// A roof that comes off. While the student is under it, a roof stands between them and the camera behind and above
// them, so it fades out of the picture, as the front of a doll's house opens; when they walk out it fades back.
//
// It costs nothing while it is on: the roof's pieces stay in the merged meshes of whatever it was built with, as the
// last part of each, and taking it off only shortens what is drawn of them. During the fade alone the pieces are
// drawn on their own; and while it is off, a plain outline goes on casting its shadow, so the light in the room
// does not jump.
import * as THREE from 'three';

export interface LidPiece {
  /** a merged mesh whose last vertices are the roof's */
  mesh: THREE.Mesh;
  /** the first of the roof's vertices */
  from: number;
  /** shows or hides those vertices where the mesh itself is not what is drawn (see `tiles.ts`); without it the drawing is cut short */
  show?: (on: boolean) => void;
}

/** seconds for the roof to fade in or out */
const FADE = 0.35;

export class Lid {
  /** the pieces drawn during a fade, and the outline: add it beside the meshes */
  readonly object = new THREE.Group();
  /** 0 with the roof on, 1 with it off */
  private off = 0;
  private wanted = false;
  private readonly ghosts: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  private readonly shade: THREE.Mesh;
  private shadows = true;
  private warm = false;

  /** @param bounds a box round the roof; @param shade the roof's plain outline, for its shadow */
  constructor(name: string, private readonly pieces: LidPiece[], bounds: THREE.Box3, shade: THREE.BufferGeometry, private readonly reducedMotion = false) {
    this.object.name = name;
    for (const { mesh, from, show } of pieces) {
      const g = new THREE.BufferGeometry();
      for (const [key, attribute] of Object.entries(mesh.geometry.attributes)) {
        const a = attribute as THREE.BufferAttribute;
        // (a mesh that is not drawn itself has no points on the graphics card to share: only the roof's are kept)
        g.setAttribute(key, show ? new THREE.BufferAttribute(a.array.slice(from * a.itemSize), a.itemSize, a.normalized) : a);
      }
      if (!show) g.setDrawRange(from, Infinity);
      const m = (mesh.material as THREE.MeshStandardMaterial).clone();
      // a fine speckle that thins out: unlike see-through layers, it needs no sorting
      m.alphaHash = true;
      const ghost = new THREE.Mesh(g, m);
      ghost.name = `${name}-${mesh.name}`;
      // (its own, as the geometry's points are those of the whole merged mesh)
      g.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
      ghost.receiveShadow = mesh.receiveShadow;
      ghost.visible = false;
      this.ghosts.push(ghost);
      this.object.add(ghost);
    }
    this.shade = new THREE.Mesh(shade, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    this.shade.name = `${name}-shade`;
    this.shade.castShadow = true;
    this.shade.visible = false;
    this.object.add(this.shade);
  }

  /** true from the moment the roof starts to come off until it is back on */
  get open(): boolean {
    return this.wanted || this.off > 0;
  }

  setShadows(on: boolean): void {
    this.shadows = on;
  }

  /** Call every frame with whether the roof should be off. */
  update(off: boolean, dt: number): void {
    this.wanted = off;
    const goal = off ? 1 : 0;
    const step = this.reducedMotion ? 1 : dt / FADE;
    this.off = goal > this.off ? Math.min(goal, this.off + step) : Math.max(goal, this.off - step);
    const t = this.off;
    for (const { mesh, from, show } of this.pieces) {
      if (show) show(t === 0);
      else mesh.geometry.setDrawRange(0, t > 0 ? from : Infinity);
    }
    // the first frame draws the pieces fully thinned out, so that their shaders are ready before they are needed
    const fading = (t > 0 && t < 1) || !this.warm;
    for (const g of this.ghosts) {
      g.visible = fading;
      g.frustumCulled = this.warm;
      g.material.opacity = t > 0 ? 1 - t : 0;
    }
    this.warm = true;
    this.shade.visible = t > 0 && this.shadows;
  }
}
