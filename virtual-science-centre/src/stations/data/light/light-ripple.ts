// The ripple tank, in the gallery of light: what shallow water does to the speed, wavelength and direction of waves,
// and reflection at a bar. It carries on from the wave machine (light-waves), which has the kinds of wave and
// speed = frequency × wavelength on a spring. The two speeds are model values close to those of real ripples on
// water 13 mm and 3 mm deep (src/stations/sims/light/light-ripple.model.ts has the working).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-ripple',
  hall: 'light',
  number: 10,
  title: 'What happens to waves that go into shallow water?',
  position: ringOf(ANCHORS['light-ripple']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 10, note: 'General wave properties: speed = frequency × wavelength, wavefronts in a ripple tank, with refraction and reflection of water waves' }],
  sim: 'light-ripple',
  tryIt: 'Turn the crank to make waves. Freeze them with the strobe and measure one wavelength in deep water and one over the glass plate. Then try the slanted plate, and the bar.',
  explain: [
    'The bright bands are the crests, one wavelength apart. At 5.0 Hz they were 6.0 cm apart in deep water, so the speed was 5.0 × 6.0 = 30 cm/s. Over the glass plate the water was shallow and the bands were 3.6 cm apart: 5.0 × 3.6 = 18 cm/s. Waves are slower in shallow water.',
    'The frequency did not change. The paddle sets it, and every crest that reaches the edge of the plate goes on over it. With the same frequency and a lower speed, the wavelength has to be shorter.',
    'When waves meet the edge of the shallow part at an angle, one end of each crest reaches it first and slows down first, so the crest turns. This is refraction. The waves came in at 40° to the normal and went on at 23°: they turned towards the normal, as light does when it goes from air into glass.',
    'At the bar the waves were reflected. The angle of incidence is equal to the angle of reflection, and the speed, frequency and wavelength stay the same. (The tank is a model. The speeds are close to those of real ripples on water 13 mm and 3 mm deep. In a real tank they also depend a little on the frequency, and some of the wave is reflected at the edge of the plate.)',
  ],
  diagram: 'light-ripple.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Water waves pass from deep water into shallow water. What happens to their frequency, wavelength and speed?',
      options: [
        'The frequency stays the same, and the wavelength and the speed become smaller',
        'The frequency becomes smaller, and the wavelength and the speed stay the same',
        'The frequency and the wavelength stay the same, and the speed becomes smaller',
        'The wavelength stays the same, and the frequency and the speed become smaller',
      ],
      answer: 0,
      feedback: 'The source sets the frequency, so it stays the same. Waves are slower in shallow water. As speed = frequency × wavelength, a lower speed at the same frequency means a shorter wavelength.',
    },
    {
      kind: 'number',
      prompt: 'Waves of frequency 4.0 Hz have a wavelength of 7.5 cm in deep water. Over a glass plate they travel at 18 cm/s. What is their wavelength over the plate?',
      answer: 4.5,
      tolerance: 0.05,
      unit: 'cm',
      feedback: 'The frequency is still 4.0 Hz over the plate. Wavelength = speed ÷ frequency = 18 ÷ 4.0 = 4.5 cm. In deep water the speed is 4.0 × 7.5 = 30 cm/s.',
    },
  ],
};
