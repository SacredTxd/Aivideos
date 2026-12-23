// The acupuncture chart: the fourteen channels, and twenty-four of the 361 standard points. The places follow the
// World Health Organization's standard of 2008, put into plain words. What a point is used for is tradition, and
// `trials` says what fair tests have shown. Lengths are in cun: the figure is 75 cun tall, which is where the
// patient's own cun comes from.

export type ChannelId = 'LU' | 'LI' | 'ST' | 'SP' | 'HT' | 'SI' | 'BL' | 'KI' | 'PC' | 'TE' | 'GB' | 'LR' | 'GV' | 'CV';

/** the channels by their international codes, with the colour of each line on the chart */
export const CHANNELS: Record<ChannelId, { name: string; colour: string }> = {
  LU: { name: 'Lung', colour: '#6d7f92' },
  LI: { name: 'Large intestine', colour: '#8a5a2b' },
  ST: { name: 'Stomach', colour: '#c07a10' },
  SP: { name: 'Spleen', colour: '#a08a18' },
  HT: { name: 'Heart', colour: '#c23030' },
  SI: { name: 'Small intestine', colour: '#d0603a' },
  BL: { name: 'Bladder', colour: '#2f6db0' },
  KI: { name: 'Kidney', colour: '#28407e' },
  PC: { name: 'Pericardium', colour: '#9c2f6c' },
  TE: { name: 'Triple energizer', colour: '#7a4fa8' },
  GB: { name: 'Gallbladder', colour: '#2f8a5a' },
  LR: { name: 'Liver', colour: '#4d7a1e' },
  GV: { name: 'Governor vessel', colour: '#1f7f86' },
  CV: { name: 'Conception vessel', colour: '#a2442a' },
};

/** the parts of the body that the chart can show close up */
export type RegionId = 'head' | 'trunk' | 'back' | 'arm' | 'leg' | 'foot';
export const REGIONS: { id: RegionId; name: string; short: string }[] = [
  { id: 'head', name: 'Head', short: 'Head' },
  { id: 'trunk', name: 'Chest and belly', short: 'Chest' },
  { id: 'back', name: 'Back', short: 'Back' },
  { id: 'arm', name: 'Forearm and hand', short: 'Hand' },
  { id: 'leg', name: 'Lower leg', short: 'Leg' },
  { id: 'foot', name: 'Ankle and foot', short: 'Foot' },
];

/** the drawings: the whole figure from the front and the back, and close pictures of an arm and a foot */
export type DrawingId = 'front' | 'rear' | 'palm' | 'hand' | 'instep' | 'inner' | 'sole';

export interface ChartPoint {
  code: string;
  channel: ChannelId;
  zh: string;
  /** with its tone marks */
  pinyin: string;
  /** how the name is written without them */
  name: string;
  where: string;
  use: string;
  /** what fair trials have shown; left out where nothing is settled */
  trials?: string;
  source?: string;
  region: RegionId;
  /** where the point is on its close-up drawing, in the drawing's own cun */
  at: { on: DrawingId; x: number; y: number };
  /** the side its label stands on, so that it does not cover another point */
  label: 'l' | 'r' | 't' | 'b';
}

export const NOT_CERTAIN = 'Not certain. This use comes from tradition, and fair trials have not settled whether a needle here helps.';
export const HANDS = 'Only trained hands use needles. This chart is for looking at, not for trying out.';

