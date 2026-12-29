// Space, as the launch pad shows it. The student is launched here from the station "Is there gravity in space?" and from the
// game "Put it in orbit". It is a set of its own, 3 km over the pad and closed off by a dark sphere: the Earth with its real
// coastlines, the stars, the top of the rocket with the crew capsule, a satellite, and a place for the student to float.
//
// Nothing of it is built before someone is about to fly. It is drawn only while it is used.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import { clamp, lerp, smooth, TAU } from '../../core/math';
import { glowTex } from '../../core/textures';
import type { CameraShot, Ctx, Host, Lamp } from '../../core/types';
import type { Globe } from '../../films/kit/globe';
import { ROCKET } from './layout';
import type { Launcher } from './vehicle';

/** the name of the rig in World.rigs */
export const SPACE_RIG = 'rocket-space';
/** the middle of the set, over the pad */
const HIGH = 3000;
/** how far off the dark sphere, the stars and the Earth's centre are, in metres of the set (the camera sees 700 m) */
const DOME = 440;
const STARS = 400;
const TO_EARTH = 300;
/** Singapore: the Earth turns this side to the student */
export const SINGAPORE = { lat: 1.35, lon: 103.8 } as const;

const paint = (list: [THREE.BufferGeometry, number][]): THREE.BufferGeometry => merge(list.map(([g, c]) => tint(g, c)));
const solid = (o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05, fog: false, ...o });

/** What the student wears: a clear helmet on a ring, and the pack with the air on the back. */
export function buildSuit(): { helmet: THREE.Object3D; pack: THREE.Object3D } {
  const helmet = new THREE.Group();
  helmet.name = 'space-helmet';
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.205, 24, 16), new THREE.MeshStandardMaterial({ color: 0xdff1ff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.17, depthWrite: false, fog: false }));
  glass.position.set(0, 0.085, 0.005);
  glass.renderOrder = 3;
  const ring = new THREE.Mesh(
    paint([
      [place(new THREE.TorusGeometry(0.128, 0.022, 8, 28), 0, -0.075, 0, Math.PI / 2), 0xdfe3e6],
      [place(new THREE.SphereGeometry(0.212, 20, 8, Math.PI * 1.06, Math.PI * 0.88, 0.62, 1.35), 0, 0.085, -0.004), 0xf4f4f0],
      [place(new THREE.BoxGeometry(0.03, 0.03, 0.075), 0.205, 0.12, 0.02), 0xc2512f],
      [place(new THREE.BoxGeometry(0.03, 0.03, 0.075), -0.205, 0.12, 0.02), 0xc2512f],
    ]),
    solid({ side: THREE.DoubleSide }),
  );
  helmet.add(ring, glass);
  const pack = new THREE.Mesh(
    paint([
      [place(new THREE.BoxGeometry(0.33, 0.44, 0.16), 0, -0.05, -0.2), 0xf4f4f0],
      [place(new THREE.BoxGeometry(0.34, 0.05, 0.17), 0, 0.09, -0.2), 0xc2512f],
      [place(new THREE.BoxGeometry(0.16, 0.13, 0.05), 0, -0.1, 0.125), 0xe6e9ea],
      [place(new THREE.BoxGeometry(0.03, 0.03, 0.02), -0.045, -0.075, 0.156), 0x58d68d],
      [place(new THREE.BoxGeometry(0.03, 0.03, 0.02), 0, -0.075, 0.156), 0xffc21a],
      [place(new THREE.BoxGeometry(0.03, 0.03, 0.02), 0.045, -0.075, 0.156), 0xd8402c],
      ...[-1, 1].map((s): [THREE.BufferGeometry, number] => [place(new THREE.TorusGeometry(0.12, 0.02, 5, 14, Math.PI), s * 0.1, 0.06, -0.02, 0, Math.PI / 2, 0, [1.05, 0.98, 1]), 0xdfe3e6]),
    ]),
    solid(),
  );
  pack.name = 'space-pack';
  return { helmet, pack };
}

