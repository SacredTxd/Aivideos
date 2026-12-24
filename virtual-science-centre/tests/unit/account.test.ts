import { describe, expect, it } from 'vitest';
import { createApi } from '../../api/src/core';
import { MemoryStore } from '../../api/src/memory';
import { REMEMBER_KEY, SESSION_KEY, createAccount } from '../../src/account';
import { DEVICE_CLASSES_KEY } from '../../src/account/transport';
import type { Account } from '../../src/account/types';
import { completeStation, recordScore } from '../../src/game/rules';
import { ProgressStore, SAVE_KEY, type StorageLike } from '../../src/progress/store';
import { API_PATHS, REQUEST_FIELDS, type ApiPath, type Transport } from '../../shared/protocol';

function memoryStorage(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
}

/** One sign-in service, as if hosted, with a switch to cut the connection and a record of everything sent. */
function service() {
  let t = 1_000_000;
  const api = createApi({ store: new MemoryStore(), storage: 'cloud', now: () => t, teacherPassphrase: 'open sesame', allowTeacherSetup: false });
  const sent: { path: ApiPath; body: Record<string, unknown> }[] = [];
  const net = { down: false };
  const transport: Transport = async (path, body) => {
    if (net.down) throw new Error('offline');
    sent.push({ path, body: body as Record<string, unknown> });
    return api.call(path, JSON.parse(JSON.stringify(body)));
  };
  return { transport, sent, net, tick: (ms: number) => (t += ms) };
}

/** One browser: its own storage, progress and timers that the test fires by hand. */
function device(transport: Transport | undefined, kept: { storage?: ReturnType<typeof memoryStorage>; session?: ReturnType<typeof memoryStorage> } = {}) {
  const storage = kept.storage ?? memoryStorage();
  const session = kept.session ?? memoryStorage();
  const store = new ProgressStore(storage);
  const pending: (() => void)[] = [];
  let replaced = 0;
  const account: Account = createAccount({ store, storage, session, apiUrl: null, transport, onReplaced: () => replaced++, timers: { set: (fn) => pending.push(fn), clear: (id) => void (pending[(id as number) - 1] = () => {}) } });
  const settle = async () => {
    // run every timer that is waiting, and whatever those start, until nothing is left
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 0));
      const due = pending.splice(0);
      if (!due.length && i > 1) break;
      due.forEach((fn) => fn());
      await account.flush();
    }
  };
  return { storage, session, store, account, settle, replaced: () => replaced };
}

const ready = (a: Account) => new Promise<void>((r) => (a.state.ready ? r() : a.subscribe((s) => s.ready && r())));

async function newClass(a: Account): Promise<string> {
  const made = await a.teacher.create('open sesame');
  if (!made.ok) throw new Error(made.error);
  return made.value;
}