export const POINTS: ChartPoint[] = [
  {
    code: 'LU7', channel: 'LU', zh: '列缺', pinyin: 'Lièquē', name: 'Lieque', region: 'arm', at: { on: 'palm', x: 1.55, y: 10.45 }, label: 'l',
    where: 'On the thumb side of the forearm, 1.5 cun above the wrist crease.',
    use: 'Headaches and a stiff neck.',
  },
  {
    code: 'LI4', channel: 'LI', zh: '合谷', pinyin: 'Hégǔ', name: 'Hegu', region: 'arm', at: { on: 'hand', x: 1.86, y: 14.25 }, label: 'r',
    where: 'On the back of the hand, beside the middle of the index finger\'s hand bone, on the thumb side.',
    use: 'Toothache, headaches and pain in the face.',
  },
  {
    code: 'LI11', channel: 'LI', zh: '曲池', pinyin: 'Qūchí', name: 'Quchi', region: 'arm', at: { on: 'palm', x: 2.5, y: 0.15 }, label: 'r',
    where: 'At the outer end of the elbow crease, with the elbow bent.',
    use: 'Fevers and a sore elbow.',
  },
  {
    code: 'LI20', channel: 'LI', zh: '迎香', pinyin: 'Yíngxiāng', name: 'Yingxiang', region: 'head', at: { on: 'front', x: 1.3, y: 6.75 }, label: 'r',
    where: 'In the fold beside the nose, level with the middle of the nostril\'s edge.',
    use: 'A blocked nose and nosebleeds. The name means welcome fragrance.',
  },
  {
    code: 'ST25', channel: 'ST', zh: '天枢', pinyin: 'Tiānshū', name: 'Tianshu', region: 'trunk', at: { on: 'front', x: 2, y: 29.6 }, label: 'r',
    where: 'On the belly, 2 cun to the side of the navel.',
    use: 'Constipation and diarrhoea.',
    trials: 'The trials disagree. For irritable bowel syndrome, a review in 2012 found real needles no better than sham needles. One in 2026 found them better, but its trials differed a lot from each other. In one large trial on severe constipation, needles with a weak electric current at this and other points helped more patients than sham needles did.',
    source: 'Trials: Cochrane review 2012 and Gastroenterology 2026, irritable bowel syndrome · Liu and others, Annals of Internal Medicine 2016, constipation',
  },
  {
    code: 'ST36', channel: 'ST', zh: '足三里', pinyin: 'Zúsānlǐ', name: 'Zusanli', region: 'leg', at: { on: 'front', x: 5.25, y: 57.9 }, label: 'r',
    where: '3 cun below the knee-eye, one finger-breadth outside the front edge of the shin bone.',
    use: 'Stomach trouble and tiredness.',
  },
  {
    code: 'SP6', channel: 'SP', zh: '三阴交', pinyin: 'Sānyīnjiāo', name: 'Sanyinjiao', region: 'foot', at: { on: 'inner', x: 0.85, y: -2.6 }, label: 'r',
    where: 'On the inner side of the leg, 3 cun above the tip of the ankle bone, just behind the shin bone.',
    use: 'Period pain and poor sleep. Three channels meet here, which is what the name says.',
    trials: 'For period pain, there is not enough good evidence to say whether needles or pressure help.',
    source: 'Trials: Cochrane review 2016, period pain',
  },
  {
    code: 'HT7', channel: 'HT', zh: '神门', pinyin: 'Shénmén', name: 'Shenmen', region: 'arm', at: { on: 'palm', x: -1.2, y: 12 }, label: 'r',
    where: 'On the wrist crease, towards the little finger side, just inside the tendon there.',
    use: 'Worry and poor sleep. The name means spirit gate.',
    trials: 'For trouble sleeping, the trials have not been good enough to say yes or no.',
    source: 'Trials: Cochrane review 2012, insomnia',
  },
  {
    code: 'SI3', channel: 'SI', zh: '后溪', pinyin: 'Hòuxī', name: 'Houxi', region: 'arm', at: { on: 'hand', x: -1.93, y: 14.8 }, label: 'l',
    where: 'On the little finger side of the hand, just above the knuckle, where a crease ends when the hand makes a loose fist.',
    use: 'A stiff neck and headaches at the back of the head.',
  },
  {
    code: 'BL23', channel: 'BL', zh: '肾俞', pinyin: 'Shènshū', name: 'Shenshu', region: 'back', at: { on: 'rear', x: 1.5, y: 27.6 }, label: 'r',
    where: 'On the lower back, 1.5 cun to the side of the spine, level with the second bone of the lower back.',
    use: 'Lower back pain.',
    trials: 'For lower back pain that lasts, real needles did not do clearly better than sham needles.',
    source: 'Trials: Cochrane review 2020, chronic low back pain',
  },
  {
    code: 'BL40', channel: 'BL', zh: '委中', pinyin: 'Wěizhōng', name: 'Weizhong', region: 'leg', at: { on: 'rear', x: 4.3, y: 54.2 }, label: 'l',
    where: 'In the middle of the crease at the back of the knee.',
    use: 'Pain in the back and the knee.',
  },
  {
    code: 'KI1', channel: 'KI', zh: '涌泉', pinyin: 'Yǒngquán', name: 'Yongquan', region: 'foot', at: { on: 'sole', x: 0.1, y: 4.9 }, label: 'r',
    where: 'On the sole, a third of the way from the toes to the heel, in the hollow that forms when the toes curl.',
    use: 'Bringing round somebody who has fainted. The name means gushing spring.',
    trials: 'Not certain, so do not rely on it. If somebody collapses and does not wake up, call 995 for an ambulance.',
    source: 'Emergency number: Singapore Civil Defence Force',
  },
  {
    code: 'KI3', channel: 'KI', zh: '太溪', pinyin: 'Tàixī', name: 'Taixi', region: 'foot', at: { on: 'inner', x: 1.05, y: 0.35 }, label: 'r',
    where: 'In the hollow between the inner ankle bone and the Achilles tendon.',
    use: 'A sore throat, ringing in the ears and lower back pain.',
  },
  {
    code: 'PC6', channel: 'PC', zh: '内关', pinyin: 'Nèiguān', name: 'Neiguan', region: 'arm', at: { on: 'palm', x: 0, y: 10 }, label: 'r',
    where: 'On the inside of the forearm, 2 cun above the wrist crease, between the two tendons.',
    use: 'Feeling sick and vomiting.',
    trials: 'The best-tested point on the chart. After an operation, fewer patients felt sick when it was pressed or needled than with a sham treatment. The reviewers call the evidence low in certainty, so it may help.',
    source: 'Trials: Cochrane reviews 2015 and 2025, sickness after operations',
  },
  {
    code: 'TE5', channel: 'TE', zh: '外关', pinyin: 'Wàiguān', name: 'Waiguan', region: 'arm', at: { on: 'hand', x: 0, y: 10 }, label: 'r',
    where: 'On the back of the forearm, 2 cun above the wrist crease, between the two bones.',
    use: 'Fevers and headaches. It lies just opposite Neiguan.',
  },
  {
    code: 'GB20', channel: 'GB', zh: '风池', pinyin: 'Fēngchí', name: 'Fengchi', region: 'head', at: { on: 'rear', x: 1.55, y: 8.9 }, label: 'l',
    where: 'At the back of the neck, just under the skull, in the hollow between two neck muscles.',
    use: 'Headaches and a stiff neck.',
    trials: 'For migraine, headaches at least halved in about 50 of 100 people with real needles and 41 of 100 with sham needles, a small difference.',
    source: 'Trials: Cochrane review 2016, migraine (treatments used several points)',
  },
  {
    code: 'GB34', channel: 'GB', zh: '阳陵泉', pinyin: 'Yánglíngquán', name: 'Yanglingquan', region: 'leg', at: { on: 'front', x: -6.2, y: 56.6 }, label: 'r',
    where: 'On the outer side of the lower leg, in the hollow in front of and below the top of the thin leg bone.',
    use: 'Knee pain and stiff muscles.',
    trials: 'For worn knees, the gain over sham needles was too small for most patients to notice.',
    source: 'Trials: Cochrane review 2010, osteoarthritis (treatments used several points)',
  },
  {
    code: 'LR3', channel: 'LR', zh: '太冲', pinyin: 'Tàichōng', name: 'Taichong', region: 'foot', at: { on: 'instep', x: 0.85, y: 4.7 }, label: 'r',
    where: 'On the top of the foot, in the hollow between the bones of the first and second toes.',
    use: 'Headaches and dizziness.',
  },
  {
    code: 'GV14', channel: 'GV', zh: '大椎', pinyin: 'Dàzhuī', name: 'Dazhui', region: 'back', at: { on: 'rear', x: 0, y: 12.9 }, label: 'r',
    where: 'On the midline at the base of the neck, just below the bone that sticks out most.',
    use: 'Fevers and a stiff neck.',
  },
  {
    code: 'GV20', channel: 'GV', zh: '百会', pinyin: 'Bǎihuì', name: 'Baihui', region: 'head', at: { on: 'front', x: 0, y: 0.35 }, label: 'r',
    where: 'On the top of the head, on the midline, 5 cun behind the front hairline.',
    use: 'Headaches and stress. The name means hundred meetings.',
  },
  {
    code: 'GV26', channel: 'GV', zh: '水沟', pinyin: 'Shuǐgōu', name: 'Shuigou', region: 'head', at: { on: 'front', x: 0, y: 7.35 }, label: 'l',
    where: 'In the groove between the nose and the upper lip. Many people know it as Renzhong (人中).',
    use: 'Pressed with a thumbnail to bring round somebody who has fainted.',
    trials: 'Not certain, so do not rely on it. If somebody collapses and does not wake up, call 995 for an ambulance.',
    source: 'Emergency number: Singapore Civil Defence Force',
  },
  {
    code: 'CV4', channel: 'CV', zh: '关元', pinyin: 'Guānyuán', name: 'Guanyuan', region: 'trunk', at: { on: 'front', x: 0, y: 32.6 }, label: 'l',
    where: 'On the midline of the belly, 3 cun below the navel.',
    use: 'Tiredness and bladder trouble.',
  },
  {
    code: 'CV12', channel: 'CV', zh: '中脘', pinyin: 'Zhōngwǎn', name: 'Zhongwan', region: 'trunk', at: { on: 'front', x: 0, y: 25.6 }, label: 'r',
    where: 'On the midline of the belly, 4 cun above the navel.',
    use: 'Stomach ache. The name means middle of the stomach.',
  },
  {
    code: 'CV17', channel: 'CV', zh: '膻中', pinyin: 'Dànzhōng', name: 'Danzhong', region: 'trunk', at: { on: 'front', x: 0, y: 18.9 }, label: 'r',
    where: 'On the midline of the chest, level with the fourth space between the ribs.',
    use: 'A tight chest and coughs.',
    trials: 'Not certain, so do not rely on it. A tight chest or trouble breathing can be an emergency: call 995 for an ambulance.',
    source: 'Emergency number: Singapore Civil Defence Force',
  },
];

/** Points whose code, name (with or without tones, with or without spaces) or Chinese characters hold what was typed. */
export function findPoints(text: string): ChartPoint[] {
  const plain = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f\s-]/g, '').toLowerCase();
  const q = plain(text);
  if (!q) return POINTS;
  return POINTS.filter((p) => [p.code, p.name, p.pinyin, p.zh, CHANNELS[p.channel].name, p.code === 'GV26' ? 'Renzhong人中' : ''].some((s) => plain(s).includes(q)));
}