/** A small satellite: a gold box with two blue panels and a dish. About 1.5 m from tip to tip. */
export function buildSatellite(): THREE.Object3D {
  const cells: [THREE.BufferGeometry, number][] = [];
  for (const s of [-1, 1]) {
    cells.push([place(new THREE.BoxGeometry(0.52, 0.3, 0.02), s * 0.5, 0, 0), 0x1f4fa0]);
    for (const k of [-0.13, 0, 0.13]) cells.push([place(new THREE.BoxGeometry(0.012, 0.3, 0.026), s * 0.5 + k, 0, 0), 0xb9c7dd]);
    cells.push([place(new THREE.BoxGeometry(0.12, 0.03, 0.03), s * 0.2, 0, 0), 0xb9bfc7]);
  }
  const mesh = new THREE.Mesh(
    paint([
      [new THREE.BoxGeometry(0.3, 0.34, 0.3), 0xd9a531],
      [place(new THREE.BoxGeometry(0.31, 0.05, 0.31), 0, 0.1, 0), 0xf1f0ea],
      [place(new THREE.SphereGeometry(0.15, 16, 6, 0, TAU, 0, 1.1), 0, -0.29, 0), 0xf1f0ea],
      [place(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), 0, -0.24, 0), 0x5a616b],
      ...cells,
    ]),
    solid({ side: THREE.DoubleSide, roughness: 0.45 }),
  );
  mesh.name = 'satellite';
  return mesh;
}

/** The top of the rocket: the second stage with its engine, and the crew capsule, along +y. The stage falls behind when it is empty. */
function buildCraft(): { object: THREE.Group; stage: THREE.Object3D; flame: THREE.Mesh; wings: THREE.Object3D } {
  const object = new THREE.Group();
  const [white, dark, grey, red] = [0xf1f0ea, 0x2c3038, 0xb9bfc7, 0xc2512f];
  const tube = (r0: number, r1: number, y0: number, y1: number, c: number): [THREE.BufferGeometry, number] => [place(new THREE.CylinderGeometry(r1, r0, y1 - y0, 28), 0, (y0 + y1) / 2, 0), c];
  const windows: [THREE.BufferGeometry, number][] = [0, 0.8, -0.8].map((a) => [new THREE.CircleGeometry(0.17, 16).rotateX(-0.38).translate(0, 1.05, 1.13).rotateY(a), 0x1b2430]);
  const capsule = new THREE.Mesh(
    paint([
      tube(1.5, 1.5, -1.5, 0, grey),
      tube(1.52, 1.52, -0.1, 0.06, dark),
      tube(1.5, 0.72, 0, 1.95, white),
      tube(0.72, 0.72, 1.95, 2.2, dark),
      tube(1.12, 1.02, 0.94, 1.18, red),
      ...windows,
    ]),
    solid({ side: THREE.DoubleSide }),
  );
  const wings = new THREE.Mesh(
    paint([-1, 1].flatMap((s): [THREE.BufferGeometry, number][] => [
      [place(new THREE.BoxGeometry(0.5, 0.06, 0.06), s * 1.7, -0.9, 0), grey],
      ...[0, 1, 2].flatMap((k): [THREE.BufferGeometry, number][] => [
        [place(new THREE.BoxGeometry(0.92, 1.1, 0.03), s * (2.42 + k), -0.9, 0), 0x1f4fa0],
        [place(new THREE.BoxGeometry(0.02, 1.1, 0.04), s * (2.42 + k), -0.9, 0), 0xb9c7dd],
        [place(new THREE.BoxGeometry(0.92, 0.02, 0.04), s * (2.42 + k), -0.9, 0), 0xb9c7dd],
      ]),
    ])),
    solid({ roughness: 0.4 }),
  );
  const stage = new THREE.Group();
  stage.add(
    new THREE.Mesh(paint([tube(1.5, 1.5, -8.2, -2.3, white), tube(1.5, 1.5, -2.3, -1.5, dark), tube(1.51, 1.51, -7.6, -7.2, red), tube(0.85, 0.35, -9.5, -8.2, 0x3b3f46)]), solid()),
  );
  // the exhaust in empty space spreads out wide and is faint
  const flame = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 2.6, 7, 20, 6, true).translate(0, -13, 0),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
  );
  const p = flame.geometry.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = clamp((p.getY(i) + 16.5) / 7, 0, 1) ** 2;
    col.set([0.95 * k, 0.62 * k, 0.4 * k], i * 3);
  }
  flame.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  stage.add(flame);
  object.add(capsule, wings, stage);
  return { object, stage, flame, wings };
}

