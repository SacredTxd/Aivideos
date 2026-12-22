import { describe, expect, it } from 'vitest';
import { SOLAR, station } from '../../../src/stations/data/rocket/rocket-solar-panels';
import {
  HYDROGEN_FLOW,
  HYDROGEN_MOLES,
  LIGHT_POWER,
  MAX_POWER,
  OXYGEN_FLOW,
  PANEL_AREA,
  RAY_OFFSETS,
  SolarModel,
  WATER_FLOW,
  panelPower,
  raysLanding,
  wrap,
} from '../../../src/stations/sims/rocket/rocket-solar-panels.model';

describe('solar panels', () => {
  it('facing the lamp, the 0.5 m x 0.4 m panel catches 500 W/m² x 0.20 m² = 100 W of light and gives 20% of it: 20 W', () => {
    expect(PANEL_AREA).toBeCloseTo(0.2, 12);
    expect(LIGHT_POWER).toBeCloseTo(100, 10);
    expect(MAX_POWER).toBeCloseTo(20, 10);
    expect(panelPower(0)).toBeCloseTo(20, 10);
  });

  it('the power falls as the panel is turned away: 20 W x cos(angle)', () => {
    expect(panelPower(60)).toBeCloseTo(10, 10); // half the light, half the power
    expect(panelPower(-60)).toBeCloseTo(10, 10);
    expect(panelPower(45)).toBeCloseTo(14.142, 3);
    expect(panelPower(SOLAR.startAngle)).toBeCloseTo(5.176, 3); // where the wing starts
    expect(panelPower(90)).toBeCloseTo(0, 10);
    expect(panelPower(120)).toBe(0); // the back of the wing has no cells
    expect(panelPower(180)).toBe(0);
    let last = Infinity;
    for (let a = 0; a <= 90; a += 5) {
      expect(panelPower(a)).toBeLessThan(last);
      last = panelPower(a);
    }
  });

  it('the rays drawn across the beam show the same thing: 8 land at 0°, 4 at 60°, 2 at 75°, none edge-on', () => {
    expect(RAY_OFFSETS.map((u) => Number(u.toFixed(3)))).toEqual([-0.175, -0.125, -0.075, -0.025, 0.025, 0.075, 0.125, 0.175]);
    expect(raysLanding(0)).toBe(8);
    expect(raysLanding(60)).toBe(4);
    expect(raysLanding(-60)).toBe(4);
    expect(raysLanding(75)).toBe(2);
    expect(raysLanding(90)).toBe(0);
    expect(raysLanding(180)).toBe(0);
    // counting rays is as near to the cosine as eight rays can be
    for (let a = 0; a <= 90; a += 5) expect(Math.abs(raysLanding(a) / SOLAR.rays - Math.cos((a * Math.PI) / 180))).toBeLessThanOrEqual(1 / SOLAR.rays + 1e-9);
  });

  it('angles wrap round a full turn', () => {
    expect(wrap(190)).toBe(-170);
    expect(wrap(-190)).toBe(170);
    expect(wrap(360)).toBe(0);
    expect(wrap(180)).toBe(180);
    expect(wrap(-180)).toBe(180);
  });

  it('the fuel cell: 20 W from half of 286 kJ per mole needs 0.00014 mol of hydrogen a second, 3.4 cm³', () => {
    expect(HYDROGEN_MOLES).toBeCloseTo(20 / 143_000, 12);
    expect(HYDROGEN_MOLES * SOLAR.cell.energyPerMole * SOLAR.cell.efficiency).toBeCloseTo(SOLAR.cell.power, 10);
    expect(HYDROGEN_FLOW).toBeCloseTo(3.357, 3);
    expect(OXYGEN_FLOW).toBeCloseTo(1.678, 3);
    expect(WATER_FLOW).toBeCloseTo(0.002517, 6);
  });

  it('2H₂ + O₂ → 2H₂O: two volumes of hydrogen to one of oxygen, and no mass is lost', () => {
    expect(HYDROGEN_FLOW / OXYGEN_FLOW).toBeCloseTo(2, 12);
    const hydrogenMass = HYDROGEN_MOLES * 2; // g of H₂ a second, 2 g per mole
    const oxygenMass = (HYDROGEN_MOLES / 2) * 32; // g of O₂ a second, 32 g per mole
    expect(hydrogenMass + oxygenMass).toBeCloseTo(WATER_FLOW, 12);
    expect(SOLAR.cell.waterMolarMass).toBe(2 * 1 + 16);
  });

  it('the meter reads the panel, and the best angle must be held to count', () => {
    const m = new SolarModel();
    expect(m.angle).toBe(-75);
    expect(m.away).toBe(75);
    expect(m.watts).toBeCloseTo(5.176, 3);
    m.turn(75);
    expect(m.watts).toBeCloseTo(20, 10);
    m.step(0.2);
    m.turn(30); // swept past
    m.step(1);
    expect(m.bestFound).toBe(false);
    m.turn(-22); // 8° away: 99.0% of the greatest power
    for (let i = 0; i < 12; i++) m.step(0.05);
    expect(m.bestFound).toBe(true);
    const n = new SolarModel();
    n.turn(75 + 9); // 9° away: 98.8%
    for (let i = 0; i < 40; i++) n.step(0.05);
    expect(n.bestFound).toBe(false);
  });

  it('the fuel cell needs both gases, an open valve and the switch turned to it', () => {
    const m = new SolarModel();
    m.hydrogen = true;
    m.oxygen = true;
    m.valve = true;
    m.step(5);
    expect(m.cellRunning).toBe(false); // switched to the panel: no current, so no reaction
    expect(m.hydrogenUsed).toBe(0);
    m.source = 'cell';
    expect(m.watts).toBe(20);
    m.oxygen = false;
    expect(m.watts).toBe(0);
    m.oxygen = true;
    m.hydrogen = false;
    expect(m.watts).toBe(0);
    m.hydrogen = true;
    m.valve = false;
    expect(m.watts).toBe(0);
  });

  it('is solved by the buttons alone: five turns of 15°, the switch, both hoses, the valve and eight seconds', () => {
    const m = new SolarModel();
    for (let i = 0; i < 5; i++) m.turn(SOLAR.step);
    expect(m.angle).toBe(0);
    for (let i = 0; i < 20; i++) m.step(0.05);
    expect(m.bestFound).toBe(true);
    expect(m.solved).toBe(false);
    m.source = 'cell';
    m.hydrogen = true;
    m.valve = true;
    for (let i = 0; i < 40; i++) m.step(0.05);
    expect(m.water).toBe(0);
    m.oxygen = true;
    for (let i = 0; i < 150; i++) m.step(0.05); // 7.5 s: not quite two drops
    expect(m.solved).toBe(false);
    for (let i = 0; i < 10; i++) m.step(0.05); // 8 s
    expect(m.water).toBeCloseTo(8 * WATER_FLOW, 8);
    expect(m.hydrogenUsed).toBeCloseTo(26.85, 2);
    expect(m.oxygenUsed).toBeCloseTo(13.43, 2);
    expect(m.cellDone).toBe(true);
    expect(m.solved).toBe(true);
  });

  it('the checks agree with the model', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'number' && first.answer).toBe((MAX_POWER / LIGHT_POWER) * 100);
    expect(first.kind === 'number' && first.unit).toBe('%');
    expect(second.kind === 'mcq' && second.options[second.answer]).toBe('Water only');
    // the explanation: 60° away gives half the power
    expect(panelPower(60) / MAX_POWER).toBeCloseTo(0.5, 12);
    expect(station.explain.join(' ')).toContain('2H₂ + O₂ → 2H₂O');
  });
});
