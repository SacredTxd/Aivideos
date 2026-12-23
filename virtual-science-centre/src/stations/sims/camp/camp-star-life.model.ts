// The life of a star with no drawing in it. How much gas is gathered decides everything that follows.
//
// Lifetimes: a star like the Sun fuses hydrogen for about 10 billion years (the Sun is 4.6 billion years old), one of
// 20 times its mass for about 10 million years, one of 40 times its mass for about 5 million. A cloud is about 10 K
// cold. Fusion of hydrogen starts at about 10 million °C. Which stars end as black holes is not settled: the line is
// thought to lie somewhere above 20 to 25 solar masses, so 20 Suns ends here as a neutron star and 40 as a black hole.
// The sizes on the exhibit are not to scale.
import { clamp, lerp, smooth } from '../../../core/math';

/** how much gas can be gathered, in masses of the Sun */
export const MASSES = [1, 20, 40] as const;
export type Mass = (typeof MASSES)[number];
/** years of fusing hydrogen */
export const LIFETIME: Record<Mass, number> = { 1: 10e9, 20: 10e6, 40: 5e6 };
export const SUN_AGE = 4.6e9;

/** half the opening of the paddles in metres: closed, at rest, and at the mark of each mass */
export const CLOSED = 0.2;
export const REST = 0.34;
export const MARK: Record<Mass, number> = { 1: 0.58, 20: 0.84, 40: 1.08 };

/** temperature of a cold cloud and the one at which hydrogen starts to fuse, in kelvins (the same in °C, to the figures shown) */
export const COLD = 10;
export const IGNITION = 1e7;
/** the temperature in the middle, in °C, for a cloud squeezed by a part 0 to 1. A model: each step inwards multiplies it by the same number. */
export const heat = (squeezed: number): number => COLD * Math.pow(IGNITION / COLD, clamp(squeezed, 0, 1)) - 273;

/** turns of the life wheel: hydrogen fuses for the first two, then the star swells, sheds or blows off its outer layers, and what is left stays */
export const TURNS = { steady: 2, giant: 3, shell: 4 } as const;

export type StageId = 'steady' | 'giant' | 'supergiant' | 'nebula' | 'supernova' | 'white-dwarf' | 'neutron-star' | 'black-hole';
export const STAGE: Record<StageId, string> = {
  steady: 'Fusing hydrogen into helium',
  giant: 'Red giant',
  supergiant: 'Red supergiant',
  nebula: 'Planetary nebula',
  supernova: 'Supernova',
  'white-dwarf': 'White dwarf',
  'neutron-star': 'Neutron star',
  'black-hole': 'Black hole',
};
export function stageAt(mass: Mass, turns: number): StageId {
  if (turns < TURNS.steady) return 'steady';
  if (turns < TURNS.giant + 0.01) return mass === 1 ? 'giant' : 'supergiant';
  if (turns < TURNS.shell) return mass === 1 ? 'nebula' : 'supernova';
  return mass === 1 ? 'white-dwarf' : mass === 20 ? 'neutron-star' : 'black-hole';
}
/** the age while hydrogen fuses, in years */
export const ageAt = (mass: Mass, turns: number): number => (Math.min(turns, TURNS.steady) / TURNS.steady) * LIFETIME[mass];

/** what the exhibit shows: radius of the ball in metres, its colour, and how far the shell of gas has flown (0 to 1) */
export interface Look {
  radius: number;
  colour: [number, number, number];
  shell: number;
}
const YELLOW: Look['colour'] = [1, 0.78, 0.4];
const BLUE: Look['colour'] = [0.42, 0.62, 1];
const RED: Look['colour'] = [0.92, 0.2, 0.055];
const WHITE: Look['colour'] = [0.9, 0.95, 1];
const mix = (a: Look['colour'], b: Look['colour'], k: number): Look['colour'] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export function lookAt(mass: Mass, turns: number): Look {
  const young = mass === 1 ? YELLOW : BLUE;
  const start = mass === 1 ? 0.15 : mass === 20 ? 0.24 : 0.29;
  const swollen = mass === 1 ? 0.42 : 0.56;
  const left = mass === 1 ? 0.045 : mass === 20 ? 0.03 : 0.075;
  const grow = smooth(TURNS.steady - 0.1, TURNS.steady + 0.6, turns);
  if (turns < TURNS.giant) return { radius: lerp(start * (1 + 0.12 * Math.min(1, turns / TURNS.steady)), swollen, grow), colour: mix(young, RED, grow), shell: 0 };
  const gone = smooth(TURNS.giant, TURNS.giant + (mass === 1 ? 0.45 : 0.12), turns);
  return { radius: lerp(swollen, left, gone), colour: mix(RED, mass === 40 ? [0, 0, 0] : WHITE, gone), shell: clamp((turns - TURNS.giant) / (TURNS.shell - TURNS.giant), 0, 1) };
}

export type Phase = 'gather' | 'squeeze' | 'life' | 'over';

export class StarLifeModel {
  phase: Phase = 'gather';
  /** half the opening of the paddles, in metres */
  open = REST;
  mass: Mass | null = null;
  turns = 0;
  /** the masses whose lives have been followed to the end */
  readonly lived = new Set<Mass>();

  /** how far the gas has been squeezed, 0 to 1 */
  get squeezed(): number {
    return this.mass === null || this.phase !== 'squeeze' ? (this.phase === 'gather' ? 0 : 1) : clamp((MARK[this.mass] - this.open) / (MARK[this.mass] - CLOSED), 0, 1);
  }
  get temperature(): number {
    return heat(this.squeezed);
  }
  /** Start again with a new cloud. */
  fresh(): void {
    this.phase = 'gather';
    this.open = REST;
    this.mass = null;
    this.turns = 0;
  }
  /** Move the paddles. Apart, they take in more of the cloud. Together, they squeeze what was taken in. True when the star lights up. */
  move(open: number): boolean {
    if (this.phase === 'gather') this.open = clamp(open, CLOSED, MARK[40]);
    else if (this.phase === 'squeeze') {
      this.open = clamp(open, CLOSED, MARK[this.mass!]);
      if (this.squeezed >= 1 - 1e-6) {
        this.phase = 'life';
        return true;
      }
    }
    return false;
  }
  /** Let go of the paddles while gathering: they hold the gas of the mark they are nearest to. */
  hold(): Mass | null {
    if (this.phase !== 'gather' || this.open < (REST + MARK[1]) / 2) return null;
    let best: Mass = 1;
    for (const m of MASSES) if (Math.abs(MARK[m] - this.open) < Math.abs(MARK[best] - this.open)) best = m;
    this.mass = best;
    this.open = MARK[best];
    this.phase = 'squeeze';
    return best;
  }
  /** Turn the life wheel on. Time does not run back. */
  live(turns: number): void {
    if (this.phase !== 'life' || turns <= 0) return;
    this.turns = Math.min(TURNS.shell, this.turns + turns);
    if (this.turns >= TURNS.shell - 1e-9) {
      this.turns = TURNS.shell;
      this.phase = 'over';
      this.lived.add(this.mass!);
    }
  }
  get stage(): StageId | null {
    return this.mass !== null && (this.phase === 'life' || this.phase === 'over') ? stageAt(this.mass, this.turns) : null;
  }
  /** a star like the Sun and a massive one, both to the end */
  get solved(): boolean {
    return this.lived.has(1) && (this.lived.has(20) || this.lived.has(40));
  }
}

/** how fast a star uses its fuel, compared with the Sun: its mass over its lifetime */
export const burn = (mass: Mass): number => (mass / LIFETIME[mass]) * LIFETIME[1];
