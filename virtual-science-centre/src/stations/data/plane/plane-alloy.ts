// Aviation hangar, station 8: why the body of the plane is aluminium alloy, not pure aluminium. Wording
// follows row 8 of the build brief's table for the hangar (section 5). The brief gives no figures for this
// row: the strengths, densities and strip sizes below are typical values, and the exhibit says so.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/plane/layout';
import type { Station } from '../../types';

export const ALLOY = {
  /** the two ball models: a push bar with a spring gauge presses on the upper layers of each */
  lattice: {
    /** stiffness of the gauge's spring, in newtons per metre */
    stiffness: 500,
    /** how far the push bar can be pushed in, in metres: far enough to slide the pure model's layers one atom along */
    travel: 0.093,
    /** push at which the upper layers begin to slide, in newtons: the bar cannot push the alloy model that hard */
    slipPure: 4,
    slipAlloy: 50,
    /** diameter of an aluminium ball, in metres */
    atom: 0.085,
    /** the finds: the pure model's layers have slid at least this far (m); the alloy model has been pushed at least this hard (N) */
    goalSlide: 0.05,
    goalPush: 40,
  },
  /** the bend test: two strips of the same size, clamped at one end, their free ends pushed down together */
  strip: {
    /** free length, width and thickness, in metres */
    length: 0.4,
    width: 0.02,
    thickness: 0.002,
    /** Young modulus of aluminium and its alloys, in pascals: they are equally stiff */
    stiffness: 70e9,
    /** stress at which the metal bends for good (yields), in pascals: typical values */
    yieldPure: 30e6,
    yieldAlloy: 300e6,
    /** how far the handle pulls the free ends down, in metres, and how far counts as a full test */
    travel: 0.15,
    goalDeflect: 0.1,
  },
  /** typical densities, in kilograms per cubic metre */
  density: { pure: 2700, alloy: 2800, steel: 7900 },
} as const;

export const station: Station = {
  id: 'plane-alloy',
  hall: 'plane',
  number: 8,
  title: 'Why is the body of the plane aluminium alloy, not pure aluminium?',
  position: ringOf(ANCHORS['plane-alloy']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 3, note: 'Chemical bonding and structure: alloys' }],
  sim: 'plane-alloy',
  tryIt: 'Push the bar into each ball model and watch the layers of atoms. Then pull the red handle to bend a strip of pure aluminium and a strip of alloy together, and let go.',
  explain: [
    'A pure metal is made of atoms of one size, packed in regular layers. When a force is applied, the layers of identical atoms slide over each other easily. This is why pure aluminium is soft: it bends and dents under a small force.',
    'An alloy is a mixture of a metal with other elements. The atoms of the added elements are a different size from the atoms of the metal, so they disrupt the regular arrangement of the layers. The layers can no longer slide over each other easily, so the alloy is harder and stronger than the pure metal.',
    'The body of a plane must be strong but light. Aluminium has a low density, about 2.7 g/cm³, around a third of the density of steel. Aircraft alloys are mostly aluminium with a few per cent of other metals such as copper and magnesium, so they stay low in density while being much stronger than pure aluminium.',
    'In the exhibit the layers of the pure metal model slid at a push of 4 N, while the layers of the alloy model still held at a push of 40 N, ten times as large. In the bend test the strip of pure aluminium stayed bent and the alloy strip sprang back. The forces on the ball models belong to the models only; the strips behave as typical pure aluminium and a typical aircraft alloy do.',
  ],
  diagram: 'plane-alloy.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Why is an aluminium alloy harder and stronger than pure aluminium?',
      options: [
        'The atoms in the alloy are heavier, so they are harder to push',
        'Atoms of different sizes disrupt the regular arrangement, so the layers cannot slide over each other easily',
        'The alloy has no layers of atoms at all',
        'The added atoms join the layers together with covalent bonds',
      ],
      answer: 1,
      feedback: 'In the pure metal the atoms are all one size and lie in regular layers that slide over each other easily. In the alloy the atoms of the added elements are a different size, so the regular arrangement is disrupted and the layers cannot slide easily. The alloy is still a metal: it is a mixture, not a compound with covalent bonds.',
    },
    {
      kind: 'mcq',
      prompt: 'Steel is strong too. Why is the body of a plane made of aluminium alloy rather than steel?',
      options: [
        'Aluminium alloy has a much lower density than steel, so a body that is strong enough is much lighter',
        'Aluminium alloy has a higher density than steel, which keeps the plane steady',
        'Steel is a pure metal, so its layers slide too easily',
        'Aluminium alloy is a better conductor of electricity',
      ],
      answer: 0,
      feedback: 'Aluminium alloy has a density of about 2.8 g/cm³ and steel about 7.9 g/cm³. Alloying makes the aluminium much stronger while its density stays low, so the plane is strong and light. Steel is itself an alloy, of iron with carbon.',
    },
  ],
};
