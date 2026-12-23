// Radiation station: background radiation, what stops alpha, beta and gamma radiation, and half-life.
// The model's own figures (every count, the 30 s half-life and the speeded-up clock) are in the model file
// with their reasons.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-radiation',
  hall: 'power',
  number: 7,
  title: 'What stops radiation?',
  position: ringOf(ANCHORS['power-radiation']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 20, note: 'Radioactivity: background radiation, the nature, ionising effects and penetrating abilities of alpha, beta and gamma radiation, half-life and decay curves, safe handling of sources' },
  ],
  sim: 'power-radiation',
  tryIt: 'Count the background first. Then stand each source in front of the GM tube with the tongs, and slide absorbers into the slot to find what stops it. Last, follow the short-lived sample and read its half-life from the graph.',
  explain: [
    'The nuclei of some atoms are unstable. They decay at random, giving out radiation, and nothing we do to the atoms changes when a nucleus will decay. A GM tube connected to a counter counts the radiation that enters it. Even with no source near, the counter records background radiation, about 20 counts in a minute on this bench: it comes from rocks, the air, our food and from space. The background count is subtracted from a reading to give the corrected count. Because decay is random, two counts of the same source are seldom exactly equal.',
    'An alpha particle is a helium nucleus: two protons and two neutrons. It has the strongest ionising effect and the least penetrating power: a sheet of paper, or a few centimetres of air, stops it. A beta particle is a fast-moving electron from the nucleus: it passes through paper and is stopped by a few millimetres of aluminium. Gamma radiation is an electromagnetic wave. It has the weakest ionising effect and the greatest penetrating power: several centimetres of lead reduce it a great deal but do not stop all of it.',
    'On this bench the average counts in one minute are: alpha source 520, falling to 20 (the background) behind paper; beta source 420, then 400 behind paper and 20 behind 5 mm of aluminium; gamma source 320, then 320 behind paper, 300 behind the aluminium and 95 behind 5 cm of lead. The half-life of a radioactive nuclide is the time taken for half of its nuclei in a sample to decay, so the corrected count rate halves in each half-life. The short-lived sample reads 800, 400, 200 and 100 counts per minute at 0 s, 30 s, 60 s and 90 s: its half-life is 30 s.',
    'Ionising radiation can damage living cells, so sources are kept in a lead-lined box, moved only with long tongs, pointed away from people and used for as short a time as possible. This bench is a model. Its counts are chosen to be read easily (5 cm of lead would cut most real gamma sources further), its clock runs 15 times faster than a real one, and the half-life of 30 s is chosen so that the decay can be watched. Distances are not to scale: a real alpha source must be within a few centimetres of the tube.',
  ],
  diagram: 'power-radiation.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'With a source in front of a GM tube the count is 450 in one minute. Behind a sheet of paper it is 445. Behind 5 mm of aluminium it is 21, about the same as the background count. Which radiation does the source give out?',
      options: ['Alpha', 'Beta', 'Gamma', 'Alpha and gamma'],
      answer: 1,
      feedback: 'The source gives out beta radiation. Paper makes almost no difference, so it is not alpha, which paper stops. The aluminium brings the count down to the background, so nothing gets through it: gamma radiation would pass through 5 mm of aluminium almost unchanged.',
    },
    {
      kind: 'number',
      prompt: 'A sample has a corrected count rate of 800 counts per minute. Its half-life is 2 hours. What is its corrected count rate after 6 hours?',
      answer: 100,
      tolerance: 1,
      unit: 'counts per minute',
      feedback: '6 hours is 6 ÷ 2 = 3 half-lives. The count rate halves in each half-life: 800 → 400 → 200 → 100 counts per minute.',
    },
  ],
};
