// The wall of the small intestine, to build by hand on the landing of the giant small intestine (Body hall, station 9).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/**
 * How many times bigger each step makes the surface: measured averages for the human small intestine from Helander
 * and Fändriks, "Surface area of the digestive tract - revisited", Scandinavian Journal of Gastroenterology 49
 * (2014) 681 to 689. Their folds give 1.57 times, their villi 6.5 times and their microvilli 13 times, and a tube 2.91 m
 * long and 2.5 cm across then has a surface of about 30 m². Older textbooks give 3, 10 and 20 times (600 times in all).
 * `flat` is a model value: the part of the meal that a flat wall would absorb in the time the meal takes to pass.
 */
export const AREA = { folds: 1.6, villi: 6.5, microvilli: 13, flat: 0.02 } as const;

export const station: Station = {
  id: 'body-villi',
  hall: 'body',
  number: 9,
  title: 'Why is the wall of the small intestine folded?',
  position: ringOf(ANCHORS['body-villi']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 4, note: 'Nutrition in humans: absorption in the small intestine, the villi, their capillaries and their lacteals' }],
  sim: 'body-villi',
  tryIt: 'Pour the jug of digested food over the flat wall and see how much is absorbed. Then build the wall up with your hands: pull up the folds, set villi on them, and give their cells microvilli. Pour the same meal over each wall and compare the four bars.',
  explain: [
    'Digested food is absorbed through the wall of the small intestine. The larger the surface of the wall, the more food is absorbed in the same time. Folds, finger-like villi, and the microvilli on the cells of the villi all add surface.',
    'Measurements published in 2014 give about 1.6 times for the folds, 6.5 times for the villi and 13 times for the microvilli. That makes about 30 m² in an adult. Some older books say 600 times and a far larger area.',
    'The epithelium of a villus is only one cell thick, so the food has a short way to go. Many blood capillaries carry the absorbed food away, which keeps the concentration gradient steep. The small intestine is also several metres long, so there is time to absorb the food.',
    'Glucose and amino acids pass into the blood capillaries, by diffusion and by active transport. The hepatic portal vein takes them to the liver. Fatty acids and glycerol join to form fats again in the epithelium, and the fats go into the lacteal. The percentages here come from a model: in a real body nearly all the glucose, amino acids and fats are absorbed.',
  ],
  diagram: 'body-villi.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Folds make the surface 1.6 times as large as a flat wall. Villi make that 6.5 times as large again, and microvilli 13 times as large again. How many times as large as the flat wall is the finished wall?',
      answer: 135.2,
      tolerance: 0.5,
      unit: 'times',
      feedback: 'Each step multiplies the surface that is already there: 1.6 × 6.5 × 13 = 135.2. The finished wall has about 135 times the surface of a flat one. Adding the three numbers would not work, because the villi stand on the folds and the microvilli stand on the villi.',
    },
    {
      kind: 'mcq',
      prompt: 'Which way do digested fats take from the small intestine?',
      options: [
        'Fatty acids and glycerol pass straight into the blood capillaries, together with the glucose',
        'Fatty acids and glycerol enter the epithelium, form fats again, and the fats go into the lacteal',
        'Fats pass through the wall whole and go into the hepatic portal vein',
        'Fats cannot be absorbed and go on to the large intestine',
      ],
      answer: 1,
      feedback: 'Fatty acids and glycerol diffuse into the cells of the epithelium and join to form fats again. The fats enter the lacteal in the middle of the villus. Glucose and amino acids go into the blood capillaries, and the hepatic portal vein takes them to the liver.',
    },
  ],
};
