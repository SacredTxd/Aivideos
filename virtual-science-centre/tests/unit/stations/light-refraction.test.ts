import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-refraction';
import {
  BENCH,
  LIGHT,
  RefractionModel,
  TABLE,
  criticalAngle,
  fromNormal,
  indexShown,
  rays,
  reflectance,
  refraction,
  refractiveIndex,
  sine3,
  speedIn,
  tenth,
  working,
} from '../../../src/stations/sims/light/light-refraction.model';

describe('refraction bench', () => {
  it('Snell\'s law gives the readings on the glass block: 30° → 19.5°, 45° → 28.1°, 60° → 35.3°', () => {
    expect(tenth(refraction(30, 1, BENCH.glass)!)).toBe(19.5);
    expect(tenth(refraction(45, 1, BENCH.glass)!)).toBe(28.1);
    expect(tenth(refraction(60, 1, BENCH.glass)!)).toBe(35.3);
    // along the normal the ray goes straight on
    expect(refraction(0, 1, BENCH.glass)).toBe(0);
    // the working behind one of them: sin 30° = 0.5, 0.5 ÷ 1.5 = 0.3333, and that is the sine of 19.47°
    expect(Math.sin((19.4712 * Math.PI) / 180)).toBeCloseTo(0.5 / 1.5, 5);
  });

  it('sin i ÷ sin r comes to 1.50 at every marked angle, worked from the figures on the board', () => {
    for (const i of BENCH.marks) {
      const r = tenth(refraction(i, 1, BENCH.glass)!);
      expect(indexShown(i, r).toFixed(2)).toBe('1.50');
      expect(refractiveIndex(i, r)).toBeCloseTo(1.5, 2);
    }
    expect(sine3(30)).toBe(0.5);
    expect(sine3(19.5)).toBe(0.334);
    expect(working({ i: 30, r: 19.5 })).toBe('sin 30° ÷ sin 19.5° = 0.500 ÷ 0.334 = 1.50');
    expect(working({ i: 45, r: 28.1 })).toBe('sin 45° ÷ sin 28.1° = 0.707 ÷ 0.471 = 1.50');
    expect(working({ i: 60, r: 35.3 })).toBe('sin 60° ÷ sin 35.3° = 0.866 ÷ 0.578 = 1.50');
  });

  it('the liquid: 60° gives 40.6°, and every mark gives 1.33, the refractive index of water', () => {
    expect(tenth(refraction(60, 1, BENCH.liquid)!)).toBe(40.6);
    for (const i of BENCH.marks) expect(indexShown(i, tenth(refraction(i, 1, BENCH.liquid)!)).toFixed(2)).toBe('1.33');
    expect(working({ i: 60, r: 40.6 })).toBe('sin 60° ÷ sin 40.6° = 0.866 ÷ 0.651 = 1.33');
    expect(TABLE.find((t) => t.n === BENCH.liquid)!.id).toBe('water');
    // no other row of the table could be mistaken for it
    for (const t of TABLE) if (t.id !== 'water') expect(Math.abs(t.n - 1.33)).toBeGreaterThan(0.1);
  });

  it('n = c ÷ v: light travels at 2.0 × 10⁸ m/s in the glass', () => {
    expect(LIGHT).toBe(3.0e8);
    expect(speedIn(BENCH.glass)).toBeCloseTo(2.0e8, 3);
    expect(speedIn(BENCH.liquid)).toBeGreaterThan(speedIn(BENCH.glass));
  });

  it('into the denser medium the ray bends towards the normal and crosses to the other side of it', () => {
    for (const i of [-80, -60, -45, -30, -5, 5, 30, 45, 60, 80]) {
      const R = rays(i, 1, BENCH.glass);
      for (const d of [R.incident, R.reflected, R.refracted!]) expect(Math.hypot(d.x, d.z)).toBeCloseTo(1, 12);
      // the incident ray comes from the visitor's side and travels away from the visitor
      expect(R.incident.z).toBeLessThan(0);
      expect(fromNormal(R.incident)).toBeCloseTo(Math.abs(i), 9);
      // the refracted ray carries on away from the visitor, on the same sideways course, but closer to the normal
      expect(R.refracted!.z).toBeLessThan(0);
      expect(Math.sign(R.refracted!.x)).toBe(Math.sign(R.incident.x));
      expect(fromNormal(R.refracted!)).toBeLessThan(Math.abs(i));
      expect(fromNormal(R.refracted!)).toBeCloseTo(R.r!, 9);
      // Snell's law holds for the two directions drawn
      expect(Math.sin((fromNormal(R.incident) * Math.PI) / 180)).toBeCloseTo(BENCH.glass * Math.sin((fromNormal(R.refracted!) * Math.PI) / 180), 9);
      // the reflected ray comes back towards the visitor at the angle of incidence, on the other side of the normal from the ray box
      expect(R.reflected.z).toBeGreaterThan(0);
      expect(fromNormal(R.reflected)).toBeCloseTo(Math.abs(i), 9);
      expect(Math.sign(R.reflected.x)).toBe(Math.sign(R.incident.x));
    }
    const straight = rays(0, 1, BENCH.glass);
    expect(straight.refracted!.x).toBeCloseTo(0, 12);
    expect(straight.refracted!.z).toBe(-1);
  });

  it('out of the denser medium the ray bends away from the normal, until there is no refracted ray', () => {
    for (const i of [10, 20, 30, 40]) {
      const R = rays(i, BENCH.glass, 1);
      expect(R.r!).toBeGreaterThan(i);
      expect(fromNormal(R.refracted!)).toBeCloseTo(R.r!, 9);
    }
    expect(rays(45, BENCH.glass, 1).refracted).toBeNull();
    expect(criticalAngle(BENCH.glass)).toBeCloseTo(41.81, 2);
    expect(criticalAngle(2)).toBeCloseTo(30, 9);
    // the path of light can be reversed: 19.47° inside the glass comes out at 30°
    expect(refraction(refraction(30, 1, 1.5)!, 1.5, 1)!).toBeCloseTo(30, 9);
  });

  it('only a small share of the light is reflected, more as the ray leans over', () => {
    expect(reflectance(0, 1, 1.5)).toBeCloseTo(0.04, 9);
    let last = 0;
    for (const i of [0, 30, 45, 60, 75, 80, 89]) {
      const share = reflectance(i, 1, 1.5);
      expect(share).toBeGreaterThanOrEqual(last);
      expect(share).toBeLessThan(1);
      last = share;
    }
    expect(reflectance(60, 1, 1.5)).toBeLessThan(0.1);
    expect(reflectance(50, 1.5, 1)).toBe(1);
  });

  it('the ray box settles on whole degrees, clicks onto the marks and stops at 80°', () => {
    const m = new RefractionModel();
    expect(m.angle).toBe(BENCH.start);
    m.set(29.2);
    expect(m.angle).toBe(30);
    expect(m.onMark).toBe(true);
    m.set(-46.4);
    expect(m.angle).toBe(-45);
    expect(m.i).toBe(45);
    m.set(37.4);
    expect(m.angle).toBe(37);
    expect(m.onMark).toBe(false);
    m.set(140);
    expect(m.angle).toBe(80);
    m.set(-171);
    expect(m.angle).toBe(-80);
    m.set(0);
    m.nudge(1);
    expect(m.angle).toBe(5);
    for (let i = 0; i < 5; i++) m.nudge(1);
    expect(m.angle).toBe(30);
    expect(m.r).toBe(19.5);
  });

  it('the whole station: three readings on glass, the tank put on, a reading, and the liquid named', () => {
    const m = new RefractionModel();
    expect(m.note()).toBe('off-mark');
    expect(m.name('water')).toBe('early');
    m.set(30);
    expect(m.note()).toBe('glass');
    expect(m.note()).toBe('again');
    m.set(-45);
    expect(m.note()).toBe('glass');
    m.set(60);
    expect(m.note()).toBe('glass');
    expect(m.glass).toEqual([{ i: 30, r: 19.5 }, { i: 45, r: 28.1 }, { i: 60, r: 35.3 }]);
    expect(m.glassDone).toBe(true);
    expect(m.solved).toBe(false);
    expect(m.swap()).toBe(true);
    expect(m.block).toBe('liquid');
    // no reading while a block is in the air
    expect(m.note()).toBe('moving');
    expect(m.swap()).toBe(false);
    m.step(BENCH.swap + 0.01);
    expect(m.moving).toBe(0);
    expect(m.index).toBe(1.33);
    expect(m.note()).toBe('liquid');
    expect(m.liquid).toEqual({ i: 60, r: 40.6 });
    expect(m.name('oil')).toBe('wrong');
    expect(m.wrong).toBe(1);
    expect(m.solved).toBe(false);
    expect(m.name('water')).toBe('right');
    expect(m.solved).toBe(true);
  });

  it('the checks: sin 50° ÷ sin 30° is 1.5 to two significant figures, and the ray bends towards the normal', () => {
    const [first, second] = station.checks;
    expect(first.kind).toBe('number');
    if (first.kind !== 'number') return;
    expect(refractiveIndex(50, 30)).toBeCloseTo(1.532, 3);
    expect(Number(refractiveIndex(50, 30).toPrecision(2))).toBe(first.answer);
    expect(Math.abs(refractiveIndex(50, 30) - first.answer)).toBeLessThanOrEqual(first.tolerance);
    expect(sine3(50)).toBe(0.766);
    expect(second.kind === 'mcq' && second.options[second.answer]).toContain('towards the normal');
    expect(refraction(40, 1, 1.5)!).toBeLessThan(40);
  });

  it('the station is the hall\'s second, with its ring in front of the bench', () => {
    expect(station.number).toBe(2);
    expect(station.hall).toBe('light');
    expect(station.sim).toBe('light-refraction');
    expect(station.explain.join(' ')).toContain('3.0 × 10⁸ m/s ÷ 1.50 = 2.0 × 10⁸ m/s');
    expect(station.explain.join(' ')).toContain('sin 60° ÷ sin 40.6° = 1.33');
  });
});
