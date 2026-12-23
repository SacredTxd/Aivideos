// Mirrors and a laser, in the laser room of the Light and sound hall. This station is not in the build
// brief's tables: the hall was added when the owner asked for more halls. The science is reflection of light
// (Physics topic 12) and is waiting for the owner's check. The numbers of the bench are in the model
// (src/stations/sims/light/light-mirrors.model.ts).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-mirrors',
  hall: 'light',
  number: 1,
  title: 'How do you steer a beam of light round a corner?',
  position: ringOf(ANCHORS['light-mirrors']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 12, note: 'Light: the law of reflection and the image in a plane mirror' }],
  sim: 'light-mirrors',
  tryIt: 'Turn the two mirrors on their turntables. Send the laser beam round the wall onto target 1, then onto target 2, and read the two angles at each mirror. Safety: never look along a laser beam or its reflection, and never point one at anyone’s eyes.',
  explain: [
    'The normal is a line drawn at right angles to the mirror at the point where the ray strikes it. The angle of incidence is the angle between the incident ray and the normal. The angle of reflection is the angle between the reflected ray and the normal.',
    'The law of reflection: the angle of incidence is equal to the angle of reflection. The incident ray, the reflected ray and the normal all lie in the same plane.',
    'Turning a mirror turns its normal, so the angle of incidence changes and the angle of reflection changes with it. Turning mirror B by 15° changes each of the two angles at B by 15°, so the reflected beam swings round by 30°: twice the angle the mirror is turned.',
    'The image in a plane mirror is the same size as the object, upright, laterally inverted and virtual. It is as far behind the mirror as the object is in front of it.',
  ],
  diagram: 'light-mirrors.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A ray of light strikes a plane mirror. The ray makes an angle of 25° with the surface of the mirror. What is the angle of reflection?',
      answer: 65,
      tolerance: 0.5,
      unit: '°',
      feedback: 'Angles are measured from the normal, which is at 90° to the mirror. The angle of incidence is 90° − 25° = 65°. The angle of reflection is equal to the angle of incidence, so it is 65°.',
    },
    {
      kind: 'mcq',
      prompt: 'A student stands 2 m in front of a plane mirror. Which describes the image of the student?',
      options: [
        'Virtual, upright, the same size, 2 m behind the mirror',
        'Real, upright, the same size, 2 m behind the mirror',
        'Virtual, inverted, the same size, 2 m in front of the mirror',
        'Virtual, upright, half the size, 4 m behind the mirror',
      ],
      answer: 0,
      feedback: 'The image in a plane mirror is virtual, upright, laterally inverted and the same size as the object, and it is as far behind the mirror as the object is in front: 2 m. It is virtual because the reflected rays only appear to come from behind the mirror, so it cannot be caught on a screen.',
    },
  ],
};
