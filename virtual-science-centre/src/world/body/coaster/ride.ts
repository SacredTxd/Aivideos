// The ride itself: carries the camera round the track in the student's red blood cell, lets the blood flow past, stops
// at the capillaries and turns to face the tissue, and works the valves and the ventricles. It knows no rules: the
// mini-game (src/minigames/games/blood-run.ts) says where to go and what is moved.
//
// The game places the camera from `shot` before the game's own step, so the cell that is drawn is kept one step behind
// the shot: camera and cell then always show the same instant.
import * as THREE from 'three';
import type { Atmosphere, CameraShot, Lamp } from '../../../core/types';
import { clamp, damp, lerp, smooth } from '../../../core/math';
import { VESSELS, type Organ, type Place, type StopId } from '../../../minigames/games/blood-run.model';
import { Cockpit, Molecules } from './cargo';
import { Crowd } from './crowd';
import { streamTex } from './paint';
import { GENTLE, makeFrame, pulse, SPEED, SURGE, Track, type Frame, type Mark } from './track';
import { Vessels, type Valve } from './vessels';

/** where the ride's own space lies in the world: far under the ground of the Body hall */
export const DEPTH = new THREE.Vector3(-29, -70, -80);
/** beats a minute during the ride */
export const PULSE = 72;
/** the height of the eyes over the middle of the cell and how far behind it they are: on the way, and at a stop */
const EYE = { up: [0.92, 1.62], back: [0.3, 0.9] } as const;
/** the middle of the cell lies this far under the line of the track */
const LOW = 0.42;
/** metres of vessel that can be made out in the haze */
const SIGHT = 62;
const HAZE = 0x3a0b0f;

interface Pose {
  eye: THREE.Vector3;
  /** the way the cell faces: level with the track, turned to the tissue at a stop */
  ahead: THREE.Vector3;
  up: THREE.Vector3;
}

export interface RideOptions {
  pores: THREE.Texture | null;
  /** 0.3 to 1, from the quality setting */
  density: number;
  calm: boolean;
  aspect: () => number;
}

