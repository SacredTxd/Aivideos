// What makes teeth yellow and how whitening works, in the corner behind the dental clinic (Body hall, station 13).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'body-whitening',
  hall: 'body',
  number: 13,
  title: 'Why do teeth turn yellow, and how does whitening work?',
  position: ringOf(ANCHORS['body-whitening']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 7, note: 'Redox: hydrogen peroxide as an oxidising agent. Electrode potentials and the colour of molecules go further' }],
  sim: 'body-whitening',
  tryIt: 'Make a tooth yellow: pour tea over it, then turn the clock forty years on. Then try the polishing paste, the peroxide gel and the porcelain shell. Which way works on which colour?',
  explain: [
    'Teeth get their colour in three ways. Tea, coffee, curry, dark berries and tobacco leave a film on the enamel. Coloured molecules also get inside the tooth, and so can some medicines or an injury. And with age the enamel wears thinner, so that more of the yellow dentine under it shows through. A slightly yellow tooth can be perfectly healthy.',
    'Whitening toothpaste polishes. Its fine particles rub the film off the surface, and they cannot reach the colour inside. Scaling and polishing at the dentist does the same more thoroughly.',
    'Bleaching works inside. Hydrogen peroxide is a small molecule that gets through the enamel into the dentine. It is an oxidising agent: it breaks up the coloured molecules into smaller ones without colour. It comes as a strong gel at the dentist, as a weaker gel in a tray worn at home, or on strips. It has no effect on fillings, veneers and crowns. Those can only be covered or replaced, and for a veneer the dentist often has to grind away some enamel for good.',
    'Bleaching often makes teeth sensitive for some days, and gel on the gums can irritate them. In Singapore, products with more than 0.1% hydrogen peroxide may be used or supplied only by dentists. So ask a dentist first: a dark tooth can also be a sign of decay or of an injury.',
  ],
  further: [
    'Many coloured molecules have a long chain of double and single bonds in turn. The electrons are spread along the chain, and such a chain takes in visible light. Peroxide breaks some of the double bonds. The shorter pieces that are left take in only ultraviolet light, so we see no colour.',
    'As it oxidises, hydrogen peroxide is itself reduced: H₂O₂ + 2H⁺ + 2e⁻ → 2H₂O. The oxidation number of oxygen goes from −1 to −2. Its electrode potential, E° = +1.77 V, is high, so it is a strong oxidising agent. Gels for use at home often hold carbamide peroxide, in which each 94 g carries 34 g of hydrogen peroxide. So a gel of 10% gives about 3.6% hydrogen peroxide.',
  ],
  diagram: 'body-whitening.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Mr Tan has one porcelain crown among his front teeth. All his front teeth have the same yellow shade. He bleaches them with peroxide gel. What will he see?',
      options: [
        'All the teeth and the crown become lighter by the same amount',
        'Only the crown becomes lighter, because porcelain is smooth',
        'His natural teeth become lighter and the crown keeps its colour, so it stands out',
        'Nothing changes, because peroxide only cleans the surface',
      ],
      answer: 2,
      feedback: 'Peroxide oxidises the coloured molecules inside natural enamel and dentine. The colour of porcelain does not come from such molecules, so the crown stays as it was. That is why dentists ask about crowns and fillings before they bleach.',
    },
    {
      kind: 'mcq',
      prompt: 'Which statement explains how hydrogen peroxide makes a tooth lighter?',
      options: [
        'It is an oxidising agent that turns coloured molecules inside the tooth into colourless ones',
        'It is an abrasive that rubs the stained enamel away',
        'It is a white dye that covers the dentine',
        'It is an alkali that neutralises the yellow colour',
      ],
      answer: 0,
      feedback: 'Hydrogen peroxide oxidises the coloured molecules, and what is left of them has no colour. Rubbing away a film is what a polishing paste does, and covering is what a veneer does.',
    },
  ],
};
