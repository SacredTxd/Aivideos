// The four posters in the entrance hall: their words, their numbers with sources, and how they are painted. The page
// `aqua-posters` shows the same words as text and the same pictures. Figures were looked up in December 2026.
import { BODY, FONT } from '../campus/base/signs';

export type PosterId = 'fin' | 'threats' | 'class' | 'web';

export interface Block {
  head: string;
  text: string;
  /** what helps, printed in green */
  help?: string;
}
export interface Poster {
  id: PosterId;
  title: string;
  lead: string;
  blocks: Block[];
  /** small print: where the figures come from */
  sources: string[];
  ink: string;
  paper: string;
  accent: string;
}

/** the numbers on the posters, for the tests to hold the words to */
export const FACTS = {
  sharksKilled: 80e6,
  sharksThreatened: 25e6,
  sharkYear: 2019,
  surveyPeople: 504,
  surveyPercent: 82,
  stocksOverfished: 35.5,
  bleachingPercent: 84,
  plasticTonnes: [19e6, 23e6],
} as const;

export const POSTERS: Poster[] = [
  {
    id: 'fin',
    title: 'Shark fin soup: what is in the bowl?',
    lead: 'The soup has been served at Chinese banquets for centuries, to honour the guests. The honour can stay. The fin does not have to.',
    blocks: [
      { head: 'Texture, not taste', text: 'The fin gives fine threads of a protein called collagen. They add texture and have hardly any taste. The flavour comes from the broth.' },
      { head: 'What finning is', text: 'Finning means cutting the fins off a shark at sea and throwing the rest of the shark back. Without fins it cannot swim, and it dies.' },
      { head: 'How many sharks?', text: 'Fishing killed about 80 million sharks in 2019. About 25 million of them were from threatened species. Many were caught for their meat or by accident, not only for their fins. These numbers are estimates.' },
      { head: 'Why it matters', text: 'Many sharks are near the top of the food web. They grow slowly and have few young, so their numbers take a long time to recover. When they go, the numbers of the animals below them change too.' },
      { head: 'What you can choose', text: 'Ask for the same broth with chicken, mushrooms, egg or threads made from beans. In a survey in Singapore in 2015, 82 % of people said that an alternative would be acceptable at a banquet.' },
    ],
    sources: ['Sharks killed: B. Worm and others, Science 383, page 225 (2024). Sharks include some that were only caught by accident.', 'Survey: WWF-Singapore, 504 people, end of 2015.'],
    ink: '#0c2733',
    paper: '#f6efe0',
    accent: '#b3402a',
  },
  {
    id: 'threats',
    title: 'What is harming the sea?',
    lead: 'Three large problems, and what helps with each.',
    blocks: [
      { head: 'Overfishing', text: 'Of the fish stocks that were checked, 35.5 % are overfished: so many fish were taken that too few are left to give a good catch every year.', help: 'Limits on the catch, months without fishing, and places where nobody may fish.' },
      { head: 'Warmer water', text: 'Corals live with tiny algae that feed them. If the water stays too warm, the corals push the algae out and turn white. This is called bleaching. From 2023 to 2025 the heat reached about 84 % of the world’s coral reef area.', help: 'Burning less coal, oil and gas. Corals can recover if the water cools down soon enough.' },
      { head: 'Plastic', text: 'Each year 19 to 23 million tonnes of plastic waste leak into lakes, rivers and seas. Animals swallow it or get caught in it.', help: 'Using less, using things again, and collecting waste before it reaches the water.' },
    ],
    sources: ['Fish stocks: FAO, review of marine fishery resources, 2025.', 'Heat on reefs: NOAA Coral Reef Watch, January 2023 to September 2025.', 'Plastic: UN Environment Programme.'],
    ink: '#f3fbff',
    paper: '#0b4a63',
    accent: '#ffc857',
  },
  {
    id: 'class',
    title: 'What can one class do?',
    lead: 'Pick one. Measure it. Tell the school what you found.',
    blocks: [
      { head: 'Weigh a week of plastic', text: 'Keep the class’s clean plastic waste for one week and weigh it. Agree on a target and weigh it again a month later.' },
      { head: 'Fill a bottle again', text: 'Count the drinks bought in new bottles in one day. Then bring your own bottle and count again.' },
      { head: 'Ask about the fish', text: 'Ask the canteen or the market which fish it is and how it was caught.' },
      { head: 'Clean a beach', text: 'Go with a teacher and wear gloves. Sort what you find and write down how much of each kind there is.' },
      { head: 'Switch it off', text: 'Turn off lights, fans and air conditioning when the room is empty. Most electricity in Singapore is made by burning natural gas.' },
      { head: 'Look and leave', text: 'At the shore, look at the animals, take photos, and leave shells and creatures where they are.' },
    ],
    sources: ['Electricity: Energy Market Authority, Singapore.'],
    ink: '#10302a',
    paper: '#e4f3e3',
    accent: '#1f7a4d',
  },
  {
    id: 'web',
    title: 'Who eats whom in the open ocean?',
    lead: 'The arrows point from the eaten to the eater. That is the way the energy goes.',
    blocks: [
      { head: 'It starts with light', text: 'Phytoplankton are tiny living things that drift in the water. They make their own food by photosynthesis, so they are the producers.' },
      { head: 'Energy is lost at each step', text: 'Only roughly a tenth of the energy at one level reaches the next. The rest is used in respiration and leaves as heat, or stays in waste and in parts that are not eaten.' },
      { head: 'Giants on small food', text: 'The blue whale and the whale shark eat close to the start of the web. Fewer steps means that less energy is lost on the way to them.' },
    ],
    sources: ['One tenth is a rule of thumb. Real values vary a good deal.'],
    ink: '#eaf7ff',
    paper: '#062a44',
    accent: '#7fe0c8',
  },
];
export const posterOf = (id: PosterId): Poster => POSTERS.find((p) => p.id === id)!;

