import { describe, expect, it } from 'vitest';
import { MINIGAMES, QUESTS } from '../../src/game/data';
import { completeStation, recordScore, report, talk } from '../../src/game/rules';
import { emptySave } from '../../src/progress/store';
import { carryOver, computeXp, dropImpossibleScores, emptyCloudSave, medalsFor, mergeSaves, RENAMED, sameSave, sanitiseCloud, type CloudSave } from '../../shared/progress';
import { API_PATHS, REQUESTS, REQUEST_FIELDS } from '../../shared/protocol';
import { CLASS_CODE_ALPHABET, NICK_ADJECTIVES, NICK_ANIMALS, canonicalClassCode, canonicalNickname, isPin, randomClassCode, randomNickname } from '../../shared/rules';

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

describe('class codes, nicknames and PINs', () => {
  it('makes class codes with no look-alike characters', () => {
    const rand = seeded(3);
    for (let i = 0; i < 200; i++) {
      const code = randomClassCode(rand);
      expect(code).toMatch(/^[A-Z2-9]{6}$/);
      expect(code).not.toMatch(/[ILO01]/);
      expect(canonicalClassCode(code)).toBe(code);
    }
    expect(CLASS_CODE_ALPHABET).toHaveLength(31);
  });
  it('forgives case, spaces and hyphens in a class code, and nothing else', () => {
    expect(canonicalClassCode(' abc-d23 ')).toBe('ABCD23');
    expect(canonicalClassCode('ABCD2')).toBeNull();
    expect(canonicalClassCode('ABCD20')).toBeNull();
    expect(canonicalClassCode(123456)).toBeNull();
  });
  it('makes nicknames of two listed words and a number, and accepts no others', () => {
    const rand = seeded(11);
    for (let i = 0; i < 200; i++) {
      const nick = randomNickname(rand);
      expect(nick).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+ [1-9][0-9]$/);
      expect(canonicalNickname(nick)).toBe(nick);
    }
    expect(canonicalNickname('  curious   OTTER 42 ')).toBe('Curious Otter 42');
    for (const bad of ['Tan Wei Ming', 'Curious Otter', 'Curious Otter 7', 'Curious Otter 100', 'Rude Otter 42', 'Curious Otter 42!', '', null, 42]) expect(canonicalNickname(bad)).toBeNull();
  });
  it('keeps the word lists free of repeats and odd characters', () => {
    for (const list of [NICK_ADJECTIVES, NICK_ANIMALS]) {
      expect(new Set(list).size).toBe(list.length);
      for (const w of list) expect(w).toMatch(/^[A-Z][a-z]+$/);
    }
    // enough different nicknames that a class of 60 rarely sees the same one offered twice
    expect(NICK_ADJECTIVES.length * NICK_ANIMALS.length * 90).toBeGreaterThan(200_000);
  });
  it('accepts only four digits as a PIN', () => {
    expect(isPin('0420')).toBe(true);
    for (const bad of ['123', '12345', '12a4', ' 1234', 1234, null]) expect(isPin(bad)).toBe(false);
  });
});

describe('what a request may carry', () => {
  it('lists every field, and none of them is personal', () => {
    const all = new Set(API_PATHS.flatMap((p) => REQUEST_FIELDS[p]));
    expect([...all].sort()).toEqual(['board', 'classCode', 'nickname', 'passphrase', 'pin', 'save', 'token']);
  });
  it('refuses a request with any other field', () => {
    expect(REQUESTS.signin.safeParse({ classCode: 'ABCD23', nickname: 'Curious Otter 42', pin: '1234' }).success).toBe(true);
    expect(REQUESTS.signin.safeParse({ classCode: 'ABCD23', nickname: 'Curious Otter 42', pin: '1234', email: 'a@b.c' }).success).toBe(false);
    expect(REQUESTS.register.safeParse({ classCode: 'ABCD23', nickname: 'Curious Otter 42', pin: '1234', name: 'x' }).success).toBe(false);
  });
});

