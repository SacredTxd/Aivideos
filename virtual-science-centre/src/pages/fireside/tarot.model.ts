// The tarot table: a deck of 22 picture cards drawn for this beach, what each says as the first, the second and the
// third card, and what the trick is. Cards are drawn by chance alone. The lines are written so that they fit almost
// anybody, and the words that make them fit are listed here, so that the page can mark them afterwards.
import { rng } from '../../core/math';

export interface Tarot {
  id: string;
  name: string;
  /** what the card stands for, in a few words */
  word: string;
  /** as the first card (behind you), the second (now) and the third (ahead) */
  says: readonly [string, string, string];
}
export const PLACES = ['Behind you', 'Right now', 'Ahead of you'] as const;

const card = (id: string, name: string, word: string, past: string, now: string, next: string): Tarot => ({ id, name, word, says: [past, now, next] });
export const DECK: readonly Tarot[] = [
  card('fool', 'The Fool', 'A first step', 'Not long ago you began something without knowing how it would go.', 'Sometimes you would like to just start, without a plan.', 'Something new is waiting. You may feel a little silly at first.'),
  card('magician', 'The Magician', 'What you can do', 'You once surprised somebody with a thing you are good at.', 'You have more skills than you usually show.', 'Soon you may need a talent that you do not use much.'),
  card('priestess', 'The High Priestess', 'A quiet voice', 'At times you knew the answer and did not say it.', 'You notice more than other people think.', 'Before long, listening will help you more than talking.'),
  card('empress', 'The Empress', 'Care', 'Somebody has looked after you more than you told them.', 'There is somebody you care about more than you show.', 'Something you look after will grow, if you give it time.'),
  card('emperor', 'The Emperor', 'Order', 'You have had to follow a rule that you did not like.', 'Part of you likes order, even if your room does not show it.', 'Sometimes you will have to decide for others as well.'),
  card('teacher', 'The Teacher', 'Advice', 'Somebody once said a thing to you that you still remember.', 'You have a question that you have not asked yet.', 'Good advice may come from somebody you do not expect.'),
  card('crossroads', 'The Crossroads', 'A choice', 'You have sometimes wondered whether you chose rightly.', 'There is a decision that you keep putting off.', 'You will have to choose between two things that are both good.'),
  card('boat', 'The Boat', 'Getting on', 'You have finished something that you nearly gave up.', 'You are busier than you would like to be.', 'Things will move faster soon. Hold on to what matters to you.'),
  card('strength', 'Strength', 'Patience', 'You stayed calm once, although you did not feel calm.', 'You are stronger than you feel on some days.', 'Something will need patience more than force.'),
  card('hermit', 'The Hermit', 'Time alone', 'Now and then you have needed to be by yourself.', 'You like company, but not all the time.', 'A little time alone will do you good.'),
  card('wheel', 'The Wheel', 'Luck turns', 'Something once went better than you expected.', 'Some things are not going your way at the moment, and some are.', 'Your luck will turn, as it always does.'),
  card('justice', 'Justice', 'Fairness', 'You were once blamed for something that was not your fault.', 'It bothers you when something is not fair.', 'You may have to say sorry, or somebody may say it to you.'),
  card('bat', 'The Bat', 'Another way to see it', 'You have changed your mind about somebody.', 'Something looks different to you than it did a year ago.', 'Turn the problem upside down, and it may look easier.'),
  card('tide', 'The Tide', 'An ending', 'You have let go of something that you used to like.', 'Something in your life is changing, a little at a time.', 'One thing will end, and make room for another.'),
  card('temperance', 'Temperance', 'The right mix', 'You have done too much of something and paid for it later.', 'You are looking for a better balance.', 'A little less of one thing will help you.'),
  card('net', 'The Net', 'A habit', 'There was a habit that was hard to give up.', 'Something takes up more of your time than it should.', 'You can get free of it, one knot at a time.'),
  card('sandcastle', 'The Sandcastle', 'A surprise', 'A plan of yours once fell apart in a moment.', 'You worry about something that may never happen.', 'Something will not go to plan. Often that is how a better plan starts.'),
  card('star', 'The Star', 'Hope', 'Something you hoped for came true, though not quite as you thought.', 'You have a dream that you have told to few people.', 'There is good reason to hope.'),
  card('moon', 'The Moon', 'Doubt', 'You have sometimes been afraid of something that turned out to be small.', 'You look sure of yourself, but inside you often wonder.', 'What you cannot see clearly now will be clearer in the morning.'),
  card('sun', 'The Sun', 'Joy', 'There was a day that you would like to have again.', 'You laugh more easily with some people than with others.', 'A good day is coming. You will know it when it is there.'),
  card('conch', 'The Conch', 'A call', 'You once heard something that made you think again.', 'Somebody is waiting for an answer from you.', 'You will be asked to do something, and you will want to say yes.'),
  card('world', 'The World', 'The whole picture', 'You have come further than you sometimes think.', 'You are nearly done with something big.', 'One day you will look back at this and smile.'),
];
/** the big cards of older decks that have another name in this one */
export const RENAMED: Readonly<Record<string, string>> = { teacher: 'The Hierophant', crossroads: 'The Lovers', boat: 'The Chariot', wheel: 'Wheel of Fortune', bat: 'The Hanged Man', tide: 'Death', net: 'The Devil', sandcastle: 'The Tower', conch: 'Judgement' };

