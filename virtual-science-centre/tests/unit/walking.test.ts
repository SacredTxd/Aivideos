// How the character moves: the feet of the gait, the joints, and what the controller does with speed and direction.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stickAt, type InputFrame } from '../../src/core/input';
import { boxCollider, cylinderCollider } from '../../src/core/geo';
import { Animator, footAt } from '../../src/player/avatar/animate';
import { gaitAt, landing, leaving, newGait, strideOf } from '../../src/player/avatar/gait';
import { BALL, makeBuild, makeRig } from '../../src/player/avatar/rig';
import type { AvatarState } from '../../src/player/avatarTypes';
import { Player } from '../../src/player/controller';
import { TUNNEL } from '../../src/world/aqua/layout';
import { sweep } from '../../src/world/aqua/rooms';
import { TUNNEL_LENGTH, nearestOnTunnel, tunnelAt } from '../../src/world/aqua/tunnel.model';
import { buildCollision } from '../../src/world/collision';

const deg = (r: number): number => (r * 180) / Math.PI;
const SPEEDS = [0.6, 1.1, 1.9, 2.6, 3.2, 5.6, 7.3, 9];

/** one whole cycle at a steady speed, 240 pictures a second: what each picture shows of the left leg and foot */
function cycle(speed: number, adult = false) {
  const rig = makeRig(makeBuild(adult));
  const { bone, build } = rig;
  const a = new Animator(rig, 1);
  const state: AvatarState = { speed, grounded: true };
  const dt = 1 / 240;
  for (let t = 0; t < 3; t += dt) a.update(dt, state);
  // begin while the left foot is in the air, so that its whole time on the ground is in one piece
  while (a.phase < 0.75 || a.phase > 0.8) a.update(dt, state);
  const g = gaitAt(speed / Math.sqrt(build.k), newGait());
  const v = new THREE.Vector3();
  const rows: { p: number; q: number; heel: THREE.Vector3; ball: THREE.Vector3; tip: number; other: number; knee: number; thigh: number; elbow: number; hip: number }[] = [];
  const steps = Math.ceil(strideOf(speed, g) / speed / dt);
  for (let i = 0, way = 0; i < steps; i++, way += speed * dt) {
    a.update(dt, state);
    bone.hips.updateMatrixWorld(true);
    const at = (b: THREE.Bone, y: number, z: number): THREE.Vector3 => b.localToWorld(v.set(0, y, z)).clone();
    const heel = at(bone.footL, -build.ankle, -0.05 * build.k);
    const ball = at(bone.toeL, -build.at.toeL.y, 0);
    const right = Math.min(at(bone.footR, -build.ankle, -0.05 * build.k).y, at(bone.toeR, -build.at.toeR.y, 0).y);
    heel.z += way;
    ball.z += way;
    rows.push({ p: a.phase, q: (a.phase + 0.5) % 1, heel, ball, tip: at(bone.toeL, -build.at.toeL.y, 0.05 * build.k).y, other: right, knee: deg(bone.shinL.rotation.x), thigh: -deg(bone.legL.rotation.x + bone.hips.rotation.x), elbow: -deg(bone.foreL.rotation.x), hip: bone.hips.position.y });
  }
  return { rows, g, build };
}

