// The alkali metals: a model of the three tests, the shell diagrams and the prediction. Pure, no 3D, so the
// unit tests can check every structure and message the station shows.
//
// What is simplified, and said to be so:
//   - electrons fill the shells from the inside outwards, at most 2, 8, 8 and then 2 (true of the first 20
//     elements, which is as far as the station goes);
//   - how long each piece of metal lasts is for show: only the order (potassium fastest, lithium slowest) is meant;
//   - the indicator is drawn turning from green through blue to violet as the hydroxide forms.
import { METALS, PREDICTIONS, SHELL_MAX } from '../../data/chem/chem-periodic-floor';

/** The electronic structure of an atom with this many protons (and so electrons), for the first 20 elements. */
export function structureOf(protons: number): number[] {
  const shells: number[] = [];
  let left = protons;
  for (const max of SHELL_MAX) {
    if (left <= 0) break;
    shells.push(Math.min(max, left));
    left -= max;
  }
  return shells;
}

/** The number of valence (outer shell) electrons. */
export const valence = (shells: readonly number[]): number => shells[shells.length - 1] ?? 0;
/** A structure as it is written: 2.8.1 */
export const written = (shells: readonly number[]): string => shells.join('.');

const ORDINAL = ['first', 'second', 'third', 'fourth'];
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
const cap = (word: string): string => word[0].toUpperCase() + word.slice(1);

export type Phase = 'test' | 'shells' | 'predict' | 'done';

export class GroupModel {
  /** which of lithium, sodium and potassium have been tested in water */
  tested = [false, false, false];
  /** the metal in the water now, or -1 */
  reacting = -1;
  /** how far each reaction has gone, 0 to 1: also how far the indicator has turned */
  progress = [0, 0, 0];
  /** electrons placed so far on each atom's shells */
  built: number[][] = [[], [], []];
  predicted = false;
  message = '';
  /** counts refusals, for the sound of each */
  refused = 0;

  get phase(): Phase {
    if (this.tested.includes(false)) return 'test';
    if (this.atom >= 0) return 'shells';
    return this.predicted ? 'done' : 'predict';
  }

  /** The atom being built: the first whose electrons are not all placed, or -1. */
  get atom(): number {
    return METALS.findIndex((m, i) => sum(this.built[i]) < m.protons);
  }

  get solved(): boolean {
    return this.phase === 'done';
  }

  canDrop(i: number): boolean {
    return this.reacting < 0 && !this.tested[i];
  }

  /** Drop a piece of metal `i` into its trough. */
  drop(i: number): boolean {
    if (!this.canDrop(i)) return false;
    this.reacting = i;
    this.progress[i] = 0;
    this.message = `${cap(METALS[i].name)} is in the water. Watch the metal and the indicator.`;
    return true;
  }

  update(dt: number): void {
    const i = this.reacting;
    if (i < 0) return;
    this.progress[i] = Math.min(1, this.progress[i] + dt / METALS[i].seconds);
    if (this.progress[i] < 1) return;
    this.reacting = -1;
    this.tested[i] = true;
    this.message = `${cap(METALS[i].name)} ${METALS[i].seen}. The indicator turned violet: the solution is alkaline.`;
    if (!this.tested.includes(false)) this.message += ' All three react in the same way, more violently going down Group 1. Now build their electronic structures.';
  }

  /** Put `n` electrons on the atom being built: they go to its innermost shell that is not yet full. */
  place(n: number): boolean {
    const i = this.atom;
    if (this.phase !== 'shells' || i < 0) return false;
    const metal = METALS[i];
    const shells = this.built[i];
    let k = shells.findIndex((count, j) => count < SHELL_MAX[j]);
    if (k < 0) k = shells.length;
    const have = shells[k] ?? 0;
    const total = sum(shells);
    // (the fourth shell is never said to be full: for potassium the count of electrons, below, is what stops it.
    //  Eight in the third shell is the rule for the first 20 elements only, and the message says so.)
    if (k < 3 && have + n > SHELL_MAX[k]) {
      this.message = `${k === 2 ? 'For the first 20 elements, the' : 'The'} ${ORDINAL[k]} shell holds at most ${SHELL_MAX[k]} electrons${have ? `, and it has ${have} already` : ''}.`;
      this.refused++;
      return false;
    }
    if (total + n > metal.protons) {
      const left = metal.protons - total;
      this.message = `${cap(metal.name)} has ${metal.protons} electrons, one for each proton, so only ${left} ${left === 1 ? 'is' : 'are'} left to place.`;
      this.refused++;
      return false;
    }
    shells[k] = have + n;
    const left = metal.protons - total - n;
    if (left > 0) this.message = `${cap(metal.name)}: ${written(shells)} so far, ${left} more to place.`;
    else {
      this.message = `${cap(metal.name)} is ${written(shells)}: ${valence(shells)} valence electron.`;
      if (this.atom < 0) this.message += ' All three have one valence electron, so they react alike. Now predict rubidium, the next metal down the group.';
    }
    return true;
  }

  /** Choose a prediction for rubidium. */
  predict(choice: number): boolean {
    if (this.phase !== 'predict') return false;
    if (choice === PREDICTIONS.answer) {
      this.predicted = true;
      this.message = 'Yes. Rubidium is in Group 1, so it has one valence electron like the others, and it is lower down the group, so it reacts more violently than potassium.';
      return true;
    }
    this.refused++;
    this.message =
      choice === 1
        ? 'Look at your three tests again: the reaction became more violent from lithium to sodium to potassium, going down the group.'
        : 'Rubidium is in Group 1, like the other three, so it has the same number of valence electrons as they do: one.';
    return false;
  }
}
