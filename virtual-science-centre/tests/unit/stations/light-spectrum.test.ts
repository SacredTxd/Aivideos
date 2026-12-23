import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-spectrum';
import {
  ARROWS,
  GLOW,
  HEAT,
  LIGHT,
  PARTS,
  RED,
  STRIP,
  SpectrumModel,
  THINGS,
  VIOLET,
  colourAt,
  frequencyOf,
  glowAt,
  partIndex,
  placeOf,
  standardForm,
  steady,
  wavelengthOf,
  zoneOf,
} from '../../../src/stations/sims/light/light-spectrum.model';

const run = (model: SpectrumModel, seconds: number): void => {
  for (let k = 0; k < Math.round(seconds * 20); k++) model.step(0.05);
};

describe('spectrum: the order of the seven parts', () => {
  it('runs radio, microwave, infrared, visible, ultraviolet, X-ray, gamma', () => {
    expect(PARTS.map((p) => p.id)).toEqual(['radio', 'microwave', 'infrared', 'visible', 'ultraviolet', 'xray', 'gamma']);
  });

  it('from left to right the wavelength falls and the frequency rises, as the arrows on the chart say', () => {
    for (let k = 1; k < PARTS.length; k++) {
      expect(PARTS[k].typical).toBeLessThan(PARTS[k - 1].typical);
      expect(frequencyOf(PARTS[k].typical)).toBeGreaterThan(frequencyOf(PARTS[k - 1].typical));
    }
    expect(ARROWS.frequency).toBe(1);
    expect(ARROWS.wavelength).toBe(-1);
  });

  it('red light has a longer wavelength than violet, and infrared and ultraviolet lie outside them', () => {
    expect(RED).toBeGreaterThan(VIOLET);
    const at = (id: 'infrared' | 'visible' | 'ultraviolet'): number => PARTS[partIndex(id)].typical;
    expect(at('infrared')).toBeGreaterThan(RED);
    expect(at('visible')).toBeLessThan(RED);
    expect(at('visible')).toBeGreaterThan(VIOLET);
    expect(at('ultraviolet')).toBeLessThan(VIOLET);
  });

  it('marks ultraviolet, X-rays and gamma rays as the ones that can damage cells', () => {
    expect(PARTS.filter((p) => p.damaging).map((p) => p.id)).toEqual(['ultraviolet', 'xray', 'gamma']);
  });
});

describe('spectrum: v = f × λ', () => {
  it('works the examples the station shows', () => {
    expect(LIGHT).toBe(3.0e8);
    // the radio wave of the explanation: 1.0 × 10⁸ Hz is 3.0 m
    expect(wavelengthOf(1.0e8)).toBeCloseTo(3.0, 9);
    // the microwave oven of the check: 2.5 × 10⁹ Hz is 0.12 m
    expect(wavelengthOf(2.5e9)).toBeCloseTo(0.12, 9);
    const check = station.checks[0];
    expect(check.kind).toBe('number');
    if (check.kind === 'number') {
      expect(check.answer).toBe(0.12);
      expect(Math.abs(wavelengthOf(2.5e9) - check.answer)).toBeLessThan(check.tolerance);
    }
  });

  it('prints standard form', () => {
    expect(standardForm(3.0e8)).toBe('3.0 × 10⁸');
    expect(standardForm(0.12)).toBe('1.2 × 10⁻¹');
    expect(standardForm(2.5e9)).toBe('2.5 × 10⁹');
    expect(standardForm(1.0e-10)).toBe('1.0 × 10⁻¹⁰');
  });
});

describe('spectrum: past the ends of the band', () => {
  it('the steady reading rises from violet to red and is highest just past the red end', () => {
    for (let u = STRIP.violet; u > STRIP.red + 1e-9; u -= 0.01) expect(steady(u - 0.01)).toBeGreaterThan(steady(u));
    let best = 0;
    for (let u = 0; u <= STRIP.length + 1e-9; u += 0.01) if (steady(u) > steady(best) + 1e-9) best = u;
    expect(zoneOf(best)).toBe('past-red');
    expect(STRIP.red - best).toBeLessThan(0.13);
    expect(steady(best)).toBe(HEAT.top);
    // ...and nowhere in the band is as warm
    for (let u = STRIP.red; u <= STRIP.violet + 1e-9; u += 0.01) expect(steady(u)).toBeLessThan(HEAT.top - HEAT.within);
  });

  it('the card glows only past the violet end', () => {
    for (let u = 0; u <= STRIP.violet + 1e-9; u += 0.01) expect(glowAt(u)).toBeLessThan(GLOW.enough);
    expect(glowAt(0.8)).toBe(1);
    expect(zoneOf(0.8)).toBe('past-violet');
  });

  it('names the places along the screen, red at the left and violet at the right', () => {
    expect(colourAt(0.21)).toBe('red');
    expect(colourAt(0.45)).toBe('green');
    expect(colourAt(0.69)).toBe('violet');
    expect(placeOf(0.1)).toBe('past the red end, where no light is seen');
    expect(placeOf(0.8)).toBe('past the violet end, where no light is seen');
    expect(placeOf(0.21)).toBe('in the red light');
  });

  it('infrared counts as found only once the reading has settled at its highest', () => {
    const model = new SpectrumModel();
    model.carryThermometer(0.1);
    run(model, 0.5);
    expect(model.infrared).toBe(false);
    run(model, 6);
    expect(model.reading).toBe(28.0);
    expect(model.infrared).toBe(true);
    // the red itself is not enough
    const red = new SpectrumModel();
    red.carryThermometer(0.22);
    run(red, 20);
    expect(red.infrared).toBe(false);
  });

  it('ultraviolet counts once the card has glowed for a moment', () => {
    const model = new SpectrumModel();
    model.carryCard(0.8);
    run(model, 0.2);
    expect(model.ultraviolet).toBe(false);
    run(model, 0.5);
    expect(model.ultraviolet).toBe(true);
  });
});

describe('spectrum: the chart', () => {
  it('has one object for each part, and none is on the shelf under its own part', () => {
    expect(new Set(THINGS.map((t) => t.part)).size).toBe(PARTS.length);
    THINGS.forEach((t, k) => expect(partIndex(t.part)).not.toBe(k));
  });

  it('takes an object only under the part it uses', () => {
    const model = new SpectrumModel();
    expect(model.hang(0)).toBe('nothing');
    THINGS.forEach((thing, k) => {
      expect(model.lift(k)).toBe(true);
      PARTS.forEach((part, p) => {
        if (part.id !== thing.part) expect(model.hang(p)).toBe('wrong');
      });
      expect(model.hang(partIndex(thing.part))).toBe('right');
    });
    expect(model.count).toBe(7);
    expect(model.solved).toBe(false);
    model.carryThermometer(0.1);
    model.carryCard(0.8);
    run(model, 8);
    expect(model.solved).toBe(true);
  });

  it('the buttons can do it all: step, take, aim and hang', () => {
    const model = new SpectrumModel();
    while (model.count < THINGS.length) {
      const k = model.take()!;
      const goal = partIndex(THINGS[k].part);
      while (model.hook !== goal) model.aim(Math.sign(goal - model.hook));
      expect(model.hang()).toBe('right');
    }
    expect(model.take()).toBeNull();
    for (let n = 0; n < 10; n++) model.carryThermometer(model.thermometer - STRIP.button);
    for (let n = 0; n < 10; n++) model.carryCard(model.card + STRIP.button);
    expect(model.thermometer).toBeCloseTo(0.1, 9);
    expect(model.card).toBeCloseTo(0.8, 9);
    run(model, 8);
    expect(model.solved).toBe(true);
  });
});