describe('the feet', () => {
  it('stay where they are on the ground while they bear weight, at every speed, for a student and for an adult', () => {
    for (const adult of [false, true])
      for (const speed of SPEEDS) {
        const { rows, g } = cycle(speed, adult);
        // from the heel's landing until the sole is down it is the heel that stands still, and then the ball of the foot
        const early = rows.filter((r) => r.p < g.stance * 0.16);
        const late = rows.filter((r) => r.p > g.stance * 0.18 && r.p < g.stance * 0.98);
        for (const [part, list] of [['heel', early], ['ball', late]] as const) {
          const zs = list.map((r) => r[part].z);
          const ys = list.map((r) => r[part].y);
          expect(Math.max(...zs) - Math.min(...zs), `${part} at ${speed} m/s`).toBeLessThan(0.025);
          expect(Math.max(...ys.map(Math.abs)), `${part} at ${speed} m/s`).toBeLessThan(0.012);
        }
      }
  });

  it('never go into the ground', () => {
    for (const speed of SPEEDS) for (const r of cycle(speed).rows) expect(Math.min(r.heel.y, r.ball.y, r.tip), `${speed} m/s at ${r.p.toFixed(2)}`).toBeGreaterThan(-0.013);
  });

  it('one is always down in a walk, and both are in the air between the steps of a jog and a run', () => {
    const up = (speed: number): number => {
      const { rows } = cycle(speed);
      return rows.filter((r) => Math.min(r.heel.y, r.ball.y) > 0.006 && r.other > 0.006).length / rows.length;
    };
    for (const speed of [0.6, 1.1, 1.9]) expect(up(speed), `${speed} m/s`).toBe(0);
    expect(up(3.2)).toBeGreaterThan(0.15);
    expect(up(5.6)).toBeGreaterThan(up(3.2));
  });

  it('land heel first in a walk and leave by the ball of the foot, without a jump between the ground and the air', () => {
    const g = newGait();
    const build = makeBuild(false);
    for (const speed of SPEEDS) {
      gaitAt(speed, g);
      const stride = strideOf(speed, g);
      const at = (p: number) => ({ ...footAt(p, g, stride, build.ankle, build.k, { z: 0, y: 0, pitch: 0, toe: 0 }) });
      expect(at(0).pitch).toBeLessThan(0);
      expect(at(g.stance - 1e-6).pitch).toBeGreaterThan(0.4);
      // the planted foot goes back exactly as far as the body goes forward
      expect(landing(g, stride) - leaving(g, stride)).toBeCloseTo(g.stance * stride, 9);
      for (let p = 0; p < 1; p += 0.002) {
        const [a, b] = [at(p), at((p + 0.002) % 1)];
        expect(Math.hypot(b.z - a.z, b.y - a.y), `${speed} m/s at ${p.toFixed(3)}`).toBeLessThan(0.002 * stride * 3.2 + 0.004);
        expect(Math.abs(b.pitch - a.pitch)).toBeLessThan(0.05);
      }
    }
  });

  it('bend at the ball, which is where the sole turns as the heel rises', () => {
    const build = makeBuild(false);
    expect(build.at.toeL.z).toBeCloseTo(BALL * build.k, 9);
  });
});

