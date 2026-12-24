// Lettering on painted boards that keeps its shape: a line that is too wide for its place gets smaller letters, or goes
// on to the next line. The canvas's own `maxWidth` presses the letters together instead, which is hard to read.
type C = CanvasRenderingContext2D;

/** The size in pixels of the letters in a canvas font such as "700 24px Body, sans-serif". */
export const sizeOf = (font: string): number => parseFloat(/([\d.]+)px/.exec(font)?.[1] ?? '10');
/** The same font at another size. */
export const atSize = (font: string, size: number): string => font.replace(/[\d.]+px/, `${size}px`);

/** Paint one line in the font that is set now, with smaller letters if it is wider than `max` pixels. */
export function fitText(c: C, text: string, x: number, y: number, max = Infinity): void {
  const wide = c.measureText(text).width;
  if (wide <= max) return c.fillText(text, x, y);
  const font = c.font;
  c.font = atSize(font, Math.floor((sizeOf(font) * max * 50) / wide) / 50);
  c.fillText(text, x, y);
  c.font = font;
}

/** Break a text into lines no wider than `max` in the font that is set now. */
export function breakLines(c: C, text: string, max: number): string[] {
  const rows: string[] = [];
  let now = '';
  for (const word of text.split(' ')) {
    const next = now ? `${now} ${word}` : word;
    if (now && c.measureText(next).width > max) {
      rows.push(now);
      now = word;
    } else now = next;
  }
  if (now) rows.push(now);
  return rows;
}

export interface Block {
  /** the size of the letters, in pixels: smaller than the font that was set if the text would not fit */
  size: number;
  rows: string[];
}
/** The largest letters, up to the size that is set now, at which a text fits a box; `gap` is the height of a line in letter sizes. */
export function fitBlock(c: C, text: string, w: number, h: number, gap = 1.2): Block {
  const font = c.font;
  const full = sizeOf(font);
  let size = full;
  let rows: string[] = [text];
  for (; size > 5; size *= 0.97) {
    c.font = atSize(font, size);
    rows = breakLines(c, text, w);
    if (rows.length * size * gap <= h && rows.every((r) => c.measureText(r).width <= w)) break;
  }
  // the same number of lines, all nearly as long as each other
  c.font = atSize(font, size);
  rows = even(c, text, rows.length);
  c.font = font;
  return { size, rows };
}
/** Paint a text in a box, on as many lines as it needs, with the middle of the box at y. */
export function paintBlock(c: C, text: string, x: number, y: number, w: number, h: number, gap = 1.2): void {
  const { size, rows } = fitBlock(c, text, w, h, gap);
  const font = c.font;
  c.font = atSize(font, size);
  c.textBaseline = 'middle';
  rows.forEach((row, i) => c.fillText(row, x, y + (i - (rows.length - 1) / 2) * size * gap));
  c.font = font;
}

/** Break a text into at most `rows` lines of nearly the same length. */
function even(c: C, text: string, rows: number): string[] {
  if (rows === 1) return [text];
  let low = Math.max(...text.split(' ').map((word) => c.measureText(word).width));
  let high = c.measureText(text).width;
  for (let i = 0; i < 12; i++) {
    const mid = (low + high) / 2;
    if (breakLines(c, text, mid).length > rows) low = mid;
    else high = mid;
  }
  return breakLines(c, text, high + 0.01);
}

export interface Stack {
  /** the box, in pixels: the lines are centred in it, one below the other */
  w: number;
  h: number;
  /** the font of line i at a size */
  font: (i: number, size: number) => string;
  /** the widest a line may be, as a part of the width */
  max?: number;
  /** the size of the letters, as a part of the height of a row */
  size?: number;
  /** where the middle of the letters lies in its row */
  at?: number;
}
/** Paint a few lines on a label. A line that is too long for it goes on to another row if that gives larger letters. */
export function paintStack(c: C, lines: readonly string[], o: Stack): void {
  const max = o.w * (o.max ?? 0.94);
  const part = o.size ?? 0.62;
  /** the lines cut into these numbers of rows, each with the size that fits, and the smallest of these */
  const cut = (counts: number[]) => {
    const cuts = lines.map((text, i) => {
      c.font = o.font(i, 100);
      const rows = even(c, text, counts[i]);
      return { rows, wide: Math.max(...rows.map((r) => c.measureText(r).width)) / 100 };
    });
    const row = o.h / cuts.reduce((n, k) => n + k.rows.length, 0);
    const sizes = cuts.map((k) => Math.min(row * part, max / k.wide));
    return { cuts, row, sizes, least: Math.min(...sizes) };
  };
  let best = cut(lines.map(() => 1));
  if (best.sizes.some((s) => s < best.row * part * 0.97))
    for (let k = 1; k < 3 ** lines.length; k++) {
      const next = cut(lines.map((_, i) => 1 + (Math.floor(k / 3 ** i) % 3)));
      if (next.least > best.least * 1.04) best = next;
    }
  let y = (o.at ?? 0.55) * best.row;
  best.cuts.forEach((k, i) => {
    c.font = o.font(i, best.sizes[i]);
    for (const text of k.rows) {
      c.fillText(text, o.w / 2, y);
      y += best.row;
    }
  });
}
