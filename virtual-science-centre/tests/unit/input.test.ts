// Fingers and the mouse on the scene: the thumb stick, turning the view, taking hold of a part, and looking closer.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Input, stickAt, type ViewHand } from '../../src/core/input';

class Canvas extends EventTarget {
  focus(): void {}
  setPointerCapture(): void {}
}
const send = (canvas: Canvas, type: string, id: number, x: number, y: number, more: object = {}): void => {
  canvas.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x, clientY: y, ...more }));
};

let canvas: Canvas;
let input: Input;
/** what the part under the finger and the picture were told */
let told: string[];
const part = (x: number, y: number): boolean => x < 100 && y < 100;

beforeEach(() => {
  vi.stubGlobal('addEventListener', () => {});
  vi.stubGlobal('innerWidth', 400);
  vi.stubGlobal('innerHeight', 700);
  canvas = new Canvas();
  input = new Input(canvas as unknown as HTMLCanvasElement);
  told = [];
});
afterAll(() => vi.unstubAllGlobals());

/** as at a station: a part in the corner can be held, and the picture enlarged */
const station = (): void => {
  input.enabled = false;
  input.grab = (type, x, y) => {
    if (type === 'down' && !part(x, y)) return false;
    told.push(type);
    return true;
  };
  const view: ViewHand = {
    begin: () => told.push('let go'),
    slide: (dx, dy) => told.push(`slide ${dx} ${dy}`),
    grow: (by, x, y) => told.push(`grow ${by.toFixed(2)} at ${x} ${y}`),
  };
  input.view = view;
};

describe('the thumb stick', () => {
  it('runs when it is pushed, and walks when it is only leaned on', () => {
    expect(stickAt(0, 0)).toEqual({ x: 0, y: 0, run: false, dash: 0 });
    expect(stickAt(0, -10).run).toBe(false);
    const full = stickAt(0, -40);
    expect(full.y).toBeCloseTo(-1, 6);
    expect(full.run).toBe(true);
    send(canvas, 'pointerdown', 1, 80, 600);
    send(canvas, 'pointermove', 1, 80, 560);
    expect(input.frame()).toMatchObject({ moveX: 0, moveY: 1, run: true });
    // the other thumb turns the view meanwhile, and does not pinch
    send(canvas, 'pointerdown', 2, 300, 300);
    send(canvas, 'pointermove', 2, 320, 300);
    send(canvas, 'pointermove', 2, 330, 296);
    expect(input.frame()).toMatchObject({ moveY: 1, lookX: 30, lookY: -4, zoom: 0 });
    send(canvas, 'pointerup', 1, 80, 560);
    expect(input.frame()).toMatchObject({ moveX: 0, moveY: 0, run: false });
  });

  it('is let go when a new touch begins and the end of the old one was never reported', () => {
    send(canvas, 'pointerdown', 1, 80, 600);
    send(canvas, 'pointermove', 1, 80, 560);
    expect(input.frame().run).toBe(true);
    send(canvas, 'pointerdown', 9, 300, 200, { isPrimary: true });
    expect(input.frame()).toMatchObject({ moveY: 0, run: false });
    send(canvas, 'pointermove', 9, 330, 200);
    expect(input.frame()).toMatchObject({ lookX: 30, zoom: 0 }); // one finger: it turns the view
  });
});

