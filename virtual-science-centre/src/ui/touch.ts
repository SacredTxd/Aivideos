// Buttons that can be pressed while another finger is on the screen.
// A browser makes a click of a tap only when that finger was alone from landing to lifting. A student who runs with the
// left thumb on the stick and taps a button with the right one would press in vain, so such a tap is turned into a click
// here, whichever thumb leaves the screen first.

/** how far, in pixels, a finger may slide on a button and still have pressed it */
const SLIDE = 14;

interface Press {
  button: HTMLElement;
  x: number;
  y: number;
  /** another finger has been on the screen during this press */
  joined: boolean;
}

export function pressWithAnyFinger(root: Document | HTMLElement = document): void {
  const down = new Map<number, Press>();
  root.addEventListener('touchstart', (e) => {
    const touch = e as TouchEvent;
    const joined = touch.touches.length > 1;
    if (joined) for (const d of down.values()) d.joined = true;
    for (const t of touch.changedTouches) {
      const button = (t.target as Element | null)?.closest?.<HTMLElement>('button, summary, a[href]');
      if (button) down.set(t.identifier, { button, x: t.clientX, y: t.clientY, joined });
    }
  }, { passive: true });
  root.addEventListener('touchend', (e) => {
    const touch = e as TouchEvent;
    for (const t of touch.changedTouches) {
      const d = down.get(t.identifier);
      down.delete(t.identifier);
      // a finger that was alone all the time: the browser makes the click itself
      if (!d?.joined || Math.hypot(t.clientX - d.x, t.clientY - d.y) > SLIDE) continue;
      if (touch.cancelable) touch.preventDefault();
      if (!d.button.isConnected || (d.button as HTMLButtonElement).disabled) continue;
      // `detail` 1 marks the click of a finger or a mouse, 0 that of a key: a button that acts as the finger lands (see
      // ui/minigame.ts) has done so by now
      d.button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    }
  }, { passive: false });
  root.addEventListener('touchcancel', (e) => {
    for (const t of (e as TouchEvent).changedTouches) down.delete(t.identifier);
  }, { passive: true });
}
