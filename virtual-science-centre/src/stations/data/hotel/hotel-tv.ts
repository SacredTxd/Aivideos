// The television (the Infinity Hotel, station 3): every colour from red, green and blue light.
//
// Mixing coloured light is beyond the syllabus and shown as enrichment; visible light and infrared as parts of the
// electromagnetic spectrum are in it. What the text states, and where it comes from:
// - Additive mixing: red + green = yellow, red + blue = magenta, green + blue = cyan, all three = white. The eye has
//   three kinds of cone cell. Three lamps cannot make quite every colour (the gamut of a screen lies inside the colours
//   that can be seen). Textbook physics of colour.
// - Remote controls: many use an infrared lamp at about 940 nm, sent in pulses. Many phone cameras show it, some have a
//   filter that keeps it out (common to electronics textbooks and makers' data sheets).
// - Still pictures begin to look like movement from about 10 to 12 a second; televisions show 50 or 60 a second.
// - 3840 × 2160 pixels is the usual size of a 4K television, 1920 × 1080 that of full HD.
// The picture in the exhibit has far fewer and larger pixels than a real set, so that the lens can show them.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/hotel/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'hotel-tv',
  hall: 'hotel',
  number: 3,
  title: 'How does a screen show every colour with only three lamps?',
  position: ringOf(ANCHORS['hotel-tv']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 11, note: 'Electromagnetic spectrum: visible light, and infrared in a remote control. Mixing coloured light is beyond the syllabus' }],
  enrichment: true,
  sim: 'hotel-tv',
  tryIt: 'The television is on standby. Press the remote and watch the phone beside the set. Then hold the big lens over the yellow sun to see which lamps are lit. Last, turn the three knobs until the screen matches each colour card.',
  explain: [
    'The picture is made of dots called pixels, and each pixel has three small lamps: red, green and blue. In the yellow sun the lens showed red and green lit and blue off. There is no yellow lamp. From your seat the lamps are too small and too close together to see apart, so their light mixes in your eye. (In many sets the lamps are colour filters with a white light behind them, which does the same job.)',
    'Red and green light make yellow, red and blue make magenta, green and blue make cyan, and all three together make white. Turning a lamp down gives the colours in between: orange was full red with green at 5. It works because your eye has three kinds of cone cell for seeing colour. Three lamps make most of the colours around you, but not every colour that the eye can see. Paint is different. Each paint takes some colours out of the light, so red and green paint mix to a dark, brownish colour.',
    'The lamp in the remote gives out infrared. Like visible light, infrared is part of the electromagnetic spectrum, but its wavelength (about 940 nm here) is longer than that of red light, so your eye cannot see it. Many phone cameras can, although some have a filter that keeps it out. The lamp flashes very quickly in a pattern, and each button has a pattern of its own. Your hand can block infrared. A wall can reflect it, so the remote often works even when you point it at the wall.',
    'A moving picture does not move either. A television shows 50 or 60 still pictures every second. From about 10 to 12 a second, your brain starts to see movement instead of separate pictures.',
  ],
  diagram: 'hotel-tv.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A ripe banana on the screen looks yellow. What does a strong lens show in those pixels?',
      options: ['Only the yellow lamps are lit', 'The red and green lamps are lit', 'The red and blue lamps are lit', 'All three lamps are fully lit'],
      answer: 1,
      feedback: 'A screen has no yellow lamps. Red light and green light together look yellow. Red with blue looks magenta, and all three fully lit look white.',
    },
    {
      kind: 'number',
      prompt: 'A full HD screen has 1920 columns and 1080 rows of pixels. Each pixel has 3 lamps. How many lamps is that, in millions? Give 2 significant figures.',
      answer: 6.2,
      tolerance: 0.05,
      unit: 'million',
      feedback: '1920 × 1080 = 2 073 600 pixels. Each has a red, a green and a blue lamp, so there are 3 × 2 073 600 = 6 220 800 lamps, which is about 6.2 million.',
    },
  ],
};
