// The service's storage held in memory: for tests, and for classes kept on one device, where `persist`
// writes it into the browser's own storage after every change.
import type { ClassRow, LimitRow, PlayerRow, Store } from './store';

export interface Persist {
  load(): string | null;
  save(text: string): void;
}

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const key = (classCode: string, nickname: string): string => `${classCode}|${nickname}`;

export class MemoryStore implements Store {
  private classes = new Map<string, ClassRow>();
  private players = new Map<string, PlayerRow>();
  private limits = new Map<string, LimitRow>();
  private meta = new Map<string, string>();

  constructor(private persist?: Persist) {
    try {
      const text = persist?.load();
      if (!text) return;
      const d = JSON.parse(text) as { classes?: ClassRow[]; players?: PlayerRow[]; limits?: [string, LimitRow][]; meta?: [string, string][] };
      for (const c of d.classes ?? []) this.classes.set(c.code, c);
      for (const p of d.players ?? []) this.players.set(key(p.classCode, p.nickname), p);
      for (const [k, v] of d.limits ?? []) this.limits.set(k, v);
      for (const [k, v] of d.meta ?? []) this.meta.set(k, v);
    } catch {}
  }

  private changed(): void {
    if (!this.persist) return;
    try {
      this.persist.save(JSON.stringify({ classes: [...this.classes.values()], players: [...this.players.values()], limits: [...this.limits], meta: [...this.meta] }));
    } catch {}
  }

  async getClass(code: string): Promise<ClassRow | null> {
    return copy(this.classes.get(code) ?? null);
  }
  async insertClass(row: ClassRow): Promise<boolean> {
    if (this.classes.has(row.code)) return false;
    this.classes.set(row.code, copy(row));
    this.changed();
    return true;
  }
  async listClasses(): Promise<ClassRow[]> {
    return copy([...this.classes.values()]).sort((a, b) => a.createdAt - b.createdAt || a.code.localeCompare(b.code));
  }
  async deleteClass(code: string): Promise<void> {
    this.classes.delete(code);
    for (const [k, p] of this.players) if (p.classCode === code) this.players.delete(k);
    this.changed();
  }

  async getPlayer(classCode: string, nickname: string): Promise<PlayerRow | null> {
    return copy(this.players.get(key(classCode, nickname)) ?? null);
  }
  async insertPlayer(row: PlayerRow): Promise<boolean> {
    const k = key(row.classCode, row.nickname);
    if (this.players.has(k)) return false;
    this.players.set(k, copy(row));
    this.changed();
    return true;
  }
  async updatePlayer(row: PlayerRow): Promise<void> {
    const k = key(row.classCode, row.nickname);
    if (!this.players.has(k)) return;
    this.players.set(k, copy(row));
    this.changed();
  }
  async listPlayers(classCode: string): Promise<PlayerRow[]> {
    return copy([...this.players.values()].filter((p) => p.classCode === classCode)).sort((a, b) => a.nickname.localeCompare(b.nickname));
  }
  async deletePlayer(classCode: string, nickname: string): Promise<void> {
    this.players.delete(key(classCode, nickname));
    this.changed();
  }

  async getLimit(k: string): Promise<LimitRow | null> {
    return copy(this.limits.get(k) ?? null);
  }
  async putLimit(k: string, row: LimitRow): Promise<void> {
    this.limits.set(k, copy(row));
    this.changed();
  }
  async getMeta(k: string): Promise<string | null> {
    return this.meta.get(k) ?? null;
  }
  async putMeta(k: string, value: string): Promise<void> {
    this.meta.set(k, value);
    this.changed();
  }
}
