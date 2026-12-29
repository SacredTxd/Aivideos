// Why floss is needed as well as a brush, in the corner behind the dental clinic (Body hall, station 14).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'body-floss',
  hall: 'body',
  number: 14,
  title: 'Is brushing enough, or do you need floss too?',
  position: ringOf(ANCHORS['body-floss']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 4, note: 'Nutrition in humans: the mouth and the teeth. Plaque and gum disease go further' }],
  sim: 'body-floss',
  tryIt: 'The plaque on these three teeth is dyed pink. Brush them until no more comes off, and look into the gaps. Let a week go by and watch the gum. Then take the floss through both gaps.',
  explain: [
    'Plaque is a sticky film of bacteria that grows on teeth all the time. A tooth in a row has five surfaces to clean: the outer side, the inner side, the top, and the two sides that face its neighbours. The bristles of a brush are too thick for the narrow gaps, so they reach only three of the five.',
    'What stays in the gaps does two kinds of harm. The bacteria make acid from sugar, and a hole between two teeth is hard to see. They also irritate the gum: it turns red, swells and bleeds easily. This is gingivitis. It heals when the plaque is removed. If it goes on for years, it can turn into a disease that destroys the bone that holds the teeth.',
    'Once a day, best before you go to bed, ease the floss gently into each gap. Curve it round one tooth like a C, slide it up and down to just under the edge of the gum, then do the same on the neighbour. Use a clean piece for the next gap. Small brushes made for the gaps do the same job.',
    'How sure are scientists? A large review of trials in 2019 found that brushing and flossing together may reduce gingivitis more than brushing alone, and called the evidence weak because the trials were short and small. Gums that bleed for more than a week or two are a reason to see a dentist.',
  ],
  further: [
    'Deep in plaque there is little oxygen. The bacteria there break down sugar without it, and lactic acid is left: C₆H₁₂O₆ → 2CH₃CH(OH)COOH. This is the same acid that builds up in a muscle in a hard sprint. Plaque is a biofilm: the bacteria make a sticky net that holds them together, and saliva and mouthwash hardly get into it. Rubbing breaks it up, and that is what the brush and the floss do.',
    'A red, swollen gum is the body defending itself. The small blood vessels widen and their walls let more fluid through. White blood cells move out of the blood into the gum and take in bacteria. When this goes on for years, it also damages the body’s own tissue.',
  ],
  diagram: 'body-floss.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A back tooth has five surfaces to clean. A brush cleans three of them well. What percentage of the surfaces is still covered in plaque?',
      answer: 40,
      tolerance: 0.5,
      unit: '%',
      feedback: 'Two of the five surfaces are left: 2 ÷ 5 × 100 = 40%. They are the two sides that face the neighbouring teeth, and only floss or a small brush for the gaps gets there.',
    },
    {
      kind: 'mcq',
      prompt: 'Aisha starts to floss, and her gums bleed a little on the first days. What is the most likely reason?',
      options: [
        'Floss always cuts the gum, so she should stop',
        'Her gums are inflamed where plaque was left between the teeth',
        'She has brushed her teeth too often',
        'The floss has removed the enamel',
      ],
      answer: 1,
      feedback: 'Plaque between the teeth inflames the gum, and an inflamed gum bleeds easily. With gentle flossing every day the plaque goes and the bleeding usually stops within a week or two. If it does not, a dentist should have a look.',
    },
  ],
};
