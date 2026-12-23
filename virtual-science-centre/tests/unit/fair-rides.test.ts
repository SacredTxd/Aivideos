import { describe, expect, it } from 'vitest';
import { AREA, PLATFORM, TOWER_AT } from '../../src/world/fair/layout';
import { coasterBoard, towerBoard } from '../../src/world/fair/boards.text';
import { COASTER, CoasterRun, TOWER, TRACK, TowerRun, coasterFigures, fallSpeed, fallen, freeSpeed, heightAt, idealSpeed, kmh, phaseAt, speedAt, stoppingDistance, towerFigures, trackAt } from '../../src/world/fair/rides.model';

/** The tops of the hills and the bottoms of the dips after the chain lets go, found from the track itself. */
function turningPoints(): { tops: { s: number; y: number }[]; dips: { s: number; y: number }[] } {
  const tops: { s: number; y: number }[] = [];
  const dips: { s: number; y: number }[] = [];
  const pts = TRACK.points.filter((p) => p.s > TRACK.release + 1 && p.s < TRACK.brake);
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1].y, pts[i].y, pts[i + 1].y];
    if (b > a && b >= c && b - Math.min(...pts.slice(Math.max(0, i - 80), i).map((p) => p.y)) > 3) tops.push({ s: pts[i].s, y: b });
    if (b < a && b <= c && Math.max(...pts.slice(Math.max(0, i - 80), i).map((p) => p.y)) - b > 3) dips.push({ s: pts[i].s, y: b });
  }
  return { tops, dips };
}

function ridden(): CoasterRun {
  const run = new CoasterRun();
  while (!run.done && run.time < 600) run.step(1 / 30);
  return run;
}

describe('roller coaster: the track', () => {
  it('is a closed loop that starts and ends at the platform, inside the fair', () => {
    const first = TRACK.points[0];
    const last = TRACK.points[TRACK.points.length - 1];
    expect(Math.hypot(last.x - first.x, last.z - first.z)).toBeLessThan(0.01);
    expect(last.y).toBeCloseTo(first.y, 6);
    expect(first.x).toBe(COASTER.start.x);
    expect(first.z).toBe(COASTER.start.z);
    for (const p of TRACK.points) {
      expect(p.x).toBeGreaterThan(AREA.minX + 3);
      expect(p.x).toBeLessThan(AREA.maxX - 3);
      expect(p.z).toBeGreaterThan(AREA.minZ + 3);
      expect(p.z).toBeLessThan(AREA.maxZ - 3);
    }
    // the car waits beside the platform, which lies just south of the rails
    expect(PLATFORM.minZ - COASTER.start.z).toBeGreaterThan(0.6);
    expect(PLATFORM.minZ - COASTER.start.z).toBeLessThan(1.2);
    expect(COASTER.start.x).toBeGreaterThan(PLATFORM.minX);
    expect(COASTER.start.x).toBeLessThan(PLATFORM.maxX);
  });

  it('is about 380 m round, and no part of it is higher than the top of the lift hill, 30 m', () => {
    expect(TRACK.length).toBeGreaterThan(370);
    expect(TRACK.length).toBeLessThan(385);
    const highest = Math.max(...TRACK.points.map((p) => p.y));
    expect(highest).toBeCloseTo(COASTER.top, 6);
    expect(COASTER.top).toBe(30);
    expect(heightAt(TRACK.release)).toBeCloseTo(30, 1);
    // and it never dips below the rails at the platform
    expect(Math.min(...TRACK.points.map((p) => p.y))).toBeGreaterThanOrEqual(COASTER.railLow - 1e-9);
  });

  it('has three hills after the lift, each lower than the one before: 30 m, about 20 m, about 16 m', () => {
    const { tops, dips } = turningPoints();
    expect(tops.length).toBe(2);
    expect(tops[0].y).toBeCloseTo(20.2, 1);
    expect(tops[1].y).toBeCloseTo(16.2, 1);
    expect(COASTER.top).toBeGreaterThan(tops[0].y);
    expect(tops[0].y).toBeGreaterThan(tops[1].y);
    // the first drop goes almost to the ground: the rails are 2.0 m up at the bottom of it
    expect(dips[0].y).toBeCloseTo(2.0, 1);
    expect(dips[1].y).toBeCloseTo(3.0, 1);
  });

  it('is never steeper than 45 degrees, and keeps away from the drop tower', () => {
    const steepest = Math.max(...TRACK.points.map((p) => Math.abs(p.ty)));
    expect((Math.asin(steepest) * 180) / Math.PI).toBeLessThanOrEqual(45.01);
    for (const p of TRACK.points) expect(Math.hypot(p.x - TOWER_AT.x, p.z - TOWER_AT.z)).toBeGreaterThan(8);
  });
});

