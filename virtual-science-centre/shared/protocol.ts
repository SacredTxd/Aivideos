// Every request the game can send to the sign-in service, and what comes back. The game and the service both
// build from this file, so they cannot drift apart. The request shapes are strict: a request with any field
// that is not listed here is refused, which is how "no personal data" is enforced (section 19 of the brief).
import { z } from 'zod';
import type { CloudSave } from './progress';

/** Bumped when requests change in a way older pages cannot follow. */
export const API_VERSION = 1;

const classCode = z.string().max(20);
const nickname = z.string().max(40);
const pin = z.string().max(8);
const token = z.string().max(400);
const passphrase = z.string().min(1).max(200);
/** checked field by field by sanitiseCloud; here only "an object" */
const save = z.record(z.string(), z.unknown());

export const REQUESTS = {
  /** is the service there, and where does it keep classes */
  health: z.strictObject({}),
  /** does this class exist, and who is in it (nicknames only) */
  'class/check': z.strictObject({ classCode }),
  /** three unused nicknames to choose from */
  nicknames: z.strictObject({ classCode }),
  /** first sign-in: take a nickname and set a PIN. `save` carries progress made as a guest on this device. */
  register: z.strictObject({ classCode, nickname, pin, save: save.optional() }),
  signin: z.strictObject({ classCode, nickname, pin }),
  /** store progress; the answer is the stored progress, combined with anything saved from another device */
  save: z.strictObject({ token, save }),
  /** a leaderboard for the signed-in player's own class: 'xp' or a mini-game id */
  board: z.strictObject({ token, board: z.string().max(48) }),
  /** set the teacher passphrase the first time (only where classes are kept on this device) */
  'teacher/setup': z.strictObject({ passphrase }),
  'teacher/classes': z.strictObject({ passphrase }),
  'teacher/create': z.strictObject({ passphrase }),
  'teacher/class': z.strictObject({ passphrase, classCode }),
  'teacher/reset-pin': z.strictObject({ passphrase, classCode, nickname }),
  'teacher/remove': z.strictObject({ passphrase, classCode, nickname }),
  'teacher/delete-class': z.strictObject({ passphrase, classCode }),
} as const;

export type ApiPath = keyof typeof REQUESTS;
export type ApiRequest<P extends ApiPath> = z.infer<(typeof REQUESTS)[P]>;
export const API_PATHS = Object.keys(REQUESTS) as ApiPath[];

/** The only field names a request may carry, for each path. */
export const REQUEST_FIELDS: Record<ApiPath, string[]> = Object.fromEntries(API_PATHS.map((p) => [p, Object.keys(REQUESTS[p].shape)])) as Record<ApiPath, string[]>;

export type ApiErrorCode =
  | 'bad-request' // unknown path, unknown field or wrong type
  | 'no-class' // no class has this code
  | 'no-player' // no such nickname in the class
  | 'bad-nickname' // not a nickname the centre generates
  | 'taken' // someone in the class already has this nickname
  | 'bad-pin' // not four digits
  | 'wrong-pin'
  | 'locked' // too many wrong tries; wait
  | 'class-full'
  | 'signed-out' // the sign-in has run out or was ended by a PIN reset
  | 'bad-passphrase'
  | 'no-teacher' // no teacher passphrase has been set
  | 'not-allowed'
  | 'too-many'; // the limit on classes is reached

export interface ApiError {
  error: ApiErrorCode;
  /** wrong-pin: attempts left before a wait */
  triesLeft?: number;
  /** locked: seconds until another try is allowed */
  waitSeconds?: number;
}

export interface Session {
  token: string;
  classCode: string;
  nickname: string;
  save: CloudSave;
  /** time of the last save, in milliseconds since 1970 */
  savedAt: number;
}

export interface BoardRow {
  nickname: string;
  score: number;
}

export interface Board {
  board: string;
  /** best first; players with no score yet are left out */
  rows: BoardRow[];
}

export interface TeacherPlayer {
  nickname: string;
  xp: number;
  /** ids of the stations stamped */
  stamps: string[];
  scores: Record<string, number>;
  savedAt: number;
}

export interface ApiResponses {
  /** teacher: a teacher passphrase exists; teacherSetup: none yet, and the first visitor to the teacher page may set one */
  health: { ok: true; v: number; storage: 'cloud' | 'device'; teacher: boolean; teacherSetup: boolean };
  'class/check': { players: string[] };
  nicknames: { nicknames: string[] };
  register: Session;
  signin: Session;
  save: { save: CloudSave; savedAt: number };
  board: Board;
  'teacher/setup': { ok: true };
  'teacher/classes': { classes: { classCode: string; createdAt: number; players: number }[] };
  'teacher/create': { classCode: string };
  'teacher/class': { classCode: string; players: TeacherPlayer[] };
  'teacher/reset-pin': { pin: string };
  'teacher/remove': { ok: true };
  'teacher/delete-class': { ok: true };
}

/** What the service answers: an HTTP status and a JSON body (an ApiError when status is 400 or more). */
export interface ApiResult {
  status: number;
  body: unknown;
}

/** Sends one request to the service, wherever it runs: over the network, or inside the page for classes kept on the device. */
export type Transport = (path: ApiPath, body: unknown) => Promise<ApiResult>;
