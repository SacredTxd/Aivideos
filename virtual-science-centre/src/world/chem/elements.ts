// The Periodic Table as plain data: every element's symbol in order of proton number, and where its tile lies
// on the floor of the Chemistry works' court. No 3D code here, so station files and tests can read it.

/** symbols in order of proton (atomic) number: SYMBOLS[0] is hydrogen */
export const SYMBOLS = (
  'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
  'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu ' +
  'Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr ' +
  'Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'
).split(' ');

export interface Cell {
  /** proton number */
  z: number;
  symbol: string;
  /** row on the floor, counted from the north: 1 to 7 are the periods, 8 the lanthanoids and 9 the actinoids */
  row: number;
  /** column on the floor, counted from the west: the group number, 1 to 18 */
  column: number;
  /** the group, or 0 for the lanthanoids and actinoids, which are set out below the table */
  group: number;
  period: number;
}

/** how many elements each period holds */
const PERIODS = [2, 8, 8, 18, 18, 32, 32];

/** Where an element belongs: its period and group, and its tile's row and column. */
export function cellOf(z: number): Cell {
  let period = 1;
  let first = 1;
  while (z >= first + PERIODS[period - 1]) {
    first += PERIODS[period - 1];
    period++;
  }
  /** place in its period, from 1 */
  const n = z - first + 1;
  const size = PERIODS[period - 1];
  let group: number;
  let row = period;
  let column: number;
  if (period === 1) group = n === 1 ? 1 : 18;
  else if (size === 8) group = n <= 2 ? n : n + 10;
  else if (size === 18) group = n;
  else if (n <= 2) group = n;
  else if (n <= 17) group = 0;
  else group = n - 14;
  if (group === 0) {
    // lanthanoids and actinoids: fifteen tiles in a row of their own, under groups 3 to 17
    row = period + 2;
    column = n;
  } else column = group;
  return { z, symbol: SYMBOLS[z - 1], row, column, group, period };
}

/** every element's tile */
export const CELLS: Cell[] = SYMBOLS.map((_, i) => cellOf(i + 1));

/** The colour of a group's tiles on the floor, as a CSS colour. Hydrogen has a colour of its own: it is not an alkali metal. */
export function tileColour(c: Cell): string {
  if (c.z === 1) return '#e6e9ee';
  if (c.group === 0) return c.period === 6 ? '#cfd8c4' : '#d8cfc0';
  if (c.group === 1) return '#f08a5d';
  if (c.group === 2) return '#f2b85b';
  if (c.group <= 12) return '#a9c1d9';
  return ['#c9d77a', '#8fcf8a', '#69c6b3', '#6fb3e0', '#9a8fe0', '#d58fd0'][c.group - 13];
}
