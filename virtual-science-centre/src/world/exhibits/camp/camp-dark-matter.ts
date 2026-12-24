// The galaxy on its turntable: a tilted disc of glowing stars, an arm with a speed probe that slides from the middle
// to the rim, a screen that draws the speeds, and a shelf with seven dark weights to hang round the galaxy. Three
// draw calls: the parts, the stars and the screen.
import * as THREE from 'three';
import { boxCollider, cylinderCollider } from '../../../core/geo';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { MARKS, MEASURED, orbit, RIM, WEIGHTS } from '../../../stations/sims/camp/camp-dark-matter.model';
import { Dots, lit, litParts, SIGN, signsAt } from '../../camp/glow';
import { ANCHORS } from '../../camp/layout';
import { BODY } from '../../campus/base/signs';
import { Ghosts, makeScreen } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

/** the middle of the galaxy, its rim in metres and its tilt towards the visitor */
const HUB = new THREE.Vector3(-0.42, 1.36, 0);
const DISC = 0.72;
const TILT = 0.62;
const SCREEN = { x: 0.98, y: 1.66, z: -0.16, w: 0.96, h: 0.64, turn: -0.2 };
const SHELF = { x: 0.98, y: 1.08, z: 0.2, step: 0.13 };
const STARS = 760;
/** seconds for one turn at the rim */
const TURN = 15;

type Part = 'probe' | `w${number}`;

export interface DarkMatterRig {
  root: THREE.Object3D;
  grips: { probe: THREE.Object3D; weights: THREE.Object3D[] };
  /** let the galaxy turn by `dt` seconds. `reach` gives, for a star's distance, how far it swings (null: it leaves); `held` is for how long the present mass has been acting, or null for the galaxy as it is measured */
  turn(dt: number, held: number | null, reach: (r: number) => number | null): void;
  setProbe(r: number): void;
  setWeight(i: number, at: THREE.Vector3): void;
  /** the graph: the marks measured so far, the dark mass of the curve, or null to leave the curve out */
  draw(measured: ReadonlySet<number>, dark: number | null): void;
  /** a distance along the arm (thousands of light years), in the exhibit's own space */
  along(r: number): THREE.Vector3;
  shelf(i: number): THREE.Vector3;
  /** where a weight hangs in the halo */
  halo(i: number): THREE.Vector3;
  hub: THREE.Vector3;
}

