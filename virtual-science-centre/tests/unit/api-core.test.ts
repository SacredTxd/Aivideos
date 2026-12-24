import { createHash, pbkdf2Sync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createApi } from '../../api/src/core';
import { checkSecret, fromB64, hashSecret, pbkdf2Plain, sha256, toB64, utf8 } from '../../api/src/crypto';
import { MemoryStore } from '../../api/src/memory';
import type { Session } from '../../shared/protocol';

describe('service cryptography', () => {
  it('matches the platform for SHA-256 and PBKDF2', () => {
    for (const s of ['', 'abc', 'x'.repeat(55), 'x'.repeat(56), 'y'.repeat(200)]) expect(Buffer.from(sha256(utf8(s))).toString('hex')).toBe(createHash('sha256').update(s).digest('hex'));
    expect(Buffer.from(pbkdf2Plain(utf8('1234'), utf8('salt'), 500)).toString('hex')).toBe(pbkdf2Sync('1234', 'salt', 500, 32, 'sha256').toString('hex'));
  });
  it('hashes the same with and without the platform, and checks PINs', async () => {
    const stored = await hashSecret('4821', 'pepper', 300);
    expect(stored).toBe(`pbkdf2-sha256$300$${toB64(pbkdf2Plain(utf8('4821'), utf8('pepper'), 300))}`);
    expect(await checkSecret('4821', 'pepper', stored)).toBe(true);
    expect(await checkSecret('4822', 'pepper', stored)).toBe(false);
    expect(fromB64(toB64(utf8('hello!')))).toEqual(utf8('hello!'));
  });
});

