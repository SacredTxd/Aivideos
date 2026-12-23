// The electromagnetic spectrum: the working. Two things happen at this exhibit.
//
// Past the ends of the band of colours. A projector with a lamp and a prism throws a band of colours on a
// white screen, red at the left and violet at the right. A thermometer with a blackened bulb is carried
// along the screen: its reading rises from violet towards red and is highest just past the red end, where
// no light is seen (infrared). A fluorescent card is carried along too: it glows past the violet end
// (ultraviolet). The readings and the glow are a model: the numbers below are made up to show what such
// an experiment shows, and the band is spread far wider than one prism would spread it at this distance.
//
// The chart. The seven parts of the electromagnetic spectrum in order, with a use of each to hang on it.
// All electromagnetic waves are transverse and travel at the same speed in a vacuum, 3.0 × 10⁸ m/s, and
// v = f λ, so from radio waves to gamma rays the frequency increases as the wavelength decreases.

/** The speed of every electromagnetic wave in a vacuum, in m/s. */
export const LIGHT = 3.0e8;

/** v = f λ for an electromagnetic wave in a vacuum: the wavelength in m of a wave of this frequency in Hz... */
export const wavelengthOf = (frequency: number): number => LIGHT / frequency;
/** ...and the frequency in Hz of a wave of this wavelength in m. */
export const frequencyOf = (wavelength: number): number => LIGHT / wavelength;

const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** A number in standard form, as it is printed: 300000000 is "3.0 × 10⁸" and 0.12 is "1.2 × 10⁻¹". */
export function standardForm(value: number, places = 1): string {
  const power = Math.floor(Math.log10(Math.abs(value)) + 1e-9);
  const lead = (value / 10 ** power).toFixed(places);
  const index = `${power < 0 ? '⁻' : ''}${[...String(Math.abs(power))].map((d) => SUPER[Number(d)]).join('')}`;
  return `${lead} × 10${index}`;
}

export type PartId = 'radio' | 'microwave' | 'infrared' | 'visible' | 'ultraviolet' | 'xray' | 'gamma';

export interface Part {
  id: PartId;
  name: string;
  /** how the part is named inside a sentence */
  inText: string;
  /** a wavelength typical of the part, in m: used to check the order of the chart, and not shown */
  typical: number;
  /** too much of it can damage living cells and tissue (X-rays and gamma rays are ionising radiation) */
  damaging: boolean;
  /** what the chart prints under the name once its use is hung */
  use: string;
}

/** The seven parts, in the order of the chart from left to right. */
export const PARTS: readonly Part[] = [
  { id: 'radio', name: 'Radio waves', inText: 'radio waves', typical: 3.0, damaging: false, use: 'radio and TV broadcasts' },
  { id: 'microwave', name: 'Microwaves', inText: 'microwaves', typical: 0.12, damaging: false, use: 'ovens, satellite TV, phones' },
  { id: 'infrared', name: 'Infrared', inText: 'infrared', typical: 1.0e-5, damaging: false, use: 'remotes, intruder alarms' },
  { id: 'visible', name: 'Visible light', inText: 'visible light', typical: 5.0e-7, damaging: false, use: 'optical fibres, endoscopes' },
  { id: 'ultraviolet', name: 'Ultraviolet', inText: 'ultraviolet', typical: 1.0e-7, damaging: true, use: 'sunbeds, sterilising' },
  { id: 'xray', name: 'X-rays', inText: 'X-rays', typical: 1.0e-10, damaging: true, use: 'bone pictures, bag scans' },
  { id: 'gamma', name: 'Gamma rays', inText: 'gamma rays', typical: 1.0e-12, damaging: true, use: 'treating cancer' },
];

/**
 * Which way each arrow on the chart points: +1 is from left to right (from radio waves towards gamma rays),
 * -1 from right to left. The two always point opposite ways, because f = v ÷ λ with the same v.
 */
export const ARROWS = { frequency: 1, wavelength: -1 } as const;

/** The ends of the band of colours: wavelengths in m. Red has the longest wavelength of the colours, violet the shortest. */
export const RED = 7.0e-7;
export const VIOLET = 4.0e-7;

/** The colours of the band, from the red end to the violet end. */
export const COLOURS = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'] as const;

export interface Thing {
  id: string;
  name: string;
  /** how the object is named inside a sentence, with its article apart */
  inText: string;
  /** the part of the spectrum it uses */
  part: PartId;
  /** said when it is hung on the right part... */
  right: string;
  /** ...and, after the wrong part is named, when it is not */
  clue: string;
}

