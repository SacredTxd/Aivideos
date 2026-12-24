// The camera for the mirror. The picture goes from the camera to a canvas on this page and nowhere else. Nothing is
// recorded, kept or sent, and the camera is switched off as soon as the still is taken, the page closes or the tab hides.

/** Why the camera cannot be used, in plain words. */
export type Trouble = 'unavailable' | 'blocked' | 'none' | 'busy';

export const TROUBLE: Record<Trouble, string> = {
  unavailable: 'This browser cannot open a camera here. The matching game needs none.',
  blocked: 'The camera was not allowed, and that is fine. The matching game needs none. If you have just allowed it, this page may load again and bring you back here. To use the mirror after all, allow the camera with the sign beside the address of this page. Inside an app there may be no such sign: open the page in your browser instead.',
  none: 'No camera was found on this device. The matching game needs none.',
  busy: 'The camera is in use by another program. Close that one and try again.',
};

export const cameraOffered = (): boolean => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

export class MirrorCamera {
  readonly video = document.createElement('video');
  private stream: MediaStream | null = null;
  private closed = false;

  constructor() {
    this.video.muted = true;
    this.video.playsInline = true;
  }

  /** Ask for the camera. Call it from a click. Resolves with what went wrong, or null. */
  async open(): Promise<Trouble | null> {
    if (!cameraOffered()) return 'unavailable';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } } });
      if (this.closed) {
        // the page closed while the browser was still asking
        stream.getTracks().forEach((t) => t.stop());
        return 'busy';
      }
      this.stream = stream;
      this.video.srcObject = stream;
      await this.video.play();
      return null;
    } catch (e) {
      this.close();
      const name = (e as DOMException)?.name;
      return name === 'NotFoundError' || name === 'OverconstrainedError' ? 'none' : name === 'NotReadableError' || name === 'AbortError' ? 'busy' : 'blocked';
    }
  }

  get ready(): boolean {
    return this.video.readyState >= 2 && this.video.videoWidth > 0;
  }

  private shown = -1;
  /** true once for each new picture of the camera */
  get fresh(): boolean {
    if (!this.ready || this.video.currentTime === this.shown) return false;
    this.shown = this.video.currentTime;
    return true;
  }

  /** Draw the picture as a mirror shows it: the middle of the frame, square, a little enlarged. */
  drawTo(c: CanvasRenderingContext2D): void {
    const [vw, vh] = [this.video.videoWidth, this.video.videoHeight];
    const { width, height } = c.canvas;
    const side = Math.min(vw, vh) / (Math.min(vw, vh) >= 700 ? 1.45 : 1.15);
    c.save();
    c.setTransform(-1, 0, 0, 1, width, 0);
    c.drawImage(this.video, (vw - side) / 2, (vh - side) / 2, side, side, 0, 0, width, height);
    c.restore();
  }

  /** The camera's light goes out. */
  close(): void {
    this.closed = true;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
  }
}