/** Lines of the field round the Earth, in Earth radii: straight at its centre from all sides, each with arrowheads that point the way the force acts. */
function buildField(): THREE.Object3D {
  const list: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const d = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const above = new THREE.Vector3(Math.cos(SINGAPORE.lon * (Math.PI / 180)), 0.02, -Math.sin(SINGAPORE.lon * (Math.PI / 180)));
  const n = 46;
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2;
    const a = i * 2.39996;
    d.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
    // none runs past the student, who is above Singapore: it would fill the picture
    if (d.dot(above) > 0.93) continue;
    q.setFromUnitVectors(up, d);
    const on = (g: THREE.BufferGeometry, r: number): THREE.BufferGeometry => g.translate(0, r, 0).applyQuaternion(q);
    list.push(on(new THREE.CylinderGeometry(0.012, 0.007, 2.6, 5, 1, true), 2.32));
    for (const r of [1.32, 2.1, 3.1]) list.push(on(new THREE.ConeGeometry(0.034, 0.12, 7).rotateX(Math.PI), r));
  }
  const mesh = new THREE.Mesh(merge(list), new THREE.MeshBasicMaterial({ color: 0x35c8ec, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  mesh.name = 'field-lines';
  return mesh;
}

export class SpaceSet {
  readonly object = new THREE.Group();
  /** the soles of the floating student's feet: their character sits on this */
  readonly body = new THREE.Object3D();
  readonly craft = buildCraft();
  readonly ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshStandardMaterial({ color: 0xf2b21b, roughness: 0.5, fog: false }));
  readonly satellite = buildSatellite();
  readonly suit = buildSuit();
  /** what a game puts here of its own */
  readonly own = new THREE.Group();
  /** the way from the student to the Earth's centre */
  readonly down = new THREE.Vector3(0, -1, 0);
  /** how far the student has left the middle of the set (the float out of the capsule), and how much they turn over on the way */
  readonly off = new THREE.Vector3();
  tumble = 0;
  /** 0 to 1: how far each hand reaches out */
  readonly reach = { left: 0, right: 0 };
  private readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private readonly field = buildField() as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly glow: THREE.Sprite;
  private clock = 0;
  private wear: Host | null = null;

  constructor(readonly globe: Globe, private readonly stars: THREE.Points, private readonly still: boolean) {
    this.object.name = 'space';
    this.object.position.set(ROCKET.x, HIGH, ROCKET.z);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(DOME, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, fog: false, toneMapped: false }));
    this.dome.renderOrder = -8;
    stars.renderOrder = -7;
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(128), color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.glow.scale.setScalar(5);
    this.glow.position.set(0, -10.2, 0);
    this.craft.stage.add(this.glow);
    globe.object.add(this.field);
    this.object.add(this.dome, stars, globe.object, this.craft.object, this.ball, this.satellite, this.body, this.own);
    // nothing of it is ever culled by the size it has at rest: it is only here while it is in the picture
    this.object.traverse((o) => (o.frustumCulled = false));
    this.object.visible = false;
    this.hideAll();
  }

  hideAll(): void {
    this.craft.object.visible = this.ball.visible = this.satellite.visible = false;
    // behind every camera of the set
    this.body.position.set(0, 0, 360);
    this.body.rotation.set(0, 0, 0);
    this.lines(0);
  }

  /** The sky: 1 is the blue of the day, 0 the black of space with its stars. */
  sky(blue: number): void {
    this.dome.material.color.setRGB(0.2 * blue, 0.42 * blue, 0.78 * blue);
    (this.stars.material as THREE.ShaderMaterial).uniforms.bright.value = (1 - smooth(0, 0.7, blue)) * 1.1;
  }

  /** How plainly the field lines are drawn, 0 to 1. */
  lines(k: number): void {
    this.field.visible = k > 0.01;
    this.field.material.opacity = 0.55 * k;
  }

  /**
   * The Earth as it looks from `x` Earth radii away from its centre, which lies the way `down` points. It is at its true
   * size in the sky. The place that is straight below the student is `lat`, `lon`, and north is towards `north`.
   */
  earth(x: number, down: THREE.Vector3, north: THREE.Vector3, lat: number = SINGAPORE.lat, lon: number = SINGAPORE.lon): void {
    this.down.copy(down).normalize();
    const g = this.globe.object;
    g.position.copy(this.down).multiplyScalar(TO_EARTH);
    g.scale.setScalar(TO_EARTH / x);
    turnTo(g, this.down.clone().negate(), north, lat, lon);
  }

  /** The student floats at the middle of the set (plus `off`), turning a little all the time. */
  float(dt: number): void {
    this.clock += dt;
    const t = this.clock;
    const s = this.still ? 0 : 1;
    const e = new THREE.Euler(Math.sin(t * 0.37) * 0.13 * s + this.tumble, 0.62 + Math.sin(t * 0.23) * 0.32 * s, Math.sin(t * 0.31 + 1) * 0.16 * s + this.tumble * 0.35, 'YXZ');
    this.body.quaternion.setFromEuler(e);
    // it turns about the middle of the body, not about the feet
    const mid = 0.92;
    this.body.position.set(0, -mid, 0).applyQuaternion(this.body.quaternion);
    this.body.position.add(this.off);
    this.body.position.x += Math.sin(t * 0.41) * 0.06 * s;
    this.body.position.y += mid + Math.sin(t * 0.53) * 0.05 * s;
    if (this.wear) this.wear.player.flight = { pose: 'float', left: this.reach.left, right: this.reach.right };
  }

  /** The student's own character comes here in a spacesuit, or goes back to where the student stands. */
  take(host: Host | null): void {
    if (host === this.wear) return;
    if (this.wear) {
      this.wear.player.seat = null;
      this.wear.player.flight = null;
      this.suit.helmet.removeFromParent();
      this.suit.pack.removeFromParent();
    }
    this.wear = host;
    if (!host) return;
    host.player.seat = this.body;
    host.player.flight = { pose: 'float', left: 0, right: 0 };
    host.wear('head', this.suit.helmet);
    host.wear('chest', this.suit.pack);
  }

  /** The capsule beside the student, as it stands while they float. */
  park(): void {
    const c = this.craft;
    c.object.visible = true;
    c.stage.visible = false;
    c.wings.visible = true;
    c.object.position.set(1.7, 2.9, -5.2);
    c.object.rotation.set(-0.35, -0.5, -0.5);
  }

  /** For the engine: how hard it burns, 0 to 1. */
  burn(k: number, t: number): void {
    const f = this.craft.flame;
    f.visible = this.glow.visible = k > 0.02;
    (f.material as THREE.MeshBasicMaterial).opacity = k * (0.8 + (this.still ? 0 : 0.12 * Math.sin(t * 47)));
    (this.glow.material as THREE.SpriteMaterial).opacity = k * 0.8;
  }
}