describe('the keys', () => {
  let heard: Record<string, ((e: object) => void)[]>;
  const key = (type: 'keydown' | 'keyup', code: string): void => heard[type].forEach((fn) => fn({ code, preventDefault() {} }));
  const press = (...codes: string[]): void => codes.forEach((c) => key('keydown', c));
  const lift = (...codes: string[]): void => codes.forEach((c) => key('keyup', c));
  beforeEach(() => {
    heard = {};
    vi.stubGlobal('addEventListener', (type: string, fn: (e: object) => void) => void (heard[type] ??= []).push(fn));
    vi.stubGlobal('document', { activeElement: null });
    input = new Input(canvas as unknown as HTMLCanvasElement);
  });

  it('W, A, S and D walk, and the arrow keys turn and tilt the view without a step', () => {
    press('KeyW', 'KeyD');
    expect(input.frame()).toMatchObject({ moveX: 1, moveY: 1, turn: 0, tilt: 0 });
    lift('KeyW', 'KeyD');
    press('KeyS', 'KeyA');
    expect(input.frame()).toMatchObject({ moveX: -1, moveY: -1, turn: 0, tilt: 0 });
    lift('KeyS', 'KeyA');
    const arrows = [
      ['ArrowLeft', { turn: -1, tilt: 0 }],
      ['ArrowRight', { turn: 1, tilt: 0 }],
      ['ArrowUp', { turn: 0, tilt: -1 }],
      ['ArrowDown', { turn: 0, tilt: 1 }],
    ] as const;
    for (const [code, want] of arrows) {
      press(code);
      expect(input.frame(), code).toMatchObject({ moveX: 0, moveY: 0, ...want });
      // held, it goes on
      expect(input.frame(), code).toMatchObject(want);
      lift(code);
      expect(input.frame(), code).toMatchObject({ turn: 0, tilt: 0 });
    }
    // walking and looking at once
    press('KeyW', 'ArrowRight', 'ArrowUp');
    expect(input.frame()).toMatchObject({ moveX: 0, moveY: 1, turn: 1, tilt: -1 });
  });

  it('Q and R turn the view as before, and no faster with an arrow as well', () => {
    press('KeyQ');
    expect(input.frame().turn).toBe(-1);
    press('ArrowLeft');
    expect(input.frame().turn).toBe(-1);
    press('KeyR');
    expect(input.frame().turn).toBe(0);
    lift('KeyQ', 'ArrowLeft');
    expect(input.frame().turn).toBe(1);
  });

  it('a drag with the mouse turns the view as before, with an arrow key held or without', () => {
    const drag = (): void => {
      send(canvas, 'pointerdown', 1, 300, 300, { pointerType: 'mouse' });
      send(canvas, 'pointermove', 1, 340, 310, { pointerType: 'mouse' });
      send(canvas, 'pointerup', 1, 340, 310, { pointerType: 'mouse' });
    };
    drag();
    expect(input.frame()).toMatchObject({ lookX: 40, lookY: 10, turn: 0, tilt: 0 });
    press('ArrowLeft');
    drag();
    expect(input.frame()).toMatchObject({ lookX: 40, lookY: 10, turn: -1, tilt: 0 });
  });

  it('an arrow key that a game works with leaves the view alone', () => {
    // as in the balloon: the up arrow is the burner and the down arrow the vent
    input.taken = (code) => code === 'ArrowUp' || code === 'ArrowDown';
    press('ArrowUp', 'ArrowRight');
    expect(input.frame()).toMatchObject({ turn: 1, tilt: 0 });
    lift('ArrowUp');
    press('ArrowDown');
    expect(input.frame()).toMatchObject({ turn: 1, tilt: 0 });
    input.taken = null;
    expect(input.frame()).toMatchObject({ turn: 1, tilt: 1 });
  });

  it('nothing turns while a panel has the keyboard, and no key is taken up then', () => {
    press('ArrowLeft', 'ArrowDown');
    input.enabled = false;
    expect(input.frame()).toMatchObject({ turn: 0, tilt: 0, moveX: 0, moveY: 0 });
    lift('ArrowLeft', 'ArrowDown');
    press('ArrowRight');
    input.enabled = true;
    expect(input.frame()).toMatchObject({ turn: 0, tilt: 0 });
  });
});

describe('outside the stations', () => {
  it('two fingers pull the camera nearer, and the wheel goes in steps', () => {
    send(canvas, 'pointerdown', 1, 250, 200);
    send(canvas, 'pointerdown', 2, 350, 200);
    send(canvas, 'pointermove', 2, 360, 200);
    send(canvas, 'pointermove', 2, 410, 200);
    expect(input.frame().zoom).toBeCloseTo(-1, 6);
    canvas.dispatchEvent(Object.assign(new Event('wheel', { cancelable: true }), { deltaY: 120, deltaMode: 0, clientX: 0, clientY: 0 }));
    expect(input.frame().zoom).toBe(1);
  });
});

