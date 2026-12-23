// The stretching sheet: a frame with an elastic sheet of space that is pulled wider by a handle at its side. Galaxies
// sit on it and keep their size while the distances between them grow. Beside it stands an old radio with a horn that
// can be tuned to the leftover glow of the hot beginning. Two draw calls: the parts and the sheet.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { DIAL, GALAXIES, placeOf, START } from '../../../stations/sims/camp/camp-big-bang.model';
import { lit, litParts, signsAt, type LitPiece } from '../../camp/glow';
import { ANCHORS } from '../../camp/layout';
import { BODY } from '../../campus/base/signs';
import { Ghosts } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';

/** the middle of the sheet, half its width and height today, and metres for a million light years */
const MID = new THREE.Vector3(0.3, 1.5, 0);
export const HALF = { x: 0.95, y: 0.5 };
export const SCALE = HALF.x / 330;
const FRAME = { x: 1.06, y: 0.6 };
const RADIO = { x: -1.16, y: 0.84, z: 0.42 };
const KNOB = new THREE.Vector3(RADIO.x + 0.15, RADIO.y + 0.075, RADIO.z + 0.135);
const HORN = new THREE.Vector3(RADIO.x, RADIO.y + 0.34, RADIO.z);
/** the scale of the radio: where it begins, how long it is */
const TUNE = { x: RADIO.x - 0.2, y: RADIO.y + 0.2, w: 0.4 };

const N = GALAXIES.length;
type G = `g${number}` | `s${number}` | `h${number}`;
type Part = G | 'pull' | 'knob' | 'needle' | 'level' | 'horn' | 'c0' | 'c1' | 'c2' | 'c3';

export interface BigBangRig {
  root: THREE.Object3D;
  grips: { pull: THREE.Object3D; sheet: THREE.Object3D; knob: THREE.Object3D; horn: THREE.Object3D };
  /**
   * The sheet at a size (a part of today's), seen from a home galaxy: `arrows` 0 to 1 draws how fast each galaxy
   * recedes from it. `light` is the colour of the light wave, or null to leave it out.
   */
  setSheet(o: { a: number; home: number; arrows: number; light: THREE.Color | null }): void;
  /** the radio: the needle (0 to 1), the strength shown (0 to 1) and the turning of the horn in degrees */
  setRadio(needle: number, level: number, horn: number): void;
  /** a galaxy on the sheet at a size, in the exhibit's own space */
  galaxy(i: number, a: number): THREE.Vector3;
  middle: THREE.Vector3;
  knob: THREE.Vector3;
  horn: THREE.Vector3;
}

