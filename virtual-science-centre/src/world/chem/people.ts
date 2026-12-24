// The chemists on the walls of the laboratory: who they were, what they did, and how their portraits are painted.
// The wall (walls.ts) shows a portrait with its label, and the page `chem-people` shows the same picture larger with
// more to read. The likenesses are painted in code, after how each of them is known to have looked: the hair, the
// beard, the glasses and the dress of the time. Dates and facts were looked up in December 2026. A saying is given only
// where a trustworthy source has it.
import { rng } from '../../core/math';

export type PersonId = 'lavoisier' | 'mendeleev' | 'curie' | 'ball' | 'hou' | 'hodgkin' | 'franklin' | 'zewail';

export interface Person {
  id: PersonId;
  name: string;
  /** the name in its own writing, where that helps to find it */
  written?: string;
  years: string;
  /** one line for the wall */
  line: string;
  /** a saying with its source, or (no source) a fact */
  saying: { text: string; from?: string };
  /** for the page */
  story: string[];
  matters: string;
  sources: string[];
  /** what the picture shows, for a reader who cannot see it */
  alt: string;
}

export const PEOPLE: readonly Person[] = [
  {
    id: 'lavoisier',
    name: 'Antoine and Marie-Anne Lavoisier',
    years: '1743 to 1794, and 1758 to 1836',
    line: 'They weighed everything that went into a reaction and everything that came out.',
    saying: { text: 'Antoine gave oxygen its name. Marie-Anne engraved the pictures in his textbook of 1789.' },
    story: [
      'Antoine Lavoisier weighed the substances before and after a reaction, in closed vessels. The total mass did not change. He also showed that burning is a reaction with oxygen, and that water is a compound of hydrogen and oxygen.',
      'Marie-Anne Paulze Lavoisier worked beside him in the laboratory. She drew the experiments, kept notes, translated chemistry from English and engraved the plates of apparatus for his textbook. Antoine was executed in 1794, during the French Revolution.',
    ],
    matters: 'Atoms are not made or destroyed in a chemical reaction. That is why the mass stays the same, and why every chemical equation has to be balanced.',
    sources: ['Science History Institute, Antoine-Laurent Lavoisier', 'American Chemical Society, The Chemical Revolution of Antoine-Laurent Lavoisier'],
    alt: 'A painted portrait of a man in a powdered wig and a black coat, and a woman with long pale curls and a white dress.',
  },
  {
    id: 'mendeleev',
    name: 'Dmitri Mendeleev',
    years: '1834 to 1907',
    line: 'He put the 63 known elements in order, and left gaps for some that nobody had found yet.',
    saying: { text: 'Gallium (1875), scandium (1879) and germanium (1886) filled three of his gaps.' },
    story: [
      'In 1869 Dmitri Mendeleev, who taught chemistry in St Petersburg, put the 63 known elements in order of their atomic mass. He set them out so that elements with similar properties came together. Where no known element fitted, he left a gap.',
      'He also described some of the missing elements: how heavy they would be and what compounds they would form. Gallium, scandium and germanium were found within 17 years, and they were close to what he had written.',
    ],
    matters: 'The Periodic Table lets a chemist say how an element will react before trying it. Today the elements are in order of proton number, and the few places where atomic mass gave a wrong order are settled.',
    sources: ['American Institute of Physics, A look at the first published periodic table', 'Scientific American, The evolution of the periodic system'],
    alt: 'A painted portrait of an old man with long grey hair and a full grey beard, in a dark coat.',
  },
  {
    id: 'curie',
    name: 'Marie Curie',
    years: '1867 to 1934',
    line: 'With Pierre Curie she discovered polonium and radium. She won Nobel Prizes in two sciences.',
    saying: { text: 'I am among those who think that science has great beauty.', from: 'quoted by her daughter Eve Curie in Madame Curie, 1937' },
    story: [
      'Marie Curie was born in Warsaw and worked in Paris. She found that a uranium ore gave off more radiation than its uranium could explain, so it had to hold something else. In 1898 she and Pierre Curie found two new elements in it, polonium and radium.',
      'She shared the Nobel Prize in Physics in 1903, and won the Nobel Prize in Chemistry in 1911. She is still the only person with Nobel Prizes in two different sciences.',
    ],
    matters: 'Her work showed that radiation comes from the atom itself. Radiation is used to treat tumours to this day. Its dangers were not understood at first.',
    sources: ['The Nobel Prize, Marie Curie: facts and biography', 'Eve Curie, Madame Curie, 1937'],
    alt: 'A painted portrait of a woman with wavy hair pinned up and a plain black dress with a high collar.',
  },
  {
    id: 'ball',
    name: 'Alice Ball',
    years: '1892 to 1916',
    line: 'She turned an oil into a medicine for leprosy that could be injected.',
    saying: { text: 'In 1915 she was the first woman, and the first African American, to earn a master’s degree at the College of Hawaii.' },
    story: [
      'The oil of the chaulmoogra tree was the best treatment for leprosy (Hansen’s disease) at that time. It does not mix with water, so injections of it worked badly. At 23, Alice Ball turned the fatty acids of the oil into their ethyl esters. These could be injected, and the body took them up.',
      'She died at 24, before she could publish her work. The president of the college published it and did not name her. In 1922 the doctor who had asked for her help, Harry Hollmann, called it Ball’s method in print.',
    ],
    matters: 'It was the best treatment for leprosy until new drugs came in the 1940s. It is also a story about giving credit to the person who did the work.',
    sources: ['National Geographic, Alice Ball, 2018', 'Smithsonian Magazine, Alice Ball', 'The Conversation, on Alice Ball and Arthur Dean, 2024'],
    alt: 'A painted portrait of a young woman with dark hair swept up, in a white blouse with a high lace collar.',
  },
  {
    id: 'hou',
    name: 'Hou Debang',
    written: '侯德榜',
    years: '1890 to 1974',
    line: 'He published how soda ash is made, and then found a way to make it with less waste.',
    saying: { text: 'His book Manufacture of Soda came out in New York in 1933, for everyone to use.' },
    story: [
      'Soda ash, which is sodium carbonate, is needed to make glass and soap. The best way to make it was the Solvay process, and a few large companies controlled it. At the Yongli works in Tanggu, near Tianjin, Hou Debang had to work out the details again. He then published them in a book in English.',
      'Later he changed the process. The Solvay process also makes calcium chloride, and most of that is thrown away. Hou’s process makes ammonium chloride in its place, which is sold as a fertiliser.',
    ],
    matters: 'Knowledge that is published can be used by every country. A process in which both products are useful wastes less of its raw materials.',
    sources: ['T. P. Hou, Manufacture of Soda, American Chemical Society Monograph 65, New York, 1933', 'Encyclopedia.com, Hou Te-Pang (Debang Hou)', 'Wikipedia, Hou Debang'],
    alt: 'A painted portrait of a man with short black hair and round glasses, in a grey suit and a tie.',
  },
  {
    id: 'hodgkin',
    name: 'Dorothy Hodgkin',
    years: '1910 to 1994',
    line: 'With X-rays and crystals she found the shapes of penicillin, vitamin B12 and insulin.',
    saying: { text: 'I was captured for life by chemistry and by crystals.', from: 'quoted by the Royal Society' },
    story: [
      'X-rays that pass through a crystal make a pattern of spots. From such patterns Dorothy Hodgkin worked out where every atom in a molecule stands. She found the structure of penicillin in 1945, of vitamin B12 in the 1950s and of insulin in 1969.',
      'She worked on insulin, on and off, for more than thirty years. She won the Nobel Prize in Chemistry in 1964.',
    ],
    matters: 'Once chemists know the shape of a molecule, they can work out how it does its task, and how to make it. Her structures helped people to make medicines.',
    sources: ['The Nobel Prize, Dorothy Crowfoot Hodgkin', 'The Royal Society, Dorothy Hodgkin'],
    alt: 'A painted portrait of a woman with short wavy fair hair, in a blue cardigan and a pale blouse.',
  },
  {
    id: 'franklin',
    name: 'Rosalind Franklin',
    years: '1920 to 1958',
    line: 'She studied the tiny holes in coal, and took X-ray pictures that showed the shape of DNA.',
    saying: { text: 'Science and everyday life cannot and should not be separated.', from: 'letter to her father, about 1940' },
    story: [
      'Rosalind Franklin was a physical chemist. She measured the tiny holes in coal, and showed why some kinds of coal let gases through and others hold them back. Later she found that some carbons turn into graphite when they are heated strongly, and others never do.',
      'At King’s College London she and her student Raymond Gosling took very sharp X-ray pictures of DNA. One of them, Photograph 51, was shown to James Watson without her knowledge. It helped him and Francis Crick to work out the double helix in 1953. She died at 37.',
    ],
    matters: 'Her work on carbon helps to explain charcoal and other porous solids. Her work on DNA was given too little credit in her lifetime.',
    sources: ['US National Library of Medicine, The Rosalind Franklin papers', 'King’s College London, on Photograph 51', 'Quote Investigator, 2021, on the letter printed in Brenda Maddox’s biography'],
    alt: 'A painted portrait of a young woman with short dark wavy hair and a white collar over a dark jacket.',
  },
  {
    id: 'zewail',
    name: 'Ahmed Zewail',
    years: '1946 to 2016',
    line: 'He watched chemical bonds break, with flashes of laser light that last femtoseconds.',
    saying: { text: 'One femtosecond is 0.000\u00a0000\u00a0000\u00a0000\u00a0001\u00a0s.' },
    story: [
      'Bonds break and form far too fast for a camera. Ahmed Zewail used two flashes of laser light. The first one started the reaction, and the second one looked at the molecules a moment later. By changing the time between the flashes he could follow the atoms step by step.',
      'He was born in Damanhur in Egypt and worked at the California Institute of Technology. He won the Nobel Prize in Chemistry in 1999, the first Egyptian to win a Nobel Prize in science.',
    ],
    matters: 'At the top of the energy barrier of a reaction, old bonds are partly broken and new ones are partly formed. His method was the first to show molecules at that moment.',
    sources: ['The Nobel Prize in Chemistry 1999, press release', 'American University of Beirut, Ahmed Zewail'],
    alt: 'A painted portrait of a man with short dark hair and a moustache, in a dark suit and a red tie.',
  },
];

