// The service's storage on a SQL database: Cloudflare D1 in the cloud, and Node's own SQLite on a computer
// (through sqlite.ts) for development and tests, so the same statements run in both. The tables are in
// ../schema.sql. Only the few parts of D1 that are used are declared here, so nothing from Cloudflare has to
// be installed to build or test the service.
import { sanitiseCloud, type CloudSave } from '../../shared/progress';
import type { ClassRow, LimitRow, PlayerRow, Store } from './store';

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: { changes?: number };
}

export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Like {
  prepare(sql: string): D1Statement;
  /** runs the statements in order as one transaction: all of them happen, or none */
  batch(statements: D1Statement[]): Promise<D1Result[]>;
}

interface ClassSql {
  code: string;
  created_at: number;
}

interface PlayerSql {
  class_code: string;
  nickname: string;
  pin_salt: string;
  pin_hash: string;
  epoch: number;
  fails: number;
  locked_until: number;
  save: string;
  saved_at: number;
}

const PLAYER_COLUMNS = 'class_code, nickname, pin_salt, pin_hash, epoch, fails, locked_until, save, saved_at';

function readSave(text: string): CloudSave {
  try {
    return sanitiseCloud(JSON.parse(text));
  } catch {
    return sanitiseCloud(null);
  }
}

const toClass = (r: ClassSql): ClassRow => ({ code: r.code, createdAt: Number(r.created_at) });

const toPlayer = (r: PlayerSql): PlayerRow => ({
  classCode: r.class_code,
  nickname: r.nickname,
  pinSalt: r.pin_salt,
  pinHash: r.pin_hash,
  epoch: Number(r.epoch),
  fails: Number(r.fails),
  lockedUntil: Number(r.locked_until),
  save: readSave(r.save),
  savedAt: Number(r.saved_at),
});

export class D1Store implements Store {
  constructor(private db: D1Like) {}

  async getClass(code: string): Promise<ClassRow | null> {
    const r = await this.db.prepare('SELECT code, created_at FROM classes WHERE code = ?').bind(code).first<ClassSql>();
    return r ? toClass(r) : null;
  }

  async insertClass(row: ClassRow): Promise<boolean> {
    const r = await this.db.prepare('INSERT INTO classes (code, created_at) VALUES (?, ?) ON CONFLICT (code) DO NOTHING').bind(row.code, row.createdAt).run();
    return r.meta.changes === 1;
  }

  async listClasses(): Promise<ClassRow[]> {
    const r = await this.db.prepare('SELECT code, created_at FROM classes').all<ClassSql>();
    return r.results.map(toClass).sort((a, b) => a.createdAt - b.createdAt || a.code.localeCompare(b.code));
  }

  async deleteClass(code: string): Promise<void> {
    // the players go first, in the same transaction, so this does not rely on the database enforcing the cascade
    await this.db.batch([this.db.prepare('DELETE FROM players WHERE class_code = ?').bind(code), this.db.prepare('DELETE FROM classes WHERE code = ?').bind(code)]);
  }

  async getPlayer(classCode: string, nickname: string): Promise<PlayerRow | null> {
    const r = await this.db.prepare(`SELECT ${PLAYER_COLUMNS} FROM players WHERE class_code = ? AND nickname = ?`).bind(classCode, nickname).first<PlayerSql>();
    return r ? toPlayer(r) : null;
  }

  async insertPlayer(row: PlayerRow): Promise<boolean> {
    const r = await this.db
      .prepare(`INSERT INTO players (${PLAYER_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (class_code, nickname) DO NOTHING`)
      .bind(row.classCode, row.nickname, row.pinSalt, row.pinHash, row.epoch, row.fails, row.lockedUntil, JSON.stringify(row.save), row.savedAt)
      .run();
    return r.meta.changes === 1;
  }

  async updatePlayer(row: PlayerRow): Promise<void> {
    await this.db
      .prepare('UPDATE players SET pin_salt = ?, pin_hash = ?, epoch = ?, fails = ?, locked_until = ?, save = ?, saved_at = ? WHERE class_code = ? AND nickname = ?')
      .bind(row.pinSalt, row.pinHash, row.epoch, row.fails, row.lockedUntil, JSON.stringify(row.save), row.savedAt, row.classCode, row.nickname)
      .run();
  }

  async listPlayers(classCode: string): Promise<PlayerRow[]> {
    const r = await this.db.prepare(`SELECT ${PLAYER_COLUMNS} FROM players WHERE class_code = ?`).bind(classCode).all<PlayerSql>();
    return r.results.map(toPlayer).sort((a, b) => a.nickname.localeCompare(b.nickname));
  }

  async deletePlayer(classCode: string, nickname: string): Promise<void> {
    await this.db.prepare('DELETE FROM players WHERE class_code = ? AND nickname = ?').bind(classCode, nickname).run();
  }

  async getLimit(key: string): Promise<LimitRow | null> {
    const r = await this.db.prepare('SELECT fails, locked_until FROM limits WHERE key = ?').bind(key).first<{ fails: number; locked_until: number }>();
    return r ? { fails: Number(r.fails), lockedUntil: Number(r.locked_until) } : null;
  }

  async putLimit(key: string, row: LimitRow): Promise<void> {
    await this.db
      .prepare('INSERT INTO limits (key, fails, locked_until) VALUES (?, ?, ?) ON CONFLICT (key) DO UPDATE SET fails = excluded.fails, locked_until = excluded.locked_until')
      .bind(key, row.fails, row.lockedUntil)
      .run();
  }

  async getMeta(key: string): Promise<string | null> {
    const r = await this.db.prepare('SELECT value FROM meta WHERE key = ?').bind(key).first<{ value: string }>();
    return r ? r.value : null;
  }

  async putMeta(key: string, value: string): Promise<void> {
    await this.db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').bind(key, value).run();
  }
}
