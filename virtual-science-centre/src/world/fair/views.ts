// A station camera with more than one view. The game follows one shot object; a simulation moves that object
// between the views it names (the whole of a tall exhibit, and a closer look at the part being handled).
import * as THREE from 'three';
import type { CameraShot } from '../../core/types';
import { fitShot } from '../../stations/arrows';

export interface View {
  shot: CameraShot;
  /** metres either side of the target that must stay in view on a narrow screen */
  halfWidth: number;
}

/** A view given in an exhibit's own frame, as a shot in the world. */
export function localView(root: THREE.Object3D, view: { position: [number, number, number]; target: [number, number, number]; fov: number }): CameraShot {
  root.updateWorldMatrix(true, false);
  return { position: new THREE.Vector3(...view.position).applyMatrix4(root.matrixWorld), target: new THREE.Vector3(...view.target).applyMatrix4(root.matrixWorld), fov: view.fov };
}

export class Views<K extends string> {
  /** the shot to hand to the game: always this same object */
  readonly shot: CameraShot;
  private aspect = 0;
  private fitted = {} as Record<K, CameraShot>;
  private at: K;

  constructor(private readonly camera: THREE.PerspectiveCamera, private readonly views: Record<K, View>, first: K) {
    this.at = first;
    this.refit();
    const f = this.fitted[first];
    this.shot = { position: f.position.clone(), target: f.target.clone(), fov: f.fov ?? 60 };
  }

  get view(): K {
    return this.at;
  }

  look(view: K): void {
    this.at = view;
  }

  private refit(): void {
    this.aspect = this.camera.aspect;
    for (const key of Object.keys(this.views) as K[]) this.fitted[key] = fitShot(this.views[key].shot, this.aspect, this.views[key].halfWidth);
  }

  /** Ease the shot towards the view asked for; `cut` jumps there at once (for reduced motion). */
  update(dt: number, cut: boolean): void {
    if (this.aspect !== this.camera.aspect) this.refit();
    const want = this.fitted[this.at];
    const k = cut ? 1 : 1 - Math.exp(-dt * 4.5);
    this.shot.position.lerp(want.position, k);
    this.shot.target.lerp(want.target, k);
    const fov = this.shot.fov ?? 60;
    this.shot.fov = fov + ((want.fov ?? 60) - fov) * k;
  }
}
