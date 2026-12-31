// Third-person player: a capsule that slides against the hall's collision mesh (three-mesh-bvh),
// and a follow camera on a boom that shortens when something is in the way.
import * as THREE from 'three';
import type { ExtendedTriangle, MeshBVH } from 'three-mesh-bvh';
import type { InputFrame } from '../core/input';
import { clamp, damp, lerpAngle, smooth } from '../core/math';
import type { CameraLimit, CameraShot, SwimWater } from '../core/types';

export const PLAYER_RADIUS = 0.3;
export const PLAYER_HEIGHT = 1.7;
const GRAVITY = -24;
/** Setting off, the student walks; on a longer way the walk becomes an easy jog, and Shift is a run. On a phone, where
 * the way across the museum is long for a thumb, the stick pushed to its edge is a sprint. All in m/s. */
const STROLL_SPEED = 1.9;
const WALK_SPEED = 3.2;
const RUN_SPEED = 5.6;
const SPRINT_SPEED = 9;
/** seconds of walking after which the pace begins to pick up, and has picked up */
const PICK_UP = [0.6, 1.5] as const;
/** how fast the way and the speed can change, in m/s²: setting off or turning, gathering speed for a run, stopping, and off the ground */
const PUSH = { go: 17, gain: 9, stop: 13, air: 8 };
/** how fast the body comes round to the way it goes: the quickness of a spring that does not overshoot, and its limit in radians a second */
const COME_ROUND = 13;
const COME_ROUND_MAX = 11;
const JUMP_SPEED = 6.4;
/** a jump asked for this many seconds before the feet touch the ground is made as they do, so that no press is lost on the run */
const JUMP_WAITS = 0.15;
/** a tap of a finger on ground further off than this, in metres, sends the student there at a run */
const RUN_THERE = 3;
/** and while it is still further off than this they sprint */
const SPRINT_THERE = 6;
/** the longest way made between two looks at what is in the way, in metres: well under the student's own radius */
const STRIDE = 0.12;
const LOOK_HEIGHT = 1.45;
/** only what pushes up at least this much holds the student: at the top of a jump a wall is no floor to jump from again */
const FLOOR = 0.35;
/** ground that is no steeper than this (the upright part of what it pushes with: 41 degrees) is walked on: nobody slides down it standing still, and the feet keep to it on the way down */
const GENTLE = 0.75;
/** how far the view tilts, in radians: down on the student from above, and up at the sky */
const PITCH_DOWN = 1.4;
const PITCH_UP = -1.45;
/**
 * Looking up, the camera itself goes no lower than this angle below the head (it would be in the ground). From there
 * on it stays where it is and only turns up, so the top of the rocket and the stars overhead come into view.
 */
const LOWEST = -0.2;
/** the camera keeps at least this far above the ground the student stands on */
const CAMERA_CLEAR = 0.25;
/**
 * How far the camera keeps off what stands behind the student: `OFF` where there is room for it, `ROOM` behind their
 * head or more. With their back to a wall there is none: it then comes closer to them, and to `CLOSEST` from the wall
 * (just more than the camera's near edge), so that it is never in the wall or behind it, where another room would be
 * seen or the outdoors would be missing. Nearer than `IN_HEAD` it looks out of the student's own head, so they are not
 * drawn until it is `OUT_OF_HEAD` again.
 */
const OFF = 0.3;
const CLOSEST = 0.14;
const ROOM = 0.6;
const IN_HEAD = 0.57;
const OUT_OF_HEAD = 0.8;
/** how fast the keys turn the view (Q and R, and the left and right arrows), and how fast the up and down arrows tilt it, in radians a second */
const TURN_SPEED = 1.9;
const TILT_SPEED = 1.2;

export interface LookSettings {
  sensitivity: number;
  invert: boolean;
  reducedMotion: boolean;
}

