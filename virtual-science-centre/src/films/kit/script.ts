// The script of a film: what the narrator says, in lines. Each line has an id, so that the shots can be cut to the words, and
// is written in the short pieces that show as subtitles. The times come from the recording (see dev/films), or, where a line
// has not been recorded, from the number of letters.
import type { Caption } from '../types';

export interface Line {
  id: string;
  /** seconds of silence before it */
  gap: number;
  /** what is said, cut into subtitles */
  say: string[];
}
/** a recorded line: how long it is, and when each of its subtitles begins, in seconds */
export type Voice = Record<string, { seconds: number; starts: number[] }>;

export interface Timeline {
  /** when a line begins and ends, in seconds into the film */
  at(id: string): number;
  end(id: string): number;
  captions: Caption[];
  /** when the last line ends */
  last: number;
}

/** letters a second of a calm narrator, for lines that have no recording yet */
const PACE = 14.5;

export function lay(lines: Line[], voice: Voice): Timeline {
  const times = new Map<string, { from: number; to: number }>();
  const captions: Caption[] = [];
  let t = 0;
  for (const l of lines) {
    const all = l.say.join(' ').length;
    const v = voice[l.id];
    const seconds = v?.seconds ?? all / PACE + 0.35;
    const from = t + l.gap;
    times.set(l.id, { from, to: from + seconds });
    let letters = 0;
    const starts = l.say.map((s, i) => {
      const guess = (letters / all) * seconds;
      letters += s.length + 1;
      return from + (v?.starts[i] ?? guess);
    });
    l.say.forEach((text, i) => captions.push({ from: starts[i], to: i + 1 < starts.length ? starts[i + 1] : from + seconds + 0.5, text }));
    t = from + seconds;
  }
  // a subtitle stays a moment after the words, but never over the next one
  captions.forEach((c, i) => (c.to = Math.min(c.to, captions[i + 1]?.from ?? Infinity)));
  const get = (id: string) => {
    const x = times.get(id);
    if (!x) throw new Error(`There is no line ${id} in this script`);
    return x;
  };
  return { at: (id) => get(id).from, end: (id) => get(id).to, captions, last: t };
}
