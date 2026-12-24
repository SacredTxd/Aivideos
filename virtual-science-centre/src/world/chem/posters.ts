// The posters on the walls of the laboratory and how they are painted: hazard symbols, the pH scale, the three states,
// the mole, the colours of ions, the shapes of molecules, and line drawings of apparatus as in a textbook. The words and
// the numbers stand in tables at the top, so that a test can hold them to their working. Paint only: where each poster
// hangs is in walls.ts.
import { rng } from '../../core/math';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const PAPER = '#fbfaf5';
const INK = '#1f2536';
const GREY = '#4d5568';
const VIOLET = HALL_COLOURS.chem.main;
const RED = '#d2232a';

/* ------------------------------------------------------------------ what they say */

export type Hazard = 'explosive' | 'flammable' | 'oxidising' | 'pressure' | 'corrosive' | 'toxic' | 'irritant' | 'health' | 'environment';
/** The nine hazard pictograms of the Globally Harmonised System (GHS). */
export const HAZARDS: readonly { id: Hazard; name: string; means: string }[] = [
  { id: 'explosive', name: 'Explosive', means: 'May explode if heated or hit' },
  { id: 'flammable', name: 'Flammable', means: 'Catches fire easily' },
  { id: 'oxidising', name: 'Oxidising', means: 'Makes other things burn more strongly' },
  { id: 'pressure', name: 'Gas under pressure', means: 'May burst if it is heated' },
  { id: 'corrosive', name: 'Corrosive', means: 'Burns skin and eyes, and eats into metals' },
  { id: 'toxic', name: 'Toxic', means: 'Can kill, even in small amounts' },
  { id: 'irritant', name: 'Harmful or irritant', means: 'Harmful, or irritates skin and eyes' },
  { id: 'health', name: 'Serious health hazard', means: 'May cause cancer or damage organs' },
  { id: 'environment', name: 'Harmful to water life', means: 'Poisons fish and other life in water' },
];

/** pH values, rounded to whole numbers, of things a student knows or meets in the laboratory. */
export const PH: readonly { pH: number; what: string }[] = [
  { pH: 1, what: 'dilute hydrochloric acid' },
  { pH: 2, what: 'lemon juice' },
  { pH: 3, what: 'vinegar' },
  { pH: 5, what: 'black coffee' },
  { pH: 7, what: 'pure water' },
  { pH: 8, what: 'sea water' },
  { pH: 11, what: 'dilute aqueous ammonia' },
  { pH: 12, what: 'limewater' },
  { pH: 13, what: 'dilute sodium hydroxide' },
];
/** Universal Indicator at pH 0 to 14 */
export const INDICATOR = ['#d3202e', '#dd3029', '#e64a27', '#ee6b25', '#f49324', '#f8b926', '#f3dc33', '#5fb548', '#2fa57c', '#1f93a0', '#2478b8', '#2f5cb0', '#4b46a4', '#5f3796', '#682a86'] as const;

/** particles in a mole, and the volume of a mole of any gas at r.t.p. in dm³ */
export const AVOGADRO = 6.02e23;
export const MOLAR_VOLUME = 24;
/** the edge of a cube that holds a mole of gas at r.t.p., to the nearest cm */
export const CUBE = 29;
export const MOLES: readonly { what: string; formula: string; mass: string }[] = [
  { what: 'carbon', formula: 'C', mass: '12 g' },
  { what: 'water', formula: 'H₂O', mass: '18 g' },
  { what: 'oxygen gas', formula: 'O₂', mass: '32 g' },
  { what: 'sodium chloride', formula: 'NaCl', mass: '58.5 g' },
];

export const IONS: readonly { ion: string; name: string; colour: string; look: string }[] = [
  { ion: 'Cu²⁺', name: 'copper(II)', colour: 'blue', look: '#2f8fe0' },
  { ion: 'Fe²⁺', name: 'iron(II)', colour: 'pale green', look: '#a9d6ae' },
  { ion: 'Fe³⁺', name: 'iron(III)', colour: 'yellow-brown', look: '#cf9430' },
  { ion: 'MnO₄⁻', name: 'manganate(VII)', colour: 'purple', look: '#8a1f86' },
  { ion: 'Cr₂O₇²⁻', name: 'dichromate(VI)', colour: 'orange', look: '#f0791c' },
  { ion: 'Na⁺', name: 'sodium', colour: 'colourless', look: '#e7f1f5' },
];

export const STATES: readonly { state: 'solid' | 'liquid' | 'gas'; arranged: string; move: string }[] = [
  { state: 'solid', arranged: 'very close together, in a regular pattern', move: 'vibrate about fixed positions' },
  { state: 'liquid', arranged: 'close together, in no regular pattern', move: 'slide over one another' },
  { state: 'gas', arranged: 'far apart, in no regular pattern', move: 'move quickly in all directions' },
];

type V = [number, number, number];
type Ball = 'H' | 'C' | 'N' | 'O';
export interface Molecule {
  name: string;
  formula: string;
  shape: string;
  /** the angle between two bonds, in degrees */
  angle: number;
  centre: Ball;
  outer: Ball;
  /** length of a bond, in picometres */
  bond: number;
  /** 2 for a double bond */
  order: 1 | 2;
  /** which way each bond points, from the middle atom */
  dirs: V[];
}
const rad = (d: number): number => (d * Math.PI) / 180;
/** Three equal bonds spread round an axis that points up, with this angle between any two of them. */
function pyramid(angle: number): V[] {
  // for bonds at a slant s to the axis and 120 degrees apart: cos(angle) = 1 - 1.5 sin² s
  const s = Math.asin(Math.sqrt((1 - Math.cos(rad(angle))) / 1.5));
  return [90, 210, 330].map((a): V => [Math.sin(s) * Math.cos(rad(a)), -Math.cos(s), Math.sin(s) * Math.sin(rad(a))]);
}
export const MOLECULES: readonly Molecule[] = [
  { name: 'water', formula: 'H₂O', shape: 'bent', angle: 104.5, centre: 'O', outer: 'H', bond: 96, order: 1, dirs: [-1, 1].map((s): V => [s * Math.sin(rad(104.5 / 2)), -Math.cos(rad(104.5 / 2)), 0]) },
  { name: 'ammonia', formula: 'NH₃', shape: 'trigonal pyramidal', angle: 107, centre: 'N', outer: 'H', bond: 101, order: 1, dirs: pyramid(107) },
  { name: 'methane', formula: 'CH₄', shape: 'tetrahedral', angle: 109.5, centre: 'C', outer: 'H', bond: 109, order: 1, dirs: [[0, 1, 0], ...pyramid(109.4712)] },
  { name: 'carbon dioxide', formula: 'CO₂', shape: 'linear', angle: 180, centre: 'C', outer: 'O', bond: 116, order: 2, dirs: [[-1, 0, 0], [1, 0, 0]] },
];