/** Turn the globe so that a place faces `out` and north there is as near to `north` as it can be. */
export function turnTo(globe: THREE.Object3D, out: THREE.Vector3, north: THREE.Vector3, lat: number, lon: number): void {
  const rad = Math.PI / 180;
  const frame = (z: THREE.Vector3, n: THREE.Vector3): THREE.Matrix4 => {
    const x = new THREE.Vector3().crossVectors(n, z).normalize();
    return new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z);
  };
  // the place and the way north there, on the globe (the pole is +y, Greenwich is +x, see onGlobe)
  const p = new THREE.Vector3(Math.cos(lat * rad) * Math.cos(lon * rad), Math.sin(lat * rad), -Math.cos(lat * rad) * Math.sin(lon * rad));
  const from = frame(p, new THREE.Vector3(0, 1, 0));
  const to = frame(out.clone().normalize(), north);
  globe.quaternion.setFromRotationMatrix(to.multiply(from.transpose()));
}

export interface SpaceRig {
  host: Host | null;
  launcher: Launcher;
  /** the set, once it has been built */
  set: SpaceSet | null;
  /** Build the set, if that has not been done. */
  prepare(): Promise<SpaceSet>;
  /** Show the set, or put it away again. */
  show(on: boolean): void;
  readonly shown: boolean;
  lamps(): Lamp[];
}