export const personOf = (id: PersonId): Person => PEOPLE.find((p) => p.id === id)!;

/** What the page is to show. (A page is opened by its name alone, so the portrait that was pressed is left here first.) */
export const looked = { person: 'curie' as PersonId };

/* ------------------------------------------------------------------ painting */

type C = CanvasRenderingContext2D;
type Pt = [number, number];

/** A soft patch of colour: an ellipse that fades to nothing at its edge. */
function soft(c: C, x: number, y: number, rx: number, ry: number, colour: string, alpha: number, turn = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(rx, ry);
  const f = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  f.addColorStop(0, colour);
  f.addColorStop(0.45, `${colour}b0`);
  f.addColorStop(1, `${colour}00`);
  c.globalAlpha *= alpha;
  c.fillStyle = f;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

/** A closed smooth shape through these points. */
function blob(c: C, pts: Pt[]): void {
  const n = pts.length;
  c.beginPath();
  c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    const [u, v] = pts[(i + 1) % n];
    c.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2);
  }
  c.closePath();
}

/** Brush strokes from `a` to `b` through `m`, `n` of them, side by side with a little disorder. */
function strands(c: C, rand: () => number, from: [Pt, Pt], mid: [Pt, Pt], to: [Pt, Pt], n: number, colours: string[], width: number, alpha: number): void {
  const mix = (p: [Pt, Pt], t: number, j: number): Pt => [p[0][0] + (p[1][0] - p[0][0]) * t + (rand() - 0.5) * j, p[0][1] + (p[1][1] - p[0][1]) * t + (rand() - 0.5) * j];
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const t = n < 2 ? 0.5 : i / (n - 1);
    const [a, m, b] = [mix(from, t, 0.7), mix(mid, t, 1), mix(to, t, 1.4)];
    c.strokeStyle = colours[Math.floor(rand() * colours.length)];
    c.lineWidth = width * (0.6 + rand() * 0.8);
    c.globalAlpha = alpha * (0.6 + rand() * 0.4);
    c.beginPath();
    c.moveTo(...a);
    c.quadraticCurveTo(...m, ...b);
    c.stroke();
  }
  c.restore();
}

interface Face {
  x: number;
  y: number;
  /** 1 is a face 25 wide and 39 high, in units of a picture 100 wide */
  s: number;
  /** how far the features are turned to one side (-1 to 1) */
  turn: number;
  skin: { light: string; mid: string; dark: string; lip: string };
  eye: string;
  brow: { colour: string; w: number };
  /** width of the jaw, 1 is ordinary */
  jaw?: number;
  nose?: number;
  /** lines of age, 0 to 1 */
  age?: number;
  /** a small fold over the inner corner of the eye */
  fold?: boolean;
  smile?: number;
}

const PALE = { light: '#f6dcc4', mid: '#e3b896', dark: '#a9745a', lip: '#b8655c' };

