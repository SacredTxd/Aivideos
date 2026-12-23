import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-fibre';
import {
  BLOCK,
  CRITICAL,
  FIBRE,
  FibreModel,
  GLASS,
  LAUNCH,
  axis,
  bendRadius,
  endOf,
  inside,
  sineOfCritical,
  tightest,
  trace,
} from '../../../src/stations/sims/light/light-fibre.model';
import { RAD, criticalAngle, fromNormal, rays, refraction, tenth } from '../../../src/stations/sims/light/light-refraction.model';

const sin = (deg: number): number => Math.sin(deg * RAD);

describe('optical fibre bench: the block', () => {
  it('out of glass the ray bends away from the normal: 20° → 30.9°, 30° → 48.6°, 40° → 74.6°', () => {
    expect(inside(20).r).toBe(30.9);
    expect(inside(30).r).toBe(48.6);
    expect(inside(40).r).toBe(74.6);
    for (const i of BLOCK.marks) expect(inside(i).r!).toBeGreaterThan(i);
    // the working behind one of them: 1.50 × sin 30° = 0.75, and that is the sine of 48.59°
    expect(GLASS * sin(30)).toBeCloseTo(0.75, 10);
    expect(sin(48.5904)).toBeCloseTo(0.75, 5);
    // along the normal the ray goes straight out
    expect(inside(0).r).toBe(0);
  });

  it('the critical angle: sin c = 1 ÷ 1.50 = 0.667, c = 41.8°, where the refracted ray runs along the surface', () => {
    expect(sineOfCritical(GLASS).toFixed(3)).toBe('0.667');
    expect(CRITICAL.toFixed(1)).toBe('41.8');
    expect(sin(CRITICAL)).toBeCloseTo(1 / 1.5, 12);
    expect(refraction(CRITICAL - 1e-9, GLASS, 1)!).toBeGreaterThan(89.9);
    // one degree either side, as the ray box is set: a refracted ray at 41°, none at 42°
    expect(inside(41).r).toBe(79.8);
    expect(inside(42).r).toBeNull();
    expect(inside(42).reflected).toBe(1);
    expect(Math.abs(BLOCK.about - CRITICAL)).toBeLessThan(0.5);
  });

  it('the refracted ray weakens and the reflected ray strengthens as the angle of incidence grows', () => {
    let last = 0;
    for (let i = 0; i <= 41; i++) {
      const share = inside(i).reflected;
      expect(share).toBeGreaterThanOrEqual(last);
      expect(share).toBeLessThan(1);
      last = share;
    }
    expect(inside(20).reflected).toBeLessThan(0.05);
    expect(inside(41).reflected).toBeGreaterThan(0.3);
    for (let i = 42; i <= 80; i++) expect(inside(i).reflected).toBe(1);
  });

  it('the rays are drawn where Snell\'s law and the law of reflection put them', () => {
    for (let i = -80; i <= 80; i += 1) {
      const R = rays(i, GLASS, 1);
      // the light comes from the visitor's side, through the glass
      expect(R.incident.z).toBeLessThan(0);
      // reflected: back into the glass, at the same angle on the other side of the normal
      expect(R.reflected.z).toBeGreaterThan(0);
      expect(fromNormal(R.reflected)).toBeCloseTo(Math.abs(i), 9);
      expect(Math.sign(R.reflected.x) || 0).toBe(Math.sign(R.incident.x) || 0);
      if (Math.abs(i) > CRITICAL) {
        expect(R.refracted).toBeNull();
        expect(R.reflectedShare).toBe(1);
      } else {
        // refracted: out into the air beyond the flat face, further from the normal, on the far side of it
        expect(R.refracted!.z).toBeLessThan(0);
        expect(GLASS * sin(Math.abs(i))).toBeCloseTo(sin(fromNormal(R.refracted!)), 9);
        if (i !== 0) {
          expect(fromNormal(R.refracted!)).toBeGreaterThan(Math.abs(i));
          expect(Math.sign(R.refracted!.x)).toBe(Math.sign(R.incident.x));
        }
      }
    }
  });
});

