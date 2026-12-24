// The ride down the alimentary canal: carries the camera along the track, shows the food in its lanes, the sprays and
// what digestion makes of the food, and moves the walls. It knows no rules: the mini-game
// (src/minigames/games/digestive-defender.ts) says where the car is, what is sprayed and what came of it.
//
// The game places the camera from `shot` before the game's own step, so what is fixed to the car is kept one step
// behind the shot: camera and car then always show the same instant.
import * as THREE from 'three';
import type { Atmosphere, CameraShot, Lamp } from '../../../core/types';
import { clamp, damp, lerp, rng, smooth, TAU } from '../../../core/math';
import { LANES, STAGES, type Defender, type Kind, type Piece, type StageId, type Tank } from '../../../minigames/games/digestive-defender.model';
import { Cockpit } from './car';
import { Larder, TANK_COLOURS, type Unit } from './food';
import { DRIFT, DROP, END, FLAP, GATE, GENTLE, GutTrack, makeFrame, organAt, PLAY, RUSH, shapeAt, START, WAVE, type Organ } from './track';
import { col, makeDrive, shutAt, tongueY, Walls, type C3 } from './walls';

/** where the ride's own space lies in the world: far under the ground, away from the other ride's */
export const DEPTH = new THREE.Vector3(260, -160, -80);
/** metres of the canal that can be made out in the haze */
const SIGHT = 50;

/** The view from the car: metres behind the front of the car and over the floor, and where on the floor it looks. */
interface Look {
  back: number;
  up: number;
  ahead: number;
  fov: number;
  /** metres between two lanes */
  lane: number;
}
const WIDE: Look = { back: 6.4, up: 4.3, ahead: 6.4, fov: 55, lane: 1.72 };
const TALL: Look = { back: 8.6, up: 5.6, ahead: 4.6, fov: 76, lane: 1.38 };

interface Air {
  fog: number;
  density: number;
  sky: number;
  ground: number;
  fill: number;
  /** the lamp on the car, and the two that hang further on */
  lamp: number;
  bright: number;
  far: number;
}
const AIR: Record<Organ, Air> = {
  mouth: { fog: 0x4a1420, density: 0.021, sky: 0xffe2da, ground: 0xa04450, fill: 1.0, lamp: 0xfff1e4, bright: 66, far: 140 },
  throat: { fog: 0x3a0f18, density: 0.03, sky: 0xffcfc8, ground: 0x7c2c38, fill: 0.9, lamp: 0xffe6da, bright: 34, far: 26 },
  oesophagus: { fog: 0x4a141a, density: 0.034, sky: 0xffcfc4, ground: 0x8c3a3e, fill: 0.95, lamp: 0xffe4d6, bright: 40, far: 60 },
  stomach: { fog: 0x3c150c, density: 0.022, sky: 0xffd9b0, ground: 0x9a5a20, fill: 1.0, lamp: 0xffe9c4, bright: 120, far: 210 },
  pylorus: { fog: 0x3c150c, density: 0.03, sky: 0xffcfae, ground: 0x7c3a20, fill: 0.9, lamp: 0xffe2c4, bright: 46, far: 60 },
  intestine: { fog: 0x54231a, density: 0.027, sky: 0xffe0cc, ground: 0xa8583c, fill: 1.12, lamp: 0xfff0dc, bright: 120, far: 130 },
  colon: { fog: 0x1e0c0a, density: 0.04, sky: 0xe8b8a2, ground: 0x54281e, fill: 0.7, lamp: 0xffd9c0, bright: 90, far: 60 },
};

/** a food as it is drawn: it goes on past the car, and shrinks away when it is digested */
interface Shown {
  piece: Piece;
  mesh: THREE.Mesh;
  /** what is drawn now, and what it grew out of */
  kind: Kind | null;
  stage: StageId | null;
  d: number;
  x: number;
  /** seconds since it was last changed, stirred or sprayed for nothing */
  pop: number;
  hop: number;
  shake: number;
  /** 1 there, falling to 0 as it is digested */
  here: number;
  going: boolean;
  turn: number;
}

interface Flying {
  unit: Unit;
  from: THREE.Vector3;
  mid: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  long: number;
  size: number;
  spin: THREE.Vector3;
  tint: C3;
  /** the villi take it in at the end */
  absorb: boolean;
}

interface Jet {
  tank: Tank;
  lane: number;
  /** metres in front of the car, as in the model */
  d: number;
  /** where it was stopped, or null while it flies */
  end: number | null;
  t: number;
}

const UNITS: Unit[] = ['maltose', 'glucose', 'polypeptide', 'amino', 'fatty', 'glycerol', 'crumb'];
const ROOM: Record<Unit, number> = { maltose: 16, glucose: 28, polypeptide: 14, amino: 42, fatty: 24, glycerol: 10, crumb: 90 };
const BEADS: C3[] = [0x8d5bd8, 0xf2f0ff, 0xe05a9c, 0x35b39a, 0x6d7bea, 0xf5c04a].map(col);
const WHITE: C3 = [1, 1, 1];
const CRUMBS: Record<Kind, C3> = { starch: col(0xfbe9bf), protein: col(0xe0a070), fat: col(0xffd040), fibre: col(0x8cc84a), maltose: col(0xbfe2ff), polypeptide: col(0xb79af0), droplets: col(0xffd040) };
/** enzyme pieces in one spray, and how many of a tank can be drawn at once */
const SPRAYED = 10;
const TOKENS = 44;

