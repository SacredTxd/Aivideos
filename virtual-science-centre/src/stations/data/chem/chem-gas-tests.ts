// Tests for gases, in the teaching laboratory (Chemistry works, station 4). The student makes hydrogen, carbon
// dioxide, oxygen and ammonia in small amounts, carries a test to the mouth of each tube to find the one that
// identifies it, and then names two stoppered jars of mystery gas from tests of their own choosing.
//
// The table of results and the equations are in the model (src/stations/sims/chem/chem-gas-tests.model.ts);
// the sentences below are built from it, so the two cannot differ. Chlorine and sulfur dioxide are toxic: they
// are shown only as sealed jars with a card each, and are not made or handled.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import { DEMONSTRATION, GASES, LIMEWATER_EQUATION } from '../../sims/chem/chem-gas-tests.model';
import type { Station } from '../../types';

/** The numbers of the second check: zinc in excess dilute hydrochloric acid. */
export const VOLUME_CHECK = {
  /** mass of zinc, in g */
  mass: 0.65,
  /** relative atomic mass of zinc */
  zinc: 65,
  /** volume of one mole of any gas at room temperature and pressure, in dm³ */
  molarVolume: 24,
} as const;

const [chlorine, sulfurDioxide] = DEMONSTRATION;

export const station: Station = {
  id: 'chem-gas-tests',
  hall: 'chem',
  number: 4,
  title: 'You cannot see it or smell it, so which gas is it?',
  position: ringOf(ANCHORS['chem-gas-tests']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 6, note: 'Qualitative analysis: tests for gases' },
    { subject: 'Chemistry', code: 'K324', topic: 4, note: 'Chemical calculations: equations and the volume of a gas at r.t.p.' },
  ],
  sim: 'chem-gas-tests',
  tryIt: 'Make each gas: drag the dish beside a tube to its mouth and let go (for ammonia, move the beaker of hot water to its tube). Drag a test to the mouth of the tube and find the one that identifies each gas. Then lift the stoppers of jars P and Q, test them, and drag the right name card onto each.',
  explain: [
    'Many gases are colourless, and a gas is never smelt or tasted to find out what it is. Each gas is identified by a test. Hydrogen burns with a "pop" with a lighted splint. Oxygen relights a glowing splint. Carbon dioxide gives a white precipitate with limewater. Ammonia turns damp red litmus paper blue.',
    `The gases are made in small amounts. Zinc and dilute hydrochloric acid give hydrogen: ${GASES.hydrogen.equation}. Marble chips (calcium carbonate) and dilute hydrochloric acid give carbon dioxide: ${GASES.carbonDioxide.equation}. Hydrogen peroxide solution gives oxygen, with manganese(IV) oxide as a catalyst: ${GASES.oxygen.equation}. Ammonium chloride warmed with aqueous sodium hydroxide gives ammonia: ${GASES.ammonia.equation}.`,
    `A test that does not identify a gas still shows something true. A lighted splint goes out in carbon dioxide and in ammonia, and burns more brightly in oxygen; a glowing splint does not relight in hydrogen, carbon dioxide or ammonia. The white precipitate in limewater is calcium carbonate: ${LIMEWATER_EQUATION}. Ammonia is the only common alkaline gas, which is why it alone turns damp red litmus paper blue.`,
    `Two more gases have tests of their own, but they are toxic, so here they stay in sealed jars, as they would be kept in a fume cupboard. ${chlorine.name}, ${chlorine.look}, ${chlorine.test}. ${sulfurDioxide.name}, ${sulfurDioxide.look}, ${sulfurDioxide.test}.`,
  ],
  diagram: 'chem-gas-tests.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A colourless gas is given off when ammonium chloride is warmed with aqueous sodium hydroxide. Which test shows that the gas is ammonia?',
      options: ['It gives a white precipitate with limewater.', 'It relights a glowing splint.', 'It burns with a "pop" with a lighted splint.', 'It turns damp red litmus paper blue.'],
      answer: 3,
      feedback: 'Ammonia is an alkaline gas, the only common one, so it turns damp red litmus paper blue. A white precipitate with limewater shows carbon dioxide, a glowing splint relighting shows oxygen, and a "pop" with a lighted splint shows hydrogen.',
    },
    {
      kind: 'number',
      prompt: `A student adds ${VOLUME_CHECK.mass.toFixed(2)} g of zinc to an excess of dilute hydrochloric acid: ${GASES.hydrogen.equation}. What volume of hydrogen is made, in cm³, at room temperature and pressure? (Relative atomic mass of Zn = ${VOLUME_CHECK.zinc}; one mole of any gas occupies ${VOLUME_CHECK.molarVolume} dm³ at r.t.p.)`,
      answer: 240,
      tolerance: 1,
      unit: 'cm³',
      feedback: 'Amount of zinc = 0.65 ÷ 65 = 0.010 mol. The equation shows that one mole of zinc gives one mole of hydrogen, so 0.010 mol of hydrogen is made. Volume = 0.010 × 24 = 0.24 dm³ = 240 cm³.',
    },
  ],
};
