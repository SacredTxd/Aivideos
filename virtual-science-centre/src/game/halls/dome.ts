// The dome theatre's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'dome-usher',
    name: 'Jia Hao',
    role: 'Usher',
    idle: [
      'Welcome to the Dome theatre. We show three films in turn, one every hour from 10:30 am. The times are on the ticket machine.',
      'Take any seat you like. The picture goes all the way round, so look about you during the film. If you like it better, you can change to the flat screen at any time.',
    ],
  },
];

/** things other than stations and halls that a quest's 'visit' step may name; report each with `host.did(id)` */
export const visits: string[] = ['film-aurora', 'film-dinosaurs', 'film-humans'];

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
      'You can see them today, right here. We show “Aurora borealis” at half past ten, and then every three hours.',
      'The ticket machine is beside the walk. Pull your ticket out, come in through these doors and sit down anywhere.',
    ],
    reminder: ['The ticket machine is beside the walk, a few steps from here. The aurora film is at half past ten, and then every three hours.'],
    thanks: ['I have seen it more than a hundred times, and I still look up when it starts.', 'Thank you for coming. We have two more films, if you would like to stay.'],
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
    offer: ['Our next film goes back 66 million years. It is called “The last day of the dinosaurs”.', 'It is on at half past eleven, and then every three hours. Stay to the very end: that is the best part.'],
    reminder: ['“The last day of the dinosaurs” is on at half past eleven, and then every three hours. The machine beside the walk has the tickets.'],
    thanks: ['So now you know who is still about. I say good morning to them on my way to work.', 'One film to go. It is the longest story we tell, and you are in it.'],
  },
  {
    id: 'dome-long-walk',
    giver: 'dome-usher',
    title: 'The long walk',
    summary: 'The third film in the dome is about your own family, seven million years of it.',
    requires: 'dome-double-bill',
    steps: [
      { text: 'Get a ticket for “The long walk” and see the film', kind: 'visit', targets: ['film-humans'] },
      { text: 'Go back to Jia Hao at the doors', kind: 'talk', targets: ['dome-usher'] },
    ],
    offer: ['Our last film is called “The long walk”. It is about your family: all of them, a very long way back.', 'It is on at half past twelve, and then every three hours. Bring your own two feet and your own two hands.'],
    reminder: ['“The long walk” is on at half past twelve, and then every three hours. The machine beside the walk has the tickets.'],
    thanks: ['I always look at my hands when I come out of that one.', 'You have seen everything we show. Here, this is for a true friend of the dome.'],
    badge: 'dome-triple-bill',
  },
  {
    id: 'dome-boxes',
    giver: 'dome-usher',
    title: 'The box that holds the most',
    summary: 'The popcorn stand has run out of boxes, and there is only flat card left. Find out how to fold it so that no popcorn is lost.',
    steps: [
      { text: 'Fold the largest boxes from both cards at the popcorn stand', kind: 'station', targets: ['dome-popcorn'] },
      { text: 'Tell Jia Hao at the doors how it is done', kind: 'talk', targets: ['dome-usher'] },
    ],
    offer: ['You come at the right moment. We have popcorn, but the boxes are finished. All I have is flat card.', 'Could you try it at the stand by the posters? Cut the corners out, fold the sides up, and find the box that holds the most.'],
    reminder: ['The popcorn stand is on the forecourt, between the posters and the doors.'],
    thanks: ['Five centimetres for the square card and six for the long one. I would have cut far too much away.', 'And there is a way to work it out without wasting card? I should have listened in maths. Thank you!'],
    badge: 'dome-boxes',
  },
];

export const badges: Badge[] = [
  { id: 'dome-triple-bill', title: 'Triple bill', text: 'See all three films in the Dome theatre, and go back to Jia Hao at the doors.' },
  { id: 'dome-boxes', title: 'Box folder', text: 'Fold the popcorn boxes that hold the most for Jia Hao.' },
];
export const minigames: MiniGame[] = [];