describe('at a station', () => {
  it('a finger on a part holds it, and one beside the parts slides the picture', () => {
    station();
    send(canvas, 'pointerdown', 1, 50, 50);
    send(canvas, 'pointermove', 1, 80, 50);
    send(canvas, 'pointerup', 1, 80, 50);
    expect(told).toEqual(['down', 'move', 'up']);
    told = [];
    send(canvas, 'pointerdown', 1, 200, 300);
    send(canvas, 'pointermove', 1, 203, 300); // still a tap
    send(canvas, 'pointermove', 1, 215, 310);
    send(canvas, 'pointerup', 1, 215, 310);
    expect(told).toEqual(['slide 12 10']);
    expect(input.frame()).toMatchObject({ lookX: 0, lookY: 0, zoom: 0 });
  });

  it('two fingers enlarge the picture about their middle', () => {
    station();
    send(canvas, 'pointerdown', 1, 150, 300);
    send(canvas, 'pointerdown', 2, 250, 300);
    send(canvas, 'pointermove', 2, 250, 300);
    send(canvas, 'pointermove', 2, 350, 300);
    expect(told).toEqual(['slide 50 0', 'grow 2.00 at 250 300']);
  });

  it('two fingers that land on a part mean the picture: the part is let go untouched', () => {
    station();
    send(canvas, 'pointerdown', 1, 60, 60);
    send(canvas, 'pointerdown', 2, 90, 60);
    expect(told).toEqual(['down', 'let go']);
    send(canvas, 'pointermove', 1, 60, 60);
    send(canvas, 'pointermove', 2, 120, 60);
    send(canvas, 'pointerup', 1, 60, 60);
    send(canvas, 'pointerup', 2, 120, 60);
    expect(told).toEqual(['down', 'let go', 'slide 15 0', 'grow 2.00 at 90 60']);
  });

  it('a part that is being moved stays with the finger that has it', () => {
    station();
    send(canvas, 'pointerdown', 1, 60, 60);
    send(canvas, 'pointermove', 1, 90, 60);
    send(canvas, 'pointerdown', 2, 70, 70);
    send(canvas, 'pointermove', 2, 200, 200);
    send(canvas, 'pointerup', 2, 200, 200);
    send(canvas, 'pointermove', 1, 95, 60);
    send(canvas, 'pointerup', 1, 95, 60);
    expect(told).toEqual(['down', 'move', 'move', 'up']);
  });

  it('a finger beside the parts and one on a part look closer too', () => {
    station();
    send(canvas, 'pointerdown', 1, 200, 60);
    send(canvas, 'pointerdown', 2, 60, 60);
    expect(told).toEqual([]);
  });

  describe('while a finger waits for a second one', () => {
    let now = 0;
    beforeEach(() => {
      now = 1000;
      vi.spyOn(performance, 'now').mockImplementation(() => now);
      station();
      input.grips = part;
    });
    afterEach(() => vi.restoreAllMocks());

    it('a part under a pinch is told nothing at all', () => {
      send(canvas, 'pointerdown', 1, 60, 60);
      now += 90;
      input.frame();
      send(canvas, 'pointerdown', 2, 90, 60);
      expect(told).toEqual([]);
      send(canvas, 'pointermove', 1, 60, 60);
      send(canvas, 'pointermove', 2, 120, 60);
      now += 400;
      input.frame();
      send(canvas, 'pointerup', 2, 120, 60);
      send(canvas, 'pointerup', 1, 60, 60);
      expect(told).toEqual(['slide 15 0', 'grow 2.00 at 90 60']);
    });

    it('a finger that rests on a part takes hold of it a moment later', () => {
      send(canvas, 'pointerdown', 1, 60, 60);
      now += 140;
      input.frame();
      expect(told).toEqual([]);
      now += 20;
      input.frame();
      expect(told).toEqual(['down']);
      input.frame();
      send(canvas, 'pointerup', 1, 60, 60);
      expect(told).toEqual(['down', 'up']);
    });

    it('one that moves takes hold at once, where it landed', () => {
      const at: number[][] = [];
      const grab = input.grab!;
      input.grab = (type, x, y) => {
        at.push([x, y]);
        return grab(type, x, y);
      };
      send(canvas, 'pointerdown', 1, 60, 60);
      send(canvas, 'pointermove', 1, 63, 60);
      expect(told).toEqual([]);
      send(canvas, 'pointermove', 1, 70, 60);
      expect(told).toEqual(['down', 'move']);
      expect(at).toEqual([[60, 60], [70, 60]]);
    });

    it('a quick tap is a press and a release, and one the phone takes away is nothing', () => {
      send(canvas, 'pointerdown', 1, 60, 60);
      now += 60;
      send(canvas, 'pointerup', 1, 61, 60);
      expect(told).toEqual(['down', 'up']);
      told = [];
      send(canvas, 'pointerdown', 1, 60, 60);
      send(canvas, 'pointercancel', 1, 60, 60);
      now += 500;
      input.frame();
      expect(told).toEqual([]);
    });

    it('a mouse waits for nobody', () => {
      send(canvas, 'pointerdown', 1, 60, 60, { pointerType: 'mouse' });
      expect(told).toEqual(['down']);
    });

    it('a thumb left on the stick from the way there is no part of a pinch', () => {
      input.enabled = true;
      const { view } = input;
      input.view = null;
      send(canvas, 'pointerdown', 1, 80, 600);
      send(canvas, 'pointermove', 1, 80, 560);
      expect(input.frame().run).toBe(true);
      input.enabled = false;
      input.view = view;
      told = [];
      send(canvas, 'pointerdown', 2, 60, 60);
      now += 200;
      input.frame();
      expect(told).toEqual(['down']);
      send(canvas, 'pointermove', 1, 80, 540);
      send(canvas, 'pointerup', 2, 60, 60);
      expect(told).toEqual(['down', 'up']);
    });
  });

  it('the wheel and a pinch on a touchpad enlarge it under the pointer', () => {
    station();
    const wheel = (more: object): boolean => canvas.dispatchEvent(Object.assign(new Event('wheel', { cancelable: true }), { deltaMode: 0, clientX: 120, clientY: 90, ...more }));
    wheel({ deltaY: -100 });
    wheel({ deltaY: 100 });
    wheel({ deltaY: -10, ctrlKey: true });
    expect(told).toEqual(['grow 1.20 at 120 90', 'grow 0.84 at 120 90', 'grow 1.11 at 120 90']);
    expect(input.frame().zoom).toBe(0);
  });
});
