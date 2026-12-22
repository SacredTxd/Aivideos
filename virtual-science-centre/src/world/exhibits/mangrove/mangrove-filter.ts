// The filter bench in the water works: a clear column on a stand over a collecting beaker; three tubs with a
// layer of gravel, of coarse sand and of fine sand, each with a handle to lift it by; a jug of muddy water and
// a jug of salty water; a bottle of chlorine with a dropper; and a salt probe. A screen shows the clearness
// meter, a test plate for microorganisms and the probe's reading.
// Built around its own origin: the visitor stands on the +z side; the shed's wall is behind, at -z.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { FILTER } from '../../../stations/data/mangrove/mangrove-filter';
import { LAYERS, LAYER_NAME, type Layer, type Water } from '../../../stations/sims/mangrove/mangrove-filter.model';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts, makeScreen, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { Loose, type Piece } from '../../mangrove/loose';

/** Where things are on the bench, in the exhibit's own space (metres). */
export const RIG = {
  /** the height of the bench top */
  top: 0.8,
  /** the column: its middle, the grid at its bottom, its top, and the thickness of a layer */
  column: { x: -0.12, z: -0.62, grid: 1.14, rim: 1.74, r: 0.15, layer: 0.11 },
  /** the tubs the layers wait in */
  tubs: { gravel: -1.2, coarse: -0.87, fine: -0.54 } as Record<Layer, number>,
  /** the jugs' places on the bench */
  jugs: { muddy: 0.36, salty: 0.68 } as Record<Water, number>,
  dropper: 0.98,
  probe: 1.24,
  /** everything on the bench stands on this line */
  z: -0.62,
  /** the beaker under the column: how high the filtrate stands when a jug has run through */
  beaker: { r: 0.13, h: 0.24, fill: 0.19 },
  /** the plane things move in while they are carried */
  carryZ: -0.45,
} as const;

const LAYER_TINT: Record<Layer, number> = { gravel: 0x8c8b84, coarse: 0xc7a064, fine: 0xe9d9ab };
const JUG_TINT: Record<Water, number> = { muddy: 0x8a5a36, salty: 0x8fbfd6 };
/** the streams and levels of water: one instanced mesh */
export const WATER = { column: 0, filtrate: 1, pour: 2, drip: 3, residue: 4, drop: 5, count: 6 } as const;

/** what the screen shows */
export interface MeterView {
  /** % of light passing through the filtrate, or null with nothing in the beaker */
  clearness: number | null;
  word: string;
  /** the test plate: nothing to test, microorganisms growing, or none after chlorine */
  plate: 'none' | 'present' | 'gone';
  /** the probe's reading, or null until it is dipped */
  salt: string | null;
}
export const IDLE_METERS: MeterView = { clearness: null, word: '', plate: 'none', salt: null };

export interface FilterRig {
  /** the exhibit itself: every position below is in its space */
  root: THREE.Object3D;
  /** what to take hold of: unseen boxes that follow the layers, the jugs, the dropper and the probe */
  grips: { layers: Record<Layer, THREE.Object3D>; jugs: Record<Water, THREE.Object3D>; dropper: THREE.Object3D; probe: THREE.Object3D };
  /** a layer by the middle of its base; `size` shrinks it as it washes away */
  setLayer(l: Layer, x: number, y: number, z: number, size?: number): void;
  /** a jug by the middle of its base, tipped about z to pour */
  setJug(w: Water, x: number, y: number, z: number, tilt?: number): void;
  setDropper(x: number, y: number, z: number, tilt?: number): void;
  setProbe(x: number, y: number, z: number, tilt?: number): void;
  /** make the water for an experiment, or free it when it ends */
  setLive(on: boolean): void;
  /** one of the WATER pieces: an upright cylinder by the middle of its base; `on` false hides it */
  setWater(i: number, on: boolean, x?: number, y?: number, z?: number, r?: number, h?: number, colour?: THREE.ColorRepresentation): void;
  draw(view: MeterView): void;
}

