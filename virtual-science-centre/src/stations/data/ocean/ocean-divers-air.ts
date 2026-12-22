// Diver's air, on the pier's north bay (hall 3, station 4 of the build brief). The wording follows the brief.
// The brief asks for a lung balloon that grows as the diver rises, a warning for holding the breath and a
// particle view. Here a model diver hangs in a glass column that stands for a 30 m dive: the student winds a
// winch to bring the diver up and presses a button to let the diver breathe out. The balloon's volume follows
// pressure × volume = constant (enrichment), with total pressure = atmospheric pressure + hρg.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const AIR = {
  /** gravitational field strength, in N/kg */
  g: 10,
  /** density of seawater, in kg/m³ */
  density: 1025,
  /** atmospheric pressure at sea level, in kPa */
  atmosphere: 101,
  /** the dive the glass column stands for, in metres */
  depth: 30,
  /** litres of air in the model's lungs after an easy breath */
  breath: 4,
  /** litres the lungs hold when they are full: the warning sounds here */
  full: 6,
  /** litres a second that leave the lungs while the diver breathes out */
  outRate: 1.6,
  /** metres the diver moves for one turn of the winch */
  perTurn: 5,
  /** seconds the winch takes over one turn when a button runs it */
  turnSeconds: 0.9,
  /** dots in the particle picture for the air the diver starts with */
  particles: 48,
} as const;

export const station: Station = {
  id: 'ocean-divers-air',
  hall: 'ocean',
  number: 4,
  title: 'Why must a diver breathe out while rising?',
  position: ringOf(ANCHORS['ocean-divers-air']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 7, note: 'Kinetic particle model of matter: gas pressure from the motion of particles' },
    { subject: 'Biology', code: 'K325', topic: 6, note: 'Respiration in humans: gas exchange in the lungs' },
  ],
  enrichment: true,
  sim: 'ocean-divers-air',
  tryIt: 'Wind the winch to bring the model diver up from 30 m, and watch the lung balloon. When the warning sounds the lungs are full: press the green button to let the diver breathe out, then carry on to the surface.',
  explain: [
    'A diver breathes air at the pressure of the water around them, so the air in the lungs is at the high pressure of the depth. At 30 m the total pressure is 101 kPa + 307.5 kPa = 408.5 kPa, about four times the pressure at the surface.',
    'As the diver rises, the water pressure falls and the air in the lungs expands. The particles of air are the same in number, but they spread through a bigger volume, so they hit the walls of the lungs less often and the gas pressure falls to match the water.',
    'Breathing out lets some of the air escape, so the lungs do not over-expand. A diver who holds their breath while rising can tear the tiny air sacs (alveoli) where gas exchange takes place. Divers are taught never to hold their breath.',
    'Enrichment: for a fixed amount of gas at a steady temperature, pressure × volume stays the same. 4 litres of air at 408.5 kPa would become 4 L × 408.5 kPa ÷ 101 kPa = 16.2 litres at the surface, far more than lungs can hold.',
  ],
  diagram: 'ocean-divers-air.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A diver rises from 30 m towards the surface and holds their breath. What happens to the air in the diver\'s lungs?',
      options: ['It is squeezed into a smaller volume', 'It expands, because the water pressure around the diver falls', 'It keeps the same volume, because no air gets in or out', 'It turns into a liquid'],
      answer: 1,
      feedback: 'The pressure of the water falls as the diver rises, so the air in the lungs expands. Breathing out lets the extra volume escape and stops the lungs over-expanding.',
    },
    {
      kind: 'mcq',
      prompt: 'The air in the lung balloon expands as the diver rises. In terms of particles, why does the pressure of this air fall?',
      options: ['The particles of air get bigger', 'The same particles are spread through a bigger volume, so they hit the walls less often', 'The particles of air stop moving', 'Particles of water get into the balloon'],
      answer: 1,
      feedback: 'Gas pressure comes from particles hitting the walls of their container. The balloon holds the same particles in a bigger volume, so fewer of them hit each square centimetre of the wall every second, and the pressure is lower.',
    },
  ],
};