export class Player {
  /** feet, world space */
  readonly position = new THREE.Vector3();
  /** which way the body faces, radians about y (0 = +z) */
  facing = 0;
  /** how fast the student really gets along the ground, in m/s, for the walk animation: nothing when a wall stops them */
  speed = 0;
  grounded = true;
  /** true while a panel, dialogue or station owns the player */
  frozen = false;
  /** true while something else carries the player (a lift, a vehicle): the controller leaves the position alone */
  kinematic = false;
  /** the camera passes through walls: for the moments beside a parked helicopter or balloon, whose own shell would push it inside */
  freeCamera = false;
  /** a seat on something that moves (a ride): the character sits there and follows it, tilt included */
  seat: THREE.Object3D | null = null;
  /** both arms in the air, as on a ride's drop */
  armsUp = false;
  /** in the air under a parachute, in a basket …: how the character holds itself (see Host.player.flight) */
  flight: { pose: 'fall' | 'hang' | 'stand' | 'float'; left: number; right: number } | null = null;
  /** water the student is swimming in (set by a hall), or null on land */
  swim: SwimWater | null = null;
  /** while swimming: how far the body lies forward, in radians from upright, and how hard the legs kick, 0..1 */
  swimTilt = 0;
  swimKick = 0;
  /** 1 on Earth. A hall may change it while the student is in a low-gravity room. */
  gravityScale = 1;
  /** 1 on foot. A hall may slow the student down, e.g. wading under water. */
  speedScale = 1;
  /** false in a race on foot, where a thumb must be no faster than a key */
  sprints = true;

  /**
   * Looking through the student's own eyes, from a seat in the dome theatre: the height of the eyes over the feet and the
   * lens in degrees. The wheel zooms the lens. Null: the camera follows from behind, as usual.
   */
  eyes: { height: number; fov: number } | null = null;
  /** A hall may stop the camera at something that stops nobody on foot: how far it may hang from the head on that side. */
  cameraLimit: CameraLimit | null = null;

  /**
   * A place may lift the view to something high up, as the main building does to the lit sign over its hall of honours:
   * the pitch to look with (0 is level), or null. The camera stays where it is and only looks up. Students who then tilt
   * the view themselves have their way until the place lets go.
   */
  tilt: number | null = null;
  /** how far the view is lifted now, in radians */
  private lift = 0;
  private ownTilt = false;

  camYaw = 0;
  camPitch = 0.3;
  camDist = 5.4;
  look: LookSettings = { sensitivity: 1, invert: false, reducedMotion: false };

  private vy = 0;
  /** where the student is heading and how fast, over the ground: it takes a moment to change */
  private readonly velocity = { x: 0, z: 0 };
  /** how fast the body turns, in radians a second */
  private turnV = 0;
  /** seconds since the student set off */
  private going = 0;
  private readonly swimV = new THREE.Vector3();
  /** the camera eases between its land and its swimming rules: 0 on land, 1 in the water */
  private swimCam = 0;
  private wasWater: SwimWater | null = null;
  private air = 0;
  /** seconds for which a jump that was asked for still counts */
  private wantJump = 0;
  private goal: THREE.Vector3 | null = null;
  /** the student runs to the goal */
  private hurry = false;
  private stuck = 0;
  /** the corners of a way round something that stands before the goal, and how often one was looked for */
  private readonly round: THREE.Vector3[] = [];
  private rounds = 0;
  private boom = 5.4;
  /** with a wall close behind the student the camera has come into their head */
  private inHead = false;
  private shot: CameraShot | null = null;
  private shotOn = false;
  private shotMix = 0;
  private baseFov = 60;
  /** 0 behind the student, 1 in their eyes; and the last pair of eyes, for the way back */
  private eyeMix = 0;
  private lastEyes = { height: 1.2, fov: 60 };

  private readonly seg = new THREE.Line3();
  private readonly box = new THREE.Box3();
  private readonly triPoint = new THREE.Vector3();
  private readonly capPoint = new THREE.Vector3();
  private readonly tmp = new THREE.Vector3();
  private readonly tmp2 = new THREE.Vector3();
  private readonly head = new THREE.Vector3();
  private readonly aim = new THREE.Vector3();
  private readonly ray = new THREE.Ray();
  private readonly followPos = new THREE.Vector3();

  constructor(private collision: THREE.Mesh, readonly camera: THREE.PerspectiveCamera) {
    this.baseFov = camera.fov;
  }

  private get bvh(): MeshBVH {
    return (this.collision.geometry as THREE.BufferGeometry & { boundsTree: MeshBVH }).boundsTree;
  }

  setCollision(mesh: THREE.Mesh): void {
    this.collision = mesh;
  }

