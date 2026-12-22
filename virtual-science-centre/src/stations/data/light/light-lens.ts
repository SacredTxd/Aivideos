// The optical bench, in the gallery of light of the Light and sound hall. This station is not in the build
// brief's tables: the hall was added when the owner asked for more halls. The science is the thin converging
// lens (Physics topic 12) and is waiting for the owner's check. The numbers of the bench are in the model
// (src/stations/sims/light/light-lens.model.ts): focal length 10 cm, object 3 cm tall.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-lens',
  hall: 'light',
  number: 4,
  title: 'How does a lens make a picture?',
  position: ringOf(ANCHORS['light-lens']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 12, note: 'Light: the thin converging lens, ray diagrams and the images it forms' }],
  sim: 'light-lens',
  tryIt: 'Slide the lit arrow and the screen along the rail. Find a sharp diminished image, then a sharp magnified image, then use the lens as a magnifying glass.',
  explain: [
    'A thin converging lens brings rays of light that are parallel to its principal axis to one point, the focal point F. The focal length f is the distance from the optical centre of the lens to F. The lens on the bench has a focal length of 10 cm.',
    'To find an image, follow three rays from the top of the object. A ray parallel to the principal axis is refracted through F. A ray through the optical centre is not deviated. A ray through F is refracted parallel to the principal axis. Where the refracted rays meet, a real image forms: a screen there shows a sharp picture, and a screen anywhere else shows a blurred one.',
    'With the object beyond 2F the image is real, inverted and diminished, as in a camera: on the bench the object at 30 cm gave a sharp image at 15 cm, half as tall. With the object between F and 2F the image is real, inverted and magnified, as in a projector: the object at 15 cm gave a sharp image at 30 cm, twice as tall.',
    'With the object closer to the lens than F, the refracted rays spread apart and never meet, so no screen can catch an image. Looking through the lens, the rays appear to come from an image that is virtual, upright and magnified: the lens is a magnifying glass.',
  ],
  diagram: 'light-lens.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'An object is placed between F and 2F of a thin converging lens. Which describes the image?',
      options: ['Real, inverted and magnified', 'Real, inverted and diminished', 'Virtual, upright and magnified', 'Real, upright and magnified'],
      answer: 0,
      feedback: 'With the object between F and 2F, the refracted rays meet beyond 2F on the other side of the lens, so the image is real and can be caught on a screen. It is inverted and magnified, as in a projector. On the bench the object at 15 cm gave an image at 30 cm, twice as tall.',
    },
    {
      kind: 'number',
      prompt: 'Rays of light from a distant lamp arrive parallel to the principal axis of a thin converging lens. They meet at a point 12 cm from the optical centre of the lens. What is the focal length of the lens?',
      answer: 12,
      tolerance: 0.1,
      unit: 'cm',
      feedback: 'Rays parallel to the principal axis are brought to the focal point F. The focal length is the distance from the optical centre to F, so this lens has a focal length of 12 cm. (The lens on the bench has a focal length of 10 cm.)',
    },
  ],
};
