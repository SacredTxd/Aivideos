// The player's progress as the game works on it, kept in the browser's own storage (no personal data).
// A guest's progress lives in one slot; each signed-in player has a slot of their own, which the account layer
// (src/account) keeps in step with the sign-in service. Settings belong to the device, not the player.
// The data is versioned so later builds can convert older saves, and the store works in memory when
// storage is missing or blocked.
import { carryOver, LOOK_KEYS, type CloudSave, type QuestSave } from '../../shared/progress';
import type { QualityName } from '../core/types';
import type { Look } from '../player/avatarTypes';

export type { QuestSave };

export interface Settings {
  quality: QualityName | 'auto';
  volume: number;
  muted: boolean;
  sensitivity: number;
  invertLook: boolean;
  largeText: boolean;
  /** null = follow the device setting */
  reducedMotion: boolean | null;
  /** the quest list on the screen is folded away */
  foldQuests: boolean;
  /** the student has been told, or has found out, how to look closer at an exhibit */
  knowsCloser: boolean;
}

export interface SaveData {
  v: 1;
  /** station id -> how the checks went */
  stamps: Record<string, { firstTry: number }>;
  quests: Record<string, QuestSave>;
  xp: number;
  badges: string[];
  /** the parts of the museum the student has walked into */
  halls: string[];
  /** rides, films, jobs and sights done once (see CloudSave) */
  seen: string[];
  /** mini-game id -> personal best */
  scores: Record<string, number>;
  look: Look | null;
  settings: Settings;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** the guest's slot */
export const SAVE_KEY = 'vsc.save';
/** the device's settings, shared by whoever plays on it */
export const SETTINGS_KEY = 'vsc.settings';
/** the slot that holds a signed-in player's progress on this device */
export const accountSlot = (classCode: string, nickname: string): string => `${SAVE_KEY}.${classCode}.${nickname.replace(/\s+/g, '-')}`;

export const defaultSettings = (): Settings => ({ quality: 'auto', volume: 0.7, muted: false, sensitivity: 1, invertLook: false, largeText: false, reducedMotion: null, foldQuests: false, knowsCloser: false });

export const emptySave = (): SaveData => ({ v: 1, stamps: {}, quests: {}, xp: 0, badges: [], halls: [], seen: [], scores: {}, look: null, settings: defaultSettings() });

/** Accepts anything read from storage and returns a valid save, dropping what it does not recognise. */
export function sanitise(raw: unknown): SaveData {
  const out = emptySave();
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  if (r.v !== 1) return out;
  if (r.stamps && typeof r.stamps === 'object')
    for (const [k, v] of Object.entries(r.stamps as Record<string, unknown>)) {
      const ft = (v as { firstTry?: unknown } | null)?.firstTry;
      out.stamps[k] = { firstTry: typeof ft === 'number' && ft >= 0 ? Math.floor(ft) : 0 };
    }
  if (r.quests && typeof r.quests === 'object')
    for (const [k, v] of Object.entries(r.quests as Record<string, unknown>)) {
      const q = v as Partial<QuestSave> | null;
      if (!q || (q.status !== 'active' && q.status !== 'done')) continue;
      out.quests[k] = { status: q.status, step: typeof q.step === 'number' ? Math.max(0, Math.floor(q.step)) : 0, got: Array.isArray(q.got) ? q.got.filter((g) => typeof g === 'string') : [] };
    }
  carryOver(out);
  if (typeof r.xp === 'number' && r.xp >= 0) out.xp = Math.floor(r.xp);
  if (Array.isArray(r.badges)) out.badges = [...new Set(r.badges.filter((b): b is string => typeof b === 'string'))];
  if (Array.isArray(r.halls)) out.halls = [...new Set(r.halls.filter((b): b is string => typeof b === 'string'))];
  if (Array.isArray(r.seen)) out.seen = [...new Set(r.seen.filter((b): b is string => typeof b === 'string'))];
  if (r.scores && typeof r.scores === 'object')
    for (const [k, v] of Object.entries(r.scores as Record<string, unknown>)) if (typeof v === 'number' && v > 0 && Number.isFinite(v)) out.scores[k] = Math.floor(v);
  if (r.look && typeof r.look === 'object') {
    const l = r.look as Record<string, unknown>;
    if (LOOK_KEYS.every((k) => typeof l[k] === 'number' && (l[k] as number) >= 0)) out.look = Object.fromEntries(LOOK_KEYS.map((k) => [k, Math.floor(l[k] as number)])) as unknown as Look;
  }
  out.settings = sanitiseSettings(r.settings);
  return out;
}

export function sanitiseSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!raw || typeof raw !== 'object') return d;
  const s = raw as Record<string, unknown>;
  if (s.quality === 'auto' || s.quality === 'low' || s.quality === 'medium' || s.quality === 'high') d.quality = s.quality;
  if (typeof s.volume === 'number') d.volume = Math.min(1, Math.max(0, s.volume));
  if (typeof s.muted === 'boolean') d.muted = s.muted;
  if (typeof s.sensitivity === 'number') d.sensitivity = Math.min(3, Math.max(0.3, s.sensitivity));
  if (typeof s.invertLook === 'boolean') d.invertLook = s.invertLook;
  if (typeof s.largeText === 'boolean') d.largeText = s.largeText;
  if (typeof s.reducedMotion === 'boolean' || s.reducedMotion === null) d.reducedMotion = s.reducedMotion as boolean | null;
  if (typeof s.foldQuests === 'boolean') d.foldQuests = s.foldQuests;
  if (typeof s.knowsCloser === 'boolean') d.knowsCloser = s.knowsCloser;
  return d;
}

