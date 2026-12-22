// Node's built-in SQLite made to look like the few parts of Cloudflare D1 that d1.ts uses, so the local
// server and the tests run the very statements the cloud database will. Node only: never part of the page
// or the Worker.
import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { D1Like, D1Result, D1Statement } from './d1';

class Statement implements D1Statement {
  constructor(
    private db: DatabaseSync,
    private sql: string,
    private values: SQLInputValue[] = [],
  ) {}

  bind(...values: unknown[]): D1Statement {
    return new Statement(this.db, this.sql, values as SQLInputValue[]);
  }

  runNow(): D1Result {
    const r = this.db.prepare(this.sql).run(...this.values);
    return { results: [], success: true, meta: { changes: Number(r.changes) } };
  }

  async first<T = Record<string, unknown>>(): Promise<T | null> {
    const row = this.db.prepare(this.sql).get(...this.values);
    return row ? ({ ...row } as T) : null;
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const rows = this.db.prepare(this.sql).all(...this.values);
    return { results: rows.map((r) => ({ ...r }) as T), success: true, meta: {} };
  }

  async run(): Promise<D1Result> {
    return this.runNow();
  }
}

export interface LocalDatabase extends D1Like {
  close(): void;
}

/** Wraps an open database. As with D1, a batch is one transaction. */
export function asD1(db: DatabaseSync): LocalDatabase {
  return {
    prepare: (sql) => new Statement(db, sql),
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const out = statements.map((s) => (s as Statement).runNow());
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    close: () => db.close(),
  };
}

/**
 * Opens a database and makes sure the tables of schema.sql are there.
 * `path` is a file, or ':memory:' for one that lasts only while the program runs.
 */
export function openDatabase(path = ':memory:'): LocalDatabase {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  return asD1(db);
}