/* ---------------------------------------------------------------- the food web, as data */

export interface WebNode {
  id: string;
  label: string;
  /** place on the picture, 0..1 from the left and from the top */
  x: number;
  y: number;
  /** 1 producer, 2 eats producers, 3 and 4 further up */
  level: number;
}
export const WEB_NODES: WebNode[] = [
  { id: 'phyto', label: 'Phytoplankton', x: 0.5, y: 0.9, level: 1 },
  { id: 'zoo', label: 'Krill and other zooplankton', x: 0.5, y: 0.66, level: 2 },
  { id: 'whale', label: 'Blue whale', x: 0.17, y: 0.43, level: 3 },
  { id: 'whaleshark', label: 'Whale shark', x: 0.84, y: 0.54, level: 3 },
  { id: 'small', label: 'Small fish', x: 0.5, y: 0.41, level: 3 },
  { id: 'jacks', label: 'Trevally', x: 0.29, y: 0.17, level: 4 },
  { id: 'squid', label: 'Squid', x: 0.86, y: 0.3, level: 4 },
  { id: 'shark', label: 'Hammerhead', x: 0.69, y: 0.07, level: 5 },
];
/** [eaten, eater] */
export const WEB_LINKS: [string, string][] = [['phyto', 'zoo'], ['zoo', 'whale'], ['zoo', 'whaleshark'], ['zoo', 'small'], ['small', 'jacks'], ['small', 'squid'], ['small', 'shark'], ['jacks', 'shark'], ['squid', 'shark']];

/* ---------------------------------------------------------------- painting */

type C = CanvasRenderingContext2D;

