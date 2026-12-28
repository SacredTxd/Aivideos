// The oceanarium's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'aqua-keeper',
    name: 'Encik Farid',
    role: 'Aquarist',
    idle: [
      'The tank is clear and the fish are fed. A good day.',
      'Walk through the glass tunnel if you have not been yet. It goes down to the whale hall, where the window looks out on the real sea.',
      'You may feed the reef fish again whenever you like. The platform is up the yellow stairs in the life-support room. One handful is enough.',
    ],
  },
  {
    id: 'aqua-spotter',
    name: 'Hana',
    role: 'Junior volunteer',
    idle: [
      'I come here every Saturday. The shoal in the ocean tank never does the same thing twice.',
      'There are twenty kinds of animals to find. Every one has a sign, and you can also tap the animal itself.',
      'If you wait in the whale hall, the humpback and her calf come past. The blue whale takes longer.',
    ],
  },
];

/** things other than stations and halls that a quest's 'visit' step may name; report each with `host.did(id)` */
export const visits: string[] = [
  // the reef tank: looked into while it is cloudy, looked into once it is clear, and fed
  'aqua-cloudy', 'aqua-clear', 'aqua-feed',
  // an animal's page opened, at its sign or by a tap on it
  'aqua-see-clownfish', 'aqua-see-blue-tang', 'aqua-see-parrotfish', 'aqua-see-angelfish', 'aqua-see-moray', 'aqua-see-turtle',
  'aqua-see-garden-eel', 'aqua-see-seahorse', 'aqua-see-blacktip', 'aqua-see-hammerhead', 'aqua-see-whale-shark', 'aqua-see-manta',
  'aqua-see-trevally', 'aqua-see-humpback', 'aqua-see-blue-whale', 'aqua-see-moon-jelly', 'aqua-see-crystal-jelly',
  'aqua-see-box-jelly', 'aqua-see-blue-ringed', 'aqua-see-stonefish',
  // a poster read
  'aqua-poster-fin', 'aqua-poster-threats', 'aqua-poster-class', 'aqua-poster-web',
];

const FARID = 'Go back to Encik Farid in the entrance hall of the oceanarium';

