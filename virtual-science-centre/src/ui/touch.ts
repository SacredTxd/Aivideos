// Buttons that can be pressed while another finger is on the screen.
// A browser makes a click of a tap only when that finger is the only one. A student who runs with the left thumb on the
// stick and taps a button with the right one would press in vain, so such a tap is turned into a click here.

/** how far, in pixels, a finger may slide on a button and still have pressed it */
const SLIDE = 14;

export function pressWithAnyFinger(root: Document | HTMLElement = document): void {
  const down = new Map<number, { button: HTMLElement; x: number; y: number }>();
  root.addEventListener('touchstart', (e) => {
    for (const t of (e as TouchEvent).changedTouches) {
      const button = (t.target as Element | null)?.closest?.<HTMLElement>('button, summary, a[href]');
      if (button) down.set(t.identifier, { button, x: t.clientX, y: t.clientY });
    }
  }, { passive: true });
  root.addEventListener('touchend', (e) => {
    const touch = e as TouchEvent;
    for (const t of touch.changedTouches) {
      const d = down.get(t.identifier);
      down.delete(t.identifier);
      // the only finger on the screen: the browser makes the click itself
      if (!d || !touch.touches.length || Math.hypot(t.clientX - d.x, t.clientY - d.y) > SLIDE) continue;
      if (touch.cancelable) touch.preventDefault();
      if (d.button.isConnected) d.button.click();
    }
  }, { passive: false });
  root.addEventListener('touchcancel', (e) => {
    for (const t of (e as TouchEvent).changedTouches) down.delete(t.identifier);
  }, { passive: true });
}
