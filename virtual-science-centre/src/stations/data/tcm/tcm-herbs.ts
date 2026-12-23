// Chinese herbs (the Chinese medicine hall, station 3): weigh, boil and strain an everyday tea.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/tcm/layout';
import type { Station } from '../../types';

/** The figures behind the herb counter. The simulation's model and the exhibit both read them from here. */
export const HERBS = {
  /** the steelyard: how far from the cord the pan hangs, in cm; the mass of the brass weight, in g */
  panArm: 5.0,
  weight: 20,
  /** the weight rests in notches this far apart along the beam, out to the last mark, in cm */
  notch: 0.5,
  maxArm: 5.0,
  /** what the recipe slip asks for */
  slip: [
    { id: 'flowers', name: 'chrysanthemum flowers', short: 'flowers', zh: '菊花', grams: 6 },
    { id: 'berries', name: 'wolfberries', short: 'wolfberries', zh: '枸杞', grams: 12 },
  ],
  /** the herbs in one pinch, in g (one pinch is balanced by one notch), and how many pinches the pan holds */
  pinch: 2,
  maxPinches: 8,
  /** water poured into the pot, in kg, its temperature then, and its boiling point, in °C */
  water: 0.5,
  start: 30,
  boil: 100,
  /** specific heat capacity of water, in J/(kg °C), as at the ocean-warming station */
  cWater: 4200,
  /** specific latent heat of vaporisation of water, in J/kg */
  latent: 2.26e6,
  /** energy the charcoal gives the water each second, in W: left alone, and fanned as hard as it will go */
  gentle: 140,
  fierce: 1400,
  /** how many times faster than life the clock runs while the water heats and boils, and while it simmers */
  fast: 10,
  faster: 120,
  /** minutes of gentle simmering */
  simmer: 30,
  /** energy given to the boiling water by hard fanning before the plateau counts as found, in J */
  proof: 40000,
} as const;

export const station: Station = {
  id: 'tcm-herbs',
  hall: 'tcm',
  number: 3,
  title: 'How does a pinch of dried flowers become a bowl of herbal tea?',
  position: ringOf(ANCHORS['tcm-herbs']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 4, note: 'Turning effects of forces: principle of moments' },
    { subject: 'Physics', code: 'K323', topic: 9, note: 'Thermal properties of matter: boiling at a constant temperature, specific heat capacity and latent heat of vaporisation' },
    { subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: use of a suitable solvent, and filtration, as methods of separation' },
  ],
  sim: 'tcm-herbs',
  tryIt: 'Fill the slip for an everyday tea: 6 g of chrysanthemum flowers and 12 g of wolfberries. Slide the brass weight to the right mark and add pinches until the beam is level. Then boil the herbs in the clay pot, fanning the charcoal, and strain the tea.',
  explain: [
    'The beam turns about its cord (the pivot) and is made so that it balances its own empty pan. After that it is level when the anticlockwise moment of the herbs equals the clockwise moment of the brass weight. For 6 g of flowers: 0.060 N × 5.0 cm = 0.30 N cm, and 0.20 N × 1.5 cm = 0.30 N cm. Weight is mass × g on both sides, so g cancels and you can use the masses: d = 6 × 5.0 ÷ 20 = 1.5 cm. For 12 g, twice the mass, d = 3.0 cm. One small weight can weigh many different masses, because its moment depends on where it hangs.',
    'Heating 0.50 kg of water from 30 °C to 100 °C took E = mcΔθ = 0.50 kg × 4200 J/(kg °C) × 70 °C = 147 000 J. Then the water boiled, and however hard you fanned it stayed at 100 °C. The energy was now used to overcome the forces of attraction between the water particles and separate them, turning liquid into gas. This energy is the latent heat of vaporisation. The specific latent heat of vaporisation of water is about 2 260 000 J/kg. A fiercer fire gives more steam each second, not hotter water. (Energy that warms the pot, the herbs and the air is left out here.)',
    'Water is the solvent. It dissolves some of the substances in the herbs, and faster when it is hot, so the solution takes on their colour. In the strainer the pieces stay behind as the residue, and the coloured solution runs through as the filtrate. Hong Kong\'s Chinese Medicine Regulatory Office advises a ceramic or clay pot, not an iron or copper one: a strong fire until the water boils, then a gentle one, commonly for 30 to 45 minutes.',
    'Hotter is not always better. In about 340 CE Ge Hong (葛洪) wrote of soaking a handful of qinghao (青蒿) in water, wringing out the juice and drinking it all. He did not say to boil it. In 1971 Tu Youyou (屠呦呦) and her team realised that heating might destroy the active ingredient, so they changed their solvent from ethanol, which boils at 78 °C, to ether, which boils at 35 °C. Their sample 191 worked completely against malaria parasites in mice and monkeys. Artemisinin medicines are now used against malaria around the world, and she shared the 2015 Nobel Prize in Physiology or Medicine. Herbs are medicines too: they can have side effects and act on other medicines, so take them only as a registered practitioner or a doctor advises.',
  ],
  diagram: 'tcm-herbs.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A pan hangs 5.0 cm from the cord of a steelyard and holds 8 g of herbs. How far from the cord must the 20 g weight hang to balance it? The beam already balances the empty pan.',
      answer: 2.0,
      tolerance: 0.05,
      unit: 'cm',
      feedback: 'The beam is level when the two moments are equal: 8 g × 5.0 cm = 20 g × d, so d = 40 ÷ 20 = 2.0 cm. (Weight is mass × g on both sides, so g cancels and the masses can be compared directly.)',
    },
    {
      kind: 'mcq',
      prompt: 'The water in the pot is boiling at 100 °C. You fan the charcoal harder. What happens to the temperature of the water, and why?',
      options: [
        'It stays at 100 °C, because the extra energy turns water into steam faster',
        'It rises above 100 °C, because more energy is transferred each second',
        'It stays at 100 °C, because no more energy can get into boiling water',
        'It falls, because the steam carries the fire\'s energy away',
      ],
      answer: 0,
      feedback: 'Energy still goes into the water, and more of it each second. While the water boils, that energy separates its particles and changes the liquid into gas. This is latent heat: the temperature stays at 100 °C and more steam forms each second.',
    },
  ],
};
