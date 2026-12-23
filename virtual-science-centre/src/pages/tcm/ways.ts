// The scroll of the four ways to examine a patient, 望闻问切, and three odd old stories with today's test beside
// them. History is told as history: what the books say, who wrote them and when.

export type WayId = 'look' | 'listen' | 'ask' | 'feel';

export interface Way {
  id: WayId;
  zh: string;
  pinyin: string;
  name: string;
  /** one paragraph on what is done and why, then one on where it comes from and what tests say */
  text: [string, string];
  source: string;
}

export const WAYS: Way[] = [
  {
    id: 'look',
    zh: '望',
    pinyin: 'wàng',
    name: 'Look',
    text: [
      'The physician starts before the patient says a word. How do you walk, sit and breathe? What colour is your face? Then comes the tongue: its colour, its shape and its coating.',
      'The oldest book of tongue pictures that survives dates from 1341 and shows 36 tongues. Doctors everywhere look first too. Yellow eyes and skin, for example, are a sign of jaundice, when too much bilirubin builds up in the blood. In tests, though, experts who looked at the same tongue often disagreed about its finer signs.',
    ],
    source: 'Aoshi shanghan jinjing lu, 1341 (Wellcome Collection), and studies of tongue reading, 2008 and 2020',
  },
  {
    id: 'listen',
    zh: '闻',
    pinyin: 'wén',
    name: 'Listen and smell',
    text: [
      'One character, two senses: 闻 means both to hear and to smell. The physician listens for a weak voice, a wheeze or a deep cough, and notices the smell of the breath.',
      'The Huangdi Neijing, a classic about 2000 years old, pairs five sounds of the voice with five organs: shouting, laughing, singing, weeping and groaning. That is tradition, and tests have not shown it. In 1816 the French doctor René Laennec rolled up some paper to hear a patient\'s heart better. It was the first stethoscope.',
    ],
    source: 'Huangdi Neijing, and the United States National Library of Medicine on Laennec',
  },
  {
    id: 'ask',
    zh: '问',
    pinyin: 'wèn',
    name: 'Ask',
    text: [
      'What hurts, and since when? Do you sleep well? Are you thirsty? A patient knows things that nobody can see, so the physician asks.',
      'About 400 years ago the physician Zhang Jiebin put the most useful questions into a short song, so that students would not forget one. Later teachers changed its last two lines, and the ten shown here are from that version. Doctors everywhere do the same. They call it taking the history, and they learn a list of questions for it too.',
    ],
    source: 'The song of ten questions by Zhang Jiebin (1563 to 1640)',
  },
  {
    id: 'feel',
    zh: '切',
    pinyin: 'qiè',
    name: 'Feel the pulse',
    text: [
      'Three fingers rest on the wrist, over the artery, at places called cun, guan and chi. The patient\'s wrist lies on a small cushion. Museums keep pottery ones more than a thousand years old.',
      'In the third century Wang Shuhe wrote a whole book about the pulse, with 24 kinds, such as floating, slippery and tight. Anybody can learn to count a pulse and feel whether it is steady, and doctors do so every day. When practitioners were tested on the finer kinds, they agreed only some of the time.',
    ],
    source: 'Wang Shuhe, Mai Jing, third century, the Cernuschi Museum in Paris, and studies of pulse reading',
  },
];

