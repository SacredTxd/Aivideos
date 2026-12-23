// The sound scope, in the sound gallery of the Light and sound hall. This station is not in the build
// brief's tables: the hall was added when the owner asked for more halls. The science is sound (Physics
// topic 10: vibrating sources, longitudinal waves, loudness and amplitude, pitch and frequency, the range of
// hearing) and is waiting for the owner's check. The numbers of the string and the screen are in the model
// (src/stations/sims/light/light-sound-scope.model.ts): the string sounds 250 Hz at 0.80 m, and the screen
// shows 1.0 ms for each division across.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-sound-scope',
  hall: 'light',
  number: 6,
  title: 'What does a note look like on an oscilloscope?',
  position: ringOf(ANCHORS['light-sound-scope']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 10, note: 'Sound: vibrating sources, longitudinal waves, loudness and amplitude, pitch and frequency' }],
  sim: 'light-sound-scope',
  tryIt: 'Pull the string up and let go: you hear its note, and the oscilloscope draws it. Pluck softly, then hard. Slide the marker to the end of one complete wave and press the brass button to note the period. Slide the bridge to shorten the string and measure again. Then match the dashed mystery trace.',
  explain: [
    'Sound is produced by vibrating sources. The plucked string vibrated and made the air next to it vibrate, and the vibration travelled through the air to the microphone and to your ears. Sound is a longitudinal wave: the air particles vibrate to and fro along the direction in which the wave travels, making compressions and rarefactions. It needs a medium, so it cannot travel through a vacuum. In air its speed is about 330 m/s, and it changes with the temperature.',
    'The microphone turned the sound into an electrical signal, and the oscilloscope drew that signal against time. The trace is like a displacement–time graph: it shows how the vibration at the microphone changes as time goes by. It looks like a transverse wave, but it is a graph, not a picture of the wave. Sound is longitudinal.',
    'A bigger pull gave the string a larger amplitude. The note was louder and the trace was taller, but each wave was just as wide: loudness depends on amplitude. A shorter string vibrated at a higher frequency. The note had a higher pitch and more waves fitted on the screen: pitch depends on frequency. The period T is the time of one complete wave, and f = 1 ÷ T. At 0.80 m one wave took 4.0 divisions, 4.0 ms, so f = 1 ÷ 0.0040 s = 250 Hz. At 0.40 m it took 2.0 ms, so f = 1 ÷ 0.0020 s = 500 Hz. On this string, at the same tension, halving the length doubled the frequency. The mystery note had a period of 2.5 ms, so f = 1 ÷ 0.0025 s = 400 Hz, which this string gives at 0.50 m.',
    'A person can hear frequencies from about 20 Hz to 20 000 Hz. Sound with a frequency above 20 000 Hz is called ultrasound. This bench is a model: the tone you hear and the trace are those of a pure note (a real plucked string adds overtones, so its trace is less smooth), the string is drawn moving far more slowly than it really does, and a pull of 12 cm is more than a real string of this length would take.',
  ],
  diagram: 'light-sound-scope.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'On the same screen, with 1.0 ms for each division, one complete wave of another note takes 5.0 divisions. Calculate the frequency of the note. (f = 1 ÷ T)',
      answer: 200,
      tolerance: 1,
      unit: 'Hz',
      feedback: 'One complete wave takes 5.0 divisions × 1.0 ms = 5.0 ms, so the period T = 0.0050 s. The frequency f = 1 ÷ T = 1 ÷ 0.0050 s = 200 Hz. Change milliseconds to seconds before dividing.',
    },
    {
      kind: 'mcq',
      prompt: 'Which change makes the note of the string higher in pitch without making it louder?',
      options: [
        'Slide the bridge to make the vibrating length shorter, and pull the string just as far as before',
        'Keep the length the same, and pull the string further before letting go',
        'Slide the bridge to make the vibrating length longer, and pull the string further',
        'Keep the length and the pull the same, and move the microphone closer to the string',
      ],
      answer: 0,
      feedback: 'Pitch depends on frequency, and a shorter string vibrates at a higher frequency. Loudness depends on amplitude, and the same pull gives the same amplitude. Pulling further only makes the amplitude larger, so the note is louder at the same pitch. A longer string gives a lower pitch. Moving the microphone changes the height of the trace, not the note the string makes.',
    },
  ],
};
