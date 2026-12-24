// The dome theatre's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'dome-usher',
    name: 'Jia Hao',
    role: 'Usher',
    idle: [
      'Welcome to the Dome theatre. We show two films in turn, one every hour from 10:30 am. The times are on the ticket machine.',
      'Take any seat you like. The picture goes all the way round, so look about you during the film. If you like it better, you can change to the flat screen at any time.',
    ],
  },
];

/** things other than stations and halls that a quest's 'visit' step may name; report each with `host.did(id)` */
export const visits: string[] = ['film-aurora', 'film-dinosaurs'];

export const quests: Quest[] = [
  {
    id: 'dome-lights',
    giver: 'dome-usher',
    title: 'Lights of the north',
    summary: 'Jia Hao has a seat for you under the northern lights. Get a ticket from the machine and see the film.',
    steps: [
      { text: 'Get a ticket for “Aurora borealis” from the machine, take a seat in the dome and see the film', kind: 'visit', targets: ['film-aurora'] },
      { text: 'Tell Jia Hao at the doors how you liked it', kind: 'talk', targets: ['dome-usher'] },
    ],
    offer: [
      'Hello! I am Jia Hao. Have you ever seen the northern lights?',
      'You can see them today, right here. We show “Aurora borealis” at half past ten, and then every two hours.',
      'The ticket machine is beside the walk. Pull your ticket out, come in through these doors and sit down anywhere.',
    ],
    reminder: ['The ticket machine is beside the walk, a few steps from here. The aurora film is at half past ten, and then every two hours.'],
    thanks: ['I have seen it more than a hundred times, and I still look up when it starts.', 'Thank you for coming. We show another film too, if you would like to stay.'],
  },
  {
    id: 'dome-double-bill',
    giver: 'dome-usher',
    title: 'Double bill',
    summary: 'There is a second film in the dome, and it ends with a surprise.',
    requires: 'dome-lights',
    steps: [
      { text: 'Get a ticket for “The last day of the dinosaurs” and see the film', kind: 'visit', targets: ['film-dinosaurs'] },
      { text: 'Go back to Jia Hao at the doors', kind: 'talk', targets: ['dome-usher'] },
    ],
    offer: ['Our other film goes back 66 million years. It is called “The last day of the dinosaurs”.', 'It is on at half past eleven, and then every two hours. Stay to the very end: that is the best part.'],
    reminder: ['“The last day of the dinosaurs” is on at half past eleven, and then every two hours. The machine beside the walk has the tickets.'],
    thanks: ['So now you know who is still about. I say good morning to them on my way to work.', 'You have seen everything we show. Here, this is for a true friend of the dome.'],
    badge: 'dome-double-bill',
  },
];

export const badges: Badge[] = [{ id: 'dome-double-bill', title: 'Double bill', text: 'See both films in the Dome theatre, and go back to Jia Hao at the doors.' }];
export const minigames: MiniGame[] = [];
