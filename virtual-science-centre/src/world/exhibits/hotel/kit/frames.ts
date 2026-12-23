// The cameras of the hotel's household machines. Each view is a box of the exhibit that has to be seen, and the camera
// is worked out from it: the box fills the part of the picture that the station's panel leaves free, on a wide screen,
// on a phone on its side and on an upright phone.
import * as THREE from 'three';
import { clamp } from '../../../../core/math';
import type { CameraShot } from '../../../../core/types';

/** What a view has to show, in the exhibit's own metres: from left to right, from bottom to top, and how far forward it stands. */
export interface Frame {
  x: [number, number];
  y: [number, number];
  z: number;
}

export type Shape = 'wide' | 'low' | 'tall';
export const shapeOf = (aspect: number): Shape => (aspect < 1 ? 'tall' : aspect > 1.9 ? 'low' : 'wide');
/** the free part of the picture between the question and the panel, as shares of its height from the top, until the panel is there to be measured */
const FREE: Record<Shape, [number, number]> = { wide: [0.11, 0.7], low: [0.14, 0.51], tall: [0.1, 0.55] };
const FOV: Record<Shape, number> = { wide: 38, low: 38, tall: 46 };
/** the camera looks down by this much, in radians */
const DOWN = 0.13;

/** A shot in the exhibit's own space that shows this box; `free` is where the panel begins, as a share of the picture's height. */
export function frameShot(f: Frame, aspect: number, free?: number): { position: [number, number, number]; target: [number, number, number]; fov: number } {
  const shape = shapeOf(aspect);
  const top = FREE[shape][0];
  const bottom = free ?? FREE[shape][1];
  const fov = FOV[shape];
  // metres from the top of the picture to its bottom, at the box
  const high = Math.max((f.y[1] - f.y[0]) / (bottom - top), (f.x[1] - f.x[0]) / (0.95 * aspect));
  const far = high / 2 / Math.tan((fov * Math.PI) / 360);
  // the station's page slides the picture up until the target is halfway between the top and its panel: a little
  // higher than the middle of the box, so that the question does not cover the box's upper edge
  const y = (f.y[0] + f.y[1]) / 2 + (top / 2) * high;
  const x = (f.x[0] + f.x[1]) / 2;
  return { position: [x, y + far * Math.sin(DOWN), f.z + far * Math.cos(DOWN)], target: [x, y, f.z], fov };
}

/** Moves the station's camera between named boxes. */
export class Frames<K extends string> {
  /** the shot to hand to the game: always this same object */
  readonly shot: CameraShot;
  private aspect = 0;
  private free = 0;
  private readonly want: Record<K, CameraShot>;

  constructor(private readonly camera: THREE.PerspectiveCamera, private readonly root: THREE.Object3D, private readonly boxes: Record<K, Frame>, public view: K) {
    this.want = {} as Record<K, CameraShot>;
    this.fit();
    const w = this.want[view];
    this.shot = { position: w.position.clone(), target: w.target.clone(), fov: w.fov };
  }

  get shape(): Shape {
    return shapeOf(this.camera.aspect);
  }

  /** Where the panel begins: the page slides the picture up by half of the panel's height, which tells how high the panel is. */
  private measure(): number {
    const v = this.camera.view;
    return v?.enabled && v.offsetY > 0 ? Math.max(0.4, 1 - (2 * v.offsetY) / v.fullHeight) : 0;
  }

  private fit(): void {
    this.aspect = this.camera.aspect;
    this.free = this.measure();
    this.root.updateWorldMatrix(true, false);
    for (const k of Object.keys(this.boxes) as K[]) {
      const s = frameShot(this.boxes[k], this.aspect, this.free || undefined);
      this.want[k] = { position: new THREE.Vector3(...s.position).applyMatrix4(this.root.matrixWorld), target: new THREE.Vector3(...s.target).applyMatrix4(this.root.matrixWorld), fov: s.fov };
    }
  }

  /** Ease the shot towards the view asked for; `cut` jumps there at once (for reduced motion). */
  update(dt: number, cut: boolean): void {
    if (this.aspect !== this.camera.aspect || this.free !== this.measure()) this.fit();
    const w = this.want[this.view];
    const k = cut ? 1 : clamp(1 - Math.exp(-dt * 4), 0, 1);
    this.shot.position.lerp(w.position, k);
    this.shot.target.lerp(w.target, k);
    this.shot.fov = this.shot.fov! + (w.fov! - this.shot.fov!) * k;
  }
}
