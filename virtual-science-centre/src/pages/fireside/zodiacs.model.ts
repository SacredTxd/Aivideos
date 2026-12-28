// The two zodiacs that are told at the campfire, with no drawing in them: the twelve animals of the Chinese calendar
// and the twelve signs of a horoscope. Both are stories and calendars, not science, and the pages say so.
//
// The Chinese year starts at the new moon between 21 January and 20 February, so somebody born in January belongs to
// the animal of the year before. The dates are those of the Chinese calendar for 1950 to 2051.
import { dateOf, dayOf, DAYS, SIGNS, signAt, skyAt, SKY, sunAt } from '../../stations/sims/camp/camp-zodiac.model';

export const YEARS = { from: 1950, to: 2050 } as const;
/** days after 1 January on which the Chinese year begins, from 1950 to 2051 */
const STARTS = [
  47, 36, 26, 44, 33, 23, 42, 30, 48, 38, 27, 45, 35, 24, 43, 32, 20, 39, 29, 47, 36, 26, 45, 33, 22, 41, 30, 48, 37, 27, 46, 35, 24, 43, 32, 50, 39, 28, 47, 36, 26, 45, 34, 22, 40, 30, 49, 37, 27, 46, 35,
  23, 42, 31, 21, 39, 28, 48, 37, 25, 44, 33, 22, 40, 30, 49, 38, 27, 46, 35, 24, 42, 31, 21, 40, 28, 47, 36, 25, 43, 33, 22, 41, 30, 49, 38, 27, 45, 34, 23, 42, 31, 21, 40, 29, 47, 36, 25, 44, 32, 22, 41,
] as const;
const MONTHS = ['January', 'February'] as const;
/** The first day of a Chinese year, as "17 February". */
export function newYear(year: number): string {
  const d = STARTS[year - YEARS.from] + 1;
  return d > 31 ? `${d - 31} ${MONTHS[1]}` : `${d} ${MONTHS[0]}`;
}
/** The last day of a Chinese year, as "5 February" of the year after. */
export function lastDay(year: number): string {
  const d = STARTS[year + 1 - YEARS.from];
  return d > 31 ? `${d - 31} ${MONTHS[1]}` : `${d} ${MONTHS[0]}`;
}

export interface Animal {
  name: string;
  zh: string;
  /** the earthly branch that counts the year */
  branch: string;
  /** how it came in, in the story of the race */
  race: string;
}
export const ANIMALS: readonly Animal[] = [
  { name: 'Rat', zh: '鼠', branch: '子', race: 'It rode across the river on the Ox’s back, jumped off at the last moment and came in first.' },
  { name: 'Ox', zh: '牛', branch: '丑', race: 'It was the strongest swimmer and carried the Rat all the way. It came in second and did not complain.' },
  { name: 'Tiger', zh: '虎', branch: '寅', race: 'The current pushed it down the river, and it fought its way back to third place.' },
  { name: 'Rabbit', zh: '兔', branch: '卯', race: 'It cannot swim, so it hopped from stone to stone and then onto a floating log.' },
  { name: 'Dragon', zh: '龙', branch: '辰', race: 'It could have won, but it stopped to bring rain to a dry village and to blow the Rabbit’s log ashore.' },
  { name: 'Snake', zh: '蛇', branch: '巳', race: 'It hid round the Horse’s leg, and slipped out just before the finish.' },
  { name: 'Horse', zh: '马', branch: '午', race: 'It galloped up as one of the first, but the Snake gave it a fright and it had to let it pass.' },
  { name: 'Goat', zh: '羊', branch: '未', race: 'It found a raft and shared it with the Monkey and the Rooster.' },
  { name: 'Monkey', zh: '猴', branch: '申', race: 'It cleared the weeds out of the raft’s way.' },
  { name: 'Rooster', zh: '鸡', branch: '酉', race: 'It saw the raft first and called the other two.' },
  { name: 'Dog', zh: '狗', branch: '戌', race: 'It swims well, but it stayed in the water to play and was nearly last.' },
  { name: 'Pig', zh: '猪', branch: '亥', race: 'It got hungry, ate, fell asleep, and still arrived in time for the twelfth place.' },
];
const ELEMENTS = [['Metal', '金'], ['Water', '水'], ['Wood', '木'], ['Fire', '火'], ['Earth', '土']] as const;
const STEMS = '庚辛壬癸甲乙丙丁戊己';

/** which of the twelve animals a Chinese year has */
export const animalOf = (year: number): number => (((year - 4) % 12) + 12) % 12;
/** its element: each one lasts for two years */
export const elementOf = (year: number): (typeof ELEMENTS)[number] => ELEMENTS[Math.floor((((year % 10) + 10) % 10) / 2)];
/** its two characters, for example 丙午 for 2026: ten stems and twelve branches count to sixty before they repeat */
export const pairOf = (year: number): string => STEMS[((year % 10) + 10) % 10] + ANIMALS[animalOf(year)].branch;
/** years until the same animal with the same element comes round again: the lowest common multiple of 10 and 12 */
export const ROUND = 60;