export function buildSpace(ctx: Ctx, launcher: Launcher, into: () => THREE.Object3D): SpaceRig {
  let coming: Promise<SpaceSet> | null = null;
  const lamp: Lamp = { position: [ROCKET.x + 3, HIGH + 4, ROCKET.z + 5], colour: 0xfff4e2, intensity: 130, distance: 40 };
  const rig: SpaceRig = {
    host: null,
    launcher,
    set: null,
    prepare() {
      coming ??= Promise.all([import('../../films/kit/globe'), import('../../films/kit/points')]).then(([g, p]) => {
        const globe = g.makeGlobe(ctx, { sun: new THREE.Vector3(0.55, 0.65, 0.6) });
        rig.set = new SpaceSet(globe, p.stars({ radius: STARS, faint: ctx.quality.name === 'low' ? 1200 : 2600 }), ctx.reducedMotion);
        into().add(rig.set.object);
        return rig.set;
      });
      return coming;
    },
    show(on) {
      if (rig.set) rig.set.object.visible = on;
    },
    get shown() {
      return !!rig.set?.object.visible;
    },
    lamps: () => [lamp],
  };
  return rig;
}

/* ------------------------------------------------------------------ the launch */

export type LaunchStage = 'wait' | 'count' | 'climb' | 'space' | 'out' | 'done';

/** seconds of each part of the launch */
export const LAUNCH = { count: 3.4, climb: 6, space: 7.5, out: 4 } as const;
/** the way to the Earth's centre while the rocket climbs: almost straight down, and behind it */
const BELOW = new THREE.Vector3(-0.12, -0.86, -0.5);
/** …and while the student floats, for a distance in Earth radii: always so that the edge of the Earth is in the picture */
export function towards(x: number, out: THREE.Vector3): THREE.Vector3 {
  const size = Math.asin(1 / x);
  const off = Math.min(1.1, size + lerp(0.34, 0.2, smooth(2.5, 7, x)));
  const s = Math.sin(off);
  return out.set(-0.4 * s, -0.917 * s, -Math.cos(off));
}
export const NORTH = new THREE.Vector3(0.1, 0.25, -1);

/**
 * The launch: the count, the climb from the pad with the museum falling away below, the sky turning black, the empty stage
 * left behind, and the student floating out of the capsule. `shot` is one object that the camera follows.
 */