describe('roller coaster: the speed of the car', () => {
  it('is hauled up the lift hill at a steady 5 m/s', () => {
    expect(COASTER.liftSpeed).toBe(5);
    for (let s = TRACK.lift; s < TRACK.release; s += 5) expect(speedAt(s)).toBe(5);
    expect(phaseAt(TRACK.lift + 1)).toBe('lift');
    expect(phaseAt(TRACK.release + 1)).toBe('run');
  });

  it('with nothing lost, v² = v₀² + 2g(h₀ − h): from 5 m/s at 30 m to 24.2 m/s at 2.0 m', () => {
    // v² = 5² + 2 × 10 × (30 − 2.0) = 25 + 560 = 585, v = 24.2 m/s
    expect(idealSpeed(2)).toBeCloseTo(Math.sqrt(585), 12);
    expect(idealSpeed(2)).toBeCloseTo(24.19, 2);
    expect(idealSpeed(30)).toBe(5);
    // back at the height it started from, it would have the speed it started with
    expect(idealSpeed(COASTER.top)).toBe(COASTER.liftSpeed);
  });

  it('with the loss, v² = v₀² + 2g(h₀ − h) − 2 × 0.06 × g × distance, and the car is always slower than with nothing lost', () => {
    expect(COASTER.resistance).toBe(0.06);
    const s = TRACK.release + 40;
    const h = heightAt(s);
    expect(freeSpeed(s) ** 2).toBeCloseTo(25 + 20 * (30 - h) - 2 * 0.06 * 10 * 40, 9);
    for (let d = TRACK.release + 2; d < TRACK.brake; d += 3) expect(freeSpeed(d)).toBeLessThan(idealSpeed(heightAt(d)));
    // every 100 m of track costs as much energy as a 6 m climb: mg × 6 = 0.06 mg × 100
    expect(0.06 * 100).toBeCloseTo(6, 12);
  });

  it('is fastest at the bottom of the first drop: 22.5 m/s, which is 81 km/h, with the rails 2.0 m up', () => {
    const F = coasterFigures();
    expect(F.topSpeed).toBeCloseTo(22.5, 1);
    expect(kmh(F.topSpeed)).toBeCloseTo(81, 0);
    expect(F.topSpeedHeight).toBeCloseTo(2.0, 1);
    const { dips } = turningPoints();
    const run = ridden();
    // within a few metres of the lowest point of the first drop (the loss moves the fastest point a little before it)
    expect(Math.abs(run.maxSpeedAt.s - dips[0].s)).toBeLessThan(4);
    // by hand, from the distance the car has run since the chain let go
    const d = run.maxSpeedAt.s - TRACK.release;
    expect(run.maxSpeed ** 2).toBeCloseTo(25 + 20 * (30 - run.maxSpeedAt.height) - 1.2 * d, 0);
    // the brake run is lower still, but the car reaches it more slowly, because of the energy transferred to the surroundings
    expect(heightAt(TRACK.brake)).toBeLessThan(dips[0].y);
    expect(freeSpeed(TRACK.brake)).toBeLessThan(F.topSpeed);
  });

  it('clears every later hill with energy to spare', () => {
    const { tops } = turningPoints();
    // 9.8 m/s over the second hill and 8.6 m/s over the third
    expect(freeSpeed(tops[0].s)).toBeCloseTo(9.8, 0);
    expect(freeSpeed(tops[1].s)).toBeCloseTo(8.6, 0);
    let least = Infinity;
    for (let s = TRACK.release; s <= TRACK.brake; s += 0.5) least = Math.min(least, freeSpeed(s));
    // it is never slower than just after the chain lets go
    expect(least).toBeGreaterThan(4.5);
    // and it could still climb: the spare kinetic energy over the second hill would lift it ½v²/g = 4.8 m more
    expect(freeSpeed(tops[0].s) ** 2 / 20).toBeGreaterThan(4);
  });

  it('is braked evenly to a crawl and stops at the platform', () => {
    expect(phaseAt(TRACK.brake + 1)).toBe('brakes');
    const v0 = freeSpeed(TRACK.brake);
    const a = (v0 ** 2 - COASTER.creep ** 2) / (2 * (TRACK.brakeEnd - TRACK.brake));
    // gentler than the drop tower's brakes
    expect(a).toBeGreaterThan(5);
    expect(a).toBeLessThan(9);
    expect(speedAt(TRACK.brakeEnd)).toBeCloseTo(COASTER.creep, 6);
    expect(speedAt(TRACK.length)).toBeCloseTo(0, 6);
  });

  it('one ride takes about 50 s and ends where it began', () => {
    const run = ridden();
    expect(run.done).toBe(true);
    expect(run.s).toBe(TRACK.length);
    expect(run.v).toBe(0);
    expect(run.time).toBeGreaterThan(45);
    expect(run.time).toBeLessThan(56);
    expect(run.maxHeight).toBeCloseTo(30, 2);
    const end = trackAt(run.s);
    expect(end.x).toBeCloseTo(COASTER.start.x, 2);
    expect(end.z).toBeCloseTo(COASTER.start.z, 2);
    // stepping in big or small steps gives the same ride
    const fine = new CoasterRun();
    while (!fine.done) fine.step(1 / 120);
    expect(fine.time).toBeCloseTo(run.time, 1);
    expect(fine.maxSpeed).toBeCloseTo(run.maxSpeed, 2);
  });

  it('the board says what the ride did', () => {
    const run = ridden();
    const board = coasterBoard(run);
    expect(board.rows[0].value).toBe('30 m');
    expect(board.rows[1].value).toBe('22.5 m/s (81 km/h)');
    expect(board.rows[1].where).toBe('at the bottom of the first drop, 2.0 m above the ground');
    expect(board.foot).toContain('6% of the car');
    expect(board.foot).toContain('each hill is lower than the one before');
    expect(board.foot).toContain('internal store');
    expect(board.foot).toContain('In this model');
    // before any ride it gives nothing away
    const blank = coasterBoard(null);
    expect(blank.foot).not.toContain('fastest at the bottom');
    expect(blank.rows.every((r) => r.value === '– –')).toBe(true);
    expect(blank.note).toBe('Ride to the end to fill in this board.');
  });
});

