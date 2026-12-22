// Interface sounds. A stub for now: the names are fixed, the sounds come later.
export type SoundName = 'click' | 'open' | 'close' | 'talk' | 'xp' | 'quest' | 'badge' | 'stamp' | 'right' | 'wrong' | 'find';

/** Set the overall volume (0..1) and whether sound is muted. */
export function setVolume(_volume: number, _muted: boolean): void {}

/** Play a short interface sound. Safe to call before the student has clicked anything (it stays silent until then). */
export function play(_name: SoundName): void {}
