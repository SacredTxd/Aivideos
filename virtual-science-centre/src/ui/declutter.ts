// Name tags that would lie over one another: the nearest keeps its place and the ones behind it wait their turn,
// so a row of stations seen end on shows one name that can be read and not a pile of them.
// Plain numbers only, so it is tested on its own (tests/unit/declutter.test.ts).

/** A tag on the screen: the middle of its bottom edge, its size in CSS pixels, and how far off its place is in metres. */
export interface TagBox {
  x: number;
  y: number;
  w: number;
  h: number;
  far: number;
  /** true if it was left out last time: it then has to be nearly clear of the others to come back */
  hidden: boolean;
}

/** the part of the smaller tag that may be covered before the one behind is left out, and before it comes back */
const COVERED = 0.12;
const CLEAR = 0.03;

function overlap(a: TagBox, b: TagBox): number {
  const w = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
  const h = Math.min(a.y, b.y) - Math.max(a.y - a.h, b.y - b.h);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / Math.max(1, Math.min(a.w * a.h, b.w * b.h));
}

/** Marks each tag as hidden or not. The list is left sorted from near to far. */
export function declutter<T extends TagBox>(tags: T[]): void {
  tags.sort((a, b) => a.far - b.far);
  tags.forEach((t, i) => {
    const most = t.hidden ? CLEAR : COVERED;
    t.hidden = tags.some((o, j) => j < i && !o.hidden && overlap(o, t) > most);
  });
}