/** The seven objects, in the order they stand on the shelf from left to right. */
export const THINGS: readonly Thing[] = [
  {
    id: 'remote',
    name: 'Remote control',
    inText: 'remote control',
    part: 'infrared',
    right: 'A remote control sends its signal to the television as infrared. Intruder alarms and ear thermometers detect infrared too.',
    clue: 'It sends a signal you cannot see, and the sensor that picks it up detects radiation from just past the red end of the band of colours.',
  },
  {
    id: 'xray',
    name: 'X-ray picture',
    inText: 'X-ray picture',
    part: 'xray',
    right: 'X-rays pass through flesh more easily than through bone, so they make a picture of the bones. They are also used to scan bags at security checks.',
    clue: 'The name of the picture tells you which waves passed through the hand.',
  },
  {
    id: 'radio',
    name: 'Radio set',
    inText: 'radio set',
    part: 'radio',
    right: 'Radio waves carry radio and television broadcasts to the aerial of a set like this one.',
    clue: 'Its aerial picks up broadcasts, which are carried by the waves with the longest wavelengths of all.',
  },
  {
    id: 'sunbed',
    name: 'Sunbed lamp',
    inText: 'sunbed lamp',
    part: 'ultraviolet',
    right: 'A sunbed lamp gives out ultraviolet, which tans the skin. Ultraviolet is also used for sterilising.',
    clue: 'It tans the skin with radiation from just past the violet end of the band of colours.',
  },
  {
    id: 'radiotherapy',
    name: 'Radiotherapy machine',
    inText: 'radiotherapy machine',
    part: 'gamma',
    right: 'In radiotherapy, gamma rays are aimed at a tumour to kill the cancer cells. Many hospital machines use X-rays instead.',
    clue: 'This one kills cancer cells with the waves of the highest frequency of all.',
  },
  {
    id: 'oven',
    name: 'Microwave oven',
    inText: 'microwave oven',
    part: 'microwave',
    right: 'Microwaves heat the food in a microwave oven. They also carry satellite television and mobile phone calls.',
    clue: 'Its name tells you which waves heat the food.',
  },
  {
    id: 'endoscope',
    name: 'Endoscope',
    inText: 'endoscope',
    part: 'visible',
    right: 'The optical fibres of an endoscope carry visible light into the body and bring the picture back out, so a doctor can see inside.',
    clue: 'A doctor looks into it with the eye: its optical fibres carry light that can be seen.',
  },
];

export const partIndex = (id: PartId): number => PARTS.findIndex((p) => p.id === id);

/** The screen the band falls on: lengths in m from its left end. */
export const STRIP = {
  length: 0.9,
  /** the band of colours lies between these: red at `red`, violet at `violet` */
  red: 0.2,
  violet: 0.7,
  /** a button carries the thermometer or the card this far; by hand they settle every centimetre */
  button: 0.05,
  step: 0.01,
  /** where the thermometer and the card stand at the start */
  thermometer: 0.6,
  card: 0.3,
} as const;

export const HEAT = {
  /** the reading in the unlit room, in °C */
  room: 25.0,
  /** the steady reading at each place along the screen, in °C: straight lines between these */
  table: [
    [0.0, 26.5],
    [0.08, 28.0],
    [0.14, 28.0],
    [0.2, 27.4],
    [0.7, 25.4],
    [0.76, 25.1],
    [0.9, 25.0],
  ] as ReadonlyArray<readonly [number, number]>,
  /** the reading closes on the steady one with this time constant, in s */
  lag: 1.2,
  /** the highest steady reading, and how close to it the reading must come for the hottest place to count as found */
  top: 28.0,
  within: 0.1,
} as const;

export const GLOW = {
  /** how brightly the fluorescent card glows at each place along the screen, from 0 to 1: straight lines between these */
  table: [
    [0.0, 0],
    [0.7, 0],
    [0.74, 1],
    [0.86, 1],
    [0.9, 0.6],
  ] as ReadonlyArray<readonly [number, number]>,
  /** the card must glow at least this brightly, for this long in s, for the glow to count as found */
  enough: 0.5,
  hold: 0.4,
} as const;

const along = (table: ReadonlyArray<readonly [number, number]>, u: number): number => {
  if (u <= table[0][0]) return table[0][1];
  for (let k = 1; k < table.length; k++) {
    const [u1, v1] = table[k];
    if (u <= u1) {
      const [u0, v0] = table[k - 1];
      return v0 + ((v1 - v0) * (u - u0)) / (u1 - u0);
    }
  }
  return table[table.length - 1][1];
};

