import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-lens';
import { afterLens, atLens, blur, describe as kind, imageDistance, isSharp, LENS, LensModel, magnification, meetsLens, onScreen, RAYS, zone } from '../../../src/stations/sims/light/light-lens.model';

const h = LENS.objectHeight;

describe('optical bench', () => {
  it('f = 10 cm: an object at 30 cm gives an image at 15 cm, at 20 cm one at 20 cm, at 15 cm one at 30 cm', () => {
    expect(LENS.f).toBe(10);
    expect(imageDistance(30)).toBeCloseTo(15, 10);
    expect(imageDistance(20)).toBeCloseTo(20, 10);
    expect(imageDistance(15)).toBeCloseTo(30, 10);
    expect(magnification(30)).toBeCloseTo(0.5, 10);
    expect(magnification(20)).toBeCloseTo(1, 10);
    expect(magnification(15)).toBeCloseTo(2, 10);
    // the numbers the explanation quotes
    expect(station.explain[0]).toContain('10 cm');
    expect(station.explain[2]).toContain('object at 30 cm gave a sharp image at 15 cm, half as tall');
    expect(station.explain[2]).toContain('object at 15 cm gave a sharp image at 30 cm, twice as tall');
  });

  it('describes the image for each place the object can stand', () => {
    expect(kind(30)).toEqual({ nature: 'real', way: 'inverted', size: 'diminished' });
    expect(kind(20)).toEqual({ nature: 'real', way: 'inverted', size: 'the same size' });
    expect(kind(15)).toEqual({ nature: 'real', way: 'inverted', size: 'magnified' });
    expect(kind(5)).toEqual({ nature: 'virtual', way: 'upright', size: 'magnified' });
    expect(kind(10)).toBeNull();
    expect(zone(30)).toBe('beyond 2F');
    expect(zone(20)).toBe('at 2F');
    expect(zone(15)).toBe('between F and 2F');
    expect(zone(10)).toBe('at F');
    expect(zone(5)).toBe('between F and the lens');
  });

  it('each ray goes the way a ray diagram draws it', () => {
    for (const u of [38, 30, 25, 20, 15, 13.5]) {
      // the parallel ray keeps the object's height to the lens, then passes through F on the far side
      expect(atLens('parallel', u)).toBe(h);
      expect(afterLens('parallel', LENS.f, u)).toBeCloseTo(0, 10);
      // the ray through the optical centre is not deviated: the same slope before and after
      expect(atLens('centre', u)).toBe(0);
      expect(afterLens('centre', 7, u) / 7).toBeCloseTo(-h / u, 10);
      // the third ray passes through F on the near side: on the line from the top of the object to where it meets the lens
      const y = atLens('focal', u);
      const atF = h + ((y - h) * (u - LENS.f)) / u;
      expect(atF).toBeCloseTo(0, 10);
      // and leaves parallel to the axis
      expect(afterLens('focal', 3, u)).toBe(afterLens('focal', 30, u));
      // below the axis: a real image is inverted
      expect(y).toBeLessThan(0);
    }
  });

  it('the three rays meet at the image the model places, and nowhere else', () => {
    for (const u of [38, 30, 25, 20, 15, 13.5]) {
      const v = imageDistance(u);
      const tip = (-h * v) / u;
      for (const ray of RAYS) expect(afterLens(ray, v, u)).toBeCloseTo(tip, 9);
      expect(afterLens('parallel', v - 3, u)).not.toBeCloseTo(afterLens('centre', v - 3, u), 3);
    }
    // image heights for the three whole-number cases: 1.5 cm, 3 cm and 6 cm, all upside down
    expect(afterLens('centre', 15, 30)).toBeCloseTo(-1.5, 10);
    expect(afterLens('centre', 20, 20)).toBeCloseTo(-3, 10);
    expect(afterLens('centre', 30, 15)).toBeCloseTo(-6, 10);
  });

  it('inside F the refracted rays spread apart: followed backwards they meet at an upright, magnified, virtual image', () => {
    const u = 5;
    const v = imageDistance(u);
    expect(v).toBeCloseTo(-10, 10); // on the object's own side
    for (const ray of RAYS) expect(afterLens(ray, v, u)).toBeCloseTo(6, 10); // upright and twice as tall
    expect(magnification(u)).toBeCloseTo(2, 10);
    // beyond the lens the rays get further apart, so no screen position is sharp
    expect(Math.abs(afterLens('parallel', 30, u) - afterLens('centre', 30, u))).toBeGreaterThan(Math.abs(afterLens('parallel', 10, u) - afterLens('centre', 10, u)));
    for (let s = LENS.min; s <= LENS.max; s += 0.5) expect(isSharp(u, s)).toBe(false);
    // the third ray travels as if from F: F, the top of the object and the point on the lens are in line
    const y = atLens('focal', u);
    expect((y - 0) / (0 + LENS.f)).toBeCloseTo((h - 0) / (-u + LENS.f), 10);
  });

  it('with the object at F the refracted rays are parallel and form no image', () => {
    expect(imageDistance(10)).toBe(Infinity);
    const slope = (ray: 'parallel' | 'centre') => afterLens(ray, 20, 10) - afterLens(ray, 10, 10);
    expect(slope('parallel')).toBeCloseTo(slope('centre'), 10);
    expect(meetsLens('focal', 10)).toBe(false);
  });

  it('the picture is sharp only where the rays meet, and more blurred the further the screen is from there', () => {
    expect(blur(30, 15)).toBeCloseTo(0, 10);
    expect(blur(15, 30)).toBeCloseTo(0, 10);
    expect(blur(30, 20)).toBeGreaterThan(blur(30, 17));
    expect(blur(30, 10)).toBeGreaterThan(blur(30, 13));
    // a ray through the edge of the lens (7 cm up) is 7 x (1 - 30 x (1/10 - 1/25)) = -5.6 cm from the middle at the starting screen
    expect(blur(LENS.startObject, LENS.startScreen)).toBeCloseTo(5.6, 10);
    expect(isSharp(30, 15)).toBe(true);
    expect(isSharp(30, 15.5)).toBe(true);
    expect(isSharp(30, 16)).toBe(false);
    expect(isSharp(25, 17)).toBe(true); // the image is at 16.7 cm
    expect(isSharp(LENS.startObject, LENS.startScreen)).toBe(false);
    // the height of the picture on the screen comes from the ray through the optical centre
    expect(onScreen(30, 15)).toBeCloseTo(-1.5, 10);
    expect(onScreen(15, 30)).toBeCloseTo(-6, 10);
  });

  it('the third ray is left out when it would miss the lens, and every sharp picture fits on the screen', () => {
    expect(meetsLens('focal', 30)).toBe(true);
    expect(meetsLens('focal', 15)).toBe(true);
    expect(meetsLens('focal', 12)).toBe(false);
    expect(meetsLens('focal', 5)).toBe(true);
    expect(meetsLens('parallel', 12)).toBe(true);
    for (let u = LENS.f + 0.5; u <= LENS.max; u += 0.5) {
      const v = imageDistance(u);
      if (v <= LENS.max) expect(Math.abs(afterLens('centre', v, u))).toBeLessThanOrEqual(LENS.screenHalf);
    }
  });

  it('the buttons alone find all three pictures', () => {
    const model = new LensModel();
    expect([model.u, model.s]).toEqual([25, 30]);
    expect(model.sharp).toBe(false);
    model.nudge('object', 1); // 30 cm
    for (let i = 0; i < 3; i++) model.nudge('screen', -1); // 15 cm
    expect([model.u, model.s]).toEqual([30, 15]);
    expect(model.sharp).toBe(true);
    expect(model.step(0.3)).toBeNull();
    expect(model.step(0.3)).toBe('diminished');
    for (let i = 0; i < 3; i++) model.nudge('object', -1); // 15 cm
    expect(model.sharp).toBe(false);
    for (let i = 0; i < 3; i++) model.nudge('screen', 1); // 30 cm
    expect(model.step(0.6)).toBe('magnified');
    for (let i = 0; i < 2; i++) model.nudge('object', -1); // 5 cm
    expect(model.u).toBe(5);
    expect(model.step(1)).toBeNull(); // no screen position works
    model.view = 'eye';
    expect(model.step(0.6)).toBe('magnifier');
    expect(model.solved).toBe(true);
  });

  it('a button moves to the next 5 cm mark from wherever the hand left things, and stops at the ends of the rail', () => {
    const model = new LensModel();
    model.setScreen(17.5);
    model.nudge('screen', -1);
    expect(model.s).toBe(15);
    model.setScreen(17.5);
    model.nudge('screen', 1);
    expect(model.s).toBe(20);
    model.setObject(5);
    model.nudge('object', -1);
    expect(model.u).toBe(LENS.min);
    model.nudge('object', 1);
    expect(model.u).toBe(5);
    model.setObject(36);
    model.nudge('object', 1);
    expect(model.u).toBe(LENS.max);
  });

  it('the same-size image at 2F and a look through the lens from outside F do not count, and an image beyond the rail is reported', () => {
    const model = new LensModel();
    model.setObject(20);
    model.setScreen(20);
    expect(model.sharp).toBe(true);
    expect(model.step(1)).toBeNull();
    model.view = 'eye';
    expect(model.step(1)).toBeNull();
    model.view = 'screen';
    model.setObject(13);
    expect(model.offRail).toBe(true); // the image is 43.3 cm from the lens
    model.setObject(14);
    expect(model.offRail).toBe(false); // 35 cm
    // sliding by hand settles on half-centimetres and stays on the rail
    model.setObject(17.26);
    expect(model.u).toBe(17.5);
    model.setScreen(99);
    expect(model.s).toBe(LENS.max);
    model.setObject(0);
    expect(model.u).toBe(LENS.min);
  });

  it('the checks: between F and 2F the image is real, inverted and magnified; parallel rays meet one focal length from the optical centre', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toBe('Real, inverted and magnified');
    expect(kind(15)).toEqual({ nature: 'real', way: 'inverted', size: 'magnified' });
    expect(second.kind === 'number' && second.answer).toBe(12);
    // a parallel ray crosses the axis one focal length beyond the lens, whatever its height
    for (const height of [1, 3, 6]) expect(afterLens('parallel', 12, 100, height, 12)).toBeCloseTo(0, 10);
  });

  it('the bench is drawn three times life size', () => {
    expect(LENS.scale).toBeCloseTo(0.03, 12);
  });
});
