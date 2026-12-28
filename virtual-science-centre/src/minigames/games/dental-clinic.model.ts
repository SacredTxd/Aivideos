// The dental clinic without its pictures: the steps of a job, the points, the clinic hours and its patients, the
// questions, and the X-ray pictures with what there is to find on them. `seed` gives the same clinic again.
import { rng } from '../../core/math';
import { CAP, JOB_IDS, JOBS, PATIENTS, QUESTIONS, SHADES, wrongTool, type Job, type JobId, type Patient, type Question, type Step, type TrayId } from './dental-clinic.text';

/** seconds that the clinic is open. The clock stands still while a question is on the screen */
export const HOURS = 300;
export const POINTS = {
  /** for a right answer */
  answer: 20,
  /** taken off, for a tool that does not fit and for a slip */
  tool: 5,
  slip: 3,
  hand: 5,
  read: 10,
  /** a drill that went through to the pulp, and a stump that was ground too thin */
  pulp: 40,
  weak: 20,
  /** part of a job's points that is never lost once the job is done */
  least: 0.4,
} as const;
/** no honest clinic can score more: see the test, which works it out from the shortest times */
export const MOST = 3000;
/** X-ray pictures in a practice, and for one patient in the clinic */
export const FILMS = { practice: 3, clinic: 2 } as const;
/** seconds: the patient's hand goes up, and the tool must be off the tooth within the first of these for the second */
export const RAISED = { within: 1.6, still: 0.7 } as const;

export function shuffled<T>(list: readonly T[], r: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
}

/** One job on one patient. */
export class Work {
  readonly job: Job;
  readonly steps: Step[];
  at = 0;
  /** points taken off so far */
  lost = 0;
  /** wrong tools and slips, for the card at the end */
  wrong = 0;
  slips = 0;
  /** when the patient's hand goes up: so far through the long step, 0 to 1; 2 for not at all */
  readonly handAt: number;

  constructor(id: JobId, films: number, r: () => number) {
    this.job = JOBS[id];
    this.steps = id === 'check' ? Array.from({ length: films }, () => this.job.steps).flat() : [...this.job.steps];
    this.handAt = id === 'scale' || id === 'fill' || id === 'crown' ? 0.3 + 0.35 * r() : 2;
  }
  get step(): Step {
    return this.steps[Math.min(this.at, this.steps.length - 1)];
  }
  get done(): boolean {
    return this.at >= this.steps.length;
  }
  /** Null if this tool is right for the step; what is wrong with it if not. */
  try(tool: TrayId): string | null {
    if (this.done || tool === this.step.tool) return null;
    // the samples of colour are all there to be held against the teeth
    if (this.step.id === 'shade' && (SHADES as readonly TrayId[]).includes(tool)) return null;
    this.lost += POINTS.tool;
    this.wrong++;
    return wrongTool(this.step, tool);
  }
  slip(points: number = POINTS.slip): void {
    this.lost += points;
    this.slips++;
  }
  next(): void {
    this.at++;
  }
  /** which sample has the colour of this patient's teeth */
  colour(n: number): void {
    this.steps.forEach((s, i) => {
      if (s.id === 'shade') this.steps[i] = { ...s, tool: SHADES[n] };
    });
  }
  /** The drill went through to the pulp: that costs a lot, and the opening has to be covered before anything else. */
  opened(): void {
    this.slip(POINTS.pulp);
    this.steps.splice(this.at + 1, 0, CAP);
  }
  get points(): number {
    return Math.max(Math.round(this.job.points * POINTS.least), this.job.points - this.lost);
  }
  /** how much of the job is done, 0 to 1, with `k` of the present step */
  part(k: number): number {
    return Math.min(1, (this.at + Math.min(1, k)) / this.steps.length);
  }
}

export interface Asked {
  ask: string;
  options: string[];
  right: number;
  why: string;
}
export function asked(q: Question, r: () => number): Asked {
  const options = shuffled(q.options, r);
  return { ask: q.ask, options, right: options.indexOf(q.options[0]), why: q.why };
}

/** Deals out patients and questions, none of them twice until all have had their turn. */
export class Desk {
  private readonly r: () => number;
  private kinds: JobId[] = [];
  private readonly waiting = new Map<JobId, Patient[]>();
  private readonly pile = new Map<JobId, Question[]>();
  constructor(seed: number) {
    this.r = rng(seed);
  }
  /** a number for the shape of this patient's teeth */
  seed(): number {
    return Math.floor(this.r() * 1e6);
  }
  get chance(): () => number {
    return this.r;
  }
  patient(job?: JobId): Patient {
    if (!job) {
      // the day starts with tartar; then every six patients bring one of each job
      if (!this.kinds.length) this.kinds = this.waiting.size ? shuffled(JOB_IDS, this.r) : ['scale', ...shuffled(JOB_IDS.filter((id) => id !== 'scale'), this.r)];
      job = this.kinds.shift()!;
    }
    let row = this.waiting.get(job);
    if (!row?.length) this.waiting.set(job, (row = shuffled(PATIENTS.filter((p) => p.job === job), this.r)));
    return row.pop()!;
  }
  question(job: JobId): Asked {
    let row = this.pile.get(job);
    if (!row?.length) this.pile.set(job, (row = shuffled(QUESTIONS.filter((q) => q.job === job || q.job === 'any'), this.r).sort((a, b) => Number(a.job !== 'any') - Number(b.job !== 'any'))));
    return asked(row.pop()!, this.r);
  }
}

