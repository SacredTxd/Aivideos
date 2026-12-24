// The words of the balloon flight, apart from the game itself so that the unit tests can read them.
import { AIR, BALANCED, LOAD_WEIGHT, type Flight, type State } from './balloon.model';

/** Forces of tens of thousands of newtons, to the nearest 10 N, so that the small difference between them can be seen. */
export const tens = (n: number): string => {
  const r = Math.round(Math.abs(n) / 10) * 10;
  return `${r >= 10000 ? r.toLocaleString('en-GB').replace(',', '\u00a0') : r}\u00a0N`;
};

export const resultantOf = (f: Flight): number => f.up - f.air - LOAD_WEIGHT + f.drag + f.hold;
export function resultantText(f: Flight): string {
  const net = resultantOf(f);
  return Math.abs(net) < BALANCED ? 'about 0\u00a0N' : `${tens(net)} ${net > 0 ? 'up' : 'down'}`;
}
export const dragText = (f: Flight): string => (Math.abs(f.drag) < 5 ? '0\u00a0N' : `${tens(f.drag)} ${f.drag > 0 ? 'up' : 'down'}`);

/** What is happening now, in few words. */
export const CAPTION: Record<State, string> = {
  ground: 'The total weight is still larger than the upthrust. Heat the air.',
  rope: 'Upthrust is larger than the total weight. The rope holds you.',
  'up-faster': 'The resultant force is upwards. You rise faster and faster.',
  'up-steady': 'The forces are balanced. You rise at a constant velocity.',
  'up-slower': 'The resultant force is downwards. You still rise, but slow down.',
  hang: 'The forces are balanced. You stay at this height.',
  'down-faster': 'The resultant force is downwards. You sink faster and faster.',
  'down-steady': 'The forces are balanced. You sink at a constant velocity.',
  'down-slower': 'The resultant force is upwards. You still sink, but slow down.',
};
export const SAY = {
  burning: 'The flame heats the air inside. The air expands, and some of it leaves at the bottom.',
  venting: 'Hot air leaves at the top, and cooler air comes in at the bottom.',
  hot: 'Too hot! The fabric is in danger. Let go of the burner.',
  cut: 'The burner has cut out. Wait until the air inside is cooler.',
  fast: 'You are sinking too fast! Burn now.',
  far: 'The wind has carried you a long way. Land, and the truck will bring you back.',
} as const;

/** The sentences of the look back, for each state of motion. */
export const BACK: Record<State, { title: string; text: string }> = {
  ground: { title: 'On the ground', text: 'The total weight of the balloon and the hot air is larger than the upthrust. The ground pushes up and makes up the difference, so the balloon stands still.' },
  rope: { title: 'Held by the rope', text: 'Upthrust is larger than the total weight. The rope pulls down and makes up the difference, so the balloon stays at this height.' },
  'up-faster': { title: 'Rising faster and faster', text: 'Upthrust is larger than the total weight and the air resistance together. The resultant force is upwards, so the balloon speeds up as it rises.' },
  'up-steady': { title: 'Rising at a constant velocity', text: 'Upthrust is equal to the total weight and the air resistance together. The resultant force is zero, so the velocity stays the same.' },
  'up-slower': { title: 'Rising, but slowing down', text: 'The total weight and the air resistance together are larger than the upthrust. The resultant force is downwards, so the balloon slows down while it is still moving up.' },
  hang: { title: 'Staying at one height', text: 'Upthrust is equal to the total weight. The resultant force is zero, so the balloon neither rises nor sinks.' },
  'down-faster': { title: 'Sinking faster and faster', text: 'The total weight is larger than the upthrust and the air resistance together. The resultant force is downwards, so the balloon speeds up as it sinks.' },
  'down-steady': { title: 'Sinking at a constant velocity', text: 'Upthrust and air resistance together are equal to the total weight. The resultant force is zero, so the velocity stays the same.' },
  'down-slower': { title: 'Sinking, but slowing down', text: 'Upthrust and air resistance together are larger than the total weight. The resultant force is upwards, so the balloon slows down while it is still moving down.' },
};

export const NOTE = `This model keeps the air outside at ${AIR.outside - 273} °C at every height. The balloon, its basket, the burner, the gas and the people have a mass of ${AIR.load} kg together.`;

export const crashText = (speed: number): string[] => [
  `The basket hit the ground at ${speed.toFixed(1)}\u00a0m/s. A safe landing is ${AIR.safe}\u00a0m/s or slower.`,
  'A balloon answers slowly. After you light the burner, it takes some seconds until the air inside is hot enough to slow the balloon down. Next time, burn early, while you are still high up.',
];
