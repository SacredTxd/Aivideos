// Keyboard, mouse and touch, folded into one small state the player controller reads each frame.
// Laptop: W A S D to move, Shift to run, Space to jump; drag to look, or turn and tilt the view with the arrow keys
// (Q and R turn it too); wheel to zoom,
// click the ground to walk there; E, M, L and Tab for the prompt, the map, the quest list and the passport.
// Touch: left thumb joystick (the student runs; pushed only a little, they walk, and pushed to its edge, they sprint), drag elsewhere to look, pinch to zoom,
// tap the ground to go there.
// At a station the picture stands still: there a drag beside the exhibit's parts, two fingers and the wheel look closer (see ViewHand).
// Swimming adds Space to rise and C to sink; on touch the interface shows a button for each (see setRise).
import { clamp } from './math';

export type InputEvent = 'interact' | 'passport' | 'menu' | 'map' | 'quests' | 'perf' | 'jump';

export interface InputFrame {
  /** strafe, -1 (left) .. 1 (right) */
  moveX: number;
  /** forward, -1 (back) .. 1 (ahead) */
  moveY: number;
  run: boolean;
  /** how much of a sprint the run is, 0 to 1: the thumb stick pushed on to its edge */
  dash?: number;
  /** look movement since the last frame, in CSS pixels */
  lookX: number;
  lookY: number;
  /** the view turned with the keys: Q or the left arrow (-1, left), R or the right arrow (1, right), for as long as the key is held */
  turn: number;
  /** the view tilted with the keys: the up arrow (-1, as a drag upwards) or the down arrow (1), for as long as the key is held */
  tilt: number;
  /** zoom steps since the last frame (positive = further away) */
  zoom: number;
  /** a tap or click on the scene since the last frame, in canvas client coordinates, and whether a finger made it */
  tap: { x: number; y: number; touch: boolean } | null;
  /** while swimming: rise (1) or sink (-1). Space and C, or the two touch buttons */
  rise: number;
}

/** Looking closer at a picture that stands still, as at a station (see ui/closer.ts). */
export interface ViewHand {
  /** a second finger has come down: what the first has only just taken hold of is let go, untouched */
  begin(): void;
  /** the picture is dragged by this many CSS pixels */
  slide(dx: number, dy: number): void;
  /** the fingers have spread or the wheel has turned: larger by this factor about a point on the page */
  grow(by: number, x: number, y: number): void;
}

interface Pointer {
  /** 'touch', 'mouse' or 'pen' */
  kind: string;
  x: number;
  y: number;
  sx: number;
  sy: number;
  t: number;
  moved: boolean;
  stick: boolean;
}

/**
 * Where two fingers look closer, one that lands on a part takes hold of it only when it moves, lifts or has lain there for
 * this long, in milliseconds: the second finger of a pinch comes down a moment after the first, and the part is not meant.
 */
const WAIT = 150;
const STICK_RADIUS = 46;
/** the part of the thumb stick's way after which the student goes as fast as they can, and how fast (0..1) a walk becomes a run */
const STICK_FULL = 0.7;
const STICK_RUN = 0.4;

/** How far the thumb stick is pushed, 0..1 each way, for a thumb that has moved this many pixels, whether the student runs, and from there to the stick's edge how much they sprint. */
export function stickAt(dx: number, dy: number): { x: number; y: number; run: boolean; dash: number } {
  const m = Math.hypot(dx, dy);
  const push = Math.min(1, m / (STICK_RADIUS * STICK_FULL));
  return { x: m ? (dx / m) * push : 0, y: m ? (dy / m) * push : 0, run: push > STICK_RUN, dash: clamp((m / STICK_RADIUS - STICK_FULL) / (1 - STICK_FULL), 0, 1) };
}

export class Input {
  /** false while a panel, dialogue or menu owns the keyboard */
  enabled = true;
  /** false while the student only looks about, as in a film: then no thumb stick appears */
  walks = true;
  /** true while the student explores the museum: Tab then opens the passport */
  explores = true;
  /** pointers that started on the scene are offered here first; return true to take the gesture (used by station simulations) */
  grab: ((type: 'down' | 'move' | 'up', x: number, y: number) => boolean) | null = null;
  /** whether there is something to take hold of at this point: asked while a finger waits for a second one (see WAIT) */
  grips: ((x: number, y: number) => boolean) | null = null;
  /** set while the student may look closer at what is on the screen */
  view: ViewHand | null = null;
  /**
   * Keys that something else works with while it runs, as a game on foot does with its own controls (the burner of the
   * balloon on the up arrow): asked for each arrow key that is held, and one that is taken leaves the view alone.
   */
  taken: ((code: string) => boolean) | null = null;

