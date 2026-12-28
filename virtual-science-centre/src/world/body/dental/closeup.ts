// The close-up picture of the dental clinic: the front teeth, the molar or an X-ray picture, with the tool in the
// student's hand over it. It lies far below the ground, and while it is on nothing else of the museum is drawn. It is
// built when the clinic is first opened and thrown away when the student leaves. The game (src/minigames/games/
// dental-clinic.ts) says which tool is held and where the pointer is.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../../../core/math';
import type { Atmosphere, CameraShot, Lamp } from '../../../core/types';
import type { Film } from '../../../minigames/games/dental-clinic.model';
import { gumLine, JOB } from './arch';
import { Bits } from './bits';
import { filmTexture } from './film';
import { CUP, FrontTeeth, TIP } from './front';
import { makeLook, type Look } from './look';
import { MolarSet, upperRow } from './molar';
import { FIRST, REACH, rim } from './cavity';
import { CrownMolar, SHOULDER, TINTS } from './stump';
import { makeTools, type Tool, type ToolId } from './tools';

export type View = 'front' | 'molar' | 'film';

/** where the set lies: under the ground, away from the canal of the coaster */
export const CLINIC = new THREE.Vector3(-260, -140, -80);
/** the X-ray picture hangs here, this wide */
const FILM_W = 4.2;
const FILM_H = (FILM_W * 636) / 1024;
/** the place on the gum for the injection */
export const NEEDLE = { x: 0.35, z: 1.62 } as const;

/** how each view is lit and seen */
const VIEWS: Record<View, { from: [number, number, number]; at: [number, number, number]; fov: number; wide: number; tall: number }> = {
  front: { from: [0.25, 2.1, 7], at: [0, 1.06, 0], fov: 33, wide: 7.4, tall: 4.15 },
  molar: { from: [0.1, 6.0, 2.35], at: [0, 1.0, 0.02], fov: 30, wide: 3.5, tall: 2.75 },
  film: { from: [0, 0, 7], at: [0, 0, 0], fov: 33, wide: 4.5, tall: 4.12 },
};

/** the molar from the side, for the bite on the blue paper */
const LOW: { from: [number, number, number]; at: [number, number, number] } = { from: [0.5, 2.5, 6], at: [0, 1.28, 0] };

/** a deep hole is looked into from straight above, so that its near wall does not hide the bottom */
const STEEP: [number, number, number] = [0.1, 6.9, 0.75];

/** the way a tool is held: its axis away from the tooth, and the side that its handle leaves to */
const HOLD: Record<'front' | 'molar', THREE.Quaternion> = (() => {
  const make = (y: [number, number, number], x: [number, number, number]): THREE.Quaternion => {
    const [Y, X] = [new THREE.Vector3(...y).normalize(), new THREE.Vector3(...x)];
    X.addScaledVector(Y, -X.dot(Y)).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y)));
  };
  return { front: make([0.35, 0.3, 0.85], [0.85, -0.45, 0.25]), molar: make([0.1, 0.9, -0.3], [0.86, 0.4, 0.42]) };
})();

const v3 = (p: readonly [number, number, number]): THREE.Vector3 => new THREE.Vector3(...p);

