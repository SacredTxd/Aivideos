// The part of a player's progress that follows a sign-in between devices, and the rules for checking and
// combining it. Used by the game and by the sign-in service. Nothing personal is in it (section 19 of the brief):
// stamps, quests, XP, badges, places visited, films and rides, mini-game scores and the character's look.
import { BADGES, MEDAL_XP, MINIGAMES, QUESTS, XP, type Medal, type MiniGame } from '../src/game/data';

export interface QuestSave {
  status: 'active' | 'done';
  /** index of the current step */
  step: number;
  /** targets of the current step already reached */
  got: string[];
}

export const LOOK_KEYS = ['skin', 'hair', 'hairColour', 'headwear', 'glasses', 'outfit', 'topColour', 'bottomColour'] as const;
/** The character's look as indices into the designer's option lists. */
export type SavedLook = Record<(typeof LOOK_KEYS)[number], number>;

export interface CloudSave {
  v: 1;
  /** station id -> how many checks were right at the first attempt */
  stamps: Record<string, { firstTry: number }>;
  quests: Record<string, QuestSave>;
  xp: number;
  badges: string[];
  /** the parts of the museum the student has walked into */
  halls: string[];
  /** rides, films, jobs and sights of the VISITS list (src/game/data.ts) that have been done once, so that a quest given later knows of them */
  seen: string[];
  /** mini-game id -> personal best */
  scores: Record<string, number>;
  look: SavedLook | null;
}

export const emptyCloudSave = (): CloudSave => ({ v: 1, stamps: {}, quests: {}, xp: 0, badges: [], halls: [], seen: [], scores: {}, look: null });

const ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
const LIMIT = { stamps: 400, quests: 100, badges: 100, halls: 40, seen: 200, scores: 50, got: 60, firstTry: 10, step: 60, look: 63, score: 1_000_000 };
const isId = (v: unknown): v is string => typeof v === 'string' && ID.test(v);
const int = (v: unknown, max: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : null);

/** Stations that have moved to another part of the museum since saves were first made: the id they had, and the one they have now. */
export const RENAMED: Record<string, string> = { 'camp-campfire': 'beach-campfire' };

/**
 * Brings the stamps and quests of an older save up to date, in place, so that nothing done under an old id is lost. Every
 * save that is read goes through here, on the device and in the sign-in service. A save that is up to date is not changed.
 */
export function carryOver(save: Pick<CloudSave, 'stamps' | 'quests'>): void {
  const { stamps, quests } = save;
  // “Come back after dark” had the campfire as its second step, and now goes straight on to the singing place. An older save
  // that is past the campfire (it holds that stamp under its old id) is one step less far along the quest as it is now.
  const dusk = quests['camp-after-dark'];
  if (stamps['camp-campfire'] && dusk?.status === 'active' && dusk.step >= 2) dusk.step -= 1;
  // (and one that has the singing already has nothing left but the way back)
  if (dusk?.status === 'active' && dusk.step === 1 && stamps['camp-singing']) Object.assign(dusk, { step: 2, got: [] });
  for (const [was, now] of Object.entries(RENAMED)) {
    if (stamps[was]) {
      stamps[now] = { firstTry: Math.max(stamps[was].firstTry, stamps[now]?.firstTry ?? 0) };
      delete stamps[was];
    }
    for (const q of Object.values(quests)) if (q.got.includes(was)) q.got = [...new Set(q.got.map((id) => (id === was ? now : id)))];
  }
}

/**
 * Accepts anything (a stored save, a request body) and returns a valid CloudSave, dropping whatever it does
 * not recognise. XP and badges are worked out again from the rest, so they cannot be made up.
 */
export function sanitiseCloud(raw: unknown): CloudSave {
  const out = emptyCloudSave();
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  if (r.v !== 1) return out;
  if (r.stamps && typeof r.stamps === 'object')
    for (const [k, v] of Object.entries(r.stamps as Record<string, unknown>).slice(0, LIMIT.stamps)) {
      if (!isId(k)) continue;
      out.stamps[k] = { firstTry: int((v as { firstTry?: unknown } | null)?.firstTry, LIMIT.firstTry) ?? 0 };
    }
  if (r.quests && typeof r.quests === 'object')
    for (const [k, v] of Object.entries(r.quests as Record<string, unknown>).slice(0, LIMIT.quests)) {
      const q = v as Partial<QuestSave> | null;
      if (!isId(k) || !q || (q.status !== 'active' && q.status !== 'done')) continue;
      out.quests[k] = { status: q.status, step: int(q.step, LIMIT.step) ?? 0, got: Array.isArray(q.got) ? [...new Set(q.got.filter(isId))].slice(0, LIMIT.got) : [] };
    }
  carryOver(out);
  if (Array.isArray(r.badges)) out.badges = [...new Set(r.badges.filter(isId))].slice(0, LIMIT.badges);
  if (Array.isArray(r.halls)) out.halls = [...new Set(r.halls.filter(isId))].slice(0, LIMIT.halls);
  if (Array.isArray(r.seen)) out.seen = [...new Set(r.seen.filter(isId))].slice(0, LIMIT.seen);
  if (r.scores && typeof r.scores === 'object')
    for (const [k, v] of Object.entries(r.scores as Record<string, unknown>).slice(0, LIMIT.scores)) {
      const n = int(v, LIMIT.score);
      if (isId(k) && n !== null && n > 0) out.scores[k] = n;
    }
  if (r.look && typeof r.look === 'object') {
    const l = r.look as Record<string, unknown>;
    if (LOOK_KEYS.every((k) => int(l[k], LIMIT.look) !== null)) out.look = Object.fromEntries(LOOK_KEYS.map((k) => [k, int(l[k], LIMIT.look)])) as SavedLook;
  }
  return settle(out);
}

