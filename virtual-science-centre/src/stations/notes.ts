// "For more, refer to": where the owner's notes on chermistry.com go on from a station. A station's O-Level notes follow
// from its syllabus entries; EXTRA adds A-Level notes and interactive models, or, for a station whose syllabus entry is
// only the nearest topic, says which notes to give in place of it. The addresses are the site's own (December 2026).
import type { Station } from './types';

export interface NoteLink {
  /** the chapter or the model, as the site names it */
  title: string;
  /** "O-Level Chemistry notes", "A-Level Physics notes", "interactive model" */
  kind: string;
  url: string;
}

const SITE = 'https://chermistry.com';
/** the most links under one explanation */
export const MOST = 5;

const CHEM = ['Experimental Chemistry', 'The Particulate Nature of Matter', 'Chemical Bonding and Structure', 'Chemical Calculations', 'Acid-Base Chemistry', 'Qualitative Analysis', 'Redox Chemistry', 'Patterns in the Periodic Table', 'Chemical Energetics', 'Rate of Reactions', 'Organic Chemistry', 'Maintaining Air Quality'];
const PHYSICS = ['Physical Quantities, Units and Measurement', 'Kinematics', 'Dynamics', 'Turning Effect of Forces', 'Pressure', 'Energy', 'Kinetic Particle Model of Matter', 'Thermal Processes', 'Thermal Properties of Matter', 'General Properties of Waves', 'Electromagnetic Spectrum', 'Light', 'Static Electricity', 'Current of Electricity', 'D.C. Circuits', 'Practical Electricity', 'Magnetism', 'Electromagnetism', 'Electromagnetic Induction', 'Radioactivity'];
const BIOLOGY = ['Cell Structure and Organisation', 'Movement of Substances', 'Biological Molecules', 'Enzymes', 'Nutrition in Humans', 'Transport in Humans', 'Respiration in Humans', 'Excretion in Humans', 'Homeostasis and Hormonal Control', 'The Nervous System and the Eye', 'Infectious Diseases in Humans', 'Nutrition and Transport in Flowering Plants', 'Organisms and their Environment', 'Molecular Genetics', 'Modes of Reproduction', 'Reproduction in Plants', 'Reproduction in Humans', 'Inheritance'];
/** the site splits some topics of the Biology syllabus, so its chapters have other numbers: topic of K325 to chapters */
const K325: Record<number, readonly number[]> = { 1: [1], 2: [2], 3: [3, 4], 4: [5], 5: [6], 6: [7], 7: [8], 8: [10], 9: [11], 10: [12], 11: [13], 12: [14], 13: [15, 16, 17], 14: [18] };

const AL_CHEM = {
  'atomic-structure': 'Atomic Structure',
  'chemical-bonding': 'Chemical Bonding',
  'gaseous-state': 'The Gaseous State',
  'acid-base-theories': 'Theories of Acids and Bases',
  'periodic-table': 'The Periodic Table',
  'mole-concept': 'The Mole Concept',
  'chemical-energetics': 'Chemical Energetics',
  'reaction-kinetics': 'Reaction Kinetics',
  'chemical-equilibria': 'Chemical Equilibria',
  'aqueous-solutions': 'Chemistry of Aqueous Solutions',
  'organic-chemistry': 'Organic Chemistry',
  electrochemistry: 'Electrochemistry',
  'data-and-practical-skills': 'Data and Practical Skills',
} as const;
const AL_PHYSICS = {
  'quantities-and-measurement': 'Quantities and Measurement',
  'forces-and-moments': 'Forces and Moments',
  'motion-and-forces': 'Motion and Forces',
  'energy-and-fields': 'Energy and Fields',
  'circular-motion': 'Circular Motion',
  'gravitational-fields': 'Gravitational Fields',
  oscillations: 'Oscillations',
  'wave-motion': 'Wave Motion',
  superposition: 'Superposition',
  'temperature-and-ideal-gases': 'Temperature and Ideal Gases',
  'thermodynamic-systems': 'Thermodynamic Systems',
  'electric-fields': 'Electric Fields',
  currents: 'Currents',
  circuits: 'Circuits',
  'electromagnetic-forces': 'Electromagnetic Forces',
  'electromagnetic-induction': 'Electromagnetic Induction',
  'quantum-physics': 'Quantum Physics',
  'nuclear-physics': 'Nuclear Physics',
} as const;
const MODELS = {
  '/chem/kpt/': 'Particle Reality Lab',
  '/chem/limex/': 'Limiting and Excess Reactants Lab',
  '/chem/electrochemistry/': 'Electrochemistry',
  '/chem/rate-of-reaction/': 'Rate of Reaction',
  '/chem/redox-reactions/': 'Redox Reactions',
  '/chem/periodic-table/': 'Periodic Table',
  '/alchem/pvnrt/': 'Ideal and Real Gas Simulator',
  '/phy/reflection/': 'Reflection',
  '/phy/circuit/': 'Circuits',
  '/phy/measurement/': 'Measurement',
} as const;

