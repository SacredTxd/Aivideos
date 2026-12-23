// Somebody comes running: a character leaves their place, follows a path to the student, says what they came to say
// (the game shows it as a chat) and walks back. See Host.fetch.
import * as THREE from 'three';
import { damp, lerpAngle } from '../core/math';
import type { Errand } from '../core/types';

const RUN = 4.6;
const WALK = 1.7;
/** they stop this far from the student */
export const REACH = 1.7;
/** …and give up running after this many seconds, wherever they have got to */
const PATIENCE = 30;

export class Runner {
  state: 'come' | 'wait' | 'talk' | 'back' | 'home' = 'come';
  /** metres per second just now, for the character's stride */
  speed = 0;
  yaw: number;
  private leg = 0;
  private t = 0;
  private readonly start: THREE.Vector3;
  private readonly way: THREE.Vector3[];

  /**
   * @param at the character's own position, which this moves
   * @param floor the height of the ground at a spot near a given height
   */
  constructor(readonly errand: Errand, private readonly at: THREE.Vector3, private readonly homeYaw: number, private readonly floor: (x: number, z: number, y: number) => number) {
    this.start = at.clone();
    this.yaw = homeYaw;
    this.way = errand.path.map(([x, z]) => new THREE.Vector3(x, 0, z));
  }

  /** The chat is over: back to their place. */
  leave(): void {
    this.state = 'back';
    // back along the same way, from the nearest corner of it
    this.way.reverse();
    this.way.push(this.start.clone());
    this.leg = 0;
    let best = Infinity;
    this.way.forEach((p, i) => {
      const d = Math.hypot(p.x - this.at.x, p.z - this.at.z);
      if (i < this.way.length - 1 && d < best) [best, this.leg] = [d, i];
    });
  }

  /** One frame. `student` is where they are; while they are busy the runner waits beside them. */
  step(dt: number, student: THREE.Vector3): void {
    this.t += dt;
    this.speed = 0;
    if (this.state === 'talk' || this.state === 'home') return;
    const near = Math.hypot(student.x - this.at.x, student.z - this.at.z);
    if (this.state !== 'back' && (near < REACH || this.t > PATIENCE)) {
      this.state = 'wait';
      this.yaw = lerpAngle(this.yaw, Math.atan2(student.x - this.at.x, student.z - this.at.z), damp(8, dt));
      return;
    }
    const to = this.leg < this.way.length ? this.way[this.leg] : this.state === 'back' ? null : student;
    if (!to) {
      this.state = 'home';
      this.at.copy(this.start);
      this.yaw = this.homeYaw;
      return;
    }
    if (this.state === 'wait') this.state = 'come';
    const dx = to.x - this.at.x;
    const dz = to.z - this.at.z;
    const d = Math.hypot(dx, dz);
    const v = this.state === 'back' ? WALK : RUN;
    const go = Math.min(d, v * dt);
    if (d < 0.25 && this.leg < this.way.length) {
      this.leg += 1;
      return;
    }
    this.speed = v;
    this.at.x += (dx / d) * go;
    this.at.z += (dz / d) * go;
    this.at.y = this.floor(this.at.x, this.at.z, this.at.y);
    this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), damp(10, dt));
  }
}