/** Drops scores no honest game could reach: above the game's maximum, or for a game that does not exist. */
export function dropImpossibleScores(save: CloudSave, games: readonly MiniGame[] = MINIGAMES): CloudSave {
  for (const [id, score] of Object.entries(save.scores)) {
    const g = games.find((x) => x.id === id);
    if (!g || score > g.maxScore) delete save.scores[id];
  }
  return settle(save);
}

/** The medals a score has earned in a game, lowest first. */
export function medalsFor(game: MiniGame, score: number): Medal[] {
  return (['bronze', 'silver', 'gold'] as const).filter((m) => score >= game.medals[m]);
}

/**
 * XP follows from what has been done and nothing else: stamps, checks right first time, finished quests
 * and mini-game medals. A station or quest this build does not know still counts, at the standard value.
 */
export function computeXp(save: Pick<CloudSave, 'stamps' | 'quests' | 'scores'>): number {
  let xp = 0;
  for (const s of Object.values(save.stamps)) xp += XP.stamp + XP.firstTryCheck * s.firstTry;
  for (const [id, q] of Object.entries(save.quests)) if (q.status === 'done') xp += QUESTS.find((x) => x.id === id)?.xp ?? XP.quest;
  for (const [id, score] of Object.entries(save.scores)) {
    const g = MINIGAMES.find((x) => x.id === id);
    if (g) for (const m of medalsFor(g, score)) xp += MEDAL_XP[m];
  }
  return xp;
}

/** Brings XP and badges into line with the rest of the save. */
export function settle<T extends Pick<CloudSave, 'stamps' | 'quests' | 'scores' | 'xp' | 'badges'>>(save: T): T {
  save.xp = computeXp(save);
  const stamps = Object.keys(save.stamps);
  for (const b of BADGES) {
    if (save.badges.includes(b.id)) continue;
    const byStamps = b.minStamps !== undefined && stamps.length >= b.minStamps;
    const bySet = !!b.stations && b.stations.every((s) => save.stamps[s]);
    const byQuest = QUESTS.some((q) => q.badge === b.id && save.quests[q.id]?.status === 'done');
    if (byStamps || bySet || byQuest) save.badges.push(b.id);
  }
  return save;
}

function furtherQuest(a: QuestSave, b: QuestSave): QuestSave {
  if (a.status !== b.status) return a.status === 'done' ? a : b;
  if (a.step !== b.step) return a.step > b.step ? a : b;
  return { status: a.status, step: a.step, got: [...new Set([...a.got, ...b.got])] };
}

/**
 * Two copies of one player's progress, combined so that nothing earned on either is lost: every stamp, the
 * further state of each quest, every badge, every place visited, everything seen and the better of each score. The look comes from `incoming`
 * when it has one.
 */
export function mergeSaves(base: CloudSave, incoming: CloudSave): CloudSave {
  const out = emptyCloudSave();
  for (const [id, s] of [...Object.entries(base.stamps), ...Object.entries(incoming.stamps)]) out.stamps[id] = { firstTry: Math.max(out.stamps[id]?.firstTry ?? 0, s.firstTry) };
  for (const [id, q] of [...Object.entries(base.quests), ...Object.entries(incoming.quests)]) {
    const copy = { ...q, got: [...q.got] };
    out.quests[id] = out.quests[id] ? furtherQuest(out.quests[id], copy) : copy;
  }
  out.badges = [...new Set([...base.badges, ...incoming.badges])];
  out.halls = [...new Set([...base.halls, ...incoming.halls])];
  out.seen = [...new Set([...base.seen, ...incoming.seen])];
  for (const [id, n] of [...Object.entries(base.scores), ...Object.entries(incoming.scores)]) out.scores[id] = Math.max(out.scores[id] ?? 0, n);
  out.look = incoming.look ? { ...incoming.look } : base.look ? { ...base.look } : null;
  return settle(out);
}

/** True when the two saves hold the same progress and look. */
export function sameSave(a: CloudSave, b: CloudSave): boolean {
  const norm = (s: CloudSave) =>
    JSON.stringify([
      Object.entries(s.stamps).sort(([x], [y]) => x.localeCompare(y)),
      Object.entries(s.quests)
        .map(([k, q]) => [k, q.status, q.step, [...q.got].sort()] as const)
        .sort(([x], [y]) => x.localeCompare(y)),
      [...s.badges].sort(),
      [...s.halls].sort(),
      [...s.seen].sort(),
      Object.entries(s.scores).sort(([x], [y]) => x.localeCompare(y)),
      s.look ? LOOK_KEYS.map((k) => s.look![k]) : null,
    ]);
  return norm(a) === norm(b);
}
