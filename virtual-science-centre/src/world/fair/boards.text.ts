// What the two boards beside the rides say. Nothing is drawn here, so the unit test can read the wording and
// check every figure in it (tests/unit/fair-rides.test.ts).
import { COASTER, kmh, towerFigures, TOWER, type CoasterRun, type TowerRun } from './rides.model';

/** What a board says: a heading, rows of a figure with what it is and where it happened, and a few lines underneath. */
export interface BoardText {
  title: string;
  rows: { name: string; value: string; where?: string }[];
  note: string;
  foot: string;
}

/** The wording of the roller coaster's board, from the ride just ridden; null before any ride. */
export function coasterBoard(run: CoasterRun | null): BoardText {
  return {
    title: 'Roller coaster: your ride',
    rows: [
      { name: 'Greatest height', value: run ? `${run.maxHeight.toFixed(0)} m` : '– –', where: 'at the top of the lift hill' },
      { name: 'Greatest speed', value: run ? `${run.maxSpeed.toFixed(1)} m/s (${kmh(run.maxSpeed).toFixed(0)} km/h)` : '– –', where: run ? `at the bottom of the first drop, ${run.maxSpeedAt.height.toFixed(1)} m above the ground` : 'where will it be?' },
    ],
    note: run ? '' : 'Ride to the end to fill in this board.',
    foot: `The chain does work to lift the car: energy is transferred to its gravitational potential store. On the way down, energy is transferred from that store to the kinetic store, so the car is fastest at the bottom of the first drop. Friction and air resistance transfer energy to the surroundings all the way round (taken here as a force of ${COASTER.resistance * 100}% of the car's weight), so each hill is lower than the one before.`,
  };
}

/** The wording of the drop tower's board, from the ride just ridden; null before any ride. */
export function towerBoard(run: TowerRun | null): BoardText {
  const F = towerFigures();
  return {
    title: 'Drop tower: your fall',
    rows: [
      { name: 'Let go at', value: run ? `${F.top} m` : '– –', where: 'above where you got on' },
      { name: 'Free fall', value: run ? `${F.fall} m in ${F.fallTime.toFixed(1)} s` : '– –' },
      { name: 'Greatest speed', value: run ? `${run.maxSpeed.toFixed(0)} m/s (${kmh(run.maxSpeed).toFixed(0)} km/h)` : '– –' },
      { name: 'Brakes', value: run ? `to rest in the next ${F.brakeDistance} m` : '– –' },
    ],
    note: run ? '' : 'Ride to the end to fill in this board.',
    foot: `In free fall the acceleration is the acceleration of free fall, g = 10 m/s² (air resistance is ignored here). Speed: v = gt = 10 × ${F.fallTime.toFixed(1)} = ${F.topSpeed} m/s. Distance fallen = ½gt² = ½ × 10 × ${F.fallTime.toFixed(1)}² = ${F.fall} m. The brakes then slow the gondola evenly, with a deceleration of ${TOWER.braking} m/s².`,
  };
}
