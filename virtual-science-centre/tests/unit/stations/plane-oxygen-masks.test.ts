import { describe, expect, it } from 'vitest';
import { MASKS as M, station } from '../../../src/stations/data/plane/plane-oxygen-masks';
import { dotsIn, isOxygen, MaskModel, outsideAtCruise, oxygenDots, oxygenPressure, steadyBlood, timeToFall } from '../../../src/stations/sims/plane/plane-oxygen-masks.model';
import { cabinPressure, outsidePressure } from '../../../src/stations/sims/plane/plane-window-hole.model';
import { StationSchema } from '../../../src/stations/types';

const run = (m: MaskModel, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) m.step(1 / 60);
};

describe('oxygen masks: one breath of air', () => {
  it('the three pressures are the window station’s: about 101 kPa, 75 kPa and 23 kPa', () => {
    expect(M.ground).toBeCloseTo(cabinPressure(0), 9);
    expect(M.cruiseCabin).toBe(cabinPressure(11000));
    expect(outsideAtCruise()).toBeCloseTo(outsidePressure(11000), 9);
    expect(Math.round(M.ground)).toBe(101);
    expect(Math.round(outsideAtCruise())).toBe(23);
  });
  it('the number of dots in a breath is proportional to the pressure: 101, 75 and 23', () => {
    expect(dotsIn(M.ground)).toBe(101);
    expect(dotsIn(M.cruiseCabin)).toBe(75);
    expect(dotsIn(outsideAtCruise())).toBe(23);
    // fewer than a quarter as many at 23 kPa as at 101 kPa
    expect(23 / 101).toBeLessThan(0.25);
  });
  it('21% of the dots are oxygen at every pressure: 21, 16 and 5', () => {
    expect(oxygenDots(M.ground, 0.21)).toBe(21);
    expect(oxygenDots(M.cruiseCabin, 0.21)).toBe(16);
    expect(oxygenDots(outsideAtCruise(), 0.21)).toBe(5);
    // each is 21% to the nearest whole dot
    expect(Math.abs(21 / 101 - 0.21)).toBeLessThan(0.005);
    expect(Math.abs(16 / 75 - 0.21)).toBeLessThan(0.005);
    expect(Math.abs(5 / 23 - 0.21)).toBeLessThan(0.01);
    // fewer than a quarter as many oxygen molecules as on the ground
    expect(5 / 21).toBeLessThan(0.25);
  });
  it('through the mask about 70% of the breath is oxygen: 16 dots of 23, as many as in the cabin at cruise', () => {
    expect(oxygenDots(outsideAtCruise(), M.oxygenThroughMask)).toBe(16);
    expect(oxygenDots(outsideAtCruise(), M.oxygenThroughMask)).toBe(oxygenDots(M.cruiseCabin, M.oxygenInAir));
  });
  it('the colouring puts the right number of oxygen dots among the first n, for any n', () => {
    for (const fraction of [0.21, 0.7]) {
      let count = 0;
      for (let n = 1; n <= 110; n++) {
        if (isOxygen(n - 1, fraction)) count++;
        expect(count).toBe(Math.floor(fraction * n + 0.5));
      }
    }
  });
});

describe('oxygen masks: the blood oxygen model', () => {
  it('settles near 97% on the ground and near 91% in the cabin at cruise', () => {
    expect(oxygenPressure(M.ground, 0.21)).toBeCloseTo(21.27, 2);
    expect(steadyBlood(oxygenPressure(M.ground, 0.21))).toBeGreaterThan(96.5);
    expect(steadyBlood(oxygenPressure(M.ground, 0.21))).toBeLessThan(98.5);
    expect(oxygenPressure(M.cruiseCabin, 0.21)).toBeCloseTo(15.75, 9);
    expect(steadyBlood(oxygenPressure(M.cruiseCabin, 0.21))).toBeGreaterThan(89.5);
    expect(steadyBlood(oxygenPressure(M.cruiseCabin, 0.21))).toBeLessThan(92);
  });
  it('heads far below the red band when the pressure is lost, and back to about 91% with the mask', () => {
    const lost = steadyBlood(oxygenPressure(outsideAtCruise(), 0.21));
    expect(lost).toBeLessThan(20);
    const masked = steadyBlood(oxygenPressure(outsideAtCruise(), M.oxygenThroughMask));
    expect(masked).toBeGreaterThan(M.recovered);
    expect(masked).toBeCloseTo(steadyBlood(oxygenPressure(M.cruiseCabin, 0.21)), 0);
  });
  it('more oxygen breathed in never means less in the blood', () => {
    let last = 0;
    for (let p = 0; p <= 25; p += 0.5) {
      expect(steadyBlood(p)).toBeGreaterThanOrEqual(last);
      last = steadyBlood(p);
    }
  });
  it('reaches the red band about 40 s after the pressure is lost: within a minute or so', () => {
    const from = steadyBlood(oxygenPressure(M.cruiseCabin, 0.21));
    const lost = steadyBlood(oxygenPressure(outsideAtCruise(), 0.21));
    const t = timeToFall(from, M.redBand, lost);
    expect(t).toBeGreaterThan(30);
    expect(t).toBeLessThan(50);
    // and the stepped model agrees
    const m = new MaskModel();
    m.setFlying(true);
    run(m, 40);
    m.pullHandle();
    let seconds = 0;
    while (!m.out && seconds < 120) {
      m.step(1 / 60);
      seconds += 1 / 60;
    }
    expect(m.out).toBe(true);
    expect(seconds).toBeGreaterThan(30);
    expect(seconds).toBeLessThan(50);
  });
});

