// Deep sea food chain, in the submarine's cabin (hall 3, station 7 of the build brief). The wording follows
// the brief. The brief asks for a food chain built by dragging organisms and an energy pyramid that shows the
// losses at each level. Here the student sets picture tiles on a wall board: first the chain that runs from
// the sunlit surface down to the deep sea floor, then (enrichment) the chain at a hot vent.
//
// The organisms are real ones: phytoplankton, zooplankton such as copepods, amphipods (small shrimp-like
// animals that feed on dead material on the sea floor) and rattail fish, which hunt small animals on the sea
// floor. At vents, bacteria that make food by chemosynthesis are grazed by snails, which crabs eat.
// The energy figures are an illustration, and the board says so: about a tenth is passed on at each step.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const FOOD = {
  /** every tile: its name and what its caption says */
  organisms: {
    phytoplankton: { name: 'Phytoplankton', does: ['tiny algae: make food', 'by photosynthesis'] },
    zooplankton: { name: 'Zooplankton', does: ['tiny animals: graze', 'on phytoplankton'] },
    snow: { name: 'Marine snow', does: ['dead plankton and', 'droppings, sinking'] },
    amphipod: { name: 'Amphipod', does: ['eats dead material', 'on the sea floor'] },
    rattail: { name: 'Rattail fish', does: ['hunts small animals', 'on the sea floor'] },
    bacteria: { name: 'Vent bacteria', does: ['make food using', 'chemicals, not light'] },
    snail: { name: 'Vent snail', does: ['grazes on', 'vent bacteria'] },
    crab: { name: 'Vent crab', does: ['hunts', 'vent snails'] },
  },
  /** the chain from the sunlit surface to the deep sea floor: each one passes energy to the next */
  deep: ['phytoplankton', 'zooplankton', 'snow', 'amphipod', 'rattail'],
  /** the chain at a hot vent (enrichment) */
  vent: ['bacteria', 'snail', 'crab'],
  /** how the tiles lie on the ledge, from left to right */
  tray: ['amphipod', 'phytoplankton', 'rattail', 'snow', 'zooplankton', 'crab', 'bacteria', 'snail'],
  /** the living things that each take a level of the energy pyramid: marine snow is dead material, not a level */
  levels: { deep: ['phytoplankton', 'zooplankton', 'amphipod', 'rattail'], vent: ['bacteria', 'snail', 'crab'] },
  /** an illustration: units of energy in the producers, and the fraction passed on at each step */
  energy: { start: 10000, passedOn: 0.1 },
} as const;

export const station: Station = {
  id: 'ocean-food-chain',
  hall: 'ocean',
  number: 7,
  title: 'What do deep sea animals eat with no plants down there?',
  position: ringOf(ANCHORS['ocean-food-chain']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 11, note: 'Organisms and their environment: food chains and energy flow' }],
  enrichment: true,
  sim: 'ocean-food-chain',
  tryIt: 'Lift the picture tiles off the ledge and set them in order on the board: the chain that starts at the sunlit surface and ends on the dark sea floor. Each arrow shows the way the energy goes: from the one that is eaten, or its remains, to the one that feeds on it. Then build the chain at a hot vent.',
  explain: [
    'Producers need light for photosynthesis, so the tiny algae called phytoplankton live only in the sunlit top layer of the sea. Tiny animals called zooplankton feed on them there.',
    'No light reaches the deep sea floor, so no plants or algae grow there. Most deep sea food is dead material sinking from above: dead plankton, droppings and other remains, called marine snow. Animals such as amphipods eat it, and predators such as rattail fish eat them. Marine snow is not a living thing, so it is not a level of the energy pyramid: it is how the energy gets down.',
    'Energy is lost at each step of a food chain, mostly as heat from respiration and in waste and uneaten parts. Only a small part, often taken to be about a tenth, is passed on. (The waste and remains are lost to the animals of that chain, but they are the marine snow that feeds the animals below.) So little energy reaches the deep sea floor that fewer, slower animals live there.',
    'Enrichment: at hot vents on the sea floor, bacteria make food using the energy in chemicals from the vent water instead of light. This is called chemosynthesis. Snails graze on the bacteria and crabs eat the snails.',
  ],
  diagram: 'ocean-food-chain.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'No plants or algae grow on the deep sea floor. Where does most of the food for the animals there come from?',
      options: ['Seaweed growing on the sea floor', 'Dead material sinking from the sunlit water above', 'Sunlight that reaches the sea floor', 'Deep sea animals do not need food'],
      answer: 1,
      feedback: 'Most deep sea food is marine snow: dead plankton, droppings and other remains that sink from the sunlit water, where the producers live. The energy in it first came from sunlight.',
    },
    {
      kind: 'number',
      prompt: 'In the food chain phytoplankton → zooplankton → small fish, the phytoplankton hold 5000 kJ of energy. About 10% of the energy is passed on at each step. How much energy reaches the small fish?',
      answer: 50,
      tolerance: 0,
      unit: 'kJ',
      feedback: 'The zooplankton get 10% of 5000 kJ, which is 500 kJ. The small fish get 10% of that: 50 kJ. The rest is lost at each step, mostly as heat from respiration, so less energy is left for each level up the chain.',
    },
  ],
};
