// Electroplating, on the east wall of the teaching laboratory (Chemistry works, station 6). The student clips
// the leads of a d.c. supply to a copper strip and a steel key hanging in aqueous copper(II) sulfate, sets the
// current, switches on, and weighs the key and the strip before and after a timed run. The key is plated only
// when it is the cathode; what the cathode gains the copper anode loses; and the mass deposited is proportional
// to the current and to the time.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const PLATING = {
  /** mass of copper deposited each minute at `rateCurrent`, in g: the model's own round figure (see the model file) */
  rate: 0.01,
  rateCurrent: 0.5,
  /** the stops of the knob on the d.c. supply, in A */
  settings: [0, 0.5, 1.0],
  /** the supply's timer ends a run after this many minutes */
  timer: 10,
  /** the stop-clock runs this many times as fast as real time: one second on the bench is one minute */
  speed: 60,
  /** masses at the start, in g: invented, of the right size for a key and a strip of copper foil */
  keyMass: 12.4,
  stripMass: 20,
  /** the balance reads to this many g */
  resolution: 0.01,
  /** the Faraday constant in C/mol and the relative atomic mass of copper: used only to check the model's rate */
  faraday: 96500,
  arCu: 63.5,
  /** how many rows of the results table the screen shows */
  keep: 3,
} as const;

/** The half-equations at the two electrodes when the key is plated with copper from a copper anode. */
export const HALF_EQUATIONS = {
  cathode: 'Cu²⁺(aq) + 2e⁻ → Cu(s)',
  anode: 'Cu(s) → Cu²⁺(aq) + 2e⁻',
} as const;

export const station: Station = {
  id: 'chem-electroplating',
  hall: 'chem',
  number: 6,
  title: 'How do you coat a steel key with copper?',
  position: ringOf(ANCHORS['chem-electroplating']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 7, note: 'Redox: oxidation and reduction as loss and gain of electrons; electrolysis of aqueous copper(II) sulfate with copper electrodes; electroplating' }],
  sim: 'chem-electroplating',
  tryIt: 'Goggles on. Weigh the key and the copper strip on the balance and hang them back. Clip one lead to each, turn the knob to 0.50 A and switch on for a timed run. Weigh them again. Find which way round plates the key, then do one more run to see how the mass of copper depends on the current or the time.',
  explain: [
    'Electroplating coats an object with a thin layer of metal by electrolysis. The object is made the cathode, joined to the negative terminal of the d.c. supply. The plating metal is the anode, joined to the positive terminal. The electrolyte contains ions of the plating metal: here it is aqueous copper(II) sulfate.',
    `At the cathode, copper(II) ions gain electrons and are reduced to copper, which coats the key: ${HALF_EQUATIONS.cathode}. At the anode, copper atoms lose electrons and are oxidised to copper(II) ions, so the strip gets thinner: ${HALF_EQUATIONS.anode}. Oxidation is the loss of electrons and reduction is the gain of electrons.`,
    'In the wires, electrons flow from the negative terminal to the cathode and from the anode to the positive terminal. In the solution the charge is carried by ions: Cu²⁺ ions move towards the cathode and SO₄²⁻ ions move towards the anode. The sulfate ions are not discharged. Copper(II) ions leave the solution at the cathode as fast as they enter it at the anode, so the solution stays blue. Sugar solution has no ions to carry the charge: it is a non-electrolyte and does not conduct.',
    'The mass the cathode gains equals the mass the anode loses. The mass of copper deposited is proportional to the current and to the time: in this model about 0.010 g a minute at 0.50 A, so 0.10 g in 10 minutes, and twice as much at 1.0 A. Objects are electroplated to improve their appearance and to protect them from corrosion. (In a laboratory the electrodes are rinsed and dried before they are weighed. Iron is more reactive than copper, so bare steel also displaces a little copper from the solution with no current: this model leaves that out.)',
  ],
  diagram: 'chem-electroplating.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'In this model, 0.010 g of copper is deposited on the key each minute at a current of 0.50 A. What mass of copper is deposited in 25 minutes at 0.50 A, in g?',
      answer: 0.25,
      tolerance: 0.005,
      unit: 'g',
      feedback: 'Mass deposited = 0.010 g/min × 25 min = 0.25 g. The mass deposited is proportional to the time, and to the current: at 1.0 A it would be 0.50 g.',
    },
    {
      kind: 'mcq',
      prompt: 'A steel key is to be electroplated with copper, using aqueous copper(II) sulfate as the electrolyte. How must the key be connected?',
      options: [
        'As the cathode, joined to the negative terminal of the supply, with a copper anode',
        'As the anode, joined to the positive terminal of the supply, with a copper cathode',
        'As the cathode, joined to the positive terminal of the supply, with a copper anode',
        'Either way round: copper plates on both electrodes',
      ],
      answer: 0,
      feedback: 'Copper(II) ions are positive, so they move to the cathode, the electrode joined to the negative terminal, and are reduced there: Cu²⁺(aq) + 2e⁻ → Cu(s). The object to be plated must therefore be the cathode. The copper anode is oxidised, Cu(s) → Cu²⁺(aq) + 2e⁻, which keeps the concentration of copper(II) ions in the solution the same.',
    },
  ],
};
