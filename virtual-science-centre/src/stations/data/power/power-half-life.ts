// Half-life station: random decay and half-life, with 200 coins and 200 dice in place of nuclei.
// 5730 years is the half-life of carbon-14 as given in data books. The sums are worked in the model's unit test.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-half-life',
  hall: 'power',
  number: 9,
  title: 'Can you say which atom decays next?',
  position: ringOf(ANCHORS['power-half-life']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 20, note: 'Radioactivity: the random nature of radioactive decay, half-life and decay curves' }],
  sim: 'power-half-life',
  tryIt: 'Mark the five coins you think will decay first, then shake the tray and clear the heads. Plot at least four shakes. Then do the same with the dice and read their half-life from the graph.',
  explain: [
    'Each coin stands for an unstable nucleus. At every shake each coin has the same chance of showing heads, 1 in 2, whatever it did before. So nobody can say which coin goes next, and a coin that has lasted five shakes is no more likely to go at the sixth. Radioactive decay is random in the same way: no one can predict when a particular nucleus will decay, and heating the sample or squeezing it makes no difference.',
    'With a large number of nuclei the pattern is steady all the same. The half-life of a radioactive isotope is the average time taken for half of its nuclei to decay. For the coins it is one shake: 200, 100, 50, 25 on average. Your counts were near those numbers and hardly ever equal to them. In proportion they strayed most when only a few coins were left.',
    'A die has a smaller chance of decaying, 1 in 6, so 5 out of 6 are left on average after each shake. After 3 shakes 200 × (5/6)³ = 116 dice are left and after 4 shakes 200 × (5/6)⁴ = 96. The half-life lies between them, at 3.8 shakes. Every isotope has a half-life of its own: a small chance of decay means a long one.',
    'Carbon dating uses this. Living things keep taking in carbon, a tiny part of which is radioactive carbon-14 with a half-life of 5730 years. When they die they take in no more, so the carbon-14 that decays is no longer replaced. If 25 % is left, two half-lives have gone by (100 % → 50 % → 25 %), so the remains are about 2 × 5730 = 11 460 years old.',
  ],
  diagram: 'power-half-life.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A coin in the tray has landed tails up five times running. What is the chance that it decays (lands heads up) at the next shake?',
      options: ['Exactly 1 in 2, as at every shake', 'More than 1 in 2, because it is overdue', 'Less than 1 in 2, because it is a coin that lasts', 'It is certain to decay'],
      answer: 0,
      feedback: 'The coin has no memory of the earlier shakes, so its chance is still 1 in 2. A nucleus is the same: however long it has lasted, its chance of decaying in the next second does not change. That is what random means here.',
    },
    {
      kind: 'number',
      prompt: 'A piece of old wood has 12.5 % of the carbon-14 that living wood has. The half-life of carbon-14 is 5730 years. How old is the wood?',
      answer: 17190,
      tolerance: 100,
      unit: 'years',
      feedback: 'Halve until you reach 12.5 %: 100 % → 50 % → 25 % → 12.5 % is three half-lives. The age is 3 × 5730 years = 17 190 years.',
    },
  ],
};