describe('the joints', () => {
  it('bend as a walking person’s do: a soft knee after landing, about 60 degrees in the swing, and an open hip behind', () => {
    const { rows } = cycle(1.1);
    const from = (a: number, b: number) => rows.filter((r) => r.p >= a && r.p <= b);
    const most = (list: typeof rows, k: 'knee' | 'thigh') => Math.max(...list.map((r) => r[k]));
    const least = (list: typeof rows, k: 'knee' | 'thigh') => Math.min(...list.map((r) => r[k]));
    expect(most(from(0.05, 0.25), 'knee')).toBeGreaterThan(14);
    expect(most(from(0.05, 0.25), 'knee')).toBeLessThan(27);
    expect(least(from(0.25, 0.45), 'knee')).toBeLessThan(16);
    expect(most(from(0.6, 0.9), 'knee')).toBeGreaterThan(50);
    expect(most(from(0.6, 0.9), 'knee')).toBeLessThan(68);
    expect(most(rows, 'thigh')).toBeLessThan(36);
    expect(least(rows, 'thigh')).toBeLessThan(0);
  });

  it('stay within what a body can do, at every speed', () => {
    for (const speed of SPEEDS)
      for (const r of cycle(speed).rows) {
        expect(r.knee).toBeGreaterThan(0);
        expect(r.knee).toBeLessThan(130);
        expect(r.elbow).toBeGreaterThan(5);
        expect(r.elbow).toBeLessThan(125);
      }
  });

  it('move smoothly through a start, a turn, a run, a jump and a stop: nothing jerks from one picture to the next', () => {
    const rig = makeRig(makeBuild(false));
    const a = new Animator(rig, 3);
    const dt = 1 / 60;
    let v = 0;
    let vy = 0;
    let y = 0;
    const was = rig.bones.map((b) => b.quaternion.clone());
    let worst = { turn: 0, bone: '', t: 0 };
    for (let t = 0; t < 9; t += dt) {
      const want = t < 1 ? 0 : t < 3 ? 1.9 : t < 6.5 ? 5.6 : 0;
      v += Math.sign(want - v) * Math.min(Math.abs(want - v), (v > 1.8 && want > v ? 9 : 13) * dt);
      if (Math.abs(t - 5) < dt / 2) vy = 6.4;
      y = Math.max(0, y + vy * dt);
      const grounded = y === 0;
      a.update(dt, { speed: v, grounded }, { turn: t > 2 && t < 2.6 ? 5 : t > 7.5 && t < 8 ? 4 : 0, climb: grounded ? 0 : vy });
      vy = grounded ? 0 : vy - 24 * dt;
      rig.bones.forEach((b, i) => {
        const turn = b.quaternion.angleTo(was[i]);
        if (t > 0.1 && turn > worst.turn) worst = { turn, bone: b.name, t };
        was[i].copy(b.quaternion);
      });
    }
    // the quickest thing a runner does is to push off with the foot: somewhat over 20 radians a second
    expect(worst.turn, `${worst.bone} at ${worst.t.toFixed(2)} s`).toBeLessThan(0.42);
  });

  it('take up a landing: the hips go down and come back within a second', () => {
    const rig = makeRig(makeBuild(false));
    const a = new Animator(rig, 0);
    const dt = 1 / 60;
    for (let t = 0; t < 1; t += dt) a.update(dt, { speed: 0, grounded: true });
    const rest = rig.bone.hips.position.y;
    let vy = 6.4;
    for (let y = 0.1; y > 0; vy -= 24 * dt, y += vy * dt) a.update(dt, { speed: 0, grounded: false }, { turn: 0, climb: vy });
    let low = 9;
    for (let t = 0; t < 1; t += dt) {
      a.update(dt, { speed: 0, grounded: true });
      low = Math.min(low, rig.bone.hips.position.y);
    }
    expect(rest - low).toBeGreaterThan(0.06);
    expect(rest - low).toBeLessThan(0.2);
    expect(Math.abs(rig.bone.hips.position.y - rest)).toBeLessThan(0.012);
  });

  it('leave a seat exactly as the rides expect it: hips on the seat, feet flat in front', () => {
    const rig = makeRig(makeBuild(false));
    const a = new Animator(rig, 0);
    for (let t = 0; t < 3; t += 1 / 60) a.update(1 / 60, { speed: 0, grounded: true, seated: true }, { turn: 3, climb: 2 });
    rig.bone.hips.updateMatrixWorld(true);
    const at = (n: 'legL' | 'footL') => rig.bone[n].getWorldPosition(new THREE.Vector3());
    expect(at('legL').y).toBeCloseTo(0.455, 2);
    expect(at('footL').y).toBeCloseTo(0.085, 2);
    expect(at('footL').z).toBeCloseTo(0.38, 1);
    expect(a.bank).toBeCloseTo(0, 6);
  });
});

