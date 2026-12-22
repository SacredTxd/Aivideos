// Rules for class codes, nicknames and PINs, used by both the game and the sign-in service (section 19 of the brief).
// Nothing here touches the page, the network or storage.

/** Class codes are six characters from an alphabet with no look-alikes (no I, L, O, 0 or 1). */
export const CLASS_CODE_LENGTH = 6;
export const CLASS_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const PIN_LENGTH = 4;
export const isPin = (text: unknown): text is string => typeof text === 'string' && /^\d{4}$/.test(text);

/** Sign-in attempts: this many wrong PINs, then a wait. */
export const SIGNIN_LIMIT = { tries: 5, waitSeconds: 60 } as const;
/** How long a sign-in lasts without the PIN being asked for again. */
export const SESSION_HOURS = 12;
export const MAX_PLAYERS_PER_CLASS = 60;
export const MAX_CLASSES = 200;

/**
 * Nicknames are always generated, never typed: two words and a number, such as "Curious Otter 42".
 * The lists hold only friendly words, so no real names and no rude words can reach a leaderboard.
 * Add words at the END of a list only: the service checks nicknames against these lists.
 */
export const NICK_ADJECTIVES = [
  'Atomic', 'Bold', 'Brave', 'Bright', 'Calm', 'Cheerful', 'Clever', 'Cosmic', 'Curious', 'Daring', 'Dazzling', 'Eager',
  'Electric', 'Gentle', 'Golden', 'Happy', 'Jolly', 'Keen', 'Kind', 'Lively', 'Lucky', 'Lunar', 'Magnetic', 'Mighty',
  'Nimble', 'Noble', 'Patient', 'Plucky', 'Polite', 'Quick', 'Quiet', 'Rapid', 'Shiny', 'Silver', 'Solar', 'Sparkly',
  'Speedy', 'Steady', 'Sunny', 'Super', 'Swift', 'Thoughtful', 'Tidy', 'Turbo', 'Wise', 'Witty', 'Zesty', 'Zippy',
] as const;

export const NICK_ANIMALS = [
  'Otter', 'Hornbill', 'Pangolin', 'Kingfisher', 'Tapir', 'Gecko', 'Dolphin', 'Turtle', 'Tiger', 'Panda', 'Koala', 'Falcon',
  'Eagle', 'Owl', 'Heron', 'Egret', 'Oriole', 'Sunbird', 'Parrot', 'Penguin', 'Seal', 'Whale', 'Orca', 'Dugong',
  'Seahorse', 'Starfish', 'Octopus', 'Crab', 'Firefly', 'Dragonfly', 'Butterfly', 'Beetle', 'Mantis', 'Cricket', 'Lynx', 'Leopard',
  'Jaguar', 'Fox', 'Wolf', 'Bear', 'Deer', 'Gazelle', 'Zebra', 'Giraffe', 'Rhino', 'Elephant', 'Lemur', 'Gibbon',
] as const;

const NICK_MIN = 10;
const NICK_MAX = 99;

/** A source of random numbers in [0, 1). Tests pass a seeded one. */
export type Rand = () => number;

const pick = <T>(list: readonly T[], rand: Rand): T => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];

export function randomNickname(rand: Rand): string {
  return `${pick(NICK_ADJECTIVES, rand)} ${pick(NICK_ANIMALS, rand)} ${NICK_MIN + Math.floor(rand() * (NICK_MAX - NICK_MIN + 1))}`;
}

/**
 * The nickname in its one true spelling, or null if the centre could never have generated it.
 * Upper and lower case and extra spaces are forgiven.
 */
export function canonicalNickname(text: unknown): string | null {
  if (typeof text !== 'string' || text.length > 40) return null;
  const m = /^\s*([a-z]+)\s+([a-z]+)\s+(\d{2})\s*$/i.exec(text);
  if (!m) return null;
  const adj = NICK_ADJECTIVES.find((a) => a.toLowerCase() === m[1].toLowerCase());
  const animal = NICK_ANIMALS.find((a) => a.toLowerCase() === m[2].toLowerCase());
  const n = Number(m[3]);
  if (!adj || !animal || n < NICK_MIN || n > NICK_MAX) return null;
  return `${adj} ${animal} ${n}`;
}

export function randomClassCode(rand: Rand): string {
  let out = '';
  for (let i = 0; i < CLASS_CODE_LENGTH; i++) out += pick([...CLASS_CODE_ALPHABET], rand);
  return out;
}

/** The class code as stored, or null if it cannot be one. Lower case, spaces and hyphens are forgiven. */
export function canonicalClassCode(text: unknown): string | null {
  if (typeof text !== 'string' || text.length > 20) return null;
  const code = text.replace(/[\s-]/g, '').toUpperCase();
  if (code.length !== CLASS_CODE_LENGTH) return null;
  for (const ch of code) if (!CLASS_CODE_ALPHABET.includes(ch)) return null;
  return code;
}
