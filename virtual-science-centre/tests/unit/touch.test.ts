// Buttons under more than one finger, and buttons that go on while they are held.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { holdToStep } from '../../src/ui/dom';
import { pressWithAnyFinger } from '../../src/ui/touch';

class Click extends Event {
  readonly detail: number;
  constructor(type: string, init: EventInit & { detail?: number } = {}) {
    super(type, init);
    this.detail = init.detail ?? 0;
  }
}

class Button extends EventTarget {
  isConnected = true;
  disabled = false;
  clicks: number[] = [];
  constructor() {
    super();
    this.addEventListener('click', (e) => this.clicks.push((e as Click).detail));
  }
  closest(): Button {
    return this;
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('MouseEvent', Click);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('a button pressed while another finger is on the screen', () => {
  interface Finger { identifier: number; target: unknown; clientX: number; clientY: number }
  let page: EventTarget;
  let on: Finger[];
  let button: Button;
  const scene = { closest: () => null };
  const send = (type: string, changed: Finger[], more: object = {}): Event => {
    const e = Object.assign(new Event(type, { cancelable: true }), { touches: [...on], changedTouches: changed, ...more });
    page.dispatchEvent(e);
    return e;
  };
  const land = (identifier: number, target: unknown, clientX = 0, clientY = 0): Finger => {
    const f = { identifier, target, clientX, clientY };
    on.push(f);
    send('touchstart', [f]);
    return f;
  };
  const lift = (f: Finger, type = 'touchend'): Event => {
    on.splice(on.indexOf(f), 1);
    return send(type, [f]);
  };

  beforeEach(() => {
    page = new EventTarget();
    on = [];
    button = new Button();
    pressWithAnyFinger(page as unknown as Document);
  });

  it('is clicked, whichever finger leaves first', () => {
    const thumb = land(1, scene);
    const tap = land(2, button);
    expect(lift(tap).defaultPrevented).toBe(true);
    expect(button.clicks).toEqual([1]);
    const again = land(3, button);
    lift(thumb);
    expect(button.clicks).toEqual([1]);
    lift(again);
    expect(button.clicks).toEqual([1, 1]);
    // the button came first, and the other finger after it
    const first = land(4, button);
    const second = land(5, scene);
    lift(second);
    lift(first);
    expect(button.clicks).toEqual([1, 1, 1]);
  });

  it('is left to the browser if the finger was alone all the time', () => {
    const tap = land(1, button);
    expect(lift(tap).defaultPrevented).toBe(false);
    expect(button.clicks).toEqual([]);
  });

  it('is not clicked by a finger that slid away, one the phone took back, or when it is switched off or gone', () => {
    land(1, scene);
    const slid = land(2, button, 10, 10);
    slid.clientX = 40;
    lift(slid);
    lift(land(3, button), 'touchcancel');
    button.disabled = true;
    lift(land(4, button));
    button.disabled = false;
    const last = land(5, button);
    button.isConnected = false;
    lift(last);
    expect(button.clicks).toEqual([]);
  });
});

describe('a button that goes on while it is held', () => {
  let button: Button;
  let steps: number;
  const press = (detail: number): boolean => button.dispatchEvent(new Click('click', { detail }));
  beforeEach(() => {
    button = new Button();
    steps = 0;
    holdToStep(button as unknown as HTMLElement, () => steps++, 100);
  });

  it('makes one step for a tap and one for a key', () => {
    button.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(200);
    button.dispatchEvent(new Event('pointerup'));
    press(1);
    expect(steps).toBe(1);
    press(0);
    expect(steps).toBe(2);
    vi.advanceTimersByTime(2000);
    expect(steps).toBe(2);
  });

  it('goes on after 0.4 s, and the click that ends a long press is no step more', () => {
    button.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(420 + 350);
    expect(steps).toBe(3);
    button.dispatchEvent(new Event('pointerup'));
    press(1);
    vi.advanceTimersByTime(2000);
    expect(steps).toBe(3);
    // the next tap counts again, and so does a key right after a long press
    button.dispatchEvent(new Event('pointerdown'));
    button.dispatchEvent(new Event('pointerup'));
    press(1);
    expect(steps).toBe(4);
    button.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(520);
    button.dispatchEvent(new Event('pointerleave'));
    expect(steps).toBe(5);
    press(0);
    expect(steps).toBe(6);
  });

  it('stops when it has left the page', () => {
    button.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(520);
    expect(steps).toBe(1);
    button.isConnected = false;
    vi.advanceTimersByTime(3000);
    expect(steps).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