describe('setting off, turning and stopping', () => {
  const still: InputFrame = { moveX: 0, moveY: 0, run: false, lookX: 0, lookY: 0, turn: 0, tilt: 0, zoom: 0, tap: null, rise: 0 };
  // a floor 60 m square, with a wall 10 m to the south
  const ground = buildCollision([boxCollider(0, -0.5, 0, 60, 1, 60), boxCollider(0, 1.5, 10.25, 60, 3, 0.5)]);
  const stand = (): Player => {
    const p = new Player(ground, new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100));
    p.teleport(0, 0, 0);
    for (let i = 0; i < 10; i++) p.update(1 / 60, still);
    return p;
  };
  const go = (p: Player, seconds: number, input: Partial<InputFrame>): void => {
    for (let t = 0; t < seconds - 1e-9; t += 1 / 60) p.update(1 / 60, { ...still, ...input });
  };

  it('a place can lift the view to something high up, until the student tilts it or walks on', () => {
    const p = stand();
    const eye = (p as unknown as { camera: THREE.PerspectiveCamera }).camera;
    /** how far the view looks down, in radians */
    const down = (): number => -Math.asin(eye.getWorldDirection(new THREE.Vector3()).y);
    go(p, 0.5, {});
    const [before, height] = [down(), eye.position.y];
    expect(before).toBeCloseTo(p.camPitch, 2);
    p.tilt = 0.02;
    go(p, 0.4, {});
    expect(down()).toBeLessThan(before);
    expect(down()).toBeGreaterThan(0.05); // it eases up, and does not jump
    go(p, 3, {});
    expect(down()).toBeCloseTo(0.02, 2);
    expect(eye.position.y).toBeCloseTo(height, 2); // the camera stays where it is
    // a turn to the side leaves it alone; a drag down is the student's own, and is not pulled back
    go(p, 0.3, { lookX: 5, lookY: 1 });
    go(p, 2, {});
    expect(down()).toBeCloseTo(0.02, 2);
    go(p, 0.5, { lookY: 3 });
    const own = down();
    expect(own).toBeGreaterThan(0.25);
    go(p, 2, {});
    expect(down()).toBeCloseTo(own, 2);
    // the place lets go: the view is the student's, and stays as they set it
    p.tilt = null;
    go(p, 4, {});
    expect(down()).toBeCloseTo(own, 2);
    expect(down()).toBeCloseTo(p.camPitch, 2);
    // a slow finger has its say too: 90 pixels in a second
    p.tilt = 0.02;
    go(p, 4, {});
    expect(down()).toBeCloseTo(0.02, 2);
    go(p, 1, { lookY: 1.5 });
    const slow = down();
    expect(slow).toBeGreaterThan(0.1);
    go(p, 3, {});
    expect(down()).toBeCloseTo(slow, 2);
    p.tilt = null;
    go(p, 4, {});
    expect(down()).toBeCloseTo(slow, 2);
    // nothing moves by itself for a student who asked for less movement
    p.look.reducedMotion = true;
    p.tilt = 0.02;
    go(p, 2, {});
    expect(down()).toBeCloseTo(p.camPitch, 2);
  });

  it('the arrow keys turn and tilt the view as a drag does, and the student stays where they are', () => {
    const p = stand();
    const [yaw, pitch] = [p.camYaw, p.camPitch];
    // right and left: 1.9 radians a second, the same way as a drag to that side
    go(p, 0.5, { turn: 1 });
    expect(p.camYaw).toBeCloseTo(yaw - 0.95, 6);
    go(p, 0.1, { lookX: 10 });
    expect(p.camYaw).toBeLessThan(yaw - 0.95);
    p.camYaw = yaw - 0.95;
    go(p, 0.5, { turn: -1 });
    expect(p.camYaw).toBeCloseTo(yaw, 6);
    // up and down: 1.2 radians a second; the up arrow looks up at the sky, as a drag upwards does
    go(p, 0.25, { tilt: -1 });
    expect(p.camPitch).toBeCloseTo(pitch - 0.3, 6);
    go(p, 0.1, { lookY: -10 });
    expect(p.camPitch).toBeLessThan(pitch - 0.3);
    p.camPitch = pitch - 0.3;
    go(p, 0.25, { tilt: 1 });
    expect(p.camPitch).toBeCloseTo(pitch, 6);
    // held, the view stops where a drag stops
    go(p, 3, { tilt: 1 });
    expect(p.camPitch).toBeCloseTo(1.4, 6);
    go(p, 4, { tilt: -1 });
    expect(p.camPitch).toBeCloseTo(-1.45, 6);
    // with the look inverted, the keys are inverted with it
    p.camPitch = pitch;
    p.look.invert = true;
    go(p, 0.25, { tilt: -1 });
    expect(p.camPitch).toBeCloseTo(pitch + 0.3, 6);
    go(p, 0.1, { lookY: -10 });
    expect(p.camPitch).toBeGreaterThan(pitch + 0.3);
    // and nobody has taken a step
    expect(Math.hypot(p.position.x, p.position.z)).toBeLessThan(1e-6);
    expect(p.speed).toBe(0);
  });

  it('the up and down arrows are the student\'s own say over a view that a place has lifted', () => {
    const p = stand();
    const eye = (p as unknown as { camera: THREE.PerspectiveCamera }).camera;
    const down = (): number => -Math.asin(eye.getWorldDirection(new THREE.Vector3()).y);
    p.tilt = 0.02;
    go(p, 4, {});
    expect(down()).toBeCloseTo(0.02, 2);
    // turning with the keys leaves the lift alone
    go(p, 0.5, { turn: 1 });
    go(p, 2, {});
    expect(down()).toBeCloseTo(0.02, 2);
    // the down arrow is theirs: the view goes where they put it, and is not pulled back up
    go(p, 0.3, { tilt: 1 });
    const own = down();
    expect(own).toBeGreaterThan(0.25);
    go(p, 3, {});
    expect(down()).toBeCloseTo(own, 2);
  });

  it('the student walks first, and on a longer way picks up an easy jog; Shift is a run at once', () => {
    const p = stand();
    go(p, 0.4, { moveY: 1 });
    expect(p.speed).toBeCloseTo(1.9, 1);
    go(p, 1.6, { moveY: 1 });
    expect(p.speed).toBeCloseTo(3.2, 1);
    const r = stand();
    go(r, 0.9, { moveY: 1, run: true });
    expect(r.speed).toBeCloseTo(5.6, 1);
  });

  it('a long way takes no more than a second longer than it would at a steady jog', () => {
    const p = stand();
    let t = 0;
    for (; p.position.z > -20 && t < 20; t += 1 / 60) p.update(1 / 60, { ...still, moveY: -1 });
    expect(t).toBeLessThan(20 / 3.2 + 1);
  });

  it('they stop within half a metre from a jog, and within a metre and a quarter from a run', () => {
    for (const [run, most] of [[false, 0.5], [true, 1.25]] as const) {
      const p = stand();
      go(p, 2.2, { moveY: -1, run });
      const z = p.position.z;
      go(p, 1, {});
      expect(p.speed).toBe(0);
      expect(Math.abs(p.position.z - z)).toBeLessThan(most);
    }
  });

  it('they slow down before they go back the other way, and the body comes right round', () => {
    const p = stand();
    go(p, 2.2, { moveY: -1 });
    expect(Math.cos(p.facing - Math.PI)).toBeGreaterThan(0.99);
    let slowest = 9;
    for (let i = 0; i < 30; i++) {
      p.update(1 / 60, { ...still, moveY: 1 });
      slowest = Math.min(slowest, p.speed);
    }
    expect(slowest).toBeLessThan(1);
    go(p, 0.4, { moveY: 1 });
    expect(Math.cos(p.facing)).toBeGreaterThan(0.99);
  });

  it('against a wall the feet stop', () => {
    const p = stand();
    go(p, 6, { moveY: 1 });
    expect(p.position.z).toBeCloseTo(9.7, 1);
    expect(p.speed).toBeLessThan(0.2);
  });

  it('they come to rest at the place that was pointed at, from any side', () => {
    for (const [x, z] of [[3, 0.4], [-6, 5], [0.6, 0], [2, -12]]) {
      const p = stand();
      p.walkTo(new THREE.Vector3(x, 0, z));
      go(p, 8, {});
      expect(Math.hypot(p.position.x - x, p.position.z - z), `${x}, ${z}`).toBeLessThan(0.25);
      expect(p.speed).toBe(0);
    }
  });

  it('the stick at its edge is a sprint of 9 m/s, but not in a race on foot, and never one through a wall', () => {
    const p = stand();
    go(p, 1.1, { moveY: 1, run: true, dash: 1 });
    expect(p.speed).toBeCloseTo(9, 1);
    // the wall 10 m off stops them, on a slow phone too
    for (const fps of [60, 12]) {
      const w = stand();
      for (let t = 0; t < 3; t += 1 / fps) w.update(1 / fps, { ...still, moveY: 1, run: true, dash: 1 });
      expect(w.position.z, `${fps} pictures a second`).toBeCloseTo(9.7, 1);
    }
    const r = stand();
    r.sprints = false;
    go(r, 1.1, { moveY: 1, run: true, dash: 1 });
    expect(r.speed).toBeCloseTo(5.6, 1);
    // Shift on a keyboard stays a run
    const q = stand();
    go(q, 1.1, { moveY: 1, run: true });
    expect(q.speed).toBeCloseTo(5.6, 1);
  });

  it('with a finger they run: from a third of the way out on the thumb stick, and to ground more than three metres off', () => {
    expect(stickAt(0, 0)).toEqual({ x: 0, y: 0, run: false, dash: 0 });
    // a small push is a walk, in the way the thumb went
    const little = stickAt(0, -10);
    expect(little.run).toBe(false);
    expect(little.y).toBeCloseTo(-0.31, 2);
    // past a third of the way it is a run, and from two thirds on it is as fast as it gets
    expect(stickAt(0, -16).run).toBe(true);
    for (const far of [33, 46, 200]) {
      const s = stickAt(far * 0.6, far * 0.8);
      expect(s.run).toBe(true);
      expect(Math.hypot(s.x, s.y)).toBeCloseTo(1, 9);
      expect(s.x).toBeCloseTo(0.6, 9);
    }
    const p = stand();
    // between a full run and the stick's edge, at 46 pixels, the run becomes a sprint
    expect(stickAt(0, -32).dash).toBe(0);
    expect(stickAt(0, -39).dash).toBeCloseTo(0.5, 1);
    expect(stickAt(0, -60).dash).toBe(1);
    p.walkTo(new THREE.Vector3(0, 0, -14), true);
    go(p, 0.9, {});
    expect(p.speed).toBeGreaterThan(8);
    go(p, 4, {});
    expect(Math.hypot(p.position.x, p.position.z + 14)).toBeLessThan(0.25);
    expect(p.speed).toBe(0);
    // a step or two is walked
    const near = stand();
    near.walkTo(new THREE.Vector3(2.4, 0, 0), true);
    let top = 0;
    for (let i = 0; i < 120; i++) {
      near.update(1 / 60, still);
      top = Math.max(top, near.speed);
    }
    expect(top).toBeLessThan(3.3);
  });

  it('they jump on the run without losing their way, and a press just before the feet land is not lost', () => {
    const p = stand();
    go(p, 1.2, { moveY: -1, run: true });
    const from = p.position.z;
    p.jump();
    let top = 0;
    let air = 0;
    do {
      p.update(1 / 60, { ...still, moveY: -1, run: true });
      top = Math.max(top, p.position.y);
      air += 1 / 60;
      expect(p.speed).toBeCloseTo(5.6, 1);
    } while (!p.grounded && air < 2);
    expect(top).toBeGreaterThan(0.7);
    expect(Math.abs(p.position.z - from)).toBeGreaterThan(2.5);
    // up again, and the next jump is asked for a tenth of a second before the landing
    p.jump();
    for (let t = 0; t < 0.45; t += 1 / 60) p.update(1 / 60, { ...still, moveY: -1, run: true });
    expect(p.grounded).toBe(false);
    p.jump();
    let second = 0;
    for (let t = 0; t < 0.4; t += 1 / 60) {
      p.update(1 / 60, { ...still, moveY: -1, run: true });
      if (t > 0.2) second = Math.max(second, p.position.y);
    }
    expect(second).toBeGreaterThan(0.7);
    // one asked for long before is forgotten
    const q = stand();
    q.jump();
    q.update(1 / 60, still);
    q.jump();
    go(q, 1, {});
    expect(q.position.y).toBeLessThan(0.05);
  });

  it('they go round a round thing that stands exactly in the way, and give up at a long wall', () => {
    const yard = buildCollision([boxCollider(0, -0.5, 0, 60, 1, 60), cylinderCollider(0, -5, 1.6, 0.6), boxCollider(0, 1.5, 10.25, 60, 3, 0.5)]);
    const p = new Player(yard, new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100));
    p.teleport(0, 0, 0);
    p.walkTo(new THREE.Vector3(0, 0, -10));
    go(p, 8, {});
    expect(Math.hypot(p.position.x, p.position.z + 10)).toBeLessThan(0.25);
    p.teleport(0, 8, 0);
    p.walkTo(new THREE.Vector3(0, 0, 14));
    go(p, 3, {});
    expect(p.speed).toBe(0);
    expect(Math.abs(p.position.x)).toBeLessThan(0.1);
  });
});

