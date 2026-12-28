// Every animal in the oceanarium: what the signs and the "Look closer" page say about it, and how big it is drawn.
// Facts were looked up in December 2026 (IUCN Red List categories with the year of the assessment or of its
// publication; sizes from the usual field references). `drawn` is the length of the animals in the tanks, in metres.
import { blacktip, blueWhale, hammerhead, humpback, manta, turtle, whaleShark } from './big';
import { blueRinged, stonefish } from './danger';
import { blueTang, clownfish, emperorAngelfish, gardenEel, moray, parrotfish, seahorse, trevally, type Creature } from './fish';

export type Status = 'LC' | 'VU' | 'EN' | 'CR' | 'NE';
export const STATUS: Record<Status, string> = { LC: 'Least concern', VU: 'Vulnerable', EN: 'Endangered', CR: 'Critically endangered', NE: 'Not assessed' };

export type SpeciesId = 'clownfish' | 'blue-tang' | 'parrotfish' | 'angelfish' | 'moray' | 'turtle' | 'garden-eel' | 'seahorse' | 'blacktip' | 'hammerhead' | 'whale-shark' | 'manta' | 'trevally' | 'humpback' | 'blue-whale' | 'moon-jelly' | 'crystal-jelly' | 'box-jelly' | 'blue-ringed' | 'stonefish';
export type Place = 'reef' | 'seahorses' | 'ocean' | 'whales' | 'night' | 'danger';

export interface Species {
  id: SpeciesId;
  name: string;
  latin: string;
  place: Place;
  /** largest usual size in metres, for the size picture, and the line that says it */
  metres: number;
  size: string;
  food: string;
  breathes: string;
  status: Status;
  /** year of the assessment or of its publication */
  year?: number;
  look: string;
  /** of a dangerous animal only: what makes it so, how to stay safe, and where it has been met in Singapore */
  danger?: string;
  safe?: string;
  here?: string;
  /** builds the body, for the portrait and the tanks (the jellyfish are made in jelly.ts and danger.ts) */
  make?: () => Creature;
}

const GILLS = 'With gills, which take dissolved oxygen out of the water.';

