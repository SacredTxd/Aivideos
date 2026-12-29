// Probability, relative frequency and the binomial distribution with a prize wheel (fun fair, station 9).
// Mathematics is here as enrichment: probability is in the O-Level Mathematics syllabus (K310, S2), the binomial
// distribution in H2 Mathematics (9758, topic 6.2).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/fair/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'fair-wheel',
  hall: 'fair',
  number: 9,
  title: 'Is the prize wheel fair?',
  position: ringOf(ANCHORS['fair-wheel']),
  syllabus: [{ subject: 'Mathematics', note: 'Probability of single and combined events. The binomial distribution is A-Level' }],
  sim: 'fair-wheel',
  tryIt: 'Spin the wheel, first once and then many times. Where does the share of wins settle? Then play rounds of ten spins. How often does a round give no win at all?',
  explain: [
    'The wheel has 12 equal sectors and 3 of them win. No sector is more likely than another, so the probability of a win is 3 ÷ 12 = ¼. In 200 spins you would expect about ¼ × 200 = 50 wins.',
    'Nobody can say what the next spin will do. The share of wins, also called the relative frequency, jumps up and down at first. After many spins it stays close to ¼. After 10 spins a share of 0 or 0.5 is nothing special. After 1000 spins it is nearly always between 0.22 and 0.28.',
    'The wheel remembers nothing. After five losses in a row the probability of a win is still ¼. Five losses in a row are not rare either: the spins are independent, so you multiply, and (¾)⁵ = 0.24. That happens to about one player in four.',
    'So the wheel is honest. Is it a good game? Say that a spin costs 1 token and a win pays 3. In 100 spins you pay 100 tokens, win about 25 times and get about 75 back. The stall keeps about a quarter of the tokens. A win would have to pay 4 for neither side to gain in the long run.',
  ],
  further: [
    'Count the wins X in ten spins. The number of spins is fixed, each one wins or loses, the probability is always ¼, and no spin affects another. Then X follows the binomial distribution, X ~ B(10, ¼), with P(X = r) = ¹⁰Cᵣ (¼)ʳ (¾)¹⁰⁻ʳ. For two wins this is 45 × 0.0625 × 0.1001 = 0.282. The red dots on the screen show it for every r.',
    'The mean is np = 10 × ¼ = 2.5 wins. The variance is np(1 − p) = 1.875, so the standard deviation is 1.37. Most rounds therefore give between 1 and 4 wins, but 5.6% of them give none.',
    'This lets you judge a stall without seeing inside it. A stall says “one in four wins”, and you lose 20 times out of 20. With an honest wheel the probability of that is (¾)²⁰ = 0.003, or 3 times in 1000. Either you had very bad luck or the wheel is not honest. The game “Which stall is rigged?” beside this station is about exactly that.',
  ],
  diagram: 'fair-wheel.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Another wheel has 20 equal sectors and 8 of them win. How many wins would you expect in 150 spins?',
      answer: 60,
      tolerance: 0,
      unit: 'wins',
      feedback: 'The probability of a win is 8 ÷ 20 = 0.4, and 0.4 × 150 = 60. You would hardly ever get exactly 60, but nearly always a number close to it.',
    },
    {
      kind: 'mcq',
      prompt: 'The wheel with 3 winning sectors out of 12 has just lost six times in a row. What is the probability that the next spin wins?',
      options: ['More than ¼, because a win is due', 'Exactly ¼, as before', 'Less than ¼, because the wheel is in a losing run', 'It cannot be said without more spins'],
      answer: 1,
      feedback: 'The spins are independent. The wheel has no memory, so what happened before changes nothing: 3 of the 12 sectors still win.',
    },
  ],
};
