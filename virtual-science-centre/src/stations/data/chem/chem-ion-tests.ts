// Tests for cations, in the teaching laboratory (Chemistry works, station 3). The student adds aqueous sodium
// hydroxide and aqueous ammonia to samples of six known cations, a few drops and then in excess, fills a chart
// with what they see, and uses the chart to name three bottles with no label.
//
// The table of observations is in the model (src/stations/sims/chem/chem-ion-tests.model.ts), in the wording of
// the syllabus's notes for qualitative analysis; the sentences below are built from it, so the two cannot differ.
//
// Left out, and why: the ammonium ion (no precipitate: it is found by warming with aqueous sodium hydroxide and
// testing the gas, which is done at the next bench) and the lead(II) ion (lead(II) salts are toxic).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import { IONS, wording } from '../../sims/chem/chem-ion-tests.model';
import type { Station } from '../../types';

export const station: Station = {
  id: 'chem-ion-tests',
  hall: 'chem',
  number: 3,
  title: 'Which metal ion is in the bottle with no label?',
  position: ringOf(ANCHORS['chem-ion-tests']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 6, note: 'Qualitative analysis: tests for cations with aqueous sodium hydroxide and aqueous ammonia' },
    { subject: 'Chemistry', code: 'K324', topic: 4, note: 'Chemical calculations: ionic equations with state symbols' },
  ],
  sim: 'chem-ion-tests',
  tryIt: 'Touch a tube to pick it, then drag a dropper over it and let go: a few drops first, then more, until the reagent is in excess. Fill the chart for at least four of the labelled tubes with both reagents. Then test X, Y and Z, and drag the right name card onto each bottle.',
  explain: [
    `A precipitate is an insoluble solid that forms when two solutions are mixed. Aqueous sodium hydroxide and aqueous ammonia both contain hydroxide ions, and most metal hydroxides are insoluble, so either can give a precipitate of the metal hydroxide: ${IONS.copper.equation} and ${IONS.iron3.equation}.`,
    'The colour of the precipitate is the first clue. Copper(II) ions give a light blue precipitate, iron(II) ions a green one and iron(III) ions a red-brown one. With aqueous sodium hydroxide, zinc, aluminium and calcium ions all give a white precipitate, so the colour alone cannot tell them apart.',
    `Adding the reagent in excess is the second clue. With aqueous sodium hydroxide, zinc and aluminium both give a ${wording('zinc', 'naoh')}, while the white precipitate from calcium is insoluble in excess. With aqueous ammonia: zinc gives a ${wording('zinc', 'ammonia')}; aluminium gives a ${wording('aluminium', 'ammonia')}; copper(II) gives a ${wording('copper', 'ammonia')}; and calcium gives ${wording('calcium', 'ammonia')}.`,
    'So zinc and aluminium look the same with aqueous sodium hydroxide: only aqueous ammonia, added in excess, tells them apart. Each test starts with a fresh sample, and each dropper goes back to its own bottle, so that the reagents stay pure. Ammonium ions give no precipitate: they are found by warming with aqueous sodium hydroxide and testing the gas, at the next bench.',
  ],
  diagram: 'chem-ion-tests.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A solution gives a white precipitate with aqueous sodium hydroxide, soluble in excess giving a colourless solution. A fresh sample gives a white precipitate with aqueous ammonia, insoluble in excess. Which cation is in the solution?',
      options: ['zinc ion, Zn²⁺', 'calcium ion, Ca²⁺', 'aluminium ion, Al³⁺', 'iron(II) ion, Fe²⁺'],
      answer: 2,
      feedback: 'It is the aluminium ion. Zinc and aluminium both give a white precipitate that dissolves in excess aqueous sodium hydroxide, but with aqueous ammonia only the zinc precipitate dissolves in excess. Calcium gives no precipitate with aqueous ammonia, and iron(II) gives a green precipitate.',
    },
    {
      kind: 'mcq',
      prompt: 'Aqueous sodium hydroxide is added to a solution that contains iron(III) ions, and a red-brown precipitate forms. Which ionic equation, with state symbols, is correct?',
      options: ['Fe²⁺(aq) + 2OH⁻(aq) → Fe(OH)₂(s)', 'Fe³⁺(aq) + 3OH⁻(aq) → Fe(OH)₃(s)', 'Fe³⁺(aq) + OH⁻(aq) → Fe(OH)₃(s)', 'Fe³⁺(aq) + 3OH⁻(aq) → Fe(OH)₃(aq)'],
      answer: 1,
      feedback: 'An iron(III) ion has a charge of 3+, so it needs three hydroxide ions, each 1−, to make iron(III) hydroxide, Fe(OH)₃. A precipitate is a solid, so its state symbol is (s). The equation with Fe²⁺ is for iron(II) ions, which give a green precipitate.',
    },
  ],
};
