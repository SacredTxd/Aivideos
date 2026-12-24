// Focusing (accommodation) and the pupil reflex. Pure: no three.js, so the unit tests can work it.
//
// Optics: the usual simple model eye. The cornea is one curved surface of 43 dioptres, the lens is thin and 5.7 mm behind
// it, the retina is 24 mm behind the cornea, and everything inside has the refractive index 1.336. For an object
// d dioptres away (d = 1 / distance in metres: 0 for something very far, 4 for 25 cm) the lens then needs 20.4 D
// when d = 0 and 26.2 D when d = 4. The rays are worked with the same figures, but the part that depends on the
// distance is drawn EXAGGERATION times as large: in a real eye the difference is too small to see.
// All lengths of the eye are in mm from its centre: x to the back, y up. The light comes from the left.
import { PUPIL } from '../../data/body/body-eye';

export const EYE = { cornea: -13.1, corneaRadius: 7.8, lens: -7.4, iris: -9.6, node: -6.1, retina: 10.9, shell: 12, index: 1.336 } as const;
export const CORNEA_POWER = 43;
const GAP = EYE.lens - EYE.cornea;
const DEPTH = EYE.retina - EYE.lens;
/** what the light must have behind the lens to meet at the retina */
const NEEDED = (1000 * EYE.index) / DEPTH;

/** the vergence of the light when it reaches the lens, in dioptres, for a vergence `v` just behind the cornea */
const atLens = (v: number): number => v / (1 - ((GAP / EYE.index) * v) / 1000);

/** the power the lens must have to focus an object `d` dioptres away */
export const lensPower = (d: number): number => NEEDED - atLens(CORNEA_POWER - d);

/** full squeeze focuses at 20 cm: 5 dioptres nearer than the relaxed eye */
export const RANGE = 5;
/** the nearest place of the book: 25 cm */
export const NEAR = 4;
/** an image counts as sharp when the focus is right within this many dioptres */
export const SHARP = 0.45;
export const EXAGGERATION = 4.75;

export type Point = [x: number, y: number];

/** the pupil that a light level from 0 (dim) to 1 (bright) leads to, in mm across */
export const pupilFor = (light: number): number => PUPIL.dim + (PUPIL.bright - PUPIL.dim) * light;

export type Task = 'far' | 'near' | 'squeeze' | 'bright' | 'dim' | 'done';
const TASKS: Task[] = ['far', 'near', 'squeeze', 'bright', 'dim', 'done'];

export class EyeModel {
  /** how far the ciliary muscles are contracted, 0 to 1 */
  squeeze = 0.6;
  /** the book: 0 lies at the far end and the eye looks at the tree, up to 4 (dioptres) for 25 cm */
  book = 0;
  /** the lamp, 0 to 1 */
  light = 0.5;
  /** the pupil, in mm across */
  pupil = pupilFor(0.5);
  private step = 0;

  get task(): Task {
    return TASKS[this.step];
  }
  get finished(): number {
    return this.step;
  }
  get solved(): boolean {
    return this.task === 'done';
  }
  get looksAt(): 'tree' | 'book' {
    return this.book < 0.2 ? 'tree' : 'book';
  }
  /** how far the object is, in dioptres: the tree counts as very far */
  get object(): number {
    return this.looksAt === 'tree' ? 0 : this.book;
  }
  /** the distance the lens is set for, in dioptres */
  get setFor(): number {
    return this.squeeze * RANGE;
  }
  /** how many dioptres the lens is too weak (or, below 0, too strong) */
  get defocus(): number {
    return this.object - this.setFor;
  }
  get sharp(): boolean {
    return Math.abs(this.defocus) <= SHARP;
  }
  /** how blurred the image is: the size of the patch a point becomes, compared with 1 for 1 dioptre and a 5 mm pupil */
  get blur(): number {
    return (Math.max(0, Math.abs(this.defocus) - SHARP * 0.6) * this.pupil) / 5;
  }
  /** how much light reaches the retina, compared with a lamp half way up and a pupil it is used to */
  get brightness(): number {
    return 16 ** (2 * this.light - 1) * (this.pupil / pupilFor(0.5)) ** 2;
  }

  update(dt: number): void {
    // the pupil closes in well under a second and opens again more slowly
    const to = pupilFor(this.light);
    this.pupil += (to - this.pupil) * (1 - Math.exp(-dt * (to < this.pupil ? 5 : 1.6)));
    switch (this.task) {
      case 'far':
        if (this.looksAt === 'tree' && this.sharp) this.step++;
        break;
      case 'near':
        if (this.book >= NEAR - 0.05) this.step++;
        break;
      case 'squeeze':
        if (this.book >= NEAR - 0.05 && this.sharp) this.step++;
        break;
      case 'bright':
        if (this.pupil <= 3) this.step++;
        break;
      case 'dim':
        if (this.pupil >= 7) this.step++;
        break;
    }
  }
}

/**
 * One ray from a point of the object, as the four points where it starts, meets the cornea, passes the lens and meets
 * the retina. `offset` is how far from the middle ray of its bundle it meets the cornea, in mm. The middle ray
 * goes straight through the node of the eye, about 7 mm behind the cornea.
 */
export function ray(from: Point, offset: number, object: number, setFor: number): Point[] {
  const slope = from[1] / (EYE.node - from[0]);
  const middle = (x: number): number => slope * (EYE.node - x);
  const yc = middle(EYE.cornea) + offset;
  const cornea: Point = [EYE.cornea + (yc * yc) / (2 * EYE.corneaRadius), yc];
  // the distance from the middle ray, on its way through the eye
  const v = CORNEA_POWER - EXAGGERATION * object;
  const inLens = offset * (1 - ((GAP / EYE.index) * v) / 1000);
  const lens: Point = [EYE.lens, middle(EYE.lens) + inLens];
  // the lens brings the bundle together at the retina when it is set right, and behind or in front of it when not
  const wrong = lensPower(object) - lensPower(setFor);
  const gather = Math.max(10, NEEDED - EXAGGERATION * wrong);
  const back = Math.sqrt(EYE.retina ** 2 - middle(EYE.retina) ** 2);
  const focus = ((back - EYE.lens) * NEEDED) / gather;
  const y = middle(back) + inLens * (1 - (back - EYE.lens) / focus);
  return [from, cornea, lens, [Math.sqrt(EYE.retina ** 2 - y * y), y]];
}

/** the widest a bundle from a point of the object can be and still pass the pupil, as an offset at the cornea */
export function widest(from: Point, pupil: number): number {
  const middle = Math.abs((from[1] / (EYE.node - from[0])) * (EYE.node - EYE.iris));
  return Math.max(0.2, pupil / 2 - middle);
}
