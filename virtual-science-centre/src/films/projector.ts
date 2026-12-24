// The projector: runs one film, with its sound, and draws it either all round the student (the dome view) or on a flat
// screen. The film is drawn into a picture of its own each frame. In the dome view that picture lies behind the hall, where
// the dome's screen would be, and turns with the student's head; in the flat view it is all there is.
import * as THREE from 'three';
import { clamp } from '../core/math';
import type { Quality } from '../core/types';
import type { Caption, Film, FilmCtx, FilmId, FilmView, Reel } from './types';

/** the shape of the flat view's picture, width to height */
export const FLAT = 2.1;
/** what the seats of the dome face on the map is east; the film's camera looks along its own -z */
const SEATS = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
/** the sound may run this far from the picture, in seconds, before the picture jumps to it */
const SLIP = 0.3;

export interface SoundSetting {
  /** 0..1, already with the muting in it */
  level: number;
}

/** sound tracks that have been touched off and wait for their film */
const waiting = new WeakSet<HTMLAudioElement>();

/**
 * The sound track of a film, touched off without a sound. Call it in the very click or key press that asks for the film: a
 * phone only lets a sound start later if a touch has started it once, and the film itself takes a moment to load.
 */
export function openSound(id: FilmId): HTMLAudioElement | null {
  if (typeof Audio !== 'function') return null;
  const a = new Audio(new URL(`films/${id}.mp3`, document.baseURI).href);
  a.preload = 'auto';
  a.muted = true;
  waiting.add(a);
  void a.play().then(
    () => waiting.has(a) && a.pause(),
    () => {}, // (refused, or no such file: Projector.play asks again and sees to it)
  );
  return a;
}

export class Projector {
  /** seconds into the film */
  time = 0;
  playing = false;
  view: FilmView = 'dome';
  readonly reel: Reel;
  /** behind everything in the dome: hang it in the hall's scene */
  readonly backdrop: THREE.Mesh;
  /** the flat view's own scene: the picture on black */
  readonly flat = new THREE.Scene();
  private readonly sheet: THREE.Mesh;
  private readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  private readonly look: THREE.ShaderMaterial;
  private rt: THREE.WebGLRenderTarget | null = null;
  private readonly size = new THREE.Vector2();
  private heard = false;
  /** the device did not let the sound start by itself: the film stands still until the student presses Play */
  refused = false;
  private readonly forward = new THREE.Quaternion();

