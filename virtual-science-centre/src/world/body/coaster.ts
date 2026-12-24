// The red blood cell coaster at its platform in the left ventricle: the big hand pump, the student getting in and out
// of the parked cell, and the start into the aorta. What comes after the dark of the aorta is the ride itself
// (coaster/ride.ts): its vessels are built when the student sits down, lie far under the ground, and are thrown away
// at the end. While it runs nothing else of the museum is drawn. The mini-game (src/minigames/games/blood-run.ts)
// drives all of it; this file only knows how to.
import * as THREE from 'three';
import { cylinderCollider } from '../../core/geo';
import { smooth } from '../../core/math';
import type { Atmosphere, CameraShot, Host, World } from '../../core/types';
import type { Batches, HallCtx } from '../hall';
import { Ride } from './coaster/ride';
import { COASTER, east, north, PUMP } from './layout';
import { limb, Mesher } from './mesher';

/** the name under which the coaster is among the hall's rigs */
export const COASTER_RIG = 'body-coaster';

const STEEL = 0x9aa3ab;
const RED = 0xb02e55;
const YELLOW = 0xf2b81f;
/** the grip's height over the floor, and how far down it goes */
const GRIP = { up: 1.5, stroke: 0.52 } as const;
/** seconds for the hop into the cell */
const HOP = 0.85;
/** metres a second squared, of the cell as it leaves the platform */
const THRUST = 13;
/** where the student stands on the platform, before and after */
const STAND = { x: COASTER.platform.x, z: COASTER.platform.z, yaw: COASTER.platform.yaw } as const;

