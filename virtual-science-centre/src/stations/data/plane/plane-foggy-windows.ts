// Aviation hangar, station 2: why the window does not fog up. Wording follows row 2 of the build brief's
// table for the hangar (section 5).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/plane/layout';
import type { Station } from '../../types';

export const FOGGY = {
  /** temperature of the cabin, and of the pane before it is chilled, in degrees Celsius */
  cabin: 22,
  /** the outside air at cruising height, in degrees Celsius: as cold as the chiller goes */
  coldest: -50,
  /** dew point of the moist air trapped in the gap, in degrees Celsius: mist forms on a pane colder than this */
  dewPoint: 10,
  /** how fast the buttons chill and warm the pane, in degrees each second */
  rate: 12,
  /** the first find: this fraction of the trapped water vapour has condensed on the pane */
  goalMist: 0.5,
  /** the second find: the mist has thinned to this fraction, with the hole open and the pane still below the dew point */
  goalClear: 0.04,
} as const;

export const station: Station = {
  id: 'plane-foggy-windows',
  hall: 'plane',
  number: 2,
  title: 'Why does the hole stop the window fogging up?',
  position: ringOf(ANCHORS['plane-foggy-windows']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 9, note: 'Change of state: condensation' },
    { subject: 'Chemistry', code: 'K324', topic: 2, note: 'The particulate nature of matter' },
  ],
  sim: 'plane-foggy-windows',
  tryIt: 'Turn the blue valve to chill the outer pane and find the temperature at which mist starts to form. Then find a way to clear the mist while the pane is still cold.',
  explain: [
    'Outside air at cruising height is about −50 °C, so the outer pane of the window is very cold.',
    'Air holds some water vapour: water particles moving freely among the particles of the air. If moist air were trapped between the panes, the water particles that touch the cold pane would lose energy to it, slow down and come together as liquid. This change of state from gas to liquid is condensation, and the tiny droplets mist the window up. On a pane as cold as −50 °C they would then freeze into frost.',
    'The bleed hole lets the air in the gap exchange with the air of the cabin. Moist air is not trapped next to the cold pane, so the gap stays dry and the window stays clear.',
    'In the exhibit the mist began once the pane was colder than about 10 °C, and it grew thicker as the pane got colder. When you pulled the stopper out, the water left the pane and was carried away through the hole, and the window cleared even though the pane was still cold.',
  ],
  diagram: 'plane-foggy-windows.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Which change of state mists up the cold outer pane when moist air is trapped in the gap?',
      options: ['Evaporation: liquid water turns into water vapour', 'Melting: ice turns into liquid water', 'Condensation: water vapour turns into liquid water', 'Boiling: liquid water turns into steam'],
      answer: 2,
      feedback: 'Water particles in the trapped air lose energy when they meet the cold pane. They slow down and come together as droplets of liquid water: a gas has turned into a liquid, which is condensation.',
    },
    {
      kind: 'mcq',
      prompt: 'The outer pane is still at −50 °C, yet the window stays clear while the bleed hole is open. Why?',
      options: [
        'Warm air comes through the hole and heats the outer pane above 10 °C',
        'The air in the gap is exchanged with cabin air, so moist air is not trapped next to the cold pane',
        'The hole lets the cold out of the gap',
        'Water particles are too big to stay in a gap that has a hole in it',
      ],
      answer: 1,
      feedback: 'The hole does not warm the pane. It lets the air in the gap exchange with the air of the cabin, so moisture is carried away instead of staying trapped, and there is too little water vapour next to the pane to mist it.',
    },
  ],
};