export const APPARATUS = ['burette', 'pipette', 'measuring cylinder', 'separating funnel', 'gas syringe', 'Liebig condenser', 'conical flask', 'evaporating dish', 'crucible', 'tripod and gauze', 'Bunsen burner'] as const;
export type Apparatus = (typeof APPARATUS)[number];

/* ------------------------------------------------------------------ helpers */

/** Break a text into lines no wider than `w` in the font that is set. */
export function wrap(c: C, text: string, w: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > w) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** Text in lines from the baseline y down. Gives the baseline of the line after the last. */
export function para(c: C, text: string, x: number, y: number, w: number, step: number): number {
  for (const l of wrap(c, text, w)) {
    c.fillText(l, x, y);
    y += step;
  }
  return y;
}

/** The size, no larger than `size`, at which each of these texts fits a width in this weight. */
function fitted(c: C, texts: readonly string[], weight: number, size: number, w: number): number {
  c.font = `${weight} ${size}px ${BODY}`;
  return size * Math.min(1, w / Math.max(...texts.map((t) => c.measureText(t).width)));
}

/** The sheet itself, with the title at the top in a band. Gives the height of the band. */
function sheet(c: C, w: number, h: number, title: string, band: number, note?: string): void {
  c.fillStyle = PAPER;
  c.fillRect(0, 0, w, h);
  c.fillStyle = VIOLET;
  c.fillRect(0, 0, w, band);
  c.fillStyle = '#ffffff';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = `800 ${band * 0.62}px ${FONT}`;
  c.fillText(title, band * 0.42, band * 0.54, w * 0.94);
  if (note) {
    const used = c.measureText(title).width + band * 1.1;
    c.font = `600 ${band * 0.38}px ${BODY}`;
    c.textAlign = 'right';
    c.fillText(note, w - band * 0.42, band * 0.56, w - used - band * 0.5);
    c.textAlign = 'left';
  }
  c.textBaseline = 'alphabetic';
}

/* ------------------------------------------------------------------ hazard symbols */

