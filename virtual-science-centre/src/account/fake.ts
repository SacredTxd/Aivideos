// A stand-in for sign-in that lives in memory, for building and testing the interface (?account=fake).
// It behaves like the real thing, including wrong PINs and waits, and comes with one class, TEST42, whose
// other players are made up. It is never used unless the address asks for it.
import { mergeSaves, sanitiseCloud, type CloudSave } from '../../shared/progress';
import type { Board, TeacherPlayer } from '../../shared/protocol';
import { SIGNIN_LIMIT, canonicalClassCode, canonicalNickname, isPin, randomClassCode, randomNickname } from '../../shared/rules';
import { SAVE_KEY, accountSlot } from '../progress/store';
import type { Account, AccountDeps, AccountState, Fail, Player, Result } from './types';

interface FakePlayer {
  pin: string;
  save: CloudSave;
  fails: number;
  lockedUntil: number;
  savedAt: number;
}

const fail = (error: Fail['error'], more: Partial<Fail> = {}): Fail => ({ ok: false, error, ...more });
const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const later = <T>(value: T): Promise<T> => new Promise((r) => setTimeout(() => r(value), 150));

export function createFakeAccount(deps: AccountDeps): Account {
  const { store } = deps;
  const classes = new Map<string, Map<string, FakePlayer>>();
  let passphrase: string | null = null;
  const listeners = new Set<(s: AccountState) => void>();
  const state: AccountState = { ready: true, mode: 'device', player: null, remembered: null, sync: 'saved', keeps: false };
  const tell = () => listeners.forEach((fn) => fn(state));

  // a class to try things in, with made-up classmates
  let n = 7;
  const rand = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
  const demo = new Map<string, FakePlayer>();
  for (let i = 0; i < 11; i++) {
    const stamped = rand() > 0.3;
    const save = sanitiseCloud({ v: 1, stamps: stamped ? { 'campus-seesaw': { firstTry: Math.floor(rand() * 3) } } : {}, quests: rand() > 0.5 ? { herbs: { status: 'done', step: 1, got: [] } } : {}, scores: stamped ? { 'balance-rush': 15 + Math.floor(rand() * 11) * 15 } : {} });
    demo.set(randomNickname(rand), { pin: '1234', save, fails: 0, lockedUntil: 0, savedAt: Date.now() - Math.floor(rand() * 6e8) });
  }
  classes.set('TEST42', demo);

  const find = (classCode: string, nickname: string) => {
    const code = canonicalClassCode(classCode);
    const nick = canonicalNickname(nickname);
    const cls = code ? classes.get(code) : undefined;
    return { code, nick, cls, player: cls && nick ? cls.get(nick) : undefined };
  };
  const enter = (player: Player, save: CloudSave) => {
    store.switchTo(accountSlot(player.classCode, player.nickname));
    store.adopt(mergeSaves(store.cloud(), save));
    state.player = player;
    state.remembered = player;
    deps.onReplaced();
    tell();
  };
  store.subscribe(() => {
    const p = state.player;
    const row = p && classes.get(p.classCode)?.get(p.nickname);
    if (row) {
      row.save = sanitiseCloud(store.cloud());
      row.savedAt = Date.now();
    }
  });
  const teacherOk = (given: string): Fail | null => (passphrase === null ? fail('no-teacher') : given === passphrase ? null : fail('bad-passphrase'));

  return {
    state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    retry: () => later(undefined),
    checkClass(classCode) {
      const code = canonicalClassCode(classCode);
      const cls = code ? classes.get(code) : undefined;
      return later(cls && code ? ok({ classCode: code, players: [...cls.keys()].sort() }) : fail('no-class'));
    },
    nicknames(classCode) {
      const code = canonicalClassCode(classCode);
      const cls = code ? classes.get(code) : undefined;
      if (!cls) return later(fail('no-class'));
      const out: string[] = [];
      while (out.length < 3) {
        const nick = randomNickname(Math.random);
        if (!cls.has(nick) && !out.includes(nick)) out.push(nick);
      }
      return later(ok(out));
    },
    register(classCode, nickname, pin) {
      const { code, nick, cls, player } = find(classCode, nickname);
      if (!cls || !code) return later(fail('no-class'));
      if (!nick) return later(fail('bad-nickname'));
      if (player) return later(fail('taken'));
      if (!isPin(pin)) return later(fail('bad-pin'));
      const save = store.slot === SAVE_KEY ? sanitiseCloud(store.cloud()) : sanitiseCloud(null);
      cls.set(nick, { pin, save, fails: 0, lockedUntil: 0, savedAt: Date.now() });
      const guest = store.slot === SAVE_KEY;
      enter({ classCode: code, nickname: nick }, save);
      if (guest) store.wipe(SAVE_KEY);
      return later(ok({ classCode: code, nickname: nick }));
    },
    signIn(classCode, nickname, pin) {
      const { code, nick, cls, player } = find(classCode, nickname);
      if (!cls || !code) return later(fail('no-class'));
      if (!player || !nick) return later(fail('no-player'));
      const now = Date.now();
      if (player.lockedUntil > now) return later(fail('locked', { waitSeconds: Math.ceil((player.lockedUntil - now) / 1000) }));
      if (pin !== player.pin) {
        player.fails += 1;
        if (player.fails >= SIGNIN_LIMIT.tries) {
          player.fails = 0;
          player.lockedUntil = now + SIGNIN_LIMIT.waitSeconds * 1000;
          return later(fail('locked', { waitSeconds: SIGNIN_LIMIT.waitSeconds }));
        }
        return later(fail('wrong-pin', { triesLeft: SIGNIN_LIMIT.tries - player.fails }));
      }
      player.fails = 0;
      enter({ classCode: code, nickname: nick }, player.save);
      return later(ok({ classCode: code, nickname: nick }));
    },
    async signOut() {
      if (!state.player) return;
      state.player = null;
      store.switchTo(SAVE_KEY);
      deps.onReplaced();
      tell();
    },
    flush: () => Promise.resolve(),
    board(board) {
      const p = state.player;
      const cls = p && classes.get(p.classCode);
      if (!cls) return later(fail('signed-out'));
      const rows: Board['rows'] = [...cls.entries()].map(([nickname, row]) => ({ nickname, score: board === 'xp' ? row.save.xp : (row.save.scores[board] ?? 0) })).filter((r) => r.score > 0);
      rows.sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));
      return later(ok({ board, rows }));
    },
    teacher: {
      status: () => later(passphrase === null ? 'needs-setup' : 'ready'),
      setup(given) {
        if (passphrase !== null) return later(fail('not-allowed'));
        passphrase = given;
        return later(ok(true as const));
      },
      classes: (given) => later(teacherOk(given) ?? ok([...classes.entries()].map(([classCode, cls]) => ({ classCode, createdAt: Date.now() - 864e5, players: cls.size })))),
      create(given) {
        const bad = teacherOk(given);
        if (bad) return later(bad);
        const code = randomClassCode(Math.random);
        classes.set(code, new Map());
        return later(ok(code));
      },
      players(given, classCode) {
        const bad = teacherOk(given);
        if (bad) return later(bad);
        const cls = classes.get(canonicalClassCode(classCode) ?? '');
        if (!cls) return later(fail('no-class'));
        const rows: TeacherPlayer[] = [...cls.entries()].map(([nickname, row]) => ({ nickname, xp: row.save.xp, stamps: Object.keys(row.save.stamps), scores: { ...row.save.scores }, savedAt: row.savedAt }));
        return later(ok(rows.sort((a, b) => a.nickname.localeCompare(b.nickname))));
      },
      resetPin(given, classCode, nickname) {
        const bad = teacherOk(given);
        if (bad) return later(bad);
        const { player } = find(classCode, nickname);
        if (!player) return later(fail('no-player'));
        player.pin = String(1000 + Math.floor(Math.random() * 9000));
        player.fails = 0;
        player.lockedUntil = 0;
        return later(ok(player.pin));
      },
      remove(given, classCode, nickname) {
        const bad = teacherOk(given);
        if (bad) return later(bad);
        const { cls, nick } = find(classCode, nickname);
        if (!cls || !nick || !cls.delete(nick)) return later(fail('no-player'));
        return later(ok(true as const));
      },
      deleteClass(given, classCode) {
        const bad = teacherOk(given);
        if (bad) return later(bad);
        if (!classes.delete(canonicalClassCode(classCode) ?? '')) return later(fail('no-class'));
        return later(ok(true as const));
      },
    },
  };
}