/** The neck, the head and the features, lit from the upper left. The origin of the drawing is between the eyes. */
function face(c: C, f: Face): void {
  const { light, mid, dark, lip } = f.skin;
  const j = f.jaw ?? 1;
  const nw = f.nose ?? 1;
  const age = f.age ?? 0;
  const smile = f.smile ?? 0;
  const t = f.turn * 1.6;
  c.save();
  c.translate(f.x, f.y);
  c.scale(f.s, f.s);

  // the neck, in the shade of the jaw
  const neck = c.createLinearGradient(-8, 0, 9, 0);
  neck.addColorStop(0, mid);
  neck.addColorStop(0.45, mid);
  neck.addColorStop(1, dark);
  c.fillStyle = neck;
  c.beginPath();
  c.moveTo(-6.6 * j, 12);
  c.quadraticCurveTo(-6.6, 23, -7.6, 26);
  c.quadraticCurveTo(0, 30, 7.8, 26);
  c.quadraticCurveTo(6.8, 23, 6.8 * j, 12);
  c.fill();
  soft(c, 1, 20.5, 9, 6, dark, 0.85);

  // ears
  for (const s of [-1, 1]) {
    c.fillStyle = s < 0 ? mid : dark;
    c.beginPath();
    c.ellipse(s * 12.4 - t * 0.3, 3.2, 1.9, 3.7, s * -0.12, 0, Math.PI * 2);
    c.fill();
    soft(c, s * 12.3 - t * 0.3, 3.4, 1.2, 2.4, dark, 0.7);
  }

  // the head
  const head = (): void => {
    c.beginPath();
    c.moveTo(0, -20);
    c.bezierCurveTo(9.5, -20, 13, -13, 12.6, -3);
    c.bezierCurveTo(12.5, 4, 11.6 * j, 9.5, 9.4 * j, 13.6);
    c.bezierCurveTo(6.8 * j, 17.6, 3.6, 19.8, 0, 19.8);
    c.bezierCurveTo(-3.6, 19.8, -6.8 * j, 17.6, -9.4 * j, 13.6);
    c.bezierCurveTo(-11.6 * j, 9.5, -12.5, 4, -12.6, -3);
    c.bezierCurveTo(-13, -13, -9.5, -20, 0, -20);
    c.closePath();
  };
  const g = c.createLinearGradient(-12, -8, 13, 8);
  g.addColorStop(0, light);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, dark);
  head();
  c.fillStyle = g;
  c.fill();
  c.save();
  head();
  c.clip();
  soft(c, -3.5 + t, -10, 8, 6, light, 0.75);
  soft(c, -6 + t, 6.5, 5, 4.4, light, 0.6);
  soft(c, 5.5 + t, 7, 3.6, 3.4, light, 0.28);
  soft(c, -6.6 + t, 7.6, 3.4, 2.6, lip, 0.22);
  soft(c, 6 + t, 7.8, 3.2, 2.4, lip, 0.2);
  soft(c, 13, 8, 6, 15, dark, 0.55);
  soft(c, 0, 21, 8, 4.4, dark, 0.45);
  // the sockets of the eyes
  for (const s of [-1, 1]) soft(c, s * 5 + t, -0.9, 4, 2.9, dark, 0.42);
  c.restore();

  // the nose: its shaded side, its wings and its tip
  c.save();
  c.globalAlpha = 0.5;
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(1.1 + t, -2);
  c.quadraticCurveTo(1.7 + t * 1.2, 4, 2.5 * nw + t * 1.3, 7.4);
  c.quadraticCurveTo(1.6 + t * 1.3, 8.6, 0.5 + t * 1.3, 8.4);
  c.quadraticCurveTo(1 + t * 1.2, 3, 0.4 + t, -2);
  c.fill();
  c.restore();
  soft(c, -0.3 + t * 1.3, 6.4, 1.5, 1.7, light, 0.95);
  soft(c, -0.2 + t, 1.4, 0.8, 4.2, light, 0.75);
  soft(c, 0.4 + t * 1.2, 9.4, 3.4, 1, dark, 0.7);
  c.strokeStyle = dark;
  c.lineCap = 'round';
  c.lineWidth = 0.42;
  c.beginPath();
  c.moveTo(-2.4 * nw + t * 1.3, 6.4);
  c.quadraticCurveTo(-3.1 * nw + t * 1.3, 8, -1.9 * nw + t * 1.3, 8.4);
  c.moveTo(2.5 * nw + t * 1.3, 6.3);
  c.quadraticCurveTo(3.1 * nw + t * 1.3, 8, 1.9 * nw + t * 1.3, 8.4);
  c.stroke();
  c.fillStyle = '#3a211acc';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * 1.15 * nw + t * 1.3, 8.35, 0.72, 0.36, s * 0.25, 0, Math.PI * 2);
    c.fill();
  }

  // the eyes
  for (const s of [-1, 1]) {
    const x = s * 5.05 + t;
    c.save();
    c.translate(x, 0);
    c.scale(s, 1);
    const almond = (): void => {
      c.beginPath();
      c.moveTo(-2.5, f.fold ? 0.55 : 0.4);
      c.quadraticCurveTo(-0.4, f.fold ? -1.35 : -1.75, 2.6, -0.1);
      c.quadraticCurveTo(0.4, 1.5, -2.5, f.fold ? 0.55 : 0.4);
    };
    almond();
    c.fillStyle = '#f3ede4';
    c.fill();
    c.save();
    almond();
    c.clip();
    const ix = (t * 0.25 * s) / 1.6;
    c.fillStyle = f.eye;
    c.beginPath();
    c.arc(ix, -0.12, 1.32, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#120d0b';
    c.beginPath();
    c.arc(ix, -0.12, 0.66, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(30, 15, 10, 0.32)';
    c.fillRect(-3, -2, 6, 1.35);
    c.restore();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(ix - 0.42 * s, -0.55, 0.3, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#2b1a14';
    c.lineWidth = 0.5;
    c.beginPath();
    c.moveTo(-2.5, f.fold ? 0.55 : 0.4);
    c.quadraticCurveTo(-0.4, f.fold ? -1.35 : -1.75, 2.75, -0.15);
    c.stroke();
    c.strokeStyle = dark;
    c.lineWidth = 0.32;
    c.beginPath();
    c.moveTo(-2, -1.2);
    c.quadraticCurveTo(0, f.fold ? -2.1 : -2.75, 2.9, -1.1);
    c.moveTo(-2, 1.2);
    c.quadraticCurveTo(0.3, 2.1, 2.4, 0.9);
    c.stroke();
    if (age > 0) {
      c.globalAlpha = age * 0.75;
      c.beginPath();
      c.moveTo(-2.2, 2.2);
      c.quadraticCurveTo(0, 3.5, 2.6, 2.1);
      c.moveTo(3.6, -0.4);
      c.lineTo(5.2, -1);
      c.moveTo(3.6, 0.3);
      c.lineTo(5.3, 0.6);
      c.stroke();
      c.globalAlpha = 1;
    }
    // the brow
    c.strokeStyle = f.brow.colour;
    c.lineWidth = f.brow.w;
    c.beginPath();
    c.moveTo(-2.6, -3.5);
    c.quadraticCurveTo(0.4, -5, 3.6, -3.4);
    c.stroke();
    c.restore();
  }

  // the mouth
  const my = 12.7;
  c.save();
  c.translate(t * 1.1, 0);
  c.fillStyle = lip;
  c.beginPath();
  c.moveTo(-3.5, my - smile * 0.5);
  c.quadraticCurveTo(-1.5, my - 1.35, 0, my - 0.8);
  c.quadraticCurveTo(1.5, my - 1.35, 3.5, my - smile * 0.5);
  c.quadraticCurveTo(0, my + 0.35 + smile * 0.5, -3.5, my - smile * 0.5);
  c.fill();
  c.globalAlpha = 0.72;
  c.beginPath();
  c.moveTo(-3.1, my + 0.05);
  c.quadraticCurveTo(0, my + 2.9, 3.1, my + 0.05);
  c.quadraticCurveTo(0, my + 0.6, -3.1, my + 0.05);
  c.fill();
  c.globalAlpha = 1;
  c.strokeStyle = '#5a2a24';
  c.lineWidth = 0.34;
  c.beginPath();
  c.moveTo(-3.7, my - smile * 0.6);
  c.quadraticCurveTo(0, my + 0.35 + smile * 0.55, 3.7, my - smile * 0.6);
  c.stroke();
  soft(c, -0.8, my + 0.95, 1.6, 0.5, light, 0.5);
  soft(c, 0.3, my + 2.7, 2.6, 0.9, dark, 0.5);
  if (age > 0) {
    c.strokeStyle = dark;
    c.globalAlpha = age * 0.7;
    c.beginPath();
    c.moveTo(-3.6, 8);
    c.quadraticCurveTo(-5.6, 10, -5.3, 12.6);
    c.moveTo(3.8, 8);
    c.quadraticCurveTo(5.8, 10, 5.5, 12.6);
    c.moveTo(-6, -10.5);
    c.quadraticCurveTo(0, -11.4, 6, -10.4);
    c.moveTo(-5, -13);
    c.quadraticCurveTo(0, -13.8, 5, -12.9);
    c.stroke();
  }
  c.restore();
  c.restore();
}

/** The shoulders: a garment that fills the foot of the picture from the neck out. */
function shoulders(c: C, x: number, y: number, half: number, foot: number, light: string, dark: string): void {
  const g = c.createLinearGradient(x - half, y, x + half, y + 14);
  g.addColorStop(0, light);
  g.addColorStop(0.55, dark);
  g.addColorStop(1, dark);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - 7, y);
  c.bezierCurveTo(x - 14, y + 7, x - half * 0.86, y + 7, x - half, y + 24);
  c.lineTo(x - half - 3, foot);
  c.lineTo(x + half + 3, foot);
  c.lineTo(x + half, y + 24);
  c.bezierCurveTo(x + half * 0.86, y + 7, x + 14, y + 7, x + 7, y);
  c.closePath();
  c.fill();
}

/** A dark ground with a glow behind the head and the marks of a wide brush. */
function ground(c: C, rand: () => number, dark: string, glow: string, x = 44, y = 40): void {
  c.fillStyle = dark;
  c.fillRect(0, 0, 100, 110);
  soft(c, x, y, 62, 60, glow, 0.95);
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const [a, b] = [rand() * 100, rand() * 110];
    c.strokeStyle = rand() < 0.5 ? dark : glow;
    c.globalAlpha = 0.1 + rand() * 0.12;
    c.lineWidth = 1.5 + rand() * 3;
    c.beginPath();
    c.moveTo(a, b);
    c.quadraticCurveTo(a + 4, b - 3, a + 7 + rand() * 6, b + (rand() - 0.5) * 6);
    c.stroke();
  }
  c.restore();
}

