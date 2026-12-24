// Blood run on plain numbers: the ways round the double circulation, what is moved at each capillary and where it
// belongs, and the points. No three.js here: the unit tests check every vessel, every delivery and every figure.

/** What is moved by hand. Each one drawn stands for a very great many. */
export type Cargo = 'oxygen' | 'dioxide' | 'glucose' | 'amino' | 'urea';
/** The three places at a capillary: the student's red blood cell, the plasma beside it, and the tissue outside the wall. */
export type Place = 'cell' | 'plasma' | 'tissue';
/** The organ chosen at the fork of the aorta. */
export type Organ = 'kidney' | 'intestine' | 'leg';
export type StopId = 'muscle' | 'kidney' | 'villus' | 'liver' | 'lung';

export const ORGANS: Organ[] = ['kidney', 'intestine', 'leg'];
export const ORGAN_NAMES: Record<Organ, string> = { kidney: 'Kidney', intestine: 'Small intestine', leg: 'Leg muscle' };
export const CARGO_NAMES: Record<Cargo, string> = { oxygen: 'Oxygen', dioxide: 'Carbon dioxide', glucose: 'Glucose', amino: 'Amino acid', urea: 'Urea' };

/** rounds in one ride */
export const ROUNDS = 2;
/** oxygen drawn on a full red blood cell */
export const FULL = 3;

/* ------------------------------------------------------------------------------------------- the vessels */

export type VesselId =
  | 'left-ventricle' | 'aorta'
  | 'renal-artery' | 'kidney-capillary' | 'renal-vein'
  | 'mesenteric-artery' | 'villus-capillary' | 'portal-vein' | 'liver-capillary' | 'hepatic-vein'
  | 'femoral-artery' | 'muscle-capillary' | 'femoral-vein'
  | 'vena-cava' | 'right-atrium' | 'right-ventricle'
  | 'pulmonary-artery' | 'lung-capillary' | 'pulmonary-vein' | 'left-atrium';

export interface Vessel {
  name: string;
  kind: 'artery' | 'vein' | 'capillary' | 'chamber';
  /** the blood in it; in a capillary the exchange turns one into the other */
  blood: 'oxygenated' | 'deoxygenated' | 'changing';
  /** what the student reads on the way through */
  line: string;
}

export const VESSELS: Record<VesselId, Vessel> = {
  'left-ventricle': { name: 'Left ventricle', kind: 'chamber', blood: 'oxygenated', line: 'The left ventricle has the thickest wall. It pumps oxygenated blood all round the body.' },
  aorta: { name: 'Aorta', kind: 'artery', blood: 'oxygenated', line: 'The aorta is the largest artery. Its thick, muscular, elastic wall withstands the high pressure of each beat.' },
  'renal-artery': { name: 'Renal artery', kind: 'artery', blood: 'oxygenated', line: 'The renal artery takes blood to the kidney. This blood carries urea to be removed.' },
  'kidney-capillary': { name: 'Kidney capillary', kind: 'capillary', blood: 'changing', line: 'Capillaries are so narrow that red blood cells pass in single file. Their walls are one cell thick.' },
  'renal-vein': { name: 'Renal vein', kind: 'vein', blood: 'deoxygenated', line: 'The renal vein takes blood away from the kidney. It now holds less urea.' },
  'mesenteric-artery': { name: 'Mesenteric artery', kind: 'artery', blood: 'oxygenated', line: 'This artery takes oxygenated blood to the small intestine.' },
  'villus-capillary': { name: 'Capillary in a villus', kind: 'capillary', blood: 'changing', line: 'You are inside a villus. Its capillaries absorb glucose and amino acids from digested food.' },
  'portal-vein': { name: 'Hepatic portal vein', kind: 'vein', blood: 'deoxygenated', line: 'The hepatic portal vein takes blood rich in glucose and amino acids from the small intestine to the liver.' },
  'liver-capillary': { name: 'Liver capillary', kind: 'capillary', blood: 'deoxygenated', line: 'The liver helps to keep the concentration of glucose in the blood steady.' },
  'hepatic-vein': { name: 'Hepatic vein', kind: 'vein', blood: 'deoxygenated', line: 'The hepatic vein takes blood from the liver to the vena cava.' },
  'femoral-artery': { name: 'Femoral artery', kind: 'artery', blood: 'oxygenated', line: 'The femoral artery takes oxygenated blood down into the leg.' },
  'muscle-capillary': { name: 'Muscle capillary', kind: 'capillary', blood: 'changing', line: 'Capillaries are so narrow that red blood cells pass in single file. Their walls are one cell thick.' },
  'femoral-vein': { name: 'Femoral vein', kind: 'vein', blood: 'deoxygenated', line: 'Blood climbs back up the leg at low pressure. Valves in the vein shut to stop it flowing backwards.' },
  'vena-cava': { name: 'Vena cava', kind: 'vein', blood: 'deoxygenated', line: 'The vena cava brings deoxygenated blood back to the heart. It is dark red, not blue as in diagrams.' },
  'right-atrium': { name: 'Right atrium', kind: 'chamber', blood: 'deoxygenated', line: 'The right atrium receives deoxygenated blood from the body.' },
  'right-ventricle': { name: 'Right ventricle', kind: 'chamber', blood: 'deoxygenated', line: 'The right ventricle pumps deoxygenated blood to the lungs.' },
  'pulmonary-artery': { name: 'Pulmonary artery', kind: 'artery', blood: 'deoxygenated', line: 'The pulmonary artery carries deoxygenated blood to the lungs. All your other arteries carry oxygenated blood.' },
  'lung-capillary': { name: 'Capillary round an alveolus', kind: 'capillary', blood: 'changing', line: 'This capillary runs round an alveolus. Only two very thin walls lie between the blood and the air.' },
  'pulmonary-vein': { name: 'Pulmonary vein', kind: 'vein', blood: 'oxygenated', line: 'Oxygen combines with haemoglobin to form oxyhaemoglobin, which is bright red. The pulmonary vein takes it to the heart.' },
  'left-atrium': { name: 'Left atrium', kind: 'chamber', blood: 'oxygenated', line: 'The left atrium receives oxygenated blood from the lungs.' },
};

