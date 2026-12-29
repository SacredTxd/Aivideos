// Why ice floats on cola, at the food stand on the arrival plaza (station 1).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/gate/layout';
import type { Station } from '../../types';

/** an ice cube with edges of 3 cm */
export const BLOCK = { edge: 3, density: 0.917 } as const;

export const station: Station = {
  id: 'gate-ice',
  hall: 'gate',
  number: 1,
  title: 'Why does ice float on cola?',
  position: ringOf(ANCHORS['gate-ice']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 5, note: 'Pressure: density, and why things float' },
    { subject: 'Chemistry', code: 'K324', topic: 3, note: 'Chemical bonding and structure: simple molecules. Hydrogen bonds are A-Level' },
  ],
  sim: 'gate-ice',
  tryIt: 'Cool the flask of water a little at a time and watch the red thread in its thin tube. Where does it turn round? Then freeze the water, and put an ice cube into the cola.',
  explain: [
    'Most substances shrink when they freeze, and the solid sinks in its own liquid. Water is a rare exception. One gram of ice takes about 1.09 cm³ and one gram of cold water only 1.00 cm³. Ice is less dense, 0.917 g/cm³, so it floats on water, and also on cola, which is mostly water.',
    'The reason is the shape of the molecule and the hydrogen bonds between molecules. In H₂O the oxygen atom pulls the shared electrons towards itself, so it is slightly negative and the hydrogen atoms are slightly positive. A hydrogen atom of one molecule is attracted to the oxygen atom of the next. This hydrogen bond is much weaker than the covalent bonds inside a molecule, but much stronger than the forces between most small molecules. In ice every molecule is held by four others at fixed angles. That builds an open framework with empty space in it.',
    'When ice melts, some of the hydrogen bonds break. The framework partly collapses and molecules move into the gaps. This goes on while the water warms from 0 °C to 4 °C, so it still shrinks. Above 4 °C a second effect wins: the molecules move faster and push each other further apart. So water is densest at 4 °C.',
    'In a cold winter this keeps fish alive. Water at 4 °C sinks to the bottom of a lake, colder water stays on top and freezes there, and the ice shields the water under it from the cold air. A pipe or a full glass bottle has no room for the extra 9%, so it can burst when the water in it freezes.',
  ],
  further: [
    'Which molecules can form hydrogen bonds? One molecule needs a hydrogen atom joined to nitrogen, oxygen or fluorine. The other needs a lone pair of electrons on one of these atoms. A water molecule has two such hydrogen atoms and two lone pairs, so it can take part in four hydrogen bonds. They point to the corners of a tetrahedron, and that is the shape of the framework in ice.',
    'Breaking the hydrogen bonds in ice takes only about 20 kJ for each mole of them. Breaking the O–H bonds inside the molecules takes about 460 kJ/mol. Even so, hydrogen bonds change a great deal. Hydrogen sulfide, H₂S, has heavier molecules but forms hardly any hydrogen bonds, and it boils at about −60 °C. Water boils at 100 °C.',
  ],
  diagram: 'gate-ice.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'An ice cube has edges of 3.0 cm. The density of ice is 0.917 g/cm³. A floating block pushes aside its own mass of liquid. The density of the water is 1.00 g/cm³. How many cm³ of the ice cube are under the water?',
      answer: 24.8,
      tolerance: 0.3,
      unit: 'cm³',
      feedback: 'The volume of the cube is 3.0 × 3.0 × 3.0 = 27 cm³, so its mass is 0.917 × 27 = 24.8 g. It pushes aside 24.8 g of water, which is 24.8 cm³. Only 2.2 cm³, about 8% of the cube, are above the water.',
    },
    {
      kind: 'mcq',
      prompt: 'Which statement explains why water expands when it freezes?',
      options: [
        'The covalent bonds inside each water molecule become longer',
        'The molecules themselves become larger when they are cold',
        'Hydrogen bonds hold the molecules in an open framework with empty space in it',
        'Air bubbles from the water always get into the ice',
      ],
      answer: 2,
      feedback: 'The molecules and their covalent bonds stay as they are. What changes is how the molecules are arranged: in ice each one is held by hydrogen bonds to four others, and that leaves space between them.',
    },
  ],
};