export class Ride {
  readonly object = new THREE.Group();
  readonly cockpit: Cockpit;
  readonly molecules = new Molecules();
  readonly tracks: Record<Organ, Track>;
  /** the way of this round: any of them until the fork, for they are the same up to there */
  track: Track;
  /** metres along the track, and metres a second */
  s = 0;
  v = 0;
  /** where the cell stops next */
  halt = 0;
  /** 0 looking ahead, 1 facing the tissue */
  turn = 0;
  private turning = 0;
  /** seconds since the last squeeze of the pump, or a large number */
  private since = 99;
  /** this one object is handed to the game; its numbers change every step */
  readonly shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 62 };
  readonly air: Partial<Atmosphere>;
  private readonly lamps: Lamp[];
  private readonly vessels: Vessels;
  private readonly crowd: Crowd;
  private readonly drive = { phase: { value: 0 }, squeeze: { value: 0 } };
  private readonly fr = makeFrame();
  private readonly ahead = new THREE.Vector3();
  private pose: Pose = { eye: new THREE.Vector3(), ahead: new THREE.Vector3(0, 0, 1), up: new THREE.Vector3(0, 1, 0) };
  private readonly stream: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private readonly work: Generator<void>;
  /** true once every wall stands */
  built = false;

  constructor(private readonly o: RideOptions) {
    this.object.name = 'blood-run';
    this.object.position.copy(DEPTH);
    this.cockpit = new Cockpit(o.pores);
    this.tracks = { kidney: new Track('kidney'), intestine: new Track('intestine'), leg: new Track('leg') };
    this.track = this.tracks.kidney;
    this.vessels = new Vessels([this.tracks.intestine, this.tracks.kidney, this.tracks.leg], o.pores, this.drive, o.density < 0.5 ? 0.7 : 1);
    this.crowd = new Crowd(o.density, o.calm);
    const map = streamTex();
    map.repeat.set(1.6, 1);
    // a shallow stream of plasma, highest where it meets the wall
    const g = new THREE.PlaneGeometry(13, 1, 26, 8);
    this.stream = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.18, envMapIntensity: 0.8, emissive: 0xffd36b, emissiveIntensity: 0, side: THREE.DoubleSide }));
    this.stream.name = 'blood-run-plasma';
    this.stream.renderOrder = 1;
    this.stream.visible = false;
    this.object.add(this.vessels.object, this.crowd.object, this.cockpit.object, this.stream);
    this.work = this.vessels.build();
    const lamp = (colour: number, intensity: number, distance: number): Lamp => ({ position: [0, 0, 0], colour, intensity, distance });
    this.lamps = [lamp(0xffe6d8, 42, 26), lamp(0xffc0ac, 60, 30), lamp(0xffd9cc, 0, 14)];
    this.air = { sky: false, sun: 0, fill: 1.25, fillSky: 0xffcfc2, fillGround: 0x8a3a38, env: 0.4, exposure: 1.05, fog: HAZE, background: HAZE, fogDensity: 0.03, lamps: this.lamps };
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

  /** the metre of a mark on the present track */
  mark(id: Mark): number {
    return this.track.mark(id);
  }

  /** Put the cell at a metre, moving at v. */
  place(s: number, v: number): void {
    this.s = s;
    this.v = v;
    this.turn = this.turning = 0;
    this.aim();
    this.settle();
  }

  /** Go on to a metre of the track and stop there; one that lies behind is reached the long way round. */
  go(to: number): void {
    this.halt = to <= this.s + 0.01 ? to + this.track.length : to;
  }

  get arrived(): boolean {
    return this.halt - this.s < 0.06 && this.v < 0.12;
  }

  choose(organ: Organ): void {
    this.track = this.tracks[organ];
  }

  /** face the tissue, or look ahead again */
  face(tissue: boolean): void {
    this.turning = tissue ? 1 : 0;
  }

  /** The ventricles squeeze: the blood in them shoots out. */
  squeeze(): void {
    this.since = 0;
    this.v = Math.max(this.v, 3);
  }

  /** The speed of the blood at a metre, without the pulse. */
  readonly flow = (s: number): number => {
    const a = SPEED[VESSELS[this.track.stretch(s - 1.5).id].kind];
    const b = SPEED[VESSELS[this.track.stretch(s + 1.5).id].kind];
    return ((a + b) / 2) * (this.o.calm ? GENTLE : 1);
  };

  /** how much oxygen the red blood cells carry at a metre: from the lungs to the tissue they are full */
  readonly oxygen = (s: number): number => {
    const w = this.track.wrap(s);
    const [first, last] = [this.track.stops[0], this.track.mark('lung')];
    if (w > last) return smooth(last - 1, last + 3, w);
    return 1 - smooth(first.s - 1, first.s + 3, w);
  };

  /* -------------------------------------------------------------------------------------------- each step */

  update(dt: number): void {
    const calm = this.o.calm;
    this.settle();
    this.since += dt;
    const beat = this.drive.phase;
    beat.value += (dt * PULSE) / 60;
    // speed: that of the blood, with its pulse in the arteries, held back in good time for a stop
    const kind = VESSELS[this.track.stretch(this.s).id].kind;
    const surge = kind === 'artery' && !calm ? SURGE * pulse(beat.value - this.s / 70) : 0;
    let want = this.flow(this.s) * (1 + surge);
    if (this.since < 1.4) want = Math.max(want, (calm ? 9 : 14) * (1 - smooth(0.7, 1.4, this.since)));
    const left = Math.max(0, this.halt - this.s);
    want = Math.min(want, Math.sqrt(2 * 3.2 * left) * 0.92, left * 2.2);
    const rate = want < this.v ? 9 : this.since < 1 ? 7 : 1.8;
    this.v += (want - this.v) * damp(rate, dt);
    const ds = Math.min(left, this.v * dt);
    if (left < 0.02) this.v = 0;
    this.s += ds;
    if (this.s >= this.track.length && this.halt >= this.track.length) {
      this.s -= this.track.length;
      this.halt -= this.track.length;
    }
    this.turn += (this.turning - this.turn) * damp(calm ? 5 : 2.6, dt);
    if (Math.abs(this.turning - this.turn) < 0.002) this.turn = this.turning;

    // the ventricles: in by an eighth of a second, out again by half a second
    this.drive.squeeze.value = smooth(0, 0.16, this.since) * (1 - smooth(0.45, 1.1, this.since)) * (calm ? 0.5 : 1);
    for (const valve of this.vessels.valves) this.flaps(valve, dt);
    this.crowd.shift(ds);
    this.crowd.update(dt, this.track, this.s, this.flow, this.oxygen);
    this.aim();
    this.light();
    this.vessels.show(this.pose.eye, SIGHT, this.track.organ);
    const k = this.turn;
    this.stream.visible = k > 0.02;
    this.stream.material.opacity = 0.9 * smooth(0.2, 0.9, k);
    (this.stream.material.map as THREE.Texture).offset.x -= dt * 0.07;
  }

  private flaps(valve: Valve, dt: number): void {
    const t = this.track;
    // metres ahead of the cell, less than nothing behind it
    const d = t.wrap(valve.s - this.s + 30) - 30;
    if (d > 60) return;
    const id = t.stretch(valve.s + 0.5).id;
    let want: number;
    if (id === 'aorta' || id === 'pulmonary-artery') want = this.since < 2.2 && d < 14 ? 1 : 0;
    else if (id === 'right-ventricle' || id === 'left-ventricle') want = d < 13 && d > -3 ? 1 : 0;
    // in a vein the flaps open as the blood is pushed on, and shut behind it
    else want = d < 9 && d > -2.5 ? 1 : 0.5 + 0.5 * Math.sin(this.drive.phase.value * 2.4 + valve.s) > 0.62 ? 0.8 : 0;
    valve.set(valve.open + (want - valve.open) * damp(want > valve.open ? 9 : 5, dt));
  }

  /** work out the next shot from where the cell is */
  private aim(): void {
    const t = this.track;
    const fr = t.frame(this.s, this.fr);
    const k = smooth(0, 1, this.turn);
    const p = this.pose;
    // look a little way down the track, and at a stop to the left, at the tissue
    t.point(this.s + lerp(7, 2, k), this.ahead).sub(fr.p).normalize();
    this.ahead.lerp(fr.f, 0.35).normalize();
    const turn = (k * Math.PI) / 2;
    p.ahead.copy(this.ahead).multiplyScalar(Math.cos(turn)).addScaledVector(fr.l, Math.sin(turn)).normalize();
    p.up.set(0, 1, 0).addScaledVector(p.ahead, -p.ahead.y).normalize();
    p.eye.copy(fr.p).addScaledVector(p.up, lerp(...EYE.up, k) - LOW).addScaledVector(p.ahead, -lerp(...EYE.back, k));
    const tall = this.o.aspect() < 0.8;
    this.shot.position.copy(p.eye).add(DEPTH);
    this.shot.target.copy(p.eye).addScaledVector(p.ahead, 5).addScaledVector(p.up, lerp(0.05, -2.25, k)).add(DEPTH);
    this.shot.fov = tall ? lerp(76, 80, k) : lerp(63, 64, k);
    // the map stands on the right of a wide screen, so at a stop everything moves a little to the left
    if (!tall) {
      this.side.crossVectors(p.ahead, p.up).multiplyScalar(0.48 * k);
      this.shot.position.add(this.side);
      this.shot.target.add(this.side);
    }
    this.next = { eye: p.eye.clone(), ahead: p.ahead.clone(), up: p.up.clone() };
  }
  private next: Pose | null = null;
  private readonly side = new THREE.Vector3();

  /** stand the cell under the camera as the game has it now */
  private settle(): void {
    const n = this.next;
    if (!n) return;
    const k = smooth(0, 1, this.turn);
    const o = this.cockpit.object;
    o.position.copy(n.eye).addScaledVector(n.up, -lerp(...EYE.up, k)).addScaledVector(n.ahead, lerp(...EYE.back, k));
    this.cockpit.fold(k);
    const left = this.left.crossVectors(n.up, n.ahead).normalize();
    o.quaternion.setFromRotationMatrix(this.basis.makeBasis(left, n.up, n.ahead));
  }
  private readonly left = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();

  private light(): void {
    const p = this.pose;
    const put = (l: Lamp, v: THREE.Vector3): void => {
      l.position = [v.x + DEPTH.x, v.y + DEPTH.y, v.z + DEPTH.z];
    };
    const v = this.ahead;
    // the first hangs a little way ahead, clear of the student's own cell
    const R = this.track.radius(this.s);
    put(this.lamps[0], v.copy(p.eye).addScaledVector(p.up, clamp(R * 0.4, 0.5, 2)).addScaledVector(p.ahead, lerp(clamp(R * 0.9, 1.2, 4.5), 2.6, this.turn)).addScaledVector(this.fr.f, 2.4 * this.turn));
    this.track.point(this.s + 13, v);
    if (this.turn > 0.3) v.copy(this.fr.p).addScaledVector(this.fr.l, 2.4).addScaledVector(this.fr.u, 1.7).addScaledVector(this.fr.f, -2.2);
    put(this.lamps[1], v);
    this.lamps[0].intensity = lerp(this.wide(), 13, this.turn);
    this.lamps[1].intensity = lerp(70, 13, this.turn);
    this.lamps[1].colour = this.turn > 0.3 ? 0xfff2ea : 0xffc0ac;
    put(this.lamps[2], v.copy(p.eye).addScaledVector(p.ahead, -4));
  }
  /** a narrow vessel needs less light than a wide one */
  private wide(): number {
    return lerp(5, 46, smooth(1.5, 5.5, this.track.radius(this.s)));
  }

  /* ----------------------------------------------------------------------------------- at a stop */

  private stopFrame(id: StopId): Frame {
    return this.track.frame(this.track.mark(id), makeFrame());
  }

  /** Lay the stream of plasma along the wall of a stop. */
  stand(id: StopId): void {
    const fr = this.stopFrame(id);
    const P = this.stream.geometry.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    const [nx, ny] = [27, 9];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const [a, b] = [(i / (nx - 1)) * 2 - 1, j / (ny - 1)];
        v.copy(fr.p).addScaledVector(fr.f, a * 6.5).addScaledVector(fr.l, lerp(0.55, 3.95 - 1.7 * a * a, b)).addScaledVector(fr.u, -0.95 + 0.22 * b * b + 0.03 * Math.sin(a * 9 + b * 5));
        P.setXYZ(j * nx + i, v.x, v.y, v.z);
      }
    P.needsUpdate = true;
    this.stream.geometry.computeVertexNormals();
    this.stream.geometry.computeBoundingSphere();
  }

  /** half the metres of the wall that fit across the screen */
  private get across(): number {
    return clamp(1.95 * this.o.aspect(), 0.95, 3.1);
  }

  /**
   * A place at a stop in the world: `x` from −1 to 1 along the wall in the picture (left to right), at the tissue, in
   * the plasma or on the rim of the cell.
   */
  spot(id: StopId, place: Place, x: number, out = new THREE.Vector3(), row = 0): THREE.Vector3 {
    const fr = this.stopFrame(id);
    // facing left, the way of the blood lies to the right of the picture
    if (place === 'cell') return out.copy(fr.p).addScaledVector(fr.f, x * 0.62).addScaledVector(fr.l, 0.98 - 0.2 * x * x).addScaledVector(fr.u, -0.12).add(DEPTH);
    if (place === 'plasma') return out.copy(fr.p).addScaledVector(fr.f, x * this.across * 0.86).addScaledVector(fr.l, 2.35 + 0.15 * Math.cos(x * 5)).addScaledVector(fr.u, -0.5).add(DEPTH);
    return out.copy(fr.p).addScaledVector(fr.f, x * this.across).addScaledVector(fr.l, 3.75).addScaledVector(fr.u, 0.5 + 0.16 * Math.cos(x * 7) + 0.65 * row).add(DEPTH);
  }

  /** Which of the three places a ray from the pointer meets, and the point there to hold a particle at. */
  under(id: StopId, ray: THREE.Ray, out: THREE.Vector3): Place {
    const fr = this.stopFrame(id);
    const o = this.ahead.copy(ray.origin).sub(DEPTH).sub(fr.p);
    const d = ray.direction;
    const [ol, dl] = [o.dot(fr.l), d.dot(fr.l)];
    const [ou, du] = [o.dot(fr.u), d.dot(fr.u)];
    // the stream lies flat and the wall stands behind it
    const floor = du < -1e-3 ? (-0.62 - ou) / du : Infinity;
    const wall = dl > 1e-3 ? (3.55 - ol) / dl : Infinity;
    const t = Math.min(floor, wall, 9);
    out.copy(ray.origin).addScaledVector(d, t);
    if (wall <= floor) return 'tissue';
    const l = ol + dl * t;
    const f = o.dot(fr.f) + d.dot(fr.f) * t;
    if (l < 1.45 && Math.abs(f) < 1.5) return 'cell';
    return 'plasma';
  }

  /** light up the place a particle is held over */
  glow(place: Place | null, id: StopId | null, dt: number): void {
    const k = damp(10, dt);
    this.lit.cell += ((place === 'cell' ? 1 : 0) - this.lit.cell) * k;
    this.lit.plasma += ((place === 'plasma' ? 1 : 0) - this.lit.plasma) * k;
    this.lit.tissue += ((place === 'tissue' ? 1 : 0) - this.lit.tissue) * k;
    this.cockpit.glow(this.lit.cell);
    this.stream.material.emissiveIntensity = 0.45 * this.lit.plasma;
    for (const [key, t] of this.vessels.tissue) t.material.emissiveIntensity = t.rest + (key === id ? 0.3 * this.lit.tissue : 0);
  }
  private readonly lit = { cell: 0, plasma: 0, tissue: 0 };

  /** the mouths of the three branches, seen from the fork, in the world */
  mouth(organ: Organ, out = new THREE.Vector3()): THREE.Vector3 {
    const t = this.tracks[organ];
    return t.point(t.mark('fork') + 9, out).add(DEPTH);
  }

  /** where the name of a place at a stop hangs, in the world */
  label(id: StopId, place: Place, out = new THREE.Vector3()): THREE.Vector3 {
    const fr = this.stopFrame(id);
    const tall = this.o.aspect() < 0.8;
    const [f, l, u] = place === 'tissue' ? (tall ? [-this.across * 0.3, 4, 1.42] : [this.across * 0.5, 4, 0.86]) : place === 'plasma' ? [this.across * 0.76, 1.9, -0.86] : [0, 0.95, -0.44];
    return out.copy(fr.p).addScaledVector(fr.f, f).addScaledVector(fr.l, l).addScaledVector(fr.u, u).add(DEPTH);
  }

  /** things near enough to be named, in the world */
  get named(): { white: THREE.Vector3 | null; platelet: THREE.Vector3 | null; valve: THREE.Vector3 | null } {
    const n = this.crowd.named;
    const v = this.vessels.valves.find((x) => {
      const d = this.track.wrap(x.s - this.s + 5) - 5;
      return d > 4 && d < 10 && x.mesh.visible && (x.only === null || x.only === this.track.organ);
    });
    return {
      white: n.white ? this.w1.copy(n.white).add(DEPTH) : null,
      platelet: n.platelet ? this.w2.copy(n.platelet).add(DEPTH) : null,
      valve: v ? this.track.point(v.s, this.w3).add(DEPTH) : null,
    };
  }
  private readonly w3 = new THREE.Vector3();
  private readonly w1 = new THREE.Vector3();
  private readonly w2 = new THREE.Vector3();

  /** the beat now, 0 to 1 */
  get phase(): number {
    return this.drive.phase.value % 1;
  }

  dispose(): void {
    this.vessels.dispose();
    this.crowd.dispose();
    this.cockpit.dispose();
    this.molecules.dispose();
    this.stream.geometry.dispose();
    this.stream.material.map?.dispose();
    this.stream.material.dispose();
    this.object.removeFromParent();
  }
}
