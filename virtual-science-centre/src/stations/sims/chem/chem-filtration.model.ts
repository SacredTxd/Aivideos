// Filtration, washing and evaporation: what is where, how fast the mixture is poured, how high it stands in the
// filter paper, and what is left at the end. No three.js here: chem-filtration.ts reads the hands and moves the
// exhibit.
//
// MODEL: the filter paper is a circle 11 cm across. Folded in half twice and opened it makes a cone whose slant
// side is the radius of the circle and whose rim is half as wide as the circle, so what it holds is worked from
// its size. Liquid passes through faster the higher it stands in the paper. The speed is a model value, and
// everything runs many times faster than on a real bench.
import { FILTRATION as F } from '../../data/chem/chem-filtration';

export type Part = 'funnel' | 'paper' | 'flask' | 'rod' | 'beaker' | 'wash';
export type Place = 'ring' | 'base' | 'dish';
export type Label = 'residue' | 'filtrate';
export type Step = 'fold' | 'set-up' | 'pour' | 'spilled' | 'drain' | 'wash' | 'label' | 'dish' | 'heat' | 'boil' | 'done';

/** the cone a folded filter paper makes, in cm */
export const CONE = (() => {
  const slant = F.paper / 2;
  const r = slant / 2;
  return { slant, r, height: Math.sqrt(slant * slant - r * r) };
})();
/** what the cone holds up to the edge of the paper, in cm³ */
export const HOLDS = (Math.PI * CONE.r ** 2 * CONE.height) / 3;
/** grams of salt in each cm³ of the solution */
export const STRENGTH = F.salt / F.solution;
/** grams of salt in the solution that clings to the wet sand until it is washed */
export const CLINGS = F.held * STRENGTH;
/** the volume of water at which the boiling solution is just saturated, in cm³ */
export const SATURATED = (F.salt / F.solubility) * 100;

/** How far the beaker has to be tilted before liquid reaches its lip, in degrees: further the emptier it is. */
export const lipAngle = (left: number): number => F.tilt.full + (F.tilt.empty - F.tilt.full) * (1 - Math.min(1, Math.max(0, left / F.solution)));
/** how fast it pours at a tilt, in cm³/s */
export const pourRate = (tilt: number, left: number): number => (left <= 0 ? 0 : Math.min(F.tilt.most, Math.max(0, (tilt - lipAngle(left)) * F.tilt.rate)));
/** how high the liquid stands in the paper, as a share of the height of its edge */
export const levelIn = (volume: number): number => Math.cbrt(Math.max(0, volume) / HOLDS);

const one = (n: number): string => n.toFixed(1);

export class FiltrationModel {
  folds = 0;
  readonly set = { funnel: false, paper: false, flask: false, rod: false };
  /** degrees the beaker is tilted while it is at the funnel */
  tilt = 0;
  /** cm³ of the mixture's solution still in the beaker, and standing in the paper */
  left: number = F.solution;
  inPaper = 0;
  /** cm³ that have come through */
  filtrate = 0;
  spilled = false;
  /** times it has gone over the edge */
  spills = 0;
  washed = false;
  readonly labels: Record<Label, boolean> = { residue: false, filtrate: false };
  /** cm³ of water in the evaporating dish, or null before the filtrate is poured into it */
  dish: number | null = null;
  lit = false;
  dry = false;
  private clung = 0;

  /** share of the sand that is on the paper */
  get sand(): number {
    return 1 - this.left / F.solution;
  }
  /** how high the liquid stands, as a share of the height of the paper's edge */
  get level(): number {
    return levelIn(this.inPaper);
  }
  /** cm from the liquid up to the edge of the paper */
  get gap(): number {
    return Math.max(0, (1 - this.level) * CONE.height);
  }
  get ready(): boolean {
    return this.set.funnel && this.set.paper && this.set.flask && this.set.rod;
  }
  get saturated(): boolean {
    return this.dish !== null && this.dish <= SATURATED;
  }
  /** share of the salt that has crystallised in the dish */
  get crystals(): number {
    if (this.dish === null || this.dish > SATURATED) return 0;
    return 1 - this.dish / SATURATED;
  }
  get solved(): boolean {
    return this.dry;
  }

