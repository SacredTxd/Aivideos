// The bronze figure and the fair test (the Chinese medicine hall, station 2).
//
// Enrichment: it teaches how a claim is tested, not a topic of the syllabus. Where the facts come from:
// - Two bronze figures cast by Wang Weiyi in 1027, 657 marked points, yellow wax and water (some accounts say
//   mercury) for examinations: the usual account in histories of Chinese medicine (e.g. China Culture's entry on
//   the bronze figure for teaching acupuncture; the Library of Congress note on his illustrated manual).
// - The places of the three points: the WHO standard point locations (LI4, PC6, ST36), with the finger-breadth
//   from the shin's front edge that Chinese textbooks use for Zusanli. The two wrong spots beside each right one
//   (`spots`) are invented: slips a beginner might make.
// - The response rates of about 30%, 42.5% and 50%: Vickers and Linde, JAMA 2014;311(9):955-956, summing up the
//   meta-analysis by Vickers and colleagues, Archives of Internal Medicine 2012;172(19):1444-1453 (29 trials,
//   17 922 patients). A response there is pain cut by half or more. The authors worked the three rates out from the
//   average differences between the groups, for a typical trial; they are not a count of patients.
// - Registration in Singapore: the Traditional Chinese Medicine Practitioners Act (TCM Practitioners Board).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/tcm/layout';
import type { Station } from '../../types';

export type PointId = 'hegu' | 'neiguan' | 'zusanli';

/** the parts of the bronze figure a point can be on */
export type PartId = 'hand' | 'forearm' | 'leg';

export interface ExamPoint {
  id: PointId;
  /** its number in the international standard */
  code: string;
  zh: string;
  name: string;
  /** the part of the body to look at more closely */
  part: PartId;
  /** where it is, as an examiner would put it */
  where: string;
  /** where the 0 of the brass strip goes, or null where no measuring is needed */
  zeroAt: string | null;
  /** the tag on the landmark */
  landmark: string;
  /**
   * The place, in cun from the landmark: `along` the limb and `across` it. For Hegu the landmark is the middle of
   * the index finger's hand bone; for Neiguan, the middle of the wrist crease; for Zusanli, the shin's front edge
   * level with the knee-eye.
   */
  along: number;
  across: number;
  /** how far out still counts, in cun (generous: a thumb on a phone has to manage it) */
  slackAlong: number;
  slackAcross: number;
  /** words for the four ways to move: further along, back along, further across, back across */
  ways: [string, string, string, string];
  /** three marked spots, A to C, for anyone who cannot point: one is right, two are slips a beginner might make */
  spots: { along: number; across: number }[];
}

/** The examination: three points found by body measures. */
export const EXAM: { points: ExamPoint[]; cun: number; strip: number } = {
  /** one cun on this figure, in metres: the width of the figure's own thumb */
  cun: 0.022,
  /** the strip is marked from 0 to this many cun */
  strip: 4,
  points: [
    {
      id: 'hegu',
      code: 'LI4',
      zh: '合谷',
      name: 'Hegu',
      part: 'hand',
      where: 'On the back of the hand, beside the middle of the index finger\'s hand bone, on the thumb side',
      zeroAt: null,
      landmark: 'Index finger',
      along: 0,
      across: 0.5,
      slackAlong: 0.55,
      slackAcross: 0.42,
      ways: ['towards the fingertips', 'towards the wrist', 'towards the thumb', 'away from the thumb'],
      // too near the wrist; right; on the wrong side of the bone
      spots: [{ along: -1.25, across: 0.1 }, { along: 0, across: 0.5 }, { along: 0.2, across: -0.75 }],
    },
    {
      id: 'neiguan',
      code: 'PC6',
      zh: '内关',
      name: 'Neiguan',
      part: 'forearm',
      where: 'On the inside of the forearm, 2 cun above the wrist crease, between the two tendons',
      zeroAt: 'on the wrist crease',
      landmark: 'Wrist crease',
      along: 2,
      across: 0,
      slackAlong: 0.45,
      slackAcross: 0.4,
      ways: ['up the arm, towards the elbow', 'down the arm, towards the wrist', 'towards the thumb side', 'towards the little finger side'],
      // measured too short; beside the tendons and not between them; right
      spots: [{ along: 1, across: 0 }, { along: 2, across: 0.7 }, { along: 2, across: 0 }],
    },
    {
      id: 'zusanli',
      code: 'ST36',
      zh: '足三里',
      name: 'Zusanli',
      part: 'leg',
      where: '3 cun below the knee-eye, one finger-breadth outside the front edge of the shin bone',
      zeroAt: 'level with the knee-eye, the hollow just below the kneecap on its outer side',
      landmark: 'Knee-eye',
      along: 3,
      across: 0.8,
      slackAlong: 0.5,
      slackAcross: 0.45,
      ways: ['down the leg, towards the foot', 'up the leg, towards the knee', 'outwards, away from the shin bone', 'inwards, towards the shin bone'],
      // right; on the inner side of the shin; measured too short
      spots: [{ along: 3, across: 0.8 }, { along: 3, across: -0.7 }, { along: 1.4, across: 0.8 }],
    },
  ],
};

