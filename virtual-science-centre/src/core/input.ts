// Keyboard, mouse and touch, folded into one small state the player controller reads each frame.
// Laptop: W A S D or arrows to move, Shift to run, Space to jump, drag to look (or Q and R to turn), wheel to zoom,
// click the ground to walk there.
// Touch: left thumb joystick, drag elsewhere to look, pinch to zoom, tap the ground to walk there.
// Swimming adds Space to rise and C to sink; on touch the interface shows a button for each (see setRise).
import { clamp } from './math';

export type InputEvent = 'interact' | 'passport' | 'menu' | 'map' | 'perf' | 'jump';

export interface InputFrame {
  /** strafe, -1 (left) .. 1 (right) */
  moveX: number;
  /** forward, -1 (back) .. 1 (ahead) */
  moveY: number;
  run: boolean;
  /** look movement since the last frame, in CSS pixels */
  lookX: number;
  lookY: number;
  /** the view turned with the keys: Q (-1, left) or R (1, right), for as long as the key is held */
  turn: number;
  /** zoom steps since the last frame (positive = further away) */
  zoom: number;
  /** a tap or click on the scene since the last frame, in canvas client coordinates */
  tap: { x: number; y: number } | null;
  /** while swimming: rise (1) or sink (-1). Space and C, or the two touch buttons */
  rise: number;
}

interface Pointer {
  x: number;
  y: number;
  sx: number;
  sy: number;
  t: number;
  moved: boolean;
  stick: boolean;
}

const STICK_RADIUS = 46;

export class Input {
  /** false while a panel, dialogue or menu owns the keyboard */
  enabled = true;
  /** false while the student only looks about, as in a film: then no thumb stick appears */
  walks = true;
  /** true while the student explores the museum: Tab then opens the passport */
  explores = true;
  /** pointers that started on the scene are offered here first; return true to take the gesture (used by station simulations) */
  grab: ((type: 'down' | 'move' | 'up', x: number, y: number) => boolean) | null = null;

  private keys = new Set<string>();
  private pointers = new Map<number, Pointer>();
  private stick = { on: false, ox: 0, oy: 0, x: 0, y: 0 };
  private pinch = 0;
  private lookX = 0;
  private lookY = 0;
  private zoom = 0;
  private tap: { x: number; y: number } | null = null;
  private lift = 0;
  private grabbed = new Set<number>();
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
      if (this.enabled) this.zoom += Math.sign(e.deltaY);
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
    const k = this.keys;
    const on = this.enabled;
    const f: InputFrame = {
      moveX: on ? clamp((k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + this.stick.x, -1, 1) : 0,
      moveY: on ? clamp((k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - this.stick.y, -1, 1) : 0,
      run: on && (k.has('ShiftLeft') || k.has('ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > 0.92),
      lookX: this.lookX,
      lookY: this.lookY,
      turn: on ? (k.has('KeyR') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0) : 0,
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
    if (e.code === 'Space' && !onButton) this.emit('jump');
  };

  private onDown = (e: PointerEvent): void => {
    this.canvas.focus({ preventScroll: true });
    try { this.canvas.setPointerCapture(e.pointerId); } catch {}
    if (this.grab?.('down', e.clientX, e.clientY)) { this.grabbed.add(e.pointerId); return; }
    const p: Pointer = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false, stick: false };
    if (this.enabled && this.walks && e.pointerType === 'touch' && !this.stick.on && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.4) {
      p.stick = true;
      Object.assign(this.stick, { on: true, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    }
    this.pointers.set(e.pointerId, p);
    this.pinch = 0;
  };

  private onMove = (e: PointerEvent): void => {
    if (this.grabbed.has(e.pointerId)) { this.grab?.('move', e.clientX, e.clientY); return; }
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
      this.stick.x = (mx * k) / STICK_RADIUS;
      this.stick.y = (my * k) / STICK_RADIUS;
      if (p.moved && this.stickEl) {
        this.stickEl.hidden = false;
        this.stickEl.style.left = this.stick.ox + 'px';
        this.stickEl.style.top = this.stick.oy + 'px';
        (this.stickEl.firstElementChild as HTMLElement | null)?.style.setProperty('transform', `translate(${mx * k}px,${my * k}px)`);
      }
      return;
    }
    const free = [...this.pointers.values()].filter((q) => !q.stick);
    if (free.length === 2) {
      const d = Math.hypot(free[0].x - free[1].x, free[0].y - free[1].y);
      if (this.pinch) this.zoom += (this.pinch - d) * 0.02;
      this.pinch = d;
      return;
    }
    if (!p.moved) return;
    this.lookX += dx;
    this.lookY += dy;
  };

  private onUp = (e: PointerEvent): void => {
    if (this.grabbed.delete(e.pointerId)) { this.grab?.('up', e.clientX, e.clientY); return; }
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    this.pointers.delete(e.pointerId);
    this.pinch = 0;
    if (p.stick) {
      this.stick.on = false;
      this.stick.x = this.stick.y = 0;
      if (this.stickEl) this.stickEl.hidden = true;
      return;
    }
    if (!p.moved && performance.now() - p.t < 450) this.tap = { x: e.clientX, y: e.clientY };
  };
}
