// The two places the sign-in service can keep its data must behave alike: memory (tests, and classes kept on
// one device) and SQL (Cloudflare D1 in the cloud; here Node's own SQLite running the same statements).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApi } from '../../api/src/core';
import { D1Store } from '../../api/src/d1';
import { MemoryStore } from '../../api/src/memory';
import { openDatabase } from '../../api/src/sqlite';
import type { PlayerRow, Store } from '../../api/src/store';
import { emptyCloudSave, sanitiseCloud } from '../../shared/progress';
import type { Board, Session } from '../../shared/protocol';

const player = (classCode: string, nickname: string, more: Partial<PlayerRow> = {}): PlayerRow => ({
  classCode,
  nickname,
  pinSalt: 'salt',
  pinHash: 'pbkdf2-sha256$1$x',
  epoch: 0,
  fails: 0,
  lockedUntil: 0,
  save: emptyCloudSave(),
  savedAt: 1000,
  ...more,
});

const KINDS: [string, () => Store][] = [
  ['memory', () => new MemoryStore()],
  ['SQL', () => new D1Store(openDatabase())],
];

describe.each(KINDS)('service storage: %s', (_name, make) => {
  it('keeps classes, refuses a code twice and lists oldest first', async () => {
    const s = make();
    expect(await s.getClass('ABC234')).toBeNull();
    expect(await s.insertClass({ code: 'ZZZ222', createdAt: 50 })).toBe(true);
    expect(await s.insertClass({ code: 'ABC234', createdAt: 20 })).toBe(true);
    expect(await s.insertClass({ code: 'ABC233', createdAt: 20 })).toBe(true);
    expect(await s.insertClass({ code: 'ABC234', createdAt: 99 })).toBe(false);
    expect(await s.getClass('ABC234')).toEqual({ code: 'ABC234', createdAt: 20 });
    expect((await s.listClasses()).map((c) => c.code)).toEqual(['ABC233', 'ABC234', 'ZZZ222']);
  });

  it('keeps players by class code and nickname, and refuses a nickname twice in one class', async () => {
    const s = make();
    await s.insertClass({ code: 'ABC234', createdAt: 1 });
    await s.insertClass({ code: 'XYZ789', createdAt: 2 });
    const save = sanitiseCloud({ v: 1, stamps: { 'campus-seesaw': { firstTry: 2 } }, scores: { 'balance-rush': 45 }, look: { skin: 1, hair: 2, hairColour: 3, headwear: 0, glasses: 1, outfit: 2, topColour: 4, bottomColour: 5 } });
    const row = player('ABC234', 'Curious Otter 42', { save, savedAt: 1234, epoch: 2, fails: 3, lockedUntil: 99_000 });
    expect(await s.getPlayer('ABC234', 'Curious Otter 42')).toBeNull();
    expect(await s.insertPlayer(row)).toBe(true);
    expect(await s.insertPlayer(player('ABC234', 'Curious Otter 42', { pinSalt: 'other' }))).toBe(false);
    // the same nickname in another class is another player
    expect(await s.insertPlayer(player('XYZ789', 'Curious Otter 42'))).toBe(true);
    expect(await s.getPlayer('ABC234', 'Curious Otter 42')).toEqual(row);
    expect(await s.getPlayer('ABC234', 'curious otter 42')).toBeNull();
    await s.insertPlayer(player('ABC234', 'Brave Tapir 77'));
    await s.insertPlayer(player('ABC234', 'Zippy Crab 10'));
    await s.insertPlayer(player('ABC234', 'Calm Heron 31'));
    expect((await s.listPlayers('ABC234')).map((p) => p.nickname)).toEqual(['Brave Tapir 77', 'Calm Heron 31', 'Curious Otter 42', 'Zippy Crab 10']);
    expect((await s.listPlayers('XYZ789')).map((p) => p.nickname)).toEqual(['Curious Otter 42']);
    expect(await s.listPlayers('NNN222')).toEqual([]);
  });

  it('updates a player in place and only that player', async () => {
    const s = make();
    await s.insertClass({ code: 'ABC234', createdAt: 1 });
    await s.insertPlayer(player('ABC234', 'Curious Otter 42'));
    await s.insertPlayer(player('ABC234', 'Brave Tapir 77'));
    const changed = player('ABC234', 'Curious Otter 42', { pinSalt: 's2', pinHash: 'pbkdf2-sha256$1$y', epoch: 1, fails: 2, lockedUntil: 5000, savedAt: 2000, save: sanitiseCloud({ v: 1, quests: { herbs: { status: 'done', step: 1, got: [] } } }) });
    await s.updatePlayer(changed);
    expect(await s.getPlayer('ABC234', 'Curious Otter 42')).toEqual(changed);
    expect(await s.getPlayer('ABC234', 'Brave Tapir 77')).toEqual(player('ABC234', 'Brave Tapir 77'));
    // an update for a player who is not there adds nobody
    await s.updatePlayer(player('ABC234', 'Wise Owl 55'));
    expect(await s.getPlayer('ABC234', 'Wise Owl 55')).toBeNull();
    // what comes back is a copy: changing it changes nothing stored
    const got = (await s.getPlayer('ABC234', 'Curious Otter 42'))!;
    got.save.stamps.made = { firstTry: 1 };
    got.fails = 99;
    expect(await s.getPlayer('ABC234', 'Curious Otter 42')).toEqual(changed);
  });

  it('removes one player, and a whole class with everyone in it', async () => {
    const s = make();
    await s.insertClass({ code: 'ABC234', createdAt: 1 });
    await s.insertClass({ code: 'XYZ789', createdAt: 2 });
    for (const n of ['Curious Otter 42', 'Brave Tapir 77']) await s.insertPlayer(player('ABC234', n));
    await s.insertPlayer(player('XYZ789', 'Curious Otter 42'));
    await s.deletePlayer('ABC234', 'Brave Tapir 77');
    await s.deletePlayer('ABC234', 'Nobody Here 10');
    expect((await s.listPlayers('ABC234')).map((p) => p.nickname)).toEqual(['Curious Otter 42']);
    await s.deleteClass('ABC234');
    expect(await s.getClass('ABC234')).toBeNull();
    expect(await s.listPlayers('ABC234')).toEqual([]);
    expect(await s.getPlayer('ABC234', 'Curious Otter 42')).toBeNull();
    // the other class is untouched, and the code can be used again from scratch
    expect((await s.listPlayers('XYZ789')).map((p) => p.nickname)).toEqual(['Curious Otter 42']);
    expect(await s.insertClass({ code: 'ABC234', createdAt: 3 })).toBe(true);
    expect(await s.listPlayers('ABC234')).toEqual([]);
  });

  it('keeps limits and settings by key, replacing the last value', async () => {
    const s = make();
    expect(await s.getLimit('teacher')).toBeNull();
    await s.putLimit('teacher', { fails: 2, lockedUntil: 0 });
    await s.putLimit('teacher', { fails: 0, lockedUntil: 61_000 });
    await s.putLimit('other', { fails: 1, lockedUntil: 0 });
    expect(await s.getLimit('teacher')).toEqual({ fails: 0, lockedUntil: 61_000 });
    expect(await s.getLimit('other')).toEqual({ fails: 1, lockedUntil: 0 });
    expect(await s.getMeta('secret')).toBeNull();
    await s.putMeta('secret', 'one');
    await s.putMeta('secret', 'two');
    expect(await s.getMeta('secret')).toBe('two');
    expect(await s.getMeta('teacher')).toBeNull();
  });

  it('runs the whole service: register, save, sign in from elsewhere, leaderboard, teacher page', async () => {
    let t = 5_000_000;
    const api = createApi({ store: make(), storage: 'cloud', now: () => t, teacherPassphrase: 'open sesame', allowTeacherSetup: false });
    const call = async <T>(path: string, body: unknown) => (await api.call(path, body)) as { status: number; body: T & { error?: string } };
    expect((await call('teacher/setup', { passphrase: 'another one' })).body.error).toBe('not-allowed');
    const { classCode } = (await call<{ classCode: string }>('teacher/create', { passphrase: 'open sesame' })).body;
    const a = (await call<Session>('register', { classCode, nickname: 'Curious Otter 42', pin: '1234' })).body;
    const b = (await call<Session>('register', { classCode, nickname: 'Brave Tapir 77', pin: '9876', save: { v: 1, scores: { 'balance-rush': 45 } } })).body;
    expect((await call('register', { classCode, nickname: 'Curious Otter 42', pin: '0000' })).body.error).toBe('taken');
    t += 60_000;
    const saved = (await call<{ save: Session['save']; savedAt: number }>('save', { token: a.token, save: { v: 1, stamps: { 'campus-seesaw': { firstTry: 2 } } } })).body;
    expect(saved.save.xp).toBe(20);
    expect(saved.savedAt).toBe(t);
    // a later save without the stamp loses nothing
    await call('save', { token: a.token, save: { v: 1, scores: { 'balance-rush': 30 } } });
    const again = (await call<Session>('signin', { classCode, nickname: 'Curious Otter 42', pin: '1234' })).body;
    expect(again.save.stamps).toEqual({ 'campus-seesaw': { firstTry: 2 } });
    expect(again.save.scores).toEqual({ 'balance-rush': 30 });
    expect(again.save.xp).toBe(25);
    expect((await call('signin', { classCode, nickname: 'Curious Otter 42', pin: '1111' })).body).toEqual({ error: 'wrong-pin', triesLeft: 4 });
    expect((await call<Board>('board', { token: b.token, board: 'balance-rush' })).body.rows).toEqual([
      { nickname: 'Brave Tapir 77', score: 45 },
      { nickname: 'Curious Otter 42', score: 30 },
    ]);
    expect((await call<Board>('board', { token: b.token, board: 'xp' })).body.rows).toEqual([
      { nickname: 'Curious Otter 42', score: 25 },
      { nickname: 'Brave Tapir 77', score: 5 },
    ]);
    const page = (await call<{ players: { nickname: string; stamps: string[]; xp: number }[] }>('teacher/class', { passphrase: 'open sesame', classCode })).body.players;
    expect(page.map((p) => [p.nickname, p.stamps, p.xp])).toEqual([
      ['Brave Tapir 77', [], 5],
      ['Curious Otter 42', ['campus-seesaw'], 25],
    ]);
    expect((await call<{ classes: unknown[] }>('teacher/classes', { passphrase: 'open sesame' })).body.classes).toEqual([{ classCode, createdAt: 5_000_000, players: 2 }]);
    await call('teacher/delete-class', { passphrase: 'open sesame', classCode });
    expect((await call('signin', { classCode, nickname: 'Curious Otter 42', pin: '1234' })).body.error).toBe('no-class');
  });
});