/** The parts of the pump that never move: a stout cylinder, its foot, and the hose to the wall of the ventricle. */
export function buildPump(b: Pick<Batches, 'paint' | 'steel' | 'plates'>, colliders: THREE.BufferGeometry[]): void {
  const { x, z } = PUMP;
  b.steel.cyl(0.34, 0.38, 0.07, x, 0.05, z, 0x3a4048, 24);
  b.paint.cyl(0.21, 0.23, 0.78, x, 0.12, z, RED, 24);
  for (const y of [0.16, 0.5, 0.84]) b.steel.cyl(0.245, 0.245, 0.05, x, y, z, STEEL, 24);
  b.steel.cyl(0.07, 0.11, 0.08, x, 0.89, z, STEEL, 16);
  // the hose runs into the thick wall of the ventricle
  const hose = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.2, 0.22, 0], [0.42, 0.3, 0.02], [0.52, 0.32, -0.35], [0.4, 0.42, -0.85], [0.2, 0.5, -1.25]].map((p) => new THREE.Vector3(x + p[0], p[1], z + p[2]))), 24, 0.055, 10);
  b.paint.add(hose, 0x7c2338);
  b.plates.add(0.3, 0.16, [x - 0.17, 0.66, z + 0.17], (c, w, h) => {
    c.fillStyle = '#f6efe2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#7c1638';
    c.font = `800 ${Math.round(h * 0.62)}px "Baloo 2", system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('PUMP', w / 2, h * 0.55);
  }, { ry: -Math.PI / 4, px: 520 });
  colliders.push(cylinderCollider(x, z, 0.36, 1.5));
}

/** a dark screen before the eyes, for the moment in which the scene changes (the digestive coaster in gut.ts has one too) */
export class Veil {
  readonly mesh: THREE.Mesh;
  private readonly u = { on: { value: 0 } };
  constructor(name = 'blood-run-veil') {
    const m = new THREE.ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform float on; void main() { gl_FragColor = vec4(0.06, 0.004, 0.008, on); }',
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1000;
    this.mesh.visible = false;
  }
  set(k: number): void {
    this.u.on.value = k;
    this.mesh.visible = k > 0.004;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.removeFromParent();
  }
}

export class Coaster {
  /** the part of the pump that is pushed down */
  readonly plunger: THREE.Mesh;
  /** true from the dark of the aorta until the cell is home: only the vessels are drawn */
  riding = false;
  ride: Ride | null = null;
  host: Host | null = null;
  private world: World | null = null;
  private veil: Veil | null = null;
  private veiled = 0;
  private haze: { fog: THREE.Scene['fog']; background: THREE.Scene['background'] } | null = null;
  /** seconds since the student began to get in, or −1 */
  private hop = -1;
  private readonly from = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private seated = false;
  /** seconds since the cell left the platform, or −1 */
  private run = -1;

  constructor(private readonly h: HallCtx, private readonly car: THREE.Group, material: THREE.Material) {
    const m = new Mesher();
    m.add(new THREE.CylinderGeometry(0.035, 0.035, GRIP.up - 0.7, 12).translate(0, (GRIP.up + 0.7) / 2 - GRIP.up, 0), STEEL);
    m.add(limb([[-0.36, 0, 0, 0.055], [-0.2, 0, 0, 0.062], [0.2, 0, 0, 0.062], [0.36, 0, 0, 0.055]], 14, 12), YELLOW);
    m.add(new THREE.SphereGeometry(0.075, 14, 10), STEEL);
    this.plunger = m.build('body-pump-grip', material);
    this.plunger.castShadow = true;
    this.plunger.position.set(PUMP.x, GRIP.up, PUMP.z);
    this.plunger.rotation.y = -Math.PI / 5;
  }

  /** the plunger's place, 0 up to 1 pushed right down */
  setPump(k: number): void {
    this.plunger.position.y = GRIP.up - GRIP.stroke * k;
  }
  /** a place on the plunger's way, for a hand that follows it */
  get grip(): { top: THREE.Vector3; stroke: number } {
    return { top: new THREE.Vector3(PUMP.x, GRIP.up, PUMP.z), stroke: GRIP.stroke };
  }

  /** The student gets into the cell, and the vessels begin to be built. */
  board(world: World, aspect: () => number): void {
    if (this.world) this.leave();
    this.world = world;
    const p = this.host!.player;
    this.from.copy(p.position);
    this.hop = 0;
    this.seated = false;
    p.kinematic = true;
    this.setPump(0);
    this.park();
    const q = this.h.ctx.quality;
    this.ride = new Ride({ pores: this.h.mats.stone.normalMap, density: q.density, calm: this.h.ctx.reducedMotion, aspect });
    this.veil = new Veil();
    this.veil.set(0);
    world.dynamic.add(this.veil.mesh);
  }

  private park(): void {
    this.run = -1;
    this.car.position.set(COASTER.car.x, COASTER.car.y, COASTER.car.z);
  }

  /** the student's character: in the air on the way in, then on the seat */
  me(): { position: THREE.Vector3; facing: number; pose: null } {
    if (this.hop < 0) return { position: this.at.set(STAND.x, 0, STAND.z), facing: STAND.yaw, pose: null };
    const k = smooth(0, HOP, this.hop);
    if (this.seated) return { position: this.at.copy(this.car.position), facing: COASTER.car.yaw, pose: null };
    this.at.lerpVectors(this.from, this.car.position, k);
    this.at.y += Math.sin(k * Math.PI) * 0.75;
    return { position: this.at, facing: STAND.yaw + (COASTER.car.yaw - STAND.yaw) * k, pose: null };
  }

  /** The pump is down: the cell shoots off into the aorta. */
  depart(): void {
    this.sit();
    this.run = 0;
  }
  /** seconds since the start, or −1 */
  get gone(): number {
    return this.run;
  }

  /** How dark it is before the eyes, 0 to 1. */
  dim(k: number): void {
    this.veiled = k;
    this.veil?.set(k);
  }
  get dark(): number {
    return this.veiled;
  }

  /** Out of the museum and into the vessels. */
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

  /** Back to the platform, with the student still in the cell. */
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

  /** Everything put back as it was, and the student on the platform. */
  leave(): void {
    if (!this.world) return;
    if (this.riding) this.exit();
    this.ride?.dispose();
    this.ride = null;
    this.veil?.dispose();
    this.veil = null;
    this.veiled = 0;
    this.world = null;
    this.hop = -1;
    this.seated = false;
    this.park();
    this.setPump(0);
    const p = this.host?.player;
    if (!p) return;
    p.seat = null;
    p.kinematic = false;
    p.teleport(STAND.x, STAND.z, STAND.yaw);
  }

  /** light and air while the ride runs */
  get air(): Partial<Atmosphere> | null {
    return this.riding ? (this.ride?.air ?? null) : null;
  }

  private sit(): void {
    if (this.seated || !this.host) return;
    this.seated = true;
    this.hop = HOP;
    this.host.player.seat = this.car;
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
    // the vessels are built a little at a time while the student reads the rules
    if (this.ride && !this.ride.built && this.ride.prepare(7)) this.h.ctx.renderer.compile(this.ride.object, this.host!.camera, this.world.scene);
    if (this.run >= 0 && !this.riding) {
      this.run += dt;
      this.car.position.z = COASTER.car.z - Math.min(0.5 * THRUST * this.run * this.run, 6.4);
    }
    // the rest of the game goes by where the student is: on the seat
    p.position.set(this.seated ? this.car.position.x : p.position.x, 0, this.seated ? COASTER.car.z : p.position.z);
  }

  dispose(): void {
    this.leave();
    this.plunger.geometry.dispose();
  }
}

/** The view of the platform before the start and after the ride. */
export function platformShot(narrow: boolean): CameraShot {
  const at = (b: number, y: number, v: number): THREE.Vector3 => new THREE.Vector3(east(b), y, north(v));
  return narrow ? { position: at(5.6, 4.6, 74.2), target: at(9.3, 0.9, 78.4), fov: 62 } : { position: at(5.7, 3.1, 75.3), target: at(9.35, 0.95, 78.3), fov: 56 };
}