describe('oxygen masks: the rig', () => {
  it('starts on the ground: 101 dots, 21 of them oxygen, blood oxygen about 97%', () => {
    const m = new MaskModel();
    expect(m.dots).toBe(101);
    expect(m.oxygen).toBe(21);
    expect(Math.round(m.blood)).toBe(97);
    expect(m.pullHandle()).toBe(false); // the handle does nothing on the ground
    expect(m.fitMask()).toBe(false);
  });
  it('the lever takes the cabin to 75 kPa: 75 dots, 16 of them oxygen, and the masks stay up', () => {
    const m = new MaskModel();
    m.setFlying(true);
    run(m, M.climbTime + 0.2);
    expect(m.cabin).toBe(75);
    expect(m.settled).toBe(true);
    expect(m.dots).toBe(75);
    expect(m.oxygen).toBe(16);
    expect(m.masksDown).toBe(false);
    run(m, 30);
    expect(Math.round(m.blood)).toBe(91);
    expect(m.out).toBe(false);
  });
  it('the red handle lets the cabin fall to 23 kPa: the masks drop at 60 kPa and a breath has 5 oxygen dots', () => {
    const m = new MaskModel();
    m.setFlying(true);
    run(m, 5);
    expect(m.pullHandle()).toBe(true);
    expect(m.pullHandle()).toBe(false);
    run(m, 0.2);
    expect(m.cabin).toBeGreaterThan(M.dropAt);
    expect(m.masksDown).toBe(false);
    run(m, 0.4);
    expect(m.cabin).toBeLessThan(M.dropAt);
    expect(m.masksDown).toBe(true);
    expect(m.maskReady).toBe(false);
    run(m, 1.4);
    expect(m.cabin).toBeCloseTo(outsideAtCruise(), 9);
    expect(m.dots).toBe(23);
    expect(m.oxygen).toBe(5);
    expect(m.seenThin).toBe(true);
    expect(m.maskReady).toBe(true);
  });
  it('a mask fitted in time: 16 oxygen dots of 23 and the blood oxygen climbs back', () => {
    const m = new MaskModel();
    m.setFlying(true);
    run(m, 5);
    m.pullHandle();
    run(m, 15);
    expect(m.blood).toBeLessThan(85);
    expect(m.blood).toBeGreaterThan(M.redBand);
    expect(m.fitMask()).toBe(true);
    expect(m.dots).toBe(23);
    expect(m.oxygen).toBe(16);
    run(m, 20);
    expect(m.blood).toBeGreaterThan(M.recovered);
    expect(m.saved).toBe(true);
    expect(m.solved).toBe(true);
  });
  it('no mask: the passenger passes out, and only going back to the ground resets the rig', () => {
    const m = new MaskModel();
    m.setFlying(true);
    run(m, 5);
    m.pullHandle();
    run(m, 60);
    expect(m.out).toBe(true);
    expect(m.fitMask()).toBe(false);
    expect(m.solved).toBe(false);
    m.setFlying(false);
    run(m, 30);
    expect(m.out).toBe(false);
    expect(m.leaking).toBe(false);
    expect(m.masksDown).toBe(false);
    expect(m.cabin).toBeCloseTo(M.ground, 9);
    expect(Math.round(m.blood)).toBe(97);
  });
});

describe('oxygen masks: the station', () => {
  it('is a valid station and its checks agree with the model', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    expect(station.number).toBe(4);
    const first = station.checks[0];
    if (first.kind !== 'mcq') throw new Error('the first check should be multiple choice');
    expect(first.options[first.answer]).toMatch(/^the same percentage of oxygen, but far fewer/);
    const second = station.checks[1];
    if (second.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(second.options[second.answer]).toMatch(/^Less oxygen diffuses/);
  });
});
