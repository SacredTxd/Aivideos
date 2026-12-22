import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-mirrors';
import { BENCH, MirrorsModel, angleOf, dirOf, fromNormal, incidenceFromSurface, reflect, trace, wrap } from '../../../src/stations/sims/light/light-mirrors.model';

describe('mirrors and a laser', () => {
  it('directions: 0° points to the visitor\'s right and 90° away from the visitor', () => {
    expect(dirOf(0).x).toBeCloseTo(1, 12);
    expect(dirOf(90).z).toBeCloseTo(-1, 12);
    expect(angleOf(dirOf(-135))).toBeCloseTo(-135, 9);
    expect(wrap(190)).toBe(-170);
    expect(wrap(-180)).toBe(180);
  });

  it('the law of reflection: the reflected ray leaves at the angle the incident ray arrived at, on the other side of the normal', () => {
    for (const normal of [-170, -135, -90, -45, -20, 0, 30, 77, 120]) {
      for (const off of [0, 10, 25, 45, 60, 85]) {
        const n = dirOf(normal);
        // a ray arriving at `off` degrees from the normal
        const arrive = dirOf(normal + off + 180);
        const leave = reflect(arrive, n);
        expect(fromNormal({ x: -arrive.x, z: -arrive.z }, n)).toBeCloseTo(off, 6);
        expect(fromNormal(leave, n)).toBeCloseTo(off, 6);
        // the reflected ray is on the other side of the normal from the incident ray
        expect(wrap(angleOf(leave) - normal)).toBeCloseTo(-off, 6);
        // and it is as long as the ray that arrived: nothing is lost in the model
        expect(Math.hypot(leave.x, leave.z)).toBeCloseTo(1, 12);
      }
    }
  });

  it('a ray at 25° to the surface has an angle of incidence of 65°, and so an angle of reflection of 65° (check 1)', () => {
    expect(incidenceFromSurface(25)).toBe(65);
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(65);
    // the same by following a ray: the mirror's surface lies along 0°, its normal along 90°
    const n = dirOf(90);
    const arrive = dirOf(-25); // travelling down towards the mirror, 25° from its surface
    expect(fromNormal({ x: -arrive.x, z: -arrive.z }, n)).toBeCloseTo(65, 9);
    expect(fromNormal(reflect(arrive, n), n)).toBeCloseTo(65, 9);
  });

  it('as it starts, the beam leaves mirror A at 70° and runs off the edge of the bench', () => {
    const t = trace(BENCH.mirrors.map((m) => m.start));
    expect(t.bounces).toHaveLength(1);
    expect(t.bounces[0].mirror).toBe(0);
    expect(t.bounces[0].incidence).toBeCloseTo(70, 9);
    expect(t.bounces[0].reflection).toBeCloseTo(70, 9);
    expect(t.end).toBe('edge');
  });

  it('target 1: both mirrors at 45° to the beam turn it through two right angles, round the wall', () => {
    const t = trace([-45, -135]);
    expect(t.bounces.map((b) => b.mirror)).toEqual([0, 1]);
    for (const b of t.bounces) {
      expect(b.incidence).toBeCloseTo(45, 9);
      expect(b.reflection).toBeCloseTo(45, 9);
    }
    // away from the visitor, then to the right, then back towards the visitor
    expect(angleOf(t.bounces[0].leave)).toBeCloseTo(0, 9);
    expect(angleOf(t.bounces[1].leave)).toBeCloseTo(-90, 9);
    expect(t.end).toBe('target');
    expect(t.target).toBe(0);
  });

  it('target 2: mirror B turned 15° gives 60° and 60°, and the reflected beam swings by 30°', () => {
    const t = trace([-45, -120]);
    expect(t.bounces[1].incidence).toBeCloseTo(60, 9);
    expect(t.bounces[1].reflection).toBeCloseTo(60, 9);
    expect(angleOf(t.bounces[1].leave)).toBeCloseTo(-60, 9);
    expect(angleOf(t.bounces[1].leave) - angleOf(trace([-45, -135]).bounces[1].leave)).toBeCloseTo(30, 9);
    expect(t.end).toBe('target');
    expect(t.target).toBe(1);
    expect(station.explain[2]).toContain('15°');
    expect(station.explain[2]).toContain('30°');
  });

  it('the wall is in the way: no single mirror can light a target, and the laser cannot light one directly', () => {
    for (let a = -180; a < 180; a++) {
      const t = trace([a, 90]); // mirror B turned so that its back faces everything
      expect(t.end === 'target', `mirror A at ${a}°`).toBe(false);
    }
    // straight from the laser to target 1 the wall is crossed
    const wall = BENCH.walls[0];
    expect(BENCH.laser.x).toBeLessThan(wall.x0);
    expect(BENCH.targets[0].x).toBeGreaterThan(wall.x0);
    expect(BENCH.laser.z).toBeGreaterThan(Math.min(wall.z0, wall.z1));
    expect(BENCH.laser.z).toBeLessThan(Math.max(wall.z0, wall.z1));
  });

  it('a beam that meets the back of a mirror stops there', () => {
    const t = trace([135, -135]);
    expect(t.end).toBe('back');
    expect(t.back).toBe(0);
    expect(t.bounces).toHaveLength(0);
  });

  it('the buttons alone light both targets, in order, each after the beam has rested on it', () => {
    const model = new MirrorsModel();
    const press = (mirror: number, way: 1 | -1, times: number) => {
      for (let i = 0; i < times; i++) model.nudge(mirror, way);
    };
    press(0, -1, 5); // A: -20° to -45°
    press(1, -1, 7); // B: -100° to -135°
    expect(model.angles).toEqual([-45, -135]);
    expect(model.step(0.3)).toBe(false);
    expect(model.step(0.3)).toBe(true);
    expect(model.done).toBe(1);
    expect(model.solved).toBe(false);
    press(1, 1, 3); // B: to -120°
    expect(model.step(0.3)).toBe(false);
    expect(model.step(0.3)).toBe(true);
    expect(model.solved).toBe(true);
  });

  it('target 2 does not count before target 1, and a hand-turned mirror settles on a whole degree', () => {
    const model = new MirrorsModel();
    model.set(0, -45.3);
    model.set(1, -119.6);
    expect(model.angles).toEqual([-45, -120]);
    expect(model.path.target).toBe(1);
    model.step(1);
    expect(model.done).toBe(0);
    // a button from an angle between the steps goes to the next multiple of 5°
    model.set(1, -118);
    model.nudge(1, -1);
    expect(model.angles[1]).toBe(-120);
    model.set(1, -118);
    model.nudge(1, 1);
    expect(model.angles[1]).toBe(-115);
  });

  it('the image in a plane mirror is as far behind the mirror as the object is in front (check 2)', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toBe('Virtual, upright, the same size, 2 m behind the mirror');
    // two rays from an object 2 m in front of a mirror along x = 0, reflected, traced back, meet 2 m behind it
    const object = { x: 2, z: 0 };
    const n = dirOf(0);
    const meet = [20, -35].map((a) => {
      const d = dirOf(180 + a);
      const s = -object.x / d.x; // where the ray reaches the mirror
      const at = { x: 0, z: object.z + d.z * s };
      const out = reflect(d, n);
      // follow the reflected ray backwards to the line through the object at right angles to the mirror
      const back = (object.z - at.z) / out.z;
      return at.x + out.x * back;
    });
    expect(meet[0]).toBeCloseTo(-2, 9);
    expect(meet[1]).toBeCloseTo(-2, 9);
  });
});
