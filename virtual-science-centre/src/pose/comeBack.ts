// Some hosts load the page again when the student allows the camera. This remembers, for a few minutes and only in
// this tab, that they were about to join the class, so that they come straight back to it. Nothing else is kept.
const KEY = 'vsc-joining-class';
const MINUTES = 3;

export function remember(): void {
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {}
}

export function forget(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}

/** True once, if the page was loaded again while the student was joining. */
export function comingBack(): boolean {
  try {
    const at = Number(sessionStorage.getItem(KEY) ?? 0);
    sessionStorage.removeItem(KEY);
    return at > 0 && Date.now() - at < MINUTES * 60_000;
  } catch {
    return false;
  }
}
