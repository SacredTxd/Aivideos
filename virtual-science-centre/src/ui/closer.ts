// Looking closer at a station's exhibit. Two fingers, the wheel or a button make the picture larger, and a drag slides
// it. Only the picture grows: the exhibit and the camera stay where they are, so everything on it can still be handled.
import { clamp } from '../core/math';

/** How the picture lies: slid left by x and up by y CSS pixels, and drawn this large (see Game.setViewShift). */
export interface Lie {
  x: number;
  y: number;
  zoom: number;
}

/** The part of the screen that the panels leave free: its middle, and how far it reaches from there to each side, in CSS pixels. */
export interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** how much larger the picture gets at most, and with one press of the button */
export const MOST = 4;
export const PRESS = 2.2;
/** how far the picture may be slid: 1 brings its edge to the edge of the free part of the screen, more brings in what lies beyond */
const REACH = 1.4;

export class Closer {
  /** how much larger than at rest the picture is drawn */
  k = 1;
  /** how far it has been slid to the right and down */
  x = 0;
  y = 0;
  private room: Room = { x: 0, y: 0, w: 0, h: 0 };

  get on(): boolean {
    return this.k > 1.02;
  }

  /** The panels have changed: this is the part of the screen they leave now. */
  fit(room: Room): void {
    this.room = room;
    this.keep();
  }

  /** Larger by this factor (under 1: smaller) about a point of the screen, which stays where it is. */
  grow(by: number, x: number, y: number): void {
    const k = clamp(this.k * by, 1, MOST);
    const r = k / this.k;
    const dx = x - this.room.x;
    const dy = y - this.room.y;
    this.x = dx - r * (dx - this.x);
    this.y = dy - r * (dy - this.y);
    this.k = k;
    this.keep();
  }

  slide(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
    this.keep();
  }

  /** The whole exhibit again. */
  back(): void {
    this.k = 1;
    this.x = this.y = 0;
  }

  /** Where the picture lies now, on a screen of W by H, when it lies at `rest` while nothing is enlarged. */
  lie(rest: Lie, W: number, H: number): Lie {
    const more = this.k - 1;
    return { x: this.k * rest.x + more * (this.room.x - W / 2) - this.x, y: this.k * rest.y + more * (this.room.y - H / 2) - this.y, zoom: this.k * rest.zoom };
  }

  /** nobody can slide the picture off the screen */
  private keep(): void {
    const x = (this.k - 1) * this.room.w * REACH;
    const y = (this.k - 1) * this.room.h * REACH;
    this.x = clamp(this.x, -x, x);
    this.y = clamp(this.y, -y, y);
  }
}