type AlChem = keyof typeof AL_CHEM;
type AlPhysics = keyof typeof AL_PHYSICS;
type Model = keyof typeof MODELS;

const numbered = (names: readonly string[], n: number, kind: string, url: (n: number) => string): NoteLink | null => (names[n - 1] ? { title: names[n - 1], kind, url: SITE + url(n) } : null);
const chem = (n: number): NoteLink | null => numbered(CHEM, n, 'O-Level Chemistry notes', (i) => `/chem/notes-c${i}/`);
const physics = (n: number): NoteLink | null => numbered(PHYSICS, n, 'O-Level Physics notes', (i) => `/phy/notes-c${i}/`);
const biology = (n: number): NoteLink | null => numbered(BIOLOGY, n, 'O-Level Biology notes', (i) => `/bio/notes/c${i}/`);
const alChem = (...s: AlChem[]): NoteLink[] => s.map((x) => ({ title: AL_CHEM[x], kind: 'A-Level Chemistry notes', url: `${SITE}/alchem/notes/${x}/` }));
const alPhysics = (...s: AlPhysics[]): NoteLink[] => s.map((x) => ({ title: AL_PHYSICS[x], kind: 'A-Level Physics notes', url: `${SITE}/alphysics/notes/${x}/` }));
const model = (...s: Model[]): NoteLink[] => s.map((x) => ({ title: MODELS[x], kind: 'interactive model', url: SITE + x }));

/** the notes of the topics in a station's syllabus entries */
function bySyllabus(s: Pick<Station, 'syllabus'>): NoteLink[] {
  return s.syllabus.flatMap((x) => {
    const n = x.topic ?? 0;
    if (x.code === 'K323') return physics(n) ?? [];
    if (x.code === 'K324') return chem(n) ?? [];
    if (x.code === 'K325') return (K325[n] ?? []).flatMap((c) => biology(c) ?? []);
    return [];
  });
}

const EXTRA: Record<string, NoteLink[]> = {
  'fair-ice': alChem('chemical-bonding'),
  'fair-fizz': alChem('chemical-equilibria', 'aqueous-solutions'),
  'fair-bottle': [...alChem('gaseous-state'), ...alPhysics('temperature-and-ideal-gases'), ...model('/alchem/pvnrt/')],
  'fair-burger': [...alChem('mole-concept'), ...model('/chem/limex/')],
  'fair-bomb': [...alChem('chemical-energetics'), ...alPhysics('thermodynamic-systems')],
  'body-fluoride': alChem('aqueous-solutions', 'chemical-equilibria'),
  'body-whitening': [...alChem('electrochemistry'), ...model('/chem/redox-reactions/')],
  'body-floss': [biology(7)!, biology(11)!],

  'aqua-ph': alChem('acid-base-theories', 'aqueous-solutions'),
  'beach-breeze': alPhysics('thermodynamic-systems'),
  'beach-glass': alPhysics('oscillations', 'wave-motion'),
  'campus-butterfly-pea': alChem('acid-base-theories', 'aqueous-solutions'),
  'campus-generator': alPhysics('electromagnetic-induction'),
  'campus-pandan': model('/chem/kpt/'),
  'campus-swing': alPhysics('energy-and-fields', 'oscillations'),
  'chem-ammonia': [...alChem('chemical-equilibria', 'reaction-kinetics'), ...model('/chem/rate-of-reaction/')],
  'chem-electrolysis': [...alChem('electrochemistry'), ...model('/chem/electrochemistry/')],
  'chem-electroplating': [...alChem('electrochemistry'), ...model('/chem/electrochemistry/')],
  'chem-flame-tests': [...alChem('atomic-structure'), ...alPhysics('quantum-physics')],
  'chem-fractions': alChem('organic-chemistry'),
  'chem-metals': [...alChem('electrochemistry'), ...model('/chem/redox-reactions/')],
  'chem-periodic-floor': [...alChem('periodic-table'), ...model('/chem/periodic-table/')],
  'chem-rates': [...alChem('reaction-kinetics'), ...model('/chem/rate-of-reaction/')],
  'chem-voltage': [...alChem('electrochemistry'), ...model('/chem/electrochemistry/')],
  'chem-balloons': alChem('chemical-bonding'),
  'chem-titration': alChem('mole-concept', 'acid-base-theories'),
  'fair-drop-timer': alPhysics('motion-and-forces'),
  'fair-high-striker': alPhysics('energy-and-fields'),
  'fair-stopping-track': alPhysics('motion-and-forces', 'energy-and-fields'),
  'hotel-fridge': alPhysics('thermodynamic-systems'),
  'hotel-washing-machine': alPhysics('circular-motion'),
  'light-mirrors': model('/phy/reflection/'),
  'light-ripple': alPhysics('wave-motion'),
  'light-sound-scope': alPhysics('wave-motion'),
  'light-spectrum': alPhysics('quantum-physics'),
  'light-string': alPhysics('superposition'),
  'light-waves': alPhysics('wave-motion'),
  'main-pendulum': [...alPhysics('oscillations'), ...model('/phy/measurement/')],
  'ocean-ballast': alPhysics('forces-and-moments'),
  'ocean-depth-gauge': alPhysics('forces-and-moments'),
  'ocean-divers-air': [...alPhysics('temperature-and-ideal-gases'), ...model('/alchem/pvnrt/')],
  'ocean-shells': alChem('chemical-equilibria', 'aqueous-solutions'),
  'ocean-warming': alPhysics('thermodynamic-systems'),
  'plane-alloy': alChem('chemical-bonding'),
  'plane-jet-engine': alPhysics('motion-and-forces'),
  'plane-jet-fuel': alChem('chemical-energetics', 'organic-chemistry'),
  'plane-seatbelt': alPhysics('motion-and-forces'),
  'plane-window-hole': alPhysics('temperature-and-ideal-gases'),
  'plane-wing-fuel': alPhysics('forces-and-moments'),
  'power-circuit-wall': [...alPhysics('circuits'), ...model('/phy/circuit/')],
  'power-electromagnet': alPhysics('electromagnetic-forces'),
  'power-half-life': alPhysics('nuclear-physics'),
  'power-motor': alPhysics('electromagnetic-forces'),
  'power-plug-and-fuse': alPhysics('currents'),
  'power-radiation': alPhysics('nuclear-physics'),
  'power-static-dome': alPhysics('electric-fields'),
  'power-transformer': alPhysics('electromagnetic-induction'),
  'power-wind-turbine': alPhysics('energy-and-fields'),
  'rocket-exhaust': alPhysics('motion-and-forces'),
  'rocket-fuel-tanks': alChem('chemical-energetics'),
  'rocket-gravity': alPhysics('gravitational-fields', 'circular-motion'),
  'rocket-lift-off': alPhysics('motion-and-forces'),
  'rocket-solar-panels': alChem('electrochemistry'),
  'rocket-weigh-yourself': alPhysics('gravitational-fields'),
  'sky-drag': alPhysics('motion-and-forces', 'forces-and-moments'),
  'tcm-baduanjin': alPhysics('forces-and-moments'),
  'tcm-herbs': alPhysics('thermodynamic-systems'),
};