/** a small spiral galaxy seen from above, in the plane of the sheet */
function spiral(r: number): LitPiece[] {
  const arm = (turn: number): THREE.BufferGeometry => {
    const pos: number[] = [];
    const M = 12;
    const at = (k: number, side: number): [number, number] => {
      const a = turn + k * 3.6;
      const rr = r * (0.22 + 0.78 * k) + side * r * 0.17 * (1 - k * 0.85);
      return [Math.cos(a) * rr, Math.sin(a) * rr];
    };
    for (let i = 0; i < M; i++) {
      const [a, b, c, d] = [at(i / M, -1), at(i / M, 1), at((i + 1) / M, -1), at((i + 1) / M, 1)];
      for (const [x, y] of [a, b, c, b, d, c]) pos.push(x, y, 0.006);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };
  return [
    [new THREE.CircleGeometry(r * 0.34, 14).translate(0, 0, 0.009), 0xfff0c8, 1.7],
    [arm(0), 0xbfd8ff, 1.2],
    [arm(Math.PI), 0xbfd8ff, 1.2],
  ];
}

export function build(kit: ExhibitKit): Exhibit<BigBangRig> {
  const { steel, paint, colliders } = kit;
  const A = ANCHORS['camp-big-bang'];
  const signs = signsAt(kit, A);

  /* ---- the frame ---- */
  for (const s of [-1, 1]) {
    paint.box(0.05, MID.y + FRAME.y + 0.03, 0.06, MID.x + s * FRAME.x, (MID.y + FRAME.y + 0.03) / 2, -0.05, 0x1a2436);
    paint.box(0.08, 0.04, 0.6, MID.x + s * FRAME.x, 0.02, -0.05, 0x1a2436);
    paint.box(FRAME.x * 2 + 0.05, 0.05, 0.05, MID.x, MID.y + s * FRAME.y, -0.05, 0x1a2436);
  }
  steel.box(FRAME.x + 0.4, 0.02, 0.03, MID.x + 0.62, MID.y - FRAME.y - 0.05, 0.03, 0xb08d4a);
  colliders.push(boxCollider(MID.x, 1, -0.05, FRAME.x * 2 + 0.1, 2, 0.3));

  /* ---- the radio on its stool ---- */
  paint.box(0.6, 0.04, 0.36, RADIO.x, RADIO.y - 0.02, RADIO.z, 0x1a2436);
  for (const [dx, dz] of [[-0.25, -0.13], [0.25, -0.13], [-0.25, 0.13], [0.25, 0.13]]) paint.box(0.035, RADIO.y - 0.04, 0.035, RADIO.x + dx, (RADIO.y - 0.04) / 2, RADIO.z + dz, 0x1a2436);
  kit.timber.box(0.54, 0.27, 0.25, RADIO.x, RADIO.y + 0.135, RADIO.z, 0x8a5a34);
  paint.box(0.14, 0.1, 0.01, RADIO.x - 0.14, RADIO.y + 0.075, RADIO.z + 0.126, 0x2a2018);
  steel.cyl(0.016, 0.016, 0.1, RADIO.x, RADIO.y + 0.27, RADIO.z, 0xb08d4a, 10);
  colliders.push(boxCollider(RADIO.x, 0.6, RADIO.z, 0.62, 1.2, 0.38));
  signs.add(TUNE.w + 0.08, 0.085, [RADIO.x, TUNE.y, RADIO.z + 0.127], (c, w, h) => {
    c.fillStyle = '#f3e2b4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2a2018';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const X = (ghz: number) => w * (0.04 / (TUNE.w + 0.08)) + placeOf(ghz) * w * (TUNE.w / (TUNE.w + 0.08));
    for (const g of [20, 30, 40, 50, 70, 100, 150, 200, 300, 400, 500]) c.fillRect(X(g) - 1.5, h * 0.56, 3, h * 0.36);
    c.font = `700 ${h * 0.38}px ${BODY}`;
    for (const g of [DIAL.from, 50, 100, 200, DIAL.to]) c.fillText(String(g), X(g), h * 0.28);
    c.font = `700 ${h * 0.25}px ${BODY}`;
    c.fillText('GHz', (X(200) + X(DIAL.to)) / 2, h * 0.3);
  }, { px: 1100 });

  /* ---------------------------------------------------------------- what moves */
  const object = new THREE.Group();
  const cord = lit([[new THREE.BoxGeometry(1, 0.006, 0.006).translate(0.5, 0, 0), 0x9fb6d6, 0.4]]);
  const galaxy = lit(spiral(0.046));
  const shaft = lit([[new THREE.PlaneGeometry(1, 0.011).translate(0.5, 0, 0.012), 0xff8a4a, 1.3]]);
  const head = lit([[new THREE.CircleGeometry(0.024, 3).translate(0, 0, 0.012), 0xff8a4a, 1.3]]);
  const list = Object.fromEntries(Array.from({ length: N }, (_, i) => [[`g${i}`, galaxy], [`s${i}`, shaft], [`h${i}`, head]] as const).flat()) as Record<G, THREE.BufferGeometry>;
  const parts = litParts<Part>('big-bang-parts', {
    ...list,
    c0: cord, c1: cord, c2: cord, c3: cord,
    pull: lit([
      [new THREE.BoxGeometry(0.02, 0.3, 0.02), 0xb08d4a, 0.4],
      [new THREE.CylinderGeometry(0.02, 0.02, 0.2, 12).translate(0.07, 0, 0.02), 0xe2572f, 0.9],
      [new THREE.BoxGeometry(0.07, 0.016, 0.016).translate(0.035, 0.09, 0.01), 0xb08d4a, 0.4],
      [new THREE.BoxGeometry(0.07, 0.016, 0.016).translate(0.035, -0.09, 0.01), 0xb08d4a, 0.4],
    ]),
    knob: lit([
      [new THREE.CylinderGeometry(0.046, 0.05, 0.035, 26).rotateX(Math.PI / 2), 0xe2572f, 0.5],
      [new THREE.BoxGeometry(0.008, 0.036, 0.008).translate(0, 0.024, 0.018), 0xfff0c8, 1],
    ]),
    needle: lit([[new THREE.BoxGeometry(0.006, 0.075, 0.004), 0xd02a18, 1]]),
    // the strength of the glow: a bar that grows in the window beside the knob
    level: lit([[new THREE.BoxGeometry(1, 0.05, 0.004).translate(0.5, 0, 0), 0x6fe08a, 1.2]]),
    horn: lit([
      [new THREE.CylinderGeometry(0.17, 0.035, 0.34, 4, 1, true).rotateY(Math.PI / 4).rotateX(Math.PI / 2).translate(0, 0.02, 0.19), 0xc9ced8, 0.3],
      [new THREE.SphereGeometry(0.04, 14, 10).translate(0, 0.02, 0), 0x8a93a5, 0.2],
      [new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8).rotateX(Math.PI / 2).translate(0, 0.02, -0.12), 0xe2572f, 0.8],
    ]),
  }, [0, 1.2, 0.2], 1.7, { side: THREE.DoubleSide });

  const uniforms = { a: { value: START }, wave: { value: new THREE.Color(0, 0, 0) }, waveOn: { value: 0 }, heat: { value: 0 } };
  const sheetMaterial = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float a; uniform vec3 wave; uniform float waveOn; uniform float heat; varying vec2 vP;
      void main(){
        // a line for every 50 million light years of today: the grid is drawn on the sheet and stretches with it
        vec2 g = vP / ${(50 * SCALE).toFixed(5)};
        vec2 w = fwidth(g);
        vec2 d = abs(fract(g + 0.5) - 0.5);
        vec2 l = 1.0 - smoothstep(w * 0.8, w * 2.0, d);
        vec3 c = vec3(0.012, 0.03, 0.085) + vec3(0.05, 0.13, 0.26) * max(l.x, l.y);
        // a wave of light, stretched along with the sheet; its height does not matter and stays the same
        float x = vP.x;
        float y = vP.y * a + 0.4 * a;
        float s = 6.2832 / 0.17;
        float slope = cos(x * s) * s / a * 0.03;
        float dist = abs(y - 0.03 * sin(x * s)) / sqrt(1.0 + slope * slope);
        float px = fwidth(y);
        c = mix(c, wave, (1.0 - smoothstep(0.004, 0.004 + px * 1.5, dist)) * waveOn);
        c = mix(c, vec3(1.5, 0.95, 0.5), heat);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(HALF.x * 2, HALF.y * 2), sheetMaterial);
  sheet.name = 'big-bang-sheet';
  sheet.position.copy(MID);
  object.add(parts.mesh, sheet);

  const ghosts = new Ghosts();
  const grips = {
    pull: ghosts.make(0.16, 0.34, 0.1, object),
    sheet: ghosts.make(HALF.x * 2, HALF.y * 2, 0.02, object, MID.x, MID.y, MID.z),
    knob: ghosts.make(0.13, 0.13, 0.06, object, KNOB.x, KNOB.y, KNOB.z),
    horn: ghosts.make(0.42, 0.36, 0.42, object, HORN.x, HORN.y + 0.02, HORN.z),
  };
  const place = (i: number, a: number, out = new THREE.Vector3()): THREE.Vector3 => out.set(MID.x + GALAXIES[i][0] * SCALE * a, MID.y + GALAXIES[i][1] * SCALE * a, MID.z);
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const tip = new THREE.Matrix4().makeRotationX(-0.35);
  const rig: BigBangRig = {
    root: object,
    grips,
    setSheet({ a, home, arrows, light }) {
      sheet.scale.set(a, a, 1);
      uniforms.a.value = a;
      uniforms.waveOn.value = light ? 1 : 0;
      if (light) uniforms.wave.value.copy(light);
      // before there were galaxies the gas was hot and glowed
      const early = 1 - THREE.MathUtils.smoothstep(a, 0.05, 0.16);
      uniforms.heat.value = early;
      place(home, a, q);
      for (let i = 0; i < N; i++) {
        place(i, a, p);
        const s = (i === home ? 1.5 : 1) * (1 - early);
        parts.pose(`g${i}`, p.x, p.y, p.z, 0, 0, i * 1.7, Math.max(0.001, s));
        parts.colour(`g${i}`, i === home ? 0xffb62e : 0xffffff);
        const [dx, dy] = [p.x - q.x, p.y - q.y];
        const far = Math.hypot(dx, dy);
        const on = arrows > 0.02 && i !== home;
        parts.show(`s${i}`, on);
        parts.show(`h${i}`, on);
        if (!on) continue;
        // as long as the galaxy is fast: a fifth of its distance on the sheet
        const long = far * 0.2 * arrows;
        const turn = Math.atan2(dy, dx);
        parts.pose(`s${i}`, p.x + (dx / far) * 0.045, p.y + (dy / far) * 0.045, p.z, 0, 0, turn, [Math.max(0.001, long), 1, 1]);
        parts.pose(`h${i}`, p.x + (dx / far) * (0.045 + long), p.y + (dy / far) * (0.045 + long), p.z, 0, 0, turn);
      }
      const edge = MID.x + HALF.x * a;
      parts.pose('pull', edge + 0.015, MID.y, 0.01);
      grips.pull.position.set(edge + 0.06, MID.y, 0.02);
      // cords hold the corners in the frame
      ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).forEach(([sx, sy], i) => {
        const [x, y] = [MID.x + sx * HALF.x * a, MID.y + sy * HALF.y * a];
        const [ex, ey] = [MID.x + sx * FRAME.x - x, MID.y + sy * FRAME.y - y];
        parts.pose(`c${i as 0 | 1 | 2 | 3}`, x, y, -0.01, 0, 0, Math.atan2(ey, ex), [Math.hypot(ex, ey), 1, 1]);
      });
    },
    setRadio(needle, level, horn) {
      parts.pose('knob', KNOB.x, KNOB.y, KNOB.z, 0, 0, -needle * Math.PI * 4);
      parts.pose('needle', TUNE.x + needle * TUNE.w, TUNE.y, RADIO.z + 0.131);
      parts.pose('level', RADIO.x - 0.2, RADIO.y + 0.075, RADIO.z + 0.133, 0, 0, 0, [Math.max(0.002, 0.12 * level), 1, 1]);
      // turned level about its post, and tipped up a little at every turn
      parts.put('horn', m.makeRotationY((horn * Math.PI) / 180).multiply(tip).setPosition(HORN.x, HORN.y + 0.02, HORN.z));
    },
    galaxy: (i, a) => place(i, a),
    middle: MID.clone(),
    knob: KNOB.clone(),
    horn: HORN.clone(),
  };
  rig.setSheet({ a: START, home: 0, arrows: 0, light: null });
  rig.setRadio(0.14, 0, 0);

  return {
    object,
    rig,
    shot: { position: [0.02, 1.72, 4.9], target: [0.02, 1.46, 0], fov: 32 },
    update(_dt, _t, view) {
      const d = Math.hypot(view.player.x - A.x, view.player.z - A.z);
      parts.mesh.visible = d < 24;
      sheet.visible = d < 30;
    },
    dispose() {
      parts.dispose();
      sheet.geometry.dispose();
      sheetMaterial.dispose();
      ghosts.dispose();
    },
  };
}
