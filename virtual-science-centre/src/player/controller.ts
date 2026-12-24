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
const WALK_SPEED = 3.2;
const RUN_SPEED = 5.6;
const JUMP_SPEED = 6.4;
const LOOK_HEIGHT = 1.45;
/** only what pushes up at least this much holds the student: at the top of a jump a wall is no floor to jump from again */
const FLOOR = 0.35;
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
/** how fast Q and R turn the view, in radians a second */
const TURN_SPEED = 1.9;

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
  /** horizontal speed in m/s, for the walk animation */
  speed = 0;
  grounded = true;
  /** true while a panel, dialogue or station owns the player */
  frozen = false;
  /** true while something else carries the player (a lift, a vehicle): the controller leaves the position alone */
  kinematic = false;
  /** a seat on something that moves (a ride): the character sits there and follows it, tilt included */
  seat: THREE.Object3D | null = null;
  /** both arms in the air, as on a ride's drop */
  armsUp = false;
  /** water the student is swimming in (set by a hall), or null on land */
  swim: SwimWater | null = null;
  /** while swimming: how far the body lies forward, in radians from upright, and how hard the legs kick, 0..1 */
  swimTilt = 0;
  swimKick = 0;
  /** 1 on Earth. A hall may change it while the student is in a low-gravity room. */
  gravityScale = 1;
  /** 1 on foot. A hall may slow the student down, e.g. wading under water. */
  speedScale = 1;

  /** A hall may stop the camera at something that stops nobody on foot: how far it may hang from the head on that side. */
  cameraLimit: CameraLimit | null = null;

  camYaw = 0;
  camPitch = 0.3;
  camDist = 5.4;
  look: LookSettings = { sensitivity: 1, invert: false, reducedMotion: false };

  private vy = 0;
  private readonly swimV = new THREE.Vector3();
  /** the camera eases between its land and its swimming rules: 0 on land, 1 in the water */
  private swimCam = 0;
  private wasWater: SwimWater | null = null;
  private air = 0;
  private wantJump = false;
  private goal: THREE.Vector3 | null = null;
  private stuck = 0;
  private boom = 5.4;
  private shot: CameraShot | null = null;
  private shotOn = false;
  private shotMix = 0;
  private baseFov = 60;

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
    this.speed = 0;
    // a teleport takes the student out of the water
    this.swim = null;
    this.swimV.set(0, 0, 0);
    this.swimCam = 0;
    this.wasWater = null;
  }

  /** Walk in a straight line to a point on the ground (click or tap to move). */
  walkTo(point: THREE.Vector3 | null): void {
    this.goal = point ? point.clone() : null;
    this.stuck = 0;
  }

  jump(): void {
    if (!this.frozen) this.wantJump = true;
  }

  /** Hand the camera to a fixed shot (a station view); null gives it back to the player. */
  setShot(shot: CameraShot | null): void {
    if (shot) this.shot = shot;
    this.shotOn = !!shot;
  }

  get inShot(): boolean {
    return this.shotOn;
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
      this.camPitch = clamp(this.camPitch + input.lookY * k * (this.look.invert ? -1 : 1), this.swim ? -1.1 : PITCH_UP, PITCH_DOWN);
      this.camDist = clamp(this.camDist * (1 + input.zoom * 0.1), 2.2, 14);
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
    if (!this.frozen && mag > 0.12) {
      const fx = -Math.sin(this.camYaw);
      const fz = -Math.cos(this.camYaw);
      mx = fx * input.moveY - fz * input.moveX;
      mz = fz * input.moveY + fx * input.moveX;
      target = (input.run ? RUN_SPEED : WALK_SPEED) * mag;
      this.goal = null;
    } else if (!this.frozen && this.goal) {
      const dx = this.goal.x - this.position.x;
      const dz = this.goal.z - this.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.18 || this.stuck > 0.6) this.goal = null;
      else {
        mx = dx / d;
        mz = dz / d;
        target = Math.min(input.run ? RUN_SPEED : WALK_SPEED, d * 4 + 0.6);
      }
    }
    const len = Math.hypot(mx, mz);
    if (len > 1e-4) {
      mx /= len;
      mz /= len;
      this.facing = lerpAngle(this.facing, Math.atan2(mx, mz), damp(12, dt));
    }
    this.speed += (target - this.speed) * damp(target > this.speed ? 10 : 14, dt);
    if (this.speed < 0.02) this.speed = 0;

    // --- move and collide in short steps
    if (this.wantJump && this.grounded && !this.frozen) {
      this.vy = JUMP_SPEED;
      this.grounded = false;
      this.air = 1;
    }
    this.wantJump = false;
    const before = this.tmp2.copy(this.position);
    if (this.kinematic) {
      this.vy = 0;
      this.speed = 0;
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
    const steps = 3;
    const h = dt / steps;
    const g = GRAVITY * this.gravityScale;
    const v = this.speed * this.speedScale;
    for (let i = 0; i < steps; i++) {
      this.vy = this.grounded && this.vy <= 0 ? g * h : this.vy + g * h;
      this.position.x += mx * v * h;
      this.position.z += mz * v * h;
      this.position.y += this.vy * h;
      this.collide(h);
    }
    if (len > 1e-4 && this.goal) {
      const moved = Math.hypot(this.position.x - before.x, this.position.z - before.z);
      this.stuck = moved < v * dt * 0.3 ? this.stuck + dt : 0;
    }
    if (this.position.y < -60) this.teleport(0, 0, this.facing, 2);

    this.updateCamera(dt);
  }

  /** Swimming: movement in three dimensions with neutral buoyancy and drag, inside the water's own limits. */
  private updateSwim(dt: number, input: InputFrame, water: SwimWater): void {
    this.goal = null;
    this.wantJump = false;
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
          seg.start.addScaledVector(dir, depth);
          seg.end.addScaledVector(dir, depth);
        }
        return false;
      },
    });
    const delta = this.tmp.set(seg.start.x - p.x, seg.start.y - PLAYER_RADIUS - p.y, seg.start.z - p.z);
    const onGround = support > FLOOR && delta.y > Math.abs(h * this.vy * 0.25);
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
    const low = this.swim ? this.camPitch : Math.max(LOWEST, this.camPitch);
    const cp = Math.cos(low);
    const dir = this.tmp.set(Math.sin(this.camYaw) * cp, Math.sin(low), Math.cos(this.camYaw) * cp);
    // shorten the boom if the collision mesh is in the way
    this.ray.origin.copy(head);
    this.ray.direction.copy(dir);
    const hit = this.bvh.raycastFirst(this.ray, THREE.DoubleSide);
    let free = hit && hit.distance < this.camDist + 0.3 ? Math.max(0.6, hit.distance - 0.3) : this.camDist;
    if (this.cameraLimit) free = Math.max(0.6, Math.min(free, this.cameraLimit(head, dir, free)));
    if (!this.swim && low < 0) free = Math.min(free, (LOOK_HEIGHT - CAMERA_CLEAR) / -Math.sin(low));
    this.boom = free < this.boom ? free : this.boom + (free - this.boom) * damp(4, dt);
    this.followPos.copy(head).addScaledVector(dir, this.boom);
    if (water) {
      const y = this.followPos.y;
      water.confineCamera(this.followPos);
      this.followPos.y = y + (this.followPos.y - y) * this.swimCam;
    }
    if (!this.swim && this.followPos.y < this.position.y + CAMERA_CLEAR) this.followPos.y = this.position.y + CAMERA_CLEAR;
    // the camera looks at the head; past its lowest place it turns up from there instead
    const aim = this.aim.copy(head);
    if (low > this.camPitch) {
      const c = Math.cos(this.camPitch);
      aim.set(-Math.sin(this.camYaw) * c, -Math.sin(this.camPitch), -Math.cos(this.camYaw) * c).multiplyScalar(this.boom).add(this.followPos);
    }

    const rate = this.look.reducedMotion ? 6 : 1.4;
    this.shotMix = clamp(this.shotMix + (this.shotOn ? dt : -dt) * rate, 0, 1);
    if (this.shotMix === 0 && !this.shotOn) this.shot = null;
    if (this.shot && this.shotMix > 0) {
      const s = smooth(0, 1, this.shotMix);
      cam.position.lerpVectors(this.followPos, this.shot.position, s);
      cam.lookAt(this.tmp.lerpVectors(aim, this.shot.target, s));
      const fov = this.baseFov + ((this.shot.fov ?? this.baseFov) - this.baseFov) * s;
      if (Math.abs(cam.fov - fov) > 0.01) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
    } else {
      cam.position.copy(this.followPos);
      cam.lookAt(aim);
      if (cam.fov !== this.baseFov) {
        cam.fov = this.baseFov;
        cam.updateProjectionMatrix();
      }
    }
  }
}