/** Every vessel of one round, in order, from the left ventricle back to the left ventricle. */
const BRANCHES: Record<Organ, VesselId[]> = {
  kidney: ['renal-artery', 'kidney-capillary', 'renal-vein'],
  intestine: ['mesenteric-artery', 'villus-capillary', 'portal-vein', 'liver-capillary', 'hepatic-vein'],
  leg: ['femoral-artery', 'muscle-capillary', 'femoral-vein'],
};
export const routeOf = (organ: Organ): VesselId[] => ['left-ventricle', 'aorta', ...BRANCHES[organ], 'vena-cava', 'right-atrium', 'right-ventricle', 'pulmonary-artery', 'lung-capillary', 'pulmonary-vein', 'left-atrium'];

/* ----------------------------------------------------------------------------------------- the exchanges */

/** Particles of one kind at a stop: where they are and where they belong. */
export interface Lot {
  kind: Cargo;
  from: Place;
  to: Place;
  count: number;
}

export interface Stop {
  /** the tissue, as its tag and its button name it */
  tissue: string;
  vessel: VesselId;
  task: string;
  lots: Lot[];
  /** points for the whole stop */
  worth: number;
  /** the gauge: what it shows, and the particles that fill it */
  gauge: { label: string; of: Cargo[] };
  /** what it was for, read as the cell moves on */
  done: string;
}

/** The two halves of a round are worth the same: the organs of the body, and the lungs. */
export const HALF = 250;

