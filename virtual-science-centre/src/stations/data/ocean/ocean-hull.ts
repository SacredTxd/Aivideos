// The submarine's hull, in the cabin (hall 3, station 2 of the build brief). The wording follows the brief.
// The brief says the water adds "about 10 000 kPa" at 1000 m. Worked with the museum's figures (seawater
// 1025 kg/m³, g = 10 N/kg) it is 10 250 kPa, which is what the test chamber's gauge reads. Both figures are
// worked in the unit test, and the number check accepts both answers.
// "The water adds": the gauge shows the pressure due to the water alone. The air inside a hull is at about
// atmospheric pressure, as it is above the sea, so this is the pressure the hull has to resist.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const HULL = {
  /** gravitational field strength, in N/kg */
  g: 10,
  /** density of seawater, in kg/m³ */
  density: 1025,
  /** area of the porthole the brief names, in m² */
  porthole: 0.03,
  /** the depth the brief names, in metres: the test chamber's safety valve opens at the pressure of this depth */
  depth: 1000,
  /** the brief's round figure for the pressure the water adds at that depth, in kPa */
  about: 10_000,
  /** the pump raises the pressure in clicks: each is the pressure of this many metres of seawater (205 kPa) */
  click: 20,
  /** clicks in one full stroke of the pump handle, and in one short stroke */
  strokeClicks: 5,
  shortClicks: 1,
  /**
   * The pressure at which each test hull dents, as metres of seawater. These are the exhibit's own figures: the
   * model hulls are made of thin sheet so that two of them fail within the chamber's range. The order is the
   * science: flat sides bend, so the box goes first; of two round hulls the thinner goes first.
   */
  boxDents: 240,
  thinDents: 640,
  /** wall thickness of the three model hulls, in millimetres */
  wall: { box: 3, thin: 1, thick: 3 },
} as const;

export const station: Station = {
  id: 'ocean-hull',
  hall: 'ocean',
  number: 2,
  title: "Why is the submarine's hull so thick and round?",
  position: ringOf(ANCHORS['ocean-hull']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 5, note: 'Pressure: p = F ÷ A, and the pressure due to a liquid' }],
  sim: 'ocean-hull',
  tryIt: 'Push the pump handle down, again and again, to raise the pressure of the water in the test chamber. Watch the box hull and the two round hulls, and take the pressure up to 10 250 kPa: the pressure the sea adds 1000 m down.',
  explain: [
    'The deeper the submarine goes, the greater the pressure of the water on its hull. At a depth of 1000 m the water adds about 10 000 kPa to the pressure at the surface (p = hρg = 1000 m × 1025 kg/m³ × 10 N/kg = 10 250 000 Pa, which is 10 250 kPa). The air inside the hull stays at about the pressure at the surface, so this added pressure is what the hull has to resist.',
    'Pressure is the force acting per unit area: p = F ÷ A, so F = p × A. On a porthole of area 0.03 m², a pressure of 10 000 kPa (10 000 000 Pa) gives a force of about 300 000 N.',
    'The pressure of the water acts at right angles to every part of the hull. On a round hull the pressure squeezes the wall evenly all round, so the wall is compressed, not bent. The flat sides of a box bend inwards under the same pressure, so the box hull dents first.',
    'Thick walls resist the load better than thin ones: of two round hulls, the one with the thinner wall dents first. That is why the hull of a deep-diving submarine is both thick and round. (The pressures at which the three model hulls dent belong to this exhibit only.)',
  ],
  diagram: 'ocean-hull.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A box hull and a round hull are made of the same metal, with walls of the same thickness. Both are taken deeper and deeper. Which dents first, and why?',
      options: [
        'The box hull: its flat sides bend inwards, while the round shape spreads the load evenly',
        'The round hull: the pressure on a curved surface is greater than on a flat one',
        'Both at the same depth: the pressure on them is the same, so they fail together',
        'Neither: water pressure acts only downwards, so only the top of a hull is loaded',
      ],
      answer: 0,
      feedback: 'At the same depth the pressure on both hulls is the same, and it acts at right angles to every surface. What differs is the shape. A flat side bends inwards under the load, so the box dents first. A round shape spreads the load evenly, so no part has to bend.',
    },
    {
      kind: 'number',
      prompt: 'At a depth of 1000 m the water adds about 10 000 kPa of pressure. What force does this pressure put on a porthole of area 0.03 m²? Give your answer in newtons.',
      answer: 300_000,
      tolerance: 8000,
      unit: 'N',
      feedback: 'Force = pressure × area. 10 000 kPa is 10 000 000 Pa, so F = 10 000 000 Pa × 0.03 m² = 300 000 N. With the fuller figure of 10 250 kPa, from p = hρg, the force is 307 500 N; that answer is accepted too.',
    },
  ],
};