  get step(): Step {
    if (this.dry) return 'done';
    if (this.lit) return 'boil';
    if (this.dish !== null) return 'heat';
    if (this.spilled) return 'spilled';
    if (!this.ready) return this.set.funnel && this.folds < 2 ? 'fold' : 'set-up';
    if (this.left > 0) return 'pour';
    if (this.inPaper > 0) return 'drain';
    if (!this.washed) return 'wash';
    if (!this.labels.residue || !this.labels.filtrate) return 'label';
    return 'dish';
  }

  /** Fold the paper once more. False when it is folded already. */
  fold(): boolean {
    if (this.folds >= 2 || this.set.paper) return false;
    this.folds++;
    return true;
  }

  /** The part to put in place next, or null when the set is complete. */
  get nextPart(): 'funnel' | 'paper' | 'flask' | 'rod' | null {
    return !this.set.funnel ? 'funnel' : !this.set.paper ? 'paper' : !this.set.flask ? 'flask' : !this.set.rod ? 'rod' : null;
  }

  /** Let go of a part at a place. Returns why it does not belong there, or null once it is in place. */
  put(part: Part, place: Place): string | null {
    const s = this.set;
    if (part === 'funnel') {
      if (place !== 'ring') return 'The funnel goes in the ring of the stand, where it is held over the flask.';
      s.funnel = true;
      return null;
    }
    if (part === 'paper') {
      if (place !== 'ring') return 'The paper goes in the funnel. It has to catch the sand before the liquid reaches the flask.';
      if (!s.funnel) return 'Put the funnel in the ring first. The paper sits inside it.';
      if (this.folds < 2) return 'A flat paper does not fit a funnel. Fold it in half, and in half again.';
      s.paper = true;
      return null;
    }
    if (part === 'flask') {
      if (this.step === 'dish' && place === 'dish') return null;
      if (place !== 'base') return place === 'dish' ? 'There is no filtrate to evaporate yet. The flask stands under the funnel to collect it.' : 'The flask stands on the base, under the stem of the funnel, to collect what comes through.';
      s.flask = true;
      return null;
    }
    if (part === 'rod') {
      if (place !== 'ring') return 'The glass rod leans in the funnel. The mixture runs down it without splashing.';
      if (!s.paper) return 'Put the folded paper in the funnel before the rod.';
      s.rod = true;
      return null;
    }
    if (part === 'beaker') return this.whyNoPour(place);
    // the wash bottle
    if (place !== 'ring') return 'The distilled water is for the sand on the filter paper. Hold the bottle over the funnel.';
    const why = this.whyNoWash();
    if (why) return why;
    this.inPaper += F.wash;
    this.washed = true;
    return null;
  }

  /** Why the mixture cannot be poured here now, or null if it can. */
  whyNoPour(place: Place = 'ring'): string | null {
    if (place !== 'ring') return 'Poured straight in, the sand would go with the liquid. It has to go through the filter paper.';
    if (!this.set.funnel) return 'Set up the funnel in its ring first.';
    if (!this.set.paper) return 'With no filter paper in the funnel, the sand would run straight through.';
    if (!this.set.flask) return 'Nothing stands under the funnel to collect the liquid.';
    if (!this.set.rod) return 'Lean the glass rod in the funnel first. The mixture runs down it without splashing.';
    if (this.spilled) return 'Sand has reached the flask. Pour the flask back and filter again.';
    if (this.left <= 0) return 'The beaker is empty.';
    return null;
  }

  whyNoWash(): string | null {
    if (this.spilled) return 'Sand has reached the flask. Filter the mixture again first.';
    if (this.left > 0) return 'Pour all of the mixture through first. Then wash what is left on the paper.';
    return this.washed ? 'The residue has been washed already.' : null;
  }

