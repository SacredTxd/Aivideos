import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { film as aurora } from '../../src/films/aurora';
import { film as dinosaurs } from '../../src/films/dinosaurs';
import { film as humans } from '../../src/films/humans';
import { openSound, Projector } from '../../src/films/projector';
import type { Film, FilmCtx } from '../../src/films/types';

/** A stand-in for the browser's sound: it plays when it is let, and says so as the real one does. */
class FakeAudio extends EventTarget {
  static last: FakeAudio;
  /** what the next play() does */
  static rule: 'plays' | 'refused' | 'missing' = 'plays';
  preload = '';
  muted = false;
  volume = 1;
  currentTime = 0;
  duration = 100;
  readyState = 4;
  paused = true;
  ended = false;
  constructor(readonly src: string) {
    super();
    FakeAudio.last = this;
  }
  play(): Promise<void> {
    const { rule } = FakeAudio;
    if (rule !== 'plays') return Promise.reject(Object.assign(new Error(rule), { name: rule === 'refused' ? 'NotAllowedError' : 'NotSupportedError' }));
    this.paused = false;
    this.ended = false;
    queueMicrotask(() => this.dispatchEvent(new Event('playing')));
    return Promise.resolve();
  }
  pause(): void {
    if (this.paused) return;
    this.paused = true;
    queueMicrotask(() => this.dispatchEvent(new Event('pause')));
  }
  removeAttribute(): void {}
  load(): void {}
}
const settle = () => new Promise((r) => setTimeout(r, 0));

const scene = new THREE.Scene();
const film: Film = {
  id: 'aurora',
  seconds: 20,
  sound: 'aurora.mp3',
  captions: [],
  open: () => ({ at() {}, scene, pose: { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), fov: 50 }, light: 1, glow: new THREE.Color(), near: 0.1, far: 10, scenes: [], dispose() {} }),
};

describe('the sound of a film', () => {
  beforeEach(() => {
    FakeAudio.rule = 'plays';
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('document', { baseURI: 'http://centre.test/page/' });
  });
  afterEach(() => void vi.unstubAllGlobals());

  const show = () => {
    const audio = openSound('aurora')!;
    return { audio: FakeAudio.last, p: new Projector(film, {} as FilmCtx, audio) };
  };

  it('is in the file that is named after the film', () => {
    for (const f of [aurora, dinosaurs, humans]) expect(f.sound).toBe(`${f.id}.mp3`);
    openSound('humans');
    expect(FakeAudio.last.src).toBe('http://centre.test/page/films/humans.mp3');
  });

  it('is touched off without a sound by the press that asks for the film, and waits', async () => {
    const { audio, p } = show();
    expect([audio.paused, audio.muted]).toEqual([false, true]);
    await settle();
    expect(audio.paused).toBe(true);
    expect(p.playing).toBe(false);
    p.play();
    p.setSound({ level: 0.6 });
    await settle();
    expect([audio.paused, audio.muted, audio.volume, audio.currentTime]).toEqual([false, false, 0.6, 0]);
    // the picture keeps to the sound
    audio.currentTime = 1.5;
    p.tick(0.016);
    expect(p.time).toBeCloseTo(1.5, 6);
  });

  it('goes on when the film begins before the first touch has been answered', async () => {
    const { audio, p } = show();
    p.play();
    await settle();
    expect([audio.paused, p.playing]).toEqual([false, true]);
  });

  it('makes the film wait for a press when the device refuses to start it', async () => {
    FakeAudio.rule = 'refused';
    const { audio, p } = show();
    await settle();
    p.play();
    await settle();
    expect([p.playing, p.refused, p.time]).toEqual([false, true, 0]);
    p.tick(0.5);
    expect(p.time).toBe(0);
    // the student presses Play
    FakeAudio.rule = 'plays';
    p.play();
    await settle();
    expect([p.playing, p.refused, audio.paused]).toEqual([true, false, false]);
  });

  it('stops the film with it when the device stops it', async () => {
    const { audio, p } = show();
    p.play();
    await settle();
    audio.pause();
    await settle();
    expect(p.playing).toBe(false);
  });

  it('leaves a silent film when the file is not there', async () => {
    FakeAudio.rule = 'missing';
    const { p } = show();
    p.play();
    await settle();
    expect([p.playing, p.refused]).toEqual([true, false]);
    p.tick(0.5);
    expect(p.time).toBeCloseTo(0.5, 6);
  });
});
