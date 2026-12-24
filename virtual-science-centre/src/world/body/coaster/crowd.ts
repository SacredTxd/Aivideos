// What drifts along in the blood beside the student: red blood cells, bright or dark with the oxygen they carry, a few
// white blood cells, platelets, and fine specks that show how fast the plasma flows. In the wide vessels the cells
// tumble past in crowds; in a capillary they go in single file. Everything is instanced: four draw calls.
import * as THREE from 'three';
import { clamp, lerp, rng, smooth, TAU } from '../../../core/math';
import { glowTex } from '../../../core/textures';
import { egg, Mesher, type P3 } from '../mesher';
import { makeFrame, type Track } from './track';

/** half of the cut through a red blood cell, from the middle to the rim: a disc hollowed on both faces, 1 m in radius */
const CUT: [number, number][] = [[0.001, 0.09], [0.25, 0.1], [0.48, 0.17], [0.7, 0.25], [0.86, 0.24], [0.96, 0.15], [1, 0]];

/** One red blood cell, 1 m in radius, lying flat round the origin. */
export function redCell(round: number): THREE.BufferGeometry {
  const under = CUT.slice(0, -1).map(([r, y]) => [r, -y] as [number, number]);
  const pts = [...under, ...[...CUT].reverse()];
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), round);
}

/** the colours of a red blood cell full of oxygen, and without it */
export const BRIGHT = new THREE.Color(0xe02a20);
export const DARK = new THREE.Color(0x6e121c);

/** metres of track in which there is anything to see: behind and ahead */
const BEHIND = 7;
const AHEAD = 46;
const WINDOW = BEHIND + AHEAD;

interface Drifter {
  s: number;
  /** its place across the vessel: how far out (0 to 1) and which way */
  out: number;
  way: number;
  /** its own share of the speed of the flow */
  pace: number;
  spin: THREE.Vector3;
  turn: THREE.Vector3;
  /** 0 to 1: how full a vessel must be for this one to be there */
  need: number;
  size: number;
}

export class Crowd {
  readonly object = new THREE.Group();
  private readonly red: THREE.InstancedMesh;
  private readonly platelets: THREE.InstancedMesh;
  private readonly white: THREE.InstancedMesh;
  private readonly specks: THREE.Points;
  private readonly file: number;
  private readonly lists: { mesh: THREE.InstancedMesh; all: Drifter[]; r: number }[];
  private readonly dots: Drifter[];
  private readonly trash: { dispose(): void }[] = [];
  /** a white blood cell and a platelet near enough to be named, or null */
  readonly named: { white: THREE.Vector3 | null; platelet: THREE.Vector3 | null } = { white: null, platelet: null };
  private readonly spots = { white: new THREE.Vector3(), platelet: new THREE.Vector3() };

