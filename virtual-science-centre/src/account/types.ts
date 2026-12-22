// Sign-in as the rest of the game sees it (section 19 of the brief). A player is a class code and a generated
// nickname; nothing personal is asked for, kept or sent. The interface and the game talk to this and never to
// the service directly.
import type { ApiErrorCode, Board, TeacherPlayer, Transport } from '../../shared/protocol';
import type { ProgressStore, StorageLike } from '../progress/store';

/**
 * Where classes are kept:
 *  'cloud'  - on the sign-in service, so progress follows a player between devices
 *  'device' - in this browser only (no service is set up for this copy, e.g. the offline single file)
 *  'off'    - a service is set up but cannot be reached right now: guests only
 */
export type AccountMode = 'cloud' | 'device' | 'off';

export interface Player {
  classCode: string;
  nickname: string;
}

export interface Fail {
  ok: false;
  /** 'offline' = the service did not answer */
  error: ApiErrorCode | 'offline';
  /** wrong-pin: attempts left before a wait */
  triesLeft?: number;
  /** locked: seconds until another try is allowed */
  waitSeconds?: number;
}
export type Result<T> = { ok: true; value: T } | Fail;

export interface AccountState {
  /** false until the first look for the service has finished */
  ready: boolean;
  mode: AccountMode;
  /** who is signed in; null = playing as a guest */
  player: Player | null;
  /** the class code and nickname last used on this device, to fill in the sign-in form (never the PIN) */
  remembered: Player | null;
  /** 'saved' = everything is stored; 'saving' = a save is on its way; 'waiting' = the last save did not get through and will be tried again */
  sync: 'saved' | 'saving' | 'waiting';
  /** false where the browser gives no storage, so classes kept on this device last only until the page closes */
  keeps: boolean;
  /** set when the service ended the sign-in (the PIN was reset, the player was removed, or it ran out); cleared by the next sign-in */
  ended?: boolean;
}

export interface ClassSummary {
  classCode: string;
  /** milliseconds since 1970 */
  createdAt: number;
  players: number;
}

/** The teacher page's requests. Every call carries the passphrase; it is never stored. */
export interface TeacherApi {
  /** 'ready' = a passphrase exists; 'needs-setup' = none yet and this copy lets the first visitor set one; 'unavailable' = no service */
  status(): Promise<'ready' | 'needs-setup' | 'unavailable'>;
  setup(passphrase: string): Promise<Result<true>>;
  classes(passphrase: string): Promise<Result<ClassSummary[]>>;
  /** makes a class and returns its code */
  create(passphrase: string): Promise<Result<string>>;
  players(passphrase: string, classCode: string): Promise<Result<TeacherPlayer[]>>;
  /** gives the player a new PIN and returns it, for the teacher to pass on */
  resetPin(passphrase: string, classCode: string, nickname: string): Promise<Result<string>>;
  remove(passphrase: string, classCode: string, nickname: string): Promise<Result<true>>;
  deleteClass(passphrase: string, classCode: string): Promise<Result<true>>;
}

export interface Account {
  readonly state: AccountState;
  /** called after every change to state */
  subscribe(fn: (s: AccountState) => void): () => void;
  /** look for the service again (after 'off') */
  retry(): Promise<void>;
  /** does the class exist, and which nicknames are in it */
  checkClass(classCode: string): Promise<Result<{ classCode: string; players: string[] }>>;
  /** three unused nicknames to choose from; call again for three more */
  nicknames(classCode: string): Promise<Result<string[]>>;
  /** first sign-in. Progress made as a guest on this device moves into the new player. */
  register(classCode: string, nickname: string, pin: string): Promise<Result<Player>>;
  signIn(classCode: string, nickname: string, pin: string): Promise<Result<Player>>;
  /** back to playing as a guest; saves first if it can */
  signOut(): Promise<void>;
  /** save now instead of after the usual short wait (the game calls this when a station or a mini-game ends) */
  flush(): Promise<void>;
  /** a leaderboard for the signed-in player's class: 'xp' or a mini-game id. Guests get { ok: false, error: 'signed-out' }. */
  board(board: string): Promise<Result<Board>>;
  readonly teacher: TeacherApi;
}

export interface AccountDeps {
  store: ProgressStore;
  /** the browser's storage, or null where it is blocked */
  storage: StorageLike | null;
  /** the progress in the store was replaced (sign-in, sign-out, or progress arriving from another device): the game must read it again */
  onReplaced(): void;
  /** address of the sign-in service, or null when this copy has none */
  apiUrl: string | null;
  /** for tests: use this instead of the network or the in-page service */
  transport?: Transport;
  /** storage that lasts only as long as the tab, so a reload does not ask for the PIN again; left out = the browser's, where allowed */
  session?: StorageLike | null;
  /** for tests: timers that can be stepped by hand */
  timers?: { set(fn: () => void, ms: number): unknown; clear(id: unknown): void };
}
