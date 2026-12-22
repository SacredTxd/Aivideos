import { describe, expect, it } from 'vitest';
import { ProgressStore, SAVE_KEY, emptySave, sanitise, type StorageLike } from '../../src/progress/store';

function memoryStorage(seed: Record<string, string> = {}): StorageLike & { map: Map<string, string> } {
  const map = new Map(Object.entries(seed));
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
}

describe('progress store', () => {
  it('starts empty and works with no storage at all', () => {
    const s = new ProgressStore(null);
    expect(s.data).toEqual(emptySave());
    s.data.xp = 20;
    expect(() => s.save()).not.toThrow();
  });
  it('saves and loads again', () => {
    const storage = memoryStorage();
    const a = new ProgressStore(storage);
    a.data.xp = 45;
    a.data.stamps['campus-seesaw'] = { firstTry: 2 };
    a.data.quests.balance = { status: 'active', step: 1, got: [] };
    a.data.settings.largeText = true;
    a.save();
    const b = new ProgressStore(storage);
    expect(b.data).toEqual(a.data);
  });
  it('tells listeners when it saves, until they unsubscribe', () => {
    const s = new ProgressStore(null);
    let n = 0;
    const off = s.subscribe(() => n++);
    s.save();
    off();
    s.save();
    expect(n).toBe(1);
  });
  it('survives broken or blocked storage', () => {
    expect(new ProgressStore(memoryStorage({ [SAVE_KEY]: '{not json' })).data).toEqual(emptySave());
    const blocked: StorageLike = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() {} };
    const s = new ProgressStore(blocked);
    expect(s.data).toEqual(emptySave());
    expect(() => s.save()).not.toThrow();
  });
  it('drops what it does not recognise', () => {
    const d = sanitise({ v: 1, xp: -5, badges: ['a', 'a', 3], stamps: { x: { firstTry: 'no' } }, quests: { q: { status: 'odd' }, r: { status: 'done', step: 2, got: ['a', 1] } }, settings: { quality: 'ultra', volume: 9, sensitivity: 0 }, look: { skin: 1 }, name: 'someone' });
    expect(d.xp).toBe(0);
    expect(d.badges).toEqual(['a']);
    expect(d.stamps.x).toEqual({ firstTry: 0 });
    expect(d.quests).toEqual({ r: { status: 'done', step: 2, got: ['a'] } });
    expect(d.settings.quality).toBe('auto');
    expect(d.settings.volume).toBe(1);
    expect(d.settings.sensitivity).toBe(0.3);
    expect(d.look).toBeNull();
    expect('name' in d).toBe(false);
  });
  it('treats another version as a fresh start', () => {
    expect(sanitise({ v: 7, xp: 99 })).toEqual(emptySave());
    expect(sanitise(null)).toEqual(emptySave());
  });
  it('resets progress but keeps the settings and the look', () => {
    const s = new ProgressStore(memoryStorage());
    s.data.xp = 70;
    s.data.badges.push('first-stamp');
    s.data.settings.invertLook = true;
    s.data.look = { skin: 1, hair: 2, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 3, bottomColour: 1 };
    s.resetProgress();
    expect(s.data.xp).toBe(0);
    expect(s.data.badges).toEqual([]);
    expect(s.data.settings.invertLook).toBe(true);
    expect(s.data.look?.topColour).toBe(3);
  });
});

describe('persistence flag', () => {
  it('says whether progress outlives the page', () => {
    expect(new ProgressStore(null).persistent).toBe(false);
    expect(new ProgressStore(memoryStorage()).persistent).toBe(true);
  });
});