export const SPECIES: Species[] = [
  {
    id: 'clownfish', name: 'Clown anemonefish', latin: 'Amphiprion ocellaris', place: 'reef', metres: 0.11,
    size: 'Up to 11 cm long', food: 'Tiny animals and algae that drift past the anemone', breathes: GILLS,
    status: 'LC', year: 2022,
    look: 'Find the three white bands. The anemone’s arms sting other fish, but the clownfish lives among them.',
    make: clownfish,
  },
  {
    id: 'blue-tang', name: 'Blue tang', latin: 'Paracanthurus hepatus', place: 'reef', metres: 0.31,
    size: 'Up to 31 cm long', food: 'Drifting plankton and algae', breathes: GILLS,
    status: 'LC', year: 2012,
    look: 'Look for the black band shaped like a painter’s palette, and the yellow tail.',
    make: blueTang,
  },
  {
    id: 'parrotfish', name: 'Daisy parrotfish', latin: 'Chlorurus sordidus', place: 'reef', metres: 0.4,
    size: 'Up to 40 cm long', food: 'Algae that it scrapes off the rock', breathes: GILLS,
    status: 'LC', year: 2012,
    look: 'Its teeth are joined into a beak. It swallows bits of rock with the algae and passes them out as sand.',
    make: parrotfish,
  },
  {
    id: 'angelfish', name: 'Emperor angelfish', latin: 'Pomacanthus imperator', place: 'reef', metres: 0.4,
    size: 'Up to 40 cm long', food: 'Sponges and algae', breathes: GILLS,
    status: 'LC', year: 2010,
    look: 'Grown fish have yellow and blue stripes. Young ones look quite different: dark blue with white rings.',
    make: emperorAngelfish,
  },
  {
    id: 'moray', name: 'Giant moray', latin: 'Gymnothorax javanicus', place: 'reef', metres: 3,
    size: 'Up to 3 m long. Only its head is out of the hole', food: 'Mainly fish, and sometimes crabs and shrimps', breathes: 'With gills. It opens and shuts its mouth to push water over them.',
    status: 'LC', year: 2019,
    look: 'Watch the mouth open and shut. It is breathing, not getting ready to bite.',
    make: moray,
  },
  {
    id: 'turtle', name: 'Green turtle', latin: 'Chelonia mydas', place: 'reef', metres: 1.2,
    size: 'The shell grows to about 1.2 m long', food: 'Grown turtles eat mostly seagrass and algae', breathes: 'With lungs. It comes up to the surface to breathe air.',
    status: 'LC', year: 2025,
    look: 'It was listed as Endangered for over 40 years. Protecting beaches and nests has helped it to recover in many places.',
    make: turtle,
  },
  {
    id: 'garden-eel', name: 'Spotted garden eel', latin: 'Heteroconger hassi', place: 'reef', metres: 0.4,
    size: 'Up to 40 cm long', food: 'Tiny animals that drift past in the current', breathes: GILLS,
    status: 'LC', year: 2019,
    look: 'Each eel lives in its own burrow. When something big comes near, they all slip back into the sand.',
    make: gardenEel,
  },
  {
    id: 'seahorse', name: 'Spotted seahorse', latin: 'Hippocampus kuda', place: 'seahorses', metres: 0.17,
    size: 'Usually 7 to 17 cm tall', food: 'Tiny shrimps, sucked up through the snout', breathes: GILLS,
    status: 'VU', year: 2014,
    look: 'The father carries the eggs, in a pouch on his front. See how each tail holds on to the seagrass.',
    make: seahorse,
  },
  {
    id: 'blacktip', name: 'Blacktip reef shark', latin: 'Carcharhinus melanopterus', place: 'ocean', metres: 1.6,
    size: 'Usually up to 1.6 m long', food: 'Fish, squid, octopus and crabs', breathes: 'With gills. Count five gill slits on each side.',
    status: 'VU', year: 2020,
    look: 'Every fin looks as if its tip was dipped in black ink.',
    make: blacktip,
  },
  {
    id: 'hammerhead', name: 'Scalloped hammerhead', latin: 'Sphyrna lewini', place: 'ocean', metres: 4.3,
    size: 'Up to 4.3 m long', food: 'Fish, squid, rays and smaller sharks', breathes: 'With gills. Count five gill slits on each side.',
    status: 'CR', year: 2019,
    look: 'The front edge of the head is wavy, with a notch in the middle. There is an eye at each end.',
    make: hammerhead,
  },
  {
    id: 'whale-shark', name: 'Whale shark', latin: 'Rhincodon typus', place: 'ocean', metres: 18.8,
    size: 'The longest one measured was 18.8 m. This one is young, about 7 m', food: 'Plankton, fish eggs and small fish, filtered from the water', breathes: GILLS,
    status: 'EN', year: 2025,
    look: 'It is the largest fish in the world, and not a whale. No two have the same pattern of spots.',
    make: whaleShark,
  },
  {
    id: 'manta', name: 'Reef manta ray', latin: 'Mobula alfredi', place: 'ocean', metres: 4.5,
    size: 'Up to 4.5 m from wing tip to wing tip', food: 'Plankton, filtered from the water', breathes: 'With gills. The five pairs of gill slits are on its underside.',
    status: 'VU', year: 2019,
    look: 'Look up at its white belly. The dark spots are different on every manta, so scientists use them to tell mantas apart.',
    make: manta,
  },
  {
    id: 'trevally', name: 'Bigeye trevally', latin: 'Caranx sexfasciatus', place: 'ocean', metres: 1.2,
    size: 'Up to 1.2 m long, but usually much smaller', food: 'Smaller fish and shrimps, mostly at night', breathes: GILLS,
    status: 'LC', year: 2018,
    look: 'By day they stay in a big shoal. Watch the whole shoal turn together.',
    make: trevally,
  },
  {
    id: 'humpback', name: 'Humpback whale', latin: 'Megaptera novaeangliae', place: 'whales', metres: 15,
    size: 'About 11 to 17 m long. A newborn calf is about 4 m', food: 'Krill and small fish', breathes: 'With lungs, through two blowholes on top of its head.',
    status: 'LC', year: 2018,
    look: 'Its flippers are the longest of any whale, with bumps along the front edge. It beats its tail up and down, not from side to side like a fish.',
    make: humpback,
  },
  {
    id: 'blue-whale', name: 'Blue whale', latin: 'Balaenoptera musculus', place: 'whales', metres: 27,
    size: 'About 25 to 30 m long. This one is 27 m', food: 'Krill, about 16 tonnes on a feeding day', breathes: 'With lungs, through two blowholes on top of its head.',
    status: 'EN', year: 2018,
    look: 'It is the largest animal known to have lived. Pace out its length along the line on the floor.',
    make: blueWhale,
  },
  {
    id: 'moon-jelly', name: 'Moon jelly', latin: 'Aurelia aurita', place: 'night', metres: 0.4,
    size: 'The bell grows to about 40 cm across', food: 'Plankton', breathes: 'It has no lungs or gills. Oxygen passes in through its thin skin.',
    status: 'NE',
    look: 'Look for four rings shaped like horseshoes. Moon jellies seem to glow, but here the light comes from our lamps.',
  },
  {
    id: 'crystal-jelly', name: 'Crystal jelly', latin: 'Aequorea victoria', place: 'night', metres: 0.1,
    size: 'The bell is usually 5 to 10 cm across', food: 'Small soft animals, other jellies among them', breathes: 'It has no lungs or gills. Oxygen passes in through its thin skin.',
    status: 'NE',
    look: 'When something touches it, green points flash round its rim. It makes this light itself, which is called bioluminescence.',
  },
  {
    id: 'box-jelly', name: 'Box jellyfish', latin: 'Chironex blakangmati', place: 'danger', metres: 0.098,
    size: 'The bell of the largest one measured was 9.8 cm tall', food: 'Not studied yet. Other box jellyfish hunt shrimps and small fish', breathes: 'It has no lungs or gills. Oxygen passes in through its thin skin.',
    status: 'NE',
    look: 'Its bell has four sides, with seven tentacles at each corner. Box jellyfish have 24 eyes, and they swim where they want to go.',
    danger: 'Thousands of stinging cells cover its tentacles. Stings of box jellyfish are extremely painful and can kill.',
    safe: 'Never touch a jellyfish, not even one that lies on the beach. After a sting get out of the water and call 995.',
    here: 'Found on beaches of Sentosa in 2020 and 2022. In May 2026 scientists named it as a new species, after the island’s old name, Pulau Blakang Mati.',
  },
  {
    id: 'blue-ringed', name: 'Blue-ringed octopus', latin: 'Hapalochlaena lunulata', place: 'danger', metres: 0.12,
    size: 'Up to 12 cm long, arms and all', food: 'Mostly crabs and shrimps, hunted at night', breathes: GILLS,
    status: 'LC', year: 2014,
    look: 'Calm, it is as brown as the rock. When it feels threatened, bright blue rings appear. They are a warning: stay away.',
    danger: 'Its bite carries a poison called tetrodotoxin, which stops nerves from working. A person who is bitten may stop breathing within minutes. There is no antidote.',
    safe: 'Never pick up an octopus on the shore. The bite may not even hurt, so call 995 at once if somebody has been bitten.',
    here: 'Very rare. A diver met a blue-ringed octopus off Pulau Hantu in 2021.',
    make: blueRinged,
  },
  {
    id: 'stonefish', name: 'Hollow-cheeked stonefish', latin: 'Synanceia horrida', place: 'danger', metres: 0.6,
    size: 'Up to 60 cm long. This one is about 32 cm', food: 'Fish and shrimps that swim too close to its mouth', breathes: GILLS,
    status: 'LC', year: 2017,
    look: 'Can you find it among the stones? Look for the wide mouth, which opens upwards, and the row of spines along the back.',
    danger: 'When somebody steps on it, the spines on its back inject venom. The sting is extremely painful and can be very serious.',
    safe: 'On the shore wear covered shoes, shuffle your feet and keep out of cloudy water. After a sting get medical help at once.',
    here: 'Lives on the shore near sea walls, rocks and coral rubble. It is common, but very hard to see.',
    make: stonefish,
  },
];

export const bySpecies = (id: SpeciesId): Species => SPECIES.find((s) => s.id === id)!;
/** the visit a species gives when its sign is read, for the Fish finder */
export const visitOf = (id: SpeciesId): string => `aqua-see-${id}`;

/** How long the animals in the tanks are, in metres (the manta: from wing tip to wing tip; the turtle: its shell; the seahorse: its height; the box jellyfish: its bell). */
export const DRAWN: Record<SpeciesId, number> = {
  clownfish: 0.11, 'blue-tang': 0.28, parrotfish: 0.38, angelfish: 0.36, moray: 1.15, turtle: 0.95, 'garden-eel': 0.36, seahorse: 0.17,
  blacktip: 1.55, hammerhead: 3, 'whale-shark': 7, manta: 2.9, trevally: 0.6, humpback: 14, 'blue-whale': 27, 'moon-jelly': 0.34, 'crystal-jelly': 0.1,
  'box-jelly': 0.098, 'blue-ringed': 0.12, stonefish: 0.32,
};
/** the humpback's calf */
export const CALF = 5;