describe('service storage: SQL only', () => {
  it('treats a damaged save as a fresh start instead of failing', async () => {
    const db = openDatabase();
    const s = new D1Store(db);
    await s.insertClass({ code: 'ABC234', createdAt: 1 });
    await s.insertPlayer(player('ABC234', 'Curious Otter 42'));
    await db.prepare('UPDATE players SET save = ? WHERE nickname = ?').bind('{not json', 'Curious Otter 42').run();
    expect((await s.getPlayer('ABC234', 'Curious Otter 42'))?.save).toEqual(emptyCloudSave());
    await db.prepare('UPDATE players SET save = ? WHERE nickname = ?').bind(JSON.stringify({ v: 1, xp: 9999, stamps: { 'campus-seesaw': { firstTry: 1 } }, name: 'someone' }), 'Curious Otter 42').run();
    const save = (await s.listPlayers('ABC234'))[0].save;
    expect(save.xp).toBe(15);
    expect('name' in save).toBe(false);
  });

  it('undoes a batch that fails part of the way', async () => {
    const db = openDatabase();
    const s = new D1Store(db);
    await s.insertClass({ code: 'ABC234', createdAt: 1 });
    await expect(db.batch([db.prepare('DELETE FROM classes WHERE code = ?').bind('ABC234'), db.prepare('INSERT INTO no_such_table (x) VALUES (1)')])).rejects.toThrow();
    expect(await s.getClass('ABC234')).not.toBeNull();
  });

  it('keeps its data in a file between runs', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'vsc-api-'));
    try {
      const file = join(dir, 'classes.sqlite');
      const first = openDatabase(file);
      const a = new D1Store(first);
      await a.insertClass({ code: 'ABC234', createdAt: 1 });
      await a.insertPlayer(player('ABC234', 'Curious Otter 42', { savedAt: 77 }));
      await a.putMeta('secret', 'kept');
      first.close();
      // opening it again applies the schema again, which must change nothing
      const second = openDatabase(file);
      const b = new D1Store(second);
      expect((await b.getPlayer('ABC234', 'Curious Otter 42'))?.savedAt).toBe(77);
      expect(await b.getMeta('secret')).toBe('kept');
      second.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
