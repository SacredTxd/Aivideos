// Station content: the shape the build brief gives (section 4), checked with zod when the app starts and in the unit tests.
import { z } from 'zod';

export const CheckSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('mcq'),
    prompt: z.string().min(8),
    options: z.array(z.string().min(1)).min(3).max(5),
    answer: z.number().int().min(0),
    feedback: z.string().min(8),
  }),
  z.object({
    kind: z.literal('number'),
    prompt: z.string().min(8),
    answer: z.number(),
    tolerance: z.number().min(0),
    unit: z.string(),
    feedback: z.string().min(8),
  }),
]);

export const StationSchema = z
  .object({
    id: z.string().regex(/^[a-z]+(-[a-z0-9]+)+$/),
    hall: z.enum(['campus', 'plane', 'rocket', 'ocean', 'body', 'chem', 'light', 'power', 'fair', 'mangrove', 'tcm', 'main', 'gate', 'aqua', 'hotel', 'camp', 'dome', 'sky', 'beach']),
    /** the station's number in its hall, as in the build brief; sets the order in the passport */
    number: z.number().int().min(1),
    /** the why question */
    title: z.string().min(8).endsWith('?'),
    position: z.tuple([z.number(), z.number(), z.number()]),
    syllabus: z
      .array(
        z.object({
          subject: z.enum(['Physics', 'Chemistry', 'Biology', 'Mathematics']),
          /** the science syllabus and its topic: left out only for Mathematics, which is here as enrichment */
          code: z.enum(['K323', 'K324', 'K325']).optional(),
          topic: z.number().int().min(1).optional(),
          note: z.string().optional(),
        }).refine((x) => (x.subject === 'Mathematics' ? !x.code && !x.topic && !!x.note : !!x.code && !!x.topic), { message: 'a science entry names its syllabus and topic; a Mathematics entry has a note instead' }),
      )
      .min(1),
    enrichment: z.boolean().optional(),
    /** open only by day or only by night; open all the time if left out (src/game/clock.ts has the hours) */
    hours: z.enum(['day', 'night']).optional(),
    /** key of a simulation module in src/stations/sims */
    sim: z.string().min(1),
    /** one line telling the student what to do in the world */
    tryIt: z.string().min(8),
    /** 3 or 4 short paragraphs */
    explain: z.array(z.string().min(20)).min(3).max(4),
    /** up to three short paragraphs that go on past O-Level, under a heading of their own */
    further: z.array(z.string().min(20)).min(1).max(3).optional(),
    /** svg file in src/stations/diagrams */
    diagram: z.string().endsWith('.svg').optional(),
    checks: z.array(CheckSchema).min(1).max(2),
  })
  .refine((s) => s.checks.every((c) => c.kind !== 'mcq' || c.answer < c.options.length), { message: 'mcq answer index is outside the options' });

export type Check = z.infer<typeof CheckSchema>;
export type Station = z.infer<typeof StationSchema>;

/**
 * The numbers a typed answer can mean; none if it is no number. Thousands may be set apart by blanks ("12 000", as the
 * stations print them) or by commas ("12,000", as in Singapore); a single comma may also be a decimal mark ("0,4").
 */
export function readNumber(typed: string): number[] {
  const text = typed.trim().replace(/\u2212/g, '-').replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1');
  const ways = [text.replace(',', '.')];
  if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(text)) ways.push(text.replace(/,/g, ''));
  return ways.filter(Boolean).map(Number).filter(Number.isFinite);
}

/** Marks an answer: a number is right if one way to read it is within the tolerance. */
export function markCheck(check: Check, given: number | string): boolean {
  if (check.kind === 'mcq') return Number(given) === check.answer;
  const ways = typeof given === 'number' ? [given] : readNumber(given);
  return ways.some((v) => Math.abs(v - check.answer) <= check.tolerance + 1e-9);
}
