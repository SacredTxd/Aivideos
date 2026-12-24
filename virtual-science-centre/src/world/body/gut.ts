// The digestive coaster at its place by the mouth: the parked car with its sprayer, the student getting in and out,
// and the way in over the tongue into the dark. What comes after the dark is the ride itself (gut/ride.ts): the canal
// is built when the student sits down, lies far under the ground, and is thrown away at the end. While it runs
// nothing else of the museum is drawn. The mini-game (src/minigames/games/digestive-defender.ts) drives all of it;
// this file only knows how to.
import * as THREE from 'three';
import { cylinderCollider } from '../../core/geo';
import { clamp, smooth } from '../../core/math';
import type { Atmosphere, CameraShot, Host, World } from '../../core/types';
import type { HallCtx } from '../hall';
import { Veil } from './coaster';
import { parkedCar } from './gut/car';
import { GutRide } from './gut/ride';
import { east, GUT_CAR, GUT_STAND, north } from './layout';
import { tongueTop } from './tongue';

/** the name under which the coaster is among the hall's rigs */
export const GUT_RIG = 'body-gut-coaster';

/** seconds for the hop into the car */
const HOP = 0.85;
/** metres a second squared, of the car as it leaves */
const THRUST = 3.6;
/** the way of the car from its place, round on to the tongue and in between the teeth: b and v on the map */
const WAY = new THREE.CatmullRomCurve3([[-4.35, 43.35], [-2.5, 44.45], [-0.75, 45.7], [-0.08, 47.4], [0, 49.4], [0, 51.4]].map(([b, v]) => new THREE.Vector3(east(b), 0, north(v))));

/** What stands for the parked car in the way of a walker. */
export function parkedColliders(): THREE.BufferGeometry[] {
  const [s, c] = [Math.sin(GUT_CAR.yaw), Math.cos(GUT_CAR.yaw)];
  return [-0.45, 0.5].map((d) => cylinderCollider(GUT_CAR.x + s * d, GUT_CAR.z + c * d, 0.76, 1.1));
}

export class GutCoaster {
  readonly car: THREE.Group;
  /** where the student sits in the car */
  private readonly seat = new THREE.Object3D();
  /** true from the dark of the mouth until the car is back: only the canal is drawn */
  riding = false;
  ride: GutRide | null = null;
  host: Host | null = null;
  private world: World | null = null;
  private veil: Veil | null = null;
  private haze: { fog: THREE.Scene['fog']; background: THREE.Scene['background'] } | null = null;
  /** seconds since the student began to get in, or −1 */
  private hop = -1;
  private seated = false;
  /** seconds since the car left its place, or −1 */
  private run = -1;
  private readonly from = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();

  constructor(private readonly h: HallCtx, material: THREE.Material) {
    this.car = parkedCar(material);
    this.seat.position.set(0, 0.36, -0.16);
    this.car.add(this.seat);
    this.park();
  }

  /** The student gets into the car, and the canal begins to be built. */
  board(world: World, aspect: () => number, height: () => number): void {
    if (this.world) this.leave();
    this.world = world;
    const p = this.host!.player;
    this.from.copy(p.position);
    this.hop = 0;
    this.seated = false;
    p.kinematic = true;
    this.park();
    this.ride = new GutRide({ pores: this.h.mats.stone.normalMap, density: this.h.ctx.quality.density, calm: this.h.ctx.reducedMotion, aspect, height });
    this.veil = new Veil('digestive-defender-veil');
    this.veil.set(0);
    world.dynamic.add(this.veil.mesh);
  }

  private park(): void {
    this.run = -1;
    this.car.position.set(GUT_CAR.x, 0, GUT_CAR.z);
    this.car.rotation.set(0, GUT_CAR.yaw, 0);
  }

  /** the student's character: in the air on the way in, then on the seat */
  me(): { position: THREE.Vector3; facing: number; pose: null } {
    if (this.hop < 0) return { position: this.at.set(GUT_STAND.x, 0, GUT_STAND.z), facing: GUT_STAND.yaw, pose: null };
    this.seat.getWorldPosition(this.dir);
    if (this.seated) return { position: this.at.copy(this.dir), facing: this.car.rotation.y, pose: null };
    const k = smooth(0, HOP, this.hop);
    this.at.lerpVectors(this.from, this.dir, k);
    this.at.y += Math.sin(k * Math.PI) * 0.8;
    return { position: this.at, facing: GUT_STAND.yaw + (GUT_CAR.yaw - GUT_STAND.yaw) * k, pose: null };
  }

