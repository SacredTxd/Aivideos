// Sign-in for the game (section 19 of the brief): a class code, a nickname the centre makes up and a four-digit
// PIN. Nothing personal is asked for, kept or sent. Signed-in progress is kept in step with the sign-in
// service, so it follows the player to another device; guests need none of this and the game runs without it.
import { mergeSaves, sameSave, type CloudSave } from '../../shared/progress';
import type { ApiError, ApiPath, ApiRequest, ApiResponses, Session, Transport } from '../../shared/protocol';
import { canonicalClassCode, canonicalNickname } from '../../shared/rules';
import { SAVE_KEY, accountSlot, type StorageLike } from '../progress/store';
import { deviceTransport, remoteTransport } from './transport';
import type { Account, AccountDeps, AccountState, Fail, Player, Result, TeacherApi } from './types';

export type * from './types';

/** the class code and nickname last used on this device (never the PIN) */
export const REMEMBER_KEY = 'vsc.account';
/** the sign-in for this tab, so a reload does not ask for the PIN again; gone when the tab closes */
export const SESSION_KEY = 'vsc.session';

/** how long after a change the save is sent, so a burst of changes makes one request */
const SAVE_DELAY_MS = 1500;
/** waits between tries when a save does not get through */
const RETRY_MS = [5000, 15_000, 30_000, 60_000];

const fail = (error: Fail['error'], more: Partial<Fail> = {}): Fail => ({ ok: false, error, ...more });

function tabStorage(): StorageLike | null {
  try {
    const s = window.sessionStorage;
    s.setItem('vsc.probe', '1');
    s.removeItem('vsc.probe');
    return s;
  } catch {
    return null;
  }
}

