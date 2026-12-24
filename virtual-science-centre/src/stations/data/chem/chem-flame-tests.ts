// Flame tests, against the east wall of the laboratory (Chemistry works, station 17). The student opens the air hole of
// a Bunsen burner, cleans a wire in concentrated hydrochloric acid, dips it into metal chlorides and holds it at the
// edge of the blue flame, and names two unknown powders by their colours. Beyond the syllabus (`enrichment`).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export type Salt = 'lithium' | 'sodium' | 'potassium' | 'calcium' | 'copper' | 'barium';
export type Unknown = 'X' | 'Y';

/** The six known powders: name, formula, the colour they give the flame, and that colour for the screen and for the look of the powder. */
export const FLAMES: Record<Salt, { name: string; metal: string; ion: string; formula: string; colour: string; hex: string; powder: string }> = {
  lithium: { name: 'lithium chloride', metal: 'lithium', ion: 'Li⁺', formula: 'LiCl', colour: 'crimson red', hex: '#e0103a', powder: '#f6f6f4' },
  sodium: { name: 'sodium chloride', metal: 'sodium', ion: 'Na⁺', formula: 'NaCl', colour: 'yellow', hex: '#ffb400', powder: '#fafafa' },
  potassium: { name: 'potassium chloride', metal: 'potassium', ion: 'K⁺', formula: 'KCl', colour: 'lilac', hex: '#b98cf0', powder: '#f3f3f1' },
  calcium: { name: 'calcium chloride', metal: 'calcium', ion: 'Ca²⁺', formula: 'CaCl₂', colour: 'orange-red', hex: '#f4531c', powder: '#f8f8f6' },
  copper: { name: 'copper(II) chloride', metal: 'copper', ion: 'Cu²⁺', formula: 'CuCl₂', colour: 'blue-green', hex: '#17c3a0', powder: '#4fb39c' },
  barium: { name: 'barium chloride', metal: 'barium', ion: 'Ba²⁺', formula: 'BaCl₂', colour: 'pale green', hex: '#a4e36a', powder: '#f5f5f3' },
};
export const SALTS: readonly Salt[] = ['lithium', 'sodium', 'potassium', 'calcium', 'copper', 'barium'];
/** what the two unknown pots hold */
export const HIDDEN: Record<Unknown, Salt> = { X: 'calcium', Y: 'potassium' };

export const station: Station = {
  id: 'chem-flame-tests',
  hall: 'chem',
  number: 17,
  title: 'Which metal is hiding in the powder?',
  position: ringOf(ANCHORS['chem-flame-tests']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 6, note: 'Beyond the syllabus. The nearest part is qualitative analysis, where cations are identified with aqueous sodium hydroxide and aqueous ammonia' }],
  enrichment: true,
  sim: 'chem-flame-tests',
  tryIt: 'Goggles on. Open the air hole of the burner. Clean the wire in the acid, dip it into a powder and hold it at the edge of the flame. Find the salts that give the same colours as powders X and Y.',
  explain: [
    'Many metal ions give a flame a colour of their own. Lithium gives crimson red, sodium yellow, potassium lilac, calcium orange-red, copper(II) blue-green and barium pale green. X gave the orange-red of calcium and Y gave the lilac of potassium. The chloride ions give no colour, so the colour comes from the metal.',
    'Electrons in an atom are found in shells, which are energy levels. In the hot flame some electrons take in energy and move to a higher level. They soon fall back to a lower level and give the energy out as light. The gaps between the levels are different in each element, so each element gives out its own colours of light.',
    'The wire must be clean. Traces of sodium salts are almost everywhere, and the strong yellow of sodium hides the other colours. The wire is dipped into concentrated hydrochloric acid and heated until it gives no colour. The air hole is open, because a flame with the air hole shut is yellow itself and leaves soot on the wire.',
    'This test works best with one salt at a time. In a mixture one colour can hide another. Fireworks use the same idea: metal compounds in them give the colours. (Concentrated hydrochloric acid is corrosive and barium chloride is toxic, so this test needs goggles and care. The cleaning is speeded up here, and a screen can only show the colours roughly.)',
  ],
  diagram: 'chem-flame-tests.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A student tests sodium chloride. Then the student tests potassium chloride with the same wire, without cleaning it. What is seen, and why?',
      options: [
        'A yellow flame, because the strong yellow of the sodium left on the wire hides the lilac',
        'A lilac flame, because potassium is more reactive than sodium',
        'A green flame, because yellow and lilac mix to give green',
        'No colour, because both powders are chlorides',
      ],
      answer: 0,
      feedback: 'Some sodium chloride is still on the wire. Its yellow is so strong that it hides the pale lilac of potassium. The wire has to be cleaned in concentrated hydrochloric acid and heated until it gives no colour.',
    },
    {
      kind: 'mcq',
      prompt: 'Why does each metal give the flame its own colour?',
      options: [
        'Each metal burns at a different temperature',
        'Electrons move to a higher energy level and fall back, and the gaps between the levels differ from element to element',
        'Each metal chloride has a different colour as a solid',
        'The metals react with the hydrochloric acid at different speeds',
      ],
      answer: 1,
      feedback: 'The flame gives electrons the energy to move to a higher level. They give this energy out as light when they fall back. The size of the gap decides the colour of the light. Most of these powders are white, so the colour of the solid is not the reason.',
    },
  ],
};