/** The black symbols, each in a box from -50 to 50. */
const SYMBOL: Record<Hazard, (c: C) => void> = {
  explosive(c) {
    c.beginPath();
    c.arc(-7, 10, 13, 0, TAU);
    c.fill();
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(1, -2);
    c.quadraticCurveTo(6, -10, 13, -10);
    c.stroke();
    // the burst, and pieces that fly off
    for (const [a, r0, r1, wd] of [[-2.7, 17, 33, 5], [-2.1, 17, 30, 5], [-1.55, 17, 34, 5], [-0.95, 24, 37, 5], [-0.45, 20, 36, 5], [0.05, 18, 34, 5], [0.55, 18, 31, 5], [1.1, 18, 29, 4], [2.6, 18, 31, 4], [3.1, 17, 32, 5]] as const) {
      c.save();
      c.translate(-3, 6);
      c.rotate(a);
      c.beginPath();
      c.moveTo(r0, -wd * 0.35);
      c.lineTo(r1, -wd * 0.75);
      c.lineTo(r1 + 3, 0);
      c.lineTo(r1 - 1, wd * 0.8);
      c.lineTo(r0, wd * 0.35);
      c.closePath();
      c.fill();
      c.restore();
    }
  },
  flammable(c) {
    flameShape(c, 0, 22, 1);
    c.fillRect(-22, 26, 44, 3.4);
  },
  oxidising(c) {
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 14, 13, 0, TAU);
    c.stroke();
    flameShape(c, 0, 6, 0.74);
    c.fillRect(-20, 31, 40, 3.2);
  },
  pressure(c) {
    c.save();
    c.rotate(-0.62);
    c.beginPath();
    c.moveTo(-28, -8);
    c.lineTo(17, -8);
    c.quadraticCurveTo(24, -7, 26, -3.4);
    c.lineTo(32, -3.4);
    c.lineTo(32, 3.4);
    c.lineTo(26, 3.4);
    c.quadraticCurveTo(24, 7, 17, 8);
    c.lineTo(-28, 8);
    c.closePath();
    c.fill();
    c.fillStyle = '#ffffff';
    c.fillRect(-24, -5.2, 40, 2.6);
    c.restore();
  },
  corrosive(c) {
    // two test tubes that pour, onto a bar of metal and onto a hand
    for (const [x, y, s] of [[-13, -17, 1], [14, -17, -1]] as const) {
      c.save();
      c.translate(x, y);
      c.scale(s, 1);
      c.rotate(0.42);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-17, -4.4);
      c.lineTo(9, -4.4);
      c.moveTo(-17, 4.4);
      c.lineTo(9, 4.4);
      c.moveTo(-17, -4.4);
      c.arc(-17, 0, 4.4, -Math.PI / 2, Math.PI / 2, true);
      c.moveTo(9, -6);
      c.lineTo(9, 6);
      c.stroke();
      c.fillRect(-15, 0, 22, 4);
      c.restore();
    }
    for (const [x, ys] of [[-4, [-4, 4]], [5, [-4, 4]]] as const)
      for (const y of ys) {
        c.beginPath();
        c.ellipse(x + (x < 0 ? -1 : 1) * 1, y, 1.6, 2.8, 0, 0, TAU);
        c.fill();
      }
    // the bar, eaten away
    c.beginPath();
    c.moveTo(-32, 13);
    c.lineTo(-15, 13);
    c.lineTo(-12, 18);
    c.lineTo(-8, 15);
    c.lineTo(-5, 19);
    c.lineTo(-3, 13);
    c.lineTo(-1, 13);
    c.lineTo(-1, 25);
    c.lineTo(-32, 25);
    c.closePath();
    c.fill();
    // the hand, eaten away
    c.beginPath();
    c.moveTo(34, 12);
    c.lineTo(20, 12);
    c.quadraticCurveTo(15, 12.5, 13, 15);
    c.lineTo(10, 12.6);
    c.lineTo(7, 16);
    c.lineTo(2, 17);
    c.quadraticCurveTo(1.4, 20, 5, 20);
    c.lineTo(12, 20.4);
    c.lineTo(4, 23);
    c.quadraticCurveTo(4, 26, 8, 26);
    c.lineTo(22, 25.4);
    c.lineTo(34, 24);
    c.closePath();
    c.fill();
    c.lineWidth = 1.4;
    for (const x of [-10, 9])
      for (const k of [-1, 0, 1]) {
        c.beginPath();
        c.moveTo(x + k * 3, 11);
        c.quadraticCurveTo(x + k * 5, 8.5, x + k * 4.4, 6.5);
        c.stroke();
      }
  },
  toxic(c) {
    // the bones behind, then the skull
    c.translate(0, -3);
    c.scale(0.86, 0.86);
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-26, 12);
    c.lineTo(26, 30);
    c.moveTo(26, 12);
    c.lineTo(-26, 30);
    c.stroke();
    for (const [x, y] of [[-27, 9], [-29, 14], [27, 9], [29, 14], [-27, 33], [-29, 28], [27, 33], [29, 28]] as const) {
      c.beginPath();
      c.arc(x, y, 3.8, 0, TAU);
      c.fill();
    }
    c.lineCap = 'butt';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-17, -12);
    c.bezierCurveTo(-18, -36, 18, -36, 17, -12);
    c.bezierCurveTo(17, -4, 13, -1, 11, 1);
    c.lineTo(10, 11);
    c.quadraticCurveTo(0, 16, -10, 11);
    c.lineTo(-11, 1);
    c.bezierCurveTo(-13, -1, -17, -4, -17, -12);
    c.closePath();
    c.stroke();
    c.fill();
    c.fillStyle = '#ffffff';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 7, -9.6, 4.8, 4.2, s * 0.25, 0, TAU);
      c.fill();
    }
    c.beginPath();
    c.moveTo(0, -5);
    c.lineTo(2.6, 0);
    c.lineTo(-2.6, 0);
    c.closePath();
    c.fill();
    for (const x of [-6, -2, 2, 6]) c.fillRect(x - 0.7, 4.4, 1.4, 6.6);
  },
  irritant(c) {
    c.beginPath();
    c.moveTo(-6.4, -30);
    c.quadraticCurveTo(0, -35, 6.4, -30);
    c.lineTo(3.4, 9);
    c.quadraticCurveTo(0, 12, -3.4, 9);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(0, 22, 5.8, 0, TAU);
    c.fill();
  },
  health(c) {
    // the head and chest of a person, with a star of damage spreading from the heart
    c.beginPath();
    c.ellipse(0, -24, 8.4, 10.4, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(-5, -17);
    c.lineTo(-5, -11);
    c.quadraticCurveTo(-22, -8, -24, 4);
    c.lineTo(-24, 19);
    c.lineTo(0, 40);
    c.lineTo(24, 19);
    c.lineTo(24, 4);
    c.quadraticCurveTo(22, -8, 5, -11);
    c.lineTo(5, -17);
    c.closePath();
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU - Math.PI / 2;
      const r = i % 2 ? 4.2 : i % 4 === 0 ? 16 : 11;
      c.lineTo(Math.cos(a) * r, 9 + Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
  },
  environment(c) {
    // a bare tree by the water, and a dead fish
    c.lineWidth = 3.6;
    c.beginPath();
    c.moveTo(-12, 16);
    c.quadraticCurveTo(-10, 0, -13, -26);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    for (const [y, x, u] of [[-2, -24, -14], [-8, -1, -20], [-14, -23, -24], [-18, -4, -30]] as const) {
      c.moveTo(-12, y);
      c.lineTo(x, u);
    }
    c.moveTo(-20, -9);
    c.lineTo(-27, -9);
    c.moveTo(-6, -13);
    c.lineTo(0, -12);
    c.stroke();
    c.beginPath();
    c.moveTo(-36, 16);
    c.lineTo(2, 16);
    c.quadraticCurveTo(-3, 21, 6, 24);
    c.quadraticCurveTo(0, 28, 10, 31);
    c.lineTo(-22, 31);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(8, 14);
    c.quadraticCurveTo(19, 3, 31, 14);
    c.quadraticCurveTo(19, 23, 8, 14);
    c.moveTo(10, 14);
    c.lineTo(1, 7);
    c.lineTo(2, 20);
    c.closePath();
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(24, 10.4);
    c.lineTo(27, 13.4);
    c.moveTo(27, 10.4);
    c.lineTo(24, 13.4);
    c.stroke();
  },
};

/** A flame that stands at (x, y), about 50 high at scale 1. */
function flameShape(c: C, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(-3, 0);
  c.bezierCurveTo(-20, -2, -20, -18, -13, -26);
  c.bezierCurveTo(-13, -21, -11, -18, -8.5, -17);
  c.bezierCurveTo(-11, -30, -4, -43, 7, -50);
  c.bezierCurveTo(4, -40, 9, -36, 12, -29);
  c.bezierCurveTo(14, -32, 14, -35, 13, -39);
  c.bezierCurveTo(23, -26, 21, -3, 4, 0);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(-1, -2.4);
  c.bezierCurveTo(-10, -5, -8, -14, -2, -20);
  c.bezierCurveTo(-1, -15, 3, -15, 4, -21);
  c.bezierCurveTo(11, -14, 9, -4, 2, -2.4);
  c.closePath();
  c.fill();
  c.restore();
}

/** A hazard pictogram: a black symbol on white in a red diamond, whose middle is at (x, y) and half width r. */
export function pictogram(c: C, id: Hazard, x: number, y: number, r: number): void {
  c.save();
  c.translate(x, y);
  c.scale(r / 62, r / 62);
  const diamond = (d: number): void => {
    c.beginPath();
    c.moveTo(0, -d);
    c.lineTo(d, 0);
    c.lineTo(0, d);
    c.lineTo(-d, 0);
    c.closePath();
  };
  diamond(62);
  c.fillStyle = RED;
  c.fill();
  diamond(53);
  c.fillStyle = '#ffffff';
  c.fill();
  c.fillStyle = '#111111';
  c.strokeStyle = '#111111';
  c.scale(0.86, 0.86);
  SYMBOL[id](c);
  c.restore();
}

export function drawHazards(c: C, w: number, h: number): void {
  const band = h * 0.11;
  sheet(c, w, h, 'Hazard symbols', band);
  const [cw, ch] = [w / 3, (h - band * 1.12) / 3];
  const names = fitted(c, HAZARDS.map((z) => z.name), 800, ch * 0.125, cw * 0.94);
  HAZARDS.forEach((z, i) => {
    const x = ((i % 3) + 0.5) * cw;
    const y = band * 1.12 + Math.floor(i / 3) * ch;
    pictogram(c, z.id, x, y + ch * 0.32, ch * 0.31);
    c.textAlign = 'center';
    c.fillStyle = INK;
    c.font = `800 ${names}px ${BODY}`;
    c.fillText(z.name, x, y + ch * 0.735);
    c.font = `500 ${ch * 0.096}px ${BODY}`;
    c.fillStyle = GREY;
    para(c, z.means, x, y + ch * 0.84, cw * 0.9, ch * 0.102);
  });
  c.textAlign = 'left';
}

/* ------------------------------------------------------------------ the pH scale */

export function drawScale(c: C, w: number, h: number): void {
  const band = h * 0.155;
  sheet(c, w, h, 'The pH scale', band, 'Values are rounded. The colours are those of Universal Indicator.');
  const m = w * 0.018;
  const cell = (w - m * 2) / 15;
  const [top, tall] = [h * 0.35, h * 0.29];
  // which side is which
  c.textAlign = 'center';
  c.font = `800 ${h * 0.078}px ${BODY}`;
  const label = (from: number, to: number, text: string, colour: string): void => {
    const [a, b] = [m + from * cell, m + to * cell];
    c.fillStyle = colour;
    c.fillText(text, (a + b) / 2, h * 0.262, b - a);
    c.fillRect(a + cell * 0.08, h * 0.3, b - a - cell * 0.16, h * 0.014);
  };
  label(0, 7, 'acidic: pH below 7', '#b3261f');
  label(7, 8, 'neutral', '#2f7d2b');
  label(8, 15, 'alkaline: pH above 7', '#3a3a9c');
  for (let i = 0; i < 15; i++) {
    c.fillStyle = INDICATOR[i];
    c.fillRect(m + i * cell, top, cell + 1, tall);
    c.fillStyle = i >= 4 && i <= 6 ? INK : '#ffffff';
    c.font = `800 ${tall * 0.6}px ${FONT}`;
    c.fillText(String(i), m + (i + 0.5) * cell, top + tall * 0.71);
  }
  for (const e of PH) {
    const x = m + (e.pH + 0.5) * cell;
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(x, top + tall + h * 0.018);
    c.lineTo(x + h * 0.022, top + tall + h * 0.058);
    c.lineTo(x - h * 0.022, top + tall + h * 0.058);
    c.fill();
    c.font = `600 ${h * 0.06}px ${BODY}`;
    para(c, e.what, x, top + tall + h * 0.12, cell * 1.02, h * 0.068);
  }
  c.textAlign = 'left';
}

/* ------------------------------------------------------------------ the three states */

/** Where the particles stand, in a box 0 to 10 wide and high whose floor is at 0; each has a radius of 0.62. */
export const PARTICLE = 0.62;
export function particles(state: 'solid' | 'liquid' | 'gas'): [number, number][] {
  const out: [number, number][] = [];
  const r = PARTICLE;
  if (state === 'solid') {
    // rows that fit into each other, in a block that keeps its own shape
    for (let row = 0; row < 5; row++) for (let i = 0; i < 5 + (row % 2 ? 0 : 1); i++) out.push([1.95 + i * 2 * r + (row % 2 ? r : 0), r + row * r * Math.sqrt(3)]);
    return out;
  }
  if (state === 'liquid') {
    // dropped in one at a time: each falls to the lowest place it can reach, which leaves no pattern (this seed packs
    // them so that every one touches, or nearly touches, another)
    const rand = rng(2816);
    for (let n = 0; n < 32; n++) {
      let best: [number, number] = [5, 99];
      for (let k = 0; k < 26; k++) {
        const x = r + rand() * (10 - 2 * r);
        let y = r;
        for (const [a, b] of out) {
          const d = Math.abs(a - x);
          if (d < 2 * r * 1.02) y = Math.max(y, b + Math.sqrt((2 * r * 1.02) ** 2 - d * d));
        }
        if (y < best[1]) best = [x, y];
      }
      out.push(best);
    }
    return out;
  }
  return [[1.6, 1.9], [5.5, 1.3], [8.6, 3.1], [3.4, 4.6], [6.5, 5.6], [1.4, 7.7], [4.9, 8.6], [8.7, 8.2]];
}

export function drawStates(c: C, w: number, h: number): void {
  const band = h * 0.155;
  sheet(c, w, h, 'Particles in a solid, a liquid and a gas', band);
  const cw = w / 3;
  const box = (h - band) * 0.8;
  STATES.forEach((s, i) => {
    const x = i * cw + cw * 0.04;
    const y = band + (h - band) * 0.1;
    const u = box / 10;
    c.fillStyle = '#eaf1f7';
    c.fillRect(x, y, box, box);
    // the jar, open at the top
    c.strokeStyle = INK;
    c.lineWidth = h * 0.009;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y + box);
    c.lineTo(x + box, y + box);
    c.lineTo(x + box, y);
    c.stroke();
    const rand = rng(4 + i);
    for (const [a, b] of particles(s.state)) {
      const [px, py, r] = [x + a * u, y + box - b * u, PARTICLE * u];
      if (s.state === 'gas') {
        // a tail that shows which way it flies
        const t = rand() * TAU;
        c.strokeStyle = '#8aa2bd';
        c.lineWidth = r * 0.2;
        for (const k of [-0.5, 0, 0.5]) {
          c.beginPath();
          c.moveTo(px - Math.cos(t) * r * 1.2 - Math.sin(t) * r * k, py - Math.sin(t) * r * 1.2 + Math.cos(t) * r * k);
          c.lineTo(px - Math.cos(t) * r * (2.3 - Math.abs(k)) - Math.sin(t) * r * k, py - Math.sin(t) * r * (2.3 - Math.abs(k)) + Math.cos(t) * r * k);
          c.stroke();
        }
      }
      const g = c.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.1, px, py, r);
      g.addColorStop(0, '#d8d2ff');
      g.addColorStop(0.45, '#8577dc');
      g.addColorStop(1, '#40318f');
      c.fillStyle = g;
      c.beginPath();
      c.arc(px, py, r * 0.98, 0, TAU);
      c.fill();
    }
    const tx = x + box + cw * 0.035;
    const tw = cw - box - cw * 0.1;
    c.fillStyle = VIOLET;
    c.font = `800 ${h * 0.12}px ${FONT}`;
    c.fillText(s.state, tx, y + h * 0.1);
    c.fillStyle = INK;
    c.font = `600 ${h * 0.074}px ${BODY}`;
    const next = para(c, s.arranged, tx, y + h * 0.22, tw, h * 0.086);
    c.fillStyle = '#9a3412';
    para(c, s.move, tx, next + h * 0.05, tw, h * 0.086);
  });
}