describe('the camera behind the student', () => {
  const still: InputFrame = { moveX: 0, moveY: 0, run: false, lookX: 0, lookY: 0, turn: 0, tilt: 0, zoom: 0, tap: null, rise: 0 };
  /** a floor, and a wall 0.3 m thick whose face towards the student is at z = 0; they stand on its south side and look south */
  const byWall = (z: number, pitch = 0.3): { p: Player; cam: THREE.PerspectiveCamera } => {
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
    const p = new Player(buildCollision([boxCollider(0, -0.5, 0, 60, 1, 60), boxCollider(0, 10, -0.15, 40, 20, 0.3)]), cam);
    p.teleport(0, z, 0);
    p.camPitch = pitch;
    for (let i = 0; i < 90; i++) p.update(1 / 30, still);
    return { p, cam };
  };

  it('never goes into the wall they have their back to: it comes into their head instead, and they are left out of the picture', () => {
    for (const pitch of [-0.4, 0, 0.3, 0.9, 1.3])
      for (const z of [0.31, 0.4, 0.55, 0.7, 0.9, 1.3, 2.5]) {
        const { p, cam } = byWall(z, pitch);
        // (it looks away from the wall, so it may come very near to it)
        expect(cam.position.z, `${z} m from the wall, looking down by ${pitch}`).toBeGreaterThan(0.03);
        // whoever is in the picture is seen from a little way off
        const off = cam.position.distanceTo(new THREE.Vector3(p.position.x, p.position.y + 1.45, p.position.z));
        expect(p.behindEyes, `${z} m from the wall, looking down by ${pitch}, ${off.toFixed(2)} m behind them`).toBe(off < 0.57);
      }
    expect(byWall(0.31).p.behindEyes).toBe(true);
    expect(byWall(2.5).p.behindEyes).toBe(false);
  });

  it('they are back in the picture as soon as they walk away from it, and in it at an experiment', () => {
    const { p, cam } = byWall(0.31);
    for (let i = 0; i < 60; i++) p.update(1 / 30, { ...still, moveY: 1 });
    expect(p.position.z).toBeGreaterThan(2);
    expect(p.behindEyes).toBe(false);
    expect(p.position.z - cam.position.z).toBeGreaterThan(1.2);
    const at = byWall(0.31).p;
    at.setShot({ position: new THREE.Vector3(3, 2, 6), target: new THREE.Vector3(0, 1, 0), fov: 50 });
    for (let i = 0; i < 60; i++) at.update(1 / 30, still);
    expect(at.behindEyes).toBe(false);
  });

  it('keeps off what a hall wants it to keep off, in the same way', () => {
    const { p, cam } = byWall(6);
    p.cameraLimit = () => 0.2;
    for (let i = 0; i < 30; i++) p.update(1 / 30, still);
    expect(cam.position.distanceTo(new THREE.Vector3(p.position.x, p.position.y + 1.45, p.position.z))).toBeCloseTo(0.2, 2);
    expect(p.behindEyes).toBe(true);
    p.cameraLimit = () => 3;
    for (let i = 0; i < 60; i++) p.update(1 / 30, still);
    expect(p.behindEyes).toBe(false);
  });
});