export class ProgressStore {
  data: SaveData;
  private listeners = new Set<(d: SaveData) => void>();

  constructor(private storage: StorageLike | null = null, private key = SAVE_KEY) {
    this.data = this.read(key);
    // settings saved for the device win over the copy inside a slot (older saves kept them only there)
    try {
      const text = this.storage?.getItem(SETTINGS_KEY);
      if (text) this.data.settings = sanitiseSettings(JSON.parse(text));
    } catch {}
  }

  /** false when the browser gives no storage, so progress lasts only while the page stays open */
  get persistent(): boolean {
    return this.storage !== null;
  }

  /** the slot in use: the guest's, or a signed-in player's */
  get slot(): string {
    return this.key;
  }

  private read(key: string): SaveData {
    try {
      const text = this.storage?.getItem(key);
      return text ? sanitise(JSON.parse(text)) : emptySave();
    } catch {
      return emptySave();
    }
  }

  /** Write the current data and tell every listener. Safe to call often. */
  save(): void {
    try {
      this.storage?.setItem(this.key, JSON.stringify(this.data));
      this.storage?.setItem(SETTINGS_KEY, JSON.stringify(this.data.settings));
    } catch {}
    this.listeners.forEach((fn) => fn(this.data));
  }

  subscribe(fn: (d: SaveData) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Clear progress but keep the settings and the character's look. */
  resetProgress(): void {
    const { settings, look } = this.data;
    this.data = { ...emptySave(), settings, look };
    this.save();
  }

  /** The part of the progress that follows a sign-in between devices: everything but the settings. A copy. */
  cloud(): CloudSave {
    const { settings: _settings, ...rest } = this.data;
    return JSON.parse(JSON.stringify(rest)) as CloudSave;
  }

  /** Replace the progress (not the settings) with this, write it and tell every listener. */
  adopt(save: CloudSave): void {
    this.data = { ...(JSON.parse(JSON.stringify(save)) as CloudSave), settings: this.data.settings };
    this.save();
  }

  /**
   * Work on another slot from now on: what this device holds for it, or a fresh start. The settings stay as
   * they are. Listeners are told.
   */
  switchTo(key: string): void {
    const settings = this.data.settings;
    this.key = key;
    this.data = { ...this.read(key), settings };
    this.save();
  }

  /** What this device holds in a slot, without switching to it. */
  peek(key: string): CloudSave {
    const { settings: _settings, ...rest } = key === this.key ? this.data : this.read(key);
    return JSON.parse(JSON.stringify(rest)) as CloudSave;
  }

  /** Forget what this device holds in a slot that is not in use (a guest's progress once a sign-in has taken it over). */
  wipe(key: string): void {
    if (key === this.key) return;
    try {
      this.storage?.removeItem(key);
    } catch {}
  }
}

/** The browser's storage if it can be used, else null (private modes and sandboxed frames may block it). */
export function browserStorage(): StorageLike | null {
  try {
    const s = window.localStorage;
    s.setItem('vsc.probe', '1');
    s.removeItem('vsc.probe');
    return s;
  } catch {
    return null;
  }
}