describe('optical fibre bench: the model fibre', () => {
  it('the laser enters at 50° in air and travels at 30.7° to the axis in the glass', () => {
    expect(tenth(LAUNCH)).toBe(30.7);
    expect(sin(FIBRE.aim) / sin(LAUNCH)).toBeCloseTo(GLASS, 10);
  });

  it('the fibre keeps its length as it bends, and its end is where the receivers stand', () => {
    expect(endOf(0).x).toBeCloseTo(1.24, 10);
    expect(endOf(0).z).toBe(0);
    // a quarter turn: the bend is a quarter of a circle of radius 1.0 ÷ (π/2) = 0.637 m
    expect(bendRadius(90)).toBeCloseTo(0.6366, 4);
    expect(endOf(90).x).toBeCloseTo(0.24 + 0.6366, 4);
    expect(endOf(90).z).toBeCloseTo(0.6366, 4);
    expect(endOf(90).dir.x).toBeCloseTo(0, 9);
    expect(endOf(90).dir.z).toBeCloseTo(1, 9);
    // a half turn: a half circle of radius 0.318 m, and the end faces back the way it came
    expect(bendRadius(180)).toBeCloseTo(0.3183, 4);
    expect(endOf(180).x).toBeCloseTo(0.24, 9);
    expect(endOf(180).z).toBeCloseTo(0.6366, 4);
    expect(endOf(180).dir.x).toBeCloseTo(-1, 9);
    for (const turn of [0, 37, 90, 180, 200]) {
      let length = 0;
      let last = axis(turn, 0);
      for (let k = 1; k <= 1240; k++) {
        const p = axis(turn, k / 1000);
        length += Math.hypot(p.x - last.x, p.z - last.z);
        last = p;
      }
      expect(length).toBeCloseTo(FIBRE.lead + FIBRE.free, 4);
    }
  });

  it('straight: every bounce is at 59.3°, more than the critical angle, and all the light arrives', () => {
    const T = trace(0);
    expect(T.bounces.length).toBeGreaterThanOrEqual(6);
    for (const b of T.bounces) {
      expect(tenth(b.i)).toBe(59.3);
      expect(b.i).toBeCloseTo(90 - LAUNCH, 9);
      expect(b.total).toBe(true);
    }
    expect(T.leaks).toHaveLength(0);
    expect(T.arriving).toBe(1);
    // the ray never leaves the glass, and each reflection turns it back across the fibre at the same angle
    for (const s of T.path) {
      expect(Math.abs(s.z0)).toBeLessThanOrEqual(FIBRE.half + 1e-12);
      expect(Math.abs((s.z1 - s.z0) / (s.x1 - s.x0))).toBeCloseTo(Math.tan(LAUNCH * RAD), 9);
    }
    for (let k = 1; k < T.path.length; k++) expect(Math.sign(T.path[k].z1 - T.path[k].z0)).toBe(-Math.sign(T.path[k - 1].z1 - T.path[k - 1].z0));
    // light is reversible: it leaves the far end at 50° to the axis, as it came in
    expect(Math.acos(T.out!.x) / RAD).toBeCloseTo(FIBRE.aim, 9);
  });

  it('the gentle bend to receiver A: total internal reflection at every bounce, nothing lost', () => {
    const T = trace(FIBRE.docks.A);
    expect(T.leaks).toHaveLength(0);
    expect(T.arriving).toBe(1);
    for (const b of T.bounces) {
      expect(b.total).toBe(true);
      expect(b.i).toBeGreaterThan(CRITICAL);
    }
    const inBend = T.bounces.filter((b) => b.bend).map((b) => tenth(b.i));
    expect(Math.min(...inBend)).toBe(48.1);
    expect(Math.max(...inBend)).toBe(60.5);
    // the ray stays between the two walls of the bend
    const R = bendRadius(FIBRE.docks.A);
    for (const s of T.path.filter((p) => p.x0 >= FIBRE.lead)) {
      const d = Math.hypot(s.x1 - FIBRE.lead, s.z1 - R);
      expect(d).toBeGreaterThan(R - FIBRE.half - 1e-6);
      expect(d).toBeLessThan(R + FIBRE.half + 1e-6);
    }
  });

  it('the tight bend to receiver B: 40.1° at the outside wall, less than the critical angle, so light escapes', () => {
    const T = trace(FIBRE.docks.B);
    expect(T.leaks.length).toBeGreaterThanOrEqual(3);
    expect(T.arriving).toBeLessThan(0.02);
    const R = bendRadius(FIBRE.docks.B);
    for (const l of T.leaks) {
      expect(tenth(l.i)).toBe(40.1);
      expect(l.i).toBeLessThan(CRITICAL);
      // Snell's law for the escaping ray, which bends away from the normal
      expect(GLASS * sin(l.i)).toBeCloseTo(sin(l.r), 9);
      expect(l.r).toBeGreaterThan(l.i);
      // it leaves through the outside wall of the bend, at r from the normal there (the radius)
      const out = { x: (l.x - FIBRE.lead) / (R + FIBRE.half), z: (l.z - R) / (R + FIBRE.half) };
      expect(Math.hypot(out.x, out.z)).toBeCloseTo(1, 6);
      expect(Math.acos(l.dir.x * out.x + l.dir.z * out.z) / RAD).toBeCloseTo(l.r, 6);
    }
    // nothing is made or lost: what arrives and what escapes add up to all the light (to the 0.1% the trace stops at)
    expect(T.arriving + T.leaks.reduce((s, l) => s + l.power, 0)).toBeCloseTo(1, 2);
    // the inside wall still reflects everything
    for (const b of T.bounces.filter((x) => x.i > CRITICAL)) expect(b.total).toBe(true);
  });

  it('in a bend the angle of incidence at the outside wall is the same at every bounce', () => {
    for (const turn of [60, 90, 120, 180]) {
      const R = bendRadius(turn);
      const outer = trace(turn).bounces.filter((b) => b.bend && Math.hypot(b.x - FIBRE.lead, b.z - R) > R);
      expect(outer.length).toBeGreaterThanOrEqual(2);
      for (const b of outer) expect(b.i).toBeCloseTo(outer[0].i, 6);
    }
  });

  it('light starts to escape when the bend is tighter than 0.36 m, a turn of 158°', () => {
    // where the ray is when it enters the bend sets the limit: here 0.85 of the way to the inside wall
    const join = trace(90).path.find((s) => Math.abs(s.x1 - FIBRE.lead) < 1e-9)!;
    expect(join.z1 / FIBRE.half).toBeCloseTo(0.851, 3);
    const limit = tightest(join.z1);
    expect(limit).toBeCloseTo(0.362, 3);
    for (let turn = 0; turn <= FIBRE.limit; turn++) {
      const T = trace(turn);
      if (bendRadius(turn) > limit) {
        expect(T.leaks).toHaveLength(0);
        expect(T.arriving).toBe(1);
      } else {
        expect(T.leaks.length).toBeGreaterThan(0);
        expect(T.arriving).toBeLessThan(FIBRE.enough);
      }
    }
    expect(FIBRE.free / limit / RAD).toBeCloseTo(158.2, 1);
    // receiver A is safe wherever the ray enters the bend; receiver B is past the limit
    expect(bendRadius(FIBRE.docks.A)).toBeGreaterThan(tightest(FIBRE.half));
    expect(bendRadius(FIBRE.docks.B)).toBeLessThan(limit);
  });
});