describe('on a slope', () => {
  const still: InputFrame = { moveX: 0, moveY: 0, run: false, lookX: 0, lookY: 0, turn: 0, tilt: 0, zoom: 0, tap: null, rise: 0 };
  // ground that falls towards the south by `slope` metres in every metre, made of 60 strips like the oceanarium's tunnel
  const hill = (slope: number): Player => {
    const g = new THREE.PlaneGeometry(8, 120, 1, 60).rotateX(-Math.PI / 2);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, -at.getZ(i) * slope);
    const p = new Player(buildCollision([g]), new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100));
    p.teleport(0, 0, 0, 0.02);
    for (let i = 0; i < 40; i++) p.update(1 / 60, still);
    return p;
  };
  // the tunnel to the whales falls 0.155 m in a metre; the grass banks up to 0.9
  const SLOPES = [0.1, 0.155, 0.5, 0.8];

  it('a student who stands still does not creep down it', () => {
    for (const slope of SLOPES)
      for (const fps of [60, 30, 20]) {
        const p = hill(slope);
        const [x, y, z] = p.position.toArray();
        for (let i = 0; i < fps * 10; i++) p.update(1 / fps, still);
        expect(Math.hypot(p.position.x - x, p.position.y - y, p.position.z - z), `${slope} at ${fps} pictures a second`).toBeLessThan(0.005);
        expect(p.grounded).toBe(true);
      }
  });

  it('the feet keep to the ground all the way down and all the way up, walking and running', () => {
    for (const slope of SLOPES)
      for (const fps of [60, 30, 20])
        for (const run of [false, true]) {
          const p = hill(slope);
          for (const way of [1, -1]) {
            const from = p.position.z;
            for (let i = 0; i < fps * 4; i++) {
              p.update(1 / fps, { ...still, moveY: way, run });
              const under = -p.position.z * slope;
              expect(p.grounded, `${slope}, ${fps} a second, run ${run}, z ${p.position.z.toFixed(2)}`).toBe(true);
              expect(p.position.y - under).toBeGreaterThan(-0.01);
              // the round end of the body rests a little above the slope; more than that would be a hop
              expect(p.position.y - under).toBeLessThan(0.3 * (Math.hypot(1, slope) - 1) + 0.03);
            }
            expect((p.position.z - from) * way).toBeGreaterThan(run ? 15 : 8);
          }
        }
  });

  it('and all the way down the winding tunnel to the whales, at any number of pictures a second', () => {
    // (cut into flat pieces as in the museum, see world/aqua/rooms.ts)
    const deck = buildCollision([sweep([[TUNNEL.half + 0.2, 0], [-TUNNEL.half - 0.2, 0]], -0.6, TUNNEL_LENGTH + 0.6, 0.7)]);
    /** how far down the tunnel, to the centimetre */
    const along = (at: THREE.Vector3): number => {
      let best = nearestOnTunnel(at.x, at.z).s;
      const off = (s: number): number => Math.hypot(tunnelAt(s).x - at.x, tunnelAt(s).z - at.z);
      for (let step = 0.2; step > 0.005; step /= 2) best = [best - step, best, best + step].reduce((a, b) => (off(b) < off(a) ? b : a));
      return best;
    };
    for (const fps of [60, 50, 40, 36, 32, 30, 28, 24])
      for (const from of [2, 2.3, 2.6]) {
        const p = new Player(deck, new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100));
        const start = tunnelAt(from);
        p.teleport(start.x, start.z, Math.atan2(start.dx, start.dz), start.y + 0.02);
        for (let i = 0; i < 20; i++) p.update(1 / fps, still);
        let s = from;
        let highest = 0;
        for (let i = 0; i < fps * 14 && s < TUNNEL_LENGTH - 2; i++) {
          // the student looks along the tunnel, two metres ahead of them
          const ahead = tunnelAt(Math.min(TUNNEL_LENGTH, s + 2));
          p.camYaw = Math.atan2(ahead.x - p.position.x, ahead.z - p.position.z) + Math.PI;
          p.update(1 / fps, { ...still, moveY: 1, run: true });
          s = along(p.position);
          highest = Math.max(highest, p.position.y - tunnelAt(s).y);
          expect(p.grounded, `${fps} a second, ${s.toFixed(1)} m down`).toBe(true);
        }
        expect(s, `${fps} a second`).toBeGreaterThan(TUNNEL_LENGTH - 2.5);
        expect(highest, `${fps} a second, from ${from} m`).toBeLessThan(0.05);
      }
  });

  it('but off a step or a ledge the student drops, and from a slope they can jump', () => {
    const p = new Player(buildCollision([boxCollider(0, -0.5, -10, 20, 1, 20), boxCollider(0, -0.8, 10, 20, 1, 20)]), new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100));
    p.teleport(0, -2, 0);
    for (let i = 0; i < 10; i++) p.update(1 / 60, still);
    let [air, biggest, was] = [0, 0, p.position.y];
    for (let i = 0; i < 120; i++) {
      p.update(1 / 60, { ...still, moveY: 1 });
      if (p.position.y < -0.02 && p.position.y > -0.27) air++;
      biggest = Math.max(biggest, was - p.position.y);
      was = p.position.y;
    }
    expect(p.position.y).toBeCloseTo(-0.3, 1);
    expect(air).toBeGreaterThan(3); // it takes a few pictures: nobody is set down in one
    expect(biggest).toBeLessThan(0.1);
    const j = hill(0.5);
    const y0 = j.position.y;
    j.jump();
    let top = 0;
    for (let i = 0; i < 40; i++) {
      j.update(1 / 60, still);
      top = Math.max(top, j.position.y - y0);
    }
    expect(top).toBeGreaterThan(0.75);
    expect(j.grounded).toBe(true);
  });
});