export interface RideOptions {
  pores: THREE.Texture | null;
  /** 0.3 to 1, from the quality setting */
  density: number;
  calm: boolean;
  aspect: () => number;
  /** height of the screen in pixels: on a very short one everything on the car is larger */
  height: () => number;
}

export class GutRide {
  readonly object = new THREE.Group();
  readonly track = new GutTrack();
  readonly larder = new Larder();
  readonly cockpit = new Cockpit(this.larder);
  readonly drive = makeDrive();
  /** metres along the track, and metres a second */
  s = START;
  v = 0;
  /** this one object is handed to the game; its numbers change every step */
  readonly shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 60 };
  readonly air: Partial<Atmosphere>;
  private readonly lamps: Lamp[];
  private readonly walls: Walls;
  private readonly work: Generator<void>;
  built = false;
  private t = 0;
  /** every piece of the meal, by its number, and how it is drawn */
  readonly shown: Shown[] = [];
  private readonly flying: Flying[] = [];
  private readonly jets: Jet[] = [];
  private readonly units = new Map<Unit, THREE.InstancedMesh>();
  private readonly tokens = new Map<Tank, THREE.InstancedMesh>();
  private readonly beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly ring: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly motes: THREE.InstancedMesh;
  private readonly specks: { s: number; a: number; r: number; size: number }[] = [];
  private flap = 0;
  private flapping = false;
  private shut = 1;
  /** seconds since a wave of muscle last passed the car */
  private surge = 9;
  private readonly fr = makeFrame();
  private readonly tmp = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly size = new THREE.Vector3();
  private readonly tint = new THREE.Color();
  private pose: { eye: THREE.Vector3; to: THREE.Vector3; fov: number } | null = null;
  private readonly R = rng(90125);

  constructor(private readonly o: RideOptions) {
    this.object.name = 'digestive-defender';
    this.object.position.copy(DEPTH);
    this.walls = new Walls(this.track, o.pores, this.drive, o.density);
    this.work = this.walls.build();
    this.object.add(this.walls.object, this.cockpit.object);
    for (const u of UNITS) {
      const mesh = new THREE.InstancedMesh(this.larder.unit(u), this.larder.model, ROOM[u]);
      mesh.name = `gut-${u}`;
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.setColorAt(0, this.tint.setRGB(1, 1, 1));
      this.units.set(u, mesh);
      this.object.add(mesh);
    }
    for (const t of Object.keys(TANK_COLOURS) as Tank[]) {
      const colour = new THREE.Color(TANK_COLOURS[t]);
      const mesh = new THREE.InstancedMesh(this.larder.token(t), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.25, envMapIntensity: 0.8, emissive: colour, emissiveIntensity: 0.55 }), TOKENS);
      mesh.name = `gut-spray-${t}`;
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.tokens.set(t, mesh);
      this.object.add(mesh);
    }
    // the lane that is aimed at is lit from the car to the first food in it, and not beyond
    const rows = 26;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rows * 2 * 3), 3));
    const uv = new Float32Array(rows * 2 * 2);
    const idx: number[] = [];
    for (let i = 0; i < rows; i++) {
      uv.set([0, i / (rows - 1), 1, i / (rows - 1)], i * 4);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.beam = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { colour: { value: new THREE.Color(1, 1, 1) }, time: this.drive.time, reach: { value: 10 }, on: { value: 1 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 vUv; uniform vec3 colour; uniform float time; uniform float reach; uniform float on;
          void main() {
            float side = abs(vUv.x - 0.5) * 2.0;
            float y = vUv.y * reach;
            float arrow = smoothstep(0.42, 0.5, fract(y * 0.55 - side * 0.32 - time * 1.4)) * (1.0 - smoothstep(0.78, 0.86, fract(y * 0.55 - side * 0.32 - time * 1.4)));
            float edge = smoothstep(0.78, 0.9, side) * (1.0 - smoothstep(0.96, 1.0, side));
            float a = (0.26 + 0.55 * arrow * (1.0 - smoothstep(0.7, 0.8, side)) + 0.7 * edge) * smoothstep(0.0, 0.08, vUv.y) * on;
            gl_FragColor = vec4(mix(colour, vec3(1.0), max(0.25, 0.9 * edge)), a);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.beam.name = 'gut-beam';
    this.beam.frustumCulled = false;
    this.beam.renderOrder = 2;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.05, 8, 44).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1.1), fog: false }));
    this.ring.name = 'gut-ring';
    this.object.add(this.beam, this.ring);
    // drops in the air, so that the speed can be seen
    const n = Math.round(110 * clamp(o.density, 0.4, 1));
    this.motes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 1), new THREE.MeshStandardMaterial({ color: 0xffe9dc, roughness: 0.08, transparent: true, opacity: 0.6, envMapIntensity: 1.4 }), n);
    this.motes.name = 'gut-drops';
    this.motes.frustumCulled = false;
    for (let i = 0; i < n; i++) this.specks.push({ s: this.R() * 44, a: this.R() * TAU, r: 0.45 + 0.45 * this.R(), size: 0.5 + 1.1 * this.R() });
    this.object.add(this.motes);

    const lamp = (colour: number, intensity: number, distance: number): Lamp => ({ position: [0, 0, 0], colour, intensity, distance });
    this.lamps = [lamp(0xffffff, 100, 34), lamp(0xffffff, 100, 44), lamp(0xffffff, 60, 30)];
    this.air = { sky: false, sun: 0, fill: 1, fillSky: AIR.mouth.sky, fillGround: AIR.mouth.ground, env: 0.42, exposure: 1.02, fog: AIR.mouth.fog, background: AIR.mouth.fog, fogDensity: AIR.mouth.density, lamps: this.lamps };
    this.object.visible = false;
  }

  /** Build for so many milliseconds; true once everything stands. */
  prepare(ms: number): boolean {
    const t = performance.now();
    while (!this.built) {
      this.built = !!this.work.next().done;
      if (performance.now() - t > ms) break;
    }
    return this.built;
  }

  /* ---------------------------------------------------------------------------------------- where it goes */

  private get look(): Look {
    return this.o.aspect() < 0.8 ? TALL : WIDE;
  }
  /** 1 while the car keeps close to the middle of a narrow tube, 0 where the food is looked down on */
  private get close(): number {
    const s = this.s;
    return Math.max(smooth(DROP.from - 5, DROP.from + 6, s) * (1 - smooth(DROP.to - 6, PLAY.stomach.from - 1, s)), 0.72 * smooth(PLAY.stomach.to + 2, GATE - 6, s) * (1 - smooth(GATE + 1, PLAY.intestine.from - 1, s)), 0.55 * smooth(PLAY.intestine.to + 2, PLAY.intestine.to + 9, s) * (1 - smooth(PLAY.intestine.to + 16, PLAY.intestine.to + 24, s)));
  }

  place(s: number, v: number): void {
    this.s = s;
    this.v = v;
    this.aim(0);
    this.settle(0);
  }

  /** The speed between the stages at a metre of the track. */
  private rush(s: number): number {
    const k = this.o.calm ? GENTLE : 1;
    const play = (id: StageId): number => STAGES.find((x) => x.id === id)!.speed * DRIFT[id];
    if (s < PLAY.mouth.from) return lerp(RUSH.start, play('mouth'), smooth(START + 2, PLAY.mouth.from, s));
    if (s < PLAY.stomach.from) {
      const down = smooth(DROP.from - 1, DROP.from + 16, s) * (1 - smooth(DROP.to - 12, PLAY.stomach.from, s));
      const base = lerp(play('mouth'), RUSH.throat, smooth(PLAY.mouth.to, PLAY.mouth.to + 6, s)) * (1 - 0.35 * smooth(FLAP - 9, FLAP - 5, s) * (1 - smooth(FLAP - 3, FLAP + 3, s)));
      return lerp(lerp(base, play('stomach'), smooth(DROP.to - 8, PLAY.stomach.from, s)), RUSH.drop * (this.o.calm ? 0.58 : 1), down);
    }
    if (s < PLAY.intestine.from) return lerp(play('stomach'), RUSH.gate * k, smooth(PLAY.stomach.to, PLAY.stomach.to + 7, s)) * (1 - smooth(GATE + 2, PLAY.intestine.from, s)) + play('intestine') * smooth(GATE + 2, PLAY.intestine.from, s);
    return lerp(play('intestine'), RUSH.home * k, smooth(PLAY.intestine.to, PLAY.intestine.to + 9, s));
  }

  /** Go on along the track between two stages, but no further than `to`. */
  roll(dt: number, to: number): void {
    const wave = this.o.calm ? 0 : 0.2 * Math.exp(-(((this.surge - 0.25) / 0.3) ** 2));
    this.v += (this.rush(this.s) * (1 + wave) - this.v) * damp(5, dt);
    this.s = Math.min(to, this.s + this.v * dt);
  }
  /** During a stage the car is where the food says it is. */
  carry(s: number, dt: number): void {
    if (dt > 0) this.v = (s - this.s) / dt;
    this.s = s;
  }
  /** the metre of the car after `gone` metres of a stage */
  static at(id: StageId, gone: number): number {
    return PLAY[id].from + gone * DRIFT[id];
  }

  /** The epiglottis shuts over the windpipe, or opens again. */
  swallow(on: boolean): void {
    this.flapping = on;
  }
  /** The ring of muscle at the end of the stomach, 1 shut. */
  gate(shut: number): void {
    this.shut = shut;
  }

  /* ------------------------------------------------------------------------------------------ the food */

  /** Hand over the meal: it is drawn from here on as the model moves it. */
  serve(game: Defender): void {
    for (const piece of game.pieces) {
      const mesh = new THREE.Mesh(this.larder.unit('crumb'), this.larder.solid);
      mesh.name = `gut-food-${piece.id}`;
      mesh.visible = false;
      this.object.add(mesh);
      this.shown.push({ piece, mesh, kind: null, stage: null, d: 0, x: 0, pop: 9, hop: 9, shake: 9, here: 0, going: false, turn: (piece.id * 2.39) % TAU });
    }
  }
  /** a new stage: everything that is left lies in its lane again */
  lay(): void {
    for (const f of this.shown) {
      f.going = false;
      f.here = f.piece.at === 'ahead' ? 1 : 0;
      f.d = f.piece.d;
      f.x = this.side(f.piece.lane);
      f.pop = f.hop = f.shake = 9;
    }
  }
  /** metres to the left of the line of a lane, counted from the left of the picture */
  side(lane: number): number {
    return ((LANES - 1) / 2 - lane) * this.look.lane;
  }
  private floor(stage: StageId, s: number, x: number): number {
    return stage === 'mouth' ? tongueY(s, x) + 0.5 : stage === 'stomach' ? 0.02 : 0.2;
  }

  /** `base`: the metre of the car. Draws every food where the model has it. */
  food(dt: number, stage: StageId, speed: number): void {
    for (const f of this.shown) {
      const p = f.piece;
      f.pop += dt;
      f.hop += dt;
      f.shake += dt;
      if (p.at === 'ahead') f.d = p.d;
      else f.d -= speed * dt;
      if (f.going) f.here = Math.max(0, f.here - dt / 0.22);
      const on = f.here > 0 && f.d > -9 && f.d < SIGHT;
      f.mesh.visible = on;
      if (!on) continue;
      if (f.kind !== p.kind || f.stage !== stage) {
        // a digested food keeps its old shape while it shrinks away
        if (!f.going || f.kind === null) {
          const { geometry, material } = this.larder.piece(p.base, p.kind, p.look, stage);
          f.mesh.geometry = geometry;
          f.mesh.material = material;
          f.kind = p.kind;
          f.stage = stage;
        }
      }
      f.x += (this.side(p.lane) - f.x) * damp(6, dt);
      const s = this.s + f.d;
      // whatever reaches the car goes past on one side of it
      const out = f.x > 0.3 ? 1 : f.x < -0.3 ? -1 : p.id % 2 ? 1 : -1;
      const by = smooth(1.5, -1.4, f.d);
      const x = lerp(f.x, out * Math.max(3.1, Math.abs(f.x) + 0.6), by);
      const still = this.o.calm;
      const bob = still ? 0 : stage === 'stomach' ? 0.13 * Math.sin(this.t * 1.9 + p.id * 1.7) : 0.05 * Math.sin(this.t * 3.1 + p.id * 2.1);
      const hop = f.hop < 0.8 ? 0.7 * Math.sin((f.hop / 0.8) * Math.PI) : 0;
      this.track.place(s, x, this.floor(stage, s, x) + bob + hop, f.mesh.position);
      const { f: ahead } = this.track.frame(s, this.fr);
      const yaw = Math.atan2(ahead.x, ahead.z) + Math.PI + (p.base === 'fibre' ? 0 : 0.35 * Math.sin(f.turn));
      const wobble = f.shake < 0.6 && !still ? 0.28 * Math.sin(f.shake * 34) * (1 - f.shake / 0.6) : 0;
      f.mesh.rotation.set(still ? 0 : 0.09 * Math.sin(this.t * 1.7 + f.turn), yaw + wobble, (still ? 0 : 0.1 * Math.sin(this.t * 1.3 + f.turn * 2)) + wobble * 0.5, 'YXZ');
      // each spray of lipase takes something off a large drop
      const less = 1 - 0.16 * p.hits;
      const grow = f.pop < 0.45 ? 0.35 + 0.65 * smooth(0, 0.3, f.pop) + 0.16 * Math.sin(clamp(f.pop / 0.45, 0, 1) * Math.PI) : 1;
      f.mesh.scale.setScalar(Math.max(0.001, 1.06 * less * grow * (0.25 + 0.75 * f.here) * (f.here > 0 ? 1 : 0)));
    }
    if (stage === 'mouth' && this.s > DROP.from - 12) this.fall();
  }

  /** What was swallowed goes down the oesophagus in front of the car: the car comes up to it, and falls behind again. */
  private fall(): void {
    const near = smooth(DROP.from - 8, DROP.from + 20, this.s) * (1 - smooth(DROP.to - 34, DROP.to - 12, this.s));
    const spin = this.o.calm ? 0.25 : 1;
    this.shown.forEach((f, i) => {
      // every other piece is enough to see what went on
      if (i % 2 || near <= 0.01) return;
      const d = lerp(44, 8.5, near) + (i / 2) * 1.7;
      const s = this.s + d;
      if (s > DROP.to + 6) return;
      if (f.kind !== f.piece.kind || !f.mesh.visible) {
        const { geometry, material } = this.larder.piece(f.piece.base, f.piece.kind, f.piece.look, 'mouth');
        f.mesh.geometry = geometry;
        f.mesh.material = material;
        f.kind = f.piece.kind;
        f.stage = 'mouth';
      }
      const { wide, middle } = shapeAt(s);
      const a = i * 2.4 + this.t * 0.35 * spin;
      const r = (wide - 1.9) * (0.45 + 0.4 * Math.abs(Math.sin(i * 1.7))) * (1 - 0.7 * shutAt(this.drive, s));
      this.track.place(s, Math.cos(a) * r, middle + Math.sin(a) * r, f.mesh.position);
      f.mesh.rotation.set(this.t * (0.8 + 0.1 * i) * spin, i + this.t * 1.1 * spin, 0.4 * i);
      f.mesh.scale.setScalar(0.8);
      f.mesh.visible = true;
    });
  }

  /** the middle of a food, in the world */
  spot(p: Piece, out = new THREE.Vector3()): THREE.Vector3 {
    return out.copy(this.shown[p.id].mesh.position).add(DEPTH);
  }
  seen(p: Piece): boolean {
    return this.shown[p.id].mesh.visible;
  }
  stir(pieces: Iterable<Piece>): void {
    for (const p of pieces) this.shown[p.id].hop = 0;
  }
  /** the enzyme did not fit */
  refuse(p: Piece): void {
    this.shown[p.id].shake = 0;
  }

  private fly(unit: Unit, from: THREE.Vector3, to: THREE.Vector3, long: number, size: number, o: { absorb?: boolean; tint?: C3; lift?: number } = {}): void {
    if (this.flying.length > 150) return;
    const R = this.R;
    const mid = from.clone().lerp(to, 0.45);
    mid.y += o.lift ?? 1.4;
    this.flying.push({ unit, from: from.clone(), mid, to, t: 0, long, size, spin: new THREE.Vector3(R() * 5 - 2.5, R() * 5 - 2.5, R() * 5 - 2.5), tint: o.tint ?? WHITE, absorb: !!o.absorb });
  }

  /** A food is digested before the student's eyes: `from` is what it was. */
  digest(p: Piece, from: Kind, stage: StageId): void {
    const f = this.shown[p.id];
    const at = f.mesh.position.clone();
    const R = this.R;
    f.pop = 0;
    const s = this.s + f.d;
    const crumbs = this.o.density < 0.5 ? 7 : 12;
    for (let i = 0; i < crumbs; i++) {
      const a = R() * TAU;
      this.fly('crumb', at, at.clone().add(this.tmp.set(Math.cos(a) * (0.8 + R()), -0.45, Math.sin(a) * (0.8 + R()))), 0.45 + 0.3 * R(), 0.7 + R(), { tint: CRUMBS[from], lift: 0.7 + R() });
    }
    if (p.at === 'ahead' && from !== 'fat') return;
    if (p.at === 'ahead') return;
    f.going = true;
    // the products of the mouth and the stomach go on past the car; those of the small intestine go into the villi
    const absorbed = p.at === 'absorbed';
    const send = (unit: Unit, n: number, size: number, tint?: (i: number) => C3): void => {
      for (let i = 0; i < n; i++) {
        const left = (i + p.id) % 2 ? 1 : -1;
        const start = at.clone().add(this.tmp.set(R() - 0.5, 0.2 + R() * 0.5, R() - 0.5));
        let to: THREE.Vector3;
        if (absorbed) {
          const far = s + 0.5 + R() * 3.4;
          const a = 0.12 + R() * 0.75;
          const { wide, high, middle } = shapeAt(far);
          to = this.track.place(far, left * Math.cos(a) * (wide - 0.9), middle + Math.sin(a) * (high - 0.9) - 0.4, new THREE.Vector3());
        } else to = this.track.place(this.s - 5, left * (2.4 + R() * 2.2), 1.6 + R() * 1.6, new THREE.Vector3());
        this.fly(unit, start, to, (absorbed ? 1.15 : 1.5) + 0.5 * R(), size, { absorb: absorbed, tint: tint?.(i), lift: absorbed ? 0.6 : 1.8 });
      }
    };
    if (stage === 'mouth') send('maltose', 3, 0.85);
    else if (stage === 'stomach') send('polypeptide', 3, 0.9);
    else if (from === 'maltose') send('glucose', 6, 0.95);
    else if (from === 'polypeptide') send('amino', 10, 1, (i) => BEADS[i % BEADS.length]);
    else {
      send('glycerol', 2, 1.0);
      send('fatty', 6, 0.95);
    }
  }

  /** One spray leaves the sprayer. The jet follows the model's until `land` tells it where it was stopped. */
  spray(tank: Tank, lane: number): void {
    this.jets.push({ tank, lane, d: 0, end: null, t: 0 });
    this.cockpit.recoil();
  }
  land(lane: number, d: number): void {
    const jet = this.jets.find((j) => j.lane === lane && j.end === null);
    if (jet) jet.end = d;
  }

  /** The lane that is aimed at, lit up to `d` metres in front of the car; `on` a food if there is one. */
  mark(lane: number, first: Piece | null, reach: number, tank: Tank, on: boolean, dt: number): void {
    const u = this.beam.material.uniforms;
    u.on.value += ((on ? 1 : 0) - u.on.value) * damp(8, dt);
    this.beam.visible = u.on.value > 0.02;
    this.ring.visible = on && !!first && this.seen(first) && first.d < reach;
    this.aimX += (this.side(lane) - this.aimX) * damp(20, dt);
    const end = first && first.d < reach ? Math.max(0.6, first.d - 0.9) : reach;
    this.aimD += (end - this.aimD) * damp(14, dt);
    if (!this.beam.visible) return;
    (u.colour.value as THREE.Color).set(TANK_COLOURS[tank]);
    u.reach.value = this.aimD + 1;
    const P = this.beam.geometry.attributes.position as THREE.BufferAttribute;
    const rows = P.count / 2;
    const organ = organAt(this.s + 4);
    const half = this.look.lane * 0.4;
    for (let i = 0; i < rows; i++) {
      const s = this.s + lerp(-1.6, this.aimD, i / (rows - 1));
      for (const k of [0, 1]) {
        const x = this.aimX + (k ? -half : half);
        const y = organ === 'mouth' ? tongueY(s, x) + 0.14 : organ === 'stomach' ? -0.22 : 0.0;
        this.track.place(s, x, y, this.tmp);
        P.setXYZ(i * 2 + k, this.tmp.x, this.tmp.y, this.tmp.z);
      }
    }
    P.needsUpdate = true;
    if (first && this.ring.visible) {
      const at = this.shown[first.id].mesh.position;
      this.track.frame(this.s + first.d, this.fr);
      this.ring.position.copy(at).addScaledVector(this.fr.u, organ === 'mouth' ? -0.42 : -0.2);
      this.ring.quaternion.setFromRotationMatrix(this.m.makeBasis(this.fr.l, this.fr.u, this.fr.f));
      this.ring.scale.setScalar((this.look.lane / 1.72) * (this.o.calm ? 1 : 1 + 0.05 * Math.sin(this.t * 6)));
    }
  }
  private aimX = 0;
  private aimD = 10;

  /** the lane that a ray from the pointer meets on the floor, or null if it points away from the floor */
  laneAt(ray: THREE.Ray): number | null {
    // the floor bends with the track: walk along the ray until it is under it
    const o = this.tmp.copy(ray.origin).sub(DEPTH);
    const p = new THREE.Vector3();
    const w = new THREE.Vector3();
    for (let t = 2; t < 46; t += 0.35) {
      p.copy(o).addScaledVector(ray.direction, t);
      // the nearest metre of the track: the ray runs nearly along it
      let s = this.s - this.look.back + t * 0.95;
      for (let k = 0; k < 3; k++) {
        this.track.frame(s, this.fr);
        s += w.copy(p).sub(this.fr.p).dot(this.fr.f);
      }
      this.track.frame(s, this.fr);
      w.copy(p).sub(this.fr.p);
      if (w.dot(this.fr.u) > 0.55) continue;
      return clamp(Math.round((LANES - 1) / 2 - w.dot(this.fr.l) / this.look.lane), 0, LANES - 1);
    }
    return null;
  }

  /* -------------------------------------------------------------------------------------------- each step */

  update(dt: number, loaded: Tank | null): void {
    const calm = this.o.calm;
    this.settle(dt, loaded);
    this.t += dt;
    this.drive.time.value += calm ? dt * 0.5 : dt;
    this.muscles(dt);
    this.flap += clamp((this.flapping ? 1 : 0) - this.flap, -dt / 0.8, dt / 0.42);
    this.walls.flap?.set(smooth(0, 1, this.flap));
    this.walls.uvula.rotation.x = calm ? 0 : 0.13 * Math.sin(this.t * 1.9) - 0.5 * smooth(FLAP - 22, FLAP - 12, this.s);
    this.drawJets(dt);
    this.drawFlying(dt);
    this.drawMotes();
    this.aim(dt);
    this.light(dt);
    this.walls.show(this.s - this.look.back * (1 - 0.6 * this.close), SIGHT + this.look.back);
  }

  /** the waves of muscle: down the oesophagus, and now and then along the stomach and the small intestine */
  private muscles(dt: number): void {
    const organ = organAt(this.s);
    const [a, b, c] = this.drive.rings.value;
    const g = this.drive.gate.value;
    g.y += (this.shut * 0.93 - g.y) * damp(this.shut > g.y ? 4 : 5, dt);
    this.surge += dt;
    const calm = this.o.calm ? 0.6 : 1;
    if (organ === 'throat' || organ === 'oesophagus') {
      // one wave stays a little ahead of the car, and others come up from behind and pass by
      const behind = this.s - 5.5;
      const phase = (this.t * 0.62) % 1;
      const on = smooth(DROP.from + 2, DROP.from + 14, this.s) * (1 - smooth(DROP.to - 26, DROP.to - 14, this.s));
      a.set(this.s + WAVE - 4 + 3 * Math.sin(this.t * 1.3), 4.2, 0.5 * on * calm, 0);
      b.set(behind + 9 * phase, 3.0, 0.4 * on * Math.sin(phase * Math.PI) * calm, 0);
      c.set(this.s + WAVE * 1.9, 4.6, 0.62 * on * calm, 0);
      if (phase < dt * 0.62) this.surge = 0;
      return;
    }
    if (organ === 'stomach' || organ === 'intestine') {
      // slow waves that run on ahead of the car towards the end of the organ
      const [from, to] = [PLAY[organ].from, PLAY[organ].to];
      const deep = organ === 'stomach' ? 0.2 : 0.17;
      [a, b, c].forEach((r, i) => {
        const k = (this.t * 0.055 + i / 3) % 1;
        r.set(this.s - 6 + k * 58, organ === 'stomach' ? 5 : 3.6, deep * calm * Math.sin(k * Math.PI) * smooth(from - 6, from + 4, r.x) * (1 - smooth(to - 2, to + 6, r.x)), 0);
      });
      return;
    }
    for (const r of [a, b, c]) r.z *= 1 - damp(3, dt);
  }

  private eyeOf(s: number, L: Look, k: number, out: THREE.Vector3): THREE.Vector3 {
    return this.track.place(s - L.back * (1 - 0.62 * k), 0, lerp(L.up, 2.05, k), out);
  }

  /** work out the next shot from where the car is */
  private aim(dt: number): void {
    const L = this.look;
    const k = this.close;
    const to = new THREE.Vector3();
    const eye = this.eyeOf(this.s, L, k, new THREE.Vector3());
    this.track.place(this.s + lerp(L.ahead, 7.5, k), 0, lerp(0.3, 1.6, k), to);
    if (!this.o.calm) {
      const sway = 0.035 + 0.05 * k;
      eye.y += sway * Math.sin(this.t * 2.1);
      this.track.frame(this.s, this.fr);
      eye.addScaledVector(this.fr.l, sway * Math.sin(this.t * 1.3));
    }
    const fast = this.o.calm ? 0 : clamp((this.v - 7) / 11, 0, 1);
    this.wideness += (fast - this.wideness) * (dt ? damp(3, dt) : 1);
    this.shot.position.copy(eye).add(DEPTH);
    this.shot.target.copy(to).add(DEPTH);
    this.shot.fov = lerp(L.fov, L.fov + 12, Math.max(this.wideness, 0.4 * k));
    this.pose = { eye, to, fov: this.shot.fov };
  }
  private wideness = 0;

  /** fix the car to the view as the game has it now */
  private settle(dt: number, loaded: Tank | null = null): void {
    const n = this.pose;
    if (!n) return;
    const o = this.cockpit.object;
    o.position.copy(n.eye);
    this.m.lookAt(n.eye, n.to, THREE.Object3D.DEFAULT_UP);
    o.quaternion.setFromRotationMatrix(this.m);
    const tall = this.o.aspect() < 0.8;
    const short = !tall && this.o.height() < 480;
    const half = Math.tan(((n.fov / 2) * Math.PI) / 180);
    // the edge of the dock, as a part of half the height of the screen below the middle of the view
    this.cockpit.fit(1.6, half * (tall ? 0.47 : short ? 0.45 : 0.55), tall ? 0.87 : short ? 0.94 : 0.92);
    this.cockpit.point(o.worldToLocal(this.target(this.tmp)));
    this.cockpit.update(dt, loaded, this.o.calm);
  }
  /** where the sprayer points: at the end of the lit part of the lane, in the world */
  private target(out: THREE.Vector3): THREE.Vector3 {
    this.cockpit.object.updateMatrixWorld(true);
    return this.track.place(this.s + Math.min(this.aimD + 0.6, 14), this.aimX, 0.5, out).add(DEPTH);
  }

  private drawJets(dt: number): void {
    const count = new Map<Tank, number>();
    const start = this.cockpit.muzzle(new THREE.Vector3()).sub(DEPTH);
    const p = new THREE.Vector3();
    for (const j of [...this.jets]) {
      j.t += dt;
      j.d += 26 * dt;
      const mesh = this.tokens.get(j.tank)!;
      let n = count.get(j.tank) ?? 0;
      let alive = 0;
      for (let i = 0; i < SPRAYED && n < TOKENS; i++) {
        const d = j.d - i * 0.72;
        if (d < 0) {
          alive++;
          continue;
        }
        const stop = j.end ?? 99;
        const past = d - stop;
        // at the food they stay for a moment and then let go: an enzyme is not used up
        if (past > 7 || d > 32) continue;
        alive++;
        const at = Math.min(d, stop);
        const k = smooth(0, 7.5, at);
        const [a, w] = [i * 2.4 + j.t * 5, 0.1 + 0.2 * Math.min(1, at / 9)];
        this.track.place(this.s + at - 0.35, this.side(j.lane) + Math.cos(a) * w, 0.62 + Math.sin(a) * w + 0.5 * (1 - k), p);
        p.lerp(start, (1 - smooth(0, 5.5, at)) ** 1.6);
        if (past > 0) {
          p.x += Math.cos(i * 1.7) * past * 0.16;
          p.y += 0.12 * past * (1 + Math.sin(i * 3.1));
          p.z += Math.sin(i * 1.7) * past * 0.16;
        }
        const size = (0.36 + 0.4 * k) * (past > 0 ? 1 - smooth(2.5, 7, past) : 1) * smooth(0, 0.8, d + 0.2);
        this.e.set(0.5 * Math.sin(i + j.t * 6), i * 1.1 + j.t * 4, a);
        mesh.setMatrixAt(n++, this.m.compose(p, this.q.setFromEuler(this.e), this.size.setScalar(Math.max(0.001, size))));
      }
      count.set(j.tank, n);
      if (!alive) this.jets.splice(this.jets.indexOf(j), 1);
    }
    for (const [t, mesh] of this.tokens) {
      mesh.count = count.get(t) ?? 0;
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private drawFlying(dt: number): void {
    const count = new Map<Unit, number>();
    const p = new THREE.Vector3();
    const touch = this.drive.touch.value;
    for (const t of touch) t.w *= Math.exp(-dt * 2.2);
    for (const f of [...this.flying]) {
      f.t += dt;
      const k = f.t / f.long;
      if (k >= 1) {
        this.flying.splice(this.flying.indexOf(f), 1);
        if (f.absorb) {
          // the villi where it went in light up for a moment
          const spot = touch.find((t) => t.w > 0.2 && this.tmp.set(t.x, t.y, t.z).distanceTo(f.to) < 1.6) ?? touch.reduce((a, b) => (b.w < a.w ? b : a));
          spot.set(f.to.x, f.to.y, f.to.z, Math.min(1, spot.w + 0.6));
        }
        continue;
      }
      const n = count.get(f.unit) ?? 0;
      if (n >= ROOM[f.unit]) continue;
      const [a, b, c] = [(1 - k) * (1 - k), 2 * k * (1 - k), k * k];
      p.set(f.from.x * a + f.mid.x * b + f.to.x * c, f.from.y * a + f.mid.y * b + f.to.y * c, f.from.z * a + f.mid.z * b + f.to.z * c);
      const size = f.size * smooth(0, 0.12, k) * (1 - smooth(f.unit === 'crumb' ? 0.5 : 0.86, 1, k));
      this.e.set(f.spin.x * f.t, f.spin.y * f.t, f.spin.z * f.t);
      const mesh = this.units.get(f.unit)!;
      mesh.setMatrixAt(n, this.m.compose(p, this.q.setFromEuler(this.e), this.size.setScalar(Math.max(0.001, size))));
      mesh.setColorAt(n, this.tint.setRGB(...f.tint));
      count.set(f.unit, n + 1);
    }
    for (const [u, mesh] of this.units) {
      mesh.count = count.get(u) ?? 0;
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  private drawMotes(): void {
    const p = this.tmp;
    this.specks.forEach((k, i) => {
      // they hang where they are and the car goes by; what is left behind comes back in front
      const d = ((((k.s - this.s) % 44) + 44) % 44) - 4;
      const s = this.s + d;
      const { wide, high, middle } = shapeAt(s);
      const [x, y] = [Math.cos(k.a) * wide * k.r * 0.9, Math.max(0.5, middle + Math.sin(k.a) * high * k.r * 0.85)];
      this.track.place(s, x, y, p);
      const stretch = 1 + Math.max(0, this.v - 6) * 0.28;
      this.track.frame(s, this.fr);
      this.q.setFromRotationMatrix(this.m.makeBasis(this.fr.l, this.fr.u, this.fr.f));
      this.motes.setMatrixAt(i, this.m.compose(p, this.q, this.size.set(k.size, k.size, k.size * stretch)));
    });
    this.motes.instanceMatrix.needsUpdate = true;
  }

  private light(dt: number): void {
    const organ = organAt(this.s);
    const A = AIR[organ];
    const k = damp(3.4, dt);
    const n = this.now;
    const mix = (key: 'fog' | 'sky' | 'ground' | 'lamp'): number => {
      n[key].lerp(this.tint.setHex(A[key]), k);
      return n[key].getHex();
    };
    n.density += (A.density - n.density) * k;
    n.fill += (A.fill - n.fill) * k;
    n.bright += (A.bright - n.bright) * k;
    n.far += (A.far - n.far) * k;
    this.air.fog = this.air.background = mix('fog');
    this.air.fogDensity = n.density;
    this.air.fillSky = mix('sky');
    this.air.fillGround = mix('ground');
    this.air.fill = n.fill;
    const lamp = mix('lamp');
    const at = (l: Lamp, s: number, x: number, y: number, bright: number): void => {
      this.track.place(s, x, y, this.tmp);
      l.position = [this.tmp.x + DEPTH.x, this.tmp.y + DEPTH.y, this.tmp.z + DEPTH.z];
      l.colour = lamp;
      l.intensity = bright;
    };
    const c = this.close;
    const top = shapeAt(this.s + 4);
    // a lamp in a narrow place is close to the walls
    const narrow = (high: number): number => Math.min(1, (high / 6.4) ** 2);
    at(this.lamps[0], this.s + lerp(1.5, 4, c), 0, lerp(Math.min(6, top.middle + top.high * 0.36), 2.6, c), n.bright * lerp(1, 0.55, c) * narrow(top.high));
    const next = shapeAt(this.s + 19);
    at(this.lamps[1], this.s + lerp(19, 17, c), 0, next.middle + next.high * 0.4 * (1 - c), n.far * narrow(next.high));
    at(this.lamps[2], this.s - 3, 0, lerp(3.6, 3, c), n.bright * 0.12);
  }
  private readonly now = { fog: new THREE.Color(AIR.mouth.fog), sky: new THREE.Color(AIR.mouth.sky), ground: new THREE.Color(AIR.mouth.ground), lamp: new THREE.Color(AIR.mouth.lamp), density: AIR.mouth.density, fill: AIR.mouth.fill, bright: AIR.mouth.bright, far: AIR.mouth.far };

  /** the places of the ride that are named, in the world */
  named(what: 'front' | 'epiglottis' | 'windpipe' | 'sphincter' | 'villi' | 'juice' | 'bile'): THREE.Vector3 {
    const at = { front: [this.s + 4.5, 0, 1.6], epiglottis: [FLAP + 0.6, 0, 3.1], windpipe: [FLAP + 2.6, 0, 0.5], sphincter: [GATE, 0, 5.6], villi: [this.s + 9, 5.2, 4.4], juice: [this.s + 8, -4.6, 0.1], bile: [this.s + 5, 0, 1] }[what];
    return this.track.place(at[0], at[1], at[2], new THREE.Vector3()).add(DEPTH);
  }
  get done(): boolean {
    return this.s >= END - 14;
  }

  dispose(): void {
    this.walls.dispose();
    for (const f of this.shown) f.mesh.removeFromParent();
    for (const m of this.units.values()) m.dispose();
    for (const m of this.tokens.values()) {
      m.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.motes.dispose();
    this.motes.geometry.dispose();
    (this.motes.material as THREE.Material).dispose();
    for (const m of [this.beam, this.ring]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.cockpit.dispose();
    this.larder.dispose();
    this.object.removeFromParent();
  }
}
