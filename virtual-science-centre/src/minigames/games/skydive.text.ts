// The words of the skydive, apart from the game itself so that the unit tests can read them.
import { DIVE, terminal, WEIGHT, type DiveModel, type Moment, type Phase } from './skydive.model';

/** a resultant force smaller than this many newtons is written as "about 0" */
export const NEARLY = 20;

const upOrDown = (net: number): string => (net > 0 ? 'down' : 'up');
/** the resultant force, as it is written on the screen */
export function resultantText(r: number): string {
  const net = WEIGHT - r;
  if (Math.abs(net) < NEARLY) return 'about 0\u00a0N';
  const n = Math.abs(net);
  return `${n < 1000 ? Math.round(n) : Math.round(n / 10) * 10}\u00a0N ${upOrDown(net)}`;
}
/** the acceleration that goes with it */
export function accelerationText(r: number): string {
  const net = WEIGHT - r;
  if (Math.abs(net) < NEARLY) return 'about 0\u00a0m/s²';
  return `${(Math.abs(net) / DIVE.mass).toFixed(1)}\u00a0m/s² ${upOrDown(net)}`;
}

/** What is happening now, in few words: it is read while falling. */
export function captionText(phase: Phase, m: Pick<Moment, 'r'>): string {
  if (phase === 'A') return 'Air resistance is small. You speed up fast.';
  if (phase === 'B') return 'More speed, more air resistance. The resultant force gets smaller.';
  if (phase === 'C') return 'The forces are balanced. Your velocity stays the same.';
  if (phase === 'D') return m.r > WEIGHT ? 'Air resistance is larger than your weight. You slow down, but still move down.' : 'The parachute is filling. Air resistance grows fast.';
  return 'The forces are balanced again. Your new velocity is much lower.';
}

/** The sentences of the look back, one set for each part of the graph. */
export function backText(phase: Phase, m: Pick<Moment, 'r'>): { title: string; text: string } {
  if (phase === 'A') return { title: 'Speeding up', text: 'You have only just left the helicopter, so air resistance is still small. The resultant force is nearly your whole weight, and your velocity grows by nearly 10 m/s every second.' };
  if (phase === 'B') return { title: 'Speeding up less and less', text: 'The faster you fall, the larger the air resistance. So the resultant force gets smaller, and your acceleration gets smaller too.' };
  if (phase === 'C') return { title: 'Terminal velocity', text: `Air resistance has grown until it equals your weight. The resultant force is zero, so your velocity stays the same: ${terminal(DIVE.bFlat)} m/s, your terminal velocity.` };
  if (phase === 'D')
    return m.r > WEIGHT
      ? { title: 'The parachute opens', text: 'Air resistance is now larger than your weight, so the resultant force is upwards. It slows you down while you are still moving down.' }
      : { title: 'The parachute opens', text: 'The parachute is filling with air, so air resistance grows fast. In a moment it will be larger than your weight.' };
  return { title: 'A new terminal velocity', text: `As you slowed down, air resistance fell until it equalled your weight again. You now fall at a new, lower terminal velocity of ${terminal(DIVE.bOpen)} m/s.` };
}

/** Why the diver came down too fast. No more than what the graph shows. */
export function crashText(d: Pick<DiveModel, 'v' | 'openedAt'>): string[] {
  const hit = `You hit the ground at ${d.v.toFixed(1)}\u00a0m/s. That is ${Math.round(d.v * 3.6)}\u00a0km/h.`;
  if (!d.openedAt) return [hit, `Your parachute stayed closed. Without it, air resistance can only grow until it equals your weight, so nothing slowed you down. Next time, open it at ${DIVE.openAt}\u00a0m.`];
  return [
    hit,
    `You opened your parachute at ${Math.round(d.openedAt.h)}\u00a0m, and that was too late. It takes ${DIVE.fill}\u00a0s to fill, and you fall about 110\u00a0m before you have slowed down to ${DIVE.safe}\u00a0m/s. Next time, open it at ${DIVE.openAt}\u00a0m.`,
  ];
}
