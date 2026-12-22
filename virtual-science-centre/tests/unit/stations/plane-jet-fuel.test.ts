import { describe, expect, it } from 'vitest';
import { FUEL as F, station } from '../../../src/stations/data/plane/plane-jet-fuel';
import { atoms, balanced, flameOf, FuelModel, type Slots } from '../../../src/stations/sims/plane/plane-jet-fuel.model';
import { StationSchema } from '../../../src/stations/types';

const run = (m: FuelModel, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) m.step(1 / 60);
};

describe('jet fuel: the equation', () => {
  it('2C₁₂H₂₆ + 37O₂ → 24CO₂ + 26H₂O has 24 C, 52 H and 74 O on each side', () => {
    const n = atoms([2, 37, 24, 26]);
    expect(n.C).toEqual({ left: 2 * 12, right: 24 });
    expect(n.H).toEqual({ left: 2 * 26, right: 26 * 2 });
    expect(n.O).toEqual({ left: 37 * 2, right: 24 * 2 + 26 });
    expect([n.C.left, n.H.left, n.O.left]).toEqual([24, 52, 74]);
    expect(balanced([2, 37, 24, 26])).toBe(true);
    expect([...F.answer]).toEqual([2, 37, 24, 26]);
  });
  it('C₁₂H₂₆ is an alkane: CₙH₂ₙ₊₂ with n = 12', () => {
    expect(F.hydrogen).toBe(2 * F.carbon + 2);
  });
  it('an empty box counts as 1: with one C₁₂H₂₆ the carbon and hydrogen balance but the oxygen cannot', () => {
    const n = atoms([null, 18, 12, 13]);
    expect(n.C).toEqual({ left: 12, right: 12 });
    expect(n.H).toEqual({ left: 26, right: 26 });
    // 12 CO₂ and 13 H₂O hold 24 + 13 = 37 oxygen atoms, an odd number: 18 O₂ gives 36 and 19 O₂ gives 38
    expect(n.O).toEqual({ left: 36, right: 37 });
    expect(atoms([null, 19, 12, 13]).O).toEqual({ left: 38, right: 37 });
    expect(balanced([null, 18, 12, 13])).toBe(false);
  });
  it('only one arrangement of the tiles balances', () => {
    const choices: (number | null)[] = [null, ...F.tiles];
    const found: Slots[] = [];
    for (const a of choices)
      for (const b of choices)
        for (const c of choices)
          for (const d of choices) {
            const used = [a, b, c, d].filter((x) => x !== null);
            if (new Set(used).size !== used.length) continue;
            if (balanced([a, b, c, d])) found.push([a, b, c, d]);
          }
    expect(found).toEqual([[2, 37, 24, 26]]);
  });
});

describe('jet fuel: the burner', () => {
  it('air hole closed: yellow flame; open: blue flame; in between: neither', () => {
    expect(flameOf(0)).toBe('yellow');
    expect(flameOf(0.29)).toBe('yellow');
    expect(flameOf(0.5)).toBe('mixed');
    expect(flameOf(0.71)).toBe('blue');
    expect(flameOf(1)).toBe('blue');
  });
  it('the yellow flame soots the plate and sets off the carbon monoxide detector', () => {
    const m = new FuelModel();
    expect(m.flame).toBe('yellow');
    run(m, 0.5);
    expect(m.alarm).toBe(false);
    run(m, 1);
    expect(m.alarm).toBe(true);
    expect(m.seenYellow).toBe(false);
    run(m, 2);
    expect(m.soot).toBe(1);
    // incomplete combustion of a hydrocarbon still gives water
    expect(m.mist).toBe(1);
    expect(m.seenYellow).toBe(true);
  });
  it('the blue flame leaves a mist of water, stops the detector and adds no soot', () => {
    const m = new FuelModel();
    m.setAir(1);
    run(m, 3);
    expect(m.flame).toBe('blue');
    expect(m.alarm).toBe(false);
    expect(m.soot).toBe(0);
    expect(m.mist).toBe(1);
    expect(m.seenBlue).toBe(true);
    expect(m.seenYellow).toBe(false);
    // close the hole again: water still forms, and the detector sounds
    m.setAir(0.1);
    run(m, 3);
    expect(m.mist).toBe(1);
    expect(m.alarm).toBe(true);
  });
  it('a half-open air hole counts as neither flame', () => {
    const m = new FuelModel();
    m.setAir(0.5);
    run(m, 6);
    expect(m.seenYellow).toBe(false);
    expect(m.seenBlue).toBe(false);
  });
});

describe('jet fuel: the tiles', () => {
  it('a tile is in one box at a time, and a box holds one tile', () => {
    const m = new FuelModel();
    m.place(24, 2);
    m.place(24, 3);
    expect(m.slots).toEqual([null, null, null, 24]);
    m.place(26, 3);
    expect(m.slots).toEqual([null, null, null, 26]);
    expect(m.where(24)).toBe(-1);
    m.take(26);
    expect(m.firstEmpty()).toBe(0);
    m.place(5, 0);
    expect(m.slots[0]).toBe(null);
  });
  it('a button steps a box through the tiles left on the rack, smallest first, then empties it', () => {
    const m = new FuelModel();
    m.cycle(0);
    expect(m.slots[0]).toBe(2);
    m.cycle(2);
    expect(m.slots[2]).toBe(12);
    for (let i = 0; i < 6; i++) m.cycle(2);
    expect(m.slots[2]).toBe(37);
    m.cycle(2);
    expect(m.slots[2]).toBe(null);
  });
});

describe('jet fuel: the experiment and the station', () => {
  it('can be done with the buttons alone', () => {
    const m = new FuelModel();
    run(m, 3.5);
    expect(m.seenYellow).toBe(true);
    m.swing(1);
    run(m, 4);
    expect(m.seenBlue).toBe(true);
    expect(m.solved).toBe(false);
    m.cycle(0);
    for (let i = 0; i < 5; i++) m.cycle(2);
    for (let i = 0; i < 5; i++) m.cycle(3);
    for (let i = 0; i < 5; i++) m.cycle(1);
    expect(m.slots).toEqual([2, 37, 24, 26]);
    expect(m.solved).toBe(true);
  });
  it('balancing the equation alone is not enough: both flames must be seen', () => {
    const m = new FuelModel();
    m.setAir(0.5);
    [2, 37, 24, 26].forEach((t, i) => m.place(t, i));
    run(m, 1);
    expect(m.balanced).toBe(true);
    expect(m.solved).toBe(false);
  });
  it('is a valid station and its text agrees with the model', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    const n = atoms([...F.answer]);
    expect(station.explain[2]).toContain('2C₁₂H₂₆ + 37O₂ → 24CO₂ + 26H₂O');
    expect(station.explain[2]).toContain(`${n.C.left} carbon atoms, ${n.H.left} hydrogen atoms and ${n.O.left} oxygen atoms`);
    const flame = station.checks[0];
    if (flame.kind !== 'mcq') throw new Error('the first check should be multiple choice');
    expect(flame.options[flame.answer]).toContain('incomplete');
    const oxygen = station.checks[1];
    if (oxygen.kind !== 'number') throw new Error('the second check should be a number');
    expect(oxygen.answer).toBe(F.answer[1]);
    expect(oxygen.answer).toBe(n.O.right / 2);
    expect(oxygen.feedback).toContain('24 × 2 + 26 = 74');
  });
});
