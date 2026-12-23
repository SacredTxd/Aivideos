// The optical fibre, in the laser room of the Light and sound hall. This station is not in the build
// brief's tables: the hall was added when the owner asked for more halls. The science is the critical angle,
// total internal reflection and its use in optical fibres (Physics topic 12) and is waiting for the owner's
// check. The numbers of the bench are in the model (src/stations/sims/light/light-fibre.model.ts): the glass
// has a refractive index of 1.50, so its critical angle is 41.8°.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-fibre',
  hall: 'light',
  number: 3,
  title: 'How does light stay inside an optical fibre?',
  position: ringOf(ANCHORS['light-fibre']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 12, note: 'Light: critical angle, total internal reflection and its use in optical fibres' }],
  sim: 'light-fibre',
  tryIt: 'Swing the ray box until the refracted ray is almost along the flat face of the block and about to vanish, and press the key to mark the critical angle. Then swing further. After that, carry the free end of the model fibre to a receiver and tap the key to send pulses of light.',
  explain: [
    'Inside the block the ray met the flat face from the glass side. Glass is optically denser than air, so the refracted ray bent away from the normal: an angle of incidence of 20° gave an angle of refraction of 30.9°, 30° gave 48.6° and 40° gave 74.6°. Part of the light was always reflected back into the glass, and that part grew as the refracted ray weakened.',
    'At the critical angle the refracted ray runs along the surface: the angle of refraction is 90°. For this glass sin c = 1 ÷ n = 1 ÷ 1.50 = 0.667, so c = 41.8°. At any greater angle of incidence there is no refracted ray at all. All the light is reflected inside the glass, with the angle of reflection equal to the angle of incidence: this is total internal reflection. It happens only when light in an optically denser medium meets the boundary with a less dense one, and the angle of incidence is greater than the critical angle.',
    'In the model fibre the ray met the walls at angles of incidence between 48° and 61°, all greater than the critical angle, so it was totally internally reflected again and again and zigzagged to the receiver with nothing lost. In the tight bend the ray met the outside wall at about 40°, less than the critical angle, so part of it was refracted out at each bounce there and the receiver stayed dim. (The model is a bare strip of glass 10 cm wide. A real fibre is about as thin as a hair, with a cladding of less dense glass round its core, and carries light round far tighter bends.)',
    'Optical fibres carry telephone calls, television and internet data as pulses of light, and an endoscope uses them to let a doctor see inside the body. Compared with copper wires they carry far more information, lose less of the signal over a long distance, are thinner and lighter, and are not affected by electrical interference.',
  ],
  diagram: 'light-fibre.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A clear crystal has a refractive index of 2.0. Calculate its critical angle for light leaving it into air. (sin c = 1 ÷ n)',
      answer: 30,
      tolerance: 0.5,
      unit: '°',
      feedback: 'sin c = 1 ÷ n = 1 ÷ 2.0 = 0.50, and the angle whose sine is 0.50 is 30°. The greater the refractive index, the smaller the critical angle: the glass block (n = 1.50) had a critical angle of 41.8°.',
    },
    {
      kind: 'mcq',
      prompt: 'Which two conditions are both needed for total internal reflection?',
      options: [
        'The light travels in the optically denser medium towards a less dense one, and the angle of incidence is greater than the critical angle',
        'The light travels in the optically less dense medium towards a denser one, and the angle of incidence is greater than the critical angle',
        'The light travels in the optically denser medium towards a less dense one, and the angle of incidence is smaller than the critical angle',
        'The light meets the boundary along the normal, and the boundary is perfectly smooth',
      ],
      answer: 0,
      feedback: 'Only light that is leaving an optically denser medium (such as glass) for a less dense one (such as air) can be totally internally reflected, and only when its angle of incidence is greater than the critical angle. Below the critical angle some light is refracted out; going from air into glass there is always a refracted ray.',
    },
  ],
};