/** stations that no O-Level topic covers: these notes in place of those of the nearest topic */
const INSTEAD: Record<string, NoteLink[]> = {
  'camp-big-bang': [physics(11)!, ...alPhysics('wave-motion')],
  'camp-dark-matter': alPhysics('gravitational-fields', 'circular-motion'),
  'camp-planets': alPhysics('gravitational-fields', 'circular-motion'),
  'camp-star-life': [physics(20)!, ...alPhysics('nuclear-physics', 'gravitational-fields')],
  'camp-stargazing': [physics(11)!, ...alPhysics('quantum-physics')],
  'fair-wheel': [
    { title: 'Probability of Combined Events', kind: 'O-Level Mathematics notes', url: `${SITE}/math/em-c14/` },
    { title: 'Counting and Probability', kind: 'A-Level Mathematics notes', url: `${SITE}/almath/notes/counting-and-probability/` },
    { title: 'Binomial Distribution', kind: 'A-Level Mathematics notes', url: `${SITE}/almath/notes/binomial-distribution/` },
  ],
  'dome-popcorn': [
    { title: 'Applications of Differentiation', kind: 'O-Level Additional Mathematics notes', url: `${SITE}/math/am-c12/` },
    { title: 'Applications of Differentiation', kind: 'A-Level Mathematics notes', url: `${SITE}/almath/notes/applications-of-differentiation/` },
  ],
  'sky-curves': [
    { title: 'Quadratic Functions', kind: 'O-Level Additional Mathematics notes', url: `${SITE}/math/am-c1/` },
    { title: 'Trigonometric Functions and Graphs', kind: 'O-Level Additional Mathematics notes', url: `${SITE}/math/am-c9/` },
    { title: 'Graphs and Transformations', kind: 'A-Level Mathematics notes', url: `${SITE}/almath/notes/graphs-and-transformations/` },
  ],
  'hotel-hilbert': [
    { title: 'Sets', kind: 'O-Level Mathematics notes', url: `${SITE}/math/em-c5/` },
    { title: 'Sequences and Series', kind: 'A-Level Mathematics notes', url: `${SITE}/almath/notes/sequences-and-series/` },
  ],
};

/** Where to read on: the notes of the station's own topics first, then A-Level and the models. None twice. */
export function notesFor(s: Pick<Station, 'id' | 'syllabus'>): NoteLink[] {
  const all = INSTEAD[s.id] ?? [...bySyllabus(s), ...(EXTRA[s.id] ?? [])];
  return all.filter((x, i) => all.findIndex((y) => y.url === x.url) === i).slice(0, MOST);
}

/** the ids the tables name, for the unit test */
export const NAMED = [...Object.keys(EXTRA), ...Object.keys(INSTEAD)];
