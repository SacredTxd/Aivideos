// The sign-in service itself: class codes, generated nicknames, PINs, cloud saves, class leaderboards and the
// teacher page's requests (sections 18 and 19 of the brief). It knows nothing about HTTP or where the data
// lives: worker.ts runs it on Cloudflare, node.ts on a computer for development and tests, and the game runs
// it inside the page for classes kept on one device. Every request is checked against shared/protocol.ts,
// and a request with a field that is not listed there is refused.
import { dropImpossibleScores, emptyCloudSave, mergeSaves, sanitiseCloud } from '../../shared/progress';
import { API_VERSION, REQUESTS, type ApiError, type ApiErrorCode, type ApiPath, type ApiRequest, type ApiResponses, type ApiResult, type Session } from '../../shared/protocol';
import { MAX_CLASSES, MAX_PLAYERS_PER_CLASS, SESSION_HOURS, SIGNIN_LIMIT, canonicalClassCode, canonicalNickname, isPin, randomClassCode, randomNickname } from '../../shared/rules';
import { checkSecret, fromB64, hashSecret, randomToken, randomUnit, safeEqual, sign, toB64, utf8 } from './crypto';
import type { ApiDeps, PlayerRow } from './store';

const STATUS: Record<ApiErrorCode, number> = {
  'bad-request': 400,
  'no-class': 404,
  'no-player': 404,
  'bad-nickname': 400,
  taken: 409,
  'bad-pin': 400,
  'wrong-pin': 401,
  locked: 429,
  'class-full': 409,
  'signed-out': 401,
  'bad-passphrase': 401,
  'no-teacher': 403,
  'not-allowed': 403,
  'too-many': 409,
};

class Refused {
  constructor(
    readonly error: ApiErrorCode,
    readonly more: Partial<ApiError> = {},
  ) {}
}

export interface Api {
  /** path as in shared/protocol.ts (for example 'signin'), body as parsed JSON */
  call(path: string, body: unknown): Promise<ApiResult>;
}

type Handlers = { [P in ApiPath]: (req: ApiRequest<P>) => Promise<ApiResponses[P]> };

