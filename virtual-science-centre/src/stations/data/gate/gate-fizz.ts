// Why cola fizzes when it is opened, and why ice and salt make it fizz more, at the food stand (arrival plaza, station 2).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/gate/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'gate-fizz',
  hall: 'gate',
  number: 2,
  title: 'Why does cola fizz over when you add ice or salt?',
  position: ringOf(ANCHORS['gate-fizz']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 10, note: 'Rate of reactions: how fast a change goes is one question, how far it goes is another. Equilibria and Le Chatelier’s principle are A-Level' },
  ],
  sim: 'gate-fizz',
  tryIt: 'Take the cap off the bottle, then drop a smooth marble, ice and salt into fresh bottles. Compare the four curves. Which things change how fast the gas leaves, and which change how much of it can stay?',
  explain: [
    'In a sealed bottle, carbon dioxide leaves the cola and goes back into it at the same rate: CO₂(aq) ⇌ CO₂(g). This is a dynamic equilibrium. Le Chatelier’s principle says that when conditions change, the position of an equilibrium shifts so as to oppose the change.',
    'When you open the bottle, the pressure of the CO₂ over the cola falls. The equilibrium shifts to the side that makes more gas, so CO₂ comes out of solution. Warming does the same. Dissolving CO₂ gives out heat, so in warm cola the equilibrium shifts the other way, towards the gas. That is why warm cola goes flat sooner and why a cold one stays fizzy.',
    'Ice and salt do something else. An opened cola still holds more than three times as much CO₂ as can stay in it, but a bubble needs a place to begin. Inside a calm liquid that is very hard. The cracks and edges of ice cubes and salt grains hold tiny pockets of gas, and there bubbles can grow. This is called nucleation. A smooth marble has hardly any such places, so it does very little. The gas would have left without the ice too, only much more slowly.',
    'So both ideas are needed. The lower pressure is the reason why the gas has to leave, and that is Le Chatelier’s principle. The rough surface is the reason why it leaves in a rush, and that is nucleation. Dissolved salt also lets the water hold slightly less CO₂, but this effect is small. Sand would make the cola foam as well, and sand does not dissolve at all.',
  ],
  further: [
    'The equilibrium constant of CO₂(aq) ⇌ CO₂(g) is Kc = [CO₂(g)] ÷ [CO₂(aq)]. Opening the bottle changes the concentrations and not Kc. As long as the temperature stays the same, gas leaves until the ratio is back at Kc. Warming is different. It changes Kc itself, because the change takes in heat: about 20 kJ for each mole of CO₂ that comes out of solution.',
    'A second equilibrium hangs on the first. A little of the dissolved gas reacts with water: CO₂(aq) + H₂O(l) ⇌ H⁺(aq) + HCO₃⁻(aq). When CO₂ leaves, this equilibrium shifts to the left and uses up hydrogen ions. So a sparkling water that has gone flat is less acidic and has a higher pH. Cola stays sour even when it is flat, because it also holds phosphoric acid.',
  ],
  diagram: 'gate-fizz.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'CO₂(aq) ⇌ CO₂(g). A sealed bottle of cola is opened. Which statement uses Le Chatelier’s principle correctly?',
      options: [
        'The pressure over the cola falls, so the equilibrium shifts towards the gas',
        'The pressure over the cola falls, so the equilibrium shifts towards the dissolved CO₂',
        'The equilibrium does not shift, because no substance was added',
        'The air that gets in reacts with the cola and makes CO₂',
      ],
      answer: 0,
      feedback: 'The change is a lower pressure of CO₂. The shift that opposes it makes more gas, so dissolved CO₂ comes out as bubbles.',
    },
    {
      kind: 'mcq',
      prompt: 'Two open glasses of the same cola stand at the same temperature. Salt is stirred into one of them, and it foams up. After some hours both are equally flat. What did the salt do?',
      options: [
        'It reacted with the cola and made new CO₂',
        'It raised the pressure over the cola',
        'It warmed the cola so much that the gas could not stay',
        'Its grains gave bubbles many places to begin, so the surplus gas left faster',
      ],
      answer: 3,
      feedback: 'Both glasses lost nearly the same amount of gas in the end, so the salt changed the pace. Its rough grains are nucleation sites. It is a physical change: no new CO₂ is made.',
    },
  ],
};
