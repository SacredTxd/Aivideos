-- Database for the virtual science centre's sign-in service (SQLite, as used by Cloudflare D1).
--
-- What is stored, and nothing more (section 19 of the build brief):
--   classes  the six-character class code and when the class was made
--   players  the class code, a generated nickname (two words and a number, never typed), a salted PIN hash,
--            counters for wrong PINs, the player's progress (stamps, quests, XP, badges, mini-game scores
--            and the character's look) and the time of the last save
--   limits   counters for wrong teacher passphrases
--   meta     the service's own settings: its signing key when none is configured, and a salted hash of
--            the teacher passphrase where the first visitor to the teacher page may set one
--
-- Nothing personal is stored: no names, email addresses, school IDs, free text, IP addresses or analytics.
--
-- Safe to apply more than once.

CREATE TABLE IF NOT EXISTS classes (
  code       TEXT    PRIMARY KEY,
  created_at INTEGER NOT NULL            -- milliseconds since 1970
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS players (
  class_code   TEXT    NOT NULL REFERENCES classes (code) ON DELETE CASCADE,
  nickname     TEXT    NOT NULL,
  pin_salt     TEXT    NOT NULL,
  pin_hash     TEXT    NOT NULL,           -- scheme$iterations$hash; the PIN itself is never stored
  epoch        INTEGER NOT NULL DEFAULT 0, -- goes up when the PIN is reset, which ends earlier sign-ins
  fails        INTEGER NOT NULL DEFAULT 0, -- wrong PINs in a row
  locked_until INTEGER NOT NULL DEFAULT 0, -- no sign-in before this time; 0 = not locked
  save         TEXT    NOT NULL,           -- the progress, as JSON
  saved_at     INTEGER NOT NULL,           -- milliseconds since 1970
  PRIMARY KEY (class_code, nickname)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS limits (
  key          TEXT    PRIMARY KEY,
  fails        INTEGER NOT NULL,
  locked_until INTEGER NOT NULL
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;