  setTilt(degrees: number): void {
    this.tilt = this.whyNoPour() ? 0 : Math.min(F.tilt.limit, Math.max(0, degrees));
  }

  /** One press of the button: to just short of pouring, then a little further each time. */
  tiltMore(): void {
    const brink = lipAngle(this.left);
    this.setTilt(this.tilt < brink - F.tilt.step ? brink + F.tilt.step / 2 : this.tilt + F.tilt.step);
  }

  /** After a spill: the flask goes back into the beaker, and a fresh paper into the funnel. */
  again(): boolean {
    if (!this.spilled) return false;
    this.spilled = false;
    this.left = F.solution;
    this.inPaper = this.filtrate = this.tilt = this.clung = 0;
    return true;
  }

  /** Hang a label on something. Returns why it is wrong, or null. */
  label(name: Label, on: 'paper' | 'flask'): string | null {
    if (name === 'residue' && on !== 'paper') return 'The liquid in the flask has passed through the paper. That makes it the filtrate.';
    if (name === 'filtrate' && on !== 'flask') return 'The sand stayed behind on the paper. What stays behind is the residue.';
    this.labels[name] = true;
    return null;
  }

  /** Pour the filtrate into the evaporating dish. */
  fillDish(): boolean {
    if (this.step !== 'dish') return false;
    this.dish = this.filtrate;
    this.filtrate = 0;
    return true;
  }

  /** Light the burner. Returns why not, or null. */
  light(): string | null {
    if (this.dry) return 'The salt is dry.';
    if (this.dish === null) return 'The dish is empty. Never heat an empty dish: it can crack.';
    this.lit = true;
    return null;
  }

  update(dt: number): void {
    // the beaker pours
    if (this.tilt > 0 && this.left > 0) {
      const v = Math.min(this.left, pourRate(this.tilt, this.left) * dt);
      this.left -= v;
      this.inPaper += v;
      if (this.left < 0.05) {
        this.inPaper += this.left;
        this.left = 0;
        this.tilt = 0;
      }
    }
    if (this.inPaper > HOLDS && !this.spilled) {
      // over the edge of the paper it runs down between the paper and the glass, sand and all
      this.spilled = true;
      this.spills++;
      this.tilt = 0;
    }
    // the liquid goes through, all but what clings to the wet sand
    if (this.inPaper > 0) {
      let v = Math.min(this.inPaper, F.through * Math.max(0.45, this.level) * dt * (this.spilled ? 4 : 1));
      this.inPaper -= v;
      if (this.inPaper < 0.02) this.inPaper = 0;
      const cling = Math.min(v, F.held - this.clung);
      if (!this.spilled && cling > 0) {
        this.clung += cling;
        v -= cling;
      }
      this.filtrate += v;
    }
    if (this.lit && this.dish !== null) {
      this.dish = Math.max(0, this.dish - F.boil * dt);
      if (this.dish <= 0) {
        this.lit = false;
        this.dry = true;
      }
    }
  }

  /** What the bench says about the paper, the flask and the task. */
  get levelText(): string {
    if (this.dish !== null) return 'washed sand';
    if (this.spilled) return 'it went over the edge';
    if (this.inPaper <= 0) return this.sand > 0 ? (this.washed ? 'clean, wet sand' : 'wet sand') : 'empty';
    return `${one(this.gap)} cm below the paper's edge`;
  }

  get flaskText(): string {
    if (this.dish !== null) {
      if (this.dry) return `dry: ${one(F.salt)} g of salt`;
      if (this.dish > SATURATED) return `${this.dish.toFixed(0)} cm³ of salt solution`;
      return `${this.dish.toFixed(0)} cm³, saturated: crystals are forming`;
    }
    if (this.filtrate <= 0) return 'nothing yet';
    return `${this.filtrate.toFixed(0)} cm³, ${this.spilled ? 'cloudy with sand' : 'clear'}`;
  }
}
