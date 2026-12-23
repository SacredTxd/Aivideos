// Chinese medicine hall, station 6: the moxa bench, out in the court because of the smoke.
//
// Where the facts come from (looked up in December 2026):
// - Making a stick: 24 g of moxa floss on mulberry paper 26 cm by 20 cm, rolled tight to 1.5 cm across and glued. The
//   recipe of the Chinese textbook of acupuncture and moxibustion techniques, as quoted on Baidu Baike (艾条灸法).
// - The floss is the leaf's hairs, left when the leaves are pounded and sieved again and again: Hong Kong Chinese
//   Materia Medica Standards, Artemisiae Argyi Folium; PMC12425882. Graded by mass of leaf to mass of floss (10:1 and
//   finer), a trade grade without an official standard; stored leaves lose volatile oils: PMC7904358.
// - Li Shizhen's Compendium of Materia Medica (printed 1596) asks for old leaves, made soft and fine.
// - Skin temperature: at 3 cm about 46 to 48 °C, at 4 cm about 40 to 45 °C, and 2 cm could not be borne; the study
//   advises 3 to 4 cm (PubMed 22997790). Textbooks and guides give 2 to 3 cm for mild moxibustion.
// - Harm: skin is damaged once its living layer is above about 44 °C, the faster the hotter (Moritz and Henriques 1947).
// - Heat reaches the skin mainly by infrared radiation: PMC9225914; PMC5045997; PMC7071799.
// - Breech babies: Cochrane review CD003928.pub4 (2023), 13 trials with 2181 women; for the position at birth, 7 trials
//   with 1152 women, risk ratio 0.87, moderate certainty.
// - Harm and smoke: burns are the most often reported injury (PMC4058265); fine particles and carbon monoxide, and
//   ventilation (PMC4924069; PubMed 26516134).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/tcm/layout';
import type { Station } from '../../types';

/** The model's numbers. Masses in g, distances in cm, temperatures in °C. */
export const MOXA = {
  /** the leaves at the start, and what is left in the sieve after each round of pounding and sieving */
  leaves: 240,
  left: [240, 96, 48, 24],
  /** strokes of the pestle, and shakes of the sieve, in each round */
  strokes: 3,
  shakes: 4,
  /** skin that nothing warms; the rise at 1 cm and how fast it falls off, fitted to the measured temperatures at 3 cm and 4 cm */
  skin: 33,
  rise: 52,
  power: 1.2,
  /** what is left of the rise with the foil in the way */
  foil: 0.08,
  /** seconds for most of a change on the patch: speeded up, on real skin it takes a minute or more */
  settle: 0.9,
  near: 2,
  far: 10,
  start: 10,
  /** pleasantly warm, and not yet harmful */
  warm: [40, 44],
  /** readings to take, and how far apart they must be */
  readings: 3,
  apart: 1,
} as const;

export const station: Station = {
  id: 'tcm-moxibustion',
  hall: 'tcm',
  number: 6,
  title: 'What is moxibustion, and how do you make a moxa stick?',
  position: ringOf(ANCHORS['tcm-moxibustion']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 8, note: 'Thermal processes: conduction, convection and radiation' },
    { subject: 'Chemistry', code: 'K324', topic: 12, note: 'Maintaining air quality: carbon monoxide from incomplete combustion' },
  ],
  sim: 'tcm-moxibustion',
  tryIt:
    'Make a stick by hand: pound the dried mugwort leaves, sieve out the dust until 240 g of leaf has become 24 g of floss, then spread, roll and glue it. Light it and find the distance that keeps the model skin between 40 and 44 °C. Last, slide the foil in and see what stops.',
  explain: [
    'Moxibustion 艾灸 warms the skin with smouldering mugwort. Pounding breaks the green parts of the leaf into dust, which falls through the sieve. The long soft hairs stay behind as moxa floss 艾绒. Here 240 g of leaves gave 24 g of floss, and 240 ÷ 24 = 10, so the grade is 10:1. Old books ask for leaves that have been stored for years. Tests show that stored leaves lose some of their strong-smelling oils.',
    'The glowing tip sends out infrared radiation in all directions, and this carries most of the energy to the skin. The hot air above the tip rises, as the smoke shows, so convection carries energy up and away from the skin. Air is also a poor conductor. When the shiny foil reflected the infrared radiation, the skin cooled at once. Closer is much hotter: 37.3 °C at 8 cm, 42.9 °C at 4 cm and 55.6 °C at 2 cm. Above about 44 °C skin is slowly harmed.',
    'Chinese medicine uses moxibustion “to warm” certain points, for pains that feel worse in the cold. Textbooks hold the stick 2 to 3 cm away, but one study that measured the skin advises 3 to 4 cm. The best-tested use is for babies lying bottom-first before birth. A review in 2023 found that, together with the usual care, it probably helps some of them to turn. For most other uses the evidence is not certain.',
    'Smouldering is incomplete combustion. The smoke holds fine particles and carbon monoxide, a poisonous gas, so a clinic needs good airing. Burns are the injury reported most often. Only trained people should do this, so never try it at home. (The temperatures are model values based on the measurements at 3 and 4 cm, the masses in each round are made up, and time runs fast.)',
  ],
  diagram: 'tcm-moxibustion.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A finer floss has the grade 15:1, which means 15 g of leaves for each gram of floss. What mass of leaves is needed for a stick with 24 g of this floss?',
      answer: 360,
      tolerance: 0,
      unit: 'g',
      feedback: 'Each gram of floss takes 15 g of leaves, so 24 g takes 24 × 15 = 360 g. That is 120 g more than for the 10:1 floss on the bench, because more of the leaf is sieved away as dust.',
    },
    {
      kind: 'mcq',
      prompt: 'The glowing tip is held 4 cm above the skin without touching it. How does most of the energy reach the skin?',
      options: ['By infrared radiation from the tip', 'By convection, as the hot air from the tip sinks', 'By conduction through the air, which conducts heat well', 'By conduction down the paper of the stick'],
      answer: 0,
      feedback: 'Infrared radiation travels straight from the tip to the skin and needs no material in between. Hot air is less dense than cool air, so it rises away from the skin. Air is a poor conductor, and the stick does not touch the skin.',
    },
  ],
};