  private keys = new Set<string>();
  private pointers = new Map<number, Pointer>();
  private stick = { on: false, ox: 0, oy: 0, x: 0, y: 0, run: false, dash: 0 };
  /** two fingers on the picture: how far apart they are, and their middle */
  private pinch: { d: number; x: number; y: number } | null = null;
  private lookX = 0;
  private lookY = 0;
  private zoom = 0;
  private tap: InputFrame['tap'] = null;
  private lift = 0;
  /** the pointer that holds a part (see grab), or `waits` to do so: one at a time, for the student has one pair of hands */
  private grip: (Pointer & { id: number; waits: boolean }) | null = null;
  private handlers = new Map<InputEvent, Set<() => void>>();
  private stickEl: HTMLElement | null;

  constructor(private canvas: HTMLCanvasElement, stickEl: HTMLElement | null = null) {
    this.stickEl = stickEl;
    addEventListener('keydown', this.onKeyDown);
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.view) {
        // a notch of the wheel is about 100 pixels; a pinch on a touchpad comes as a wheel with Ctrl, in much smaller steps
        const px = clamp(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), -240, 240);
        this.view.grow(Math.exp(-px * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY);
      } else if (this.enabled) this.zoom += Math.sign(e.deltaY);
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  on(event: InputEvent, fn: () => void): void {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(fn);
  }
  emit(event: InputEvent): void {
    this.handlers.get(event)?.forEach((fn) => fn());
  }

  /** A touch button held down to rise (1) or sink (-1) while swimming; 0 when it is let go. */
  setRise(v: number): void {
    this.lift = clamp(v, -1, 1);
  }

