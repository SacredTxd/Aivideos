// The distillation set in the water works (station 5 of the Mangrove boardwalk and water works).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/mangrove/layout';
import type { Station } from '../../types';

/**
 * The figures on the bench. The seawater is the same 35 g/dm³ as the salty water on the filter bench. Time is
 * speeded up, and the rise in the seawater's boiling point and the share of vapour lost with the hoses the
 * wrong way round are MODEL VALUES. The bench says so.
 */
export const STILL = {
  /** seawater in the flask at the start, in cm³ */
  volume: 100,
  /** dissolved salt in the seawater, in g/dm³ */
  salt: 35,
  /** the temperature the bench starts at, in °C */
  room: 30,
  /** the boiling point of pure water at atmospheric pressure, in °C */
  boil: 100,
  /** how far 35 g/dm³ of dissolved salt raises the boiling point, in °C (model value) */
  rise: 0.6,
  /** seconds the seawater takes to come to the boil (speeded up) */
  heatSeconds: 4,
  /** cm³ of water boiled away each second (speeded up) */
  rate: 8,
  /** cm³ left in the flask when the bench shuts off the gas */
  cutOut: 20,
  /** the fraction of the vapour that escapes uncondensed with the cooling water the wrong way round (model value) */
  escape: 0.4,
  /** cm³ of distillate needed before it can be tested */
  sample: 5,
  /** cm³ that must distil over with the set put together correctly */
  noted: 10,
} as const;

export const station: Station = {
  id: 'mangrove-still',
  hall: 'mangrove',
  number: 5,
  title: 'The filter let the salt through, so how do you get fresh water from the sea?',
  position: ringOf(ANCHORS['mangrove-still']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: simple distillation as a method of separation and purification' }],
  sim: 'mangrove-still',
  tryIt: 'Goggles on. Slide the thermometer and push the two hoses onto the condenser, then turn the gas tap and watch. Get pure water dripping into the beaker with nothing escaping. Then turn the gas off, dip the salt probe in the distillate and in the flask, and put a drop of each liquid on the warm plate.',
  explain: [
    'Distillation separates a solvent from a solution. When the seawater is heated, the water (the solvent) boils and turns into water vapour. The dissolved salt (the solute) does not vaporise, so it stays behind in the flask. (In a laboratory a few boiling chips are added so that the liquid boils smoothly: they are left out here.)',
    'The vapour passes into the condenser, where the cold water in the jacket cools it. It condenses to liquid water, which drips into the beaker as the distillate. The distillate is pure water: the salt probe read 0 g/dm³ in it and a drop of it left nothing on the warm plate, while a drop of seawater left white crystals of salt.',
    'The thermometer’s bulb sits level with the side arm, so that it measures the temperature of the vapour that goes into the condenser. It read a steady 100 °C, the boiling point of pure water at atmospheric pressure. A fixed boiling point is a test of purity. Dissolved impurities raise the boiling point, which is why the seawater itself boiled a little above 100 °C. The cold water goes into the jacket at its lower end and out at its upper end, so that the jacket stays full of cold water.',
    'The 100 cm³ of seawater held 35 g/dm³ × 0.100 dm³ = 3.5 g of salt. As water boiled away, the same 3.5 g was left in less water: in 50 cm³ the concentration is 3.5 g ÷ 0.050 dm³ = 70 g/dm³. A flask is never boiled dry, because it can crack. Distilling uses a great deal of energy, so it is a costly way to make drinking water. (Enrichment: Singapore’s desalination plants push seawater through membranes instead, by reverse osmosis. Time on this bench is speeded up, and the boiling temperatures of the seawater are model values.)',
  ],
  diagram: 'mangrove-still.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A flask holds 200 cm³ of seawater that contains 35 g/dm³ of dissolved salt. All the water is distilled off. What mass of salt is left behind?',
      answer: 7,
      tolerance: 0.05,
      unit: 'g',
      feedback: 'Mass of salt = concentration × volume. 200 cm³ = 0.200 dm³, so the mass is 35 g/dm³ × 0.200 dm³ = 7.0 g. The salt does not vaporise, so all of it is left behind as the residue.',
    },
    {
      kind: 'mcq',
      prompt: 'In simple distillation, where should the cold water enter the jacket of the condenser, and why?',
      options: [
        'At the lower end, so that the jacket stays full of cold water and all the vapour condenses',
        'At the upper end, so that the water can run down through the jacket by itself',
        'At the upper end, so that the cold water meets the hottest vapour first',
        'At either end: the direction of the water makes no difference',
      ],
      answer: 0,
      feedback: 'Water that enters at the lower end has to fill the whole jacket before it can leave at the upper end, so the inner tube is surrounded by cold water all the way along and all the vapour condenses. Water put in at the upper end runs straight down and out, the jacket only part fills, and some vapour escapes uncondensed.',
    },
  ],
};