/** A collar, a tie and the two lapels of a jacket, below a neck at (x, y). */
function suit(c: C, x: number, y: number, tie: [string, string], cloth: string, edge: string): void {
  c.fillStyle = '#f4f3ee';
  c.beginPath();
  c.moveTo(x - 9, y - 2);
  c.lineTo(x, y + 26);
  c.lineTo(x + 9.5, y - 2);
  c.closePath();
  c.fill();
  c.fillStyle = tie[0];
  c.beginPath();
  c.moveTo(x - 2.2, y + 5);
  c.lineTo(x + 2.4, y + 5);
  c.lineTo(x + 1.6, y + 9);
  c.lineTo(x + 4, y + 34);
  c.lineTo(x - 3.6, y + 34);
  c.lineTo(x - 1.4, y + 9);
  c.closePath();
  c.fill();
  soft(c, x + 1.6, y + 20, 2, 14, tie[1], 0.8);
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#b9bdc4';
  c.lineWidth = 0.4;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(x + s * 7.2, y - 3.5);
    c.lineTo(x + s * 0.4, y + 5.4);
    c.lineTo(x + s * 6.6, y + 9.5);
    c.lineTo(x + s * 10.4, y + 1.5);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.fillStyle = cloth;
  c.strokeStyle = edge;
  c.lineWidth = 0.6;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(x + s * 9.6, y - 1);
    c.lineTo(x + s * 15.5, y + 11);
    c.lineTo(x + s * 11.5, y + 13);
    c.lineTo(x + s * 14, y + 16);
    c.lineTo(x + s * 3.4, y + 40);
    c.lineTo(x + s * 1.5, y + 40);
    c.lineTo(x + s * 6.6, y + 14);
    c.closePath();
    c.fill();
    c.stroke();
  }
}

/** Round glasses for a face at (x, y) with scale s. */
function glasses(c: C, x: number, y: number, s: number, t: number): void {
  c.save();
  c.translate(x + t * 1.6 * s, y);
  c.scale(s, s);
  c.strokeStyle = '#1b1a1d';
  c.lineWidth = 0.62;
  for (const k of [-1, 1]) {
    c.beginPath();
    c.arc(k * 5.1, 0.1, 4, 0, Math.PI * 2);
    c.fillStyle = 'rgba(225, 240, 250, 0.13)';
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(k * 9.1, -0.6);
    c.lineTo(k * 12.6, -1);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-1.2, -0.5);
  c.quadraticCurveTo(0, -1.4, 1.2, -0.5);
  c.stroke();
  c.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  c.lineWidth = 0.4;
  for (const k of [-1, 1]) {
    c.beginPath();
    c.arc(k * 5.1, 0.1, 3.2, Math.PI * 1.08, Math.PI * 1.4);
    c.stroke();
  }
  c.restore();
}

