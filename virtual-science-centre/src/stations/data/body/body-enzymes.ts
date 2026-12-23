// The amylase bench at the start of the small intestine (Body hall, station 3).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/**
 * The figures of the bench. They are model values: real amylase from saliva works best at about body
 * temperature, but how long a tube of starch takes depends on how much enzyme and starch are in it.
 */
export const ENZYME = {
  /** the three water baths, in °C: ice, body temperature and hot */
  cold: 5,
  optimum: 37,
  hot: 80,
  /** minutes for the starch to be digested at the optimum temperature */
  warmTime: 4,
  /** below the optimum the rate falls tenfold for every this many degrees: at 5 °C it is a tenth of the rate at 37 °C */
  tenfold: 32,
  /** at and above this temperature, in °C, the model's amylase is denatured */
  denatures: 60,
  /** the clock stops this many minutes after the amylase is added */
  end: 10,
  /** the second clock, for the two tubes moved into the 37 °C bath, stops here */
  endMoved: 6,
  /** real seconds for one minute of the bench's clock */
  secondsPerMinute: 2.5,
} as const;

export const station: Station = {
  id: 'body-enzymes',
  hall: 'body',
  number: 3,
  title: 'Why does bread start to taste sweet as you chew it?',
  position: ringOf(ANCHORS['body-enzymes']),
  syllabus: [
    { subject: 'Biology', code: 'K325', topic: 3, note: 'Biological molecules: enzymes as biological catalysts, the lock and key hypothesis, the effect of temperature on the rate of an enzyme-catalysed reaction' },
    { subject: 'Biology', code: 'K325', topic: 4, note: 'Nutrition in humans: the digestion of starch by amylase' },
  ],
  sim: 'body-enzymes',
  tryIt: 'Press the red plunger to add amylase to the three tubes of starch solution. Carry the dropper from a tube to the spotting tile: iodine solution turns blue-black while starch is there. Which tube loses its starch first? Then lift the cold tube and the hot tube into the 37 °C bath and test them again. Last, offer the pieces to the two big models of the enzyme.',
  explain: [
    'Bread is mostly starch. Your saliva contains the enzyme amylase, which digests starch to maltose. Maltose is a sugar, which is why bread starts to taste sweet as you chew it.',
    'Enzymes are proteins that function as biological catalysts: they speed up chemical reactions and are not used up, so one enzyme molecule can act again and again. Each enzyme has an active site, and the shape of its substrate is complementary to it, as a key fits a lock. Starch fits the active site of amylase and forms an enzyme-substrate complex; the products then leave. A protein molecule does not fit, so amylase cannot digest it: enzymes are specific.',
    'Temperature changes the rate. In the cold, the enzyme and substrate molecules move slowly and collide less often, so the reaction is slow: the enzyme is less active, but it is not damaged and works again when it is warmed. The rate is highest at the optimum temperature, about 37 °C for this amylase. Above the optimum the enzyme is denatured: the shape of its active site changes, the substrate no longer fits, and cooling does not change it back.',
    'Other enzymes finish the work further along the gut. Maltase digests maltose to glucose. Proteases digest proteins to polypeptides and then to amino acids. Lipase digests fats to fatty acids and glycerol. (The times on this bench are model values, and its clock is speeded up.)',
  ],
  diagram: 'body-enzymes.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'In another test with amylase, all the starch was digested in 3 minutes at 35 °C and in 12 minutes at 15 °C. How many times as fast was the reaction at 35 °C as at 15 °C?',
      answer: 4,
      tolerance: 0,
      unit: 'times',
      feedback: 'The same amount of starch was digested each time, so the shorter the time, the faster the reaction. 12 min ÷ 3 min = 4: the reaction was 4 times as fast at 35 °C. Warmer enzyme and substrate molecules move faster and collide more often.',
    },
    {
      kind: 'mcq',
      prompt: 'A tube of starch and amylase kept at 5 °C digested its starch once it was moved to 37 °C. A tube kept at 80 °C still did not. Why?',
      options: [
        'At 5 °C the amylase was denatured, but warming repaired its active site',
        'At 80 °C the amylase was used up, because enzymes are used up faster when they are hot',
        'At 5 °C the amylase was only less active; at 80 °C it was denatured, and the shape of its active site had changed for good',
        'At 80 °C the starch was destroyed, so there was nothing left for the amylase to digest',
      ],
      answer: 2,
      feedback: 'Cold only slows an enzyme down: its active site keeps its shape, so it works again when it is warmed. Heating above the optimum temperature denatures it: the active site changes shape, starch no longer fits, and cooling does not change it back. The iodine still turned blue-black, so the starch was still there. Enzymes are not used up.',
    },
  ],
};