/* ------------------------------------------------------------------ the mole */

/** The poster of the mole. It is painted for a tall sheet, about 3 : 5. */
export function drawMole(c: C, w: number, h: number): void {
  const band = h * 0.1;
  sheet(c, w, h, 'One mole', band);
  c.textAlign = 'center';
  c.fillStyle = VIOLET;
  c.font = `800 ${w * 0.15}px ${FONT}`;
  c.fillText('6.02 × 10²³', w / 2, h * 0.2, w * 0.92);
  c.fillStyle = INK;
  c.font = `600 ${w * 0.074}px ${BODY}`;
  c.fillText('particles of any substance', w / 2, h * 0.253, w * 0.92);
  // a cube of gas
  const s = w * 0.3;
  const [x, y] = [w * 0.09, h * 0.35];
  const d = s * 0.32;
  c.fillStyle = '#dfeaf6';
  c.fillRect(x, y, s, s);
  c.fillStyle = '#c8dbee';
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + d, y - d);
  c.lineTo(x + s + d, y - d);
  c.lineTo(x + s, y);
  c.fill();
  c.fillStyle = '#b1c9e2';
  c.beginPath();
  c.moveTo(x + s, y);
  c.lineTo(x + s + d, y - d);
  c.lineTo(x + s + d, y + s - d);
  c.lineTo(x + s, y + s);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = w * 0.007;
  c.strokeRect(x, y, s, s);
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + d, y - d);
  c.lineTo(x + s + d, y - d);
  c.lineTo(x + s + d, y + s - d);
  c.lineTo(x + s, y + s);
  c.moveTo(x + s, y);
  c.lineTo(x + s + d, y - d);
  c.stroke();
  const rand = rng(21);
  c.fillStyle = '#6a5bc7';
  for (let i = 0; i < 16; i++) {
    c.beginPath();
    c.arc(x + s * (0.12 + 0.76 * ((i % 4) + rand() * 0.8) * 0.26), y + s * (0.12 + 0.76 * (Math.floor(i / 4) + rand() * 0.8) * 0.26), s * 0.034, 0, TAU);
    c.fill();
  }
  c.fillStyle = INK;
  c.font = `700 ${w * 0.06}px ${BODY}`;
  c.fillText(`${CUBE} cm`, x + s / 2, y + s + w * 0.075);
  c.textAlign = 'left';
  c.fillStyle = VIOLET;
  c.font = `800 ${w * 0.125}px ${FONT}`;
  c.fillText(`${MOLAR_VOLUME} dm³`, w * 0.55, h * 0.375, w * 0.42);
  c.fillStyle = INK;
  c.font = `600 ${w * 0.066}px ${BODY}`;
  para(c, 'of any gas, at room temperature and pressure', w * 0.55, h * 0.425, w * 0.41, h * 0.044);
  // what a mole weighs
  c.fillStyle = INK;
  c.font = `800 ${w * 0.078}px ${BODY}`;
  c.fillText('The mass of one mole', w * 0.07, h * 0.66, w * 0.86);
  MOLES.forEach((m, i) => {
    const ty = h * 0.73 + i * h * 0.068;
    c.fillStyle = i % 2 ? PAPER : '#eae7f8';
    c.fillRect(w * 0.05, ty - h * 0.046, w * 0.9, h * 0.064);
    c.fillStyle = INK;
    c.font = `600 ${w * 0.07}px ${BODY}`;
    c.textAlign = 'left';
    c.fillText(`${m.what}, ${m.formula}`, w * 0.075, ty, w * 0.6);
    c.textAlign = 'right';
    c.font = `800 ${w * 0.074}px ${BODY}`;
    c.fillText(m.mass, w * 0.925, ty, w * 0.22);
  });
  c.textAlign = 'left';
}