/** Break text into lines that fit. The font must be set. */
export function lines(c: C, text: string, width: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** Write wrapped text from (x, y), the top of its first line; returns the y below it. */
function write(c: C, text: string, x: number, y: number, width: number, size: number, o: { font?: string; weight?: number; gap?: number; colour?: string } = {}): number {
  c.font = `${o.weight ?? 500} ${size}px ${o.font ?? BODY}`;
  if (o.colour) c.fillStyle = o.colour;
  c.textAlign = 'left';
  c.textBaseline = 'top';
  const step = size * (o.gap ?? 1.24);
  for (const l of lines(c, text, width)) {
    c.fillText(l, x, y);
    y += step;
  }
  return y;
}

/** simple shapes, drawn round (0, 0), about `s` long, nose to the left */
function sharkShape(c: C, x: number, y: number, s: number, fins = true): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(-0.5, 0.01);
  c.quadraticCurveTo(-0.3, -0.105, -0.05, -0.095);
  if (fins) {
    c.lineTo(0.03, -0.24);
    c.quadraticCurveTo(0.065, -0.14, 0.1, -0.08);
  }
  c.quadraticCurveTo(0.25, -0.05, 0.36, -0.025);
  if (fins) {
    c.lineTo(0.5, -0.2);
    c.quadraticCurveTo(0.44, -0.04, 0.45, 0.005);
    c.lineTo(0.49, 0.1);
    c.quadraticCurveTo(0.42, 0.07, 0.37, 0.02);
  }
  c.quadraticCurveTo(0.2, 0.05, 0.0, 0.08);
  if (fins) {
    c.lineTo(-0.02, 0.2);
    c.quadraticCurveTo(-0.1, 0.17, -0.15, 0.085);
  }
  c.quadraticCurveTo(-0.38, 0.09, -0.5, 0.01);
  c.fill();
  c.restore();
}
export function fishShape(c: C, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(-0.5, 0);
  c.quadraticCurveTo(-0.15, -0.3, 0.28, -0.03);
  c.lineTo(0.5, -0.2);
  c.quadraticCurveTo(0.42, 0, 0.5, 0.2);
  c.lineTo(0.28, 0.03);
  c.quadraticCurveTo(-0.15, 0.3, -0.5, 0);
  c.fill();
  c.restore();
}
function whaleShape(c: C, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(-0.5, -0.01);
  c.quadraticCurveTo(-0.2, -0.1, 0.1, -0.075);
  c.quadraticCurveTo(0.3, -0.06, 0.42, -0.02);
  c.lineTo(0.53, -0.085);
  c.quadraticCurveTo(0.48, 0, 0.5, 0.03);
  c.lineTo(0.41, 0.01);
  c.quadraticCurveTo(0.2, 0.06, -0.08, 0.085);
  c.lineTo(-0.1, 0.15);
  c.quadraticCurveTo(-0.18, 0.12, -0.2, 0.09);
  c.quadraticCurveTo(-0.44, 0.09, -0.5, -0.01);
  c.fill();
  c.restore();
}
function squidShape(c: C, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(0.5, 0);
  c.lineTo(0.3, -0.17);
  c.lineTo(0.26, -0.08);
  c.lineTo(-0.1, -0.08);
  c.lineTo(-0.1, 0.08);
  c.lineTo(0.26, 0.08);
  c.lineTo(0.3, 0.17);
  c.fill();
  c.lineWidth = 0.025;
  c.strokeStyle = c.fillStyle;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.moveTo(-0.1, -0.06 + i * 0.03);
    c.quadraticCurveTo(-0.3, -0.12 + i * 0.06, -0.5, -0.05 + i * 0.025);
    c.stroke();
  }
  c.restore();
}

