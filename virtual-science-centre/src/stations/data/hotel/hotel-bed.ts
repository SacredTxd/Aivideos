// The mattress room (the Infinity Hotel, station 2): pressure = force ÷ area, on the student's own body.
//
// The sleeper is a simple model, and the page says so. The forces under the parts add up to the weight of 600 N and the
// areas add up to the area of contact; all are round figures, chosen so that the mean pressures (5000, 2000 and 1500 Pa)
// can be worked in the head. Each is an average over a whole part of the body, so it is lower than the peaks that
// pressure mats read: about 30 to 60 mmHg (4000 to 8000 Pa) on a good hospital mattress, and 147 mmHg (19 600 Pa)
// under the sacrum on a bare spine board (Lovell and Evans, quoted in a study of 20 volunteers, Utrecht University
// Repository, handle 1874/8067, chapter 5).
// What is known about real mattresses:
// - Kovacs et al., Effect of firmness of mattress on chronic non-specific low-back pain, The Lancet 2003, 362, 1599 to
//   1604: 313 adults, medium-firm against firm for 90 days. With medium-firm mattresses pain in bed and disability had
//   improved more.
// - Radwan et al., Sleep Health 2015 (24 trials), and Caggiari et al., Journal of Orthopaedics and Traumatology 2021
//   (39 articles): both reviews favour medium-firm for comfort, sleep quality and the line of the spine.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/hotel/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'hotel-bed',
  hall: 'hotel',
  number: 2,
  title: 'Which mattress is best for your back?',
  position: ringOf(ANCHORS['hotel-bed']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 5, note: 'Pressure: p = F/A' }],
  sim: 'hotel-bed',
  tryIt: 'Pick up the wooden sleeper and lay them on each of the three beds. The screens show how hard each part of the body is pressed, and the line shows the spine. Then hang the gold ribbon on the best bed for this sleeper.',
  explain: [
    'Pressure is the force acting per unit area: p = F/A. The sleeper weighs 600 N on every bed. Only 0.12 m² of the body touches the hard board, so the mean pressure is 600 N ÷ 0.12 m² = 5000 Pa. The medium mattress gives way until 0.30 m² touches, which makes 2000 Pa. The very soft one touches 0.40 m², which makes 1500 Pa.',
    'The mean hides the worst places. On the board the heels press with only 48 N, but on 0.006 m², so the pressure there is 48 N ÷ 0.006 m² = 8000 Pa. At the hips it is 252 N ÷ 0.036 m² = 7000 Pa. The medium mattress brings the hips down to 180 N ÷ 0.072 m² = 2500 Pa. Pressing on the same bony spot for hours can harm the skin, so nurses often turn patients who cannot turn over by themselves.',
    'Low pressure is not everything. In the very soft mattress the hips sank 16 cm and the shoulders 8 cm, so the spine sagged by 8 cm. The medium one held the hips within 1 cm of the shoulders and also held up the small of the back, where the board left a gap. For this sleeper the medium mattress was the best of both.',
    'Is medium best for everyone? No single mattress is. In a trial from 2003, 313 adults with long-lasting low back pain slept on firm or medium-firm mattresses. After 90 days those on medium-firm ones had improved more. But people differ in weight, in shape and in how they lie, so comfort counts too. Our sleeper is a simple model with round numbers, who only lies on their back. If your own back keeps hurting, see a doctor.',
  ],
  diagram: 'hotel-bed.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A sleeper with a weight of 600 N lies on a mattress, and 0.25 m² of the body touches it. What is the mean pressure on the body, in pascals?',
      answer: 2400,
      tolerance: 5,
      unit: 'Pa',
      feedback: 'p = F/A = 600 N ÷ 0.25 m² = 2400 Pa. The area is between that of the medium mattress (0.30 m²) and that of the hard board (0.12 m²), so the pressure is between 2000 Pa and 5000 Pa.',
    },
    {
      kind: 'mcq',
      prompt: 'On a hard floor the heels soon hurt, although they carry only a small part of the weight. Why?',
      options: [
        'The floor makes the body heavier',
        'The force on the heels is the largest of all the parts',
        'The force acts on a very small area, so the pressure is large',
        'The force acts on a very small area, so the pressure is small',
      ],
      answer: 2,
      feedback: 'Pressure = force ÷ area. On the board the heels carried 48 N and the hips 252 N, but the heels touched on only 0.006 m², so their pressure was larger: 8000 Pa against 7000 Pa.',
    },
  ],
};