export const quests: Quest[] = [
  {
    id: 'aqua-keeper-look',
    giver: 'aqua-keeper',
    title: 'Water keeper 1: a cloudy tank',
    summary: 'Something is wrong with the water of the reef tank. Encik Farid wants a second pair of eyes.',
    steps: [
      { text: 'Look into the reef tank through its end window in the entrance hall', kind: 'visit', targets: ['aqua-cloudy'] },
      { text: FARID, kind: 'talk', targets: ['aqua-keeper'] },
    ],
    offer: [
      'Good that you are here. I am Farid, and I look after the water in these tanks.',
      'Fish are easy. Water is hard. Look at the reef tank here: this morning it turned cloudy, and I need somebody to help me put it right.',
      'Go up to the big window beside me and take a good look. Then tell me what you see.',
    ],
    reminder: ['The reef tank is the big window in the wall beside me. Stand in front of it and look in.'],
    thanks: [
      'Green-brown and cloudy. That is what I see too.',
      'And look at the three gauges on the wall above me: clear water, pH and minerals. All three are red. We will put them right one at a time. Talk to me again when you are ready to start.',
    ],
  },
  {
    id: 'aqua-keeper-filter',
    giver: 'aqua-keeper',
    title: 'Water keeper 2: the filter',
    summary: 'First the cloudiness. The filter column in the life-support room has to be packed again.',
    requires: 'aqua-keeper-look',
    steps: [
      { text: 'Go through the staff door into the life-support room and clear the water at the filter column', kind: 'station', targets: ['aqua-filter'] },
      { text: FARID, kind: 'talk', targets: ['aqua-keeper'] },
    ],
    offer: [
      'We start with the first gauge. The filter column has to be packed again.',
      'It is in the life-support room, behind the tanks. The staff door is open, the yellow frame on the left of these gauges. Go in, and the filter is the first place on your right.',
      'Keep an eye on the tank while you work. You will see the difference.',
    ],
    reminder: ['The filter column is in the life-support room, the first place on your right after the yellow staff door. Step into the glowing ring in front of it.'],
    thanks: ['Look at that. I can see the far end of the reef again.', 'The first gauge is green. But clear water is not yet good water, and the needle for pH is still in the red. Talk to me again and I will tell you what I found.'],
  },
  {
    id: 'aqua-keeper-ph',
    giver: 'aqua-keeper',
    title: 'Water keeper 3: the falling pH',
    summary: 'Every morning the pH of the reef tank is lower than the evening before. Find out why, and bring it back.',
    requires: 'aqua-keeper-filter',
    steps: [
      { text: 'In the life-support room, test the water and bring the pH back up', kind: 'station', targets: ['aqua-ph'] },
      { text: FARID, kind: 'talk', targets: ['aqua-keeper'] },
    ],
    offer: [
      'The second gauge. I have measured the pH at closing time and again before we open, all week long. In the morning it is always lower.',
      'Nobody has poured anything into the tank. So what changes it in the night?',
      'The place to find out is in the life-support room, in the middle, right after the filter.',
    ],
    reminder: ['The pH bench is in the middle of the life-support room, after the filter column. Step into the glowing ring in front of it.'],
    thanks: ['So the living things in the tank did it themselves. They give off carbon dioxide day and night, and in the dark the algae do not take it in.', 'I will keep the air running at night from now on. Two gauges are green. One is left, and that one is for the corals. Come and ask me.'],
  },
  {
    id: 'aqua-keeper-minerals',
    giver: 'aqua-keeper',
    title: 'Water keeper 4: the missing minerals',
    summary: 'The corals have been using up what is dissolved in the water. Measure it and make up what is missing.',
    requires: 'aqua-keeper-ph',
    steps: [
      { text: 'In the life-support room, make up the minerals of the sea water', kind: 'station', targets: ['aqua-minerals'] },
      { text: FARID, kind: 'talk', targets: ['aqua-keeper'] },
    ],
    offer: [
      'The last gauge. Sea water is much more than water with table salt in it, and my corals notice when something is missing.',
      'Go to the far end of the life-support room, past the filter and the pH bench. Weigh carefully there. Too much is as bad as too little.',
    ],
    reminder: ['The place for the minerals is at the far end of the life-support room, the last of the three. Step into the glowing ring in front of it.'],
    thanks: ['Three green gauges. I have not seen that for a week.', 'There is one more job, and it is the best one of the day. Talk to me again, and bring clean hands.'],
  },
  {
    id: 'aqua-keeper-feed',
    giver: 'aqua-keeper',
    title: 'Water keeper 5: feeding time',
    summary: 'The water is right again. Take one more look at the tank, then feed the fish by hand.',
    requires: 'aqua-keeper-minerals',
    badge: 'water-keeper',
    steps: [
      { text: 'Look into the reef tank again through its end window in the entrance hall', kind: 'visit', targets: ['aqua-clear'] },
      { text: 'Climb the yellow stairs in the life-support room and throw the fish a handful of food', kind: 'visit', targets: ['aqua-feed'] },
      { text: FARID, kind: 'talk', targets: ['aqua-keeper'] },
    ],
    offer: [
      'First go to the window and look at what you have done. Take your time.',
      'Then the fish are hungry. In the life-support room there are yellow stairs along the wall. They go up to a platform at the top of the reef tank, and the food is in the bucket there.',
      'Throw one handful onto the water and wait. They know what the splash means.',
    ],
    reminder: ['Look into the reef tank through the window beside me first. Then go up the yellow stairs in the life-support room to the feeding platform, and throw a handful of food onto the water.'],
    thanks: [
      'They came straight to you. Fish that eat well are fish that feel well.',
      'You packed the filter, you found out what the night does to the pH, and you made up the minerals. That is the whole of my job. This badge is yours. Thank you.',
    ],
  },
  {
    id: 'aqua-fish-finder',
    giver: 'aqua-spotter',
    title: 'Fish finder',
    summary: 'Hana keeps a spotting list. Find six animals in the oceanarium and take a closer look at each.',
    badge: 'fish-finder',
    steps: [
      {
        text: 'Look closer at a clown anemonefish, a green turtle, a spotted seahorse, a reef manta ray, a crystal jelly and a humpback whale',
        kind: 'visit',
        targets: ['aqua-see-clownfish', 'aqua-see-turtle', 'aqua-see-seahorse', 'aqua-see-manta', 'aqua-see-crystal-jelly', 'aqua-see-humpback'],
      },
      { text: 'Tell Hana in the entrance hall what you found', kind: 'talk', targets: ['aqua-spotter'] },
    ],
    offer: [
      'Hi, I am Hana. I help out here at weekends, and I keep a spotting list. Want to do today’s list with me?',
      'Six animals: a clown anemonefish, a green turtle, a spotted seahorse, a reef manta ray, a crystal jelly and a humpback whale.',
      'Press the sign beside the glass, or tap the animal itself. Its page tells you what to look for. They are not all in one room, so you will see the whole place on the way.',
    ],
    reminder: [
      'The clown anemonefish and the turtle live in the reef tank, and the seahorses have a small tank beside it.',
      'The manta is in the ocean tank round the tunnel. The crystal jelly is in the dark corner. The humpback passes outside the window of the whale hall, at the far end of the tunnel.',
    ],
    thanks: ['All six. That took me two visits.', 'Did you notice how differently they breathe? The turtle and the whale have to come up for air. The page of every other animal in the hall is open to you too, if you want the full list.'],
  },
  {
    id: 'aqua-posters',
    giver: 'aqua-spotter',
    title: 'What the walls say',
    summary: 'Four posters in the entrance hall are about the sea, and what people do to it. Hana wants to know what you think.',
    requires: 'aqua-fish-finder',
    badge: 'friend-of-the-sea',
    steps: [
      { text: 'Read the four posters in the entrance hall', kind: 'visit', targets: ['aqua-poster-fin', 'aqua-poster-web', 'aqua-poster-threats', 'aqua-poster-class'] },
      { text: 'Talk to Hana about them', kind: 'talk', targets: ['aqua-spotter'] },
    ],
    offer: [
      'You have met the animals now. The posters in this room are about the rest of the story.',
      'There are four: two on the wall behind me and two on the wall at the other end. Read them, and pick one thing that your own class could do.',
    ],
    reminder: ['Two posters hang on the wall behind me, and two on the wall at the other end of the entrance hall. Step up to one and press it.'],
    thanks: [
      'My neighbours used to serve the soup at every family wedding. Last year they asked for the same broth with chicken in it, and nobody missed the fin.',
      'What did you pick for your class? Tell them about it. That is how it starts.',
    ],
  },
  {
    id: 'aqua-safe-distance',
    giver: 'aqua-spotter',
    title: 'Look, do not touch',
    summary: 'Three animals in the dark corner can hurt you badly, and all three have been found round Singapore. Hana wants you to know them when you see them.',
    requires: 'aqua-fish-finder',
    badge: 'safe-distance',
    steps: [
      { text: 'Look closer at the box jellyfish, the blue-ringed octopus and the stonefish in the dark corner of the oceanarium', kind: 'visit', targets: ['aqua-see-box-jelly', 'aqua-see-blue-ringed', 'aqua-see-stonefish'] },
      { text: 'Tell Hana in the entrance hall how you would stay safe', kind: 'talk', targets: ['aqua-spotter'] },
    ],
    offer: [
      'Do you walk on the shore at low tide? Then there are three animals you should know.',
      'They are in the dark corner past the reef, in a tank with yellow lights: a box jellyfish, a blue-ringed octopus and a stonefish. Go close to the octopus and watch its skin.',
    ],
    reminder: ['The tank with the yellow lights stands against the far wall of the dark corner, where the jellyfish are. It has three windows. The stonefish is in the last one, if you can find it.'],
    thanks: [
      'It took me a long time to see the stonefish, and I knew it was there. That is why I wear covered shoes on the shore.',
      'None of them wants to hurt anybody. They sting and bite to hunt or to defend themselves. Leave them alone, and you can enjoy looking at them.',
    ],
  },
];

export const badges: Badge[] = [
  { id: 'water-keeper', title: 'Water keeper', text: 'Help Encik Farid to put the water of the reef tank right, and feed the fish by hand.' },
  { id: 'fish-finder', title: 'Fish finder', text: 'Take a closer look at six animals of the oceanarium: from the reef, the open ocean, the dark corner and the real sea.' },
  { id: 'friend-of-the-sea', title: 'Friend of the sea', text: 'Read the four posters about the sea and what a class can do for it.' },
  { id: 'safe-distance', title: 'Safe distance', text: 'Look closer at the three dangerous animals of the oceanarium, and know how to stay safe from them.' },
];

export const minigames: MiniGame[] = [];
