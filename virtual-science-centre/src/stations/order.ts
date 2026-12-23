// The order in which a multiple-choice check shows its options. The station files list the options as they
// were written, very often with the right one first; shown that way, a student soon learns to pick A. So the
// panel shows them in a fixed shuffled order instead: the same for everybody and every time (so that a class
// can talk about "option C"), but different from check to check. The station's data is not changed, and an
// option keeps its own number for marking.

/** A whole number from a string (FNV-1a). */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** For check number `check` of a station, the options' own numbers in the order they are shown. */
export function optionOrder(stationId: string, check: number, count: number): number[] {
  const order = Array.from({ length: count }, (_, k) => k);
  let seed = hash(`${stationId}#${check}`);
  // a small generator (mulberry32) drives a Fisher–Yates shuffle
  const next = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
