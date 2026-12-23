// The osmosis bench among the prop roots (station 3 of the Mangrove boardwalk and water works).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/mangrove/layout';
import type { Station } from '../../types';

/**
 * The figures on the bench. They are MODEL VALUES of the size a school experiment gives, chosen so that the
 * sums are easy: a strip of 100 mm and 10.0 g. The bench says so. The soak is speeded up, and the bench says
 * that too.
 */
export const OSMOSIS = {
  /** a fresh potato strip: its length in mm and its mass in g */
  length: 100,
  mass: 10,
  /** how long a strip is left in its liquid, and the seconds that takes at the bench */
  soakMinutes: 40,
  soakSeconds: 6,
  /** the change of each strip by the end of the soak, as a fraction of what it was at the start */
  change: {
    water: { length: 0.04, mass: 0.08 },
    equal: { length: 0, mass: 0 },
    sea: { length: -0.08, mass: -0.16 },
  },
} as const;

export const station: Station = {
  id: 'mangrove-roots',
  hall: 'mangrove',
  number: 3,
  title: 'Why does salty water kill most plants?',
  position: ringOf(ANCHORS['mangrove-roots']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 2, note: 'Movement of substances: osmosis and its effects on plant cells' }],
  sim: 'mangrove-roots',
  tryIt: 'Lower a potato strip into each beaker with the tongs. When the soak is over, lift each strip onto the balance and the ruler. Then turn the arrow above each beaker to show which way the water molecules moved, overall.',
  explain: [
    'Osmosis is the net movement of water molecules from a region of higher water potential to a region of lower water potential, through a partially permeable membrane. The cell membrane of a potato cell is partially permeable.',
    'Distilled water has a higher water potential than the cell sap, so water molecules enter the cells by osmosis. The vacuole swells and pushes the cytoplasm against the cell wall. The cells become turgid, and the strip is longer, heavier and firm. The cell wall stops the cells from bursting.',
    'Seawater has a lower water potential than the cell sap, so water molecules leave the cells by osmosis. The vacuole and the cytoplasm shrink and the cell membrane pulls away from the cell wall. This is plasmolysis. The strip is shorter, lighter and limp (flaccid). In salty water the root cells of most plants lose water in this way instead of taking it in, so the plant wilts and may die.',
    'In a solution with the same water potential as the cell sap there is no net movement of water molecules, so the strip does not change. The lengths and masses on this bench are model values, and the 40 minutes of soaking pass in a few seconds. Enrichment, beyond the syllabus: mangrove trees live with their roots in salty water. Their roots keep out most of the salt as they take in water, and some kinds pass out salt through their leaves.',
  ],
  diagram: 'mangrove-roots.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A potato strip left in seawater becomes shorter, lighter and limp. Which statement explains this?',
      options: [
        'Seawater has a lower water potential than the cell sap, so there is a net movement of water molecules out of the cells by osmosis',
        'Seawater has a higher water potential than the cell sap, so there is a net movement of water molecules into the cells by osmosis',
        'Salt moves into the cells by osmosis and pushes the water out',
        'The cell walls dissolve in seawater, so the cell contents leak out',
      ],
      answer: 0,
      feedback: 'Osmosis is the net movement of water molecules from a region of higher water potential to a region of lower water potential, through a partially permeable membrane. The cell sap has the higher water potential here, so water molecules leave the cells. The cells are plasmolysed and the strip is shorter, lighter and limp. Osmosis is the movement of water molecules, not of salt.',
    },
    {
      kind: 'number',
      prompt: 'A potato strip has a mass of 10.0 g. After 40 minutes in distilled water its mass is 10.8 g. What is the percentage change in its mass?',
      answer: 8,
      tolerance: 0.1,
      unit: '%',
      feedback: 'Percentage change = change in mass ÷ mass at the start × 100% = (10.8 g − 10.0 g) ÷ 10.0 g × 100% = 8%. The mass increased because water molecules entered the cells by osmosis.',
    },
  ],
};
