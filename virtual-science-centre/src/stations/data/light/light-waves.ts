// The wave machine, in the sound gallery of the Light and sound hall. This station is not in the build
// brief's tables: the hall was added when the owner asked for more halls. The science is general wave
// properties (Physics topic 10) and is waiting for the owner's check. The numbers of the spring are in the
// model (src/stations/sims/light/light-waves.model.ts): every wave on it travels at 1.0 m/s.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-waves',
  hall: 'light',
  number: 5,
  title: 'What travels along a spring when you shake its end?',
  position: ringOf(ANCHORS['light-waves']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 10, note: 'General wave properties: transverse and longitudinal waves, and speed = frequency × wavelength' }],
  sim: 'light-waves',
  tryIt: 'Take the handle at the end of the spring. Shake it from side to side with a steady rhythm, then to and fro, and find the speed of the wave at two different frequencies.',
  explain: [
    'A wave transfers energy from one place to another without transferring matter. The wave travelled from your hand to the far end of the spring, but each coil only vibrated about its own place: the marked coil is still at the 2.0 m mark.',
    'In a transverse wave the vibrations are at right angles to the direction in which the wave travels: shaking the handle from side to side sent crests and troughs along the spring. In a longitudinal wave the vibrations are parallel to the direction in which the wave travels: moving the handle to and fro sent compressions and rarefactions along it. Light and water waves are transverse. Sound is longitudinal.',
    'The amplitude is the greatest distance of a coil from its rest place. The wavelength is the distance between two successive crests, or two successive compressions. The frequency is the number of complete waves made each second, in hertz. The period is the time taken to make one complete wave: period = 1 ÷ frequency.',
    'Speed = frequency × wavelength. Shaking at 2.0 Hz gave a wavelength of 0.50 m, and shaking at 4.0 Hz gave 0.25 m: twice the frequency, half the wavelength, the same speed of 1.0 m/s. The speed is set by the spring, not by how fast its end is shaken. This spring is a model: on a real spring the two kinds of wave travel at different speeds.',
  ],
  diagram: 'light-waves.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A student shakes the end of a long spring 4 times each second. The crests of the wave are 0.25 m apart. What is the speed of the wave?',
      answer: 1,
      tolerance: 0.05,
      unit: 'm/s',
      feedback: 'Four complete shakes each second is a frequency of 4.0 Hz, and the distance between two successive crests is the wavelength, 0.25 m. Speed = frequency × wavelength = 4.0 Hz × 0.25 m = 1.0 m/s.',
    },
    {
      kind: 'mcq',
      prompt: 'A student moves the end of a spring to and fro, along the length of the spring. Which describes the wave that travels along it?',
      options: [
        'Transverse: the coils vibrate at right angles to the direction in which the wave travels',
        'Longitudinal: the coils vibrate parallel to the direction in which the wave travels',
        'Longitudinal: the coils travel along the spring with the wave',
        'Transverse: the coils travel along the spring with the wave',
      ],
      answer: 1,
      feedback: 'Moving the end to and fro sends compressions and rarefactions along the spring. Each coil vibrates parallel to the direction in which the wave travels, so the wave is longitudinal. The coils do not travel with the wave: it transfers energy, not matter, and the marked coil stayed about its place.',
    },
  ],
};