/** The picture on each poster, in a box w x h. */
export function drawArt(id: PosterId, c: C, w: number, h: number): void {
  c.save();
  if (id === 'fin') {
    // a bowl of soup with steam, and a whole shark swimming above it
    c.fillStyle = '#0f5c73';
    c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(140,220,235,0.55)');
    g.addColorStop(1, 'rgba(3,35,52,0.7)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#d9e6e8';
    sharkShape(c, w * 0.35, h * 0.42, Math.min(w * 0.58, h * 1.7));
    c.fillStyle = '#0c2733';
    c.beginPath();
    c.arc(w * 0.35 - Math.min(w * 0.58, h * 1.7) * 0.4, h * 0.4, 3.4, 0, 7);
    c.fill();
    const [bx, by, r] = [w * 0.83, h * 0.62, Math.min(w * 0.13, h * 0.42)];
    c.strokeStyle = 'rgba(255,255,255,0.65)';
    c.lineWidth = 4;
    c.lineCap = 'round';
    for (const k of [-0.45, 0, 0.45]) {
      c.beginPath();
      c.moveTo(bx + k * r, by - r * 0.35);
      c.bezierCurveTo(bx + k * r + r * 0.22, by - r * 0.7, bx + k * r - r * 0.22, by - r * 0.85, bx + k * r + r * 0.05, by - r * 1.2);
      c.stroke();
    }
    c.fillStyle = '#c9542f';
    c.beginPath();
    c.ellipse(bx, by, r, r * 0.95, 0, 0, Math.PI);
    c.fill();
    c.fillStyle = '#f0c46a';
    c.beginPath();
    c.ellipse(bx, by, r, r * 0.2, 0, 0, 7);
    c.fill();
    c.strokeStyle = '#8c3218';
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = '#8c3218';
    c.fillRect(bx - r * 0.4, by + r * 0.88, r * 0.8, r * 0.13);
  } else if (id === 'threats') {
    const t = w / 3;
    const cell = (i: number, col: string, f: (x: number, y: number, s: number) => void): void => {
      c.fillStyle = col;
      c.beginPath();
      c.roundRect(i * t + 6, 0, t - 12, h, 16);
      c.fill();
      f(i * t + t / 2, h / 2, Math.min(t - 12, h));
    };
    cell(0, '#1c6f8c', (x, y, s) => {
      c.fillStyle = '#cfe9f2';
      for (const [dx, dy] of [[-0.12, -0.05], [0.14, 0.1], [-0.05, 0.24], [0.1, -0.2]]) fishShape(c, x + dx * s, y + dy * s, s * 0.26);
      c.strokeStyle = 'rgba(255,255,255,0.8)';
      c.lineWidth = 2;
      for (let i = -4; i <= 4; i++) {
        c.beginPath();
        c.moveTo(x + i * s * 0.1 - s * 0.12, y - s * 0.42);
        c.lineTo(x + i * s * 0.08 + s * 0.12, y + s * 0.4);
        c.moveTo(x + i * s * 0.1 + s * 0.12, y - s * 0.42);
        c.lineTo(x + i * s * 0.08 - s * 0.12, y + s * 0.4);
        c.stroke();
      }
    });
    cell(1, '#c5583c', (x, y, s) => {
      const branch = (px: number, py: number, a: number, l: number, lw: number, n: number): void => {
        const [qx, qy] = [px + Math.sin(a) * l, py - Math.cos(a) * l];
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(qx, qy);
        c.stroke();
        if (n) for (const k of [-0.5, 0.42]) branch(qx, qy, a + k, l * 0.78, lw * 0.75, n - 1);
      };
      c.lineCap = 'round';
      c.strokeStyle = '#f4a45a';
      branch(x - s * 0.24, y + s * 0.38, -0.08, s * 0.2, s * 0.06, 3);
      c.strokeStyle = '#fbf7ef';
      branch(x + s * 0.24, y + s * 0.38, 0.08, s * 0.2, s * 0.06, 3);
    });
    cell(2, '#2c5f86', (x, y, s) => {
      c.strokeStyle = '#eaf7ff';
      c.fillStyle = 'rgba(234,247,255,0.3)';
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(x - s * 0.24, y - s * 0.14, s * 0.2, s * 0.46, 10);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffc857';
      c.fillRect(x - s * 0.18, y - s * 0.26, s * 0.08, s * 0.1);
      c.fillStyle = 'rgba(234,247,255,0.3)';
      c.beginPath();
      c.moveTo(x + s * 0.04, y - s * 0.02);
      c.quadraticCurveTo(x + s * 0.0, y + s * 0.3, x + s * 0.1, y + s * 0.32);
      c.lineTo(x + s * 0.26, y + s * 0.32);
      c.quadraticCurveTo(x + s * 0.36, y + s * 0.3, x + s * 0.32, y - s * 0.02);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(x + s * 0.18, y - s * 0.02, s * 0.1, Math.PI, 0);
      c.stroke();
    });
  } else if (id === 'class') {
    // a row of students, seen from behind, looking at a clean blue sea
    c.fillStyle = '#7fd0dc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2a93ac';
    c.fillRect(0, h * 0.42, w, h * 0.3);
    c.fillStyle = '#ecd9a8';
    c.fillRect(0, h * 0.7, w, h * 0.3);
    c.fillStyle = '#fff3c4';
    c.beginPath();
    c.arc(w * 0.82, h * 0.2, h * 0.1, 0, 7);
    c.fill();
    const tops = ['#e4572e', '#17bebb', '#ffc914', '#2e282a', '#76b041', '#a05195'];
    for (let i = 0; i < 6; i++) {
      const x = w * (0.12 + i * 0.15);
      const s = h * (0.31 + 0.025 * ((i * 7) % 3));
      c.fillStyle = tops[i];
      c.beginPath();
      c.roundRect(x - s * 0.3, h * 0.96 - s * 1.35, s * 0.6, s * 1.4, s * 0.16);
      c.fill();
      c.fillStyle = ['#2b1a12', '#1c1c1c', '#3a2416'][i % 3];
      c.beginPath();
      c.arc(x, h * 0.96 - s * 1.62, s * 0.27, 0, 7);
      c.fill();
    }
  } else drawWeb(c, w, h);
  c.restore();
}

/** The food web: every arrow runs from the eaten to the eater. */
export function drawWeb(c: C, w: number, h: number): void {
  const size = Math.max(14, Math.min(w / 30, h / 24));
  const pic = Math.min(w * 0.2, h * 0.24);
  const at = (id: string): WebNode => WEB_NODES.find((n) => n.id === id)!;
  c.lineCap = 'round';
  for (const [a, b] of WEB_LINKS) {
    const [p, q] = [at(a), at(b)];
    let [x0, y0, x1, y1] = [p.x * w, p.y * h, q.x * w, q.y * h];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len];
    // leave room for the pictures and their names at both ends
    const clear = (above: boolean): number => (Math.abs(ux) > 0.8 ? pic * 0.66 : above ? pic * 0.24 : (pic * 0.27 + size * 1.35) / Math.max(Math.abs(uy), 0.6));
    x0 += ux * clear(uy < 0);
    y0 += uy * clear(uy < 0);
    // the slanting arrows also stop short of the ends of the longer names
    const end = clear(uy > 0) + (Math.abs(ux) > 0.55 ? size * 0.75 : 0);
    x1 -= ux * end;
    y1 -= uy * end;
    c.strokeStyle = c.fillStyle = '#ffd479';
    c.lineWidth = Math.max(3, size * 0.2);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1 - ux * size * 0.6, y1 - uy * size * 0.6);
    c.stroke();
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x1 - ux * size - uy * size * 0.5, y1 - uy * size + ux * size * 0.5);
    c.lineTo(x1 - ux * size + uy * size * 0.5, y1 - uy * size - ux * size * 0.5);
    c.fill();
  }
  c.textAlign = 'center';
  c.textBaseline = 'top';
  for (const n of WEB_NODES) {
    const [x, y] = [n.x * w, n.y * h];
    c.fillStyle = n.level === 1 ? '#8fe08a' : n.level === 2 ? '#ffb38a' : '#d6ecf5';
    if (n.id === 'phyto' || n.id === 'zoo') {
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        const r = pic * 0.55 * Math.sqrt((i + 0.5) / 26);
        c.beginPath();
        if (n.id === 'phyto') c.arc(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 0.3, 2 + (i % 3), 0, 7);
        else c.ellipse(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 0.36, 7, 2.6, 0.3, 0, 7);
        c.fill();
      }
    } else if (n.id === 'whale') whaleShape(c, x, y, pic * 1.55);
    else if (n.id === 'whaleshark') sharkShape(c, x, y, pic * 1.25);
    else if (n.id === 'shark') sharkShape(c, x, y, pic);
    else if (n.id === 'squid') squidShape(c, x, y, pic * 0.8);
    else if (n.id === 'jacks') fishShape(c, x, y, pic * 0.72);
    else for (const [dx, dy] of [[-0.3, -0.05], [0.05, -0.1], [0.32, 0.02], [-0.1, 0.1], [0.2, 0.14]]) fishShape(c, x + dx * pic, y + dy * pic, pic * 0.27);
    c.font = `700 ${size}px ${BODY}`;
    c.fillStyle = '#ffffff';
    c.fillText(n.label, Math.min(Math.max(x, w * 0.02 + c.measureText(n.label).width / 2), w * 0.98 - c.measureText(n.label).width / 2), y + pic * 0.24);
  }
}

