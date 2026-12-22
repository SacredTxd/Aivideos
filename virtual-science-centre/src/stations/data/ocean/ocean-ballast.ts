// Ballast tanks, in the submarine's cabin (hall 3, station 3 of the build brief). The wording follows the brief.
// The brief names two forces, the weight and (as enrichment) the upthrust. The model also has the resistance
// of the water, which is what brings a moving submarine to rest once the two are balanced. The figures are for
// a small research submarine, chosen so that the water in the tanks changes the weight enough to see.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const BALLAST = {
  /** gravitational field strength, in N/kg */
  g: 10,
  /** density of seawater, in kg/m³ */
  density: 1025,
  /** volume of seawater the submarine pushes aside when it is fully under water, in m³ */
  volume: 4,
  /** mass of the submarine with its ballast tanks empty, in kg */
  emptyMass: 3100,
  /** mass of seawater the ballast tanks hold when full, in kg */
  tankMass: 2000,
  /** resistance of the water, in newtons for each metre per second */
  resistance: 4000,
  /** depth of the practice dive, in metres */
  floor: 50,
  /** the student must get below this depth to have sunk */
  sinkDepth: 5,
  /** the marked depths to hover between, in metres, for how long, and how slowly (m/s) */
  band: [28, 34],
  hoverSeconds: 3,
  hoverSpeed: 0.2,
  /** the buttons let in or blow out this much seawater, in kg */
  step: 250,
  smallStep: 50,
  /** one full turn of the flood valve wheel lets in this much seawater, in kg */
  perTurn: 500,
  /** the blow lever, pulled right down, blows out this much seawater each second, in kg */
  blowRate: 400,
  /** the tanks fill and empty in clicks of this much seawater, in kg */
  click: 25,
} as const;

export const station: Station = {
  id: 'ocean-ballast',
  hall: 'ocean',
  number: 3,
  title: 'How does the submarine sink, hover and rise?',
  position: ringOf(ANCHORS['ocean-ballast']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: balanced and unbalanced forces' }],
  enrichment: true,
  sim: 'ocean-ballast',
  tryIt: 'Turn the flood valve wheel to let seawater into the ballast tanks, and pull the blow lever to push it out with compressed air. Sink, hover between the two green lines for 3 seconds, then rise to the surface.',
  explain: [
    'Two forces act on a submarine at rest under water: its weight, which acts downwards, and the upward force of the water on it. Letting water into the ballast tanks increases the weight.',
    'When the weight is greater than the upward force, the forces are unbalanced. The resultant force is downwards, so the submarine starts to sink. As it moves, the water resists its motion. The resistance grows with the speed until the forces are balanced again, and the submarine then sinks at a steady speed.',
    'Blowing water out of the tanks with compressed air reduces the weight. When the weight is less than the upward force, the resultant force is upwards, so the submarine rises.',
    'When the weight equals the upward force, these two forces are balanced. If the submarine is still moving, the resistance of the water slows it until it is at rest. The resultant force is then zero, and it hovers. The upward force of the water is called upthrust.',
  ],
  diagram: 'ocean-ballast.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'The submarine is hovering. The pilot lets a little more water into the ballast tanks. What happens, and why?',
      options: [
        'It sinks, because its weight is now greater than the upward force of the water',
        'It rises, because the extra water pushes it up',
        'It stays where it is, because the forces are still balanced',
        'It sinks, because the upward force of the water falls to zero',
      ],
      answer: 0,
      feedback: 'More water in the tanks means more weight. The upward force of the water has not changed, so the forces are no longer balanced: the resultant force is downwards and the submarine sinks.',
    },
    {
      kind: 'number',
      prompt: 'The upward force of the water on a small research submarine is 41 kN. With its ballast tanks empty the submarine weighs 31 kN. What weight of water must it take in to hover, in kN?',
      answer: 10,
      tolerance: 0.5,
      unit: 'kN',
      feedback: 'To hover, the forces must be balanced, so the weight must equal the upward force of 41 kN. The submarine needs 41 kN − 31 kN = 10 kN more weight. That is 1000 kg of seawater, since weight = mass × g = 1000 kg × 10 N/kg = 10 000 N.',
    },
  ],
};