const PAINT: Record<PersonId, (c: C, rand: () => number) => void> = {
  lavoisier(c, rand) {
    ground(c, rand, '#2a2523', '#8d7a66', 46, 36);
    // a glass balloon on its stand, as in the plates she engraved
    c.save();
    c.globalAlpha = 0.6;
    c.strokeStyle = '#d9e4e4';
    c.lineWidth = 0.7;
    c.beginPath();
    c.arc(88, 74, 9, 0, Math.PI * 2);
    c.moveTo(86, 65.4);
    c.lineTo(86, 55);
    c.moveTo(90, 65.4);
    c.lineTo(90, 55);
    c.stroke();
    soft(c, 85, 70, 5, 5, '#ffffff', 0.6);
    c.restore();
    // she stands behind him: long powdered curls, a white dress and a blue sash
    const [hx, hy] = [63, 38];
    c.fillStyle = '#b79f7c';
    blob(c, [[44, 40], [46, 24], [54, 15], [65, 13], [77, 18], [83, 30], [84, 46], [88, 60], [82, 74], [72, 74], [68, 60], [52, 58], [44, 52]]);
    c.fill();
    shoulders(c, hx, hy + 19, 26, 110, '#f6f2ea', '#c9c4ba');
    face(c, { x: hx, y: hy, s: 0.84, turn: -0.5, skin: { light: '#fbe6d4', mid: '#ecc7ab', dark: '#b7866c', lip: '#c2655f' }, eye: '#5b7fa3', brow: { colour: '#8d7350', w: 0.7 }, smile: 0.7, jaw: 0.92 });
    c.fillStyle = '#fbf9f3';
    blob(c, [[48, 60], [56, 57], [63, 63], [71, 57], [80, 60], [77, 69], [63, 72], [51, 69]]);
    c.fill();
    strands(c, rand, [[50, 60], [78, 60]], [[52, 66], [76, 66]], [[54, 71], [72, 71]], 18, ['#d8d3c8', '#ffffff'], 0.7, 0.8);
    // the curls, light over dark
    const curl = ['#d9c49e', '#c6ae86', '#a98e66', '#eadbbd'];
    strands(c, rand, [[52, 24], [60, 18]], [[45, 30], [46, 24]], [[46, 46], [52, 30]], 26, curl, 1.5, 0.95);
    strands(c, rand, [[60, 18], [72, 20]], [[66, 14], [82, 20]], [[74, 26], [82, 42]], 34, curl, 1.5, 0.95);
    strands(c, rand, [[72, 24], [80, 34]], [[84, 40], [88, 46]], [[74, 66], [86, 66]], 34, curl, 1.6, 0.95);
    strands(c, rand, [[52, 26], [72, 24]], [[60, 19], [68, 19]], [[53, 31], [74, 31]], 20, curl, 1.2, 0.9);
    // he sits in front: a powdered wig with rolls at the sides, a black coat and a white cravat
    const [x, y] = [33, 54];
    c.fillStyle = '#9c968c';
    blob(c, [[17, 58], [17, 44], [22, 34], [33, 30], [44, 34], [49, 44], [49, 58], [44, 66], [22, 66]]);
    c.fill();
    shoulders(c, x, y + 20, 31, 110, '#3b3a42', '#131318');
    face(c, { x, y, s: 0.92, turn: 0.5, skin: PALE, eye: '#5c6b55', brow: { colour: '#6d5a48', w: 0.8 }, smile: 0.35, age: 0.25 });
    const wig = ['#e9e5dc', '#cfc9bd', '#b3ac9f', '#f7f4ee'];
    strands(c, rand, [[24, 46], [43, 46]], [[27, 34], [40, 34]], [[30, 32], [36, 31]], 30, wig, 1.4, 0.95);
    strands(c, rand, [[22, 40], [33, 34]], [[17, 42], [20, 38]], [[19, 58], [23, 50]], 26, wig, 1.4, 0.95);
    strands(c, rand, [[33, 34], [45, 40]], [[46, 38], [50, 42]], [[43, 50], [47, 58]], 26, wig, 1.4, 0.95);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const cy = y - 1 + i * 5.4;
        const cx = x + s * 14.4;
        const g = c.createLinearGradient(cx, cy - 3, cx, cy + 3);
        g.addColorStop(0, '#f7f4ee');
        g.addColorStop(1, '#928b7e');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(cx, cy, 4.2, 2.7, 0, 0, Math.PI * 2);
        c.fill();
      }
    c.fillStyle = '#fbfaf6';
    blob(c, [[26, 73], [33, 75], [41, 73], [43, 80], [39, 92], [33, 97], [28, 92], [24, 80]]);
    c.fill();
    strands(c, rand, [[28, 75], [39, 75]], [[27, 84], [40, 84]], [[30, 95], [37, 95]], 16, ['#cfd0d2', '#ffffff', '#e4e3df'], 0.8, 0.85);
  },

  mendeleev(c, rand) {
    ground(c, rand, '#1d211d', '#5d6a54', 42, 36);
    // rows of a table, with gaps
    c.save();
    c.globalAlpha = 0.34;
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 9; j++) {
        if ((i === 2 && j === 5) || (i === 4 && j === 3) || (i === 1 && j === 7)) continue;
        c.fillStyle = (i + j) % 4 ? '#c9d2ae' : '#e0c98a';
        c.fillRect(4 + i * 15.6, 5 + j * 6.4, 12.6, 4.4);
      }
    c.restore();
    soft(c, 48, 42, 42, 44, '#1d211d', 0.7);
    const [x, y] = [50, 43];
    const hair = ['#cfc8ba', '#a59d8f', '#e6e0d3', '#877f73'];
    c.fillStyle = '#7f786c';
    blob(c, [[26, 62], [27, 44], [32, 28], [43, 19], [57, 19], [68, 28], [73, 44], [74, 62], [70, 74], [30, 74]]);
    c.fill();
    shoulders(c, x, y + 24, 37, 110, '#4a4038', '#17130f');
    strands(c, rand, [[33, 32], [38, 26]], [[25, 46], [30, 46]], [[25, 72], [36, 70]], 46, hair, 1.6, 0.95);
    strands(c, rand, [[62, 26], [67, 32]], [[70, 46], [75, 46]], [[64, 70], [75, 72]], 46, ['#a59d8f', '#877f73', '#6f685d', '#c2baab'], 1.6, 0.95);
    face(c, { x, y, s: 1.08, turn: 0.25, skin: { light: '#f3d6bd', mid: '#dbae8d', dark: '#99684f', lip: '#a5615a' }, eye: '#5d7389', brow: { colour: '#8b8375', w: 1.35 }, age: 0.9, nose: 1.12 });
    // the forehead is high: the hair starts well back and falls to both sides
    strands(c, rand, [[48, 22], [38, 27]], [[38, 23], [34, 32]], [[36, 38], [36, 46]], 22, hair, 1.3, 0.95);
    strands(c, rand, [[51, 22], [62, 27]], [[62, 23], [66, 32]], [[64, 38], [64, 46]], 22, ['#b3ab9d', '#8f8779', '#cfc8ba'], 1.3, 0.95);
    // the beard and the moustache
    c.fillStyle = '#8f877a';
    blob(c, [[37, 52], [41, 56], [50, 57], [59, 56], [63, 52], [65, 64], [62, 78], [55, 90], [50, 93], [45, 90], [38, 78], [35, 64]]);
    c.fill();
    strands(c, rand, [[38, 53], [62, 53]], [[34, 68], [66, 68]], [[44, 91], [56, 91]], 80, hair, 1.25, 0.9);
    strands(c, rand, [[43, 58], [57, 58]], [[42, 70], [58, 70]], [[45, 84], [55, 84]], 36, ['#efeade', '#d9d2c4'], 0.9, 0.85);
    c.fillStyle = '#a5615a';
    c.beginPath();
    c.ellipse(50.6, 57.6, 2.9, 0.75, 0, 0, Math.PI * 2);
    c.fill();
    strands(c, rand, [[50, 53.6], [50, 55]], [[45, 53], [44, 57]], [[38, 60], [42, 63]], 20, hair, 1.1, 0.95);
    strands(c, rand, [[51, 53.6], [51, 55]], [[56, 53], [57, 57]], [[63, 60], [59, 63]], 20, hair, 1.1, 0.95);
  },

  curie(c, rand) {
    ground(c, rand, '#1a2224', '#54685f', 42, 38);
    // a flask that glows faintly in the dark
    soft(c, 86, 78, 17, 20, '#7ff0c0', 0.5);
    c.save();
    c.globalAlpha = 0.75;
    c.strokeStyle = '#cfeee2';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(84, 62);
    c.lineTo(84, 70);
    c.lineTo(78, 86);
    c.lineTo(94, 86);
    c.lineTo(88, 70);
    c.lineTo(88, 62);
    c.stroke();
    c.fillStyle = '#9dffd8';
    c.globalAlpha = 0.5;
    c.beginPath();
    c.moveTo(80.5, 80);
    c.lineTo(91.5, 80);
    c.lineTo(94, 86);
    c.lineTo(78, 86);
    c.fill();
    c.restore();
    const [x, y] = [48, 45];
    const hair = ['#8d7a63', '#6e5c49', '#b09a7c', '#574737'];
    c.fillStyle = '#5b4a3a';
    blob(c, [[31, 46], [31, 32], [37, 21], [48, 16], [60, 20], [66, 32], [65, 46], [60, 54], [36, 54]]);
    c.fill();
    c.fillStyle = '#6a5744';
    blob(c, [[40, 18], [42, 11], [50, 8], [58, 11], [60, 18], [50, 21]]);
    c.fill();
    strands(c, rand, [[41, 18], [59, 18]], [[42, 11], [58, 11]], [[48, 9], [52, 9]], 24, hair, 1.2, 0.9);
    shoulders(c, x, y + 24, 33, 110, '#2e3038', '#0c0d11');
    face(c, { x, y, s: 1.04, turn: 0.3, skin: { light: '#f7e0cb', mid: '#e2bb9b', dark: '#a27459', lip: '#ad675f' }, eye: '#7d8c93', brow: { colour: '#6e5c49', w: 0.85 }, age: 0.45, jaw: 0.97 });
    c.fillStyle = '#5b4a3a';
    c.beginPath();
    c.ellipse(48.5, 21.5, 9, 5.6, 0, 0, Math.PI * 2);
    c.fill();
    // wavy hair, drawn back from the forehead and pinned up, with loose ends
    strands(c, rand, [[48, 27], [36, 41]], [[38, 23], [31, 32]], [[44, 15], [34, 24]], 40, hair, 1.3, 0.95);
    strands(c, rand, [[49, 27], [61, 41]], [[59, 23], [66, 32]], [[52, 15], [63, 24]], 40, ['#6e5c49', '#574737', '#8d7a63'], 1.3, 0.95);
    strands(c, rand, [[36, 36], [35, 46]], [[32, 36], [31, 46]], [[32, 42], [35, 53]], 14, hair, 0.9, 0.9);
    strands(c, rand, [[61, 36], [62, 46]], [[65, 36], [66, 46]], [[64, 42], [61, 53]], 14, hair, 0.9, 0.9);
    strands(c, rand, [[38, 22], [58, 20]], [[34, 17], [62, 15]], [[33, 23], [66, 24]], 16, hair, 0.45, 0.7);
    // a plain high collar
    c.fillStyle = '#15161b';
    blob(c, [[38.5, 63], [48, 67], [57.5, 63], [60, 72], [48, 77], [36, 72]]);
    c.fill();
    strands(c, rand, [[39, 65], [57, 65]], [[40, 70], [56, 70]], [[38, 74], [58, 74]], 14, ['#3b3d47', '#24262d'], 0.6, 0.8);
    soft(c, 32, 84, 12, 14, '#4a4d5a', 0.5);
  },

  ball(c, rand) {
    ground(c, rand, '#23301f', '#7d8f5c', 44, 38);
    // leaves of the chaulmoogra tree
    c.save();
    c.globalAlpha = 0.55;
    for (const [lx, ly, a, s] of [[12, 22, 0.7, 1], [20, 10, 1.3, 0.9], [6, 42, 0.2, 0.9], [88, 16, 2.1, 1], [94, 36, 2.7, 0.95], [80, 6, 1.6, 0.8]] as const) {
      c.save();
      c.translate(lx, ly);
      c.rotate(a);
      c.scale(s, s);
      c.fillStyle = '#4f7a3c';
      c.beginPath();
      c.moveTo(-10, 0);
      c.quadraticCurveTo(0, -6.5, 11, 0);
      c.quadraticCurveTo(0, 6.5, -10, 0);
      c.fill();
      c.strokeStyle = '#a8c67a';
      c.lineWidth = 0.5;
      c.beginPath();
      c.moveTo(-10, 0);
      c.lineTo(10, 0);
      c.stroke();
      c.restore();
    }
    c.restore();
    const [x, y] = [50, 44];
    const hair = ['#2a1d18', '#3d2b22', '#17100d', '#4c372b'];
    c.fillStyle = '#1d1411';
    blob(c, [[31, 42], [31, 28], [38, 17], [50, 12], [62, 17], [69, 28], [69, 42], [64, 51], [36, 51]]);
    c.fill();
    shoulders(c, x, y + 24, 32, 110, '#fbf8f0', '#c8c3b6');
    face(c, { x, y, s: 1.02, turn: -0.3, skin: { light: '#c98f66', mid: '#a56c48', dark: '#63391f', lip: '#93483f' }, eye: '#38211a', brow: { colour: '#22150f', w: 0.95 }, nose: 1.15, smile: 0.45, jaw: 0.96 });
    c.fillStyle = '#1d1411';
    c.beginPath();
    c.ellipse(50, 21, 10, 6, 0, 0, Math.PI * 2);
    c.fill();
    // hair swept up and back in a soft roll
    strands(c, rand, [[50, 27], [38, 39]], [[40, 20], [31, 28]], [[47, 13], [35, 22]], 44, hair, 1.5, 0.95);
    strands(c, rand, [[50, 27], [62, 39]], [[60, 20], [69, 28]], [[53, 13], [65, 22]], 44, hair, 1.5, 0.95);
    strands(c, rand, [[38, 38], [37, 48]], [[33, 36], [32, 46]], [[32, 34], [35, 50]], 12, hair, 1, 0.9);
    strands(c, rand, [[62, 38], [63, 48]], [[67, 36], [68, 46]], [[68, 34], [65, 50]], 12, hair, 1, 0.9);
    strands(c, rand, [[42, 18], [56, 16]], [[46, 14], [60, 15]], [[40, 24], [62, 23]], 12, ['#7a5b45', '#5f4635'], 0.5, 0.6);
    // a white blouse with a high collar of lace
    c.fillStyle = '#fdfbf4';
    blob(c, [[41, 61], [50, 65], [59, 61], [61, 71], [50, 76], [39, 71]]);
    c.fill();
    strands(c, rand, [[41, 63], [59, 63]], [[42, 68], [58, 68]], [[40, 73], [60, 73]], 20, ['#d4cdbd', '#b9b19f'], 0.45, 0.8);
    for (let i = 0; i < 11; i++) {
      c.fillStyle = i % 2 ? '#e7e1d3' : '#ffffff';
      c.beginPath();
      c.arc(40 + i * 2, 72.4 + 2.6 * Math.sin((i / 10) * Math.PI), 1.35, 0, Math.PI * 2);
      c.fill();
    }
    strands(c, rand, [[34, 80], [66, 80]], [[36, 92], [64, 92]], [[38, 110], [62, 110]], 22, ['#d9d4c6', '#ffffff', '#c4beae'], 0.8, 0.6);
    c.fillStyle = '#7fb0a4';
    c.beginPath();
    c.ellipse(50, 77.5, 2.1, 1.6, 0, 0, Math.PI * 2);
    c.fill();
  },

  hou(c, rand) {
    ground(c, rand, '#22262e', '#6d7c8e', 44, 38);
    // the towers of a soda works
    c.save();
    c.globalAlpha = 0.5;
    c.fillStyle = '#9fb0c2';
    for (const [tx, tw, th] of [[6, 7, 52], [16, 5, 40], [84, 7, 56], [93, 5, 44]] as const) {
      c.fillRect(tx, 84 - th, tw, th);
      c.fillStyle = '#7d8fa3';
      for (let k = 1; k < 7; k++) c.fillRect(tx - 0.8, 84 - th + (k * th) / 7, tw + 1.6, 0.8);
      c.fillStyle = '#9fb0c2';
    }
    c.restore();
    const [x, y] = [50, 45];
    const hair = ['#17171b', '#26262c', '#33333b', '#0e0e11'];
    c.fillStyle = '#141418';
    blob(c, [[34, 44], [34, 30], [39, 22], [50, 19], [61, 22], [66, 30], [66, 44], [62, 40], [38, 40]]);
    c.fill();
    shoulders(c, x, y + 24, 37, 110, '#7b838e', '#3b414b');
    face(c, { x, y, s: 1.05, turn: 0.25, skin: { light: '#f3d5ae', mid: '#dcb084', dark: '#9a6c49', lip: '#ab6555' }, eye: '#2f1f18', brow: { colour: '#1d1b1c', w: 1.05 }, fold: true, age: 0.35, nose: 1.06, smile: 0.3 });
    // short black hair, parted on one side
    strands(c, rand, [[43, 27], [62, 30]], [[46, 20], [64, 22]], [[36, 24], [65, 34]], 44, hair, 1.5, 0.98);
    strands(c, rand, [[43, 25], [40, 29]], [[38, 23], [36, 27]], [[36, 32], [37, 40]], 24, hair, 1.3, 0.98);
    strands(c, rand, [[60, 27], [63, 31]], [[64, 28], [65, 34]], [[64, 38], [63, 41]], 16, hair, 1.2, 0.98);
    strands(c, rand, [[45, 24], [56, 23]], [[50, 21], [60, 22]], [[58, 23], [64, 28]], 10, ['#5b5e6b', '#4a4c57'], 0.45, 0.6);
    suit(c, x, y + 23, ['#2c3a63', '#141d38'], '#68707b', '#3b414b');
    glasses(c, x, y, 1.05, 0.25);
  },

  hodgkin(c, rand) {
    ground(c, rand, '#1f2a3a', '#7089a5', 44, 38);
    // contours of a map of electrons, as she drew them on sheets of glass
    c.save();
    c.strokeStyle = '#d9e8f5';
    c.lineWidth = 0.55;
    for (const [ox, oy] of [[12, 18], [22, 34], [9, 50], [86, 14], [92, 32], [82, 48], [94, 62]] as const)
      for (let k = 1; k <= 4; k++) {
        c.globalAlpha = 0.62 - k * 0.11;
        c.beginPath();
        c.ellipse(ox, oy, 1.7 * k, 1.35 * k, ox, 0, Math.PI * 2);
        c.stroke();
      }
    c.restore();
    const [x, y] = [50, 45];
    const hair = ['#c9ad7d', '#a88a5c', '#e2cda2', '#8a6e47'];
    c.fillStyle = '#8f7349';
    blob(c, [[31, 50], [30, 34], [36, 22], [48, 16], [62, 19], [70, 32], [70, 50], [66, 58], [60, 54], [40, 54], [35, 58]]);
    c.fill();
    shoulders(c, x, y + 24, 33, 110, '#5f86b8', '#2c456b');
    face(c, { x, y, s: 1.03, turn: -0.35, skin: { light: '#fbe3d0', mid: '#ebc3a6', dark: '#b07d62', lip: '#bd6a62' }, eye: '#4f7fae', brow: { colour: '#9a7d55', w: 0.75 }, smile: 0.75, age: 0.35 });
    // short waves, brushed to one side
    strands(c, rand, [[44, 27], [40, 36]], [[34, 24], [32, 36]], [[33, 40], [33, 57]], 44, hair, 1.4, 0.95);
    strands(c, rand, [[44, 27], [62, 36]], [[58, 18], [70, 30]], [[66, 38], [67, 57]], 56, hair, 1.4, 0.95);
    strands(c, rand, [[38, 24], [60, 22]], [[44, 16], [64, 18]], [[52, 18], [69, 30]], 26, hair, 1.2, 0.95);
    strands(c, rand, [[34, 52], [38, 55]], [[30, 58], [36, 60]], [[36, 58], [40, 57]], 12, hair, 1.1, 0.9);
    strands(c, rand, [[62, 55], [66, 52]], [[65, 60], [71, 58]], [[61, 58], [65, 57]], 12, hair, 1.1, 0.9);
    // a pale blouse and an open cardigan
    c.fillStyle = '#f3efe4';
    c.beginPath();
    c.moveTo(41, 68);
    c.lineTo(50, 98);
    c.lineTo(59, 68);
    c.quadraticCurveTo(50, 76, 41, 68);
    c.fill();
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#c5bfae';
    c.lineWidth = 0.4;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + s * 7.6, 65);
      c.quadraticCurveTo(x + s * 4, 72, x + s * 0.4, 73.5);
      c.lineTo(x + s * 7, 80);
      c.quadraticCurveTo(x + s * 11, 74, x + s * 10.6, 68);
      c.closePath();
      c.fill();
      c.stroke();
    }
    strands(c, rand, [[22, 86], [40, 78]], [[24, 98], [44, 94]], [[24, 110], [48, 110]], 24, ['#7ca0cd', '#4a6d9d', '#35527c'], 0.8, 0.5);
    strands(c, rand, [[60, 78], [78, 86]], [[56, 94], [76, 98]], [[52, 110], [76, 110]], 24, ['#4a6d9d', '#35527c', '#24395a'], 0.8, 0.5);
  },

  franklin(c, rand) {
    ground(c, rand, '#211d22', '#7c6c72', 44, 38);
    // the cross of spots that a helix gives in an X-ray picture
    c.save();
    for (const s of [-1, 1])
      for (const k of [-4, -3, -2, 2, 3, 4]) {
        const [px, py] = [16 + s * k * 2.7, 26 + Math.abs(k) * 3.4 * Math.sign(k)];
        soft(c, px, py, 2.1, 1.3, '#f3e9ee', 0.75);
      }
    c.globalAlpha = 0.5;
    c.strokeStyle = '#f3e9ee';
    c.lineWidth = 0.5;
    c.beginPath();
    c.arc(16, 26, 17, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    const [x, y] = [51, 45];
    const hair = ['#2b1d1a', '#3f2b25', '#18100e', '#563c32'];
    c.fillStyle = '#1f1512';
    blob(c, [[33, 52], [31, 36], [36, 23], [48, 17], [62, 19], [71, 32], [71, 50], [68, 58], [61, 56], [41, 56], [36, 59]]);
    c.fill();
    shoulders(c, x, y + 24, 33, 110, '#46434f', '#17151b');
    face(c, { x, y, s: 1.02, turn: 0.3, skin: { light: '#f8dfca', mid: '#e5bc9e', dark: '#a37359', lip: '#b05a54' }, eye: '#3d2a21', brow: { colour: '#2b1d1a', w: 0.95 }, smile: 0.4, jaw: 0.96 });
    strands(c, rand, [[57, 26], [42, 33]], [[44, 19], [34, 28]], [[36, 38], [34, 56]], 58, hair, 1.5, 0.96);
    strands(c, rand, [[57, 26], [63, 34]], [[66, 23], [71, 34]], [[67, 38], [68, 56]], 44, hair, 1.5, 0.96);
    strands(c, rand, [[35, 50], [38, 55]], [[31, 58], [37, 60]], [[38, 60], [41, 57]], 16, hair, 1.3, 0.95);
    strands(c, rand, [[64, 55], [68, 50]], [[68, 60], [73, 57]], [[62, 60], [65, 58]], 16, hair, 1.3, 0.95);
    strands(c, rand, [[50, 22], [40, 27]], [[42, 22], [36, 30]], [[37, 34], [35, 44]], 12, ['#7d5b4c', '#694a3d'], 0.5, 0.6);
    // an open white collar over a dark jacket
    c.fillStyle = '#f7f5ef';
    c.beginPath();
    c.moveTo(42, 68);
    c.lineTo(51, 92);
    c.lineTo(60, 68);
    c.quadraticCurveTo(51, 75, 42, 68);
    c.fill();
    c.strokeStyle = '#bdb9ae';
    c.lineWidth = 0.4;
    for (const s of [-1, 1]) {
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(x + s * 7.6, 65);
      c.lineTo(x + s * 1.2, 78);
      c.lineTo(x + s * 15, 84);
      c.quadraticCurveTo(x + s * 14.5, 73, x + s * 9.6, 66);
      c.closePath();
      c.fill();
      c.stroke();
    }
  },

  zewail(c, rand) {
    ground(c, rand, '#15203a', '#4b6ea6', 44, 38);
    // short flashes of light, one after another
    c.save();
    c.strokeStyle = '#9fe0ff';
    for (const [ly, a] of [[14, 0.75], [27, 0.5]] as const) {
      c.globalAlpha = a;
      c.lineWidth = 0.7;
      c.beginPath();
      for (let i = 0; i <= 200; i++) {
        const px = i / 2;
        const pulse = [12, 36, 88].reduce((s, m) => s + Math.exp(-(((px - m) / 3.4) ** 2)), 0);
        const py = ly - pulse * 7 * Math.cos(px * 3.2);
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      }
      c.stroke();
    }
    c.restore();
    const [x, y] = [50, 45];
    const hair = ['#2a2725', '#45403c', '#1b1918', '#5b554f'];
    c.fillStyle = '#23201f';
    blob(c, [[34, 44], [33, 31], [39, 22], [50, 18.5], [61, 22], [67, 31], [66, 44], [62, 38], [38, 38]]);
    c.fill();
    shoulders(c, x, y + 24, 37, 110, '#39425a', '#141926');
    face(c, { x, y, s: 1.07, turn: -0.25, skin: { light: '#edc39b', mid: '#cf9a70', dark: '#885a3b', lip: '#a35f51' }, eye: '#33211a', brow: { colour: '#231c19', w: 1.25 }, age: 0.4, nose: 1.14, smile: 0.7 });
    strands(c, rand, [[40, 28], [60, 28]], [[40, 21], [62, 21]], [[37, 30], [64, 31]], 40, hair, 1.4, 0.98);
    strands(c, rand, [[39, 28], [37, 34]], [[36, 27], [35, 34]], [[36, 38], [36, 45]], 18, hair, 1.1, 0.98);
    strands(c, rand, [[61, 28], [63, 34]], [[64, 27], [65, 34]], [[64, 38], [64, 45]], 18, hair, 1.1, 0.98);
    strands(c, rand, [[42, 24], [52, 22]], [[47, 21], [56, 21]], [[40, 28], [58, 24]], 10, ['#8a827a', '#746c65'], 0.45, 0.6);
    // the moustache
    strands(c, rand, [[49.4, 54.3], [49.4, 56]], [[46, 54], [46, 56.5]], [[43.6, 57], [44.6, 58]], 16, hair, 0.8, 0.98);
    strands(c, rand, [[49.8, 54.3], [49.8, 56]], [[53, 54], [53, 56.5]], [[55.6, 57], [54.6, 58]], 16, hair, 0.8, 0.98);
    suit(c, x, y + 24, ['#a3262f', '#5c1219'], '#28304a', '#0f1420');
  },
};

/** The shape of a portrait: its width to its height. */
export const PORTRAIT = 100 / 110;

/** Paint a portrait into a box w x h, whose shape should be `PORTRAIT`. */
export function paintPortrait(c: C, id: PersonId, w: number, h: number): void {
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.scale(w / 100, h / 110);
  PAINT[id](c, rng(PEOPLE.findIndex((p) => p.id === id) * 77 + 5));
  // a thin varnish: darker towards the corners
  const v = c.createRadialGradient(48, 46, 34, 50, 55, 78);
  v.addColorStop(0, 'rgba(20, 12, 4, 0)');
  v.addColorStop(1, 'rgba(20, 12, 4, 0.5)');
  c.fillStyle = v;
  c.fillRect(0, 0, 100, 110);
  c.restore();
}
