// The prism bench, in the gallery of light: dispersion of white light by a glass prism, and Newton's two tests
// with a second prism. Refraction and the refractive index are in the Physics syllabus (topic 12); dispersion by
// a prism is marked as enrichment. The refractive indices are model values for ordinary crown glass, 1.513 for red
// to 1.531 for violet, and the picture spreads the colours six times as far as such a glass does
// (src/stations/sims/light/light-prism.model.ts has the working).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-prism',
  hall: 'light',
  number: 8,
  title: 'Where do the colours come from in white light?',
  position: ringOf(ANCHORS['light-prism']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 12, note: 'Light: refraction and refractive index, extended to the dispersion of white light by a prism' }],
  enrichment: true,
  sim: 'light-prism',
  tryIt: 'Turn the prism by its yellow knob until colours come out, and catch all seven on the white card. Then use the second prism twice: beside the first one, and behind the slot in the card.',
  explain: [
    'White light is a mixture of colours. The prism did not add them: it spread them out. This is called dispersion. The colours are always in the same order: red, orange, yellow, green, blue, indigo, violet.',
    'Light is refracted when it enters the glass and again when it leaves. Glass slows violet light down a little more than red light, so its refractive index is larger for violet (about 1.53) than for red (about 1.51). At both faces violet is bent the most and red the least. A prism of this glass turns red light through 38.3° at the least, and violet light through 39.9°.',
    'With the second prism the other way round, every colour was bent back by as much as it had been bent, and the mixture was white again. One colour alone, let through the slot, was bent by the second prism but stayed the same colour. So the colours were in the white light all along. Isaac Newton published tests like these in 1672.',
    'A rainbow after rain is dispersion too: raindrops refract sunlight, reflect it inside and send each colour out at a slightly different angle. (This bench is a model. Real crown glass spreads the colours over only about 2°, so the picture shows them six times as spread out. The angles in the text are for the real glass.)',
  ],
  diagram: 'light-prism.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'White light passes through a glass prism and makes a band of colours on a screen. Which statement is correct?',
      options: [
        'Red is bent the least, because the refractive index of glass is smallest for red light',
        'Red is bent the most, because the refractive index of glass is largest for red light',
        'Violet is bent the least, because the refractive index of glass is smallest for violet light',
        'All the colours are bent by the same angle, and the glass adds the colours to the light',
      ],
      answer: 0,
      feedback: 'The refractive index of glass is a little smaller for red light than for violet light, so red is bent the least and violet the most. The glass adds nothing: a single colour sent through a second prism stays the same colour.',
    },
    {
      kind: 'number',
      prompt: 'Violet light meets a glass surface at an angle of incidence of 50°. The refractive index of the glass for violet light is 1.53. Calculate the angle of refraction in the glass.',
      answer: 30,
      tolerance: 0.3,
      unit: '°',
      feedback: 'n = sin i ÷ sin r, so sin r = sin 50° ÷ 1.53 = 0.766 ÷ 1.53 = 0.501 and r = 30.0°. For red light, with n = 1.51, r = 30.5°. Violet is bent further from its path than red.',
    },
  ],
};