/** The ten questions, with the words of the song boiled down to one or two each. */
export const TEN: { name: string; icon: string }[] = [
  { name: 'Chills and fever', icon: 'M10 13.6V5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0M12 9v8M17 6h2.5M17 9.5h2.5' },
  { name: 'Sweat', icon: 'M8 4c-2.6 3.6-4 5.6-4 7.5a4 4 0 0 0 8 0C12 9.6 10.6 7.6 8 4M17 11c-1.9 2.6-3 4.2-3 5.7a3 3 0 0 0 6 0c0-1.5-1.1-3.1-3-5.7' },
  { name: 'Head and body', icon: 'M12 3a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 12 3M5.5 21v-3.5c0-3.5 2.6-5.5 6.5-5.5s6.5 2 6.5 5.5V21' },
  { name: 'Toilet', icon: 'M6 3h5v9H6zM5 12h14c0 3.6-2.4 5.6-5 6.2V21H9v-3c-2.4-.8-4-2.8-4-6' },
  { name: 'Food and drink', icon: 'M3 12h18c0 4.3-2.9 7-6 7.8V21H9v-1.2C5.9 19 3 16.3 3 12M8 9l7-6M11.5 9 18 4' },
  { name: 'Chest', icon: 'M12 4v16M12 7C8.5 6 5.5 7.5 5 11M12 7c3.5-1 6.5.5 7 4M12 11.5c-3-1-5.5 0-6.2 3M12 11.5c3-1 5.5 0 6.2 3M12 16c-2-.7-4 0-4.7 2.2M12 16c2-.7 4 0 4.7 2.2' },
  { name: 'Hearing', icon: 'M7 10a5.5 5.5 0 1 1 10.3 2.7c-1.3 2.1-2.9 2.6-2.9 4.8a3 3 0 0 1-5.5 1.7M10 10.5a2.5 2.5 0 1 1 4 2c-1 .8-1.5 1.2-1.5 2.3' },
  { name: 'Thirst', icon: 'M6 4h12l-1.5 16h-9zM6.7 11c1.8-1.2 3.5-1.2 5.3 0s3.5 1.2 5.3 0' },
  { name: 'Past illness', icon: 'M12 21a9 9 0 1 0-8.5-6M3 10v5h5M12 7v5.5l3.5 2' },
  { name: 'What set it off', icon: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13M15.5 15.5 21 21M8.7 8.8a2 2 0 1 1 2.6 2.2c-.6.3-.8.6-.8 1.3M10.5 14v.1' },
];

export interface OldTale {
  id: 'sweet' | 'son' | 'king';
  title: string;
  text: string;
  source: string;
}

export const TALES: OldTale[] = [
  {
    id: 'sweet',
    title: 'The sweet clue',
    text: 'Some patients were always thirsty and passed water all day. The illness was called xiaoke (消渴). A Chinese book of the year 752 by Wang Tao, quoting an older book, adds an odd detail: their urine was sweet. It does not say who tasted it! In England, Thomas Willis wrote the same in the 1670s, and in 1776 Matthew Dobson showed that the sweetness was sugar. It sounds very much like what we now call diabetes.',
    source: 'Wang Tao, Waitai Miyao, 752, and the Science History Institute',
  },
  {
    id: 'son',
    title: 'A good son\'s worry',
    text: 'Yu Qianlou (庾黔娄) is one of the Twenty-four Filial Exemplars, old stories about people who cared for their parents. A doctor tells Yu that a bitter taste would be a good sign and a sweet taste a bad one, so Yu tastes his sick father\'s stool. It is sweet, and he is very worried. The story was told to praise a son\'s love. It is not a medical test.',
    source: 'The Twenty-four Filial Exemplars',
  },
  {
    id: 'king',
    title: 'A king\'s trick',
    text: 'King Goujian of Yue lost a war and had to serve King Fuchai of Wu. When Fuchai fell ill, the story says, Goujian tasted his stool and cheerfully promised him that he would get well. Fuchai was so touched that he let Goujian go home. Years later Goujian came back with an army and beat him. The story was written down about 500 years after they lived, so nobody can be sure of it. It is a tale about power.',
    source: 'Wu Yue Chunqiu, about the first century',
  },
];

export const TODAY = {
  title: 'Today: dip, do not sip',
  text: 'Nobody needs to taste anything now. The pad on this strip holds an enzyme that reacts with glucose, and a dye that changes colour when it does.',
  /** what is in each cup (made up), and what the pad shows */
  cups: [
    { name: 'Cup 1', glucose: 0, says: 'Cup 1: the pad keeps its colour, so there is no glucose to see.' },
    { name: 'Cup 2', glucose: 2, says: 'Cup 2: the pad turns brown. There is a lot of glucose, and nobody had to taste it.' },
  ],
  /** the colours beside the strip: none, some, a lot */
  key: [
    { name: 'None', colour: '#7cc7c4' },
    { name: 'Some', colour: '#86a34a' },
    { name: 'A lot', colour: '#7b4a1f' },
  ],
  close: 'Medicine keeps what passes its tests. The sweet clue passed, and it became this strip. The other two stayed stories.',
  note: 'The cups are made up, and real strips have their own colours. Only a doctor can say whether somebody has diabetes.',
} as const;
