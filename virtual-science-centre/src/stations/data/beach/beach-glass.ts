// The singing glass: natural frequency, forced oscillation, resonance and damping. What pitch and loudness are is in the
// O-Level syllabus (K323, topic 10); resonance and damping are A-Level (H2 Physics 9478, topic 9: Oscillations). The numbers
// are model values, worked in beach-glass.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/beach/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'beach-glass',
  hall: 'beach',
  number: 3,
  title: 'How can a voice break a glass?',
  position: ringOf(ANCHORS['beach-glass']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 10, note: 'Sound: vibrating sources, pitch and frequency, loudness and amplitude. Resonance and damping are A-Level' }],
  sim: 'beach-glass',
  tryIt: 'Tap the glass and listen to its note. Then look for the frequency at which the loudspeaker shakes it the most. Hang a cloth on the rim and look again, and at last turn the sound up until the glass breaks.',
  explain: [
    'A glass that is tapped vibrates by itself, and always at the same frequency. This is its natural frequency. The glass on the bench vibrates 520 times a second, and we hear a note of 520 Hz. Its rim does not stay round: it becomes an oval one way and then the other way.',
    'Sound is a vibration of the air. When it meets the glass it pushes the wall to and fro, and the glass has to vibrate at the frequency of the sound. If that is the natural frequency of the glass, every push comes at the right moment, like the pushes on a swing. Each one adds energy, and the amplitude grows large. This is resonance.',
    'At any other frequency most of the pushes come at the wrong moment, and the rim hardly moves. So the right note counts for more than a loud one. At 520 Hz a sound of 100 dB breaks this glass. At 480 Hz not even 105 dB is enough.',
    'A louder sound has a larger amplitude: the air pushes harder. Glass can only bend a little before it cracks, here 1 mm to each side. With water in it the glass has more mass to move, so it vibrates more slowly and needs a lower note: 455 Hz instead of 520 Hz.',
  ],
  further: [
    'A glass that vibrates by itself is in free oscillation. The sound makes it a forced oscillation, whose frequency is that of the driving force. Its amplitude is largest when the driving frequency is close to the natural frequency. The cloth takes energy out of the glass in every vibration: it damps it. The glass settles at the amplitude at which it loses as much energy in each vibration as the sound gives it. With more damping that amplitude is smaller at every frequency near the peak. The peak is lower and broader, and it moves to a slightly lower frequency. Here the cloth leaves about a third of the height, so that not even 105 dB breaks the glass.',
    'A real wine glass is damped much less than this one. If its ring falls to 1/e of its amplitude in half a second, its peak is only about 0.6 Hz wide, and the peak here is 21 Hz wide. A singer has to hit the note of a real glass almost exactly. A few people with strong, trained voices have done it without a loudspeaker.',
    'Resonance is useful when a radio picks one station out of many, or when the air in a flute sounds one note. It must be avoided where people walk or drive. London’s Millennium Bridge began to sway sideways under the steps of the crowd when it opened in 2000, and it was given dampers before it opened again.',
  ],
  diagram: 'beach-glass.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A singer sings very loudly, but the glass does not break. A quieter note, a little higher, breaks it. Why?',
      options: [
        'High notes always carry more energy than low ones',
        'The second note has the natural frequency of the glass, so the amplitude grows large',
        'The first note was too loud for the glass to follow',
        'The second note changes the natural frequency of the glass',
      ],
      answer: 1,
      feedback: 'This is resonance. When the frequency of the sound is the natural frequency of the glass, every push adds energy and the amplitude grows until the glass cracks. How high a note is does not matter by itself, and a sound does not change the natural frequency of a glass.',
    },
    {
      kind: 'number',
      prompt: 'A tapped glass vibrates 45 times in 0.10 s. What frequency, in Hz, should a singer choose to break it?',
      answer: 450,
      tolerance: 0,
      unit: 'Hz',
      feedback: 'The frequency is the number of vibrations in one second: 45 ÷ 0.10 s = 450 Hz. This is the natural frequency of the glass, at which it resonates.',
    },
  ],
};
