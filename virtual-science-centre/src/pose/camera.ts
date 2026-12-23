// The student's camera and the tracker that watches it. The picture goes from the camera to a worker on this
// computer, one frame at a time, and only the places of the joints come back. No picture is kept, recorded or
// sent anywhere, and the camera is switched off as soon as the class ends.
import type { FromWorker, ToWorker } from './messages';

/** Why the camera cannot be used, in the order it is found out. */
export type Trouble = 'unavailable' | 'blocked' | 'none' | 'busy' | 'files';

/** One look at the student. `tag` is whatever the caller handed over with the frame. */
export interface Look {
  tag: number;
  joints: Float32Array | null;
}

/** the frame handed to the tracker is no wider than this: the joints are found as well in a small picture as in a large one */
const WIDE = 480;

/** Whether it is worth offering the camera at all. A page opened as a file has no tracker files beside it. */
export const cameraOffered = (): boolean => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof Worker !== 'undefined' && location.protocol !== 'file:';

export class BodyCamera {
  readonly video = document.createElement('video');
  /** the newest look at the student; read it once with `take()` */
  private look: Look | null = null;
  private stream: MediaStream | null = null;
  private worker: Worker | null = null;
  private busy = false;
  private closed = false;
  private seenFrame = -1;
  private lastAt = 0;
  /** how long the tracker takes over one frame, in milliseconds */
  took = 0;
  /** true once the first frame has been looked at */
  live = false;

  constructor() {
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.setAttribute('aria-hidden', 'true');
  }

  get aspect(): number {
    return this.video.videoWidth && this.video.videoHeight ? this.video.videoWidth / this.video.videoHeight : 4 / 3;
  }

  /** Ask for the camera and get the tracker ready. Call it from a click. Resolves with what went wrong, or null. */
  async open(): Promise<Trouble | null> {
    if (!cameraOffered()) return 'unavailable';
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    } catch (e) {
      const name = (e as DOMException)?.name;
      return name === 'NotFoundError' || name === 'OverconstrainedError' ? 'none' : name === 'NotReadableError' || name === 'AbortError' ? 'busy' : 'blocked';
    }
    if (this.closed) {
      this.close();
      return 'busy';
    }
    this.video.srcObject = this.stream;
    try {
      await this.video.play();
      await this.openTracker(new URL('pose/', document.baseURI).href);
    } catch {
      this.close();
      return 'files';
    }
    return null;
  }

  private async openTracker(base: string): Promise<void> {
    // fetched first, so that a page without the files finds out at once, whatever its server answers with
    const r = await fetch(`${base}pose-worker.js`);
    const code = r.ok ? await r.text() : '';
    if (!code || code.trimStart().startsWith('<')) throw new Error('no tracker beside this page');
    const start = (url: string): Promise<Worker> =>
      new Promise((ready, fail) => {
        const w = new Worker(url);
        const late = setTimeout(() => fail(new Error('the tracker did not start')), 60000);
        const end = (why: Error | null): void => {
          clearTimeout(late);
          if (!why) return ready(w);
          w.terminate();
          fail(why);
        };
        w.onerror = () => end(new Error('the tracker stopped'));
        w.onmessage = (e: MessageEvent<FromWorker>) => {
          if (e.data.type === 'ready') end(null);
          else if (e.data.type === 'failed') end(new Error(e.data.why));
        };
        w.postMessage({ type: 'open', base } satisfies ToWorker);
      });
    let worker: Worker;
    try {
      worker = await start(`${base}pose-worker.js`);
    } catch (e) {
      // some hosts allow a worker only from the page's own memory
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      try {
        worker = await start(url);
      } catch {
        throw e;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    if (this.closed) {
      worker.terminate();
      return;
    }
    worker.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data;
      if (m.type !== 'pose') return;
      this.busy = false;
      this.took = m.took;
      this.live = true;
      this.look = { tag: this.tag, joints: m.joints };
    };
    worker.onerror = () => (this.busy = false);
    this.worker = worker;
  }

  private tag = 0;

  /** Hand the tracker the picture as it is now, if it is free and the picture is new. Call it every frame. */
  watch(tag: number): void {
    const v = this.video;
    if (!this.worker || this.busy || v.readyState < 2 || !v.videoWidth) return;
    if (v.currentTime === this.seenFrame) return;
    this.seenFrame = v.currentTime;
    this.busy = true;
    this.tag = tag;
    const at = Math.max(this.lastAt + 1, Math.round(performance.now()));
    this.lastAt = at;
    const w = Math.min(WIDE, v.videoWidth);
    const size = { resizeWidth: w, resizeHeight: Math.round((w * v.videoHeight) / v.videoWidth) };
    createImageBitmap(v, size)
      .catch(() => createImageBitmap(v))
      .then(
        (image) => {
          if (!this.worker) image.close();
          else this.worker.postMessage({ type: 'frame', image, at } satisfies ToWorker, [image]);
        },
        () => (this.busy = false),
      );
  }

  /** The newest look, once. */
  take(): Look | null {
    const l = this.look;
    this.look = null;
    return l;
  }

  /** The camera's light goes out and the tracker is put away. */
  close(): void {
    this.closed = true;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.worker?.terminate();
    this.worker = null;
    this.look = null;
  }
}