export function createAccount(deps: AccountDeps): Account {
  const { store, storage } = deps;
  const tab = deps.session !== undefined ? deps.session : storage ? tabStorage() : null;
  const timers = deps.timers ?? { set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>) };
  const transport: Transport = deps.transport ?? (deps.apiUrl ? remoteTransport(deps.apiUrl) : deviceTransport(storage));
  /** true when the service is somewhere else and can be out of reach */
  const remote = !!deps.transport || !!deps.apiUrl;

  const listeners = new Set<(s: AccountState) => void>();
  const state: AccountState = { ready: false, mode: remote ? 'off' : 'device', player: null, remembered: readPlayer(storage, REMEMBER_KEY), sync: 'saved', keeps: remote || storage !== null };
  const tell = () => listeners.forEach((fn) => fn(state));

  let token: string | null = null;
  let teacherSetup = false;
  let teacherSet = false;

  /* ---------------- requests */

  async function call<P extends ApiPath>(path: P, body: ApiRequest<P>): Promise<Result<ApiResponses[P]>> {
    try {
      const res = await transport(path, body);
      if (res.status === 200) return { ok: true, value: res.body as ApiResponses[P] };
      // a fault on the service's side is the same to the player as no answer: nothing is lost, and it is tried again
      if (res.status >= 500) return fail('offline');
      const e = (res.body ?? {}) as Partial<ApiError>;
      return fail(e.error ?? 'bad-request', { triesLeft: e.triesLeft, waitSeconds: e.waitSeconds });
    } catch {
      return fail('offline');
    }
  }

  async function look(): Promise<void> {
    const h = await call('health', {});
    if (h.ok) {
      state.mode = h.value.storage;
      teacherSet = h.value.teacher;
      teacherSetup = h.value.teacherSetup;
    } else state.mode = 'off';
  }

  /* ---------------- keeping progress in step with the service */

  let timer: unknown = null;
  let dirty = false;
  let pushing: Promise<void> | null = null;
  let tries = 0;
  /** true while this file itself writes to the store, so its own writes are not sent straight back */
  let quiet = false;

  function plan(ms: number): void {
    if (timer !== null) timers.clear(timer);
    timer = timers.set(() => {
      timer = null;
      void push();
    }, ms);
  }

  function setSync(sync: AccountState['sync']): void {
    if (state.sync === sync) return;
    state.sync = sync;
    tell();
  }

  /** Put this progress into the store without sending it straight back. True if it changed anything. */
  function take(save: CloudSave): boolean {
    if (sameSave(save, store.cloud())) return false;
    quiet = true;
    try {
      store.adopt(save);
    } finally {
      quiet = false;
    }
    return true;
  }

  function push(): Promise<void> {
    if (pushing) return pushing;
    if (!token) return Promise.resolve();
    const mine = token;
    if (timer !== null) {
      timers.clear(timer);
      timer = null;
    }
    dirty = false;
    setSync('saving');
    pushing = (async () => {
      const sent = store.cloud();
      const res = await call('save', { token: mine, save: sent as unknown as Record<string, unknown> });
      pushing = null;
      if (token !== mine) return; // signed out, or someone else signed in, while the request was away
      if (!res.ok) {
        if (res.error === 'signed-out' || res.error === 'no-player' || res.error === 'no-class') return leave(true);
        dirty = true;
        setSync('waiting');
        plan(RETRY_MS[Math.min(tries++, RETRY_MS.length - 1)]);
        return;
      }
      tries = 0;
      // the service's copy holds everything saved from any device; add whatever was done here while the request was away
      const now = store.cloud();
      const merged = mergeSaves(res.value.save, now);
      const brought = !sameSave(merged, now);
      if (brought) {
        take(merged);
        deps.onReplaced();
      }
      // only what changed here since the request left is sent again; the service may rightly have dropped something
      // (a score no game could reach), and sending that again would never end
      if (dirty) {
        plan(SAVE_DELAY_MS);
        setSync('saving');
      } else setSync('saved');
    })();
    return pushing;
  }

  store.subscribe(() => {
    if (!token || quiet) return;
    dirty = true;
    if (!pushing) {
      setSync('saving');
      plan(SAVE_DELAY_MS);
    }
  });

  /* ---------------- signing in and out */

  function enter(s: Session, fresh: boolean): Player {
    const player: Player = { classCode: s.classCode, nickname: s.nickname };
    const slot = accountSlot(player.classCode, player.nickname);
    const fromGuest = store.slot === SAVE_KEY;
    token = s.token;
    tries = 0;
    dirty = false;
    quiet = true;
    try {
      // a new player starts from what the service stored (the guest's progress went with the request), never from
      // an old copy that this device may still hold under the same nickname
      if (fresh && store.slot !== slot) store.wipe(slot);
      store.switchTo(slot);
      // what this device holds for the player may include progress that never reached the service
      store.adopt(fresh ? s.save : mergeSaves(store.cloud(), s.save));
      if (fresh && fromGuest) store.wipe(SAVE_KEY);
    } finally {
      quiet = false;
    }
    state.player = player;
    state.remembered = player;
    state.ended = false;
    writeJson(storage, REMEMBER_KEY, player);
    writeJson(tab, SESSION_KEY, { ...player, token: s.token });
    if (!sameSave(store.cloud(), s.save)) {
      dirty = true;
      plan(0);
      state.sync = 'saving';
    } else state.sync = 'saved';
    deps.onReplaced();
    tell();
    return player;
  }

  /** Back to the guest's progress. `ended`: the service ended the sign-in, the player did not ask. */
  function leave(ended: boolean): void {
    if (timer !== null) timers.clear(timer);
    timer = null;
    token = null;
    dirty = false;
    try {
      tab?.removeItem(SESSION_KEY);
    } catch {}
    if (!state.player) return;
    state.player = null;
    state.sync = 'saved';
    state.ended = ended;
    quiet = true;
    try {
      store.switchTo(SAVE_KEY);
    } finally {
      quiet = false;
    }
    deps.onReplaced();
    tell();
  }

  /** After a reload in the same tab: carry on as the same player without asking for the PIN again. */
  async function resume(): Promise<void> {
    const kept = readJson(tab, SESSION_KEY) as { classCode?: unknown; nickname?: unknown; token?: unknown } | null;
    const classCode = canonicalClassCode(kept?.classCode);
    const nickname = canonicalNickname(kept?.nickname);
    if (!kept || !classCode || !nickname || typeof kept.token !== 'string') return;
    const slot = accountSlot(classCode, nickname);
    const held = store.peek(slot);
    const res = await call('save', { token: kept.token, save: held as unknown as Record<string, unknown> });
    if (res.ok) enter({ token: kept.token, classCode, nickname, save: res.value.save, savedAt: res.value.savedAt }, false);
    else if (res.error !== 'offline')
      try {
        tab?.removeItem(SESSION_KEY);
      } catch {}
  }

  const started = (async () => {
    await look();
    if (state.mode !== 'off') await resume();
    state.ready = true;
    tell();
  })();

  const ok = <T>(value: T): Result<T> => ({ ok: true, value });
  const teacher: TeacherApi = {
    async status() {
      await started;
      await look();
      tell();
      if (state.mode === 'off') return 'unavailable';
      return teacherSet ? 'ready' : teacherSetup ? 'needs-setup' : 'unavailable';
    },
    async setup(passphrase) {
      const r = await call('teacher/setup', { passphrase });
      return r.ok ? ok(true as const) : r;
    },
    async classes(passphrase) {
      const r = await call('teacher/classes', { passphrase });
      return r.ok ? ok(r.value.classes) : r;
    },
    async create(passphrase) {
      const r = await call('teacher/create', { passphrase });
      return r.ok ? ok(r.value.classCode) : r;
    },
    async players(passphrase, classCode) {
      const r = await call('teacher/class', { passphrase, classCode });
      return r.ok ? ok(r.value.players) : r;
    },
    async resetPin(passphrase, classCode, nickname) {
      const r = await call('teacher/reset-pin', { passphrase, classCode, nickname });
      return r.ok ? ok(r.value.pin) : r;
    },
    async remove(passphrase, classCode, nickname) {
      const r = await call('teacher/remove', { passphrase, classCode, nickname });
      return r.ok ? ok(true as const) : r;
    },
    async deleteClass(passphrase, classCode) {
      const r = await call('teacher/delete-class', { passphrase, classCode });
      return r.ok ? ok(true as const) : r;
    },
  };

  return {
    state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    async retry() {
      await started;
      await look();
      if (state.mode !== 'off' && !state.player) await resume();
      tell();
    },
    async checkClass(classCode) {
      const code = canonicalClassCode(classCode);
      if (!code) return fail('no-class');
      const r = await call('class/check', { classCode: code });
      return r.ok ? ok({ classCode: code, players: r.value.players }) : r;
    },
    async nicknames(classCode) {
      const r = await call('nicknames', { classCode });
      return r.ok ? ok(r.value.nicknames) : r;
    },
    async register(classCode, nickname, pin) {
      if (state.player) await this.signOut();
      // progress made as a guest on this device moves into the new player
      const guest = store.slot === SAVE_KEY ? store.cloud() : undefined;
      const r = await call('register', { classCode, nickname, pin, ...(guest ? { save: guest as unknown as Record<string, unknown> } : {}) });
      return r.ok ? ok(enter(r.value, true)) : r;
    },
    async signIn(classCode, nickname, pin) {
      if (state.player) await this.signOut();
      const r = await call('signin', { classCode, nickname, pin });
      return r.ok ? ok(enter(r.value, false)) : r;
    },
    async signOut() {
      if (!state.player) return;
      if (dirty || timer !== null || pushing) await push();
      leave(false);
    },
    async flush() {
      if (token && (dirty || timer !== null || pushing)) await push();
    },
    async board(board) {
      if (!token) return fail('signed-out');
      if (dirty || timer !== null || pushing) await push();
      if (!token) return fail('signed-out');
      const r = await call('board', { token, board });
      return r.ok ? ok(r.value) : r;
    },
    teacher,
  };
}

function readJson(storage: StorageLike | null, key: string): unknown {
  try {
    const text = storage?.getItem(key);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

function writeJson(storage: StorageLike | null, key: string, value: unknown): void {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {}
}

function readPlayer(storage: StorageLike | null, key: string): Player | null {
  const raw = readJson(storage, key) as { classCode?: unknown; nickname?: unknown } | null;
  const classCode = canonicalClassCode(raw?.classCode);
  const nickname = canonicalNickname(raw?.nickname);
  return classCode && nickname ? { classCode, nickname } : null;
}