/** A whole poster, for the wall: w x h about 3 : 4. The words shrink a little if they must, to fit. */
export function drawPoster(id: PosterId, c: C, w: number, h: number): void {
  const p = posterOf(id);
  const m = w * 0.055;
  const wide = w - 2 * m;
  const paint = (k: number, really: boolean): number => {
    c.save();
    if (!really) c.globalAlpha = 0;
    c.fillStyle = p.accent;
    if (really) c.fillRect(0, 0, w, h * 0.014);
    let y = h * 0.035;
    y = write(c, p.title, m, y, wide, w * 0.073 * k, { font: FONT, weight: 800, gap: 1.02, colour: p.ink });
    y = write(c, p.lead, m, y + h * 0.008, wide, w * 0.034 * k, { weight: 700, gap: 1.2, colour: id === 'threats' || id === 'web' ? p.accent : p.ink });
    y += h * 0.012;
    const art = h * (id === 'web' ? 0.43 : id === 'threats' ? 0.2 : 0.17);
    c.save();
    c.translate(m, y);
    c.beginPath();
    c.roundRect(0, 0, wide, art, 12);
    c.clip();
    drawArt(id, c, wide, art);
    c.restore();
    y += art + h * 0.018;
    const small = w * 0.0335 * k;
    if (id === 'class') {
      // two columns of cards
      const col = (wide - m * 0.6) / 2;
      const ys = [y, y];
      p.blocks.forEach((b, i) => {
        const j = i % 2;
        const x = m + j * (col + m * 0.6);
        let v = write(c, `${i + 1}  ${b.head}`, x, ys[j], col, w * 0.042 * k, { font: FONT, weight: 800, gap: 1.05, colour: p.accent });
        v = write(c, b.text, x, v + 2, col, small, { colour: p.ink });
        ys[j] = v + h * 0.016;
        if (j) ys[0] = ys[1] = Math.max(ys[0], ys[1]);
      });
      y = Math.max(...ys);
    } else for (const b of p.blocks) {
      y = write(c, b.head, m, y, wide, w * 0.044 * k, { font: FONT, weight: 800, gap: 1.05, colour: p.accent });
      y = write(c, b.text, m, y + 2, wide, small, { colour: p.ink });
      if (b.help) y = write(c, `What helps: ${b.help}`, m, y + 2, wide, small, { weight: 700, colour: '#a8f0c0' });
      y += h * 0.012;
    }
    for (const s of p.sources) y = write(c, s, m, y + 1, wide, w * 0.021, { gap: 1.18, colour: p.ink });
    c.restore();
    return y;
  };
  // find the size at which it all fits, then paint
  let k = 1.12;
  while (k > 0.72 && paint(k, false) > h * 0.985) k -= 0.03;
  c.fillStyle = p.paper;
  c.fillRect(0, 0, w, h);
  paint(k, true);
}
