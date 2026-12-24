import { describe, expect, it } from 'vitest';
import { ProgressStore, SAVE_KEY, SETTINGS_KEY, accountSlot, emptySave, sanitise, type StorageLike } from '../../src/progress/store';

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
    a.data.settings.foldQuests = true;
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
  it('keeps the stamp of the campfire, which has moved from the camp to the beach', () => {
    const storage = memoryStorage({ [SAVE_KEY]: JSON.stringify({ v: 1, xp: 35, stamps: { 'camp-campfire': { firstTry: 1 } }, quests: { 'camp-after-dark': { status: 'active', step: 2, got: [] } }, badges: [], halls: ['camp'] }) });
    const s = new ProgressStore(storage);
    expect(s.data.stamps).toEqual({ 'beach-campfire': { firstTry: 1 } });
    expect(s.data.quests['camp-after-dark'].step).toBe(1);
    expect(s.data.xp).toBe(35);
    // and it is stored under the new name from then on
    s.save();
    expect(storage.map.get(SAVE_KEY)).not.toContain('camp-campfire');
    expect(new ProgressStore(storage).data.stamps).toEqual({ 'beach-campfire': { firstTry: 1 } });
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

  it('keeps each signed-in player in a slot of their own, and the settings with the device', () => {
    const storage = memoryStorage();
    const s = new ProgressStore(storage);
    s.data.stamps['campus-seesaw'] = { firstTry: 1 };
    s.data.settings.largeText = true;
    s.save();
    const slot = accountSlot('ABCD23', 'Curious Otter 42');
    expect(slot).toBe('vsc.save.ABCD23.Curious-Otter-42');
    let told = 0;
    s.subscribe(() => told++);
    s.switchTo(slot);
    expect(told).toBe(1);
    expect(s.slot).toBe(slot);
    expect(s.data.stamps).toEqual({});
    expect(s.data.settings.largeText).toBe(true); // the settings stayed
    s.data.scores['balance-rush'] = 45;
    s.save();
    expect(s.peek(SAVE_KEY).stamps['campus-seesaw']).toEqual({ firstTry: 1 }); // the guest's progress is untouched
    s.switchTo(SAVE_KEY);
    expect(s.data.stamps['campus-seesaw']).toEqual({ firstTry: 1 });
    expect(s.data.scores).toEqual({});
    expect(s.peek(slot).scores).toEqual({ 'balance-rush': 45 });
    s.wipe(slot);
    expect(storage.map.has(slot)).toBe(false);
    s.wipe(SAVE_KEY); // the slot in use is never wiped
    expect(storage.map.has(SAVE_KEY)).toBe(true);
    // a new visit reads the device's settings whoever played last
    s.data.settings.volume = 0.25;
    s.save();
    expect(JSON.parse(storage.map.get(SETTINGS_KEY)!).volume).toBe(0.25);
    expect(new ProgressStore(storage).data.settings).toEqual(s.data.settings);
  });
  it('hands out and takes in progress without the settings', () => {
    const s = new ProgressStore(memoryStorage());
    s.data.settings.muted = true;
    s.data.xp = 15;
    const cloud = s.cloud();
    expect('settings' in cloud).toBe(false);
    cloud.stamps.x = { firstTry: 2 };
    expect(s.data.stamps).toEqual({}); // a copy, not the live data
    s.adopt({ ...cloud, xp: 25 });
    expect(s.data.stamps.x).toEqual({ firstTry: 2 });
    expect(s.data.xp).toBe(25);
    expect(s.data.settings.muted).toBe(true);
  });
  it('keeps mini-game bests and drops scores that are not numbers', () => {
    const d = sanitise({ v: 1, scores: { 'balance-rush': 45.7, bad: 'x', zero: 0, neg: -4 } });
    expect(d.scores).toEqual({ 'balance-rush': 45 });
  });
});
