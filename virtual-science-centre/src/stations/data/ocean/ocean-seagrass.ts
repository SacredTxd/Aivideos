// Seagrass and plankton, on the pier's south bay (hall 3, station 6 of the build brief). The wording follows
// the brief. The brief asks for a depth control, a graph of the rate of photosynthesis against light intensity
// and bubbles that slow with depth. Here the student winches a cage of seagrass down into the sea, counts the
// bubbles of oxygen it gives off in ten seconds at each depth and builds the graph point by point.
//
// The light at each depth is the "all the sunlight left" of the fading light station (station 5), so the two
// stations agree. The rate is a model for teaching limiting factors: above 40% of the surface light another
// factor limits the rate and it stays at 30 bubbles in ten seconds; below 40% light is the limiting factor
// and the rate is directly proportional to the light intensity.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const SEAGRASS = {
  /** bubbles in one count when light is not the limiting factor */
  maxRate: 30,
  /** seconds one count lasts */
  countSeconds: 10,
  /** the fraction of the surface light below which light is the limiting factor */
  saturation: 0.4,
  /** length of the winch's cable, in metres */
  cable: 100,
  /** metres of cable for one turn of the winch handle */
  perTurn: 5,
  /** the depths to count at first, in metres, and how close the cage must be */
  readings: [0, 10, 20],
  readWithin: 0.5,
  /** the last task: find where the plant makes this fraction of the bubbles it makes at the surface */
  findFraction: 0.5,
  /** how many bubbles either side of that are accepted */
  findWithin: 1,
  /** seconds the winch takes over one turn when a button runs it */
  turnSeconds: 0.6,
  /** the most points the graph keeps */
  points: 14,
} as const;

export const station: Station = {
  id: 'ocean-seagrass',
  hall: 'ocean',
  number: 6,
  title: 'Why do ocean plants and algae only grow near the surface?',
  position: ringOf(ANCHORS['ocean-seagrass']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 10, note: 'Nutrition in plants: photosynthesis and limiting factors' }],
  sim: 'ocean-seagrass',
  tryIt: 'Turn the winch handle to lower the cage of seagrass into the sea. Press the orange button to count the bubbles of oxygen in ten seconds. Count at 0 m, 10 m and 20 m, then find the depth where the seagrass makes half as many bubbles as at the surface.',
  explain: [
    'Seagrass and the tiny algae called phytoplankton are producers: they make their food by photosynthesis, and photosynthesis needs light. The bubbles are oxygen, a product of photosynthesis, so counting bubbles measures the rate of photosynthesis.',
    'Seawater absorbs light, so light intensity falls with depth. In this model 44.3% of the sunlight is left at 10 m, 28.6% at 20 m and 19.6% at 30 m.',
    'Near the surface there is plenty of light, and another factor, such as the concentration of carbon dioxide or the temperature, limits the rate. Deeper down light becomes the limiting factor: the less light, the slower the rate of photosynthesis. (This model leaves out the oxygen the plant itself uses in respiration.)',
    'So producers live in the sunlit top layer of the sea. Seagrass grows in clear, shallow water and the phytoplankton drift near the surface. Deeper down there is too little light for plants and algae to grow.',
  ],
  diagram: 'ocean-seagrass.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Why do seagrass and algae grow only in the top layer of the sea?',
      options: ['There is no carbon dioxide in deep water', 'Photosynthesis needs light, and light intensity falls with depth', 'Deep water has no mineral salts', 'Plants float, so they cannot stay deep down'],
      answer: 1,
      feedback: 'Photosynthesis needs light. Seawater absorbs light, so the light intensity falls with depth and becomes the limiting factor. Producers can only make enough food in the sunlit top layer.',
    },
    {
      kind: 'number',
      prompt: 'In this model the seagrass makes 30 bubbles in 10 s where 40% of the surface light reaches it. Below 40%, light is the limiting factor and the rate is directly proportional to the light intensity. How many bubbles in 10 s does it make where only 8% of the light is left?',
      answer: 6,
      tolerance: 0,
      unit: 'bubbles',
      feedback: 'The rate is directly proportional to the light intensity here. 8% is one fifth of 40%, so the plant makes one fifth of the bubbles: 30 × 8 ÷ 40 = 6 bubbles in 10 s.',
    },
  ],
};
