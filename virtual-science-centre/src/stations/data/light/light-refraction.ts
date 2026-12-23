// Refraction, in the laser room of the Light and sound hall. This station is not in the build brief's
// tables: the hall was added when the owner asked for more halls. The science is refraction of light and the
// refractive index (Physics topic 12) and is waiting for the owner's check. The numbers of the bench are in
// the model (src/stations/sims/light/light-refraction.model.ts): the glass block has a refractive index of
// 1.50 and the unknown liquid is water, 1.33.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-refraction',
  hall: 'light',
  number: 2,
  title: 'Why does light bend when it goes into glass?',
  position: ringOf(ANCHORS['light-refraction']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 12, note: 'Light: refraction, and refractive index as sin i ÷ sin r and as c ÷ v' }],
  sim: 'light-refraction',
  tryIt: 'Swing the ray box round the ring and note the angles at the 30°, 45° and 60° marks. Then lift the glass block off, put the tank of unknown liquid on, note a reading and name the liquid. Safety: never look along a laser beam or its reflection, and never point one at anyone’s eyes.',
  explain: [
    'Light travels more slowly in glass than in air. When a ray enters the glass at an angle it changes direction at the surface: this is refraction. Glass is optically denser than air, so the ray bends towards the normal, and the angle of refraction r is smaller than the angle of incidence i. A ray that strikes the surface along the normal (i = 0°) slows down but goes straight on.',
    'On the bench i = 30° gave r = 19.5°, 45° gave 28.1° and 60° gave 35.3°. The two angles are not in proportion, but sin i ÷ sin r came to 1.50 every time. This constant is the refractive index of the glass: n = sin i ÷ sin r, for light going from air into the medium.',
    'The refractive index also compares speeds: n = c ÷ v, where c is the speed of light in a vacuum (in air it is almost the same) and v is its speed in the medium. In the glass the speed is 3.0 × 10⁸ m/s ÷ 1.50 = 2.0 × 10⁸ m/s. The liquid gave sin 60° ÷ sin 40.6° = 1.33, the refractive index of water: light slows down less in water than in glass, so it bends less.',
    'When light passes from glass back into air it speeds up and bends away from the normal. On the bench the ray left the block through its curved face without bending, because it travelled along a radius and so met that face along the normal. A small part of the light was reflected at the flat face: that was the weak ray. (The bench is a model: the thin wall of the tank is left out.)',
  ],
  diagram: 'light-refraction.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A ray of light passes from air into a plastic block. The angle of incidence is 50° and the angle of refraction is 30°. Calculate the refractive index of the plastic, to two significant figures.',
      answer: 1.5,
      tolerance: 0.04,
      unit: '',
      feedback: 'n = sin i ÷ sin r = sin 50° ÷ sin 30° = 0.766 ÷ 0.500 = 1.53, which is 1.5 to two significant figures. Both angles are measured from the normal, and a refractive index has no unit.',
    },
    {
      kind: 'mcq',
      prompt: 'A ray of light passes from air into glass at an angle of incidence of 40°. What happens to the ray at the surface?',
      options: [
        'It bends towards the normal, because light travels more slowly in glass than in air',
        'It bends away from the normal, because light travels more slowly in glass than in air',
        'It bends towards the normal, because light travels faster in glass than in air',
        'It goes straight on, because glass is transparent',
      ],
      answer: 0,
      feedback: 'Glass is optically denser than air: light slows down as it enters, so the ray bends towards the normal and the angle of refraction is smaller than 40°. Only a ray along the normal goes straight on.',
    },
  ],
};
