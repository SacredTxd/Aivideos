// The electromagnetic spectrum, in the gallery of light of the Light and sound hall. This station is not in the
// build brief's tables: the hall was added when the owner asked for more halls. The science is the
// electromagnetic spectrum, its order, properties, uses and hazards (Physics topic 11) and is waiting for the
// owner's check. The readings of the thermometer and the glow of the card are model values
// (src/stations/sims/light/light-spectrum.model.ts); the speed in a vacuum is 3.0 × 10⁸ m/s.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-spectrum',
  hall: 'light',
  number: 7,
  title: 'What lies past the red and the violet?',
  position: ringOf(ANCHORS['light-spectrum']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 11, note: 'Electromagnetic spectrum: its order, properties, uses and effects on living cells' }],
  sim: 'light-spectrum',
  tryIt: 'Carry the thermometer along the band of colours and on past the red end, and find where its reading is highest. Carry the fluorescent card past the violet end. Then lift each object from the shelf and hang it under the part of the spectrum that it uses.',
  explain: [
    'The reading of the thermometer rose from the violet towards the red, and it was highest just past the red end, where there was nothing to see. Infrared arrived there: the blackened bulb absorbed it and warmed up. Past the violet end the fluorescent card glowed, because it absorbed ultraviolet and gave out light that you can see. (The readings are model values, and the band is spread much wider than one real prism would spread it.)',
    'The band of colours is only the part of the electromagnetic spectrum that the eye can detect. The seven parts, in order, are radio waves, microwaves, infrared, visible light, ultraviolet, X-rays and gamma rays. From radio waves to gamma rays the frequency increases and the wavelength decreases. Of the visible colours, red has the longest wavelength and the lowest frequency, and violet the shortest wavelength and the highest frequency.',
    'All electromagnetic waves are transverse waves. They transfer energy without transferring matter, they do not need a medium, and in a vacuum they all travel at the same speed, 3.0 × 10⁸ m/s. The wave equation v = f × λ holds for all of them. For example, a radio wave of frequency 1.0 × 10⁸ Hz has a wavelength of (3.0 × 10⁸) ÷ (1.0 × 10⁸) = 3.0 m.',
    'Every part has its uses: you hung one on each hook. Some parts can also do harm. Absorbing infrared heats the skin and can burn it. Too much ultraviolet damages the skin and the eyes. X-rays and gamma rays are ionising radiation, which can damage living cells and tissue, so hospitals keep every dose as small as they can.',
  ],
  diagram: 'light-spectrum.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A microwave oven uses microwaves with a frequency of 2.5 × 10⁹ Hz. Calculate their wavelength. (speed in a vacuum or in air = 3.0 × 10⁸ m/s)',
      answer: 0.12,
      tolerance: 0.001,
      unit: 'm',
      feedback: 'v = f × λ, so λ = v ÷ f = (3.0 × 10⁸) ÷ (2.5 × 10⁹) = 0.12 m, which is 12 cm. Radio waves have longer wavelengths than this, and infrared has much shorter ones.',
    },
    {
      kind: 'mcq',
      prompt: 'Infrared, visible light and ultraviolet travel from the Sun to the Earth through the vacuum of space. Which statement is correct?',
      options: [
        'They all travel at the same speed, and ultraviolet has the highest frequency of the three',
        'They all travel at the same speed, and ultraviolet has the longest wavelength of the three',
        'Ultraviolet travels the fastest, because it has the highest frequency of the three',
        'Infrared travels the fastest, because it has the longest wavelength of the three',
      ],
      answer: 0,
      feedback: 'All electromagnetic waves travel at the same speed in a vacuum, 3.0 × 10⁸ m/s. Because v = f × λ is the same for each, the one with the highest frequency has the shortest wavelength. Of these three that is ultraviolet, which lies past the violet end of visible light.',
    },
  ],
};