export class Launch {
  stage: LaunchStage = 'wait';
  /** seconds since this stage began */
  since = 0;
  readonly shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 55 };
  private set: SpaceSet | null = null;
  private time = 0;
  private counted = 0;
  private readonly at = new THREE.Vector3();

  constructor(private readonly rig: SpaceRig, private readonly o: LaunchVoice) {
    void rig.prepare().then((s) => (this.set = s));
  }

  /** the figure of the count: 3, 2, 1, or null */
  get count(): number | null {
    return this.stage === 'count' ? Math.max(1, 3 - Math.floor(this.since / 1.1)) : null;
  }
  /** one line on what is happening */
  get says(): string {
    if (this.stage === 'wait') return this.rig.launcher.home ? 'Getting ready for the launch.' : 'The rocket is flying back to its table. It launches again in a moment.';
    if (this.stage === 'count') return `${this.count} …`;
    if (this.stage === 'climb') return 'Lift-off! The thrust is greater than the weight, so the rocket accelerates upwards.';
    if (this.stage === 'space') return this.since < 3.6 ? 'Above most of the air the sky turns black, even by day. The rocket has turned to fly along the Earth: that is where most of its speed is needed.' : 'The engine is off and the empty stage is left behind. The capsule goes round the Earth at 7.7 km/s, 400 km up.';
    return 'You float!';
  }
  get done(): boolean {
    return this.stage === 'done';
  }

  skip(): void {
    if (!this.set || this.done) return;
    this.enter('out');
    this.since = LAUNCH.out;
  }

  private enter(s: LaunchStage): void {
    this.stage = s;
    this.since = 0;
    if (s === 'climb') this.o.sound('whoosh');
    if (s === 'space') {
      this.rig.launcher.release();
      this.rig.show(true);
      this.set!.take(this.rig.host);
      const c = this.set!.craft;
      c.object.visible = c.stage.visible = true;
      c.stage.position.set(0, 0, 0);
      c.wings.visible = false;
    }
    if (s === 'out') {
      this.rig.launcher.release();
      this.rig.show(true);
      this.set!.take(this.rig.host);
      this.set!.park();
    }
  }

  /** The view of the floating student: closer on a wide window, further back on a tall one. */
  static view(aspect: number, shot: CameraShot): void {
    const tall = aspect < 1;
    shot.position.set(ROCKET.x + (tall ? 0.15 : 0.5), HIGH + 1.25, ROCKET.z + (tall ? 5.4 : 4.6));
    shot.target.set(ROCKET.x, HIGH + 0.95, ROCKET.z);
    shot.fov = tall ? 56 : 48;
  }

  update(dt: number, aspect: number): void {
    this.time += dt;
    this.since += dt;
    const { launcher } = this.rig;
    const { position: p, target: q } = this.shot;
    const tall = aspect < 1;
    const [x, z] = [ROCKET.x, ROCKET.z];
    if (this.stage === 'wait' || this.stage === 'count') {
      // from the floor of the bowl, looking up at the whole rocket
      p.set(x + 25, 3.2, z - 31);
      q.set(x, 24, z);
      this.shot.fov = 62;
      if (this.stage === 'wait' && this.set && launcher.home && this.since > 0.6) this.enter('count');
      if (this.stage === 'count') {
        if (this.count !== this.counted) {
          this.counted = this.count!;
          this.o.sound('tick');
        }
        launcher.fly(0, smooth(1.9, LAUNCH.count, this.since));
        if (this.since >= LAUNCH.count) this.enter('climb');
      }
      return;
    }
    if (this.stage === 'climb') {
      const h = 5.6 * this.since * this.since;
      launcher.fly(h, 1);
      launcher.point(20, this.at);
      // first from below, then from beside and above, so that the museum falls away underneath
      const k = smooth(1.3, 4.6, this.since);
      const d = tall ? lerp(1, 1.6, k) : 1;
      p.set(x + lerp(25, 30, k) * d, lerp(3.2, this.at.y + 30, k), z + lerp(-31, 34, k) * d);
      q.copy(this.at).setY(lerp(24 + h * 0.8, this.at.y - 6, k));
      this.shot.fov = lerp(62, 58, k);
      if (this.since >= LAUNCH.climb) this.enter('space');
      return;
    }
    const set = this.set!;
    if (this.stage === 'space') {
      const t = this.since;
      const c = set.craft;
      set.sky(1 - smooth(0.2, 2.8, t));
      set.earth(lerp(1.022, 1.063, smooth(0, LAUNCH.space, t)), BELOW, NORTH, SINGAPORE.lat + 4 - t * 0.5, SINGAPORE.lon - 7 + t * 1.6);
      // it leans over to fly along the Earth
      const lean = smooth(0, 3.4, t);
      c.object.position.set(0, lerp(-1, 1.5, lean), 0);
      c.object.rotation.set(-0.2 * lean, 0.3, lerp(-0.35, -1.25, lean));
      set.burn(1 - smooth(3.4, 3.8, t), this.time);
      const gone = Math.max(0, t - 4.1);
      c.stage.position.set(0, -gone * gone * 0.45 - gone * 0.8, 0);
      c.stage.rotation.z = gone * 0.05;
      c.wings.visible = t > 5;
      c.wings.scale.x = lerp(0.35, 1, smooth(5, 6.6, t));
      const back = tall ? 1.75 : 1;
      p.set(x + 4 * back, HIGH + 5.5, z + 17 * back);
      q.set(x - 2, HIGH - 1.2, z);
      this.shot.fov = 52;
      if (t > 4 && this.counted !== -1) {
        this.counted = -1;
        this.o.sound('thud');
      }
      if (t >= LAUNCH.space) this.enter('out');
      return;
    }
    // the student comes out of the capsule and drifts to the middle of the picture
    const k = this.still ? 1 : smooth(0, LAUNCH.out, this.since);
    set.sky(0);
    set.earth(1.063, towards(1.063, this.at), NORTH);
    set.off.set(1.05, 1.9, -4).multiplyScalar((1 - k) ** 2);
    set.tumble = (1 - k) * -1.1;
    set.float(dt);
    Launch.view(aspect, this.shot);
    if (this.stage === 'out' && this.since >= LAUNCH.out) this.stage = 'done';
  }

  private get still(): boolean {
    return this.o.reducedMotion;
  }

  stop(): void {
    this.rig.launcher.release();
    if (this.set) {
      this.set.take(null);
      this.set.hideAll();
    }
    this.rig.show(false);
  }
}

/** what the launch needs of the station or the game that shows it */
export interface LaunchVoice {
  sound(name: 'tick' | 'whoosh' | 'thud'): void;
  reducedMotion: boolean;
}

