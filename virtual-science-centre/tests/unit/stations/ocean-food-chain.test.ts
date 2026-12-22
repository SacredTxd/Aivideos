import { describe, expect, it } from 'vitest';
import { FOOD, station } from '../../../src/stations/data/ocean/ocean-food-chain';
import { CHAINS, FoodChainModel, NAMES, TRAY, chainOf, energyAt, lostAfter, pyramid, spaced } from '../../../src/stations/sims/ocean/ocean-food-chain.model';
import { StationSchema } from '../../../src/stations/types';

describe('deep sea food chain', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(7);
  });
  it('has every tile on the ledge once, and each in one chain', () => {
    expect([...TRAY].sort()).toEqual(Object.keys(FOOD.organisms).sort());
    expect([...CHAINS.deep, ...CHAINS.vent].sort()).toEqual(Object.keys(FOOD.organisms).sort());
    expect(chainOf('snow')).toBe('deep');
    expect(chainOf('snail')).toBe('vent');
    // the ledge does not give the order away
    expect(TRAY.slice(0, 5)).not.toEqual(CHAINS.deep);
    expect(TRAY.slice(5)).not.toEqual(CHAINS.vent);
  });
  it('starts each chain with its producer and runs from the eaten to the eater', () => {
    expect(CHAINS.deep).toEqual(['phytoplankton', 'zooplankton', 'snow', 'amphipod', 'rattail']);
    expect(CHAINS.vent).toEqual(['bacteria', 'snail', 'crab']);
    expect(NAMES.snow).toBe('Marine snow');
    // marine snow is dead material: it carries energy down but is not a level of the pyramid
    expect(FOOD.levels.deep).toEqual(['phytoplankton', 'zooplankton', 'amphipod', 'rattail']);
  });
  it('passes on a tenth of the energy at each step: 10 000, 1000, 100, 10', () => {
    expect(FOOD.energy.passedOn).toBe(0.1);
    expect([0, 1, 2, 3].map(energyAt)).toEqual([10000, 1000, 100, 10]);
    expect([0, 1, 2].map(lostAfter)).toEqual([9000, 900, 90]);
    // nine tenths lost at every step
    for (const level of [0, 1, 2]) expect(lostAfter(level) / energyAt(level)).toBeCloseTo(0.9, 10);
    expect(pyramid('deep').map((l) => l.energy)).toEqual([10000, 1000, 100, 10]);
    expect(pyramid('vent')).toEqual([
      { organism: 'bacteria', energy: 10000 },
      { organism: 'snail', energy: 1000 },
      { organism: 'crab', energy: 100 },
    ]);
    expect(spaced(10000)).toBe('10 000');
    expect(spaced(1000)).toBe('1000');
    expect(spaced(900)).toBe('900');
  });
  it('sends wrong tiles back to the ledge and keeps the right ones', () => {
    const m = new FoodChainModel();
    // vent tiles cannot be handled yet
    expect(m.usable('crab')).toBe(false);
    expect(m.place('crab')).toBe(-1);
    expect(m.place('zooplankton')).toBe(0);
    expect(m.place('phytoplankton')).toBe(1);
    expect(m.place('snow')).toBe(2);
    expect(m.check()).toBeNull();
    expect(m.place('amphipod')).toBe(3);
    // a space that is taken cannot take another tile
    expect(m.place('rattail', 3)).toBe(-1);
    expect(m.place('rattail')).toBe(4);
    expect(m.full).toBe(true);
    expect(m.check()).toBe('wrong');
    expect(m.sentBack).toEqual(['zooplankton', 'phytoplankton']);
    expect(m.message).toContain('Zooplankton cannot come first');
    expect(m.placed.deep).toEqual([null, null, 'snow', 'amphipod', 'rattail']);
    expect(m.waiting).toEqual(['phytoplankton', 'zooplankton']);
    expect(m.step).toBe(0);
  });
  it('names the feeding link that is wrong', () => {
    const m = new FoodChainModel();
    for (const o of ['phytoplankton', 'snow', 'zooplankton', 'amphipod', 'rattail'] as const) m.place(o);
    expect(m.check()).toBe('wrong');
    // the hint asks a question and claims nothing: marine snow does hold dead phytoplankton too
    expect(m.message).toContain('Where does the energy in the phytoplankton go next?');
    expect(m.sentBack).toEqual(['snow', 'zooplankton']);
  });
  it('can be done by setting the tiles in order: the deep chain, then the vent chain', () => {
    const m = new FoodChainModel();
    expect(m.chain).toBe('deep');
    expect(m.waiting).toEqual(['amphipod', 'phytoplankton', 'rattail', 'snow', 'zooplankton']);
    CHAINS.deep.forEach((o, i) => expect(m.place(o)).toBe(i));
    expect(m.check()).toBe('right');
    expect(m.right('deep')).toBe(true);
    expect(m.chain).toBe('vent');
    // the deep chain is now fixed
    expect(m.usable('snow')).toBe(false);
    m.takeBack('snow');
    expect(m.slotOf('snow')).toBe(2);
    expect(m.waiting).toEqual(['crab', 'bacteria', 'snail']);
    // a tile can be moved from one space to another
    expect(m.place('bacteria', 2)).toBe(2);
    expect(m.place('bacteria', 0)).toBe(0);
    expect(m.placed.vent).toEqual(['bacteria', null, null]);
    m.place('snail');
    m.place('crab');
    expect(m.check()).toBe('right');
    expect(m.solved).toBe(true);
    expect(m.chain).toBeNull();
    expect(m.message).toContain('chemicals instead of light');
    expect(m.message.length).toBeLessThan(110);
  });
  it('the checks give the answers the working gives', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toContain('Dead material sinking');
    expect(second.kind === 'number' && second.answer).toBe(50);
    expect(Math.round(5000 * 0.1 * 0.1)).toBe(50);
    expect(Math.round(5000 * 0.1)).toBe(500);
    expect(Math.round(500 * 0.1)).toBe(50);
  });
});
