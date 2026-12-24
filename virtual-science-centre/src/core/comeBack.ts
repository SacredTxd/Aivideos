// On claude.ai and some other hosts the page is loaded again when the student allows the camera. This remembers, for a
// few minutes and only in this tab, what they were about to do in front of it, so that they come straight back to it
// and the game does not seem to have started from the beginning. Nothing else is kept.
const KEY = 'vsc-camera-for';
const MINUTES = 3;

/** what the camera was asked for: the exercise class, or the mirror of the tongue diagnosis */
const FOR = ['class', 'mirror'] as const;
export type CameraFor = (typeof FOR)[number];

export function remember(what: CameraFor): void {
  try {
    sessionStorage.setItem(KEY, `${what} ${Date.now()}`);
  } catch {}
}

export function forget(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}

/** Once, if the page was loaded again on the way to the camera: what it was wanted for. */
export function comingBack(): CameraFor | null {
  try {
    const [what, at] = (sessionStorage.getItem(KEY) ?? '').split(' ');
    sessionStorage.removeItem(KEY);
    return Date.now() - Number(at) < MINUTES * 60_000 ? (FOR.find((f) => f === what) ?? null) : null;
  } catch {
    return null;
  }
}