describe('sign-in with a hosted service', () => {
  it('moves a guest into a new player and finds the progress on another device', async () => {
    const svc = service();
    const a = device(svc.transport);
    await ready(a.account);
    expect(a.account.state.mode).toBe('cloud');
    const classCode = await newClass(a.account);

    // some progress as a guest first
    completeStation(a.store.data, 'campus-seesaw', 2);
    a.store.save();
    expect(svc.sent.some((s) => s.path === 'save')).toBe(false);

    const names = await a.account.nicknames(classCode);
    if (!names.ok) throw new Error(names.error);
    const made = await a.account.register(classCode, names.value[0], '4821');
    expect(made).toEqual({ ok: true, value: { classCode, nickname: names.value[0] } });
    expect(a.account.state.player?.nickname).toBe(names.value[0]);
    expect(a.store.data.stamps['campus-seesaw']).toEqual({ firstTry: 2 });
    expect(a.store.slot).not.toBe(SAVE_KEY);
    expect(a.storage.map.has(SAVE_KEY)).toBe(false); // the guest's copy went with the player
    expect(JSON.parse(a.storage.map.get(REMEMBER_KEY)!)).toEqual({ classCode, nickname: names.value[0] });
    expect(a.storage.map.get(REMEMBER_KEY)).not.toContain('4821');
    expect(a.replaced()).toBe(1);

    // more progress while signed in goes to the service after the short wait
    recordScore(a.store.data, 'balance-rush', 45);
    a.store.save();
    expect(a.account.state.sync).toBe('saving');
    await a.settle();
    expect(a.account.state.sync).toBe('saved');

    // a second device: a fresh browser, same class code, nickname and PIN
    const b = device(svc.transport);
    await ready(b.account);
    const list = await b.account.checkClass(classCode.toLowerCase());
    expect(list).toEqual({ ok: true, value: { classCode, players: [names.value[0]] } });
    expect(await b.account.signIn(classCode, names.value[0], '0000')).toEqual({ ok: false, error: 'wrong-pin', triesLeft: 4, waitSeconds: undefined });
    expect((await b.account.signIn(classCode, names.value[0], '4821')).ok).toBe(true);
    expect(b.store.data.stamps['campus-seesaw']).toEqual({ firstTry: 2 });
    expect(b.store.data.scores['balance-rush']).toBe(45);
    expect(b.store.data.xp).toBe(25);

    const board = await b.account.board('xp');
    expect(board).toEqual({ ok: true, value: { board: 'xp', rows: [{ nickname: names.value[0], score: 25 }] } });
  });

  it('sends only the listed fields, and never the settings', async () => {
    const svc = service();
    const a = device(svc.transport);
    await ready(a.account);
    const classCode = await newClass(a.account);
    a.store.data.settings.largeText = true;
    completeStation(a.store.data, 'campus-seesaw', 1);
    a.store.save();
    await a.account.register(classCode, 'Curious Otter 42', '1234');
    a.store.data.quests.herbs = { status: 'active', step: 0, got: ['mint'] };
    a.store.save();
    await a.settle();
    await a.account.board('balance-rush');
    await a.account.signOut();
    await a.account.signIn(classCode, 'Curious Otter 42', '1234');
    expect(new Set(svc.sent.map((s) => s.path)).size).toBeGreaterThanOrEqual(6);
    for (const { path, body } of svc.sent) {
      expect(API_PATHS).toContain(path);
      for (const k of Object.keys(body)) expect(REQUEST_FIELDS[path]).toContain(k);
      if (body.save) expect(Object.keys(body.save as object).sort()).toEqual(['badges', 'halls', 'look', 'quests', 'scores', 'seen', 'stamps', 'v', 'xp']);
    }
  });

  it('brings in what another device saved, without losing what was done here', async () => {
    const svc = service();
    const a = device(svc.transport);
    const b = device(svc.transport);
    await ready(a.account);
    await ready(b.account);
    const classCode = await newClass(a.account);
    await a.account.register(classCode, 'Brave Tapir 77', '2468');
    await b.account.signIn(classCode, 'Brave Tapir 77', '2468');
    completeStation(a.store.data, 'campus-seesaw', 0);
    a.store.save();
    await a.settle();
    recordScore(b.store.data, 'balance-rush', 80);
    b.store.save();
    const before = b.replaced();
    await b.settle();
    expect(b.store.data.stamps['campus-seesaw']).toBeDefined();
    expect(b.store.data.scores['balance-rush']).toBe(80);
    expect(b.replaced()).toBe(before + 1);
    expect(b.account.state.sync).toBe('saved');
  });

  it('keeps trying when a save does not get through, and loses nothing', async () => {
    const svc = service();
    const a = device(svc.transport);
    await ready(a.account);
    const classCode = await newClass(a.account);
    await a.account.register(classCode, 'Calm Heron 31', '1111');
    svc.net.down = true;
    completeStation(a.store.data, 'campus-seesaw', 2);
    a.store.save();
    await a.settle();
    expect(a.account.state.sync).toBe('waiting');
    expect(a.account.state.player).not.toBeNull();
    expect(await a.account.board('xp')).toEqual({ ok: false, error: 'offline' });
    svc.net.down = false;
    await a.settle();
    expect(a.account.state.sync).toBe('saved');
    const b = device(svc.transport);
    await ready(b.account);
    await b.account.signIn(classCode, 'Calm Heron 31', '1111');
    expect(b.store.data.stamps['campus-seesaw']).toEqual({ firstTry: 2 });
  });

  it('does not send a save again and again when the service drops part of it', async () => {
    const svc = service();
    const a = device(svc.transport);
    await ready(a.account);
    const classCode = await newClass(a.account);
    await a.account.register(classCode, 'Witty Gecko 12', '1111');
    a.store.data.scores['balance-rush'] = 999_999; // no game could reach this
    a.store.save();
    await a.settle();
    const saves = svc.sent.filter((s) => s.path === 'save').length;
    await a.settle();
    await a.settle();
    expect(svc.sent.filter((s) => s.path === 'save').length).toBe(saves);
    expect(a.account.state.sync).toBe('saved');
    const board = await a.account.board('balance-rush');
    expect(board.ok && board.value.rows).toEqual([]);
  });

  it('goes back to the guest when the teacher resets the PIN, and says so', async () => {
    const svc = service();
    const a = device(svc.transport);
    await ready(a.account);
    const classCode = await newClass(a.account);
    await a.account.register(classCode, 'Lucky Panda 50', '1111');
    completeStation(a.store.data, 'campus-seesaw', 1);
    a.store.save();
    await a.settle();
    const reset = await a.account.teacher.resetPin('open sesame', classCode, 'Lucky Panda 50');
    if (!reset.ok) throw new Error(reset.error);
    a.store.data.quests.herbs = { status: 'active', step: 0, got: ['mint'] };
    a.store.save();
    await a.settle();
    expect(a.account.state.player).toBeNull();
    expect(a.account.state.ended).toBe(true);
    expect(a.store.slot).toBe(SAVE_KEY);
    expect(a.store.data.stamps).toEqual({});
    // signing in with the new PIN brings everything back, including what had not been saved yet
    expect((await a.account.signIn(classCode, 'Lucky Panda 50', reset.value)).ok).toBe(true);
    expect(a.account.state.ended).toBe(false);
    expect(a.store.data.stamps['campus-seesaw']).toBeDefined();
    expect(a.store.data.quests.herbs.got).toEqual(['mint']);
  });

  it('carries on after a reload in the same tab without asking for the PIN', async () => {
    const svc = service();
    const a = device(svc.transport);
    await ready(a.account);
    const classCode = await newClass(a.account);
    await a.account.register(classCode, 'Sunny Koala 64', '1111');
    completeStation(a.store.data, 'campus-seesaw', 1);
    a.store.save();
    await a.settle();
    expect(a.session.map.has(SESSION_KEY)).toBe(true);
    const again = device(svc.transport, { storage: a.storage, session: a.session });
    await ready(again.account);
    expect(again.account.state.player).toEqual({ classCode, nickname: 'Sunny Koala 64' });
    expect(again.store.data.stamps['campus-seesaw']).toBeDefined();
    // a new tab has no sign-in, only the class code and nickname to fill in
    const tab = device(svc.transport, { storage: a.storage });
    await ready(tab.account);
    expect(tab.account.state.player).toBeNull();
    expect(tab.account.state.remembered).toEqual({ classCode, nickname: 'Sunny Koala 64' });
    // signing out ends it for the tab as well
    await again.account.signOut();
    expect(a.session.map.has(SESSION_KEY)).toBe(false);
    expect(again.store.slot).toBe(SAVE_KEY);
  });

  it('leaves a guest alone when the service cannot be reached, and recovers', async () => {
    const svc = service();
    svc.net.down = true;
    const a = device(svc.transport);
    await ready(a.account);
    expect(a.account.state.mode).toBe('off');
    expect(await a.account.checkClass('ABCD23')).toEqual({ ok: false, error: 'offline' });
    expect(await a.account.teacher.status()).toBe('unavailable');
    completeStation(a.store.data, 'campus-seesaw', 1);
    a.store.save();
    expect(a.store.data.xp).toBe(15);
    svc.net.down = false;
    await a.account.retry();
    expect(a.account.state.mode).toBe('cloud');
    expect(await a.account.teacher.status()).toBe('ready');
  });

  it('does not hand one player another player\'s guest progress on a shared device', async () => {
    const svc = service();
    const a = device(svc.transport);
    await ready(a.account);
    const classCode = await newClass(a.account);
    await a.account.register(classCode, 'Noble Falcon 20', '1111');
    await a.account.signOut();
    // someone else plays as a guest on the same device, then the first player signs back in
    completeStation(a.store.data, 'campus-seesaw', 2);
    a.store.save();
    await a.account.signIn(classCode, 'Noble Falcon 20', '1111');
    expect(a.store.data.stamps).toEqual({});
    await a.account.signOut();
    expect(a.store.data.stamps['campus-seesaw']).toBeDefined(); // the guest's progress is still there
  });
});