export function build(kit: ExhibitKit): Exhibit<FilterRig> {
  const object = new THREE.Group();
  const R = RIG;
  const T = R.top;
  const C = R.column;

  /* ---- what never moves ---- */
  // the bench: a steel-topped work table
  kit.steel.box(2.9, 0.04, 0.78, 0, T - 0.02, -0.62, 0xb9c0c4);
  kit.timber.box(2.8, 0.16, 0.04, 0, T - 0.12, -0.25, 0x6b583f);
  for (const x of [-1.38, 1.38]) for (const z of [-0.96, -0.28]) kit.timber.box(0.09, T - 0.04, 0.09, x, (T - 0.04) / 2, z, 0x6b583f);
  kit.timber.box(2.7, 0.05, 0.6, 0, 0.26, -0.62, 0x7b674b);
  kit.colliders.push(boxCollider(0, 0.75, -0.64, 2.96, 1.5, 0.82));
  // the stand, the grid and the funnel under the column
  for (const [dx, dz] of [[-0.19, -0.14], [0.19, -0.14], [-0.19, 0.14], [0.19, 0.14]]) kit.steel.cyl(0.012, 0.012, C.grid - T + 0.02, C.x + dx, T, C.z + dz, 0x8f989e, 6);
  kit.steel.cyl(0.2, 0.2, 0.02, C.x, C.grid - 0.022, C.z, 0x5d666c, 20);
  kit.steel.cyl(0.17, 0.2, 0.02, C.x, C.rim - 0.005, C.z, 0x8f989e, 20);
  kit.steel.add(place(new THREE.CylinderGeometry(0.15, 0.03, 0.06, 16, 1, true), C.x, C.grid - 0.052, C.z), 0x8f989e);
  kit.steel.cyl(0.02, 0.02, 0.05, C.x, C.grid - 0.13, C.z, 0x8f989e, 8);
  // the tubs
  for (const l of LAYERS) {
    kit.steel.add(place(new THREE.CylinderGeometry(0.165, 0.15, 0.07, 20, 1, true), R.tubs[l], T + 0.035, R.z), 0xaab3b9);
    kit.steel.cyl(0.15, 0.15, 0.008, R.tubs[l], T, R.z, 0x8f989e, 20);
  }
  // the chlorine bottle and the probe's stand
  kit.paint.cyl(0.045, 0.05, 0.13, R.dropper, T, R.z, 0xe8c63a, 14);
  kit.paint.cyl(0.02, 0.03, 0.03, R.dropper, T + 0.13, R.z, 0xe8c63a, 10);
  kit.steel.box(0.1, 0.02, 0.1, R.probe, T + 0.01, R.z, 0x5d666c);
  kit.steel.cyl(0.008, 0.008, 0.24, R.probe + 0.035, T + 0.02, R.z, 0x8f989e, 6);
  kit.paint.box(0.11, 0.07, 0.04, R.probe, T + 0.07, R.z - 0.07, 0x2f3b45);
  // the boards behind
  kit.paint.box(1.16, 0.62, 0.04, 0.8, 1.45, -0.99, 0x2b3a44);
  kit.paint.box(1.0, 0.62, 0.04, -0.87, 1.45, -0.99, 0x30463a);
  for (const x of [-1.39, 1.39]) kit.timber.box(0.07, 1.8, 0.07, x, 0.9, -0.99, 0x7b674b);

  /* ---- printed plates ---- */
  kit.plates.add(2.76, 0.13, [0, T - 0.12, -0.228], (c, w, h) => {
    c.fillStyle = '#f4efdf';
    c.textBaseline = 'middle';
    c.font = `800 ${Math.round(h * 0.5)}px ${FONT}`;
    const y = h * 0.52;
    c.textAlign = 'center';
    const at = (x: number) => (w * (x + 1.38)) / 2.76;
    for (const l of LAYERS) c.fillText(LAYER_NAME[l], at(R.tubs[l]), y);
    c.fillText('Filter column', at(C.x), y);
    c.fillText('Muddy water', at(R.jugs.muddy), y, w * 0.11);
    c.fillText('Salty water', at(R.jugs.salty), y, w * 0.11);
    c.fillText('Chlorine', at(R.dropper), y, w * 0.085);
    c.fillText('Salt probe', at(R.probe), y, w * 0.085);
  });
  kit.plates.add(
    0.94,
    0.56,
    [-0.87, 1.45, -0.968],
    (c, w, h) => {
      c.fillStyle = '#f4efdf';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.font = `800 ${Math.round(h * 0.105)}px ${FONT}`;
      c.fillText('HOW A WATER WORKS CLEANS WATER', w * 0.03, h * 0.09, w * 0.94);
      const rows: [string, string][] = [
        ['1 Settle', 'large particles sink in a tank'],
        ['2 Filter', 'sand and gravel beds trap the small insoluble particles'],
        ['3 Chlorinate', 'chlorine kills harmful microorganisms'],
      ];
      rows.forEach(([name, what], i) => {
        const y = h * (0.27 + i * 0.2);
        c.fillStyle = '#ffd66b';
        c.font = `800 ${Math.round(h * 0.085)}px ${FONT}`;
        c.fillText(name, w * 0.03, y);
        c.fillStyle = '#f4efdf';
        c.font = `600 ${Math.round(h * 0.068)}px ${BODY}`;
        c.fillText(what, w * 0.03, y + h * 0.085, w * 0.94);
      });
      c.fillStyle = '#b9d2c2';
      c.font = `600 ${Math.round(h * 0.062)}px ${BODY}`;
      c.fillText('Residue: what stays in the filter. Filtrate: what passes through.', w * 0.03, h * 0.93, w * 0.94);
    },
    { px: 700 },
  );

  /* ---- glass: the column and the beaker, one clear mesh ---- */
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.3, roughness: 0.06, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  const glass = new Loose(
    [
      [
        [place(new THREE.CylinderGeometry(C.r, C.r, C.rim - C.grid, 24, 1, true), C.x, (C.rim + C.grid) / 2, C.z), 0xf2fbff],
        [place(new THREE.CylinderGeometry(R.beaker.r, R.beaker.r, R.beaker.h, 24, 1, true), C.x, T + R.beaker.h / 2, C.z), 0xf2fbff],
      ],
    ],
    glassMat,
  ).mesh;
  glass.renderOrder = 3;
  object.add(glass);

  /* ---- what is picked up: the layers, the jugs, the dropper and the probe, as one mesh ---- */
  const partMat = partMaterial(0.7);
  const parts: Piece[][] = [];
  const bumps = (l: Layer): Piece[] => {
    // a pebbly top for the gravel, a grainy rim for the sands
    const out: Piece[] = [];
    const n = l === 'gravel' ? 16 : 0;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const r = 0.03 + ((i * 37) % 10) * 0.0098;
      out.push([place(new THREE.IcosahedronGeometry(0.02 + (i % 3) * 0.006, 0), Math.cos(a) * r, C.layer - 0.004, Math.sin(a) * r, a, a * 2, 0), i % 2 ? 0x77766f : 0xa3a29a]);
    }
    return out;
  };
  for (const l of LAYERS)
    parts.push([
      [new THREE.CylinderGeometry(C.r - 0.012, C.r - 0.012, C.layer, 22).translate(0, C.layer / 2, 0), LAYER_TINT[l]],
      ...bumps(l),
      // the handle it is lifted by
      [place(new THREE.TorusGeometry(0.075, 0.007, 5, 14, Math.PI), 0, C.layer, 0), 0x4a5258],
    ]);
  for (const w of ['muddy', 'salty'] as Water[])
    parts.push([
      [new THREE.CylinderGeometry(0.085, 0.075, 0.22, 18).translate(0, 0.11, 0), 0xf1efe6],
      [place(new THREE.CylinderGeometry(0.087, 0.083, 0.07, 18), 0, 0.1, 0), JUG_TINT[w]],
      [place(new THREE.TorusGeometry(0.055, 0.011, 5, 12, Math.PI), 0.085, 0.115, 0, 0, 0, -Math.PI / 2), 0xf1efe6],
      [place(new THREE.ConeGeometry(0.03, 0.05, 4), -0.09, 0.2, 0, 0, 0, Math.PI / 2 + 0.5), 0xf1efe6],
    ]);
  parts.push([
    [new THREE.CylinderGeometry(0.006, 0.004, 0.12, 6).translate(0, 0.06, 0), 0xdfeef2],
    [place(new THREE.SphereGeometry(0.02, 8, 6), 0, 0.135, 0, 0, 0, 0, [1, 1.4, 1]), 0x30363d],
  ]);
  parts.push([
    [new THREE.CylinderGeometry(0.01, 0.01, 0.2, 8).translate(0, 0.1, 0), 0x30363d],
    [place(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 8), 0, 0.025, 0), 0xd9a531],
    [place(new THREE.SphereGeometry(0.016, 8, 6), 0, 0.2, 0), 0x30363d],
  ]);
  const loose = new Loose(parts, partMat);
  object.add(loose.mesh);
  const JUG = 3;
  const DROPPER = 5;
  const PROBE = 6;

  const ghosts = new Ghosts();
  const grips = {
    layers: {} as Record<Layer, THREE.Object3D>,
    jugs: { muddy: ghosts.make(0.26, 0.28, 0.2, object), salty: ghosts.make(0.26, 0.28, 0.2, object) },
    dropper: ghosts.make(0.14, 0.26, 0.14, object),
    probe: ghosts.make(0.16, 0.3, 0.14, object),
  };
  for (const l of LAYERS) grips.layers[l] = ghosts.make(0.31, 0.2, 0.3, object);

  /* ---- the water: made for an experiment, freed after it ---- */
  const waterMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, roughness: 0.12, metalness: 0, depthWrite: false });
  let water: THREE.InstancedMesh | null = null;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const colour = new THREE.Color();
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);

  /* ---- the screen ---- */
  const screen = makeScreen(1000, 500, 1.08, 0.54);
  screen.mesh.position.set(0.8, 1.45, -0.966);
  object.add(screen.mesh);
  const draw = (view: MeterView) => {
    const { c, w, h } = screen;
    c.fillStyle = '#0f1a20';
    c.fillRect(0, 0, w, h);
    const panel = (i: number, title: string, sub: string) => {
      const x = 10 + i * 330;
      c.fillStyle = '#18272f';
      c.fillRect(x, 10, 320, h - 20);
      c.fillStyle = '#9fe8c0';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 30px ${FONT}`;
      c.fillText(title, x + 160, 40);
      c.fillStyle = '#8aa3ad';
      c.font = `600 21px ${BODY}`;
      c.fillText(sub, x + 160, h - 34, 304);
      return x;
    };
    // the clearness meter
    let x = panel(0, 'CLEARNESS METER', 'light through the filtrate (model values)');
    c.fillStyle = '#0c1418';
    c.fillRect(x + 36, 80, 70, 330);
    if (view.clearness !== null) {
      const bar = (330 * view.clearness) / 100;
      const g = c.createLinearGradient(0, 410, 0, 80);
      g.addColorStop(0, '#7a5a36');
      g.addColorStop(1, '#bfe9f5');
      c.fillStyle = g;
      c.fillRect(x + 36, 410 - bar, 70, bar);
    }
    c.fillStyle = '#ffd66b';
    c.fillRect(x + 28, 410 - 330 * 0.95 - 2, 86, 4);
    c.textAlign = 'left';
    c.font = `700 21px ${BODY}`;
    c.fillText('clear', x + 120, 410 - 330 * 0.95);
    c.fillStyle = '#ffffff';
    c.font = `800 62px ${FONT}`;
    c.fillText(view.clearness === null ? '…' : `${view.clearness}%`, x + 128, 230);
    c.font = `700 30px ${BODY}`;
    c.fillStyle = '#9fe8c0';
    c.fillText(view.clearness === null ? 'no filtrate' : view.word, x + 128, 290, 184);
    // the test plate
    x = panel(1, 'TEST PLATE', 'a sample of the filtrate, grown (model picture)');
    c.fillStyle = view.plate === 'none' ? '#22343c' : '#e9dfb9';
    c.beginPath();
    c.arc(x + 160, 215, 118, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#c9d6da';
    c.lineWidth = 6;
    c.stroke();
    if (view.plate === 'present') {
      c.fillStyle = '#7c5a9c';
      for (let i = 0; i < 26; i++) {
        const a = i * 2.399;
        const r = 14 + ((i * 53) % 90);
        c.beginPath();
        c.arc(x + 160 + Math.cos(a) * r, 215 + Math.sin(a) * r, 5 + (i % 4) * 2.2, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.fillStyle = view.plate === 'present' ? '#ffb4a8' : '#9fe8c0';
    c.textAlign = 'center';
    c.font = `700 27px ${BODY}`;
    c.fillText(view.plate === 'none' ? 'nothing to test yet' : view.plate === 'present' ? 'microorganisms present' : 'no microorganisms found', x + 160, 372, 300);
    c.fillStyle = '#ffffff';
    c.font = `700 23px ${BODY}`;
    c.fillText(view.plate === 'present' ? 'not safe to drink yet' : view.plate === 'gone' ? 'chlorine has killed them' : '', x + 160, 410, 300);
    // the salt probe
    x = panel(2, 'SALT PROBE', 'dissolved salt in the filtrate');
    c.fillStyle = '#0c1418';
    c.fillRect(x + 24, 150, 272, 130);
    c.fillStyle = view.salt === null ? '#4d646e' : '#ffffff';
    c.font = `800 60px ${FONT}`;
    c.fillText(view.salt === null ? '– –' : view.salt, x + 160, 206, 256);
    c.font = `700 26px ${BODY}`;
    c.fillText('g/dm³', x + 160, 256);
    c.fillStyle = '#8aa3ad';
    c.font = `600 23px ${BODY}`;
    c.fillText(view.salt === null ? 'dip the probe in the filtrate' : `salty water in the jug: ${FILTER.salt} g/dm³`, x + 160, 330, 300);
    screen.changed();
  };
  draw(IDLE_METERS);

  const setLayer = (l: Layer, x: number, y: number, z: number, size = 1) => {
    loose.put(LAYERS.indexOf(l), x, y, z, 0, 0, 0, size, size, size);
    grips.layers[l].position.set(x, y + 0.09, z);
  };
  const setJug = (w: Water, x: number, y: number, z: number, tilt = 0) => {
    loose.put(JUG + (w === 'muddy' ? 0 : 1), x, y, z, 0, 0, tilt);
    grips.jugs[w].position.set(x, y + 0.12, z);
  };
  const setDropper = (x: number, y: number, z: number, tilt = 0) => {
    loose.put(DROPPER, x, y, z, 0, 0, tilt);
    grips.dropper.position.set(x, y + 0.06, z);
  };
  const setProbe = (x: number, y: number, z: number, tilt = 0) => {
    loose.put(PROBE, x, y, z, 0, 0, tilt);
    grips.probe.position.set(x, y + 0.1, z);
  };
  for (const l of LAYERS) setLayer(l, R.tubs[l], T + 0.012, R.z);
  setJug('muddy', R.jugs.muddy, T, R.z);
  setJug('salty', R.jugs.salty, T, R.z);
  setDropper(R.dropper, T + 0.1, R.z);
  setProbe(R.probe + 0.035, T + 0.07, R.z + 0.02);

  return {
    object,
    rig: {
      root: object,
      grips,
      setLayer,
      setJug,
      setDropper,
      setProbe,
      setLive(on) {
        if (on && !water) {
          water = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 20).translate(0, 0.5, 0), waterMat, WATER.count);
          water.frustumCulled = false;
          water.renderOrder = 2;
          for (let i = 0; i < WATER.count; i++) {
            water.setMatrixAt(i, hide);
            water.setColorAt(i, colour.set(0xffffff));
          }
          object.add(water);
        } else if (!on && water) {
          water.removeFromParent();
          water.geometry.dispose();
          water.dispose();
          water = null;
        }
      },
      setWater(i, on, x = 0, y = 0, z = 0, r = 0, h = 0, col = 0xffffff) {
        if (!water) return;
        if (!on || h <= 0.0005) water.setMatrixAt(i, hide);
        else {
          water.setMatrixAt(i, m.compose(v.set(x, y, z), q.identity(), s.set(r, h, r)));
          water.setColorAt(i, colour.set(col));
          if (water.instanceColor) water.instanceColor.needsUpdate = true;
        }
        water.instanceMatrix.needsUpdate = true;
      },
      draw,
    },
    shot: { position: [0, 1.6, 2.5], target: [0, 1.28, -0.62], fov: 40 },
    dispose() {
      ghosts.dispose();
      loose.dispose();
      glass.geometry.dispose();
      glassMat.dispose();
      partMat.dispose();
      if (water) {
        water.removeFromParent();
        water.geometry.dispose();
        water.dispose();
      }
      waterMat.dispose();
      screen.dispose();
    },
  };
}
