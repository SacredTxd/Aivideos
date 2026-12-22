// Depth gauge, on the pier (hall 3, station 1 of the build brief). The wording follows the brief. The brief asks
// for a depth control from 0 to 2000 m: here it is a winch that lowers a pressure probe into the sea.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const GAUGE = {
  /** gravitational field strength, in N/kg */
  g: 10,
  /** density of seawater, in kg/m³ */
  density: 1025,
  /** atmospheric pressure at sea level, in kPa */
  atmosphere: 101,
  /** length of the winch's cable, in metres */
  cable: 2000,
  /** the winch's gears: metres of cable for one turn of the handle */
  gears: [1, 10, 100],
  /** the depths to log first, in metres, and how close the probe must be */
  logs: [10, 20],
  logWithin: 0.25,
  /** the liquid pressure to find, in kPa, and how close the probe must be to the right depth, in metres */
  findPressure: 1025,
  findWithin: 1,
  /** seconds the winch takes over one turn when a button runs it */
  turnSeconds: 0.6,
} as const;

export const station: Station = {
  id: 'ocean-depth-gauge',
  hall: 'ocean',
  number: 1,
  title: 'Why does pressure rise by about 100 kPa for every 10 m down?',
  position: ringOf(ANCHORS['ocean-depth-gauge']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 5, note: 'Pressure: pressure due to a liquid column, p = hρg' }],
  sim: 'ocean-depth-gauge',
  tryIt: 'Turn the winch handle to lower the pressure probe into the sea. Log the pressure at 10 m and at 20 m. Then the gauge is covered: put the probe where the liquid pressure is 1025 kPa.',
  explain: [
    'The probe has a column of seawater above it. The deeper the probe, the taller the column, and the greater the pressure due to the liquid.',
    'Liquid pressure = hρg, where h is the height of the liquid column, ρ is the density of the liquid and g is the gravitational field strength. For seawater, 10 m × 1025 kg/m³ × 10 N/kg = 102 500 Pa, which is 102.5 kPa.',
    'Atmospheric pressure is about 101 kPa, so 102.5 kPa is roughly one atmosphere. Every 10 m further down adds another 102.5 kPa: liquid pressure is directly proportional to depth.',
    'The air presses on the surface of the sea as well. Total pressure is atmospheric pressure plus liquid pressure: at 10 m it is 101 kPa + 102.5 kPa = 203.5 kPa.',
  ],
  diagram: 'ocean-depth-gauge.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A diver is 30 m below the surface of the sea. What is the liquid pressure on the diver, in kPa? Use a density of 1025 kg/m³ for seawater and g = 10 N/kg.',
      answer: 307.5,
      tolerance: 0.5,
      unit: 'kPa',
      feedback: 'Liquid pressure = hρg = 30 m × 1025 kg/m³ × 10 N/kg = 307 500 Pa = 307.5 kPa. That is three times the liquid pressure at 10 m, because the column of water is three times as tall.',
    },
    {
      kind: 'mcq',
      prompt: 'The probe is 10 m down, where the liquid pressure is 102.5 kPa. Atmospheric pressure is 101 kPa. What is the total pressure on the probe?',
      options: ['101 kPa', '102.5 kPa', '203.5 kPa', '1025 kPa'],
      answer: 2,
      feedback: 'Total pressure = atmospheric pressure + liquid pressure = 101 kPa + 102.5 kPa = 203.5 kPa. The air presses on the surface of the sea, and that pressure adds to the pressure of the water above the probe.',
    },
  ],
};