export const STOPS: Record<StopId, Stop> = {
  muscle: {
    tissue: 'Muscle',
    vessel: 'muscle-capillary',
    task: 'The muscle needs oxygen and glucose to respire. Take its carbon dioxide away.',
    lots: [
      { kind: 'oxygen', from: 'cell', to: 'tissue', count: 3 },
      { kind: 'glucose', from: 'plasma', to: 'tissue', count: 2 },
      { kind: 'dioxide', from: 'tissue', to: 'plasma', count: 2 },
    ],
    worth: HALF,
    gauge: { label: 'Oxygen and glucose for respiration', of: ['oxygen', 'glucose'] },
    done: 'Respiration in the muscle releases energy from the glucose, and the muscle can contract.',
  },
  kidney: {
    tissue: 'Kidney',
    vessel: 'kidney-capillary',
    task: 'The kidney removes urea from the blood. It gives back all the glucose, and its cells need oxygen.',
    lots: [
      { kind: 'urea', from: 'plasma', to: 'tissue', count: 2 },
      { kind: 'glucose', from: 'tissue', to: 'plasma', count: 1 },
      { kind: 'oxygen', from: 'cell', to: 'tissue', count: 3 },
      { kind: 'dioxide', from: 'tissue', to: 'plasma', count: 1 },
    ],
    worth: HALF,
    gauge: { label: 'Urea taken out of the blood', of: ['urea'] },
    done: 'The urea leaves the body in the urine. The glucose stays in the blood.',
  },
  villus: {
    tissue: 'Villus',
    vessel: 'villus-capillary',
    task: 'The villus has absorbed glucose and amino acids. Load them, and give its cells oxygen.',
    lots: [
      { kind: 'glucose', from: 'tissue', to: 'plasma', count: 2 },
      { kind: 'amino', from: 'tissue', to: 'plasma', count: 1 },
      { kind: 'oxygen', from: 'cell', to: 'tissue', count: 2 },
      { kind: 'dioxide', from: 'tissue', to: 'plasma', count: 1 },
    ],
    worth: 140,
    gauge: { label: 'Digested food in the blood', of: ['glucose', 'amino'] },
    done: 'The glucose and amino acids go to the liver first.',
  },
  liver: {
    tissue: 'Liver',
    vessel: 'liver-capillary',
    task: 'The liver stores extra glucose, breaks down extra amino acids and makes urea. Its cells need oxygen too.',
    lots: [
      { kind: 'glucose', from: 'plasma', to: 'tissue', count: 2 },
      { kind: 'amino', from: 'plasma', to: 'tissue', count: 1 },
      { kind: 'urea', from: 'tissue', to: 'plasma', count: 1 },
      { kind: 'oxygen', from: 'cell', to: 'tissue', count: 1 },
    ],
    worth: HALF - 140,
    gauge: { label: 'Glucose stored as glycogen', of: ['glucose'] },
    done: 'The glucose is stored as glycogen. The urea travels on in the plasma, and the kidneys will remove it.',
  },
  lung: {
    tissue: 'Alveolus',
    vessel: 'lung-capillary',
    task: 'Carbon dioxide diffuses into the alveolus. Oxygen diffuses in and joins the haemoglobin in your cell.',
    lots: [
      { kind: 'dioxide', from: 'plasma', to: 'tissue', count: 2 },
      { kind: 'oxygen', from: 'tissue', to: 'cell', count: 3 },
    ],
    worth: HALF,
    gauge: { label: 'Oxygen on the haemoglobin', of: ['oxygen'] },
    done: 'Your cell is bright red with oxyhaemoglobin. The carbon dioxide will be breathed out.',
  },
};

/** The stops of one round, in order. */
export const stopsOf = (organ: Organ): StopId[] => [...(organ === 'intestine' ? (['villus', 'liver'] as const) : [organ === 'leg' ? ('muscle' as const) : ('kidney' as const)]), 'lung'];

export const countOf = (id: StopId): number => STOPS[id].lots.reduce((n, l) => n + l.count, 0);

/** Why a drop is wrong, in one or two short sentences; null when it is right. */
export function whyNot(id: StopId, lot: Lot, to: Place): string | null {
  if (to === lot.to) return null;
  const tissue = STOPS[id].tissue.toLowerCase();
  switch (lot.kind) {
    case 'oxygen':
      if (lot.to === 'cell') return 'Very little oxygen dissolves in plasma. Haemoglobin in the red blood cell carries it.';
      return `Plasma carries very little oxygen. The ${tissue} cells need it.`;
    case 'dioxide':
      if (lot.to === 'plasma') return 'Most carbon dioxide travels in the plasma, as hydrogencarbonate ions.';
      return 'Your cell should let carbon dioxide go. It diffuses into the alveolus and is breathed out.';
    case 'urea':
      if (lot.to === 'plasma') return 'Urea travels dissolved in the plasma.';
      return 'Urea travels dissolved in the plasma. The kidney removes it from there.';
    case 'glucose':
      if (lot.to === 'plasma') return 'Glucose travels dissolved in the plasma.';
      return `Glucose travels dissolved in the plasma. The ${tissue} takes it from there.`;
    case 'amino':
      if (lot.to === 'plasma') return 'Amino acids travel dissolved in the plasma.';
      return 'Amino acids travel dissolved in the plasma. The liver takes them from there.';
  }
}

/* -------------------------------------------------------------------------------------------- the points */

/** seconds to read what the organ needs, before the clock of a stop starts */
export const READ = 4;
/** seconds for each particle that still earn all the points for speed */
export const PACE = 3;
/** seconds after that until there are none left */
export const FADE = 9;
/** the part of a particle's points that is for taking it to the right place; the rest is for speed */
export const RIGHT = 0.7;

