// The hotel that is always full (the Infinity Hotel, station 1): Hilbert's story about infinite sets.
//
// This is mathematics beyond the school syllabus, shown as such. What it states, and where it comes from:
// - Two sets have the same size (cardinality) if their members can be matched one to one: Cantor's definition.
// - The rules n → n + k, n → 2n with k → 2k − 1, and guest g of coach c → (the c-th odd prime)^g are one-to-one.
//   The model works them out and the unit tests check them room by room.
// - Cantor proved that the real numbers cannot be matched with 1, 2, 3 … in a paper of 1874.
// - Hilbert told the story of the hotel in a lecture at Göttingen in the 1920s. It became well known through George
//   Gamow's book One Two Three … Infinity of 1947 (H. Kragh, The True (?) Story of Hilbert's Infinite Hotel, 2014).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/hotel/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'hotel-hilbert',
  hall: 'hotel',
  number: 1,
  title: 'The hotel is full. Can one more guest get a room?',
  position: ringOf(ANCHORS['hotel-hilbert']),
  syllabus: [{ subject: 'Mathematics', note: 'Infinite sets: beyond the school syllabus' }],
  enrichment: true,
  sim: 'hotel-hilbert',
  tryIt: 'This corridor has rooms 1, 2, 3 … without end, and every room is taken. A guest is waiting in the lobby. Drag guest 1 to the next door and everyone moves on with them. Then ring the bell on the console.',
  explain: [
    'This hotel has rooms 1, 2, 3 and so on without end, so there is no last room. When the guest in room n moves to room n + 1, everyone has a room to go to and room 1 is free. When everyone moves from room n to room n + 5, rooms 1 to 5 are free for five more guests.',
    'Moving on by a fixed number frees only that many rooms, so it never empties a line without an end. Doubling does. The guest in room n goes to room 2n, so the guest in room 7 goes to room 14. Now the old guests fill the even rooms and every odd room is free. New guest number k gets room 2k − 1.',
    'Two sets have the same size if you can match them one to one with nothing left over. The numbers 1, 2, 3 … match the even numbers 2, 4, 6 …, each with its double, so there are as many even numbers as counting numbers 1, 2, 3 …. Only an infinite set can be matched with a part of itself like this. In a hotel with 100 rooms, the guest in room 100 would have nowhere to go. No real hotel can be infinite. This corridor only looks endless, because each stretch is built 0.88 times the size of the one before.',
    'Even endlessly many endless coaches fit. After the doubling, coach 1 fills rooms 3, 9, 27 … (the powers of 3), coach 2 rooms 5, 25, 125 … (the powers of 5), coach 3 the powers of 7, and so on through the prime numbers. No two guests are sent to the same room. But some infinite sets are bigger. In 1874 Georg Cantor proved that the real numbers, which are all the points on a number line, cannot be matched one to one with 1, 2, 3 …, so they would not fit in this hotel. The story of the hotel comes from a lecture by David Hilbert in the 1920s.',
  ],
  diagram: 'hotel-hilbert.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'In the full hotel everyone moves from room n to room 2n. Then an endless coach arrives. New guest 1 gets room 1, new guest 2 gets room 3 and new guest 3 gets room 5. Which room does new guest 40 get?',
      answer: 79,
      tolerance: 0,
      unit: '',
      feedback: 'New guest k gets the k-th odd number, which is 2k − 1. For guest 40 that is 2 × 40 − 1 = 79. A room number has no unit.',
    },
    {
      kind: 'mcq',
      prompt: 'Mathematicians say that there are as many even numbers 2, 4, 6 … as counting numbers 1, 2, 3 …. What do they mean?',
      options: [
        'Each counting number can be matched with its double, and nothing is left over on either side',
        'Both lists stop at the same largest number',
        'Any two infinite sets have the same size',
        'Half of an infinite set is always half as large',
      ],
      answer: 0,
      feedback: 'Same size means a one-to-one match: 1 with 2, 2 with 4, 3 with 6 and so on. Neither list has a largest number. Being infinite is not enough either, because the real numbers cannot be matched with 1, 2, 3 ….',
    },
  ],
};
