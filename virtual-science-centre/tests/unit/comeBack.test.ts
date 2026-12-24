// Coming back to where the camera was wanted, when a host loads the page again on the way to it.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { comingBack, forget, remember } from '../../src/core/comeBack';

describe('coming back after the page has been loaded again', () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map();
    vi.useFakeTimers();
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('leads back once, to what the camera was asked for', () => {
    expect(comingBack()).toBeNull();
    for (const what of ['class', 'mirror'] as const) {
      remember(what);
      vi.advanceTimersByTime(40_000);
      expect(comingBack()).toBe(what);
      expect(comingBack()).toBeNull();
      expect(store.size).toBe(0);
    }
  });
  it('does not lead back later, or after the student has left by themselves', () => {
    remember('mirror');
    vi.advanceTimersByTime(4 * 60_000);
    expect(comingBack()).toBeNull();
    remember('class');
    forget();
    expect(comingBack()).toBeNull();
  });
  it('takes nothing else for an answer, and does without the browser\'s storage', () => {
    store.set('vsc-camera-for', `elsewhere ${Date.now()}`);
    expect(comingBack()).toBeNull();
    vi.stubGlobal('sessionStorage', undefined);
    expect(() => remember('class')).not.toThrow();
    expect(() => forget()).not.toThrow();
    expect(comingBack()).toBeNull();
  });
});
