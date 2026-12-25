import { describe, expect, it } from 'vitest';
import { inView } from '../../src/ui/button-row';

describe('the sliding row of buttons', () => {
  const row = { left: 10, right: 290 };
  it('counts a button as in view when nearly all of it can be read', () => {
    expect(inView({ left: 20, right: 160 }, row)).toBe(true);
    expect(inView({ left: 180, right: 320 }, row)).toBe(true); // 110 of 140 pixels
    expect(inView({ left: 200, right: 340 }, row)).toBe(false); // 90 of 140
    expect(inView({ left: -60, right: 80 }, row)).toBe(false); // half of it has gone off at the left
    expect(inView({ left: 300, right: 400 }, row)).toBe(false);
  });
});