/** words that let a line fit almost anybody */
export const HEDGES = ['not long ago', 'at times', 'now and then', 'sometimes', 'somebody', 'something', 'some things', 'some people', 'some days', 'soon', 'before long', 'once', 'may', 'more than', 'a little', 'one day', 'usually', 'often', 'one thing', 'nearly', 'not all the time'] as const;
/** Cut a line into plain and marked pieces. */
export function marked(line: string): { text: string; mark: boolean }[] {
  const re = new RegExp(`\\b(${[...HEDGES].sort((a, b) => b.length - a.length).join('|')})\\b`, 'gi');
  const out: { text: string; mark: boolean }[] = [];
  let at = 0;
  for (const m of line.matchAll(re)) {
    if (m.index > at) out.push({ text: line.slice(at, m.index), mark: false });
    out.push({ text: m[0], mark: true });
    at = m.index + m[0].length;
  }
  if (at < line.length) out.push({ text: line.slice(at), mark: false });
  return out;
}

/** The deck in a new order, by chance alone (Fisher and Yates). */
export function shuffled(seed: number): Tarot[] {
  const r = rng(seed);
  const out = [...DECK];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** in how many ways three cards can come up, one after the other */
export const WAYS = DECK.length * (DECK.length - 1) * (DECK.length - 2);

/** One reading: the cards on the table, which three were turned, and how well the student finds that they fit. */
export class Reading {
  readonly cards: Tarot[];
  readonly drawn: number[] = [];
  /** 0 to 5; null until it is given. It is not kept and not sent. */
  fits: number | null = null;

  constructor(seed: number) {
    this.cards = shuffled(seed);
  }
  /** Turn a card. False if it is turned already or three are. */
  draw(i: number): boolean {
    if (this.full || this.drawn.includes(i) || !this.cards[i]) return false;
    this.drawn.push(i);
    return true;
  }
  get full(): boolean {
    return this.drawn.length === 3;
  }
  get lines(): { card: Tarot; place: string; text: string }[] {
    return this.drawn.map((i, k) => ({ card: this.cards[i], place: PLACES[k], text: this.cards[i].says[k] }));
  }
}

/** what stands on the card "Why did that fit?" */
export const WHY = {
  title: 'Why did that fit?',
  chance: `You drew by chance. Three cards can come up in ${WAYS.toLocaleString('en-GB')} ways: 22 × 21 × 20.`,
  words: 'The marked words are the trick. Almost everybody has a “something” or a “somebody”, and you find your own.',
  study: 'In 1948 the psychologist Bertram Forer gave 39 students a description of their character. They gave it about 4.3 points out of 5. All 39 had been given the same text, put together from an astrology book.',
  test: 'Test it: draw three more cards, and see whether they fit as well. Or read your three lines to a friend, and ask how well they fit your friend.',
  past: 'Tarot cards began as a card game in Italy in the 15th century. Telling fortunes with them became popular in the 1770s.',
} as const;