/* ------------------------------------------------------------------ the colours of ions */

export function drawIons(c: C, w: number, h: number): void {
  const band = h * 0.115;
  sheet(c, w, h, 'Colours of ions in water', band);
  const cw = (w * 0.96) / IONS.length;
  const names = fitted(c, IONS.map((n) => n.name), 600, h * 0.05, cw * 0.95);
  const ions = fitted(c, IONS.map((n) => n.ion), 800, h * 0.066, cw * 0.95);
  // (a colour of two words goes on two lines)
  const colours = fitted(c, IONS.flatMap((n) => n.colour.split(/(?<=-)|\s/)), 800, h * 0.054, cw * 0.93);
  IONS.forEach((n, i) => {
    const x = w * 0.02 + (i + 0.5) * cw;
    const r = cw * 0.23;
    const [top, foot] = [band + h * 0.07, h * 0.65];
    // a test tube, two thirds full
    const tube = (from: number): void => {
      c.beginPath();
      c.moveTo(x - r, from);
      c.lineTo(x - r, foot - r);
      c.arc(x, foot - r, r, Math.PI, 0, true);
      c.lineTo(x + r, from);
    };
    const g = c.createLinearGradient(x - r, 0, x + r, 0);
    g.addColorStop(0, n.look);
    g.addColorStop(0.3, '#ffffff');
    g.addColorStop(0.42, n.look);
    g.addColorStop(1, n.look);
    tube(top + h * 0.13);
    c.fillStyle = n.look;
    c.fill();
    c.globalAlpha = 0.35;
    c.fillStyle = g;
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = '#6f8494';
    c.lineWidth = h * 0.006;
    c.beginPath();
    c.ellipse(x, top + h * 0.13, r, r * 0.24, 0, 0, TAU);
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = h * 0.0075;
    tube(top);
    c.moveTo(x - r * 1.2, top);
    c.lineTo(x + r * 1.2, top);
    c.stroke();
    c.textAlign = 'center';
    c.fillStyle = INK;
    c.font = `800 ${ions}px ${BODY}`;
    c.fillText(n.ion, x, h * 0.75);
    c.font = `600 ${names}px ${BODY}`;
    c.fillText(n.name, x, h * 0.815);
    c.fillStyle = VIOLET;
    c.font = `800 ${colours}px ${BODY}`;
    n.colour.split(/(?<=-)|\s/).forEach((t, j) => c.fillText(t, x, h * 0.885 + j * colours * 1.05));
  });
  c.textAlign = 'left';
}

/* ------------------------------------------------------------------ the shapes of molecules */

const BALL: Record<Ball, { r: number; light: string; mid: string; dark: string }> = {
  H: { r: 24, light: '#ffffff', mid: '#e9edf1', dark: '#98a3af' },
  C: { r: 34, light: '#9aa2ac', mid: '#474d56', dark: '#14171b' },
  N: { r: 33, light: '#b7ccff', mid: '#3a62d6', dark: '#152a78' },
  O: { r: 33, light: '#ffc0b4', mid: '#dc3426', dark: '#7a100b' },
};

/** Turn a direction for the picture: round the upright axis by `yaw`, then forward by `tip`. */
export function turned([x, y, z]: V, yaw: number, tip: number): V {
  const [a, b] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
  return [a, y * Math.cos(tip) - b * Math.sin(tip), y * Math.sin(tip) + b * Math.cos(tip)];
}