/** what is known about the twelve animals, apart from the story */
export const FACTS: readonly { head: string; text: string }[] = [
  { head: 'A way to count years', text: 'Ten stems and twelve branches run side by side, like two gears. The same pair comes back after 60 years, the lowest common multiple of 10 and 12.' },
  { head: 'How old is it?', text: 'Wang Chong wrote down the same twelve animals as today more than 1,900 years ago. Bamboo slips from a Qin tomb at Shuihudi are older still, and there a deer stands where we have the horse.' },
  { head: 'Does the animal shape you?', text: 'No. But a belief can change what people do. In 2012, a Dragon year, women in Singapore had 1.29 children each on average, up from 1.20 the year before. The effect has grown weaker since.' },
];

/* ---------------------------------------------------------------- the twelve signs */

export interface Sign {
  name: string;
  meaning: string;
  /** the Greek or Babylonian story behind the figure */
  tale: string;
  /** its sign, drawn with a pen on a 24 x 24 grid */
  path: string;
}
const TALES: [meaning: string, tale: string, path: string][] = [
  ['the Ram', 'The ram with the golden fleece, which the hero Jason sailed out to find.', 'M4 9a4 4 0 0 1 8 0v11M12 9a4 4 0 0 1 8 0'],
  ['the Bull', 'Zeus turned himself into a white bull and carried Europa across the sea.', 'M7 15a5 5 0 1 0 10 0a5 5 0 1 0-10 0M5 4c1 5 4 6 7 6s6-1 7-6'],
  ['the Twins', 'Castor and Pollux, two brothers who would not be parted. Their names are the names of its two bright stars.', 'M5 4c4 2 10 2 14 0M5 20c4-2 10-2 14 0M9 5.3v13.4M15 5.3v13.4'],
  ['the Crab', 'A crab pinched Heracles in the foot while he fought a monster. It lost, and got a place in the sky.', 'M5 9a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M14 15a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M5 8c3-4 10-5 15-2M19 16c-3 4-10 5-15 2'],
  ['the Lion', 'The lion of Nemea, whose skin no arrow could go through. Heracles had to do without arrows.', 'M5 14a3 3 0 1 0 6 0a3 3 0 1 0-6 0M10.5 12.4C8 8 9 4 13 4s6 4 4 8-3 8 3 7'],
  ['the Maiden', 'A young woman with an ear of wheat in her hand. The bright star Spica is that ear.', 'M4 5c2 0 2 1 2 3v9M6 8c0-4 5-4 5 0v9M11 8c0-4 5-4 5 0v8c0 2 1 4 4 4M16 10c4-3 6 2 1 6l-3 3'],
  ['the Scales', 'The only sign that is not alive. Long ago these stars were the claws of the scorpion next to them.', 'M4 20h16M4 16h5.5a5 5 0 1 1 5 0H20'],
  ['the Scorpion', 'It was sent to sting the hunter Orion. That is why Orion sets when the scorpion rises, the Greeks said.', 'M3 5c2 0 2 1 2 3v9M5 8c0-4 5-4 5 0v9M10 8c0-4 5-4 5 0v8c0 3 2 3 5 3M18 16l3 3-3 3'],
  ['the Archer', 'A centaur, half man and half horse, with a drawn bow. Many people see a teapot in its stars.', 'M5 19L19 5M11 5h8v8M7 11l6 6'],
  ['the Sea Goat', 'A goat with the tail of a fish. The figure comes from Babylon and is at least 3,000 years old.', 'M4 5c3 0 3 3 3 5v6M7 10c0-6 7-6 7 0v6c0 3-2 5-4 5M14 16a3 3 0 1 1 1 2.4'],
  ['the Water Carrier', 'Ganymede, who poured the drinks for the gods.', 'M3 10l4-3 4 3 4-3 4 3 2-1.5M3 16l4-3 4 3 4-3 4 3 2-1.5'],
  ['the Fishes', 'Aphrodite and her son jumped into a river to flee from a monster, and turned into fish tied together by a cord.', 'M6 4c4 5 4 11 0 16M18 4c-4 5-4 11 0 16M5 12h14'],
];
export const ZODIAC: readonly Sign[] = SIGNS.map((name, i) => ({ name, meaning: TALES[i][0], tale: TALES[i][1], path: TALES[i][2] }));

/** the sign for a day of the year (0 for 1 January) */
export const signOn = (d: number): number => signAt(sunAt(d));
/** the constellation in front of which the Sun really stands on that day */
export const starsOn = (d: number): string => SKY[skyAt(sunAt(d))].name;
/** The days of a sign, as "21 March to 19 April" (they shift by a day from year to year). */
export function daysOf(sign: number): string {
  let first = 0;
  while (!(signOn(first) === sign && signOn((first + DAYS - 1) % DAYS) !== sign)) first++;
  let last = first;
  while (signOn((last + 1) % DAYS) === sign) last++;
  return `${dateOf(first).text} to ${dateOf(last).text}`;
}
/** on how many days of the year the Sun stands in front of the stars that a sign is named after */
export const SAME_DAYS = ((): number => {
  let n = 0;
  for (let d = 0; d < DAYS; d++) if (SKY[skyAt(sunAt(d))].sign === signOn(d)) n++;
  return n;
})();
export { dateOf, dayOf, DAYS };
