// The Mangrove boardwalk and water works' character, quests and badges. This file is also loaded by the
// sign-in service, so it imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'mangrove-ranger',
    name: 'Ranger Nora',
    role: 'Mangrove ranger',
    idle: [
      'Keep to the boardwalk, please. The mud is softer than it looks, and the crabs were here first.',
      'There is a shelter half way along the boardwalk and a lookout at the far end. The water works is the open shed just north of here.',
      'Look for the heron by the pool. It stands still for a long time, and then it takes one slow step.',
    ],
  },
];

export const quests: Quest[] = [
  {
    id: 'mangrove-web',
    giver: 'mangrove-ranger',
    title: 'Who eats whom',
    summary: 'Ranger Nora’s food web board has lost all its rope arrows. Hang them again, then see what the mangrove would be like without its crabs.',
    steps: [
      { text: 'Follow the boardwalk to the food web board, hang every arrow and lift the crabs off', kind: 'station', targets: ['mangrove-food-web'] },
      { text: 'Go back to Ranger Nora at the start of the boardwalk', kind: 'talk', targets: ['mangrove-ranger'] },
    ],
    offer: [
      'Hello! I am Nora, the ranger here. Welcome to the mangrove.',
      'I keep a food web board out on the boardwalk, and all its rope arrows have come down. Could you hang them again for me?',
      'Follow the boardwalk west and then north. The board is in a bay on your left. When the web is complete, lift the crabs off and watch what happens to the others.',
    ],
    reminder: ['The food web board is in a bay on the left of the boardwalk, a little way after it turns north. Step into the glowing ring in front of it.'],
    thanks: ['Every arrow is back, each one from the organism that is eaten to the organism that eats it.', 'And now you know why I would miss the crabs. Thank you!'],
  },
  {
    id: 'mangrove-water',
    giver: 'mangrove-ranger',
    title: 'Salt and mud',
    summary: 'The mangrove’s water is salty and full of mud. Two benches show what salt does to plant cells and how far a filter goes in cleaning water.',
    requires: 'mangrove-web',
    steps: [
      { text: 'Past the shelter, soak the potato strips at the bench among the roots', kind: 'station', targets: ['mangrove-roots'] },
      { text: 'In the shed of the water works, build the filter and test the water', kind: 'station', targets: ['mangrove-filter'] },
      { text: 'Go back to Ranger Nora at the start of the boardwalk', kind: 'talk', targets: ['mangrove-ranger'] },
    ],
    offer: [
      'Visitors often ask me two things: why the water here kills their garden plants, and whether it could be made fit to drink.',
      'There is a bench among the roots, in a bay on your right after the shelter. Soak a potato strip in each of its three beakers and see what the seawater does.',
      'Then go to the filter column in the shed of the water works, just north of here. Get the muddy water clear and safe, and then try the salty water. Come and tell me what you find.',
    ],
    reminder: [
      'The bench with the three beakers is in a bay on the right of the boardwalk, after the shelter on the way to the lookout.',
      'The filter column is on the first bench in the open shed of the water works, north of where we are standing.',
    ],
    thanks: [
      'So the strip in seawater lost water and went limp, and the filter made the muddy water clear, but it could not take the salt out of the salty water.',
      'That is the mangrove’s water for you. Thank you for finding out!',
    ],
  },
  {
    id: 'mangrove-cycle',
    giver: 'mangrove-ranger',
    title: 'Carbon and fresh water',
    summary: 'Two more questions for the mangrove: where its carbon goes, and how to get fresh water from the sea when a filter cannot take the salt out.',
    requires: 'mangrove-water',
    steps: [
      { text: 'In the shelter half way along the boardwalk, follow the carbon round the table model and turn its year crank', kind: 'station', targets: ['mangrove-carbon'] },
      { text: 'In the shed of the water works, set up the distillation set and test the distillate', kind: 'station', targets: ['mangrove-still'] },
      { text: 'Go back to Ranger Nora at the start of the boardwalk', kind: 'talk', targets: ['mangrove-ranger'] },
    ],
    offer: [
      'Two more things, if you have the time. People ask me where the carbon in all these trees and all this mud comes from, and where it goes.',
      'There is a table model in the shelter, half way along the boardwalk. Take the gold ball round and back to the air, turn the year crank, and then see what clearing the forest would do.',
      'And your filter could not take the salt out of the salty water. Past the filter column in the shed of the water works there is a distillation set. Set it up, collect some distillate and test it for salt.',
    ],
    reminder: [
      'The carbon table is in the shelter half way along the boardwalk, on its east side.',
      'The distillation set is on the bench north of the filter column, in the open shed of the water works.',
    ],
    thanks: [
      'So in the model the air lost carbon each year while the forest stood, and gained it once the forest was cleared.',
      'And the distillate had no salt in it at all, though it took a good deal of heating to get it. Thank you for finding out!',
    ],
  },
];

export const badges: Badge[] = [
  {
    id: 'mangrove-explorer',
    title: 'Mangrove explorer',
    text: 'Complete the food web board, the carbon table, the osmosis bench, the filter column and the distillation set at the Mangrove boardwalk and water works.',
    stations: ['mangrove-food-web', 'mangrove-carbon', 'mangrove-roots', 'mangrove-filter', 'mangrove-still'],
  },
];
