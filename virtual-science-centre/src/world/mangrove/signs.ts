// Lettering that always fits its plate. Every line is measured on the canvas before it is painted and made
// smaller if it is too wide, so no two lines on a sign can lie over each other or run off its edge.
import { BODY, FONT } from '../campus/base/signs';

type C = CanvasRenderingContext2D;
export type Align = 'left' | 'center' | 'right';

export interface Line {
  /** the letter size to use if the line fits, in pixels */
  size: number;
  /** the widest the line may be, in pixels */
  max: number;
  align?: Align;
  colour?: string;
  weight?: number;
  /** the display face for titles, the reading face for everything else */
  title?: boolean;
}

const face = (o: Pick<Line, 'weight' | 'title'>, size: number): string => `${o.weight ?? (o.title ? 800 : 600)} ${size}px ${o.title ? FONT : BODY}`;

/** The size at which every one of these lines is at most `max` pixels wide (never larger than `size`). Sets the font. */
export function fitSize(c: C, texts: string[], o: Line): number {
  c.font = face(o, o.size);
  const widest = Math.max(1, ...texts.map((t) => c.measureText(t).width));
  const size = widest > o.max ? Math.floor((o.size * o.max * 10) / widest) / 10 : o.size;
  c.font = face(o, size);
  return size;
}

/** Paint one line, middled on y. Returns its width. */
export function line(c: C, text: string, x: number, y: number, o: Line): number {
  fitSize(c, [text], o);
  if (o.colour) c.fillStyle = o.colour;
  c.textAlign = o.align ?? 'left';
  c.textBaseline = 'middle';
  c.fillText(text, x, y);
  return c.measureText(text).width;
}

/** Break a text into lines no wider than `max` at the font that is set now. */
export function wrap(c: C, text: string, max: number): string[] {
  const out: string[] = [];
  let now = '';
  for (const word of text.split(' ')) {
    const next = now ? `${now} ${word}` : word;
    if (now && c.measureText(next).width > max) {
      out.push(now);
      now = word;
    } else now = next;
  }
  if (now) out.push(now);
  return out;
}

/** A paragraph in a box, middled on y: broken into lines and made smaller until it fits the height as well. */
export function block(c: C, text: string, x: number, y: number, h: number, o: Line): void {
  let size = o.size;
  let rows: string[] = [];
  for (; size > 6; size *= 0.94) {
    c.font = face(o, size);
    rows = wrap(c, text, o.max);
    if (rows.length * size * 1.18 <= h && rows.every((r) => c.measureText(r).width <= o.max)) break;
  }
  if (o.colour) c.fillStyle = o.colour;
  c.textAlign = o.align ?? 'left';
  c.textBaseline = 'middle';
  rows.forEach((r, i) => c.fillText(r, x, y + (i - (rows.length - 1) / 2) * size * 1.18));
}

/**
 * A bench's name with a remark, on a plate w by h: side by side where there is room for both at close to
 * full size, and one under the other where there is not.
 */
export function nameplate(c: C, w: number, h: number, title: string, remark: string, colours: { title: string; remark: string } = { title: '#f4efdf', remark: '#ffd66b' }): void {
  const max = w * 0.97;
  const x = w * 0.015;
  const big = h * 0.6;
  const small = h * 0.46;
  c.font = face({ title: true }, big);
  const a = c.measureText(title).width;
  c.font = face({}, small);
  const b = c.measureText(remark).width;
  const k = Math.min(1, (max - h) / (a + b));
  if (k >= 0.78) {
    line(c, title, x, h * 0.52, { size: big * k, max, title: true, colour: colours.title });
    line(c, remark, w - x, h * 0.54, { size: small * k, max, align: 'right', colour: colours.remark });
    return;
  }
  line(c, title, x, h * 0.31, { size: h * 0.5, max, title: true, colour: colours.title });
  line(c, remark, x, h * 0.78, { size: h * 0.36, max, colour: colours.remark });
}

/** Names in a row, each middled over its own thing: all in one size, small enough that neighbours keep a gap and none runs off the plate. */
export function namesAlong(c: C, w: number, y: number, names: [text: string, x: number][], o: { size: number; colour: string; gap?: number; title?: boolean }): void {
  const list = [...names].sort((p, q) => p[1] - q[1]);
  const fits = (size: number): boolean => {
    c.font = face(o, size);
    const gap = (o.gap ?? 0.5) * size;
    let edge = 0;
    for (const [text, x] of list) {
      const half = c.measureText(text).width / 2;
      if (x - half < edge || x + half > w) return false;
      edge = x + half + gap;
    }
    return true;
  };
  let size = o.size;
  while (size > 7 && !fits(size)) size -= 0.5;
  c.font = face(o, size);
  c.fillStyle = o.colour;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const [text, x] of list) c.fillText(text, x, y);
}
