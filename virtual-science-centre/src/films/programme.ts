// The dome theatre's programme: which films there are and at what times they are shown. The times are fixed and the same every
// day. Everything here is plain numbers and words, so the ticket machine, the usher, the hall and the tests all read one list.
// Times are minutes since midnight on the centre's own clock (src/game/clock.ts).
import { clockText } from '../game/clock';
import type { FilmId } from './types';

export interface Showing {
  id: FilmId;
  title: string;
  /** under the title, on the posters and the ticket machine */
  line: string;
  /** the starting times */
  times: number[];
}

const at = (h: number, m = 0): number => h * 60 + m;

/** the films take turns: one begins every hour, and each comes round again after three */
export const PROGRAMME: Showing[] = [
  {
    id: 'aurora',
    title: 'Aurora borealis',
    line: 'How the Sun, a planet-sized magnet and the air make the northern lights',
    times: [at(10, 30), at(13, 30), at(16, 30), at(19, 30)],
  },
  {
    id: 'dinosaurs',
    title: 'The last day of the dinosaurs',
    line: 'What ended the age of the dinosaurs, and who lived on',
    times: [at(11, 30), at(14, 30), at(17, 30), at(20, 30)],
  },
  {
    id: 'humans',
    title: 'The long walk',
    line: 'Seven million years, from an ape in the forest to you',
    times: [at(12, 30), at(15, 30), at(18, 30), at(21, 30)],
  },
];

/** latecomers are let in for this many minutes after the film should have started: it waits for them */
export const LATE = 15;
/** how long a show takes on the centre's clock, from sitting down to getting up */
export const SHOW = 45;

export interface Ticket {
  film: FilmId;
  /** the time printed on it */
  time: number;
  /** good for this day only */
  day: number;
}

export interface Now {
  day: number;
  minutes: number;
}

export const showing = (id: FilmId): Showing => PROGRAMME.find((s) => s.id === id)!;

/** Can a ticket for this time still be had? Until the doors close behind the last latecomer. */
export const bookable = (time: number, minutes: number): boolean => minutes <= time + LATE;

/** The next show to begin (or one that can still be joined), of any film or of one. Null when the day's shows are over. */
export function nextShow(minutes: number, film?: FilmId): Ticket | null {
  let best: Ticket | null = null;
  for (const s of PROGRAMME) {
    if (film && s.id !== film) continue;
    for (const time of s.times) if (bookable(time, minutes) && (!best || time < best.time)) best = { film: s.id, time, day: 0 };
  }
  return best;
}

/** What a ticket is good for now: a show still to come, one that can be joined, or nothing any more. */
export function standing(ticket: Ticket, now: Now): 'early' | 'on' | 'over' {
  if (ticket.day !== now.day || !bookable(ticket.time, now.minutes)) return 'over';
  return now.minutes < ticket.time ? 'early' : 'on';
}

/** "12:30 pm, Aurora borealis" */
export const ticketText = (t: Ticket): string => `${clockText(t.time)}, ${showing(t.film).title}`;

/** The ticket in the student's pocket, and the time in the centre. A ticket is for one visit, so it is not saved. */
export const pocket: { ticket: Ticket | null; now: () => Now } = { ticket: null, now: () => ({ day: 1, minutes: 10 * 60 }) };