export type GroupId = 'none' | 'sham' | 'real';

/** The fair test: the average picture from the trials, as if each group had 200 patients. */
export const TRIAL = {
  patients: 200,
  groups: [
    { id: 'none', short: 'None', board: 'No needles', halved: 60 },
    { id: 'sham', short: 'Sham', board: 'Sham needles', halved: 85 },
    { id: 'real', short: 'Real', board: 'Real needles', halved: 100 },
  ] as { id: GroupId; short: string; board: string; halved: number }[],
  /** the size of the review the rates come from */
  trials: 29,
  reviewed: 17922,
  /** beads: five to a row, their width in metres, and seconds between one bead and the next */
  perRow: 5,
  bead: 0.026,
  gap: 0.019,
} as const;

export const station: Station = {
  id: 'tcm-acupuncture',
  hall: 'tcm',
  number: 2,
  title: 'How do you find out whether needles really work?',
  position: ringOf(ANCHORS['tcm-acupuncture']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 8, note: 'beyond the syllabus: pain is felt through the nervous system (co-ordination and response), and the skill here is planning a fair test with a control group' }],
  enrichment: true,
  sim: 'tcm-acupuncture',
  tryIt: 'Sit an examination like those held on the bronze figures of 1027. Three points are hidden under the wax. Find the right part of the body, measure with the brass strip, and press the spot itself: the needle goes in where you press. Then pull the three levers of the fair test, and set the brass bracket on the two columns that show what real needles in the right places add.',
  explain: [
    'One cun (寸) is the width of the patient\'s own thumb, so the measure fits every body. In 1027 the physician Wang Weiyi (王惟一) had two bronze figures cast with 657 marked points. For examinations they were covered in yellow wax and filled with water (some accounts say mercury), which ran out when the needle went into the right point. That tests whether a student can find a point. It does not show whether a needle there helps a patient. For that you need a fair test.',
    'The beads are not one single trial. They are worked out from the average results of 29 trials with 17 922 patients who had long-lasting (chronic) pain. In groups of 200 typical patients, pain would be at least halved for about 60 without acupuncture (30%), 85 with sham acupuncture (42.5%) and 100 with real acupuncture (50%). In the trials patients went into the groups by chance, to keep other variables, such as age and how bad the pain was, about the same in each.',
    'Pain often eases with time and care, so a control group without acupuncture shows what would have happened anyway. In sham acupuncture the needles do not go in properly, or go in at points that are not used, so that patients cannot tell. They get the same attention and expect to get better just as much. The acupuncturist does know which needles are real, so a small part of the difference could come from that. The difference that is left is what real needles in the right places add: 100 − 85 = 15 patients in 200, or 50% − 42.5% = 7.5 percentage points.',
    'So real needles did better than sham by a small amount, and both did better than none: much of the benefit does not depend on the exact points. Researchers still debate why, and for some conditions trials find little or no difference between real and sham. Acupuncture needles are solid steel, about 0.12 to 0.35 mm across, thinner than most hollow injection needles (commonly about 0.45 to 1.1 mm), sterile and used once. In Singapore acupuncturists must be registered with the TCM Practitioners Board. Never try it on yourself or anyone else.',
  ],
  diagram: 'tcm-acupuncture.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'In a trial, which comparison shows what putting real needles in the right places adds?',
      options: [
        'Real acupuncture compared with no acupuncture',
        'Real acupuncture compared with sham acupuncture',
        'Sham acupuncture compared with no acupuncture',
        'Real acupuncture on its own: how many patients got better',
      ],
      answer: 1,
      feedback: 'Patients in the real and the sham group both expect to get better, get the same attention and wait the same time. Only the needles and their places differ, so the difference between these two groups is down to them. Compared with no acupuncture, the expecting and the attention are mixed in as well.',
    },
    {
      kind: 'number',
      prompt: 'In another trial, 120 patients had real acupuncture and pain was at least halved for 54 of them. In the sham group it was 40%. By how many percentage points did real acupuncture do better than sham?',
      answer: 5,
      tolerance: 0.05,
      unit: 'percentage points',
      feedback: '54 ÷ 120 × 100% = 45% with real acupuncture. 45% − 40% = 5 percentage points. In 200 patients that would be 10 more people: a small difference. In one trial of this size it could easily be down to chance, which is why the results of many trials are put together.',
    },
  ],
};