describe('drop tower', () => {
  const F = towerFigures();

  it('falls freely for 2.0 s: 20 m, reaching 20 m/s, which is 72 km/h', () => {
    expect(TOWER.fallTime).toBe(2);
    // distance = ½gt² = ½ × 10 × 2.0² = 20 m; speed = gt = 10 × 2.0 = 20 m/s
    expect(fallen(2)).toBe(20);
    expect(fallSpeed(2)).toBe(20);
    expect(F.fall).toBe(20);
    expect(F.topSpeed).toBe(20);
    expect(kmh(F.topSpeed)).toBe(72);
  });

  it('is let go at 45 m, the brakes come on at 25 m and stop it by 5 m: 20 m at 10 m/s², in 2.0 s', () => {
    expect(F.top).toBe(45);
    expect(F.brakeAt).toBe(25);
    // v² = 2ad: d = 20² / (2 × 10) = 20 m, and t = v / a = 2.0 s
    expect(stoppingDistance(20, 10)).toBe(20);
    expect(F.brakeDistance).toBe(20);
    expect(F.brakeTime).toBe(2);
    expect(F.restAt).toBe(5);
    expect(TOWER.braking).toBe(10);
    // the mast is tall enough for the hoist
    expect(TOWER_AT.height).toBeGreaterThanOrEqual(F.top + 3);
  });

  it('a ride stepped through time agrees with the formulas', () => {
    const run = new TowerRun();
    const seen: Record<string, { height: number; time: number }> = {};
    let last = run.phase as string;
    let fellFor = 0;
    let brakedFor = 0;
    let lowest = Infinity;
    // (steps of a two-thousandth of a second, so the height read at each change is the height it changed at)
    const dt = 1 / 2000;
    while (!run.done && run.time < 200) {
      run.step(dt);
      if (run.phase === 'fall') fellFor += dt;
      if (run.phase === 'brakes') brakedFor += dt;
      if (run.phase !== last) {
        seen[run.phase] = { height: run.height, time: run.time };
        last = run.phase;
      }
      if (run.phase === 'hoist') expect(run.v).toBeLessThanOrEqual(TOWER.hoistSpeed + 1e-9);
      lowest = Math.min(lowest, run.height);
    }
    expect(run.done).toBe(true);
    expect(seen.hold.height).toBe(45);
    expect(seen.fall.time - seen.hold.time).toBeCloseTo(TOWER.hold, 1);
    expect(seen.brakes.height).toBeCloseTo(25, 1);
    expect(seen.lower.height).toBeCloseTo(5, 1);
    expect(fellFor).toBeCloseTo(2, 1);
    expect(brakedFor).toBeCloseTo(2, 1);
    expect(run.maxSpeed).toBeCloseTo(20, 1);
    expect(run.height).toBe(0);
    expect(lowest).toBeGreaterThanOrEqual(0);
    // the whole ride lasts about half a minute
    expect(run.time).toBeGreaterThan(22);
    expect(run.time).toBeLessThan(34);
  });

  it('half-way through the fall it has dropped only a quarter of the way', () => {
    // after 1.0 s: 10 m/s and 5 m
    expect(fallSpeed(1)).toBe(10);
    expect(fallen(1)).toBe(5);
    expect(fallen(1) / fallen(2)).toBe(0.25);
  });

  it('the board says what the ride did', () => {
    const run = new TowerRun();
    while (!run.done) run.step(1 / 30);
    const board = towerBoard(run);
    expect(board.rows.map((r) => r.value)).toEqual(['45 m', '20 m in 2.0 s', '20 m/s (72 km/h)', 'to rest in the next 20 m']);
    expect(board.foot).toContain('v = gt = 10 × 2.0 = 20 m/s');
    expect(board.foot).toContain('½ × 10 × 2.0² = 20 m');
    expect(board.foot).toContain('deceleration of 10 m/s²');
    // the three stretches add up to the height it was let go from: 20 m of free fall, 20 m of braking, 5 m lowered
    expect(board.rows[3].where).toBe('then lowered the last 5 m');
    expect(board.foot).toContain('to rest 5 m above where you got on; it is lowered the last 5 m');
    const F = towerFigures();
    expect(F.fall + F.brakeDistance + F.restAt).toBe(F.top);
    // before the ride the board asks and does not tell
    expect(towerBoard(null).foot).not.toContain('20 m');
    expect(towerBoard(null).rows.every((r) => r.value === '– –')).toBe(true);
  });
});
