// What the narrator says in "Aurora borealis". Every statement is worked through in SCIENCE-CHECK.md, with its source.
import type { Line } from '../kit/script';

export const SCRIPT: Line[] = [
  { id: 'a1', gap: 4, say: ['It is close to midnight, in the far north of Norway.'] },
  { id: 'a2', gap: 1.2, say: ['At first there is only a pale green arch, low in the sky.'] },
  { id: 'a3', gap: 1.6, say: ['Then, without a sound, it begins to dance.'] },
  { id: 'a4', gap: 9, say: ['This is the aurora borealis, the northern lights.', 'And it begins a very long way from here.'] },

  { id: 'b1', gap: 2.4, say: ['It begins on the Sun, 150 million kilometres away.'] },
  { id: 'b2', gap: 0.9, say: ['The Sun’s outer atmosphere is called the corona.', 'Its temperature is more than a million degrees Celsius.'] },
  { id: 'b3', gap: 0.8, say: ['At that temperature, atoms are torn apart into electrons and positive ions.', 'Some of them move fast enough to escape from the Sun.'] },
  { id: 'b4', gap: 0.7, say: ['They stream out into space in every direction.', 'This is the solar wind.'] },
  { id: 'b5', gap: 1.4, say: ['And sometimes a huge cloud bursts out all at once, carrying billions of tonnes of matter:', 'a coronal mass ejection.'] },

  { id: 'c1', gap: 3, say: ['The solar wind rushes along at about 400 kilometres every second.'] },
  { id: 'c2', gap: 0.8, say: ['Even so, it needs about four days to reach that small blue dot: the Earth.'] },

  { id: 'd1', gap: 2.6, say: ['The Earth has a shield.', 'Moving liquid iron in its outer core makes the whole planet act like a magnet.'] },
  { id: 'd2', gap: 1, say: ['Its magnetic field reaches far out into space,', 'and turns most of the solar wind aside.'] },
  { id: 'd3', gap: 1, say: ['But the wind presses on the shield.', 'On the day side it squeezes the field.', 'On the night side it draws it out into a long tail.'] },
  { id: 'd4', gap: 0.9, say: ['Energy builds up in the tail, as it does in a stretched rubber band.'] },
  { id: 'd5', gap: 0.9, say: ['Then the field lines break, and join up again in a new shape.', 'Scientists call this magnetic reconnection.'] },
  { id: 'd6', gap: 1, say: ['The energy set free drives electrons back towards the Earth,', 'and the magnetic field guides them down, to a ring around each magnetic pole.'] },

  { id: 'e1', gap: 2.6, say: ['They plunge into the atmosphere at 20 000 kilometres a second, or even faster.'] },
  { id: 'e2', gap: 0.8, say: ['More than a hundred kilometres above the ground,', 'they crash into atoms and molecules of the air.'] },
  { id: 'e3', gap: 0.9, say: ['Each crash passes some energy to an atom.', 'For a moment the atom is excited: it holds more energy than usual.'] },
  { id: 'e4', gap: 0.6, say: ['Then it gives that energy away again, as a tiny flash of light.'] },
  { id: 'e5', gap: 1.4, say: ['One flash is far too faint to see.', 'The aurora is countless numbers of them, all at once.', 'A neon sign shines in the same way.'] },

  { id: 'f1', gap: 2.4, say: ['Its colours tell us which gas is shining, and how high up it is.'] },
  { id: 'f2', gap: 0.9, say: ['Green is the most common.', 'It comes from oxygen atoms, mostly between 100 and 200 kilometres up.'] },
  { id: 'f3', gap: 1, say: ['Above about 200 kilometres, oxygen shines red.', 'It takes an oxygen atom more than a minute, on average, to give out this red light.', 'Lower down, the air is thicker, and other particles bump into the atom first.'] },
  { id: 'f4', gap: 1, say: ['Blue and purple come from nitrogen.', 'They often show along the lower edge, when the electrons plunge deepest.'] },

  { id: 'g1', gap: 2.6, say: ['From space, the aurora is a glowing ring around the magnetic pole.', 'It is called the auroral oval.'] },
  { id: 'g2', gap: 0.9, say: ['To stand under it, go to Alaska, northern Canada or Iceland,', 'or to the far north of Norway, Sweden and Finland.'] },
  { id: 'g3', gap: 1.8, say: ['Go between September and March, when the nights are long.', 'Find a clear, dark sky, away from city lights, and watch around midnight.'] },
  { id: 'g4', gap: 2, say: ['The far south has the same lights.', 'There they are called the aurora australis, and they shine over Antarctica,', 'and at times over Tasmania and New Zealand.'] },
  { id: 'g5', gap: 1.4, say: ['About every eleven years the Sun is at its most active.', 'Then the great storms come more often,', 'and the lights can be seen much further from the poles.'] },

  { id: 'h1', gap: 3.2, say: ['So if you ever stand beneath the northern lights, remember what you are watching.'] },
  { id: 'h2', gap: 1.6, say: ['A wind from the Sun.', 'A planet with a magnetic shield.', 'And the air around us, shining in the dark.'] },
];