/**
 * Points for one delivery: `n`th of the stop (from 1), `t` seconds after the clock of the stop started. A particle that was taken
 * to a wrong place first earns half of what is given for the right place.
 */
export function pointsFor(id: StopId, n: number, t: number, clean: boolean): number {
  const share = STOPS[id].worth / countOf(id);
  const late = Math.min(1, Math.max(0, (t - PACE * n) / FADE));
  return share * (RIGHT * (clean ? 1 : 0.5) + (1 - RIGHT) * (1 - late));
}

/** One particle at a stop. */
export interface Load {
  lot: Lot;
  /** counts the particles of its own kind and place, from 0 */
  nth: number;
  at: Place;
  clean: boolean;
  done: boolean;
}

export interface Drop {
  right: boolean;
  text: string;
}

const PLACED: Record<Place, string> = { cell: 'your red blood cell', plasma: 'the plasma', tissue: '' };

/** One capillary: the particles, and how each is delivered. */
export class Exchange {
  readonly loads: Load[];
  /** seconds on the clock of the stop: it starts below nothing, so that there is time to read */
  t = -READ;
  points = 0;

  constructor(readonly id: StopId) {
    this.loads = STOPS[id].lots.flatMap((lot) => Array.from({ length: lot.count }, (_, nth) => ({ lot, nth, at: lot.from, clean: true, done: false })));
  }

  get left(): number {
    return this.loads.filter((l) => !l.done).length;
  }

  get delivered(): number {
    return this.loads.length - this.left;
  }

  /** how full the gauge of the tissue is, 0 to 1 */
  get gauge(): number {
    const those = this.loads.filter((l) => STOPS[this.id].gauge.of.includes(l.lot.kind));
    return those.filter((l) => l.done).length / those.length;
  }

  /** Put a particle down. Null when it goes back to where it was taken from, which costs nothing. */
  drop(load: Load, to: Place): Drop | null {
    if (load.done || to === load.lot.from) return null;
    const why = whyNot(this.id, load.lot, to);
    if (why) {
      load.clean = false;
      return { right: false, text: why };
    }
    load.done = true;
    load.at = to;
    const p = pointsFor(this.id, this.delivered, this.t, load.clean);
    this.points += p;
    const where = to === 'tissue' ? `the ${STOPS[this.id].tissue.toLowerCase()}` : PLACED[to];
    return { right: true, text: `${CARGO_NAMES[load.lot.kind]} to ${where}: ${Math.round(p)} points` };
  }
}

/** A whole ride: the rounds, the organ of each, the oxygen on the cell and the score. */
export class BloodRun {
  round = 1;
  organ: Organ | null = null;
  readonly visited: Organ[] = [];
  /** oxygen on the student's cell */
  oxygen = FULL;
  /** glucose, urea and the rest in the plasma make no difference to the score; the exchange that is open */
  exchange: Exchange | null = null;
  private banked = 0;

  /** may this organ be chosen in this round? No organ is visited twice in one ride. */
  open(organ: Organ): boolean {
    return !this.organ && !this.visited.includes(organ);
  }

  choose(organ: Organ): boolean {
    if (!this.open(organ)) return false;
    this.organ = organ;
    this.visited.push(organ);
    return true;
  }

  arrive(id: StopId): Exchange {
    this.exchange = new Exchange(id);
    return this.exchange;
  }

  drop(load: Load, to: Place): Drop | null {
    const x = this.exchange;
    const out = x?.drop(load, to) ?? null;
    if (out?.right && load.lot.kind === 'oxygen') this.oxygen += load.lot.to === 'cell' ? 1 : -1;
    return out;
  }

  /** the cell moves on: the points of the stop are kept */
  leave(): void {
    this.banked += this.exchange?.points ?? 0;
    this.exchange = null;
  }

  /** back in the left ventricle; false when that was the last round */
  home(): boolean {
    if (this.round >= ROUNDS) return false;
    this.round++;
    this.organ = null;
    return true;
  }

  get score(): number {
    return Math.round(this.banked + (this.exchange?.points ?? 0));
  }
}

/* --------------------------------------------------------------------------------------- figures in the text */

/** The real sizes, for the lines that compare: metres, and seconds. */
export const REAL = {
  /** a red blood cell is about 8 µm across */
  cell: 8e-6,
  /** at rest the heart pumps about 5 litres in a minute, and there are about 5 litres of blood */
  litresPerMinute: 5,
  litres: 5,
} as const;
/** seconds for one trip round at rest */
export const tripSeconds = (): number => (REAL.litres / REAL.litresPerMinute) * 60;