describe('optical fibre station', () => {
  it('the ray box settles on whole degrees, clicks onto the marks, and leaves every degree free near the critical angle', () => {
    const m = new FibreModel();
    expect(m.angle).toBe(BLOCK.start);
    m.set(20.9);
    expect(m.angle).toBe(20);
    m.set(-31.2);
    expect(m.angle).toBe(-30);
    m.set(38.6);
    expect(m.angle).toBe(40);
    m.set(40.6);
    expect(m.angle).toBe(41);
    m.set(41.6);
    expect(m.angle).toBe(42);
    m.set(95);
    expect(m.angle).toBe(BLOCK.limit);
    // the buttons move it by exact steps, on the side it is on
    m.set(-20);
    m.nudge(-1);
    expect(m.angle).toBe(-19);
    m.nudge(5);
    expect(m.angle).toBe(-24);
    m.nudge(-30);
    expect(m.angle).toBe(0);
    m.nudge(1);
    expect(m.angle).toBe(1);
  });

  it('is worked through: readings, the critical angle by hand, total internal reflection, then the fibre', () => {
    const m = new FibreModel();
    for (let k = 0; k < 6; k++) m.nudge(BLOCK.step);
    expect(m.angle).toBe(40);
    expect(m.seen).toEqual([20, 30, 40]);
    expect(m.face.r).toBe(74.6);
    expect(m.mark()).toBe('below');
    m.nudge(1);
    m.nudge(1);
    expect(m.i).toBe(42);
    expect(m.face.r).toBeNull();
    expect(m.mark()).toBe('found');
    expect(m.critical).toBe(42);
    expect(m.mark()).toBe('again');
    expect(m.blockDone).toBe(false);
    m.nudge(BLOCK.step);
    expect(m.beyond).toBe(true);
    expect(m.blockDone).toBe(true);
    expect(m.solved).toBe(false);
    // the fibre: loose end, then the tight bend, then the gentle one
    expect(m.pulse()).toBe('loose');
    m.bend(176);
    expect(m.turn).toBe(180);
    expect(m.dock).toBe('B');
    expect(m.leaked).toBe(true);
    expect(m.percent).toBe(0);
    expect(m.pulse()).toBe('weak');
    expect(m.read).toBe(0);
    m.bend(94);
    expect(m.dock).toBe('A');
    expect(m.percent).toBe(100);
    for (let k = 1; k <= FIBRE.pulses; k++) {
      expect(m.solved).toBe(false);
      expect(m.pulse()).toBe('read');
      expect(m.read).toBe(k);
    }
    expect(m.solved).toBe(true);
    expect(m.sent).toBe(FIBRE.pulses + 2);
  });

  it('the critical angle counts within 1° of 42°, and not otherwise', () => {
    for (let i = 0; i <= 80; i++) {
      const m = new FibreModel();
      m.set(i, false);
      const got = m.mark();
      if (i >= 41 && i <= 43) expect(got).toBe('found');
      else expect(got).toBe(i < 41 ? 'below' : 'beyond');
    }
  });

  it('a button can carry the fibre past a receiver without it clicking in', () => {
    const m = new FibreModel();
    m.bend(88, false);
    expect(m.turn).toBe(88);
    expect(m.dock).toBeNull();
    m.bend(88);
    expect(m.dock).toBe('A');
    m.bend(500);
    expect(m.turn).toBe(FIBRE.limit);
  });

  it('the checks are right', () => {
    const [calc, conditions] = station.checks;
    if (calc.kind !== 'number' || conditions.kind !== 'mcq') throw new Error('unexpected kinds of check');
    // n = 2.0: sin c = 0.50, c = 30°
    expect(sineOfCritical(2.0)).toBe(0.5);
    expect(criticalAngle(2.0)).toBeCloseTo(30, 9);
    expect(calc.answer).toBe(30);
    expect(calc.feedback).toContain('1 ÷ 2.0 = 0.50');
    expect(conditions.options[conditions.answer]).toMatch(/denser medium towards a less dense one.*greater than the critical angle/);
  });

  it('the station is the third of the hall and says what the model says', () => {
    expect(station.id).toBe('light-fibre');
    expect(station.hall).toBe('light');
    expect(station.number).toBe(3);
    expect(station.title.endsWith('?')).toBe(true);
    const text = station.explain.join(' ');
    for (const mark of BLOCK.marks) expect(text).toContain(`${inside(mark).r!.toFixed(1)}°`);
    expect(text).toContain(`${CRITICAL.toFixed(1)}°`);
    expect(text).toContain('1 ÷ 1.50 = 0.667');
    expect(text).toContain('total internal reflection');
    expect(text).toContain('endoscope');
  });
});