/** A ball-and-stick picture of a molecule, with its middle atom at (x, y); 100 units of it are `size` wide. */
function balls(c: C, m: Molecule, x: number, y: number, size: number, yaw: number, tip: number): void {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  const atoms = m.dirs.map((d) => {
    const [a, b, z] = turned(d, yaw, tip);
    return { x: a * m.bond * 0.86, y: -b * m.bond * 0.86, z, kind: m.outer };
  });
  const ball = (kind: Ball, px: number, py: number, z: number): void => {
    const b = BALL[kind];
    const r = b.r * (1 + z * 0.1);
    const g = c.createRadialGradient(px - r * 0.36, py - r * 0.42, r * 0.06, px, py, r);
    g.addColorStop(0, b.light);
    g.addColorStop(0.42, b.mid);
    g.addColorStop(1, b.dark);
    c.fillStyle = g;
    c.beginPath();
    c.arc(px, py, r, 0, TAU);
    c.fill();
  };
  const stick = (a: { x: number; y: number }): void => {
    const len = Math.hypot(a.x, a.y) || 1;
    const [nx, ny] = [-a.y / len, a.x / len];
    for (const k of m.order === 2 ? [-9, 9] : [0])
      for (const [colour, wide, off] of [['#5f6873', 9.5, 0], ['#b9c1ca', 6, -0.8], ['#eef1f4', 2.2, -1.8]] as const) {
        c.strokeStyle = colour;
        c.lineWidth = wide;
        c.beginPath();
        c.moveTo(nx * k + off * 0.5, ny * k + off);
        c.lineTo(a.x + nx * k + off * 0.5, a.y + ny * k + off);
        c.stroke();
      }
  };
  // from the back to the front
  const back = atoms.filter((a) => a.z < 0).sort((a, b) => a.z - b.z);
  const front = atoms.filter((a) => a.z >= 0).sort((a, b) => a.z - b.z);
  for (const a of back) {
    stick(a);
    ball(a.kind, a.x, a.y, a.z);
  }
  ball(m.centre, 0, 0, 0);
  for (const a of front) {
    // the stick leaves the ball at its near side
    c.save();
    const len = Math.hypot(a.x, a.y);
    const r = BALL[m.centre].r * Math.min(1, len / m.bond / 0.86) * 0.82;
    c.beginPath();
    c.rect(-400, -400, 800, 800);
    c.arc(0, 0, r, 0, TAU, true);
    c.clip();
    stick(a);
    c.restore();
    ball(a.kind, a.x, a.y, a.z);
  }
  c.restore();
}

export function drawMolecules(c: C, w: number, h: number): void {
  const band = h * 0.13;
  sheet(c, w, h, 'Shapes of molecules', band, 'Each stick is a shared pair of electrons');
  const cw = w / 4;
  const names = fitted(c, MOLECULES.map((m) => m.name), 700, h * 0.068, cw * 0.92);
  const under = fitted(c, MOLECULES.map((m) => `${m.shape}, ${m.angle}°`), 700, h * 0.064, cw * 0.94);
  const pose: [number, number, number][] = [[0, 0.12, -0.04], [0.42, 0.34, -0.05], [0.42, 0.24, 0.02], [0.3, 0, 0]];
  MOLECULES.forEach((m, i) => {
    const x = (i + 0.5) * cw;
    const [yaw, tip, up] = pose[i];
    balls(c, m, x, h * (0.42 + up), Math.min(cw * 0.35, h * 0.27), yaw, tip);
    c.textAlign = 'center';
    c.fillStyle = INK;
    c.font = `800 ${h * 0.1}px ${BODY}`;
    c.fillText(m.formula, x, h * 0.77);
    c.font = `700 ${names}px ${BODY}`;
    c.fillText(m.name, x, h * 0.855);
    c.fillStyle = VIOLET;
    c.font = `700 ${under}px ${BODY}`;
    c.fillText(`${m.shape}, ${m.angle}°`, x, h * 0.935);
  });
  c.textAlign = 'left';
}

/* ------------------------------------------------------------------ apparatus, as line drawings */