  /** Off it goes, over the tongue and into the mouth. */
  depart(): void {
    this.sit();
    this.run = 0;
  }

  /** How dark it is before the eyes, 0 to 1. */
  dim(k: number): void {
    this.veil?.set(k);
  }

  /** Out of the museum and into the canal. */
  enter(): void {
    const { world, ride } = this;
    if (!world || !ride) return;
    ride.prepare(Infinity);
    world.scene.add(ride.object);
    ride.object.visible = true;
    // the ride has a haze of its own from its first picture on: the hall's would take a second to change
    this.haze = { fog: world.scene.fog, background: world.scene.background };
    world.scene.fog = new THREE.FogExp2(ride.air.fog!, ride.air.fogDensity!);
    world.scene.background = new THREE.Color(ride.air.background!);
    this.riding = true;
  }

  /** Back to the plaza, with the student still in the car. */
  exit(): void {
    if (this.haze && this.world) {
      this.world.scene.fog = this.haze.fog;
      this.world.scene.background = this.haze.background;
    }
    this.haze = null;
    this.riding = false;
    if (this.ride) this.ride.object.visible = false;
    this.park();
  }

  /** Everything put back as it was, and the student beside the car. */
  leave(): void {
    if (!this.world) return;
    if (this.riding) this.exit();
    this.ride?.dispose();
    this.ride = null;
    this.veil?.dispose();
    this.veil = null;
    this.world = null;
    this.hop = -1;
    this.seated = false;
    this.park();
    const p = this.host?.player;
    if (!p) return;
    p.seat = null;
    p.kinematic = false;
    p.teleport(GUT_STAND.x, GUT_STAND.z, GUT_STAND.yaw);
  }

  /** light and air while the ride runs */
  get air(): Partial<Atmosphere> | null {
    return this.riding ? (this.ride?.air ?? null) : null;
  }

  private sit(): void {
    if (this.seated || !this.host) return;
    this.seated = true;
    this.hop = HOP;
    this.host.player.seat = this.seat;
  }

  update(dt: number): void {
    if (!this.world) return;
    const p = this.host!.player;
    if (this.hop >= 0 && !this.seated) {
      this.hop += dt;
      if (this.hop >= HOP) {
        this.sit();
        this.host!.sound('pop');
      }
    }
    // the canal is built a little at a time while the student reads the rules
    if (this.ride && !this.ride.built && this.ride.prepare(7)) this.h.ctx.renderer.compile(this.ride.object, this.host!.camera, this.world.scene);
    if (this.run >= 0 && !this.riding) {
      this.run += dt;
      const k = clamp((0.5 * THRUST * this.run * this.run) / WAY.getLength(), 0, 1);
      WAY.getPointAt(k, this.car.position);
      WAY.getTangentAt(Math.min(0.999, k), this.dir);
      const top = Math.max(0, tongueTop(this.car.position.x - east(0), -this.car.position.z));
      this.car.position.y += (top - this.car.position.y) * 1;
      this.car.rotation.set(0, Math.atan2(this.dir.x, this.dir.z), 0);
    }
    // the rest of the game goes by where the student is: beside the mouth, so that its skin stays on
    if (this.seated) p.position.set(GUT_CAR.x, 0, GUT_CAR.z);
  }

  dispose(): void {
    this.leave();
    this.car.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}

/** The view of the car and the mouth before the start and after the ride. */
export function mouthShot(narrow: boolean): CameraShot {
  const at = (b: number, y: number, v: number): THREE.Vector3 => new THREE.Vector3(east(b), y, north(v));
  return narrow ? { position: at(-5.6, 3.1, 37.6), target: at(-2.6, 1.0, 44.6), fov: 62 } : { position: at(-6.7, 2.5, 39.2), target: at(-2.5, 1.0, 44.4), fov: 54 };
}
