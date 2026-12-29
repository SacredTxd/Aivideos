// Balloon molecules: the shapes of molecules from the repulsion of electron pairs. Dot-and-cross diagrams are O-Level (K324, topic 3);
// the shapes are A-Level (H2 Chemistry 9476, topic 2: Chemical Bonding). The data are in chem-balloons.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'chem-balloons',
  hall: 'chem',
  number: 20,
  title: 'Why is water bent and carbon dioxide straight?',
  position: ringOf(ANCHORS['chem-balloons']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 3, note: 'Chemical bonding: covalent molecules and their dot-and-cross diagrams. The shapes of molecules are A-Level' }],
  sim: 'chem-balloons',
  tryIt: 'Build six molecules against the clock. Tie on a balloon for every bond and every lone pair of the central atom, let them push each other apart, and name the shape. A wrong answer costs five seconds.',
  explain: [
    'A covalent bond is a shared pair of electrons between two atoms. Outer electrons that are not shared stay on the atom as lone pairs. In water, oxygen has 6 outer electrons and shares one with each of 2 hydrogen atoms. The other 4 make 2 lone pairs.',
    'All electron pairs are negative, so they repel each other. They move as far apart as they can while they stay on the same atom, as balloons do that are tied together. Two go to opposite sides, three make a flat star, and four point to the corners of a tetrahedron.',
    'The shape of a molecule is named after its atoms only, because the lone pairs cannot be seen. Water has four pairs in a tetrahedron, but only two of them hold an atom, so the molecule is bent. In carbon dioxide the carbon atom has no lone pair. Its two double bonds point to opposite sides, and the molecule is linear.',
  ],
  further: [
    'The rules together are called VSEPR: valence shell electron pair repulsion. A double or a triple bond counts as one region, because its pairs point the same way. Lone pairs lie closer to the nucleus and repel more strongly: lone pair and lone pair most, then lone pair and bond pair, then bond pair and bond pair. So the angle shrinks from 109.5° in CH₄ to 107° in NH₃ and 104.5° in H₂O.',
    'Atoms from Period 3 on can have more than eight outer electrons, as they have empty d orbitals close in energy. PCl₅ has five pairs: a trigonal bipyramid with angles of 120° and 90°. SF₆ has six: an octahedron with angles of 90°. In XeF₄ two of the six pairs are lone pairs. They sit on opposite sides, as far apart as they can, and leave the four fluorine atoms in a square.',
    'The shape decides whether a molecule is polar. The C=O bonds in CO₂ are polar, but they pull in opposite directions and cancel out. In bent H₂O they do not cancel, so water is polar and carbon dioxide is not.',
  ],
  diagram: 'chem-balloons.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'NH₃ and BF₃ both have three bonds. Why is BF₃ flat and NH₃ not?',
      options: ['Fluorine atoms are larger than hydrogen atoms', 'The nitrogen atom has a lone pair, which pushes the bonds to one side', 'Boron is a metal', 'The bonds in NH₃ are ionic'],
      answer: 1,
      feedback: 'Nitrogen has 5 outer electrons and uses 3 in bonds, so one lone pair is left. Four pairs point to the corners of a tetrahedron. Boron has only 3 outer electrons, all in bonds, and three pairs lie flat, 120° apart.',
    },
    {
      kind: 'number',
      prompt: 'Phosphorus has 5 outer electrons. How many lone pairs are on the phosphorus atom in PCl₃?',
      answer: 1,
      tolerance: 0,
      unit: '',
      feedback: 'It shares one electron with each of the three chlorine atoms. That leaves 5 − 3 = 2 electrons, which is 1 lone pair. So PCl₃ is a trigonal pyramid, like NH₃. The answer has no unit.',
    },
  ],
};
