import { describe, expect, it } from 'vitest';
import { atSize, breakLines, fitBlock, fitText, paintBlock, paintStack, sizeOf } from '../../src/core/lettering';
import { paintHead } from '../../src/world/exhibits/campus/campus-pond';

interface Said {
  text: string;
  size: number;
  left: number;
  right: number;
  y: number;
}
/** A canvas that only measures: every letter is `wide` times as wide as the size of the letters. */
function paper(wide = 0.56) {
  const said: Said[] = [];
  const c = {
    font: '10px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    fillStyle: '',
    fillRect: () => {},
    measureText: (text: string) => ({ width: text.length * sizeOf(c.font) * wide }),
    fillText(text: string, x: number, y: number, max?: number) {
      expect(max, 'letters are never pressed together').toBeUndefined();
      const { width } = c.measureText(text);
      const left = c.textAlign === 'center' ? x - width / 2 : c.textAlign === 'right' ? x - width : x;
      said.push({ text, size: sizeOf(c.font), left, right: left + width, y });
    },
  };
  return { c: c as unknown as CanvasRenderingContext2D, said };
}
/** nothing passes the edges, and no line stands on the next */
function inside(said: Said[], w: number, h: number): void {
  for (const s of said) {
    expect(s.left, s.text).toBeGreaterThanOrEqual(-0.01);
    expect(s.right, s.text).toBeLessThanOrEqual(w + 0.01);
    expect(s.y - s.size / 2, s.text).toBeGreaterThanOrEqual(0);
    expect(s.y + s.size / 2, s.text).toBeLessThanOrEqual(h);
  }
}

describe('lettering on painted boards', () => {
  it('reads and changes the size in a font', () => {
    expect(sizeOf('800 24.5px "Bricolage", sans-serif')).toBe(24.5);
    expect(atSize('800 24.5px "Bricolage", sans-serif', 12)).toBe('800 12px "Bricolage", sans-serif');
  });

  it('makes a line that is too wide smaller, leaves one that fits alone, and puts the font back', () => {
    const { c, said } = paper();
    c.font = '700 40px Body';
    fitText(c, 'short', 0, 20, 300);
    fitText(c, 'a line that is much too wide for it', 0, 60, 300);
    expect(said[0].size).toBe(40);
    expect(said[1].size).toBeLessThan(40);
    expect(said[1].right).toBeLessThanOrEqual(300);
    expect(said[1].right).toBeGreaterThan(290);
    expect(c.font).toBe('700 40px Body');
  });

  it('breaks a text without losing a word, and keeps a number with its unit', () => {
    const { c } = paper();
    c.font = '700 20px Body';
    const text = 'a real dive to 2000\u00a0m takes about an hour.';
    const rows = breakLines(c, text, 170);
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.join(' ')).toBe(text);
    expect(rows.some((r) => r.includes('2000\u00a0m'))).toBe(true);
  });

  it('fits a text in a box on lines of nearly the same length', () => {
    const { c, said } = paper();
    c.font = '700 40px Body';
    const text = 'Goggles on. Each test starts with a fresh sample. Each dropper goes back to its own bottle.';
    const block = fitBlock(c, text, 500, 90);
    expect(block.rows.join(' ')).toBe(text);
    c.textAlign = 'center';
    paintBlock(c, text, 250, 45, 500, 90);
    inside(said, 500, 90);
    const lengths = said.map((s) => s.right - s.left);
    expect(Math.min(...lengths) / Math.max(...lengths)).toBeGreaterThan(0.6);
  });

  it('gives a long line of a label a second row when that makes the letters larger', () => {
    const { c, said } = paper();
    c.textAlign = 'center';
    paintStack(c, ['Sodium hydroxide', '0.100 mol/dm³'], { w: 80, h: 60, font: (_, size) => `800 ${size}px Body` });
    inside(said, 80, 60);
    expect(said.map((s) => s.text).join(' ')).toBe('Sodium hydroxide 0.100 mol/dm³');
    expect(said.length).toBeGreaterThan(2);
    // on one row each, the longer line could only have been this large
    expect(Math.min(...said.map((s) => s.size))).toBeGreaterThan((80 * 0.94) / (16 * 0.56));
  });
});

describe('the pond board', () => {
  // the strip is 2.4 m by 0.2 m at 300 dots to a metre; the letters of the two fonts are about half as wide as they are tall
  it.each([0.48, 0.52, 0.56])('shows its whole sentence, on two lines, with letters %f as wide as tall', (wide) => {
    const { c, said } = paper(wide);
    paintHead(c, 720, 60);
    inside(said, 720, 60);
    const [name, ...rows] = said;
    expect(name.text).toBe('Pond food chain');
    expect(rows.map((r) => r.text)).toEqual(['Each arrow shows the way the energy passes.', 'Some is lost to the environment at each step.']);
    expect(rows.every((r) => r.left > name.right)).toBe(true);
    // letters of 5 cm or more on the real board
    expect(Math.min(...rows.map((r) => r.size)) / 300).toBeGreaterThan(0.05);
  });
});
