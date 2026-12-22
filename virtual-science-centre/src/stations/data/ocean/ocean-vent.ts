// The hydrothermal vent, at the submarine's bow window (hall 3, station 12 of the build brief). The wording
// follows the brief. The brief asks for a particle view with a heat slider; here the student turns the heater
// dial of a model vent in a tank and drops a dye crystal in, so the convection current is found by hand, and
// a screen beside the tank gives the particle view.
// The tank holds tap water, so its densities are those of fresh water (standard table values at 1 atmosphere),
// not the 1025 kg/m³ of seawater that the museum uses for the sea itself.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const VENT = {
  /** the water in the tank: how long it is and how deep, in metres. The model vent is at the x = 0 end. */
  width: 1.2,
  height: 0.6,
  /** temperature of the water in the tank before it is heated, in °C */
  cold: 20,
  /** the heater dial: the temperature it holds the water above the model vent at, from `cold` (off) up to this, in °C */
  hottest: 80,
  step: 10,
  /** density of fresh water at the dial's temperatures: [°C, kg/m³] */
  density: [
    [20, 998.2],
    [30, 995.7],
    [40, 992.2],
    [50, 988.0],
    [60, 983.2],
    [70, 977.8],
    [80, 971.8],
  ],
  /** seconds for the water above the vent to come most of the way to the dial's temperature */
  warmUp: 2.5,
  /** the student watches the dye in still water for this long first, in seconds */
  still: 4,
  /** the water counts as still while the water above the vent is within this of `cold`, in °C */
  stillWithin: 1,
  /** a crystal gives off dye for this many seconds */
  crystalLasts: 30,
  /** how many specks of dye the tank keeps track of, and how many a crystal gives off each second */
  specks: 900,
  rate: 30,
} as const;

export const station: Station = {
  id: 'ocean-vent',
  hall: 'ocean',
  number: 12,
  title: 'Why does hot water rise out of the vent?',
  position: ringOf(ANCHORS['ocean-vent']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 8, note: 'Thermal processes: convection' }],
  sim: 'ocean-vent',
  tryIt: 'Drop a dye crystal into the tank and watch it in still water. Then turn the heater dial to warm the model vent, and follow the dye until it has gone all the way round the tank.',
  explain: [
    'At a hydrothermal vent, water is heated by hot rock under the seabed. When water is heated it expands: the same mass of water takes up more space, so it becomes less dense.',
    'The hot, less dense water rises. Colder, denser water sinks and moves in to replace it. This water is heated in turn and rises too, so the water keeps moving round. The moving water is a convection current.',
    'Convection is the transfer of thermal energy by the movement of the fluid itself. It is caused by the difference in density between the hot and the cold parts of the fluid.',
    'The particles of the water do not get bigger. When the water is heated they move faster and a little further apart, so fewer of them fit into each cubic centimetre. In the tank the dye shows the current: up above the heater, along the top, down at the cold end and back along the bottom.',
  ],
  diagram: 'ocean-vent.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Why does the water heated at the vent rise?',
      options: [
        'It expands, so it is less dense than the colder water around it',
        'Its particles become lighter when they are heated',
        'Its particles grow bigger and push one another upwards',
        'Heat always moves upwards, and it carries the water with it',
      ],
      answer: 0,
      feedback: 'Heated water expands: the same particles, with the same mass, take up more space. So the hot water is less dense than the colder water around it, and it rises. The particles themselves do not change in size or in mass.',
    },
    {
      kind: 'mcq',
      prompt: 'The heater is on. A dye crystal lies on the bottom of the tank at the cold end, far from the heater. Which way does its dye move first?',
      options: [
        'Along the bottom towards the heater, with the colder, denser water that moves in to replace the water that rose',
        'Straight up from the crystal, because dye is lighter than water',
        'Along the bottom away from the heater, pushed by the hot water',
        'Nowhere: only the hot water moves',
      ],
      answer: 0,
      feedback: 'Hot water rises above the heater, and colder, denser water sinks and moves in along the bottom to replace it. The dye is carried with that water: along the bottom towards the heater, then up, along the top and down again at the cold end.',
    },
  ],
};
