// What the sign-in service keeps, and nothing more (section 19 of the brief): class codes, nicknames, salted PIN
// hashes, progress and the time of the last save. No names, email addresses, school IDs, free text or IP addresses.
// The service is written against this interface, so the same code runs on a SQL database in the cloud, on a
// file during development, and inside the page for classes kept on one device.
import type { CloudSave } from '../../shared/progress';

export interface ClassRow {
  code: string;
  /** milliseconds since 1970 */
  createdAt: number;
}

export interface PlayerRow {
  classCode: string;
  nickname: string;
  pinSalt: string;
  pinHash: string;
  /** goes up when the PIN is reset, which ends every sign-in made before */
  epoch: number;
  /** wrong PINs in a row */
  fails: number;
  /** no sign-in is accepted before this time (milliseconds since 1970); 0 = not locked */
  lockedUntil: number;
  save: CloudSave;
  savedAt: number;
}

export interface LimitRow {
  fails: number;
  lockedUntil: number;
}

export interface Store {
  getClass(code: string): Promise<ClassRow | null>;
  /** false if the code is already in use */
  insertClass(row: ClassRow): Promise<boolean>;
  listClasses(): Promise<ClassRow[]>;
  /** removes the class and every player in it */
  deleteClass(code: string): Promise<void>;

  getPlayer(classCode: string, nickname: string): Promise<PlayerRow | null>;
  /** false if the nickname is already taken in that class */
  insertPlayer(row: PlayerRow): Promise<boolean>;
  /** replaces the stored row for this class code and nickname */
  updatePlayer(row: PlayerRow): Promise<void>;
  listPlayers(classCode: string): Promise<PlayerRow[]>;
  deletePlayer(classCode: string, nickname: string): Promise<void>;

  /** counters for rate limits that do not belong to one player (the teacher passphrase) */
  getLimit(key: string): Promise<LimitRow | null>;
  putLimit(key: string, row: LimitRow): Promise<void>;

  /** small settings the service keeps for itself, such as its signing key where no secret is configured */
  getMeta(key: string): Promise<string | null>;
  putMeta(key: string, value: string): Promise<void>;
}

/** What the service needs from wherever it runs. */
export interface ApiDeps {
  store: Store;
  /** 'cloud' for a hosted database, 'device' for classes kept in one browser */
  storage: 'cloud' | 'device';
  /** the current time in milliseconds since 1970 */
  now(): number;
  /** key for signing sign-in tokens; when absent the service makes one and keeps it in the store's meta */
  secret?: string;
  /** the teacher passphrase as configured by the host; when absent it can be set once through teacher/setup, if allowed */
  teacherPassphrase?: string;
  /** true where the first visitor to the teacher page may set the passphrase (classes kept on one device, local development) */
  allowTeacherSetup: boolean;
}
