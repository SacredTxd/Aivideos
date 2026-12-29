// The microphone of the Scream meter. The browser asks the student first. The sound goes no further than this page: it
// is turned into one number, how loud, sixty times a second, and that number is all that is looked at. Nothing is
// recorded, kept or sent, and the microphone is switched off as soon as the ride is over.
import { decibels } from './scream-meter.model';

/** Why the microphone cannot be used. */
export type Trouble = 'unavailable' | 'blocked' | 'none' | 'busy';

export const micOffered = (): boolean => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof AudioContext !== 'undefined';

export class Loudness {
  private stream: MediaStream | null = null;
  private audio: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private samples = new Float32Array(2048);
  private closed = false;

  /** Ask for the microphone. Call it from a click. Resolves with what went wrong, or null. */
  async open(): Promise<Trouble | null> {
    if (!micOffered()) return 'unavailable';
    // made while the click still counts: some browsers keep a later one silent
    this.audio = new AudioContext();
    try {
      // without the clean-up meant for phone calls, which makes loud voices quieter and quiet ones louder
      this.stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (this.closed) {
        this.close();
        return 'busy';
      }
      await this.audio.resume();
      this.analyser = this.audio.createAnalyser();
      this.analyser.fftSize = this.samples.length;
      this.audio.createMediaStreamSource(this.stream).connect(this.analyser);
      return null;
    } catch (e) {
      this.close();
      const name = (e as DOMException)?.name;
      return name === 'NotFoundError' || name === 'OverconstrainedError' ? 'none' : name === 'NotReadableError' || name === 'AbortError' ? 'busy' : 'blocked';
    }
  }

  /** How loud it is now, in decibels below the loudest the microphone can give. */
  read(): number {
    if (!this.analyser) return -100;
    this.analyser.getFloatTimeDomainData(this.samples);
    return decibels(this.samples);
  }

  /** The last forty milliseconds of sound and how many samples a second there are, for a game that asks how high a note is. */
  wave(): { samples: Float32Array; rate: number } | null {
    if (!this.analyser || !this.audio) return null;
    this.analyser.getFloatTimeDomainData(this.samples);
    return { samples: this.samples, rate: this.audio.sampleRate };
  }

  close(): void {
    this.closed = true;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.analyser = null;
    void this.audio?.close().catch(() => {});
    this.audio = null;
  }
}
