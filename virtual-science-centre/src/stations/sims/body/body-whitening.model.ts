// The whitening station as numbers. A natural tooth and, beside it, a porcelain crown. Their colours are given on a scale of
// 16 steps, 1 the lightest and 16 the darkest, like the fans of sample teeth that dentists hold beside a tooth.
//
// What makes the natural tooth look yellow, in this model:
// - a film of coloured substances from tea on the surface of the enamel;
// - coloured molecules that have got into the enamel and the dentine;
// - age: the enamel wears thinner and more of the yellow dentine shows through.
// What the ways do: polishing rubs the film off and leaves the inside alone. Peroxide gets into the tooth and oxidises
// the coloured molecules, so that they are no longer coloured. It cannot change porcelain. A veneer or a new crown
// covers what is there. The steps on the scale are model values, chosen to show which way does what.

export const SHADE = { best: 2, film: 5, inside: 4, age: 3, crown: 9, porcelain: 2 } as const;
export const YEARS = 40;
/** strokes of the polishing paste to rub the film off, and nights with the gel */
export const STROKES = 3;
export const NIGHTS = 14;

export type Way = 'polish' | 'gel' | 'cover';

export class WhiteningModel {
  /** 0 to 1 */
  film = 0;
  years = 0;
  /** coloured molecules left inside, 0 to 1; they come with the tea and the years */
  inside = 0;
  /** what the peroxide has done to the yellow of the dentine, 0 to 1 */
  bleached = 0;
  covered = false;
  strokes = 0;
  nights = 0;
  /** the gel is on, and works night after night */
  gelOn = false;
  teas = 0;
  /** why the last try changed little or nothing */
  nudge = '';
  tried: Record<Way, boolean> = { polish: false, gel: false, cover: false };

  /** the colour of the natural tooth and of the crown beside it, on the scale of 16 */
  get shade(): number {
    const age = (this.years / YEARS) * SHADE.age * (1 - 0.8 * this.bleached);
    return SHADE.best + this.film * SHADE.film + this.inside * SHADE.inside * (1 - this.bleached) + age;
  }
  get crown(): number {
    // the film settles on porcelain too
    return (this.covered ? SHADE.porcelain : SHADE.crown) + this.film * 2;
  }
  get yellow(): boolean {
    return this.teas > 0 && this.years >= YEARS;
  }
  get stage(): 'tea' | 'age' | 'ways' | 'done' {
    if (!this.teas) return 'tea';
    if (this.years < YEARS) return 'age';
    return this.solved ? 'done' : 'ways';
  }
  get solved(): boolean {
    return this.yellow && this.film < 0.05 && this.bleached > 0.95 && this.covered;
  }

  tea(): boolean {
    if (this.stage !== 'tea') return false;
    this.teas += 1;
    this.film = 1;
    return true;
  }
  /** turn the clock on by some years */
  age(by: number): void {
    if (this.stage !== 'age') return;
    this.years = Math.min(YEARS, Math.max(this.years, this.years + by));
    this.inside = this.years / YEARS;
  }
  can(way: Way): boolean {
    if (this.stage !== 'ways' || this.gelOn) return false;
    return way !== 'cover' || !this.covered;
  }
  use(way: Way): void {
    if (!this.can(way)) return;
    this.tried[way] = true;
    this.nudge = '';
    if (way === 'polish') {
      this.strokes += 1;
      if (this.film < 0.01) this.nudge = 'The paste rubs only on the surface, and that is clean now. The rest of the colour is inside the tooth.';
      this.film = Math.max(0, this.film - 1 / STROKES);
      if (this.film < 0.01) this.film = 0;
    } else if (way === 'gel') {
      if (this.bleached > 0.95) {
        this.nudge = 'The natural tooth is bleached already, and the gel cannot change the porcelain of the crown.';
        return;
      }
      this.gelOn = true;
    } else this.covered = true;
  }
  update(dt: number): void {
    if (!this.gelOn) return;
    this.nights = Math.min(NIGHTS, this.nights + dt * 5);
    this.bleached = this.nights / NIGHTS;
    if (this.nights >= NIGHTS) {
      this.gelOn = false;
      this.nudge = '';
    }
  }
}
