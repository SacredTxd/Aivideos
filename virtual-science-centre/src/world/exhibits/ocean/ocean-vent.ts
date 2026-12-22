// The convection tank, on a bench at the south half of the submarine's bow window: a glass tank of water with
// a model vent (a heater under a slab of rock) at one end, a heater dial, a dish of dye crystals and a screen
// that gives the particle view of the hot and the cold water. The real vent field lies ahead of this window
// at 2000 m. The simulation adds the dye and the arrows of the convection current.
// Built around its own origin: the visitor stands on the +z side and looks towards -z, out through the window.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { VENT } from '../../../stations/data/ocean/ocean-vent';
import { densityAt, lessDense, volumeOf } from '../../../stations/sims/ocean/ocean-vent.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface VentRig {
  /** the heater dial: the part to take hold of */
  knob: THREE.Object3D;
  /** the middle of the dial, its axis (towards the visitor) and the direction of angle zero, in world space */
  knobAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** radians between one setting of the dial and the next */
  knobStep: number;
  /** where the dial points: 0 is off, 1 the first setting, and so on; it may lie between two */
  setKnob(setting: number): void;
  /** the crystal on the dish: the part to take hold of */
  crystal: THREE.Object3D;
  /** the upright plane the crystal is carried in: a point on it and its normal, in world space */
  carryPlane(point: THREE.Vector3, normal: THREE.Vector3): void;
  /** hold the crystal at a point in world space; null puts it back on the dish */
  carry(at: THREE.Vector3 | null): void;
  /** where a point in world space is over the tank: metres from the vent's end, or null if it is not over the tank */
  overTank(at: THREE.Vector3): number | null;
  /** the crystal lying on the floor of the tank, so many metres from the vent's end; null takes it away */
  setSunk(x: number | null): void;
  /**
   * The water's own space: x in metres from the vent's end, y up from the floor of the tank, z across it
   * (0 in the middle, `tankDepth` from back to front). The simulation adds the dye and the arrows to it.
   */
  water: THREE.Object3D;
  tankDepth: number;
  /** how hot the model vent glows, from 0 to 1 */
  setGlow(level: number): void;
  /** draw the particle view: `hot` is the temperature of the water above the vent in °C, `t` the time in seconds */
  draw(hot: number, t: number): void;
  /** places for name tags: above the vent's end of the tank, above the cold end, and at the real vent outside */
  tags: { hot: THREE.Object3D; cold: THREE.Object3D; real: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
const DYE = 0x8a2bd6;
/** the bench top */
const TOP = 0.78;
/** the bow wall, measured from the exhibit's origin */
const WALL = -1.1;
const BENCH = { x: -0.275, w: 3.05 };
const W = VENT.width;
const H = VENT.height;
/** the tank: its vent end, the floor of the water, the middle of its depth, and its depth from back to front */
const TANK = { x: -1.1, floor: TOP + 0.05, z: -0.79, d: 0.24 };
/** the heater's control box and its dial */
const BOX = { x: -1.52, face: -0.62 };
const DIAL = { y: TOP + 0.34, r: 0.075 };
const DISH = { x: -0.42, z: -0.56 };
const SCREEN = { x: 0.74, y: TOP + 0.4, z: -0.8, w: 0.86, h: 0.672, ry: -0.3 };
const SETTINGS = (VENT.hottest - VENT.cold) / VENT.step;
/** the dial turns this far from one setting to the next */
const KNOB_STEP = Math.PI / 4;
/** the angle of the dial's pointer at a setting: anticlockwise from straight up, seen from the front */
const knobAngle = (setting: number): number => (SETTINGS / 2 - setting) * KNOB_STEP;

export function build(kit: ExhibitKit): Exhibit<VentRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the tank's base with the model vent, the control box, the dish, the screen's case ---- */
  kit.paint.box(BENCH.w, TOP - 0.06, 0.6, BENCH.x, (TOP - 0.06) / 2, -0.78, NAVY);
  kit.steel.box(BENCH.w + 0.06, 0.06, 0.66, BENCH.x, TOP - 0.03, -0.78, DARK);
  kit.paint.box(BENCH.w, 0.1, 0.05, BENCH.x, TOP + 0.05, WALL + 0.045, DARK);
  kit.colliders.push(boxCollider(BENCH.x, 0.75, -0.78, BENCH.w + 0.06, 1.5, 0.68));
  // the tank's base: a slab of dark rock over the heater at the vent's end, plain for the rest
  const ROCK = 0.3;
  kit.stone.box(ROCK, 0.05, TANK.d + 0.04, TANK.x + ROCK / 2, TOP + 0.025, TANK.z, 0x4a3b36);
  kit.paint.box(W - ROCK + 0.03, 0.05, TANK.d + 0.04, TANK.x + ROCK + (W - ROCK + 0.03) / 2, TOP + 0.025, TANK.z, 0x2a323d);
  // the model vent: a small chimney on the rock
  kit.stone.cyl(0.016, 0.042, 0.1, TANK.x + 0.1, TANK.floor, TANK.z, 0x2c2624, 10);
  // steel posts at the tank's four corners, and a rim
  const rimY = TANK.floor + H + 0.07;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) kit.steel.box(0.018, rimY - TOP, 0.018, TANK.x + W / 2 + sx * (W / 2 + 0.012), (rimY + TOP) / 2, TANK.z + sz * (TANK.d / 2 + 0.006), STEEL);
  }
  // the heater's control box, and its cable to the tank
  kit.paint.box(0.44, 0.62, 0.3, BOX.x, TOP + 0.31, BOX.face - 0.15, NAVY);
  kit.steel.beam([BOX.x + 0.22, TOP + 0.03, -0.78], [TANK.x, TOP + 0.03, -0.78], 0.016, DARK);
  kit.steel.add(place(new THREE.CylinderGeometry(DIAL.r + 0.02, DIAL.r + 0.028, 0.016, 24), BOX.x, DIAL.y, BOX.face + 0.008, Math.PI / 2), STEEL);
  // the dish of dye crystals
  kit.steel.cyl(0.075, 0.055, 0.022, DISH.x, TOP, DISH.z, 0xdfe5ea, 18);
  for (const [dx, dz, s] of [[-0.03, 0.01, 0.014], [0.028, -0.02, 0.012], [0.012, 0.03, 0.011], [-0.012, -0.03, 0.013]] as const) {
    kit.paint.add(place(new THREE.OctahedronGeometry(s), DISH.x + dx, TOP + 0.03, DISH.z + dz, 0.4, dx * 20, 0.3), DYE);
  }
  // the particle screen: on a foot at the right of the tank, turned a little towards the visitor
  kit.steel.box(0.34, 0.06, 0.16, SCREEN.x, TOP + 0.03, SCREEN.z - 0.02, STEEL);
  kit.paint.add(place(new THREE.BoxGeometry(SCREEN.w + 0.06, SCREEN.h + 0.06, 0.05), SCREEN.x, SCREEN.y, SCREEN.z - 0.03, 0, SCREEN.ry), DARK);

  /* ---- printed plates ---- */
  const words = (lines: string[], colour = '#ffffff', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${weight} ${(h / lines.length) * 0.72}px ${FONT}`;
    lines.forEach((t, i) => c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h));
  };
  kit.plates.add(0.36, 0.08, [BOX.x, TOP + 0.56, BOX.face + 0.002], words(['HEATER']));
  // the dial's scale: OFF, then the temperature the water above the vent is held at
  kit.plates.add(0.4, 0.34, [BOX.x, DIAL.y, BOX.face + 0.002], (c, w, h) => {
    const u = w / 0.4;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let k = 0; k <= SETTINGS; k++) {
      const a = knobAngle(k);
      const x = w / 2 - Math.sin(a) * 0.118 * u;
      const y = h / 2 - Math.cos(a) * 0.118 * u;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(x, y, 0.007 * u, 0, Math.PI * 2);
      c.fill();
      c.font = `700 ${0.03 * u}px ${BODY}`;
      c.fillStyle = k === 0 ? '#bcd9f5' : '#ffffff';
      c.fillText(k === 0 ? 'OFF' : String(VENT.cold + k * VENT.step), w / 2 - Math.sin(a) * 0.163 * u, h / 2 - Math.cos(a) * 0.15 * u);
    }
    c.fillStyle = '#bcd9f5';
    c.font = `700 ${0.03 * u}px ${BODY}`;
    c.fillText('°C', w / 2, h - 0.022 * u);
  });
  kit.plates.add(0.56, 0.1, [DISH.x, TOP - 0.12, -0.478], words(['DYE CRYSTALS', 'drag one into the tank'], '#ffffff', 700));
  kit.plates.add(0.5, 0.052, [TANK.x + 0.12, TOP - 0.096, -0.478], words(['model vent: hot rock'], '#bcd9f5', 700));
  kit.plates.add(1.7, 0.3, [BENCH.x + 0.3, 0.36, -0.478], (c, w, h) => {
    c.fillStyle = '#0e2b52';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText('Hydrothermal vent', w / 2, h * 0.34);
    c.font = `600 ${h * 0.2}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    c.fillText('Heat the model vent and follow the dye round the tank', w / 2, h * 0.75);
  });

  /* ---- the tank's glass and the water in it: one clear mesh ---- */
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xa9d9ee, transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const glassGeo = merge([
    place(new THREE.BoxGeometry(W + 0.024, rimY - TOP - 0.05, TANK.d + 0.012), TANK.x + W / 2, (rimY + TOP + 0.05) / 2, TANK.z),
    place(new THREE.BoxGeometry(W, H, TANK.d - 0.01), TANK.x + W / 2, TANK.floor + H / 2, TANK.z),
  ]);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 2;
  object.add(glass);

  /* ---- the water's own space, for the dye and the arrows ---- */
  const water = new THREE.Object3D();
  water.position.set(TANK.x, TANK.floor, TANK.z);
  object.add(water);

  /* ---- the glow of the heater under the rock: not drawn while the heater is off ---- */
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const glow = new THREE.Mesh(new THREE.BoxGeometry(ROCK - 0.02, 0.03, TANK.d + 0.05), glowMat);
  glow.position.set(TANK.x + ROCK / 2, TOP + 0.02, TANK.z);
  glow.visible = false;
  object.add(glow);

  /* ---- the heater dial ---- */
  const knobMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35, emissive: 0x000000 });
  const knobGeo = merge([
    tint(place(new THREE.CylinderGeometry(DIAL.r - 0.008, DIAL.r, 0.05, 28), 0, 0, 0.025, Math.PI / 2), 0xe0662a),
    tint(place(new THREE.BoxGeometry(0.018, DIAL.r * 0.95, 0.012), 0, DIAL.r * 0.5, 0.054), 0xffffff),
  ]);
  const knob = new THREE.Mesh(knobGeo, knobMat);
  knob.position.set(BOX.x, DIAL.y, BOX.face + 0.016);
  knob.rotation.z = knobAngle(0);
  object.add(knob);

  /* ---- the crystal to carry, and the one lying in the tank (not drawn until one is dropped) ---- */
  const crystalMat = new THREE.MeshStandardMaterial({ color: DYE, roughness: 0.3, metalness: 0.1, emissive: 0x2a0a44, emissiveIntensity: 0.6 });
  const crystalGeo = new THREE.OctahedronGeometry(0.03);
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  const REST = new THREE.Vector3(DISH.x, TOP + 0.05, DISH.z);
  crystal.position.copy(REST);
  crystal.rotation.set(0.4, 0.6, 0.2);
  object.add(crystal);
  const sunk = new THREE.Mesh(crystalGeo, crystalMat);
  sunk.rotation.set(0.9, 0.2, 0.5);
  sunk.visible = false;
  object.add(sunk);

  /* ---- the particle screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 400;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 4;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  screen.rotation.y = SCREEN.ry;
  object.add(screen);
  /**
   * One box of water, much enlarged. The particles are drawn the same size at every temperature; hotter, they
   * jiggle faster and stand a little further apart, so fewer fit in the box. The spacing is drawn six times
   * more spread than life, or the change (under 3%) could not be seen. This is a liquid: the particles are
   * close together but in no regular arrangement, and they slide slowly past one another (a solid's would
   * sit in a regular pattern and only vibrate about fixed places).
   */
  const SIDE = 180;
  const particles = (x0: number, y0: number, temperature: number, t: number, colour: string) => {
    g.fillStyle = '#101f2e';
    g.fillRect(x0, y0, SIDE, SIDE);
    g.save();
    g.beginPath();
    g.rect(x0, y0, SIDE, SIDE);
    g.clip();
    const warm = (temperature - VENT.cold) / (VENT.hottest - VENT.cold);
    const gap = (SIDE / 6) * (1 + 6 * lessDense(temperature));
    const swing = 2 + 6 * warm;
    const rate = 5 + 9 * warm;
    g.fillStyle = colour;
    for (let i = -2; i < 9; i++) {
      for (let j = -2; j < 9; j++) {
        const phase = i * 12.9898 + j * 78.233;
        // an irregular place for each particle, and a slow drift in which neighbouring rows and columns slide past each other
        const ox = (((Math.sin(phase * 3.1) * 43758.5453) % 1) + 1) % 1 - 0.5;
        const oy = (((Math.sin(phase * 5.7) * 24634.6345) % 1) + 1) % 1 - 0.5;
        const drift = 0.25 + 0.2 * warm;
        const sx = Math.sin(t * drift + j * 0.9) * 0.45 + ox * 0.36;
        const sy = Math.sin(t * drift * 0.8 + i * 0.9 + 1.3) * 0.3 + oy * 0.36;
        const x = x0 + SIDE / 2 + (i - 2.5 + (j % 2 ? 0.25 : -0.25) + sx) * gap + Math.sin(t * rate + phase) * swing;
        const y = y0 + SIDE / 2 + (j - 2.5 + sy) * gap + Math.cos(t * rate * 0.83 + phase * 1.7) * swing;
        g.beginPath();
        g.arc(x, y, 11, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
    g.strokeStyle = '#3d5a75';
    g.lineWidth = 3;
    g.strokeRect(x0, y0, SIDE, SIDE);
  };
  const draw = (hot: number, t: number) => {
    const w = canvas.width;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, canvas.height);
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    const column = (cx: number, name: string, temperature: number, colour: string) => {
      g.fillStyle = '#9fc3dc';
      g.font = `700 21px ${BODY}`;
      g.fillText(name, cx, 18);
      g.fillStyle = colour;
      g.font = `800 30px ${FONT}`;
      g.fillText(`${Math.round(temperature)} °C`, cx, 50);
      particles(cx - SIDE / 2, 72, temperature, t, colour);
      g.fillStyle = '#ffffff';
      g.font = `800 26px ${FONT}`;
      g.fillText(`${Math.round(densityAt(temperature))} kg/m³`, cx, 276);
      g.fillStyle = '#9fc3dc';
      g.font = `600 20px ${BODY}`;
      g.fillText(`1 kg fills ${Math.round(volumeOf(1, temperature))} cm³`, cx, 304);
    };
    const heat = (hot - VENT.cold) / (VENT.hottest - VENT.cold);
    // from the blue of the cold water to orange as the water above the vent warms
    const mix = (a: number, b: number) => Math.round(a + (b - a) * Math.min(1, Math.max(0, heat)));
    column(128, 'Above the vent', hot, `rgb(${mix(110, 255)},${mix(190, 150)},${mix(245, 70)})`);
    column(384, 'At the cold end', VENT.cold, 'rgb(110,190,245)');
    g.fillStyle = '#d5e4f0';
    g.font = `600 20px ${BODY}`;
    g.fillText('Heated, the particles move faster and a little', w / 2, 342);
    g.fillText('further apart. They do not get bigger.', w / 2, 368);
    g.fillStyle = '#6f8aa3';
    g.font = `600 15px ${BODY}`;
    g.fillText('A liquid: the particles slide past one another. Gaps drawn wider than life.', w / 2, 390);
    screenMap.needsUpdate = true;
  };
  draw(VENT.cold, 0);

  /* ---- places for the name tags ---- */
  const mark = (x: number, y: number, z: number): THREE.Object3D => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const tags = {
    hot: mark(TANK.x + 0.14, rimY + 0.02, TANK.z),
    cold: mark(TANK.x + W - 0.16, rimY + 0.02, TANK.z),
    // the tallest chimney of the vent field, ahead of this half of the window when the submarine is at 2000 m
    real: mark(-1.1, 2.0, -8.3),
  };

  const rig: VentRig = {
    knob,
    knobAxis(centre, axis, zero) {
      object.updateWorldMatrix(true, true);
      knob.getWorldPosition(centre);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(0, 1, 0).transformDirection(object.matrixWorld);
    },
    knobStep: KNOB_STEP,
    setKnob(setting) {
      knob.rotation.z = knobAngle(THREE.MathUtils.clamp(setting, 0, SETTINGS));
    },
    crystal,
    carryPlane(point, normal) {
      object.updateWorldMatrix(true, false);
      point.copy(REST).applyMatrix4(object.matrixWorld);
      normal.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    carry(at) {
      if (!at) {
        crystal.position.copy(REST);
        return;
      }
      object.updateWorldMatrix(true, false);
      object.worldToLocal(crystal.position.copy(at));
      // it cannot be pushed through the bench, and stays within reach
      crystal.position.y = THREE.MathUtils.clamp(crystal.position.y, TOP + 0.04, rimY + 0.5);
      crystal.position.x = THREE.MathUtils.clamp(crystal.position.x, BENCH.x - BENCH.w / 2, BENCH.x + BENCH.w / 2);
      crystal.position.z = REST.z;
    },
    overTank(at) {
      object.updateWorldMatrix(true, false);
      const p = object.worldToLocal(at.clone());
      const x = p.x - TANK.x;
      return x >= 0 && x <= W && p.y > TANK.floor ? x : null;
    },
    setSunk(x) {
      sunk.visible = x !== null;
      if (x !== null) sunk.position.set(TANK.x + x, TANK.floor + 0.022, TANK.z);
    },
    water,
    tankDepth: TANK.d,
    setGlow(level) {
      const v = THREE.MathUtils.clamp(level, 0, 1);
      glow.visible = v > 0.01;
      glowMat.opacity = 0.2 + 0.7 * v;
    },
    draw,
    tags,
    setHighlight(on) {
      knobMat.emissive.setHex(on ? 0x331405 : 0x000000);
      crystalMat.emissiveIntensity = on ? 1.1 : 0.6;
    },
  };

  return {
    object,
    rig,
    shot: { position: [-0.3, 1.72, 1.7], target: [-0.3, 1.37, -0.8], fov: 56 },
    dispose() {
      glassGeo.dispose();
      glassMat.dispose();
      glow.geometry.dispose();
      glowMat.dispose();
      knobGeo.dispose();
      knobMat.dispose();
      crystalGeo.dispose();
      crystalMat.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
