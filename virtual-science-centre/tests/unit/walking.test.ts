// How the character moves: the feet of the gait, the joints, and what the controller does with speed and direction.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { InputFrame } from '../../src/core/input';
import { boxCollider, cylinderCollider } from '../../src/core/geo';
import { Animator, footAt } from '../../src/player/avatar/animate';
import { gaitAt, landing, leaving, newGait, strideOf } from '../../src/player/avatar/gait';
import { BALL, makeBuild, makeRig } from '../../src/player/avatar/rig';
import type { AvatarState } from '../../src/player/avatarTypes';
import { Player } from '../../src/player/controller';
import { buildCollision } from '../../src/world/collision';

const deg = (r: number): number => (r * 180) / Math.PI;
const SPEEDS = [0.6, 1.1, 1.9, 2.6, 3.2, 5.6];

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
  const still: InputFrame = { moveX: 0, moveY: 0, run: false, lookX: 0, lookY: 0, turn: 0, zoom: 0, tap: null, rise: 0 };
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
