// Launch pad, station 5: Heat shield. Wording follows section 6 of the build brief. The brief gives no numbers
// for this station: the figures below are typical textbook values, worked in rocket-heat-shield.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/rocket/layout';
import type { Station } from '../../types';

export const SHIELD = {
  /** the hot block that is pushed against a tile: a heavy block the burner keeps at this temperature, in °C */
  hot: 600,
  /** the cabin wall before a test: the temperature of the air round it, in °C */
  start: 30,
  /** how long each test lasts, in seconds */
  seconds: 15,
  /** every tile is the same size: a square with this side and this thickness, in metres */
  tile: { side: 0.2, thickness: 0.05 },
  /** the cabin wall behind the tile: an aluminium plate. Mass in kg, specific heat capacity in J/(kg °C) */
  wall: { mass: 0.4, specificHeatCapacity: 900 },
  /** how many different tiles must be tested before one is chosen */
  need: 3,
  /**
   * The tiles. `k` is the thermal conductivity in W/(m °C): typical values, rounded. The ceramic fibre tile is
   * the kind of very light silica tile used on spacecraft, which is mostly trapped air.
   */
  materials: [
    { id: 'copper', name: 'Copper', k: 400 },
    { id: 'steel', name: 'Steel', k: 50 },
    { id: 'glass', name: 'Glass', k: 1 },
    { id: 'ceramic', name: 'Ceramic fibre tile', k: 0.05 },
  ],
} as const;

export const station: Station = {
  id: 'rocket-heat-shield',
  hall: 'rocket',
  number: 5,
  title: 'How does the capsule survive re-entry?',
  position: ringOf(ANCHORS['rocket-heat-shield']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 8, note: 'Thermal processes: conduction' }],
  sim: 'rocket-heat-shield',
  tryIt: 'Lift a tile from the rack into the slot and push the hot block against it. Watch the cabin wall thermometer for 15 seconds. Test at least three tiles, then fit the best one to the capsule.',
  explain: [
    'When a capsule comes back into the atmosphere, its outside is heated to very high temperatures, well over 1000 °C. The crew sit only a short distance behind that hot surface.',
    'Energy is transferred through a solid from its hotter side to its cooler side by conduction: the particles vibrate and pass energy on to their neighbours. Metals also have free electrons that transfer energy quickly, so copper and steel are good thermal conductors. Behind them the cabin wall heated up quickly.',
    'The ceramic fibre tile is a poor thermal conductor. With one face held at 600 °C, the cabin wall behind it warmed by only about 1 °C in 15 seconds, because very little energy reached it by conduction. (The readings come from a simple model that leaves out the energy needed to warm the tile itself. A real tile this thick would respond more slowly, but the order of the materials would be the same.)',
    'That is how the capsule survives. Its heat shield is a poor thermal conductor, so little energy reaches the cabin by conduction during the few minutes of re-entry. (Enrichment: many heat shields also char and slowly burn away, and the material that is lost carries energy away with it.)',
  ],
  diagram: 'rocket-heat-shield.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'The outside of a capsule reaches very high temperatures during re-entry. Why does the cabin stay cool enough for the crew?',
      options: [
        'The heat shield is a good thermal conductor, so it carries the energy away from the capsule',
        'The heat shield is a poor thermal conductor, so little energy reaches the cabin by conduction',
        'The heat shield is cold, and it passes its coldness into the cabin',
        'Conduction cannot take place in a solid, only in a gas',
      ],
      answer: 1,
      feedback: 'Energy is transferred from the hot outside towards the cooler cabin by conduction. A poor thermal conductor lets this happen only very slowly, so little energy reaches the cabin in the few minutes of re-entry. A good conductor would let the energy straight through, as the copper tile did.',
    },
    {
      kind: 'mcq',
      prompt: 'In the test, the wall behind the copper tile reached 600 °C within seconds, while the wall behind the ceramic fibre tile hardly warmed. Why is copper a much better thermal conductor?',
      options: [
        'Copper has free electrons that move through the metal and transfer energy quickly, as well as vibrating particles',
        'Copper is denser, so it has more heat stored in it to begin with',
        'The particles in copper are further apart, so energy passes between them more easily',
        'Copper is shiny, so it reflects the energy through to the other side',
      ],
      answer: 0,
      feedback: 'In every solid, vibrating particles pass energy on to their neighbours. A metal such as copper also has free electrons, which move through the metal and transfer energy much more quickly. The ceramic fibre tile has no free electrons and is mostly tiny pockets of trapped air, so it is a very poor conductor.',
    },
  ],
};