const WATER = '#cfe6f3';
type P = [number, number];
/** a line through these points */
function line(c: C, ...pts: P[]): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
function filled(c: C, colour: string, ...pts: P[]): void {
  c.fillStyle = colour;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
/** the marks of a scale down one side */
function marks(c: C, x: number, from: number, to: number, n: number, long: number, every: number): void {
  c.save();
  c.lineWidth *= 0.6;
  for (let i = 0; i <= n; i++) {
    const y = from + ((to - from) * i) / n;
    line(c, [x, y], [x + long * (i % every ? 0.55 : 1), y]);
  }
  c.restore();
}

/** Each drawing in a box 40 wide and 120 high (the tall ones) or 80 wide and 62 high (the others), its middle at x = 0, from y = 0 down. */
export const TALL: readonly Apparatus[] = ['burette', 'pipette', 'measuring cylinder', 'separating funnel'];
const DRAW: Record<Apparatus, (c: C) => void> = {
  burette(c) {
    filled(c, WATER, [-4, 16], [4, 16], [4, 92], [1.2, 97], [-1.2, 97], [-4, 92]);
    line(c, [-4, 2], [-4, 92], [-1.4, 97], [-1.4, 101]);
    line(c, [4, 2], [4, 92], [1.4, 97], [1.4, 101]);
    line(c, [-5.2, 2], [-4, 3]);
    line(c, [5.2, 2], [4, 3]);
    // the curved surface of the liquid
    c.beginPath();
    c.moveTo(-4, 15);
    c.quadraticCurveTo(0, 18.6, 4, 15);
    c.stroke();
    marks(c, -4, 10, 88, 50, 4.6, 5);
    // the tap
    c.strokeRect(-3, 101, 6, 6);
    c.fillStyle = INK;
    c.beginPath();
    c.arc(0, 104, 1.5, 0, TAU);
    c.fill();
    line(c, [3, 104], [9, 104]);
    line(c, [9, 100.6], [9, 107.4]);
    line(c, [-1.4, 107], [-0.7, 118]);
    line(c, [1.4, 107], [0.7, 118]);
  },
  pipette(c) {
    c.fillStyle = WATER;
    c.beginPath();
    c.moveTo(-1.5, 20);
    c.lineTo(-1.5, 45);
    c.bezierCurveTo(-7, 48, -7, 50, -7, 54);
    c.lineTo(-7, 71);
    c.bezierCurveTo(-7, 76, -6, 78, -1.5, 81);
    c.lineTo(-0.7, 118);
    c.lineTo(0.7, 118);
    c.lineTo(1.5, 81);
    c.bezierCurveTo(6, 78, 7, 76, 7, 71);
    c.lineTo(7, 54);
    c.bezierCurveTo(7, 50, 7, 48, 1.5, 45);
    c.lineTo(1.5, 20);
    c.fill();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 1.5, 2);
      c.lineTo(s * 1.5, 45);
      c.bezierCurveTo(s * 7, 48, s * 7, 50, s * 7, 54);
      c.lineTo(s * 7, 71);
      c.bezierCurveTo(s * 7, 76, s * 6, 78, s * 1.5, 81);
      c.lineTo(s * 1.5, 108);
      c.lineTo(s * 0.7, 118);
      c.stroke();
    }
    // the one mark it is filled to
    line(c, [-4.5, 20], [4.5, 20]);
    c.font = `600 5.2px ${BODY}`;
    c.textAlign = 'center';
    c.fillStyle = INK;
    c.fillText('25 cm³', 0, 65, 13);
  },
  'measuring cylinder'(c) {
    filled(c, WATER, [-8, 48], [8, 48], [8, 109], [-8, 109]);
    line(c, [-8, 8], [-8, 109], [8, 109], [8, 8]);
    line(c, [-8, 8], [-11, 5]);
    line(c, [8, 8], [9, 6]);
    c.beginPath();
    c.moveTo(-8, 46.6);
    c.quadraticCurveTo(0, 50.6, 8, 46.6);
    c.stroke();
    marks(c, -8, 20, 104, 20, 8, 5);
    // the foot
    line(c, [-3, 109], [-3, 112]);
    line(c, [3, 109], [3, 112]);
    c.strokeRect(-14, 112, 28, 4);
  },
  'separating funnel'(c) {
    // the stopper
    c.strokeRect(-4, 3, 8, 4);
    line(c, [-3, 7], [-3, 18]);
    line(c, [3, 7], [3, 18]);
    const side = (s: number): void => {
      c.beginPath();
      c.moveTo(s * 3, 18);
      c.bezierCurveTo(s * 18, 22, s * 18, 40, s * 13, 54);
      c.lineTo(s * 2, 84);
      c.lineTo(s * 2, 90);
    };
    // two layers that do not mix
    c.save();
    c.beginPath();
    c.moveTo(-3, 18);
    c.bezierCurveTo(-18, 22, -18, 40, -13, 54);
    c.lineTo(-2, 84);
    c.lineTo(2, 84);
    c.lineTo(13, 54);
    c.bezierCurveTo(18, 40, 18, 22, 3, 18);
    c.closePath();
    c.clip();
    c.fillStyle = '#f7e3a1';
    c.fillRect(-20, 34, 40, 18);
    c.fillStyle = WATER;
    c.fillRect(-20, 52, 40, 40);
    line(c, [-20, 34], [20, 34]);
    line(c, [-20, 52], [20, 52]);
    c.restore();
    side(-1);
    c.stroke();
    side(1);
    c.stroke();
    // the tap and the stem, cut off at a slant
    c.strokeRect(-3, 90, 6, 6);
    line(c, [3, 93], [9, 93]);
    line(c, [9, 90], [9, 96]);
    line(c, [-2, 96], [-2, 118], [2, 114], [2, 96]);
  },
  'gas syringe'(c) {
    filled(c, '#eef5f9', [-20, 21], [8, 21], [8, 39], [-20, 39]);
    // the barrel: closed at the left but for its nozzle, open at the right with a flange
    line(c, [26, 21], [-20, 21], [-20, 27.6], [-32, 27.6]);
    line(c, [26, 39], [-20, 39], [-20, 32.4], [-32, 32.4]);
    line(c, [26, 15.5], [26, 21]);
    line(c, [26, 39], [26, 44.5]);
    c.save();
    c.lineWidth *= 0.6;
    for (let i = 0; i <= 20; i++) line(c, [-20 + i * 2.1, 39], [-20 + i * 2.1, 39 - (i % 5 ? 2.6 : 5)]);
    c.restore();
    // the plunger
    c.fillStyle = PAPER;
    c.fillRect(8, 21.6, 28, 16.8);
    c.strokeRect(8, 21.8, 28, 16.4);
    line(c, [36, 15], [36, 45]);
    line(c, [38, 15], [38, 45]);
    line(c, [36, 15], [38, 15]);
    line(c, [36, 45], [38, 45]);
  },
  'Liebig condenser'(c) {
    c.save();
    c.translate(0, 31);
    c.rotate(0.3);
    // the jacket of water round the inner tube
    filled(c, WATER, [-26, -6.5], [26, -6.5], [29, -2.4], [29, 2.4], [26, 6.5], [-26, 6.5], [-29, 2.4], [-29, -2.4]);
    c.fillStyle = PAPER;
    c.fillRect(-40, -2.4, 80, 4.8);
    line(c, [-40, -2.4], [40, -2.4]);
    line(c, [-40, 2.4], [40, 2.4]);
    for (const s of [-1, 1]) line(c, [-29, s * 2.4], [-26, s * 6.5], [26, s * 6.5], [29, s * 2.4]);
    // water goes in at the lower end and comes out at the upper end
    c.fillStyle = WATER;
    c.fillRect(17.4, 6.5, 4.2, 9);
    c.fillRect(-21.6, -15.5, 4.2, 9);
    c.strokeStyle = INK;
    line(c, [17.4, 6.5], [17.4, 15.5]);
    line(c, [21.6, 6.5], [21.6, 15.5]);
    line(c, [-17.4, -6.5], [-17.4, -15.5]);
    line(c, [-21.6, -6.5], [-21.6, -15.5]);
    c.strokeStyle = WATER;
    line(c, [17.8, 6.5], [21.2, 6.5]);
    line(c, [-21.2, -6.5], [-17.8, -6.5]);
    c.restore();
    c.fillStyle = INK;
    c.font = `600 6.4px ${BODY}`;
    c.textAlign = 'center';
    c.fillText('water in', 12, 59);
    c.fillText('water out', -8, 6.5);
  },
  'conical flask'(c) {
    filled(c, WATER, [-15, 38], [15, 38], [25, 57], [23, 60], [-23, 60], [-25, 57]);
    c.beginPath();
    c.moveTo(-8.5, 3);
    c.lineTo(-7, 4);
    c.lineTo(-7, 21);
    c.lineTo(-25, 56);
    c.quadraticCurveTo(-26, 60, -22, 60);
    c.lineTo(22, 60);
    c.quadraticCurveTo(26, 60, 25, 56);
    c.lineTo(7, 21);
    c.lineTo(7, 4);
    c.lineTo(8.5, 3);
    c.stroke();
    line(c, [-15.6, 38], [15.6, 38]);
  },
  'evaporating dish'(c) {
    c.fillStyle = WATER;
    c.beginPath();
    c.moveTo(-26, 30);
    c.quadraticCurveTo(-18, 52, -10, 52);
    c.lineTo(10, 52);
    c.quadraticCurveTo(18, 52, 26, 30);
    c.fill();
    line(c, [-26, 30], [26, 30]);
    // a shallow bowl with a flat base and a lip to pour from
    c.beginPath();
    c.moveTo(-36, 18);
    c.lineTo(-30, 20);
    c.quadraticCurveTo(-20, 53, -10, 53);
    c.lineTo(10, 53);
    c.quadraticCurveTo(20, 53, 30, 20);
    c.stroke();
  },
  crucible(c) {
    // the lid with its knob
    c.beginPath();
    c.moveTo(-19, 16);
    c.quadraticCurveTo(0, 9, 19, 16);
    c.lineTo(-19, 16);
    c.stroke();
    c.strokeRect(-3, 7.4, 6, 4.4);
    // the pot
    c.beginPath();
    c.moveTo(-17, 19);
    c.quadraticCurveTo(-15, 42, -8, 48);
    c.lineTo(8, 48);
    c.quadraticCurveTo(15, 42, 17, 19);
    c.closePath();
    c.stroke();
    // a clay triangle holds it: wires with clay tubes on them
    c.save();
    c.lineWidth *= 0.8;
    line(c, [-38, 42], [-31, 42]);
    line(c, [31, 42], [38, 42]);
    c.restore();
    c.fillStyle = PAPER;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.roundRect(s < 0 ? -31 : 13, 39.4, 18, 5.2, 2.4);
      c.fill();
      c.stroke();
    }
  },
  'tripod and gauze'(c) {
    // the gauze, with its heatproof middle
    c.fillStyle = '#d9d4c6';
    c.fillRect(-14, 12.4, 28, 3);
    c.strokeRect(-14, 12.4, 28, 3);
    c.save();
    c.setLineDash([2.4, 1.6]);
    c.lineWidth *= 1.5;
    line(c, [-32, 14], [32, 14]);
    c.restore();
    // the ring and the three legs
    c.save();
    c.lineWidth *= 1.7;
    line(c, [-27, 18], [27, 18]);
    line(c, [-24, 18], [-31, 60]);
    line(c, [24, 18], [31, 60]);
    line(c, [2, 18], [3, 60]);
    c.restore();
  },
  'Bunsen burner'(c) {
    // a roaring flame with its inner cone
    c.save();
    c.fillStyle = '#c9dcf6';
    c.beginPath();
    c.moveTo(-5, 40);
    c.bezierCurveTo(-11, 24, -4, 12, 0, 2);
    c.bezierCurveTo(4, 12, 11, 24, 5, 40);
    c.fill();
    c.stroke();
    c.fillStyle = '#8fb6ee';
    c.beginPath();
    c.moveTo(-4, 40);
    c.quadraticCurveTo(-3, 28, 0, 22);
    c.quadraticCurveTo(3, 28, 4, 40);
    c.fill();
    c.stroke();
    c.restore();
    // the barrel, the collar with its air hole, the base and the side tube
    line(c, [-5, 40], [-5, 98], [5, 98], [5, 40], [-5, 40]);
    c.fillStyle = '#d9dde3';
    c.fillRect(-7.5, 80, 15, 13);
    c.strokeRect(-7.5, 80, 15, 13);
    c.fillStyle = INK;
    c.beginPath();
    c.ellipse(0, 86.5, 2.6, 3.2, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(-6, 98);
    c.lineTo(-9, 106);
    c.lineTo(-24, 111);
    c.lineTo(-24, 115);
    c.lineTo(24, 115);
    c.lineTo(24, 111);
    c.lineTo(9, 106);
    c.lineTo(6, 98);
    c.closePath();
    c.stroke();
    line(c, [8.2, 101], [30, 101]);
    line(c, [9, 105], [30, 105]);
    line(c, [30, 100], [30, 106]);
    // its parts
    c.fillStyle = INK;
    c.font = `600 6.4px ${BODY}`;
    c.textAlign = 'right';
    c.fillText('barrel', -13, 62);
    c.fillText('collar', -15, 84);
    c.textAlign = 'left';
    c.fillText('air hole', 12.5, 81);
    c.textAlign = 'right';
    c.fillText('gas', 34, 97);
    c.save();
    c.lineWidth *= 0.6;
    line(c, [-12, 60], [-5, 60]);
    line(c, [-14, 83], [-7.5, 84]);
    line(c, [12, 80], [1.6, 85.6]);
    c.restore();
  },
};

