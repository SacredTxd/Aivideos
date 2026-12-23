// The Chinese typeface is cut down to the characters the game shows, so every one of them must be in it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = import.meta.glob('../../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('the Chinese typeface', () => {
  it('holds every Chinese character in the game (run tools/zh-font.py after adding some)', () => {
    const have = new Set(readFileSync(join(__dirname, '../../src/ui/fonts-zh/characters.txt'), 'utf8').trim());
    const used = new Set(Object.values(files).flatMap((t) => t.match(/[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/g) ?? []));
    expect(used.size).toBeGreaterThan(50);
    expect([...used].filter((c) => !have.has(c))).toEqual([]);
  });
});