export function createApi(deps: ApiDeps): Api {
  const { store, now } = deps;
  let secret: string | null = deps.secret ?? null;

  async function key(): Promise<string> {
    if (secret) return secret;
    let s = await store.getMeta('secret');
    if (!s) {
      s = randomToken();
      await store.putMeta('secret', s);
    }
    return (secret = s);
  }

  /* ---------------- sign-in tokens: who, which PIN epoch, until when; signed, so they cannot be made up */

  async function tokenFor(p: PlayerRow): Promise<string> {
    const body = toB64(utf8(JSON.stringify({ c: p.classCode, n: p.nickname, e: p.epoch, x: now() + SESSION_HOURS * 3_600_000 })));
    return `${body}.${sign(await key(), body)}`;
  }

  async function who(token: string): Promise<PlayerRow> {
    const [body, mark, extra] = token.split('.');
    const bytes = body && mark && extra === undefined && safeEqual(mark, sign(await key(), body)) ? fromB64(body) : null;
    if (!bytes) throw new Refused('signed-out');
    let t: { c?: unknown; n?: unknown; e?: unknown; x?: unknown };
    try {
      t = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      throw new Refused('signed-out');
    }
    if (typeof t.c !== 'string' || typeof t.n !== 'string' || typeof t.x !== 'number' || t.x <= now()) throw new Refused('signed-out');
    const row = await store.getPlayer(t.c, t.n);
    if (!row || row.epoch !== t.e) throw new Refused('signed-out');
    return row;
  }

  const session = async (p: PlayerRow): Promise<Session> => ({ token: await tokenFor(p), classCode: p.classCode, nickname: p.nickname, save: p.save, savedAt: p.savedAt });

  async function classOf(text: string): Promise<string> {
    const code = canonicalClassCode(text);
    if (!code || !(await store.getClass(code))) throw new Refused('no-class');
    return code;
  }

  /* ---------------- the teacher passphrase */

  const teacherSet = async (): Promise<boolean> => !!deps.teacherPassphrase || !!(await store.getMeta('teacher'));

  async function teacher(passphrase: string): Promise<void> {
    const limit = await store.getLimit('teacher');
    if (limit && limit.lockedUntil > now()) throw new Refused('locked', { waitSeconds: Math.ceil((limit.lockedUntil - now()) / 1000) });
    let ok: boolean;
    if (deps.teacherPassphrase) {
      const k = await key();
      ok = safeEqual(sign(k, passphrase), sign(k, deps.teacherPassphrase));
    } else {
      const stored = await store.getMeta('teacher');
      if (!stored) throw new Refused('no-teacher');
      const cut = stored.indexOf('|');
      ok = await checkSecret(passphrase, stored.slice(0, cut), stored.slice(cut + 1));
    }
    if (ok) {
      if (limit?.fails) await store.putLimit('teacher', { fails: 0, lockedUntil: 0 });
      return;
    }
    const fails = (limit?.fails ?? 0) + 1;
    if (fails >= SIGNIN_LIMIT.tries) {
      await store.putLimit('teacher', { fails: 0, lockedUntil: now() + SIGNIN_LIMIT.waitSeconds * 1000 });
      throw new Refused('locked', { waitSeconds: SIGNIN_LIMIT.waitSeconds });
    }
    await store.putLimit('teacher', { fails, lockedUntil: 0 });
    throw new Refused('bad-passphrase', { triesLeft: SIGNIN_LIMIT.tries - fails });
  }

  async function playerOf(classText: string, nickText: string): Promise<PlayerRow> {
    const code = await classOf(classText);
    const nick = canonicalNickname(nickText);
    const row = nick ? await store.getPlayer(code, nick) : null;
    if (!row) throw new Refused('no-player');
    return row;
  }

  const handlers: Handlers = {
    async health() {
      const teacher = await teacherSet();
      return { ok: true, v: API_VERSION, storage: deps.storage, teacher, teacherSetup: !teacher && deps.allowTeacherSetup };
    },

    async 'class/check'({ classCode }) {
      const code = await classOf(classCode);
      return { players: (await store.listPlayers(code)).map((p) => p.nickname) };
    },

    async nicknames({ classCode }) {
      const code = await classOf(classCode);
      const taken = new Set((await store.listPlayers(code)).map((p) => p.nickname));
      const out: string[] = [];
      for (let i = 0; i < 200 && out.length < 3; i++) {
        const nick = randomNickname(randomUnit);
        if (!taken.has(nick) && !out.includes(nick)) out.push(nick);
      }
      return { nicknames: out };
    },

    async register({ classCode, nickname, pin, save }) {
      const code = await classOf(classCode);
      const nick = canonicalNickname(nickname);
      if (!nick) throw new Refused('bad-nickname');
      if (!isPin(pin)) throw new Refused('bad-pin');
      if ((await store.listPlayers(code)).length >= MAX_PLAYERS_PER_CLASS) throw new Refused('class-full');
      const pinSalt = randomToken(16);
      const row: PlayerRow = {
        classCode: code,
        nickname: nick,
        pinSalt,
        pinHash: await hashSecret(pin, pinSalt),
        epoch: 0,
        fails: 0,
        lockedUntil: 0,
        save: save ? dropImpossibleScores(sanitiseCloud(save)) : emptyCloudSave(),
        savedAt: now(),
      };
      if (!(await store.insertPlayer(row))) throw new Refused('taken');
      return session(row);
    },

    async signin({ classCode, nickname, pin }) {
      const row = await playerOf(classCode, nickname);
      if (row.lockedUntil > now()) throw new Refused('locked', { waitSeconds: Math.ceil((row.lockedUntil - now()) / 1000) });
      if (!isPin(pin) || !(await checkSecret(pin, row.pinSalt, row.pinHash))) {
        const fails = row.fails + 1;
        if (fails >= SIGNIN_LIMIT.tries) {
          await store.updatePlayer({ ...row, fails: 0, lockedUntil: now() + SIGNIN_LIMIT.waitSeconds * 1000 });
          throw new Refused('locked', { waitSeconds: SIGNIN_LIMIT.waitSeconds });
        }
        await store.updatePlayer({ ...row, fails });
        throw new Refused('wrong-pin', { triesLeft: SIGNIN_LIMIT.tries - fails });
      }
      if (row.fails || row.lockedUntil) {
        row.fails = 0;
        row.lockedUntil = 0;
        await store.updatePlayer(row);
      }
      return session(row);
    },

    async save({ token, save }) {
      const row = await who(token);
      // nothing earned on any device is lost: what arrives is combined with what is stored, and XP is worked out again here
      row.save = mergeSaves(row.save, dropImpossibleScores(sanitiseCloud(save)));
      row.savedAt = now();
      await store.updatePlayer(row);
      return { save: row.save, savedAt: row.savedAt };
    },

    async board({ token, board }) {
      const me = await who(token);
      const rows = (await store.listPlayers(me.classCode))
        .map((p) => ({ nickname: p.nickname, score: board === 'xp' ? p.save.xp : (p.save.scores[board] ?? 0) }))
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));
      return { board, rows };
    },

    async 'teacher/setup'({ passphrase }) {
      if (!deps.allowTeacherSetup || (await teacherSet())) throw new Refused('not-allowed');
      if (passphrase.trim().length < 6) throw new Refused('bad-passphrase');
      const salt = randomToken(16);
      await store.putMeta('teacher', `${salt}|${await hashSecret(passphrase, salt)}`);
      return { ok: true };
    },

    async 'teacher/classes'({ passphrase }) {
      await teacher(passphrase);
      const out = [];
      for (const c of await store.listClasses()) out.push({ classCode: c.code, createdAt: c.createdAt, players: (await store.listPlayers(c.code)).length });
      return { classes: out };
    },

    async 'teacher/create'({ passphrase }) {
      await teacher(passphrase);
      if ((await store.listClasses()).length >= MAX_CLASSES) throw new Refused('too-many');
      for (let i = 0; i < 20; i++) {
        const code = randomClassCode(randomUnit);
        if (await store.insertClass({ code, createdAt: now() })) return { classCode: code };
      }
      throw new Refused('too-many');
    },

    async 'teacher/class'({ passphrase, classCode }) {
      await teacher(passphrase);
      const code = await classOf(classCode);
      const players = (await store.listPlayers(code)).map((p) => ({ nickname: p.nickname, xp: p.save.xp, stamps: Object.keys(p.save.stamps), scores: p.save.scores, savedAt: p.savedAt }));
      return { classCode: code, players };
    },

    async 'teacher/reset-pin'({ passphrase, classCode, nickname }) {
      await teacher(passphrase);
      const row = await playerOf(classCode, nickname);
      const pin = String(Math.floor(randomUnit() * 10_000)).padStart(4, '0');
      row.pinSalt = randomToken(16);
      row.pinHash = await hashSecret(pin, row.pinSalt);
      row.epoch += 1; // ends every sign-in made with the old PIN
      row.fails = 0;
      row.lockedUntil = 0;
      await store.updatePlayer(row);
      return { pin };
    },

    async 'teacher/remove'({ passphrase, classCode, nickname }) {
      await teacher(passphrase);
      const row = await playerOf(classCode, nickname);
      await store.deletePlayer(row.classCode, row.nickname);
      return { ok: true };
    },

    async 'teacher/delete-class'({ passphrase, classCode }) {
      await teacher(passphrase);
      await store.deleteClass(await classOf(classCode));
      return { ok: true };
    },
  };

  return {
    async call(path, body) {
      if (!Object.hasOwn(REQUESTS, path)) return { status: 404, body: { error: 'bad-request' } satisfies ApiError };
      const p = path as ApiPath;
      const parsed = REQUESTS[p].safeParse(body);
      if (!parsed.success) return { status: 400, body: { error: 'bad-request' } satisfies ApiError };
      try {
        return { status: 200, body: await (handlers[p] as (req: unknown) => Promise<unknown>)(parsed.data) };
      } catch (e) {
        if (e instanceof Refused) return { status: STATUS[e.error], body: { error: e.error, ...e.more } satisfies ApiError };
        throw e;
      }
    },
  };
}