/** The steady reading of the thermometer at a place along the screen, in °C. */
export const steady = (u: number): number => along(HEAT.table, u);
/** How brightly the card glows at a place along the screen, from 0 to 1. */
export const glowAt = (u: number): number => along(GLOW.table, u);

export type Zone = 'past-red' | 'band' | 'past-violet';
export const zoneOf = (u: number): Zone => (u < STRIP.red - 1e-9 ? 'past-red' : u > STRIP.violet + 1e-9 ? 'past-violet' : 'band');
/** The colour of the band at a place in it. */
export const colourAt = (u: number): (typeof COLOURS)[number] => {
  const k = Math.floor(((u - STRIP.red) / (STRIP.violet - STRIP.red)) * COLOURS.length);
  return COLOURS[Math.max(0, Math.min(COLOURS.length - 1, k))];
};
/** Where a place along the screen is, in words. */
export const placeOf = (u: number): string => {
  const zone = zoneOf(u);
  if (zone === 'past-red') return 'past the red end, where no light is seen';
  if (zone === 'past-violet') return 'past the violet end, where no light is seen';
  return `in the ${colourAt(u)} light`;
};

const settle = (u: number): number => Math.round(Math.max(0, Math.min(STRIP.length, u)) / STRIP.step) / Math.round(1 / STRIP.step);
const tenth = (v: number): number => Math.round(v * 10) / 10;

export type Hung = 'right' | 'wrong' | 'nothing';

/** The state of the station. */
export class SpectrumModel {
  /** where the thermometer and the card stand, in m from the left end of the screen */
  thermometer: number = STRIP.thermometer;
  card: number = STRIP.card;
  /** what the thermometer reads now, in °C */
  warmth: number = steady(STRIP.thermometer);
  /** how long the card has been glowing, in s */
  private glowing = 0;
  infrared = false;
  ultraviolet = false;
  /** which objects hang on the chart, in shelf order */
  hung: boolean[] = THINGS.map(() => false);
  /** the object in the hand (its place on the shelf), and the part of the chart it is held under */
  held: number | null = null;
  hook = 3;

  /** the reading as the thermometer shows it, to 0.1 °C */
  get reading(): number {
    return tenth(this.warmth);
  }

  /** how brightly the card glows now */
  get glow(): number {
    return glowAt(this.card);
  }

  carryThermometer(u: number): void {
    this.thermometer = settle(u);
  }

  carryCard(u: number): void {
    const to = settle(u);
    if (to !== this.card) this.glowing = 0;
    this.card = to;
  }

  step(dt: number): void {
    // the thermometer takes a moment to warm up or cool down to the steady reading of its place
    this.warmth += (steady(this.thermometer) - this.warmth) * (1 - Math.exp(-dt / HEAT.lag));
    if (!this.infrared && zoneOf(this.thermometer) === 'past-red' && this.reading >= HEAT.top - HEAT.within - 1e-9) this.infrared = true;
    if (this.glow >= GLOW.enough) {
      this.glowing += dt;
      if (this.glowing >= GLOW.hold) this.ultraviolet = true;
    } else this.glowing = 0;
  }

  /** how many objects hang on the chart */
  get count(): number {
    return this.hung.filter(Boolean).length;
  }

  /** Lift the next object that is still on the shelf (after the one in the hand, if there is one). */
  take(): number | null {
    const from = this.held === null ? -1 : this.held;
    for (let k = 1; k <= THINGS.length; k++) {
      const next = (from + k + THINGS.length) % THINGS.length;
      if (!this.hung[next]) {
        this.held = next;
        return next;
      }
    }
    this.held = null;
    return null;
  }

  /** Lift one object by hand. */
  lift(thing: number): boolean {
    if (this.hung[thing]) return false;
    this.held = thing;
    return true;
  }

  /** Put the object in the hand back on the shelf. */
  putBack(): void {
    this.held = null;
  }

  /** Move the hand to the next part of the chart, to the left (-1) or to the right (+1). */
  aim(by: number): void {
    this.hook = Math.max(0, Math.min(PARTS.length - 1, this.hook + by));
  }

  /** Hang the object in the hand on a part of the chart (the one the hand is under, unless another is named). */
  hang(part: number = this.hook): Hung {
    if (this.held === null) return 'nothing';
    this.hook = part;
    if (PARTS[part].id !== THINGS[this.held].part) return 'wrong';
    this.hung[this.held] = true;
    this.held = null;
    return 'right';
  }

  get solved(): boolean {
    return this.infrared && this.ultraviolet && this.count === THINGS.length;
  }
}