export function build(kit: ExhibitKit): Exhibit<DarkMatterRig> {
  const { steel, paint, colliders } = kit;
  const A = ANCHORS['camp-dark-matter'];
  const signs = signsAt(kit, A);

  /* ---- the stand, the screen's post and the shelf ---- */
  paint.cyl(0.05, 0.3, 0.16, HUB.x, 0, HUB.z - 0.1, 0x1a2436, 24);
  steel.beam([HUB.x, 0.1, HUB.z - 0.1], [HUB.x, HUB.y - 0.06, HUB.z - 0.05], 0.032, 0x3a4250);
  paint.box(0.05, 1.35, 0.05, SCREEN.x, 0.675, SCREEN.z - 0.07, 0x1a2436);
  paint.box(0.5, 0.04, 0.4, SCREEN.x, 0.02, SCREEN.z, 0x1a2436);
  paint.add(new THREE.BoxGeometry(SCREEN.w + 0.06, SCREEN.h + 0.06, 0.03).rotateY(SCREEN.turn).translate(SCREEN.x, SCREEN.y, SCREEN.z - 0.022), 0x1a2436);
  paint.box(1.0, 0.03, 0.17, SHELF.x, SHELF.y - 0.075, SHELF.z, 0x1a2436);
  paint.box(0.05, SHELF.y - 0.08, 0.05, SHELF.x + 0.42, (SHELF.y - 0.08) / 2, SHELF.z, 0x1a2436);
  paint.box(0.05, SHELF.y - 0.08, 0.05, SHELF.x - 0.42, (SHELF.y - 0.08) / 2, SHELF.z, 0x1a2436);
  colliders.push(cylinderCollider(HUB.x, HUB.z, 0.5, 1.6), boxCollider(SHELF.x, 0.6, 0.06, 1.05, 1.2, 0.5));
  signs.add(0.94, 0.09, [SHELF.x, SHELF.y - 0.115, SHELF.z + 0.088], (c, w, h) => {
    c.fillStyle = SIGN.ground;
    c.fillRect(0, 0, w, h);
    c.fillStyle = SIGN.warm;
    c.font = `700 ${h * 0.62}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitText(c, 'Each has as much mass as all we can see', w / 2, h * 0.54, w * 0.96);
  }, { px: 620 });

  /* ---------------------------------------------------------------- what moves */
  const object = new THREE.Group();
  const disc = new THREE.Matrix4().makeRotationX(TILT).setPosition(HUB);
  const along = (r: number): THREE.Vector3 => new THREE.Vector3((r / RIM) * DISC, 0.05, 0).applyMatrix4(disc);
  const weight = lit([
    [new THREE.SphereGeometry(0.05, 18, 12), 0x4b2f8f, 0.55],
    [new THREE.TorusGeometry(0.051, 0.004, 5, 24).rotateX(1.2), 0xb79bff, 1.1],
  ]);
  const parts = litParts<Part | 'arm'>('dark-matter-parts', {
    arm: lit([
      [new THREE.CylinderGeometry(DISC + 0.02, DISC + 0.02, 0.012, 56, 1, true), 0x5f86bd, 0.55],
      [new THREE.BoxGeometry(DISC + 0.03, 0.01, 0.014).translate(DISC / 2, 0.05, 0), 0xb08d4a, 0.6],
      ...MARKS.map((m) => [new THREE.BoxGeometry(0.008, 0.026, 0.03).translate((m / RIM) * DISC, 0.052, 0), 0xfff0c8, 0.9] as [THREE.BufferGeometry, number, number]),
    ]),
    probe: lit([
      [new THREE.TorusGeometry(0.045, 0.008, 6, 26), 0x7fe0ff, 1.1],
      [new THREE.CylinderGeometry(0.014, 0.014, 0.12, 10).translate(0, 0.1, 0), 0xe2572f, 0.9],
      [new THREE.SphereGeometry(0.024, 12, 8).translate(0, 0.17, 0), 0xe2572f, 0.9],
    ]),
    ...(Object.fromEntries(Array.from({ length: WEIGHTS }, (_, i) => [`w${i}`, weight])) as Record<`w${number}`, THREE.BufferGeometry>),
  }, [0.2, 1.4, 0], 1.6, { side: THREE.DoubleSide });
  parts.put('arm', disc);

  const stars = new Dots('dark-matter-galaxy', STARS, [HUB.x, HUB.y, HUB.z], 1.7);
  const random = rng(4);
  const star = Array.from({ length: STARS }, (_, i) => {
    // more stars towards the middle, but enough at the rim to see what becomes of them
    const r = i < 170 ? 1 + 11 * Math.sqrt(random()) : i > STARS - 130 ? 88 + 12 * random() : 10 + 90 * Math.pow(random(), 1.25);
    return { r, a: random() * Math.PI * 2, y: (random() - 0.5) * (r < 12 ? 0.11 * (1 - r / 14) : 0.018), size: 0.55 + random(), warm: r < 14 ? 1 : random() < 0.2 ? 0.7 : 0, wobble: random() * 0.8 };
  });
  const warm = new THREE.Color(0xffd9a0);
  const blue = new THREE.Color(0xa9c8ff);
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  let pattern = 0;

  const screen = makeScreen(960, 640, SCREEN.w, SCREEN.h);
  screen.mesh.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  screen.mesh.rotation.y = SCREEN.turn;
  object.add(parts.mesh, stars.points, screen.mesh);

  const ghosts = new Ghosts();
  const grips = {
    probe: ghosts.make(0.15, 0.28, 0.15, object),
    weights: Array.from({ length: WEIGHTS }, () => ghosts.make(0.12, 0.12, 0.12, object)),
  };
  const rig: DarkMatterRig = {
    root: object,
    grips,
    turn(dt, held, reach) {
      pattern += dt * 0.22;
      for (let i = 0; i < STARS; i++) {
        const s = star[i];
        // the measured speed is the same at every distance, so the angle grows faster near the middle; the bulge turns as one
        s.a += ((dt * Math.PI * 2) / TURN) * (RIM / Math.max(s.r, 13));
        let r = s.r;
        let bright = 1;
        if (held !== null && s.r > 10) {
          const far = reach(s.r);
          if (far === null) {
            r *= 1 + 0.16 * Math.max(0, held - s.wobble) ** 1.4;
            bright = 1 - THREE.MathUtils.smoothstep(r, RIM * 1.25, RIM * 1.9);
          } else r *= 1 + (Math.min(far, 1.7) - 1) * 0.5 * (1 - Math.cos((Math.min(held, 60) * (0.9 + 0.5 * s.wobble) * 40) / (s.r + 20)));
        }
        const m = (r / RIM) * DISC;
        v.set(Math.cos(s.a) * m, s.y, -Math.sin(s.a) * m).applyMatrix4(disc);
        stars.set(i, v.x, v.y, v.z);
        // two bright arms wind outwards: a pattern the stars pass through
        const arm = Math.cos(2 * (s.a - pattern + Math.log(Math.max(s.r, 8) / 8) * 2.3));
        const glow = s.r < 12 ? 0.8 : 0.36 + 0.34 * arm;
        c.copy(blue).lerp(warm, s.warm);
        stars.look(i, c, glow * bright, 0.032 + 0.026 * s.size);
      }
      stars.moved();
      stars.changed();
    },
    setProbe(r) {
      const at = along(r);
      parts.pose('probe', at.x, at.y, at.z);
      grips.probe.position.set(at.x, at.y + 0.08, at.z);
    },
    setWeight(i, at) {
      parts.pose(`w${i}`, at.x, at.y, at.z);
      grips.weights[i].position.copy(at);
    },
    draw(measured, dark) {
      const { c: g, w, h } = screen;
      g.fillStyle = '#0a1322';
      g.fillRect(0, 0, w, h);
      const X = (r: number) => 150 + (r / RIM) * (w - 210);
      const Y = (s: number) => h - 112 - (s / 290) * (h - 190);
      g.strokeStyle = '#8fa6c4';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(X(0), 40);
      g.lineTo(X(0), Y(0));
      g.lineTo(w - 30, Y(0));
      g.stroke();
      g.fillStyle = '#dfe9f7';
      g.font = `600 42px ${BODY}`;
      g.textBaseline = 'middle';
      g.textAlign = 'right';
      g.fillText('0', X(0) - 16, Y(0));
      g.fillText(String(MEASURED), X(0) - 16, Y(MEASURED));
      g.textAlign = 'left';
      g.fillText('km/s', X(0) + 18, 52);
      g.textAlign = 'center';
      g.font = `600 38px ${BODY}`;
      g.textAlign = 'right';
      g.fillText('50 000', X(50) + 4, Y(0) + 46);
      g.fillText('100 000 light years', w - 14, Y(0) + 46);
      for (const m of [50, 100]) g.fillRect(X(m) - 2, Y(0), 4, 14);
      g.font = `600 42px ${BODY}`;
      if (dark !== null) {
        g.strokeStyle = '#ff9a5a';
        g.lineWidth = 8;
        g.beginPath();
        for (let r = 10; r <= RIM; r += 2) g.lineTo(X(r), Y(orbit(r, dark)));
        g.stroke();
        g.fillStyle = '#ff9a5a';
        g.textAlign = 'right';
        // below the curve, where nothing else is written
        g.fillText(dark ? 'can be held' : 'held by what we see', X(100), Y(orbit(dark ? 60 : RIM, dark)) + (dark ? 46 : -96));
      }
      for (const m of measured) {
        g.fillStyle = '#7fe0ff';
        g.beginPath();
        g.arc(X(m), Y(MEASURED), 15, 0, Math.PI * 2);
        g.fill();
      }
      if (measured.size) {
        g.textAlign = 'center';
        g.fillStyle = '#7fe0ff';
        g.fillText('measured', X(50), Y(MEASURED) - 44);
      }
      screen.changed();
    },
    along,
    shelf: (i) => new THREE.Vector3(SHELF.x + (i - (WEIGHTS - 1) / 2) * SHELF.step, SHELF.y - 0.01, SHELF.z),
    halo(i) {
      const a = (i / WEIGHTS) * Math.PI * 2 + 0.5;
      return new THREE.Vector3(HUB.x + Math.cos(a) * 0.62, HUB.y + Math.sin(a) * 0.38, HUB.z + (i % 2 ? 0.3 : -0.3));
    },
    hub: HUB.clone(),
  };
  const idle = () => {
    rig.setProbe(6);
    for (let i = 0; i < WEIGHTS; i++) rig.setWeight(i, rig.shelf(i));
    rig.draw(new Set(), null);
  };
  rig.turn(0, null, () => 1);
  idle();

  return {
    object,
    rig,
    shot: { position: [0.17, 1.95, 4.9], target: [0.17, 1.42, 0], fov: 31.5 },
    update(dt, _t, view) {
      const d = Math.hypot(view.player.x - A.x, view.player.z - A.z);
      parts.mesh.visible = d < 24;
      stars.points.visible = d < 24;
      screen.mesh.visible = d < 24;
      // it turns by itself while somebody is near; during the experiment the simulation turns it
      if (d < 12 && d > 4.2) rig.turn(dt, null, () => 1);
    },
    dispose() {
      parts.dispose();
      stars.dispose();
      screen.dispose();
      ghosts.dispose();
    },
  };
}