  /** Read and clear this frame's input. */
  frame(): InputFrame {
    if (this.grip && performance.now() - this.grip.t >= WAIT) this.take();
    const k = this.keys;
    const on = this.enabled;
    // W, A, S and D walk; the arrow keys turn and tilt the view, as a drag with the mouse does
    const arrow = (code: string): number => (k.has(code) && !this.taken?.(code) ? 1 : 0);
    const f: InputFrame = {
      moveX: on ? clamp((k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + this.stick.x, -1, 1) : 0,
      moveY: on ? clamp((k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0) - this.stick.y, -1, 1) : 0,
      run: on && (k.has('ShiftLeft') || k.has('ShiftRight') || this.stick.run),
      dash: on ? this.stick.dash : 0,
      lookX: this.lookX,
      lookY: this.lookY,
      turn: on ? Math.max(k.has('KeyR') ? 1 : 0, arrow('ArrowRight')) - Math.max(k.has('KeyQ') ? 1 : 0, arrow('ArrowLeft')) : 0,
      tilt: on ? arrow('ArrowDown') - arrow('ArrowUp') : 0,
      zoom: this.zoom,
      tap: on ? this.tap : null,
      rise: on ? clamp((k.has('Space') ? 1 : 0) - (k.has('KeyC') ? 1 : 0) + this.lift, -1, 1) : 0,
    };
    this.lookX = this.lookY = this.zoom = 0;
    this.tap = null;
    return f;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const el = document.activeElement as HTMLElement | null;
    const typing = !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    if (typing) return;
    // these keys work even while a panel is open, so a panel can be closed from the keyboard
    if (e.code === 'Escape') { this.emit('menu'); return; }
    if (e.code === 'F3') { e.preventDefault(); this.emit('perf'); return; }
    // Tab opens the passport while the student walks about. In a station, a game or a film it moves from button to button, as in any page
    if (e.code === 'Tab') {
      if (this.explores) {
        e.preventDefault();
        if (!e.repeat) this.emit('passport');
      }
      return;
    }
    if (!this.enabled) return;
    // a button reached with the keyboard keeps Space and Enter for itself; one that was clicked gives them back (see createShell)
    const onButton = !!el && /^(BUTTON|SUMMARY|A)$/.test(el.tagName);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && !(onButton && e.code === 'Space')) e.preventDefault();
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === 'KeyE' || (e.code === 'Enter' && !onButton)) this.emit('interact');
    if (e.code === 'KeyM') this.emit('map');
    if (e.code === 'KeyL') this.emit('quests');
    if (e.code === 'Space' && !onButton) this.emit('jump');
  };

  private onDown = (e: PointerEvent): void => {
    this.canvas.focus({ preventScroll: true });
    try { this.canvas.setPointerCapture(e.pointerId); } catch {}
    // the first finger of a new touch: no other can still be on the glass, even if its end was never reported
    if (e.isPrimary) this.forget(e.pointerType);
    const p: Pointer = { kind: e.pointerType, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false, stick: false };
    if (this.grip) {
      // a second finger: together they look closer, unless the first is moving a part already, which then stays in that hand
      if (!this.view || this.grip.moved) return;
      const { id, waits, ...first } = this.grip;
      this.grip = null;
      if (!waits) this.view.begin();
      this.pointers.set(id, first);
    } else if (!(this.view && [...this.pointers.values()].some((q) => !q.stick))) {
      // (a thumb that has lain on the stick since the run-up is no part of a pinch)
      const waits = !!this.view && !!this.grips && e.pointerType === 'touch';
      if (waits ? this.grips!(e.clientX, e.clientY) : this.grab?.('down', e.clientX, e.clientY)) {
        this.grip = { ...p, id: e.pointerId, waits };
        return;
      }
    }
    if (this.enabled && this.walks && e.pointerType === 'touch' && !this.stick.on && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.4) {
      p.stick = true;
      Object.assign(this.stick, { on: true, ox: e.clientX, oy: e.clientY, x: 0, y: 0, run: false, dash: 0 });
    }
    this.pointers.set(e.pointerId, p);
    this.pinch = null;
  };

  /** The finger that waited has made up its mind: it takes hold where it landed. */
  private take(): void {
    if (!this.grip?.waits) return;
    this.grip.waits = false;
    if (!this.grab?.('down', this.grip.sx, this.grip.sy)) this.grip = null;
  }

  private forget(kind: string): void {
    if (this.grip?.kind === kind) {
      const { x, y, waits } = this.grip;
      this.grip = null;
      if (!waits) this.grab?.('up', x, y);
    }
    for (const [id, p] of this.pointers) if (p.kind === kind) this.leave(id, p);
  }

  private onMove = (e: PointerEvent): void => {
    if (this.grip?.id === e.pointerId) {
      const g = this.grip;
      g.x = e.clientX;
      g.y = e.clientY;
      const far = Math.hypot(g.x - g.sx, g.y - g.sy);
      if (far > 9) g.moved = true;
      if (far > 4) this.take();
      if (!g.waits) this.grab?.('move', e.clientX, e.clientY);
      return;
    }
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 7) p.moved = true;
    if (p.stick) {
      const mx = e.clientX - this.stick.ox;
      const my = e.clientY - this.stick.oy;
      const m = Math.hypot(mx, my);
      const k = m > STICK_RADIUS ? STICK_RADIUS / m : 1;
      Object.assign(this.stick, stickAt(mx, my));
      if (p.moved && this.stickEl) {
        this.stickEl.hidden = false;
        this.stickEl.style.left = this.stick.ox + 'px';
        this.stickEl.style.top = this.stick.oy + 'px';
        (this.stickEl.firstElementChild as HTMLElement | null)?.style.setProperty('transform', `translate(${mx * k}px,${my * k}px)`);
      }
      return;
    }
    const [a, b] = [...this.pointers.values()].filter((q) => !q.stick);
    if (b) {
      const now = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const was = this.pinch;
      this.pinch = now;
      if (!was) return;
      if (this.view) {
        this.view.slide(now.x - was.x, now.y - was.y);
        this.view.grow(now.d / was.d, now.x, now.y);
      } else this.zoom += (was.d - now.d) * 0.02;
      return;
    }
    if (!p.moved) return;
    if (this.view) return this.view.slide(dx, dy);
    this.lookX += dx;
    this.lookY += dy;
  };

  private onUp = (e: PointerEvent): void => {
    if (this.grip?.id === e.pointerId) {
      if (e.type === 'pointerup') this.take();
      const held = this.grip && !this.grip.waits;
      this.grip = null;
      if (held) this.grab?.('up', e.clientX, e.clientY);
      return;
    }
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    this.leave(e.pointerId, p);
    if (!p.stick && !p.moved && performance.now() - p.t < 450) this.tap = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
  };

  /** A pointer that held nothing has left the scene. */
  private leave(id: number, p: Pointer): void {
    this.pointers.delete(id);
    this.pinch = null;
    if (!p.stick) return;
    Object.assign(this.stick, { on: false, x: 0, y: 0, run: false, dash: 0 });
    if (this.stickEl) this.stickEl.hidden = true;
  }
}