/** The clinic hours: the clock, the patients and the score. */
export class Day {
  left = HOURS;
  score = 0;
  /** patients who went home with the job done */
  treated = 0;
  /** the patient in the chair, counting from 1 */
  number = 1;
  run(dt: number): void {
    this.left = Math.max(0, this.left - dt);
  }
  get shut(): boolean {
    return this.left <= 0;
  }
  finish(w: Work): number {
    this.score += w.points;
    this.treated++;
    return w.points;
  }
  answer(right: boolean): void {
    if (right) this.score += POINTS.answer;
  }
}

/* ------------------------------------------------------------------------------------------ X-ray pictures */

/** A thing on the picture: a circle in the picture's own measure, x from −1 to 1 and y from −0.62 to 0.62, up. */
export interface Mark {
  kind: 'decay' | 'pulp' | 'metal';
  x: number;
  y: number;
  r: number;
  /** the tooth it is in */
  tooth: number;
}
export interface FilmTooth {
  /** middle of the crown, half its width, and 1 for a lower tooth, −1 for an upper one */
  x: number;
  a: number;
  up: 1 | -1;
  molar: boolean;
}
/** a picture of the back teeth on one side while the patient bites: crowns above and below */
export const FILM_TEETH: FilmTooth[] = ([1, -1] as const).flatMap((up) => {
  const shift = up === 1 ? 0 : 0.09;
  return ([[-0.8, 0.155, false], [-0.47, 0.16, false], [-0.045, 0.245, true], [0.47, 0.25, true]] as const).map(([x, a, molar]) => ({ x: x + shift, a, up, molar }));
});
/** height of the biting line, of the widest part of a crown and of its neck, from the middle of the picture */
export const FILM = { bite: 0.035, wide: 0.15, neck: 0.34, high: 0.62 } as const;

export interface Film {
  marks: Mark[];
  /** the decay, or null on a picture without any */
  decay: Mark | null;
  seed: number;
}

export function filmOf(seed: number, clear: boolean): Film {
  const r = rng(seed);
  const marks: Mark[] = FILM_TEETH.map((t, i) => ({ kind: 'pulp', x: t.x, y: -t.up * (FILM.neck - 0.045), r: t.a * 0.42, tooth: i }));
  const order = shuffled(FILM_TEETH.map((_, i) => i), r);
  const metal = order[0];
  marks.push({ kind: 'metal', x: FILM_TEETH[metal].x, y: -FILM_TEETH[metal].up * (FILM.bite + 0.05), r: FILM_TEETH[metal].a * 0.55, tooth: metal });
  let decay: Mark | null = null;
  if (!clear) {
    // between two teeth, where they touch, or under the grooves of a molar
    const t = FILM_TEETH.map((_, i) => i).filter((i) => i !== metal);
    const pick = shuffled(t, r)[0];
    const o = FILM_TEETH[pick];
    const top = o.molar && r() < 0.4;
    // the sides that have a neighbour on the picture
    const side = o.x > 0.4 ? -1 : o.x < -0.6 ? 1 : r() < 0.5 ? -1 : 1;
    decay = top
      ? { kind: 'decay', x: o.x, y: -o.up * (FILM.bite + 0.085), r: 0.066, tooth: pick }
      : { kind: 'decay', x: o.x + side * o.a * 0.8, y: -o.up * (FILM.wide + 0.012), r: 0.056, tooth: pick };
    marks.push(decay);
  }
  return { marks, decay, seed };
}

/** What a tap at (x, y) on the picture is on. A finger is allowed to miss by a little. */
export function readFilm(f: Film, x: number, y: number, room = 0.035): 'decay' | 'pulp' | 'metal' | 'sound' | 'nothing' {
  if (f.decay && Math.hypot(x - f.decay.x, y - f.decay.y) < f.decay.r + room) return 'decay';
  for (const m of f.marks) if (m.kind !== 'decay' && Math.hypot(x - m.x, y - m.y) < m.r + 0.01) return m.kind;
  const on = FILM_TEETH.some((t) => Math.abs(x - t.x) < t.a && -t.up * y > FILM.bite && -t.up * y < FILM.neck);
  return on ? 'sound' : 'nothing';
}

/** the places on a picture that are worth a look, in reading order: for the keys, which move a ring from one to the next */
export function places(f: Film): [number, number][] {
  const out: [number, number][] = [];
  const add = (x: number, y: number): void => {
    if (Math.abs(x) < 0.97 && !out.some(([a, b]) => Math.hypot(a - x, b - y) < 0.085)) out.push([x, y]);
  };
  // the decay first, so that a place near it stands for it
  if (f.decay) add(f.decay.x, f.decay.y);
  for (const t of FILM_TEETH) {
    for (const side of [-1, 1]) add(t.x + side * t.a * 0.8, -t.up * (FILM.wide + 0.012));
    if (t.molar) add(t.x, -t.up * (FILM.bite + 0.085));
  }
  return out.sort((a, b) => Math.sign(b[1]) - Math.sign(a[1]) || a[0] - b[0]);
}
