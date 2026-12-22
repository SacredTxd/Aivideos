// The physics and chemistry of the Solar panels station. Pure numbers, no 3D, so the unit tests can check
// every figure.
//
// The panel: the Sun lamp's light arrives as a parallel beam that carries 500 W on every square metre it
// meets square on. Facing the lamp, the 0.5 m x 0.4 m panel catches 500 x 0.20 = 100 W of light and transfers
// 20% of it electrically: 20 W. Turned through an angle from facing the lamp, the panel catches a narrower
// strip of the beam, narrower by the cosine of the angle, so its power is 20 W x cos(angle): half at 60°,
// nothing when the panel is edge-on or has its back to the lamp.
//
// The fuel cell: 2H₂ + O₂ → 2H₂O. Each mole of hydrogen that reacts releases 286 kJ, and the cell transfers
// about half of that electrically. To supply 20 W it must use 20 ÷ (0.5 x 286 000) = 0.00014 mol of hydrogen a
// second, which is 3.4 cm³ a second at room temperature and pressure (24 000 cm³ per mole), with half that
// volume of oxygen, and it makes the same number of moles of water: 0.0025 g a second. A cell reacts only
// while it supplies a current, so it uses no gas while the switch is turned to the solar panel.
import { SOLAR } from '../../data/rocket/rocket-solar-panels';

const RAD = Math.PI / 180;

/** Area of the panel, in m². */
export const PANEL_AREA = SOLAR.panel.length * SOLAR.panel.width;

/** Energy the light transfers to the panel each second when the panel faces the lamp, in W. */
export const LIGHT_POWER = SOLAR.intensity * PANEL_AREA;

/** The panel's greatest electrical power, in W. */
export const MAX_POWER = LIGHT_POWER * SOLAR.efficiency;

/** Bring an angle in degrees into the range -180 to 180. */
export const wrap = (degrees: number): number => {
  const a = ((((degrees + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
};

/** The panel's electrical power in W, for the angle in degrees it is turned from facing the lamp. */
export const panelPower = (degrees: number): number => MAX_POWER * Math.max(0, Math.cos(degrees * RAD));

/** Where the rays cross the beam: distances from its centre line, in metres, evenly spaced over the panel's width. */
export const RAY_OFFSETS: readonly number[] = Array.from({ length: SOLAR.rays }, (_, i) => (i + 0.5 - SOLAR.rays / 2) * (SOLAR.panel.width / SOLAR.rays));

/** true if the ray at this distance from the beam's centre line meets the panel (either face) */
export const rayMeets = (offset: number, degrees: number): boolean => Math.abs(offset) <= (SOLAR.panel.width / 2) * Math.abs(Math.cos(degrees * RAD)) + 1e-9;

/** How many of the drawn rays land on the panel's cells. */
export const raysLanding = (degrees: number): number => (Math.cos(degrees * RAD) <= 1e-9 ? 0 : RAY_OFFSETS.filter((u) => rayMeets(u, degrees)).length);

/** Moles of hydrogen the fuel cell uses each second while it supplies its power. */
export const HYDROGEN_MOLES = SOLAR.cell.power / (SOLAR.cell.efficiency * SOLAR.cell.energyPerMole);
/** Volumes of gas used each second, in cm³ at room temperature and pressure: 2 volumes of hydrogen to 1 of oxygen. */
export const HYDROGEN_FLOW = HYDROGEN_MOLES * SOLAR.cell.molarVolume;
export const OXYGEN_FLOW = HYDROGEN_FLOW / 2;
/** Mass of water made each second, in g: one mole of water for each mole of hydrogen. */
export const WATER_FLOW = HYDROGEN_MOLES * SOLAR.cell.waterMolarMass;

export type Source = 'panel' | 'cell';

export class SolarModel {
  /** degrees the panel is turned from facing the lamp: positive is anticlockwise seen from the front */
  angle: number = SOLAR.startAngle;
  /** what the switch connects to the meter and the bulb */
  source: Source = 'panel';
  /** which hoses are plugged into the fuel cell, and whether the gas valve is open */
  hydrogen = false;
  oxygen = false;
  valve = false;
  /** gas used so far in cm³, and water made so far in g */
  hydrogenUsed = 0;
  oxygenUsed = 0;
  water = 0;
  /** true once the panel has been held where it gives its greatest power */
  bestFound = false;
  private held = 0;

  turn(degrees: number): void {
    this.angle = wrap(this.angle + degrees);
  }

  /** degrees between the panel and facing the lamp, 0 to 180 */
  get away(): number {
    return Math.abs(this.angle);
  }

  get panelWatts(): number {
    return panelPower(this.angle);
  }

  /** The cell runs only with both gases reaching it and a circuit to supply. */
  get cellRunning(): boolean {
    return this.source === 'cell' && this.hydrogen && this.oxygen && this.valve;
  }

  /** Power delivered to the meter and the bulb, in W. */
  get watts(): number {
    return this.source === 'panel' ? this.panelWatts : this.cellRunning ? SOLAR.cell.power : 0;
  }

  get cellDone(): boolean {
    return this.water >= SOLAR.cell.goalWater - 1e-9;
  }

  get solved(): boolean {
    return this.bestFound && this.cellDone;
  }

  step(dt: number): void {
    if (this.source === 'panel' && this.panelWatts >= SOLAR.goalFraction * MAX_POWER) {
      this.held += dt;
      if (this.held >= 0.5) this.bestFound = true;
    } else this.held = 0;
    if (this.cellRunning) {
      this.hydrogenUsed += HYDROGEN_FLOW * dt;
      this.oxygenUsed += OXYGEN_FLOW * dt;
      this.water += WATER_FLOW * dt;
    }
  }
}