  constructor(density: number, private readonly calm: boolean) {
    this.object.name = 'blood-run-crowd';
    const R = rng(4021);
    const some = (n: number, from: number, size: () => number): Drifter[] =>
      Array.from({ length: n }, (_, i) => ({
        s: ((i + R() * 0.7) / n) * WINDOW,
        out: from + (1 - from) * Math.sqrt(R()),
        way: R() * TAU,
        pace: 0.82 + 0.3 * R(),
        spin: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(1.5),
        turn: new THREE.Vector3(R() * TAU, R() * TAU, R() * TAU),
        need: R(),
        size: size(),
      }));
    const many = lerp(0.5, 1, density);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, envMapIntensity: 0.5 });
    const cell = redCell(density < 0.5 ? 14 : 20);
    const reds = some(Math.round(120 * many), 0.2, () => 0.95 + R() * 0.12);
    // one cell in so many goes on in single file, all at the same speed, some 3.6 m apart
    this.file = Math.round((3.6 * reds.length) / WINDOW);
    reds.forEach((d, i) => {
      if (i % this.file === 0) Object.assign(d, { pace: 1, s: (i / reds.length) * WINDOW, need: 0 });
    });
    this.red = new THREE.InstancedMesh(cell, redMat, reds.length);
    this.red.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(reds.length * 3).fill(1), 3);

    // a white blood cell: larger, pale and a little uneven, with a nucleus of several lobes showing through
    const wm = new Mesher();
    const lobes: P3[] = [[0.35, 0.3, 0.42], [-0.35, 0.36, 0.3], [0.05, -0.3, 0.55], [0.1, 0.45, -0.3]];
    const ball = density < 0.5 ? new THREE.SphereGeometry(1, 20, 14) : new THREE.SphereGeometry(1, 34, 24);
    const P = ball.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      const k = 1 + 0.016 * (Math.sin(v.x * 6) + Math.sin(v.y * 7 + 1) + Math.sin(v.z * 6 + 2));
      P.setXYZ(i, v.x * k, v.y * k, v.z * k);
    }
    ball.computeVertexNormals();
    wm.add(ball, 0xe9e2ea, (x, y, z, c) => {
      const near = Math.min(...lobes.map((l) => Math.hypot(x / 1.05 - l[0] * 1.6, y / 1.05 - l[1] * 1.6, z / 1.05 - l[2] * 1.6)));
      const t = 0.75 * (1 - smooth(0.34, 0.62, near));
      return [lerp(c[0], 0.24, t), lerp(c[1], 0.12, t), lerp(c[2], 0.36, t)];
    });
    const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMapIntensity: 0.5 });
    const whites = some(2, 0.9, () => 1.45);
    whites.forEach((w, i) => {
      w.need = 0.1;
      w.way = [2.7, 0.3][i];
      w.s = ((i + 0.7) / 2) * WINDOW;
      w.pace = 0.8;
    });
    this.white = this.instanced(wm, flat, whites.length);
    const pm = new Mesher();
    pm.add(egg(0, 0, 0, 0.3, 0.12, 0.26, { across: 9, up: 6 }), 0xe7cfa6);
    pm.add(egg(0.22, 0.02, 0.1, 0.14, 0.05, 0.05, { across: 6, up: 4 }), 0xe7cfa6);
    pm.add(egg(-0.2, 0, -0.14, 0.13, 0.05, 0.05, { across: 6, up: 4 }), 0xd8b98a);
    const plates = some(Math.round(26 * many), 0.45, () => 0.9 + R() * 0.4);
    this.platelets = this.instanced(pm, flat, plates.length);
    this.lists = [
      { mesh: this.red, all: reds, r: 1 },
      { mesh: this.white, all: whites, r: 1.6 },
      { mesh: this.platelets, all: plates, r: 0.3 },
    ];
    this.dots = some(Math.round(260 * many), 0.08, () => 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.dots.length * 3), 3));
    const round = glowTex(32, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]);
    const dot = new THREE.PointsMaterial({ color: 0xffdf9c, size: 0.09, map: round, transparent: true, opacity: 0.6, depthWrite: false });
    this.specks = new THREE.Points(g, dot);
    this.object.add(this.red, this.white, this.platelets, this.specks);
    for (const m of [this.red, this.white, this.platelets, this.specks]) m.frustumCulled = false;
    this.trash.push(cell, redMat, flat, this.white.geometry, this.platelets.geometry, g, dot, round);
  }

  private instanced(m: Mesher, mat: THREE.Material, n: number): THREE.InstancedMesh {
    const one = m.build('', mat);
    return new THREE.InstancedMesh(one.geometry, mat, n);
  }

  private readonly fr = makeFrame();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly q2 = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly k = new THREE.Vector3();
  private readonly c = new THREE.Color();

  /**
   * One step. `me` is where the student's cell is on the track and `flow` the speed of the blood at any metre;
   * `oxygen` says how bright a cell is there, 0 to 1.
   */
  update(dt: number, track: Track, me: number, flow: (s: number) => number, oxygen: (s: number) => number): void {
    this.named.white = this.named.platelet = null;
    let named = 99;
    for (const { mesh, all, r } of this.lists) {
      all.forEach((d, i) => {
        this.move(d, dt, track, me, flow);
        const s = me - BEHIND + d.s;
        const R = track.radius(s);
        const wide = smooth(1.9, 3, R);
        track.frame(s, this.fr);
        // the student rides in the middle: in a wide vessel the others keep out of that lane
        const lane = 1 + r + 0.25;
        const room = R * 0.92 - r * 0.9;
        const off = room > lane ? lerp(lane, room, d.out) : lerp(0, room, wide) * d.out;
        const single = 1 - wide;
        // single file: only as many as there is room for, and none on top of the student
        const gap = Math.abs(d.s - BEHIND);
        const fits = r > 0.5 ? (single > 0.5 ? (mesh === this.red && i % this.file === 0 && gap > 3 ? 1 : 0) : d.need < clamp((R - 1.6) / 3.2, 0.15, 1) ? 1 : 0) : 1;
        // where a vessel narrows there is no lane to keep clear: whoever comes too near the student's eyes is left out
        const clear = r > 0.5 && off < lane * 0.98 ? smooth(2.6, 5.5, gap) : 1;
        const here = fits * clear * smooth(0, 2.5, d.s) * (1 - smooth(WINDOW - 4, WINDOW, d.s)) * (single > 0.5 && r <= 0.5 ? 1 - track.bay(s) : 1);
        const live = clamp((d.size * here) / 1, 0, 2);
        this.p.copy(this.fr.p).addScaledVector(this.fr.l, Math.cos(d.way) * off).addScaledVector(this.fr.u, Math.sin(d.way) * off);
        if (!this.calm || single < 0.5) d.turn.addScaledVector(d.spin, dt * (this.calm ? 0.35 : 1));
        this.q.setFromEuler(this.e.set(d.turn.x, d.turn.y, d.turn.z));
        // squeezed into a capillary the disc is bent and faces the way it goes
        if (single > 0 && mesh === this.red) {
          this.m.makeBasis(this.fr.l, this.fr.f, this.p.clone().set(0, 0, 0).copy(this.fr.u).negate());
          this.q2.setFromRotationMatrix(this.m);
          this.q.slerp(this.q2, single);
          this.k.set(lerp(1, 0.95, single), lerp(1, 1.5, single), lerp(1, 0.95, single)).multiplyScalar(live);
        } else this.k.setScalar(live);
        mesh.setMatrixAt(i, this.m.compose(this.p, this.q, this.k));
        if (mesh === this.red) this.red.setColorAt(i, this.c.copy(DARK).lerp(BRIGHT, oxygen(s)));
        const ahead = d.s - BEHIND;
        if (live > 0.6 && ahead > 5 && ahead < 15) {
          if (mesh === this.white && ahead < named) {
            named = ahead;
            this.named.white = this.spots.white.copy(this.p).addScaledVector(this.fr.u, 1.7);
          } else if (mesh === this.platelets && ahead < 9 && !this.named.platelet) this.named.platelet = this.spots.platelet.copy(this.p).addScaledVector(this.fr.u, 0.3);
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    const at = this.specks.geometry.attributes.position as THREE.BufferAttribute;
    this.dots.forEach((d, i) => {
      this.move(d, dt, track, me, flow);
      const s = me - BEHIND + d.s;
      track.frame(s, this.fr);
      const off = lerp(0.7, track.radius(s) * 0.9, d.out);
      this.p.copy(this.fr.p).addScaledVector(this.fr.l, Math.cos(d.way) * off).addScaledVector(this.fr.u, Math.sin(d.way) * off);
      at.setXYZ(i, this.p.x, this.p.y, this.p.z);
    });
    at.needsUpdate = true;
  }

  private last = 0;
  /** tell the crowd how far the student has moved since the last step */
  shift(ds: number): void {
    this.last = ds;
  }

  private move(d: Drifter, dt: number, track: Track, me: number, flow: (s: number) => number): void {
    const s = me - BEHIND + d.s;
    let v = flow(s) * d.pace;
    // whoever is behind the student in a capillary has to wait
    if (d.s < BEHIND && d.s > BEHIND - 4.5 && track.radius(s) < 2.4) v = Math.min(v, this.last / Math.max(1e-4, dt));
    d.s += v * dt - this.last;
    if (d.s < 0) d.s += WINDOW;
    else if (d.s >= WINDOW) d.s -= WINDOW;
  }

  dispose(): void {
    for (const m of [this.red, this.white, this.platelets]) m.dispose();
    for (const x of this.trash) x.dispose();
    this.object.removeFromParent();
  }
}