describe('progress that follows a sign-in', () => {
  const some = (over: Partial<CloudSave>): CloudSave => sanitiseCloud({ ...emptyCloudSave(), ...over });

  it('keeps only what it recognises, and works out XP and badges itself', () => {
    const s = sanitiseCloud({ v: 1, name: 'someone', xp: 5000, badges: ['made-up', 'Bad Id'], halls: ['tcm', 'tcm', 'Bad Id', 7], seen: ['film-aurora', 'film-aurora', 'Bad Id', 7], stamps: { 'campus-seesaw': { firstTry: 2, note: 'hello' }, 'BAD ID': { firstTry: 1 } }, quests: { herbs: { status: 'done', step: 1, got: ['mint', 7] } }, scores: { 'balance-rush': 45.9, other: -3 }, settings: { volume: 1 }, look: { skin: 1 } });
    expect(Object.keys(s).sort()).toEqual(['badges', 'halls', 'look', 'quests', 'scores', 'seen', 'stamps', 'v', 'xp']);
    // (places visited are ids like any other: anything else in the list is dropped)
    expect(s.halls).toEqual(['tcm']);
    expect(s.seen).toEqual(['film-aurora']);
    expect(s.stamps).toEqual({ 'campus-seesaw': { firstTry: 2 } });
    expect(s.quests).toEqual({ herbs: { status: 'done', step: 1, got: ['mint'] } });
    expect(s.scores).toEqual({ 'balance-rush': 45 });
    expect(s.look).toBeNull();
    expect(s.xp).toBe(10 + 10 + 30 + 5);
    expect(s.badges).toEqual(expect.arrayContaining(['made-up', 'first-stamp', 'green-fingers']));
    expect(JSON.stringify(s)).not.toContain('someone');
    expect(sanitiseCloud('nonsense')).toEqual(emptyCloudSave());
    expect(sanitiseCloud({ v: 2, stamps: { a: { firstTry: 1 } } })).toEqual(emptyCloudSave());
  });

  it('drops scores no game could reach', () => {
    const game = MINIGAMES[0];
    const s = dropImpossibleScores(some({ scores: { [game.id]: game.maxScore + 1, 'no-such-game': 10 } }));
    expect(s.scores).toEqual({});
    expect(dropImpossibleScores(some({ scores: { [game.id]: game.maxScore } })).scores).toEqual({ [game.id]: game.maxScore });
  });

  it('gives the medals a score has reached', () => {
    const game = MINIGAMES[0];
    expect(medalsFor(game, 0)).toEqual([]);
    expect(medalsFor(game, game.medals.bronze)).toEqual(['bronze']);
    expect(medalsFor(game, game.medals.gold)).toEqual(['bronze', 'silver', 'gold']);
    expect(game.medals.bronze).toBeLessThan(game.medals.silver);
    expect(game.medals.silver).toBeLessThan(game.medals.gold);
    expect(game.medals.gold).toBeLessThanOrEqual(game.maxScore);
  });

  it('combines two copies so that nothing earned on either is lost', () => {
    const a = some({ stamps: { one: { firstTry: 1 }, two: { firstTry: 0 } }, quests: { tour: { status: 'active', step: 1, got: ['plane'] }, herbs: { status: 'done', step: 1, got: [] } }, scores: { 'balance-rush': 30 }, badges: ['x'], halls: ['plane', 'tcm'], seen: ['film-aurora'] });
    const b = some({ stamps: { one: { firstTry: 2 }, three: { firstTry: 1 } }, quests: { tour: { status: 'active', step: 1, got: ['rocket'] }, herbs: { status: 'active', step: 0, got: ['mint'] }, balance: { status: 'active', step: 2, got: [] } }, scores: { 'balance-rush': 75 }, badges: ['y'], halls: ['tcm', 'body'], seen: ['film-humans', 'slept'] });
    const m = mergeSaves(a, b);
    expect(m.stamps).toEqual({ one: { firstTry: 2 }, two: { firstTry: 0 }, three: { firstTry: 1 } });
    expect(m.quests.tour).toEqual({ status: 'active', step: 1, got: ['plane', 'rocket'] });
    expect(m.quests.herbs.status).toBe('done');
    expect(m.quests.balance.step).toBe(2);
    expect(m.scores).toEqual({ 'balance-rush': 75 });
    expect(m.badges).toEqual(expect.arrayContaining(['x', 'y']));
    expect([...m.halls].sort()).toEqual(['body', 'plane', 'tcm']);
    expect([...m.seen].sort()).toEqual(['film-aurora', 'film-humans', 'slept']);
    expect(sameSave({ ...m, seen: [] }, m)).toBe(false);
    expect(m.xp).toBe(computeXp(m));
    // the order does not matter, and doing it twice changes nothing
    expect(sameSave(mergeSaves(b, a), m)).toBe(true);
    expect(sameSave(mergeSaves(m, a), m)).toBe(true);
    // neither input was changed
    expect(a.stamps.one.firstTry).toBe(1);
    expect(a.quests.tour.got).toEqual(['plane']);
  });

  it('takes the look from the newer copy when it has one', () => {
    const look = { skin: 1, hair: 2, hairColour: 3, headwear: 0, glasses: 1, outfit: 2, topColour: 4, bottomColour: 5 };
    expect(mergeSaves(some({ look }), some({})).look).toEqual(look);
    expect(mergeSaves(some({ look }), some({ look: { ...look, skin: 4 } })).look?.skin).toBe(4);
  });

  it('sends a student who sang at the camp before its campfire was moved straight back to Dr Lin Wei', () => {
    const at = (step: number, stamps: Record<string, { firstTry: number }>) => some({ stamps, quests: { 'camp-after-dark': { status: 'active', step, got: [] } } }).quests['camp-after-dark'];
    const last = QUESTS.find((q) => q.id === 'camp-after-dark')!.steps.length - 1;
    expect(at(1, { 'camp-singing': { firstTry: 1 } })).toEqual({ status: 'active', step: last, got: [] });
    expect(at(1, {})).toEqual({ status: 'active', step: 1, got: [] });
    // past the campfire of the older version, with and without the singing
    expect(at(2, { 'camp-campfire': { firstTry: 1 } }).step).toBe(1);
    expect(at(2, { 'camp-campfire': { firstTry: 1 }, 'camp-singing': { firstTry: 1 } }).step).toBe(last);
  });

  it('keeps what was done at the campfire when it still stood at the camp', () => {
    const old = {
      v: 1,
      stamps: { 'camp-campfire': { firstTry: 2 }, 'camp-singing': { firstTry: 1 } },
      quests: { 'camp-after-dark': { status: 'done', step: 4, got: [] }, 'camp-one-more-voice': { status: 'active', step: 0, got: [] } },
      badges: ['camp-night-owl'],
      halls: ['camp'],
      scores: { 'campfire-choir': 90 },
    };
    const now = sanitiseCloud(old);
    expect(now.stamps).toEqual({ 'beach-campfire': { firstTry: 2 }, 'camp-singing': { firstTry: 1 } });
    // nothing else is lost: the badge, the choir's quest and its score, and the XP for all of it
    expect(now.badges).toContain('camp-night-owl');
    expect(now.quests['camp-one-more-voice']).toEqual({ status: 'active', step: 0, got: [] });
    expect(now.scores).toEqual({ 'campfire-choir': 90 });
    expect(now.xp).toBe(computeXp(now));
    expect(now.xp).toBeGreaterThanOrEqual(10 + 2 * 5 + 10 + 5);
    // reading it again changes nothing
    expect(sanitiseCloud(now)).toEqual(now);
  });

  it('does not count the campfire twice when a phone that was last used before the move signs in again', () => {
    const before = some({ stamps: { 'camp-campfire': { firstTry: 1 } } });
    const after = some({ stamps: { 'beach-campfire': { firstTry: 2 } } });
    const both = mergeSaves(before, after);
    expect(both.stamps).toEqual({ 'beach-campfire': { firstTry: 2 } });
    expect(both.xp).toBe(20);
    const one = sanitiseCloud({ v: 1, stamps: { 'camp-campfire': { firstTry: 2 }, 'beach-campfire': { firstTry: 0 } } });
    expect(one.stamps).toEqual({ 'beach-campfire': { firstTry: 2 } });
  });

  it('puts a student who is half-way through “Come back after dark” at the right step of it', () => {
    const quest = QUESTS.find((q) => q.id === 'camp-after-dark')!;
    expect(quest.steps.map((s) => s.kind)).toEqual(['visit', 'station', 'talk']);
    const at = (step: number, stamp: boolean): number => sanitiseCloud({ v: 1, stamps: stamp ? { 'camp-campfire': { firstTry: 0 } } : {}, quests: { 'camp-after-dark': { status: 'active', step, got: [] } } }).quests['camp-after-dark'].step;
    // it was: be there at night, the campfire, the singing place, go back; the campfire is no longer a step of it
    expect(at(0, false)).toBe(0);
    expect(at(1, false)).toBe(1);
    expect(at(2, true)).toBe(1);
    expect(at(3, true)).toBe(2);
    // a quest that was taken after the move is left alone
    expect(at(2, false)).toBe(2);
  });

  it('knows the old names of stations, and never one that is still in use', () => {
    const ids = new Set(QUESTS.flatMap((q) => q.steps.flatMap((s) => (s.kind === 'station' ? s.targets : []))));
    for (const [was, now] of Object.entries(RENAMED)) {
      expect(ids.has(was)).toBe(false);
      expect(ids.has(now)).toBe(true);
    }
    const save = { stamps: { 'campus-seesaw': { firstTry: 1 } }, quests: {} };
    carryOver(save);
    expect(save).toEqual({ stamps: { 'campus-seesaw': { firstTry: 1 } }, quests: {} });
  });

  it('agrees with the XP the game hands out as it goes', () => {
    const save = emptySave();
    completeStation(save, 'campus-seesaw', 2);
    for (const q of QUESTS) {
      // talk to everyone, then do everything any quest step asks for, a few times over
      for (let round = 0; round < 6; round++) {
        for (const who of ['guide', 'gardener']) talk(save, who);
        for (const step of q.steps) {
          for (const t of step.targets) {
            if (step.kind === 'station') completeStation(save, t, 0);
            if (step.kind === 'find' || step.kind === 'visit') report(save, { kind: step.kind, id: t });
          }
        }
      }
    }
    recordScore(save, MINIGAMES[0].id, MINIGAMES[0].medals.silver);
    recordScore(save, MINIGAMES[0].id, MINIGAMES[0].medals.bronze); // a lower score changes nothing
    expect(Object.values(save.quests).filter((q) => q.status === 'done').length).toBeGreaterThan(0);
    expect(save.xp).toBe(computeXp(save));
  });
});

describe('mini-game scores', () => {
  const game = MINIGAMES[0];
  it('keeps the best and pays each medal once', () => {
    const save = emptySave();
    const first = recordScore(save, game.id, game.medals.bronze);
    expect(first.filter((r) => r.kind === 'medal')).toHaveLength(1);
    expect(save.scores[game.id]).toBe(game.medals.bronze);
    expect(save.xp).toBe(5);
    expect(recordScore(save, game.id, game.medals.bronze)).toEqual([]);
    expect(recordScore(save, game.id, game.medals.bronze - 5)).toEqual([]);
    const top = recordScore(save, game.id, game.medals.gold);
    expect(top.filter((r) => r.kind === 'medal')).toHaveLength(2);
    expect(save.xp).toBe(30);
    expect(top.some((r) => r.kind === 'best')).toBe(true);
  });
  it('never records more than the game allows, or a game that does not exist', () => {
    const save = emptySave();
    recordScore(save, game.id, game.maxScore * 10);
    expect(save.scores[game.id]).toBe(game.maxScore);
    expect(recordScore(save, 'no-such-game', 50)).toEqual([]);
    expect(save.scores['no-such-game']).toBeUndefined();
  });
});