  /** `audio`: the sound track from openSound, or null for a silent showing */
  constructor(readonly film: Film, private ctx: FilmCtx, private readonly audio: HTMLAudioElement | null = null) {
    this.reel = film.open(ctx);
    this.look = new THREE.ShaderMaterial({
      uniforms: { film: { value: null }, light: { value: 0 }, box: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'uniform vec2 box; varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * box, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D film; uniform float light; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(film, vUv).rgb * light, 1.0); }',
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    const make = (): THREE.Mesh => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.look);
      m.frustumCulled = false;
      m.renderOrder = -1000;
      m.name = 'film';
      return m;
    };
    this.backdrop = make();
    this.sheet = make();
    this.flat.background = new THREE.Color(0x000000);
    this.flat.add(this.sheet);
    if (!audio) return;
    audio.addEventListener('playing', () => this.playing && (this.heard = true));
    audio.addEventListener('error', () => (this.heard = false));
    // the device itself has stopped the sound (a call, the headphones pulled out): the picture stops with it
    audio.addEventListener('pause', () => this.heard && !audio.ended && (this.playing = false));
  }

  /** Called on every frame of the showing. */
  setSound(s: SoundSetting): void {
    if (!this.audio || !this.playing) return;
    this.audio.volume = clamp(s.level, 0, 1);
    this.audio.muted = s.level === 0;
  }

  /** Draw every scene once, very small, so that its shaders and textures are on the graphics card and no cut stops to load. */
  prepare(q: Quality): void {
    const r = this.ctx.renderer;
    const rt = new THREE.WebGLRenderTarget(64, 32, { type: THREE.HalfFloatType, samples: q.msaa });
    const cam = this.camera;
    for (const s of this.reel.scenes) {
      this.reel.at(s.warm, this.view);
      cam.near = this.reel.near;
      cam.far = this.reel.far;
      cam.aspect = 2;
      cam.fov = 100;
      cam.position.copy(this.reel.pose.position);
      cam.quaternion.copy(this.reel.pose.quaternion);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      r.setRenderTarget(rt);
      r.render(this.reel.scene, cam);
    }
    r.setRenderTarget(null);
    rt.dispose();
    this.reel.at(this.time, this.view);
  }

  play(): void {
    if (this.over) return;
    this.playing = true;
    this.refused = false;
    if (!this.audio) return;
    waiting.delete(this.audio);
    this.audio.currentTime = this.time;
    void this.audio.play().then(
      () => (this.heard = this.playing),
      (e: unknown) => {
        this.heard = false;
        // (a track that is missing or broken leaves a silent film with its subtitles)
        if ((e as { name?: string } | null)?.name !== 'NotAllowedError' || !this.playing) return;
        this.playing = false;
        this.refused = true;
      },
    );
  }
  pause(): void {
    this.playing = false;
    this.audio?.pause();
  }
  /** go to a time in the film */
  seek(t: number): void {
    this.time = clamp(t, 0, this.film.seconds);
    if (this.audio && Number.isFinite(this.audio.duration)) this.audio.currentTime = Math.min(this.time, this.audio.duration - 0.05);
    // (a track that had come to its end starts again)
    if (this.playing && this.audio?.paused) this.play();
  }
  get over(): boolean {
    return this.time >= this.film.seconds;
  }

  tick(dt: number): void {
    if (this.playing) {
      const a = this.audio;
      if (a && this.heard && !a.ended && !a.paused) {
        // the picture follows the sound track. While the track is loading, both wait
        const off = a.currentTime - this.time;
        if (a.readyState >= 3 || off > 0) this.time += Math.abs(off) > SLIP ? off : Math.max(0, dt + (off - dt) * 0.08);
      } else this.time += dt;
      if (this.over) {
        this.time = this.film.seconds;
        this.pause();
      }
    }
    this.reel.at(this.time, this.view);
    this.look.uniforms.light.value = this.reel.light;
  }

  get caption(): Caption | null {
    return this.film.captions.find((c) => this.time >= c.from && this.time < c.to) ?? null;
  }

  /** Draw this moment of the film into its own picture. `eye` is the camera in the hall. */
  draw(renderer: THREE.WebGLRenderer, eye: THREE.PerspectiveCamera, q: Quality): void {
    renderer.getDrawingBufferSize(this.size);
    let { x: w, y: h } = this.size;
    const box = this.look.uniforms.box.value as THREE.Vector2;
    box.set(1, 1);
    const flat = this.view === 'flat';
    if (flat) {
      if (w / h > FLAT) {
        const fit = Math.round(h * FLAT);
        box.x = fit / w;
        w = fit;
      } else {
        const fit = Math.round(w / FLAT);
        box.y = fit / h;
        h = fit;
      }
    }
    if (!this.rt || this.rt.width !== w || this.rt.height !== h || this.rt.samples !== q.msaa) {
      this.rt?.dispose();
      this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, samples: q.msaa });
      this.look.uniforms.film.value = this.rt.texture;
    }
    const r = this.reel;
    const cam = this.camera;
    cam.near = r.near;
    cam.far = r.far;
    cam.aspect = w / h;
    cam.position.copy(r.pose.position);
    if (flat) {
      cam.fov = r.pose.fov;
      cam.quaternion.copy(r.pose.quaternion);
    } else {
      // the student's look, measured from the way the seats face, on top of the way the film faces
      cam.fov = eye.fov;
      eye.getWorldQuaternion(this.forward);
      cam.quaternion.copy(r.pose.quaternion).multiply(SEATS).multiply(this.forward);
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.setRenderTarget(this.rt);
    renderer.render(r.scene, cam);
    renderer.shadowMap.autoUpdate = shadows;
    renderer.setRenderTarget(null);
  }

  dispose(): void {
    this.pause();
    if (this.audio) {
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.backdrop.removeFromParent();
    this.reel.dispose();
    this.rt?.dispose();
    this.look.dispose();
    this.backdrop.geometry.dispose();
    this.sheet.geometry.dispose();
  }
}