/** The six panels of the frieze, each 0.84 m wide and 1.7 m high: two tall drawings side by side, two wide ones above each other, or one large. */
export const FRIEZE: readonly (readonly Apparatus[])[] = [['burette', 'pipette'], ['conical flask', 'evaporating dish'], ['measuring cylinder', 'separating funnel'], ['gas syringe', 'Liebig condenser'], ['crucible', 'tripod and gauze'], ['Bunsen burner']];

export function drawApparatus(c: C, w: number, h: number, items: readonly Apparatus[]): void {
  c.fillStyle = PAPER;
  c.fillRect(0, 0, w, h);
  c.fillStyle = VIOLET;
  c.fillRect(0, 0, w, h * 0.022);
  c.fillRect(0, h * 0.978, w, h * 0.022);
  // the drawing's units: 84 to the width
  const u = w / 84;
  c.save();
  c.scale(u, u);
  const H = h / u;
  c.strokeStyle = INK;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const name = (text: string, x: number, y: number, wide: number, size: number): void => {
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.font = `800 ${size}px ${BODY}`;
    para(c, text, x, y, wide, size * 1.08);
  };
  const put = (id: Apparatus, x: number, y: number, k: number): void => {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.lineWidth = 0.95 / k + 0.15;
    DRAW[id](c);
    c.restore();
  };
  if (items.length === 1) {
    put(items[0], 0 + 42, 14, 1.12);
    name(items[0], 42, H - 10, 80, 10);
  } else if (TALL.includes(items[0]))
    items.forEach((id, i) => {
      const x = 21 + i * 42;
      put(id, x, 9, 1.1);
      name(id, x, H - 18.5, 40, 7.4);
    });
  else
    items.forEach((id, i) => {
      const y = 7 + (i * (H - 8)) / 2;
      put(id, 42, y, 0.98);
      name(id, 42, y + (H - 8) / 2 - 8.6, 80, 9);
    });
  c.restore();
  c.textAlign = 'left';
}
