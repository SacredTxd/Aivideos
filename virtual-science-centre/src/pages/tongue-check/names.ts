// What the tongue reader calls things: the four body colours, the four coats and the four shapes, how to tell each one,
// and what Chinese medicine traditionally reads from it. Tradition is told as tradition. No picture code here.
//
// Sources for the traditional readings: PMC8757883 (principles of tongue diagnosis), PMC3515809; for what a coat is
// made of: Mayo Clinic "White tongue", Cleveland Clinic "White tongue", PubMed 40833644; for the doctors' side: NHS
// "Leukoplakia", Mayo Clinic "Geographic tongue", Cleveland Clinic "Fissured tongue"; for the words of the tradition
// (WORDS): PMC12683809 and PMC8485712 (damp and its heaviness), PMC5481792 (heat and cold are judged from sets of signs), WHO international standard terminologies on TCM, 2022 (yin cools and moistens).
export type Body = 'pale' | 'lightred' | 'red' | 'purple';
export type Coat = 'thin' | 'thick' | 'yellow' | 'peeled';
export type Shape = 'plain' | 'marks' | 'cracks' | 'swollen';
export type Feature = Body | Coat | Shape;

/** One tongue: every tongue has a body colour, a coat and a shape. */
export interface Look {
  body: Body;
  coat: Coat;
  shape: Shape;
}
/** the healthy tongue of the textbooks: light red, with a thin white coat */
export const HEALTHY: Look = { body: 'lightred', coat: 'thin', shape: 'plain' };

export interface Name {
  name: string;
  /** how to tell it */
  see: string;
  /** what tradition reads from it, to follow "Tradition reads it as" or "Tradition:" */
  reads: string;
}

export const NAMES: Record<Feature, Name> = {
  pale: { name: 'Pale', see: 'Lighter and less red than most tongues.', reads: 'too little qi and blood, or cold' },
  lightred: { name: 'Light red', see: 'A fresh light red.', reads: 'healthy' },
  red: { name: 'Red', see: 'A stronger red than most tongues.', reads: 'heat' },
  purple: { name: 'Purple', see: 'The red has a touch of blue in it.', reads: 'blood that does not flow freely' },
  thin: { name: 'Thin white coat', see: 'A light veil. The colour below shows through.', reads: 'healthy' },
  thick: { name: 'Thick white coat', see: 'A white layer that hides the colour below.', reads: 'cold, or damp' },
  yellow: { name: 'Yellow coat', see: 'The layer in the middle is yellow.', reads: 'heat' },
  peeled: { name: 'Peeled coat', see: 'Smooth, bare patches with a clear border.', reads: 'too little yin' },
  plain: { name: 'Even', see: 'A smooth edge, and only the groove down the middle.', reads: 'healthy' },
  marks: { name: 'Tooth marks', see: 'Dents in a row along both edges.', reads: 'weak spleen qi, or damp' },
  cracks: { name: 'Cracks', see: 'Lines that branch off to the sides.', reads: 'dryness, or too little yin' },
  swollen: { name: 'Swollen', see: 'So broad that it fills the mouth.', reads: 'damp' },
};

/** What tradition reads from a feature, as a sentence: the picture book and the mirror both say it like this. */
export const tradition = (f: Feature): string => `Tradition: ${NAMES[f].reads}.`;

/** The words of the tradition that mean something else in daily life, or nothing at all, each in one sentence. */
export type Word = 'qi' | 'heat' | 'cold' | 'damp' | 'yin' | 'spleen';
export const WORDS: Record<Word, string> = {
  qi: 'Qi is the body’s vital energy in this tradition.',
  heat: '“Heat” here is a group of signs, such as thirst, and not a temperature.',
  cold: '“Cold” here is a group of signs, such as feeling chilly, and not a temperature.',
  damp: '“Damp” here stands for too much moisture, which is said to make the body feel heavy.',
  yin: 'Yin is the side of the body that cools and moistens in this tradition.',
  spleen: 'The word “spleen” in Chinese medicine stands for a set of functions, such as digestion, and not only for the organ.',
};
/** The words that a reading uses. */
export const wordsIn = (f: Feature): Word[] => (Object.keys(WORDS) as Word[]).filter((w) => new RegExp(`\\b${w}\\b`).test(NAMES[f].reads));

/** What doctors and scientists say about a feature: in the notes of the picture book, and beside a result of the mirror. */
export const FACTS: Partial<Record<Feature, string>> = {
  pale: 'A very pale tongue can go with anaemia, but only a blood test can tell.',
  purple: 'A blue tongue in somebody who is short of breath is an emergency: call 995.',
  peeled: 'Bare patches that move about from day to day are called a geographic tongue, which is harmless.',
  marks: 'A tongue that presses against the teeth keeps their marks for a while.',
  cracks: 'Many healthy people have cracks in their tongue.',
};

export const BODIES: readonly Body[] = ['pale', 'lightred', 'red', 'purple'];
export const COATS: readonly Coat[] = ['thin', 'thick', 'yellow', 'peeled'];
export const SHAPES: readonly Shape[] = ['plain', 'marks', 'cracks', 'swollen'];

/** The three things to look at, for the pages of the picture book. */
export const GROUPS = [
  {
    id: 'body',
    tab: 'Colour',
    list: BODIES,
    note: `Blood in many tiny vessels gives a tongue its colour. ${FACTS.pale} In one study of 729 tongues the average colours of the classes differed only a little. ${FACTS.purple} The drawings here use stronger colours than life.`,
  },
  {
    id: 'coat',
    tab: 'Coat',
    list: COATS,
    note: `The coat is made of dead cells, bits of food and bacteria, caught between the tiny bumps on the tongue. Coffee, tea and sweets stain it for a while. ${FACTS.peeled}`,
  },
  {
    id: 'shape',
    tab: 'Shape',
    list: SHAPES,
    note: `${FACTS.marks} ${FACTS.cracks} A tongue that swells up suddenly can be an allergic reaction, which is an emergency: call 995. ${WORDS.spleen}`,
  },
] as const;

/** The last line of everything the mirror says. */
export const ASK = 'If something worries you, ask a doctor or a registered TCM physician.';

const lower = (s: string): string => s[0].toLowerCase() + s.slice(1);
/** What to say when a tongue lands on its name. */
export const tell = (f: Feature): string => `${NAMES[f].name}. ${NAMES[f].see} Tradition reads it as ${NAMES[f].reads}.`;
/** The name of a tongue with two features: "Red, yellow coat". */
export const both = (a: Feature, b: Feature): string => `${NAMES[a].name}, ${lower(NAMES[b].name)}`;