export class CloseUp {
  readonly object = new THREE.Group();
  readonly front: FrontTeeth;
  readonly molar: MolarSet;
  readonly bits: Bits;
  readonly air: Partial<Atmosphere>;
  readonly shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 33 };
  view: View = 'front';
  /** the place under the tip: (s, y) on the front teeth, (x, z) on the molar, the picture's measure on a film */
  readonly at = { a: 0, b: 0, on: 'air' as 'tooth' | 'gum' | 'air' };
  readonly tip = new THREE.Vector3();
  readonly out = new THREE.Vector3(0, 0, 1);
  private readonly look: Look;
  private readonly tools: Record<ToolId, Tool>;
  private held: Tool | null = null;
  private readonly tube: Tool;
  private hooked = 0;
  private readonly ring: THREE.Mesh;
  private readonly aim: THREE.Mesh;
  private readonly blue: THREE.PointLight;
  private readonly beam: THREE.Mesh;
  private readonly film: THREE.Mesh;
  private readonly back: THREE.Mesh;
  private filmTex: THREE.Texture | null = null;
  /** the X-ray picture that hangs there */
  shown: Film | null = null;
  private readonly upper = new THREE.Group();
  /** 0: the molar from above; 1: from the side */
  private low = 0;
  private readonly eye = new THREE.Vector3();
  private biting = -1;
  private working = 0;
  private lit = 0;
  private develop = 0;
  private t = 0;
  private readonly lean = new THREE.Vector2();
  /** the corner of the mouth, where the suction tube is hooked in: at the lower left of the picture in every window */
  private readonly lip = new THREE.Vector3();
  private readonly ray = new THREE.Ray();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly v = new THREE.Vector3();
  private readonly made: { dispose(): void }[] = [];
  private readonly lamps: Lamp[] = [
    { position: [0, 0, 0], colour: 0xfff4e2, intensity: 190, distance: 40 },
    { position: [0, 0, 0], colour: 0xffe0c8, intensity: 40, distance: 30 },
    { position: [0, 0, 0], colour: 0xd6e6ff, intensity: 26, distance: 30 },
  ];

  constructor(renderer: THREE.WebGLRenderer, private readonly o: { calm: boolean }) {
    this.object.name = 'dental-close-up';
    this.object.position.copy(CLINIC);
    this.look = makeLook(renderer);
    this.front = new FrontTeeth(this.look);
    this.molar = new MolarSet(this.look);
    this.bits = new Bits(this.look, o.calm);
    this.tools = makeTools(this.look);
    this.tube = this.tools.suction;
    for (const t of Object.values(this.tools)) this.object.add(t.object);
    this.object.add(this.front.object, this.molar.object, this.bits.object);

    // the ring under the tip shows how far the tool reaches, and the pulsing one where to go
    const g = new THREE.RingGeometry(0.93, 1, 48);
    const ring = (colour: number, opacity: number): THREE.Mesh => {
      const m = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, m);
      mesh.renderOrder = 6;
      mesh.visible = false;
      this.object.add(mesh);
      this.made.push(m);
      return mesh;
    };
    this.ring = ring(0xffffff, 0.55);
    this.aim = ring(0xffc21c, 1);
    // gold between two dark lines: it has to be seen on gum and on a white tooth
    const thick = new THREE.RingGeometry(0.84, 1, 48);
    const lines = new THREE.RingGeometry(0.79, 1.05, 48);
    const ink = new THREE.MeshBasicMaterial({ color: 0x17223a, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const under = new THREE.Mesh(lines, ink);
    this.aim.geometry = thick;
    under.renderOrder = 5;
    this.aim.add(under);
    this.made.push(g, thick, lines, ink);

    this.blue = new THREE.PointLight(0x3f7dff, 0, 6, 1.6);
    const cone = new THREE.CylinderGeometry(0.22, 0.52, 0.62, 30, 1, true);
    const glow = new THREE.MeshBasicMaterial({ color: 0x4f8dff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.beam = new THREE.Mesh(cone, glow);
    this.object.add(this.blue, this.beam);
    this.made.push(cone, glow);

    const plate = new THREE.PlaneGeometry(FILM_W, FILM_H);
    const picture = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
    this.film = new THREE.Mesh(plate, picture);
    this.film.name = 'dental-film';
    const frame = new THREE.Mesh(new THREE.BoxGeometry(FILM_W + 0.24, FILM_H + 0.24, 0.12), this.look.plastic);
    const paint = new Float32Array(frame.geometry.attributes.position.count * 3).fill(0.09);
    frame.geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
    frame.position.z = -0.07;
    this.film.add(frame);
    this.object.add(this.film);
    this.made.push(plate, picture, frame.geometry);

    // the inside of the mouth behind the teeth: dark red, and black towards the top
    const bowl = new THREE.SphereGeometry(16, 32, 20);
    const tone = new Float32Array(bowl.attributes.position.count * 3);
    const [near, far] = [new THREE.Color(0x5a161a), new THREE.Color(0x120405)];
    const c = new THREE.Color();
    for (let i = 0; i < tone.length / 3; i++) {
      const [x, y] = [bowl.attributes.position.getX(i) / 16, bowl.attributes.position.getY(i) / 16];
      c.copy(near).lerp(far, smooth(0, 0.34, Math.hypot(x * 0.55, y - 0.02))).toArray(tone, i * 3);
    }
    bowl.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    const flesh = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
    this.back = new THREE.Mesh(bowl, flesh);
    this.back.name = 'dental-mouth';
    this.back.renderOrder = -1;
    this.object.add(this.back);
    this.made.push(bowl, flesh);

    // the upper teeth that come down on the blue paper
    const row = upperRow();
    this.upper.add(new THREE.Mesh(row.teeth, this.molar.enamel), new THREE.Mesh(row.gum, this.look.gum));
    this.upper.name = 'dental-upper-molars';
    this.upper.visible = false;
    this.object.add(this.upper);
    this.made.push(row.teeth, row.gum);

    this.air = { sky: false, sun: 0, fill: 0.9, fillSky: 0xfff0e4, fillGround: 0x8a3a38, env: 0, exposure: 1, fog: 0x1a0a0b, background: 0x1a0a0b, fogDensity: 0.045, lamps: this.lamps };
    this.show('front', 1.6);
  }

  /** Another picture. `aspect` is the width of the window over its height. */
  show(view: View, aspect: number): void {
    this.view = view;
    this.front.object.visible = view === 'front';
    this.molar.object.visible = view === 'molar';
    this.film.visible = view === 'film';
    this.back.visible = view !== 'film';
    this.hooked = 0;
    this.tube.object.visible = false;
    this.aim.visible = false;
    this.lean.set(0, 0);
    this.low = 0;
    const lamps: [number, number, number][] = view === 'molar' ? [[-2.6, 7.5, 3.2], [4.5, 4.5, 4], [-4, 3, -4]] : [[-2.5, 7, 7], [5, 2.5, 6], [-5, 0, 5]];
    lamps.forEach((p, i) => (this.lamps[i].position = [p[0] + CLINIC.x, p[1] + CLINIC.y, p[2] + CLINIC.z]));
    this.fit(aspect);
  }

  /** the camera as near as the shape of the window allows */
  fit(aspect: number): void {
    const v = VIEWS[this.view];
    const k0 = smooth(0, 1, this.low);
    const [eye, look] = [this.eye.fromArray(this.view === 'molar' && this.molar.tooth.work === 'deep' ? STEEP : v.from).lerp(v3(LOW.from), k0), v3(v.at).lerp(v3(LOW.at), k0)];
    // the X-ray picture hangs beside the patient's card, over the tray
    if (this.view === 'film' && aspect > 1.2) for (const p of [eye, look]) p.set(p.x + 0.62, p.y - 0.2, p.z);
    // on an upright phone the tray is tall: the molar moves up a little
    if (this.view === 'molar' && aspect < 0.9) for (const p of [eye, look]) p.z += 0.3;
    const half = Math.tan((v.fov * Math.PI) / 360);
    const far = Math.max(v.tall / 2 / half, v.wide / 2 / half / aspect);
    // seen from further away the air must not get thicker
    this.air.fogDensity = 0.31 / far;
    this.shot.target.copy(look);
    this.shot.position.copy(eye).sub(this.shot.target).normalize().multiplyScalar(far).add(this.shot.target).add(CLINIC);
    // the corner of the mouth: where the ray through the lower left of the window meets the height of the gum
    const ahead = look.sub(eye).normalize();
    const right = new THREE.Vector3().crossVectors(ahead, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, ahead);
    const [px, py] = this.view === 'molar' ? (aspect < 0.9 ? [-0.66, -0.3] : [-0.82, -0.42]) : aspect < 0.9 ? [-0.68, -0.3] : [-0.72, -0.66];
    const ray = ahead.clone().addScaledVector(right, px * half * aspect).addScaledVector(up, py * half);
    const from = this.shot.position.clone().sub(CLINIC);
    const k = this.view === 'molar' ? (0.75 - from.y) / ray.y : (0.75 - from.z) / ray.z;
    this.lip.copy(from).addScaledVector(ray, k);
    this.shot.target.add(CLINIC);
    this.shot.fov = v.fov;
  }

  /* ------------------------------------------------------------------------------------------------ the tool */

  hold(id: ToolId | null): void {
    if (this.held && this.held !== this.tube) this.held.object.visible = false;
    if (this.held === this.tube && !this.hooked) this.tube.object.visible = false;
    this.held = id ? this.tools[id] : null;
    if (this.held && this.view !== 'film') this.held.object.visible = true;
  }

  /** The pointer's ray, in the world. */
  point(ray: THREE.Ray): void {
    this.ray.origin.copy(ray.origin).sub(CLINIC);
    this.ray.direction.copy(ray.direction);
    if (this.view === 'front') {
      const p = this.front.pick(this.ray);
      this.at.a = p.s;
      this.at.b = p.y;
      this.at.on = p.on;
      if (p.on === 'tooth' || (p.on === 'gum' && p.y > gumLine(p.s) - 0.02)) {
        const top = this.front.spot(p.s, p.y);
        if (this.front.firm(p.s, p.y)) p.point.copy(top.point);
      }
      this.tip.copy(p.point);
      this.out.copy(p.normal);
    } else if (this.view === 'molar') {
      const p = this.molar.pick(this.ray);
      this.at.a = p.x;
      this.at.b = p.z;
      this.at.on = p.on;
      this.tip.copy(p.point);
      this.out.set(0, 1, 0);
    } else {
      const k = -this.ray.origin.z / this.ray.direction.z;
      this.ray.at(k, this.tip);
      this.at.a = this.tip.x / (FILM_W / 2);
      this.at.b = (this.tip.y / (FILM_H / 2)) * 0.62;
      this.at.on = Math.abs(this.at.a) < 1 && Math.abs(this.at.b) < 0.62 ? 'tooth' : 'air';
    }
  }
  /** The tip at a place, for the keys and the button. */
  goTo(a: number, b: number): void {
    this.at.a = a;
    this.at.b = b;
    this.at.on = 'tooth';
    if (this.view === 'front') {
      const p = this.front.spot(a, b);
      this.tip.copy(p.point);
      this.out.copy(p.normal);
      this.at.on = p.on;
    } else if (this.view === 'molar') {
      this.molar.spot(a, b, this.tip);
      this.out.set(0, 1, 0);
      const r = Math.hypot(a, b);
      if (r > 1e-6 && r > rim(a / r, b / r, FIRST) * 1.02) {
        this.at.on = 'gum';
        this.tip.y = 0.15;
      }
    }
  }

  /** the place where the needle, or the suction tube, goes: a pulsing ring */
  target(on: 'needle' | 'corner' | null): void {
    this.aim.visible = !!on;
    if (!on) return;
    if (on === 'needle') this.aim.position.set(NEEDLE.x, 0.12, NEEDLE.z);
    else this.aim.position.copy(this.corner());
    if (this.view === 'molar') this.aim.quaternion.setFromEuler(this.e.set(-Math.PI / 2 + 0.35, 0, 0));
    else this.aim.quaternion.identity();
  }
  /** the ring round a place on the X-ray picture, for the keys */
  ringAt(x: number, y: number): void {
    this.filmSpot(x, y, this.aim.position).sub(CLINIC);
    this.aim.quaternion.identity();
    this.aim.visible = true;
  }
  /** the place of the needle or the corner, for the button */
  spotOf(on: 'needle' | 'corner'): void {
    if (on === 'needle') this.tip.set(NEEDLE.x, 0.12, NEEDLE.z);
    else this.tip.copy(this.corner());
    this.out.set(0, this.view === 'front' ? 0 : 1, this.view === 'front' ? 1 : 0);
    this.at.on = 'gum';
  }
  private corner(): THREE.Vector3 {
    return this.v.copy(this.lip);
  }
  /** is the pointer near enough to the ring? */
  near(on: 'needle' | 'corner'): boolean {
    const p = on === 'needle' ? this.v.set(NEEDLE.x, 0.12, NEEDLE.z) : this.corner();
    const room = on === 'needle' ? 0.42 : 0.7;
    // the pointer is on the ring where it is seen, whatever lies behind it
    return this.tip.distanceTo(p) < room || this.ray.distanceToPoint(p) < room;
  }
  hook(): void {
    this.hooked = 0.001;
    this.tube.object.visible = true;
    this.aim.visible = false;
  }
  get tubeIn(): boolean {
    return this.hooked > 0;
  }

  /** `k`: how hard the tool works, 0 to 1; the lamp shines while it does */
  work(k: number): void {
    this.working = k;
  }
  /** the crown that was made for this tooth has the colour that was chosen */
  match(): void {
    const { tooth } = this.molar;
    if (tooth instanceof CrownMolar) this.tools.crown.enamel!.color.setRGB(...TINTS[tooth.shade]);
  }
  /** The upper tooth comes down on the paper and goes up again. */
  bite(): void {
    this.biting = 0;
  }
  get bites(): boolean {
    return this.biting >= 0;
  }

  /** A new X-ray picture; it is dark until `expose`. */
  load(film: Film): void {
    this.filmTex?.dispose();
    this.shown = film;
    this.filmTex = filmTexture(film);
    const m = this.film.material as THREE.MeshBasicMaterial;
    m.map = this.filmTex;
    m.needsUpdate = true;
    this.develop = 0;
  }
  expose(): void {
    this.develop = 0.001;
  }
  /** a point of the X-ray picture, in the world */
  filmSpot(x: number, y: number, out = new THREE.Vector3()): THREE.Vector3 {
    return out.set((x * FILM_W) / 2, ((y / 0.62) * FILM_H) / 2, 0.05).add(CLINIC);
  }
  /** a place over tooth `k` of the front teeth, for its figure */
  over(k: number, out = new THREE.Vector3()): THREE.Vector3 {
    return this.front.crownTop(JOB[k], out).add(CLINIC);
  }

  /** A small picture of each tool for the tray, as data URLs. */
  pictures(renderer: THREE.WebGLRenderer): Record<ToolId, string> {
    const px = 132;
    const target = new THREE.WebGLRenderTarget(px, px, { samples: 4 });
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a93a5, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(-2, 5, 6);
    scene.add(key);
    const cam = new THREE.OrthographicCamera(-1.55, 1.55, 1.55, -1.55, 0.1, 40);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const c = canvas.getContext('2d')!;
    const raw = new Uint8Array(px * px * 4);
    const out = {} as Record<ToolId, string>;
    const [was, colour, alpha] = [renderer.getRenderTarget(), renderer.getClearColor(new THREE.Color()), renderer.getClearAlpha()];
    renderer.setClearColor(0x000000, 0);
    for (const t of Object.values(this.tools)) {
      const o = t.object;
      const [shown, at, turn] = [o.visible, o.position.clone(), o.quaternion.clone()];
      o.visible = true;
      o.position.set(0, 0, 0);
      o.quaternion.identity();
      scene.add(o);
      const [x, y] = t.id === 'suction' ? [0.75, 0.55] : t.id === 'paper' ? [0.3, 0.2] : t.id === 'numb' ? [1.0, 1.35] : t.id === 'crown' ? [0.35, 0.85] : t.id.startsWith('shade') ? [0.45, 0.75] : t.id === 'scanner' ? [1.0, 0.95] : [1.15, 0.75];
      cam.position.set(x, y, 12);
      cam.lookAt(x, y, 0);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(target, 0, 0, px, px, raw);
      const im = c.createImageData(px, px);
      for (let r = 0; r < px; r++)
        for (let i = 0; i < px; i++) {
          const [f, g] = [((px - 1 - r) * px + i) * 4, (r * px + i) * 4];
          const a = raw[f + 3] / 255;
          for (let k = 0; k < 3; k++) im.data[g + k] = a ? 255 * Math.min(1, raw[f + k] / 255 / a) ** (1 / 2.2) : 0;
          im.data[g + 3] = raw[f + 3];
        }
      c.putImageData(im, 0, 0);
      out[t.id] = canvas.toDataURL();
      this.object.add(o);
      o.visible = shown;
      o.position.copy(at);
      o.quaternion.copy(turn);
    }
    renderer.setRenderTarget(was);
    renderer.setClearColor(colour, alpha);
    target.dispose();
    return out;
  }

  update(dt: number): void {
    this.t += dt;
    const { held, tube } = this;
    if (this.view !== 'film' && held && (held !== tube || !this.hooked)) {
      const o = held.object;
      const busy = this.working > 0;
      // off the tooth it hangs a little above it
      const lift = busy ? 0 : held.id === 'light' ? 0.12 : 0.1;
      const paper = held.id === 'paper';
      this.v.copy(this.tip).addScaledVector(this.out, lift);
      if (paper) this.v.set(this.tip.x * 0.4, Math.max(1.46, this.tip.y + 0.12), this.tip.z * 0.4);
      if (held.id === 'light') this.v.addScaledVector(this.out, 0.1);
      // the crown finds its place over the stump by itself, and goes down as it is pressed
      const { tooth } = this.molar;
      const sits = held.id === 'crown' && tooth instanceof CrownMolar && Math.hypot(this.at.a, this.at.b) < 0.75;
      if (held.id === 'crown') this.v.y += 0.35;
      if (sits) this.v.set(0, SHOULDER + 0.46 * (1 - (tooth as CrownMolar).seated), 0);
      if (held.id.startsWith('shade')) this.v.addScaledVector(this.out, 0.06);
      if (busy && !this.o.calm && (held.id === 'bur' || held.id === 'scaler' || held.id === 'drill' || held.id === 'trim' || held.id === 'polisher')) {
        const a = held.id === 'scaler' ? 0.011 : 0.005;
        this.v.x += a * Math.sin(this.t * 91);
        this.v.y += a * Math.cos(this.t * 83);
      }
      o.position.copy(this.v);
      const side = this.view === 'front' ? 'front' : 'molar';
      // it turns a little with its place, as a hand does
      const [a, b] = this.view === 'front' ? [this.at.a / 3, (this.at.b - 0.7) / 2] : [this.tip.x / 1.6, this.tip.z / 1.6];
      this.lean.x += (clamp(a, -1, 1) - this.lean.x) * damp(8, dt);
      this.lean.y += (clamp(b, -1, 1) - this.lean.y) * damp(8, dt);
      if (this.view === 'front') this.e.set(-0.14 * this.lean.y, 0.32 * this.lean.x, -0.1 * this.lean.y);
      else this.e.set(0.12 * this.lean.y, -0.1 * this.lean.y, -0.13 * this.lean.x);
      o.quaternion.copy(held.id === 'crown' ? this.q.identity() : paper ? this.q.setFromEuler(this.e.set(0.04, -0.35, 0.05)) : this.q.setFromEuler(this.e).multiply(HOLD[side]));
    }
    if (this.hooked > 0) {
      this.hooked = Math.min(1, this.hooked + dt * 2.6);
      const k = 1 - smooth(0, 1, this.hooked);
      tube.object.position.copy(this.corner());
      tube.object.position.y += 0.05 + k * 1.2;
      tube.object.quaternion.setFromEuler(this.view === 'molar' ? this.e.set(0.45, Math.PI * 0.9, 0.15) : this.e.set(0.5, Math.PI * 0.86, -0.1));
    }
    this.low += ((held?.id === 'paper' || this.biting >= 0 ? 1 : 0) - this.low) * damp(this.o.calm ? 60 : 7, dt);
    const lamp = held?.id === 'light' && this.working > 0 ? 1 : 0;
    this.lit += (lamp - this.lit) * damp(16, dt);
    this.blue.intensity = 26 * this.lit;
    this.blue.position.copy(this.tip).addScaledVector(this.out, 0.5);
    (this.beam.material as THREE.MeshBasicMaterial).opacity = 0.34 * this.lit;
    this.beam.visible = this.lit > 0.01;
    this.beam.position.copy(this.tip).addScaledVector(this.out, 0.28);
    if (held?.id === 'light') this.beam.quaternion.copy(held.object.quaternion);

    const reach = !held ? 0 : held.id === 'scaler' ? (this.view === 'front' ? TIP : REACH.wipe) : held.id === 'bur' ? REACH.bur : held.id === 'cap' ? REACH.cap : held.id === 'cement' ? REACH.fill : held.id === 'lute' ? REACH.lute : held.id === 'scanner' ? REACH.scan : held.id === 'polisher' ? (this.view === 'front' ? CUP : REACH.clean) : held.id === 'drill' ? (this.molar.tooth.work === 'crown' && this.view === 'molar' ? REACH.shape : REACH.drill) : held.id === 'gel' ? REACH.gel : held.id === 'spray' ? REACH.spray : held.id === 'bond' ? REACH.brush : held.id === 'filling' ? REACH.fill : held.id === 'trim' ? REACH.trim : held.id === 'sealant' ? REACH.seal : held.id === 'light' ? REACH.light : 0;
    this.ring.visible = reach > 0 && (this.at.on === 'tooth' || (this.at.on === 'gum' && held?.id === 'scaler' && this.view === 'molar')) && this.view !== 'film' && held !== tube;
    if (this.ring.visible) {
      this.ring.position.copy(this.tip).addScaledVector(this.out, 0.03);
      this.ring.quaternion.setFromUnitVectors(this.v.set(0, 0, 1), this.out);
      this.ring.scale.setScalar(reach);
    }
    if (this.aim.visible) this.aim.scale.setScalar(0.3 * (this.o.calm ? 1 : 1 + 0.12 * Math.sin(this.t * 5)));

    if (this.biting >= 0) {
      this.biting += dt;
      const k = Math.sin(clamp(this.biting / 1.1, 0, 1) * Math.PI);
      this.upper.visible = true;
      this.upper.position.set(0.16, lerp(5.2, 2.66, k ** 0.6), -0.06);
      if (this.biting > 1.1) {
        this.biting = -1;
        this.upper.visible = false;
      }
    }
    if (this.develop > 0) this.develop = Math.min(1, this.develop + dt * 1.5);
    (this.film.material as THREE.MeshBasicMaterial).color.setScalar(0.92 * smooth(0, 1, this.develop));

    this.front.update(dt);
    this.molar.draw();
    this.bits.update(dt);
  }

  dispose(): void {
    this.front.dispose();
    this.molar.dispose();
    this.bits.dispose();
    for (const t of Object.values(this.tools)) t.dispose();
    this.filmTex?.dispose();
    for (const m of this.made) m.dispose();
    this.look.dispose();
    this.object.removeFromParent();
  }
}