describe('sign-in service', () => {
  const setup = async () => {
    let t = 1_000_000;
    const api = createApi({ store: new MemoryStore(), storage: 'device', now: () => t, allowTeacherSetup: true });
    const call = async <T>(path: string, body: unknown) => (await api.call(path, body)) as { status: number; body: T & { error?: string; triesLeft?: number; waitSeconds?: number } };
    await call('teacher/setup', { passphrase: 'open sesame' });
    const { body } = await call<{ classCode: string }>('teacher/create', { passphrase: 'open sesame' });
    return { call, classCode: body.classCode, tick: (ms: number) => (t += ms) };
  };

  it('registers, signs in, saves and ranks', async () => {
    const { call, classCode } = await setup();
    const nick = (await call<{ nicknames: string[] }>('nicknames', { classCode })).body.nicknames;
    expect(nick).toHaveLength(3);
    const a = (await call<Session>('register', { classCode, nickname: nick[0], pin: '1234', save: { v: 1, stamps: { 'campus-seesaw': { firstTry: 2 } }, xp: 9999 } })).body;
    expect(a.save.xp).toBe(20); // worked out by the service, not taken from the request
    expect((await call('register', { classCode, nickname: nick[0], pin: '1234' })).body.error).toBe('taken');
    expect((await call('register', { classCode, nickname: 'Real Name 12', pin: '1234' })).body.error).toBe('bad-nickname');
    const b = (await call<Session>('register', { classCode: classCode.toLowerCase(), nickname: nick[1], pin: '0000' })).body;
    await call('save', { token: b.token, save: { v: 1, stamps: {}, quests: { herbs: { status: 'done', step: 1, got: [] } }, scores: { 'balance-rush': 45, 'no-such-game': 5, x: 1 } } });
    const again = (await call<Session>('signin', { classCode, nickname: nick[1].toUpperCase(), pin: '0000' })).body;
    expect(again.save.scores).toEqual({ 'balance-rush': 45 });
    expect(again.save.xp).toBe(35); // herb quest 30 and a bronze medal 5
    const xp = (await call<{ rows: { nickname: string; score: number }[] }>('board', { token: a.token, board: 'xp' })).body.rows;
    expect(xp).toEqual([{ nickname: nick[1], score: 35 }, { nickname: nick[0], score: 20 }]);
    expect((await call<{ rows: unknown[] }>('board', { token: a.token, board: 'balance-rush' })).body.rows).toEqual([{ nickname: nick[1], score: 45 }]);
  });

  it('keeps a stamp that was earned before its station moved', async () => {
    const { call, classCode } = await setup();
    const s = (await call<Session>('register', { classCode, nickname: 'Curious Otter 42', pin: '1234', save: { v: 1, stamps: { 'camp-campfire': { firstTry: 2 } } } })).body;
    expect(s.save.stamps).toEqual({ 'beach-campfire': { firstTry: 2 } });
    // a device that has not loaded the new game yet still sends the old id
    const saved = (await call<{ save: Session['save'] }>('save', { token: s.token, save: { v: 1, stamps: { 'camp-campfire': { firstTry: 1 } } } })).body.save;
    expect(saved.stamps).toEqual({ 'beach-campfire': { firstTry: 2 } });
    expect(saved.xp).toBe(20);
  });

  it('refuses unknown fields, impossible scores and made-up tokens', async () => {
    const { call, classCode } = await setup();
    expect((await call('register', { classCode, nickname: 'Curious Otter 42', pin: '1234', name: 'someone' })).status).toBe(400);
    const s = (await call<Session>('register', { classCode, nickname: 'Curious Otter 42', pin: '1234' })).body;
    const saved = (await call<{ save: Session['save'] }>('save', { token: s.token, save: { v: 1, scores: { 'balance-rush': 100000 } } })).body.save;
    expect(saved.scores).toEqual({});
    expect((await call('save', { token: s.token + 'x', save: { v: 1 } })).body.error).toBe('signed-out');
    expect((await call('board', { token: 'a.b', board: 'xp' })).body.error).toBe('signed-out');
    expect((await call('nope', {})).status).toBe(404);
  });

  it('locks after five wrong PINs for a minute, and a reset ends old sign-ins', async () => {
    const { call, classCode, tick } = await setup();
    const s = (await call<Session>('register', { classCode, nickname: 'Brave Tapir 77', pin: '2468' })).body;
    for (let i = 4; i >= 1; i--) expect((await call('signin', { classCode, nickname: s.nickname, pin: '0000' })).body).toEqual({ error: 'wrong-pin', triesLeft: i });
    expect((await call('signin', { classCode, nickname: s.nickname, pin: '0000' })).body).toEqual({ error: 'locked', waitSeconds: 60 });
    expect((await call('signin', { classCode, nickname: s.nickname, pin: '2468' })).body.error).toBe('locked');
    tick(61_000);
    expect((await call('signin', { classCode, nickname: s.nickname, pin: '2468' })).status).toBe(200);
    const { pin } = (await call<{ pin: string }>('teacher/reset-pin', { passphrase: 'open sesame', classCode, nickname: s.nickname })).body;
    expect(pin).toMatch(/^\d{4}$/);
    expect((await call('save', { token: s.token, save: { v: 1 } })).body.error).toBe('signed-out');
    expect((await call('signin', { classCode, nickname: s.nickname, pin })).status).toBe(200);
    tick(13 * 3_600_000);
    expect((await call('board', { token: s.token, board: 'xp' })).body.error).toBe('signed-out');
  });

  it('keeps the teacher page behind the passphrase', async () => {
    const { call, classCode } = await setup();
    expect((await call('teacher/setup', { passphrase: 'another one' })).body.error).toBe('not-allowed');
    expect((await call('teacher/classes', { passphrase: 'wrong' })).body).toEqual({ error: 'bad-passphrase', triesLeft: 4 });
    await call('register', { classCode, nickname: 'Calm Heron 31', pin: '1111' });
    const list = (await call<{ players: { nickname: string }[] }>('teacher/class', { passphrase: 'open sesame', classCode })).body.players;
    expect(list.map((p) => p.nickname)).toEqual(['Calm Heron 31']);
    expect(JSON.stringify(list)).not.toMatch(/pin/i);
    await call('teacher/remove', { passphrase: 'open sesame', classCode, nickname: 'Calm Heron 31' });
    expect((await call('signin', { classCode, nickname: 'Calm Heron 31', pin: '1111' })).body.error).toBe('no-player');
    await call('teacher/delete-class', { passphrase: 'open sesame', classCode });
    expect((await call('class/check', { classCode })).body.error).toBe('no-class');
  });
});
