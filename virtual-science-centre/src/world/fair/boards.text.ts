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
    // (before the ride the board asks; it tells only afterwards)
    foot: run
      ? `The chain does work to lift the car: energy is transferred mechanically to the car's gravitational potential store. On the way down, energy is transferred from that store to the car's kinetic store, so the car is fastest at the bottom of the first drop. All the way round, friction and air resistance transfer energy to the internal store of the track, the wheels and the air, so each hill is lower than the one before. (In this model the resistance is a steady force of ${COASTER.resistance * 100}% of the car's weight; on a real ride it changes with speed.)`
      : 'As you ride, watch your height and your speed at the top of the screen. Where is the car fastest? Is any hill as high as the lift hill?',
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
      { name: 'Brakes', value: run ? `to rest in the next ${F.brakeDistance} m` : '– –', where: run ? `then lowered the last ${F.restAt} m` : undefined },
    ],
    note: run ? '' : 'Ride to the end to fill in this board.',
    foot: run
      ? `While the gondola falls freely the only force on it is its weight, so its acceleration is the acceleration of free fall, g = 10 m/s² (air resistance is ignored here). Speed: v = gt = 10 × ${F.fallTime.toFixed(1)} = ${F.topSpeed} m/s. Distance fallen = area under the speed–time graph = ½ × t × gt = ½ × 10 × ${F.fallTime.toFixed(1)}² = ${F.fall} m. The brakes then slow the gondola evenly, with a deceleration of ${TOWER.braking} m/s², to rest ${F.restAt} m above where you got on; it is lowered the last ${F.restAt} m.`
      : 'As you fall, watch your speed at the top of the screen. For how long do you fall freely, and how fast are you going when the brakes come on?',
  };
}
