// Why fluoride protects enamel, in the corner behind the dental clinic (Body hall, station 12).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/** fluoride in the most common toothpastes, in milligrams in each gram (1450 parts per million), and in Singapore's tap water in milligrams in each litre (Ministry of Health) */
export const FLUORIDE = { paste: 1.45, water: 0.6, brushing: 1, times: 2 } as const;

export const station: Station = {
  id: 'body-fluoride',
  hall: 'body',
  number: 12,
  title: 'Why is there fluoride in toothpaste?',
  position: ringOf(ANCHORS['body-fluoride']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 5, note: 'Acid-base chemistry: pH and hydrogen ions. The solubility of enamel is A-Level' }],
  sim: 'body-fluoride',
  tryIt: 'Brush the right-hand tooth with fluoride toothpaste. Then turn the acid wheel slowly and watch the crystals on the screen. At which pH does each tooth begin to dissolve?',
  explain: [
    'The enamel of your teeth is made of crystals of a calcium phosphate called hydroxyapatite. Bacteria in plaque feed on sugar and make acid. Below a pH of about 5.5 the hydrogen ions of the acid pull calcium and phosphate ions out of the enamel. If this goes on for months, a hole forms.',
    'Between meals saliva makes the mouth nearly neutral again and brings calcium and phosphate ions back. So every day minerals go and come. A tooth decays when it loses more than it gets back.',
    'Fluoride helps in two ways. It speeds up the return of the minerals, and fluoride ions take the place of hydroxide ions in the surface of the crystals. The new crystals, called fluorapatite, dissolve less easily, so the acid has to be stronger before the enamel suffers.',
    'Fluoride has to be in the mouth often to work. Brush twice a day with fluoride toothpaste, and spit it out without rinsing. Tap water in Singapore holds a little fluoride too, about 0.6 mg in each litre. Too much fluoride swallowed while the teeth are still forming can leave pale marks on them, so small children use only a little toothpaste. The pH values in this model are typical ones: they change with the calcium and phosphate in the saliva.',
  ],
  further: [
    'Enamel is a salt that is almost insoluble, and its crystals are in equilibrium with their ions: Ca₅(PO₄)₃OH(s) ⇌ 5Ca²⁺(aq) + 3PO₄³⁻(aq) + OH⁻(aq). Acid takes away two of the products. Hydrogen ions turn OH⁻ into water, and PO₄³⁻ into HPO₄²⁻ and H₂PO₄⁻. By Le Chatelier’s principle the equilibrium shifts to the right, and more enamel dissolves.',
    'In fluorapatite, Ca₅(PO₄)₃F, a fluoride ion stands in the place of OH⁻. Its solubility product is smaller. Fluoride is also a much weaker base than hydroxide, so acid takes it away less easily. Saliva helps because it is a buffer. Its hydrogencarbonate ions take up hydrogen ions: HCO₃⁻ + H⁺ → CO₂ + H₂O.',
  ],
  diagram: 'body-fluoride.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'After a sweet drink the pH on a tooth falls to 5.0 for a while. What happens to enamel without fluoride and to enamel that has taken up fluoride, in this model?',
      options: [
        'Both dissolve, because every acid dissolves enamel',
        'The enamel without fluoride loses minerals, and the enamel with fluoride does not',
        'The enamel with fluoride loses minerals, and the enamel without fluoride does not',
        'Neither loses minerals, because pH 5.0 is close to neutral',
      ],
      answer: 1,
      feedback: 'pH 5.0 is below 5.5, where plain enamel begins to dissolve, but above 4.5, where enamel with fluoride begins. A lower pH means more hydrogen ions, so pH 5.0 is acidic: it is not close to neutral.',
    },
    {
      kind: 'number',
      prompt: 'One gram of a toothpaste holds 1.45 mg of fluoride. Someone uses 1 g of it each time and brushes twice a day. How much fluoride is that in a day, in mg?',
      answer: 2.9,
      tolerance: 0.05,
      unit: 'mg',
      feedback: '1.45 mg × 2 = 2.9 mg. Nearly all of it is spat out again. What stays on the teeth and in the saliva does the work.',
    },
  ],
};
