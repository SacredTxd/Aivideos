// The dental clinic at its place beside the mouth: the corner with the chair and the four stands (dental/corner.ts),
// and the way into the close-up picture of a patient's teeth (dental/closeup.ts). The close-up is built when the
// student opens the clinic, lies far under the ground, and is thrown away at the end. While it is on, nothing else of
// the museum is drawn. The mini-game (src/minigames/games/dental-clinic.ts) drives it; this file only knows how to.
import * as THREE from 'three';
import type { Atmosphere, CameraShot, Host, World } from '../../core/types';
import type { JobId } from '../../minigames/games/dental-clinic.text';
import type { HallCtx } from '../hall';
import { Veil } from './coaster';
import { CloseUp } from './dental/closeup';
import { CLINIC_STAND, east, north } from './layout';

/** the name under which the clinic is among the hall's rigs */
export const CLINIC_RIG = 'body-dental-clinic';

export class DentalClinic {
  /** true while the close-up is drawn, and only that */
  close = false;
  set: CloseUp | null = null;
  host: Host | null = null;
  /** the job of the stand at which the student opened the clinic; the game takes it when it starts */
  wish: JobId | null = null;
  private world: World | null = null;
  private veil: Veil | null = null;
  private haze: { fog: THREE.Scene['fog']; background: THREE.Scene['background'] } | null = null;

  constructor(private readonly h: HallCtx) {}

  /** for the pictures of the tools on the tray */
  get renderer(): THREE.WebGLRenderer {
    return this.h.ctx.renderer;
  }

  /** The student steps up to the chair, and the close-up is built. */
  open(world: World): void {
    if (this.world) this.leave();
    this.world = world;
    this.set = new CloseUp(this.h.ctx.renderer, { calm: this.h.ctx.reducedMotion });
    this.veil = new Veil('dental-clinic-veil');
    this.veil.set(0);
    world.dynamic.add(this.veil.mesh);
  }

  /** How dark it is before the eyes, 0 to 1. */
  dim(k: number): void {
    this.veil?.set(k);
  }

  /** Out of the museum and up close to the teeth. */
  enter(): void {
    const { world, set } = this;
    if (!world || !set || this.close) return;
    world.scene.add(set.object);
    this.haze = { fog: world.scene.fog, background: world.scene.background };
    world.scene.fog = new THREE.FogExp2(set.air.fog!, set.air.fogDensity!);
    world.scene.background = new THREE.Color(set.air.background!);
    this.close = true;
  }

  /** Back to the corner beside the mouth. */
  exit(): void {
    if (this.haze && this.world) {
      this.world.scene.fog = this.haze.fog;
      this.world.scene.background = this.haze.background;
    }
    this.haze = null;
    this.close = false;
    this.set?.object.removeFromParent();
  }

  /** Everything put away, and the student beside the chair. */
  leave(): void {
    if (!this.world) return;
    if (this.close) this.exit();
    this.set?.dispose();
    this.set = null;
    this.veil?.dispose();
    this.veil = null;
    this.world = null;
    this.wish = null;
  }

  me(): { position: THREE.Vector3; facing: number; pose: null } {
    return { position: new THREE.Vector3(CLINIC_STAND.x, CLINIC_STAND.y, CLINIC_STAND.z), facing: CLINIC_STAND.yaw, pose: null };
  }

  /** light and air while the close-up is on */
  get air(): Partial<Atmosphere> | null {
    return this.close ? (this.set?.air ?? null) : null;
  }

  dispose(): void {
    this.leave();
  }
}

/** The view of the chair and the stands, behind the board with the jobs. */
export function cornerShot(narrow: boolean): CameraShot {
  const at = (b: number, y: number, v: number): THREE.Vector3 => new THREE.Vector3(east(b), y, north(v));
  return narrow ? { position: at(-7.3, 3.2, 38.4), target: at(-7.3, 1.0, 46.6), fov: 60 } : { position: at(-6.6, 2.6, 40.2), target: at(-7.3, 1.05, 46.6), fov: 50 };
}
