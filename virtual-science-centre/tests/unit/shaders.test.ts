// Rules for the shaders that are written into the source. GLSL gives pow() no value for a base below zero. Many graphics cards
// answer with "not a number", which leaves a black dot with a white blot of glow round it; others hide the mistake, so it
// has to be looked for in the text. A varying can fall a little below zero at the edge of a triangle even where every corner is above it.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : f.endsWith('.ts') ? [join(dir, f)] : []));

/** where the bracket that opens at `i` closes */
function closing(s: string, i: number): number {
  let deep = 0;
  for (let k = i; k < s.length; k++) {
    if ('([{'.includes(s[k])) deep++;
    else if (')]}'.includes(s[k]) && --deep === 0) return k;
  }
  return -1;
}
/** the base of every pow( in a text that is not JavaScript's own Math.pow or a method */
export function bases(s: string): string[] {
  const out: string[] = [];
  for (const m of s.matchAll(/(?<![\w.])pow\(/g)) {
    const from = m.index + m[0].length;
    let deep = 0;
    for (let k = from; k < s.length; k++) {
      if ('([{'.includes(s[k])) deep++;
      else if (')]}'.includes(s[k]) && deep-- === 0) break;
      else if (s[k] === ',' && deep === 0) {
        out.push(s.slice(from, k).trim());
        break;
      }
    }
  }
  return out;
}
/** a number, or one call of a function whose answer is never below zero */
export function sound(base: string): boolean {
  if (/^[\d.]+$/.test(base)) return true;
  const call = /^(abs|max|clamp|smoothstep|length|exp|step|fract|distance)\(/.exec(base);
  if (!call || closing(base, call[0].length - 1) !== base.length - 1) return false;
  if (call[1] === 'max') return /^max\(0\.0*\s*,/.test(base) || /,\s*0\.\d*\)$/.test(base);
  return call[1] !== 'clamp' || /,\s*0\.\d*\s*,/.test(base);
}

describe('the shaders', () => {
  it('the rule itself tells a sound base from one that can fall below zero', () => {
    expect(bases('float a = pow(1.0 - max(0.0, dot(n, e)), 3.0) + Math.pow(x, 2) + o.pow(1, 2);')).toEqual(['1.0 - max(0.0, dot(n, e))']);
    for (const good of ['abs(1.0 - c)', 'max(0.0, dot(n, e))', 'max(dot(n, l), 0.0)', 'clamp(1.0 - f, 0.0, 1.0)', '2.512', 'length(q)']) expect(sound(good), good).toBe(true);
    for (const bad of ['1.0 - c', 'r * 34.0', 'abs(x) - 1.0', 'max(a, b)', 'dot(n, l)', 'vec3(o)']) expect(sound(bad), bad).toBe(false);
  });
  it('take no power of anything that can be below zero', () => {
    const wrong = files('src').flatMap((f) => {
      const s = readFileSync(f, 'utf8');
      // (a file with a pow of its own means that one)
      return /const pow = /.test(s) ? [] : bases(s).filter((b) => !sound(b)).map((b) => `${f}: pow(${b}`);
    });
    expect(wrong).toEqual([]);
  });
});
