// Fractional distillation of crude oil, at the fractionating column in the Chemistry works' yard (station 2).
// The student heats the crude oil in the furnace, rides up the column opening the draw-off taps to fill sample
// flasks, carries each flask to its use, and then says where one more fraction comes off.
//
// The boiling ranges, chain lengths and temperatures are typical values: they differ from one crude oil and one
// refinery to another, and the station says so.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export interface Fraction {
  name: string;
  /** another name for it */
  also?: string;
  use: string;
  /** typical boiling range in °C: null where the range has no end on that side */
  low: number | null;
  high: number | null;
  /** typical number of carbon atoms in its molecules */
  carbons: string;
  /** typical temperature of the column where it is drawn off, in °C */
  tray: number;
  /** what the sample looks like */
  look: string;
  colour: number;
  /** seconds the sample flask takes to fill at the exhibit: a way of showing how runny it is, not a measurement */
  seconds: number;
}

/** The fractions from the top of the column to the bottom, with their uses. */
export const FRACTIONS: readonly Fraction[] = [
  { name: 'petroleum gas', use: 'fuel for cooking', low: null, high: 40, carbons: '1 to 4', tray: 30, look: 'a colourless gas', colour: 0xe6f1f4, seconds: 1.2 },
  { name: 'petrol', use: 'fuel for cars', low: 40, high: 75, carbons: '5 to 10', tray: 40, look: 'pale yellow and very runny', colour: 0xf3e9a6, seconds: 1.5 },
  { name: 'naphtha', use: 'feedstock for the chemical industry', low: 75, high: 150, carbons: '7 to 14', tray: 75, look: 'yellow and runny', colour: 0xe8cf6a, seconds: 2 },
  { name: 'kerosene', also: 'paraffin', use: 'fuel for aircraft engines', low: 150, high: 240, carbons: '11 to 16', tray: 150, look: 'golden and runny', colour: 0xd9a441, seconds: 2.6 },
  { name: 'diesel', use: 'fuel for diesel engines, such as buses and lorries', low: 240, high: 350, carbons: '16 to 20', tray: 240, look: 'brown and a little thicker', colour: 0xa86a2a, seconds: 3.5 },
  { name: 'lubricating oil', use: 'lubricants, waxes and polishes', low: 350, high: 400, carbons: '20 to 35', tray: 350, look: 'dark brown and thick', colour: 0x5a3a1c, seconds: 5.5 },
  { name: 'bitumen', use: 'road surfaces', low: 400, high: null, carbons: 'more than 35', tray: 400, look: 'black, thick and sticky', colour: 0x15110e, seconds: 9 },
];

/** A fraction's boiling range in words. */
export function boils(f: Fraction): string {
  if (f.low === null) return `below ${f.high} °C`;
  if (f.high === null) return `above ${f.low} °C`;
  return `${f.low} to ${f.high} °C`;
}

/** The column at work: the furnace heats the crude oil to about this, in °C, and the air round it is at about `room`. */
export const COLUMN_RUN = { furnace: 400, room: 25 } as const;
/** how many flasks the student must fill and match */
export const NEED = 4;
/** The board of uses: tile `t` shows the use of fraction USE_ORDER[t]. */
export const USE_ORDER: readonly number[] = [4, 0, 6, 2, 5, 1, 3];

export const station: Station = {
  id: 'chem-fractions',
  hall: 'chem',
  number: 2,
  title: 'Why does petrol come out higher up the tower than bitumen?',
  position: ringOf(ANCHORS['chem-fractions']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 11, note: 'Organic chemistry: petroleum as a mixture of hydrocarbons, its fractional distillation and the uses of the fractions' },
    { subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: separating a mixture of liquids by fractional distillation' },
  ],
  sim: 'chem-fractions',
  tryIt: 'Turn the fuel valve wheel to heat the crude oil, and watch the thermometer strip up the column. Ride up the column, open the draw-off taps and fill at least four sample flasks. Carry each flask to its use on the board, then say where one more fraction comes off.',
  explain: [
    'Petroleum (crude oil) is a mixture of hydrocarbons. Fractional distillation separates it into fractions, each a mixture of hydrocarbons with boiling points in a certain range.',
    'The crude oil is heated in a furnace until most of it boils, and the vapour enters the fractionating column. The column is hottest at the bottom and coolest at the top. As the vapour rises it cools, and each fraction condenses where the temperature falls below its boiling point.',
    'Fractions with lower boiling points have smaller molecules and are collected higher up the column: petroleum gas leaves the top, then come petrol, naphtha, kerosene (paraffin), diesel and lubricating oil. Bitumen has the highest boiling points and is left at the bottom. Going down the column the fractions get darker and less runny.',
    'Each fraction has its uses: petroleum gas is a fuel for cooking, petrol a fuel for cars, naphtha a feedstock for the chemical industry, kerosene a fuel for aircraft engines (and for heating and cooking), diesel a fuel for diesel engines such as buses and lorries, lubricating oil makes lubricants, waxes and polishes, and bitumen makes road surfaces. The boiling ranges, chain lengths and temperatures shown at this station are typical values.',
  ],
  diagram: 'chem-fractions.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Why is petrol collected higher up the fractionating column than diesel?',
      options: [
        'Petrol has lower boiling points, so its vapour rises further before it is cool enough to condense',
        'Petrol is denser than diesel, so it is pushed to the top',
        'Petrol has larger molecules than diesel',
        'The column is hottest at the top, where petrol boils',
      ],
      answer: 0,
      feedback: 'The column is hottest at the bottom and coolest at the top, and each fraction condenses where the temperature falls below its boiling point. Petrol has smaller molecules and lower boiling points than diesel, so it stays a vapour for longer and condenses higher up.',
    },
    {
      kind: 'mcq',
      prompt: 'Which fraction of petroleum is used as a fuel for aircraft engines?',
      options: ['Kerosene (paraffin)', 'Naphtha', 'Bitumen', 'Lubricating oil'],
      answer: 0,
      feedback: 'Kerosene, also called paraffin, is the fuel for aircraft engines. Naphtha is a feedstock for the chemical industry, lubricating oil makes lubricants, waxes and polishes, and bitumen is used for road surfaces.',
    },
  ],
};
