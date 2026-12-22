import { describe, expect, it } from 'vitest';
import { TEA, station } from '../../../src/stations/data/campus/campus-butterfly-pea';
import { TeaModel, WANTED, bandOf, colourOf, meterReading, pHOf } from '../../../src/stations/sims/campus/campus-butterfly-pea.model';

describe('butterfly pea indicator bench', () => {
  it('fresh tea is neutral: pH 7, blue', () => {
    expect(pHOf(0, 0)).toBeCloseTo(7, 6);
    expect(bandOf(pHOf(0, 0))).toBe('blue');
  });
  it('lime juice lowers the pH with every drop, and never below the pH of a weak acid this dilute', () => {
    let last = pHOf(0, 0);
    for (let n = 1; n <= TEA.maxDrops; n++) {
      const now = pHOf(n, 0);
      expect(now).toBeLessThan(last);
      last = now;
    }
    expect(last).toBeGreaterThan(3);
  });
  it('sodium carbonate solution raises the pH with every squirt, staying in the green range', () => {
    let last = pHOf(0, 0);
    for (let n = 1; n <= TEA.maxSquirts; n++) {
      const now = pHOf(0, n);
      expect(now).toBeGreaterThan(last);
      expect(bandOf(now)).toBe('green');
      last = now;
    }
    expect(last).toBeLessThan(11);
  });
  it('agrees with the textbook weak-acid sum once the acid has used up the hydrogencarbonate', () => {
    // 12 drops: acid 0.3 mol/dm3 x 1.2 cm3 in 201.2 cm3; the tea's hydrogencarbonate has taken up some of it
    const litres = (TEA.glassVolume + 12 * TEA.dropVolume) / 1000;
    const acid = (TEA.limeAcid * 12 * TEA.dropVolume) / 1000 / litres;
    const shown = pHOf(12, 0);
    const h = 10 ** -shown;
    // the charge balance by hand: [H+] + [Na+] = [A-] + [HCO3-], with almost no hydrogencarbonate left at this pH
    const sodium = (TEA.tapCarbonate * TEA.glassVolume) / 1000 / litres;
    const k1 = TEA.carbonicKa1;
    const sodiumAt7 = sodium * (k1 * 1e-7) / (1e-14 + k1 * 1e-7);
    const anion = (acid * TEA.limeKa) / (TEA.limeKa + h);
    expect(h + sodiumAt7).toBeCloseTo(anion, 5);
    expect(shown).toBeCloseTo(3.26, 1);
  });
  it('a single squirt in plain tea gives about pH 9.5: carbonate and hydrogencarbonate together', () => {
    expect(pHOf(0, 1)).toBeGreaterThan(9);
    expect(pHOf(0, 1)).toBeLessThan(10);
  });
  it('steps through the colours as the station says: blue, then purple, then pink', () => {
    const names = Array.from({ length: 13 }, (_, n) => bandOf(pHOf(n, 0)));
    expect(names.slice(0, 3)).toEqual(['blue', 'blue', 'blue']);
    expect(names.slice(3, 8)).toEqual(['purple', 'purple', 'purple', 'purple', 'purple']);
    expect(names.slice(8)).toEqual(['pink', 'pink', 'pink', 'pink', 'pink']);
    expect(meterReading(pHOf(4, 0))).toBe(4);
    expect(meterReading(pHOf(10, 0))).toBe(3);
  });
  it('an alkali takes pink tea back through purple and blue to green', () => {
    const names = Array.from({ length: 7 }, (_, n) => bandOf(pHOf(8, n)));
    expect(names[0]).toBe('pink');
    expect(names[1]).toBe('purple');
    expect(names.slice(2, 6).every((b) => b === 'blue')).toBe(true);
    expect(names[6]).toBe('green');
    for (let n = 1; n <= 6; n++) expect(pHOf(8, n)).toBeGreaterThan(pHOf(8, n - 1));
  });
  it('names the colour from the number the meter shows', () => {
    expect(bandOf(3.49)).toBe('pink');
    expect(bandOf(3.51)).toBe('purple');
    expect(bandOf(5.49)).toBe('purple');
    expect(bandOf(5.51)).toBe('blue');
    expect(bandOf(8.49)).toBe('blue');
    expect(bandOf(8.51)).toBe('green');
  });
  it('the liquid looks pink well below pH 3.5, purple at 4 and blue at 7', () => {
    const pink = colourOf(3.2);
    const purple = colourOf(4.2);
    const blue = colourOf(7);
    const green = colourOf(9.5);
    expect(pink[0]).toBeGreaterThan(0.8);
    expect(purple[2]).toBeGreaterThan(purple[0]);
    expect(blue[2]).toBeGreaterThan(0.7);
    expect(green[1]).toBeGreaterThan(green[2]);
    // no jump in colour anywhere on the scale
    for (let p = 2; p < 12; p += 0.01) {
      const a = colourOf(p);
      const b = colourOf(p + 0.01);
      expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])).toBeLessThan(0.12);
    }
  });
  it('needs three flowers before the tea can be poured', () => {
    const m = new TeaModel();
    m.pick();
    m.pick();
    for (let i = 0; i < 200; i++) m.step(0.05);
    expect(m.brewed).toBe(false);
    expect(m.pourNext()).toBe(-1);
    m.pick();
    for (let i = 0; i < 200; i++) m.step(0.05);
    expect(m.brewed).toBe(true);
    expect(m.pourNext()).toBe(0);
  });
  it('is solved by one glass each of blue, purple, pink and green, and not before', () => {
    const m = new TeaModel();
    for (let i = 0; i < TEA.flowersNeeded; i++) m.pick();
    for (let i = 0; i < 200; i++) m.step(0.05);
    for (let i = 0; i < TEA.glasses; i++) m.pourNext();
    expect(m.made()).toEqual(['blue']);
    for (let i = 0; i < 4; i++) m.addLime(1);
    expect(m.band(1)).toBe('purple');
    for (let i = 0; i < 9; i++) m.addLime(2);
    expect(m.band(2)).toBe('pink');
    expect(m.solved).toBe(false);
    m.addCarbonate(3);
    expect(m.band(3)).toBe('green');
    expect(m.made()).toEqual(WANTED);
    expect(m.solved).toBe(true);
  });
  it('fresh tea replaces what was in a glass, and the probe follows the glass last used', () => {
    const m = new TeaModel();
    for (let i = 0; i < TEA.flowersNeeded; i++) m.pick();
    for (let i = 0; i < 200; i++) m.step(0.05);
    for (let i = 0; i < TEA.glasses; i++) m.pourNext();
    for (let i = 0; i < 12; i++) m.addLime(2);
    expect(m.probe).toBe(2);
    expect(m.pourNext()).toBe(2);
    expect(m.band(2)).toBe('blue');
    m.nextGlass();
    expect(m.probe).toBe(3);
  });
  it('the checks agree with the model', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toBe('X is acidic, Y is neutral, Z is alkaline');
    expect(bandOf(pHOf(10, 0))).toBe('pink');
    expect(bandOf(pHOf(0, 2))).toBe('green');
    expect(second.kind === 'mcq' && second.options[second.answer]).toMatch(/blue and then green/);
    // purple tea with squirt after squirt: blue comes before green
    const path = Array.from({ length: 6 }, (_, n) => bandOf(pHOf(4, n)));
    expect(path[0]).toBe('purple');
    expect(path.indexOf('blue')).toBeGreaterThan(0);
    expect(path.indexOf('green')).toBeGreaterThan(path.indexOf('blue'));
  });
});