  teleport(x: number, z: number, yaw = this.facing, y = 0): void {
    this.position.set(x, y, z);
    this.facing = yaw;
    this.camYaw = yaw + Math.PI;
    this.vy = 0;
    this.goal = null;
    this.halt();
    // a teleport takes the student out of the water
    this.swim = null;
    this.flight = null;
    this.swimV.set(0, 0, 0);
    this.swimCam = 0;
    this.wasWater = null;
  }

  /** Come to a stop at once. */
  private halt(): void {
    this.speed = 0;
    this.velocity.x = 0;
    this.velocity.z = 0;
    this.turnV = 0;
    this.going = 0;
  }

  /** Go to a point on the ground (click or tap to move), at a walk or, if it is some way off, at a run: straight there, and round a thing that stands in the way. */
  walkTo(point: THREE.Vector3 | null, run = false): void {
    this.goal = point ? point.clone() : null;
    this.hurry = run && !!point && point.distanceTo(this.position) > RUN_THERE;
    this.stuck = 0;
    this.round.length = 0;
    this.rounds = 0;
  }

  /** Is there room to walk along a straight line? Looked at along both shoulders, at the height of the shins and of the chest. */
  private roomTo(from: THREE.Vector3, x: number, z: number, length: number): boolean {
    for (const side of [-0.24, 0.24])
      for (const up of [0.4, 1.1]) {
        this.ray.origin.set(from.x - z * side, from.y + up, from.z + x * side);
        this.ray.direction.set(x, 0, z);
        if (this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, length)) return false;
      }
    return true;
  }

  /** Something stands before the goal: a few steps to the side and past it, on the side where that is shorter. */
  private wayRound(goal: THREE.Vector3): void {
    this.rounds++;
    const p = this.position;
    const d = Math.hypot(goal.x - p.x, goal.z - p.z);
    const x = (goal.x - p.x) / d;
    const z = (goal.z - p.z) / d;
    // from a hand's breadth back, so that the thing touched now is not taken for one at the side
    const back = this.tmp.set(p.x - x * 0.12, p.y, p.z - z * 0.12);
    for (const off of [0.6, 1.1, 1.7, 2.4])
      for (const side of [1, -1]) {
        const corner = new THREE.Vector3(back.x - z * side * off, p.y, back.z + x * side * off);
        const past = Math.min(d, 4.5);
        if (!this.roomTo(back, -z * side, x * side, off + 0.3) || !this.roomTo(corner, x, z, past)) continue;
        this.round.push(corner, new THREE.Vector3(corner.x + x * past, p.y, corner.z + z * past));
        return;
      }
  }

  jump(): void {
    if (!this.frozen) this.wantJump = JUMP_WAITS;
  }

  /** Hand the camera to a fixed shot (a station view); null gives it back to the player. */
  setShot(shot: CameraShot | null): void {
    if (shot) this.shot = shot;
    this.shotOn = !!shot;
  }

  get inShot(): boolean {
    return this.shotOn;
  }

  /** true once the camera is so close behind the student's eyes that their own character must not be in the picture */
  get behindEyes(): boolean {
    return this.eyeMix > 0.35 || (this.inHead && this.shotMix < 0.3);
  }

  private easeTilt(dt: number, input: InputFrame): void {
    if (this.tilt === null) this.ownTilt = false;
    // a drag that goes up or down more than sideways is the student's own say (by the second, so that a slow finger has it too),
    // and so is the up or the down arrow
    else if (input.tilt !== 0 || Math.abs(input.lookY) > 60 * dt + 1.5 * Math.abs(input.lookX)) this.ownTilt = true;
    if (this.ownTilt) {
      // the view stays where they set it: the lift goes over into their own angle
      const d = this.lift * damp(2.4, dt);
      this.camPitch -= d;
      this.lift -= d;
      return;
    }
    const want = this.tilt === null || this.look.reducedMotion ? 0 : Math.max(0, this.camPitch - this.tilt);
    this.lift += (want - this.lift) * damp(2.4, dt);
    if (Math.abs(want - this.lift) < 0.002) this.lift = want;
  }

  /** Point on the ground under a screen position, or null if the ray misses the collision mesh. */
  groundAt(ndcX: number, ndcY: number): THREE.Vector3 | null {
    this.ray.origin.setFromMatrixPosition(this.camera.matrixWorld);
    this.ray.direction.set(ndcX, ndcY, 0.5).unproject(this.camera).sub(this.ray.origin).normalize();
    const hit = this.bvh.raycastFirst(this.ray, THREE.DoubleSide);
    if (!hit || hit.distance > 60) return null;
    const n = hit.face?.normal;
    if (n && n.y < 0.6) return null; // walls and steep faces are not walkable targets
    return hit.point.clone();
  }

  update(dt: number, input: InputFrame): void {
    // --- camera angles
    const k = 0.0045 * this.look.sensitivity;
    if (!this.inShot) {
      this.camYaw -= input.lookX * k + input.turn * TURN_SPEED * dt;
      // (an arrow key tilts the view as a drag that way does: up at the sky with the up arrow, unless the look is inverted)
      this.camPitch = clamp(this.camPitch + (input.lookY * k + input.tilt * TILT_SPEED * dt) * (this.look.invert ? -1 : 1), this.swim ? -1.1 : PITCH_UP, PITCH_DOWN);
      if (this.eyes) this.eyes.fov = clamp(this.eyes.fov * (1 + input.zoom * 0.08), 35, 90);
      else this.camDist = clamp(this.camDist * (1 + input.zoom * 0.1), 2.2, 14);
      this.easeTilt(dt, input);
    }

    if (this.swim && !this.kinematic) {
      this.updateSwim(dt, input, this.swim);
      return;
    }

    // --- wish direction, relative to the camera
    let mx = 0;
    let mz = 0;
    let target = 0;
    const mag = Math.min(1, Math.hypot(input.moveX, input.moveY));
    const vel = this.velocity;
    const run = input.run || (this.hurry && !!this.goal && mag <= 0.12);
    const dash = !this.sprints ? 0 : mag > 0.12 ? (input.dash ?? 0) : this.hurry && this.goal && this.goal.distanceTo(this.position) > SPRINT_THERE ? 1 : 0;
    const pace = run ? RUN_SPEED + (SPRINT_SPEED - RUN_SPEED) * dash : STROLL_SPEED + (WALK_SPEED - STROLL_SPEED) * smooth(PICK_UP[0], PICK_UP[1], this.going);
    if (!this.frozen && mag > 0.12) {
      const fx = -Math.sin(this.camYaw);
      const fz = -Math.cos(this.camYaw);
      mx = fx * input.moveY - fz * input.moveX;
      mz = fz * input.moveY + fx * input.moveX;
      target = pace * mag;
      this.goal = null;
    } else if (!this.frozen && this.goal) {
      if (this.stuck > 0.15 && !this.round.length && this.rounds < 3) this.wayRound(this.goal);
      const to = this.round[0] ?? this.goal;
      const dx = to.x - this.position.x;
      const dz = to.z - this.position.z;
      const d = Math.hypot(dx, dz);
      // (a corner on the way is passed without stopping, and as soon as the goal is nearer than the corner it is left out)
      if (to !== this.goal && (d < 0.35 || Math.hypot(this.goal.x - this.position.x, this.goal.z - this.position.z) < d)) this.round.shift();
      else if ((d < 0.18 && to === this.goal) || this.stuck > 0.6) this.goal = null;
      if (this.goal && d > 1e-4) {
        mx = dx / d;
        mz = dz / d;
        target = to === this.goal ? Math.min(pace, d * 4 + 0.6) : pace;
      }
    }
    const len = Math.hypot(mx, mz);
    if (len > 1e-4) {
      mx /= len;
      mz /= len;
    }
    this.going = target > 0 ? this.going + dt : 0;
    // a person takes a step or two to get going, to stop and to go back the other way
    const was = Math.hypot(vel.x, vel.z);
    const push = !this.grounded ? PUSH.air : target === 0 ? PUSH.stop : target > was && was > STROLL_SPEED * 0.9 ? PUSH.gain : PUSH.go;
    const ax = mx * target - vel.x;
    const az = mz * target - vel.z;
    const share = Math.min(1, (push * dt) / Math.max(1e-6, Math.hypot(ax, az)));
    vel.x += ax * share;
    vel.z += az * share;
    this.comeRound(dt, len > 1e-4 ? Math.atan2(mx, mz) : null);

    // --- move and collide in short steps
    const jumps = this.wantJump > 0 && this.grounded && !this.frozen;
    const onFeet = this.grounded && !jumps;
    if (jumps) {
      this.vy = JUMP_SPEED;
      this.grounded = false;
      this.air = 1;
    }
    this.wantJump = jumps || this.frozen ? 0 : Math.max(0, this.wantJump - dt);
    const before = this.tmp2.copy(this.position);
    if (this.kinematic) {
      this.vy = 0;
      this.halt();
      this.grounded = true;
      // carried through the water (down a ladder, say): upright and still
      if (this.swim) {
        this.swimV.set(0, 0, 0);
        this.swimTilt += (0 - this.swimTilt) * damp(4, dt);
        this.swimKick += (0 - this.swimKick) * damp(4, dt);
      }
      this.updateCamera(dt);
      return;
    }
    const v = Math.hypot(vel.x, vel.z) * this.speedScale;
    const steps = Math.max(3, Math.ceil((v * dt) / STRIDE));
    const h = dt / steps;
    const g = GRAVITY * this.gravityScale;
    for (let i = 0; i < steps; i++) {
      this.vy = this.grounded && this.vy <= 0 ? g * h : this.vy + g * h;
      this.position.x += vel.x * this.speedScale * h;
      this.position.z += vel.z * this.speedScale * h;
      this.position.y += this.vy * h;
      this.collide(h);
    }
    const moved = Math.hypot(this.position.x - before.x, this.position.z - before.z);
    if (onFeet && this.air > 0 && this.vy <= 0) this.keepToGround(moved);
    if (len > 1e-4 && this.goal) this.stuck = moved < v * dt * 0.3 ? this.stuck + dt : 0;
    // against a wall the feet stop too; a step or a slope that takes a little off does not show
    const real = dt > 1e-5 ? moved / dt : 0;
    const shown = real < v * 0.6 ? real : v;
    this.speed += (shown - this.speed) * damp(shown < this.speed ? 14 : 30, dt);
    if (this.speed < 0.03) this.speed = 0;
    if (this.position.y < -60) this.teleport(0, 0, this.facing, 2);

    this.updateCamera(dt);
  }

  /**
   * On the way down a slope the ground falls away faster than a body begins to fall. A walker's feet keep to it, so they
   * are set back on it; at a step or an edge, which drops more than a slope would on the way just made, the student falls.
   */
  private keepToGround(moved: number): void {
    const p = this.position;
    const up = 0.4;
    this.ray.origin.set(p.x, p.y + up, p.z);
    this.ray.direction.set(0, -1, 0);
    const hit = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, up + PLAYER_RADIUS + moved);
    const flat = Math.abs(hit?.face?.normal.y ?? 0);
    if (!hit || flat < GENTLE) return;
    // the round end of the capsule rests a little above the point of a slope that lies under its middle
    const floor = hit.point.y + PLAYER_RADIUS * (1 / flat - 1);
    // (a little more, for at 30 pictures a second one step spans several of the flat pieces a curved floor is made of)
    if (p.y - floor > 0.035 + 1.1 * moved * Math.sqrt(1 / (flat * flat) - 1)) return;
    p.y = Math.min(p.y, floor);
    this.vy = 0;
    this.air = 0;
    this.grounded = true;
  }

  /** Turn the body to the way it goes, easing in and out of the turn; null: let a turn that is under way run out. */
  private comeRound(dt: number, to: number | null): void {
    const n = Math.max(1, Math.ceil(dt * 90));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      if (to === null) this.turnV *= Math.exp(-14 * h);
      else {
        const off = lerpAngle(0, to - this.facing, 1);
        this.turnV = clamp(this.turnV + (off * COME_ROUND * COME_ROUND - 2 * COME_ROUND * this.turnV) * h, -COME_ROUND_MAX, COME_ROUND_MAX);
      }
      this.facing += this.turnV * h;
    }
  }

  /** Swimming: movement in three dimensions with neutral buoyancy and drag, inside the water's own limits. */
  private updateSwim(dt: number, input: InputFrame, water: SwimWater): void {
    this.goal = null;
    this.wantJump = 0;
    this.vy = 0;
    this.grounded = true;
    const v = this.swimV;
    let wx = 0;
    let wy = 0;
    let wz = 0;
    const mag = Math.min(1, Math.hypot(input.moveX, input.moveY));
    if (!this.frozen) {
      if (mag > 0.12) {
        const fx = -Math.sin(this.camYaw);
        const fz = -Math.cos(this.camYaw);
        const mx = fx * input.moveY - fz * input.moveX;
        const mz = fz * input.moveY + fx * input.moveX;
        const top = ((input.run ? water.fast : water.speed) * mag) / Math.max(1e-4, Math.hypot(mx, mz));
        wx = mx * top;
        wz = mz * top;
      }
      wy = input.rise * water.rise;
    }
    // drag: the swimmer gathers speed gently and glides to rest
    const ease = damp(water.drag, dt);
    v.x += (wx - v.x) * ease;
    v.y += (wy - v.y) * ease;
    v.z += (wz - v.z) * ease;
    const before = this.tmp2.copy(this.position);
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      this.position.addScaledVector(v, dt / steps);
      water.confine(this.position, this.swimTilt);
    }
    // what the limits took away is not carried on as speed, and being pushed clear of something is not a shove
    if (dt > 1e-5) v.copy(this.position).sub(before).divideScalar(dt);
    if (v.length() > water.fast) v.setLength(water.fast);
    const flat = Math.hypot(v.x, v.z);
    this.speed = flat;
    // on the way out of the water the student keeps their way
    this.velocity.x = v.x;
    this.velocity.z = v.z;
    if (flat > 0.25) this.facing = lerpAngle(this.facing, Math.atan2(v.x, v.z), damp(5, dt));
    // lying forward when under way, upright when still; nose down to dive, more upright to rise
    const tilt = clamp(1.35 * smooth(0.1, water.speed * 0.8, flat) - 0.9 * Math.atan2(v.y, Math.max(flat, 0.6)), -0.15, 1.9);
    this.swimTilt += (tilt - this.swimTilt) * damp(3.5, dt);
    this.swimKick += (clamp(v.length() / water.speed, 0, 1) - this.swimKick) * damp(4, dt);
    this.updateCamera(dt);
  }

  private collide(h: number): void {
    const p = this.position;
    const seg = this.seg;
    seg.start.set(p.x, p.y + PLAYER_RADIUS, p.z);
    seg.end.set(p.x, p.y + PLAYER_HEIGHT - PLAYER_RADIUS, p.z);
    const box = this.box.makeEmpty();
    box.expandByPoint(seg.start);
    box.expandByPoint(seg.end);
    box.min.addScalar(-PLAYER_RADIUS);
    box.max.addScalar(PLAYER_RADIUS);
    let support = 0;
    this.bvh.shapecast({
      intersectsBounds: (b: THREE.Box3) => b.intersectsBox(box),
      intersectsTriangle: (tri: ExtendedTriangle) => {
        const dist = tri.closestPointToSegment(seg, this.triPoint, this.capPoint);
        if (dist < PLAYER_RADIUS) {
          const depth = PLAYER_RADIUS - dist;
          const dir = this.capPoint.sub(this.triPoint).normalize();
          support = Math.max(support, dir.y);
          // ground that can be walked on lifts the student straight up: pushed square to a slope they would creep down it
          if (dir.y > GENTLE) dir.set(0, 1 / dir.y, 0);
          seg.start.addScaledVector(dir, depth);
          seg.end.addScaledVector(dir, depth);
        }
        return false;
      },
    });
    const delta = this.tmp.set(seg.start.x - p.x, seg.start.y - PLAYER_RADIUS - p.y, seg.start.z - p.z);
    // (however lightly the feet touch ground that can be walked on, they stand on it, unless a jump is taking them up)
    const onGround = support > FLOOR && (delta.y > Math.abs(h * this.vy * 0.25) || (support > GENTLE && this.vy <= 0));
    const offset = Math.max(0, delta.length() - 1e-5);
    if (offset > 0) {
      delta.normalize();
      p.addScaledVector(delta, offset);
      if (!onGround) {
        // slide: remove the part of the fall that points into the surface
        const into = delta.y * this.vy;
        if (into < 0) this.vy -= delta.y * into;
      }
    }
    if (onGround) {
      this.vy = 0;
      this.air = 0;
    } else this.air += h;
    this.grounded = this.air < 0.12;
  }

  /** Put the camera where the shot has it now: also called by the game after an exhibit that flies has moved, so the picture does not trail behind it. */
  trackShot(): void {
    if (!this.shot || this.shotMix <= 0) return;
    const cam = this.camera;
    const s = smooth(0, 1, this.shotMix);
    cam.position.lerpVectors(this.followPos, this.shot.position, s);
    cam.lookAt(this.tmp.lerpVectors(this.aim, this.shot.target, s));
    const fov = this.baseFov + ((this.shot.fov ?? this.baseFov) - this.baseFov) * s;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  }

  private updateCamera(dt: number): void {
    const cam = this.camera;
    // in the water the camera looks at the middle of the body and keeps under the surface; it eases in and out of that
    if (this.swim) this.wasWater = this.swim;
    this.swimCam += ((this.swim ? 1 : 0) - this.swimCam) * damp(5, dt);
    if (!this.swim && this.swimCam < 0.002) {
      this.swimCam = 0;
      this.wasWater = null;
    }
    const water = this.wasWater;
    const head = this.head.set(this.position.x, this.position.y + LOOK_HEIGHT + (water ? (water.middle - LOOK_HEIGHT) * this.swimCam : 0), this.position.z);
    // carried high above the ground (a helicopter, a parachute) there is nothing for the camera to dip into, so it may look up from below
    const aloft = this.kinematic && !this.swim && this.position.y > 8;
    const low = this.swim || aloft ? this.camPitch : Math.max(LOWEST, this.camPitch);
    const cp = Math.cos(low);
    const dir = this.tmp.set(Math.sin(this.camYaw) * cp, Math.sin(low), Math.cos(this.camYaw) * cp);
    // shorten the boom if the collision mesh is in the way
    this.ray.origin.copy(head);
    this.ray.direction.copy(dir);
    const hit = this.bvh.raycastFirst(this.ray, THREE.DoubleSide);
    let free = !this.freeCamera && hit && hit.distance < this.camDist + OFF ? Math.max(hit.distance - OFF, Math.min(ROOM, hit.distance - CLOSEST)) : this.camDist;
    if (this.cameraLimit) free = Math.min(free, this.cameraLimit(head, dir, free));
    free = Math.max(0.05, free);
    if (!this.swim && !aloft && low < 0) free = Math.min(free, (LOOK_HEIGHT - CAMERA_CLEAR) / -Math.sin(low));
    this.boom = free < this.boom ? free : this.boom + (free - this.boom) * damp(4, dt);
    this.inHead = this.boom < (this.inHead ? OUT_OF_HEAD : IN_HEAD);
    this.followPos.copy(head).addScaledVector(dir, this.boom);
    if (water) {
      const y = this.followPos.y;
      water.confineCamera(this.followPos);
      this.followPos.y = y + (this.followPos.y - y) * this.swimCam;
    }
    if (!this.swim && !aloft && this.followPos.y < this.position.y + CAMERA_CLEAR) this.followPos.y = this.position.y + CAMERA_CLEAR;
    // the camera looks at the head; past its lowest place, or where a place lifts the view, it turns up from there instead
    const aim = this.aim.copy(head);
    const pitch = this.camPitch - this.lift;
    if (low > pitch) {
      const c = Math.cos(pitch);
      aim.set(-Math.sin(this.camYaw) * c, -Math.sin(pitch), -Math.cos(this.camYaw) * c).multiplyScalar(this.boom).add(this.followPos);
    }

    if (this.eyes) this.lastEyes = this.eyes;
    this.eyeMix = clamp(this.eyeMix + (this.eyes ? dt : -dt) * (this.look.reducedMotion ? 6 : 1.1), 0, 1);

    const rate = this.look.reducedMotion ? 6 : 1.4;
    this.shotMix = clamp(this.shotMix + (this.shotOn ? dt : -dt) * rate, 0, 1);
    if (this.shotMix === 0 && !this.shotOn) this.shot = null;
    if (this.shot && this.shotMix > 0) {
      this.trackShot();
    } else {
      cam.position.copy(this.followPos);
      let fov = this.baseFov;
      if (this.eyeMix > 0) {
        const e = this.lastEyes;
        const s = smooth(0, 1, this.eyeMix);
        const c = Math.cos(this.camPitch);
        // from the eyes the view goes straight along the look; on the way there it still leans on the head
        const at = this.tmp2.set(this.position.x, this.position.y + e.height, this.position.z);
        cam.position.lerp(at, s);
        aim.lerp(at.add(this.tmp.set(-Math.sin(this.camYaw) * c, -Math.sin(this.camPitch), -Math.cos(this.camYaw) * c).multiplyScalar(4)), s);
        fov += (e.fov - fov) * s;
      }
      cam.lookAt(aim);
      if (Math.abs(cam.fov - fov) > 0.01) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
    }
  }
}
