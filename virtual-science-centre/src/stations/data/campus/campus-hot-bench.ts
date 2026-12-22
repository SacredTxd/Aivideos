// Hot bench, in the sunny corner of the playground (section 17 of the build brief, station 3).
import { ringOf } from '../../../core/anchor';
import { CAMPUS_ANCHORS } from '../../../world/campus/layout';
import type { Station } from '../../types';

/**
 * The figures behind the two benches. They describe a model, not measurements: every number below was chosen
 * to give temperatures like those of real benches on a hot day, and the station's text says so.
 */
export const BENCH = {
  /** temperature of the air, and of a bench that has stood in the shade, in °C */
  air: 31,
  /** energy from the Sun reaching one square metre of level ground each second when the Sun is overhead, in joules */
  overhead: 1000,
  /** the fraction of that radiation each cover absorbs; the rest is reflected */
  absorbed: { black: 0.9, white: 0.25 },
  /**
   * How fast a warm bench transfers energy to its surroundings: joules each second, from each square metre,
   * for every °C it is above the air. Taken as the same for both covers (see "For the owner's end check").
   */
  loss: 25,
  /** the Sun climbs this many degrees each hour, from the eastern horizon at 6 am to overhead at noon */
  degreesPerHour: 15,
  /** the hours the model Sun can be set to */
  firstHour: 7,
  lastHour: 17,
  /** seconds of station time in which a bench covers most (63%) of the way to its steady temperature; real benches take far longer */
  settle: 1.6,
  /** seconds a thermometer takes to follow what it touches */
  lag: 0.45,
  /** the Sun counts as overhead within this many degrees of 90° */
  noonWithin: 5,
  /** how much hotter, in °C, the bench with the black cover must read at noon for the comparison to count */
  clearGap: 20,
} as const;

export const station: Station = {
  id: 'campus-hot-bench',
  hall: 'campus',
  number: 3,
  title: 'Why is the dark bench hotter than the white one in the sun?',
  position: ringOf(CAMPUS_ANCHORS['campus-hot-bench']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 8, note: 'Thermal processes: radiation, and how colour and texture affect absorption' }],
  sim: 'campus-hot-bench',
  tryIt: 'Put a thermometer on each bench and move the Sun from morning to noon. Then swap the covers and compare.',
  explain: [
    'Energy is transferred from the Sun to the benches by radiation. Much of this is infrared radiation, which needs no medium to travel through.',
    'Dull black surfaces are better absorbers of infrared radiation than shiny white surfaces, so the dark bench takes in energy from the Sun at a greater rate. The shiny white bench reflects most of the radiation that reaches it.',
    'As a bench gets hotter it transfers energy to its surroundings at a greater rate. Its temperature becomes steady when it transfers energy away as fast as it takes energy in, so the dark bench levels off at a higher temperature than the white one.',
    'Swapping the covers swaps the result, so it is the colour and texture of the surface that matters, not which bench it is. The temperatures here come from a model: real benches take much longer to warm up.',
  ],
  diagram: 'campus-hot-bench.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Two benches stand side by side in the sun. Why does the dull black bench become hotter than the shiny white one?',
      options: [
        'More radiation from the Sun reaches the black bench than the white bench',
        'The dull black surface is a better absorber of infrared radiation, so it takes in energy at a greater rate',
        'The shiny white surface is a better absorber of infrared radiation, but it cools down faster',
        'Black surfaces are better conductors of thermal energy than white surfaces',
      ],
      answer: 1,
      feedback: 'The same radiation reaches both benches. Dull black surfaces are better absorbers of infrared radiation than shiny white surfaces, so the dark bench takes in energy at a greater rate. The shiny white bench reflects most of the radiation.',
    },
    {
      kind: 'mcq',
      prompt: 'At noon the covers of the two benches are swapped. What do the thermometers show a while later?',
      options: [
        'Nothing changes: the bench that was hotter stays hotter',
        'Both benches end up at the same temperature',
        'The bench that now has the dull black cover is the hotter one',
        'Both benches cool to the temperature of the air',
      ],
      answer: 2,
      feedback: 'The surface decides how much radiation is absorbed. The bench that now has the dull black cover takes in energy at a greater rate and warms up, while the bench that now has the shiny white cover takes in less than it loses and cools down.',
    },
  ],
};
