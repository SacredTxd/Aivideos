// The stargazers' camp's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [];
/** things other than stations and halls that a quest's 'visit' step may name; report each with `host.did(id)` */
export const visits: string[] = [];
export const quests: Quest[] = [];
export const badges: Badge[] = [];
export const minigames: MiniGame[] = [];