describe('classes kept on this device', () => {
  it('works with no service at all, and keeps the class in the browser', async () => {
    const a = device(undefined);
    await ready(a.account);
    expect(a.account.state.mode).toBe('device');
    expect(a.account.state.keeps).toBe(true);
    expect(await a.account.teacher.status()).toBe('needs-setup');
    expect((await a.account.teacher.setup('open sesame')).ok).toBe(true);
    expect(await a.account.teacher.status()).toBe('ready');
    const classCode = await newClass(a.account);
    expect((await a.account.register(classCode, 'Zippy Seal 33', '9090')).ok).toBe(true);
    recordScore(a.store.data, 'balance-rush', 60);
    a.store.save();
    await a.settle();
    const kept = a.storage.map.get(DEVICE_CLASSES_KEY)!;
    expect(kept).toContain('Zippy Seal 33');
    expect(kept).not.toContain('9090'); // only a salted hash of the PIN is kept
    // the page is opened again later
    const again = device(undefined, { storage: a.storage });
    await ready(again.account);
    expect(again.account.state.remembered).toEqual({ classCode, nickname: 'Zippy Seal 33' });
    expect((await again.account.signIn(classCode, 'Zippy Seal 33', '9090')).ok).toBe(true);
    const board = await again.account.board('balance-rush');
    expect(board.ok && board.value.rows).toEqual([{ nickname: 'Zippy Seal 33', score: 60 }]);
    const players = await again.account.teacher.players('open sesame', classCode);
    expect(players.ok && players.value[0].scores).toEqual({ 'balance-rush': 60 });
  });
});
