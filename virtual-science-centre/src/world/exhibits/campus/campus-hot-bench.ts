// The hot bench: two steel benches side by side in the sun, one under a dull black cover and one under a
// shiny white cover, two thermometers in a rack between them, and a hoop behind that carries a model Sun
// from morning in the east to evening in the west. Built around its own origin: the visitor stands on the
// +z side looking north, so east and the morning Sun are on the right.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BENCH } from '../../../stations/data/campus/campus-hot-bench';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface HotBenchRig {
  /** the exhibit's own frame (x to the visitor's right, y up, the visitor on +z); the simulation adds its helpers here */
  root: THREE.Object3D;
  /** what the student takes hold of: the model Sun, the two covers (black, white) and the two thermometers */
  sun: THREE.Object3D;
  covers: [THREE.Object3D, THREE.Object3D];
  grips: [THREE.Object3D, THREE.Object3D];
  /** the hoop the Sun slides on: its centre and radius, in the exhibit's frame */
  hoop: { centre: THREE.Vector3; radius: number };
  /** resting places in the exhibit's frame: a cover on each bench (left, right), a thermometer on each bench and in each rack slot */
  spots: { cover: [THREE.Vector3, THREE.Vector3]; bench: [THREE.Vector3, THREE.Vector3]; rack: [THREE.Vector3, THREE.Vector3] };
  /** where the liquid of a thermometer stands at the air temperature, above its foot, and how far it climbs for each °C, in metres */
  scale: { air: number; perDegree: number; x: number; z: number; width: number };
  /** how tall a thermometer stands, in metres */
  thermometerHeight: number;
  /** degrees along the hoop from the eastern horizon: 15 at 7 am, 90 at noon */
  setSun(angle: number): void;
  /** move a cover (0 black, 1 white) or a thermometer to a point in the exhibit's frame */
  setCover(which: 0 | 1, at: THREE.Vector3): void;
  setThermometer(which: 0 | 1, at: THREE.Vector3): void;
  setHighlight(on: boolean): void;
}

/** the benches: centre line, centres, size, and the top of the steel seat */
const BZ = -0.15;
const BENCH_X = [-0.85, 0.85];
const LENGTH = 1.4;
const DEPTH = 0.5;
const SEAT = 0.42;
const COVER = 0.045;
const TOP = SEAT + COVER;
/** the hoop stands just behind the benches, centred at the height of their tops */
const HOOP = { r: 1.7, y: TOP, z: BZ - 0.42 };
const RACK = 0.66;
const STEEL = 0x7f878c;
const DARK = 0x2c3035;
const POST = 0x3c6770;
/** the thermometer's scale: 20 °C to 80 °C on its board */
const T_LOW = 20;
const T_Y = 0.17;
const PER_DEGREE = 0.01;
const T_HEIGHT = 0.83;
/** the liquid: where it runs on the board, and how wide it is */
const TUBE_X = -0.022;
const TUBE_WIDTH = 0.024;
const scaleY = (t: number) => T_Y + (t - T_LOW) * PER_DEGREE;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

export function build(kit: ExhibitKit): Exhibit<HotBenchRig> {
  const object = new THREE.Group();

  /* ---- the two benches: a steel seat on two legs each ---- */
  for (const x of BENCH_X) {
    kit.steel.box(LENGTH, 0.05, DEPTH - 0.03, x, SEAT - 0.025, BZ, STEEL);
    for (const s of [-1, 1]) {
      kit.steel.box(0.05, SEAT - 0.05, 0.05, x + s * 0.55, (SEAT - 0.05) / 2, BZ - 0.19, STEEL);
      kit.steel.box(0.05, SEAT - 0.05, 0.05, x + s * 0.55, (SEAT - 0.05) / 2, BZ + 0.19, STEEL);
      kit.steel.box(0.05, 0.04, 0.43, x + s * 0.55, 0.14, BZ, STEEL);
    }
  }
  kit.colliders.push(boxCollider(0, 0.35, BZ, 3.2, 0.7, DEPTH + 0.1));

  /* ---- the rack between them, where the thermometers wait ---- */
  kit.steel.box(0.05, RACK, 0.05, 0, RACK / 2, BZ, DARK);
  kit.steel.box(0.42, 0.025, 0.17, 0, RACK + 0.0125, BZ, DARK);

  /* ---- the Sun's path: a hoop from the eastern horizon over the top to the west, an hour to every 15 degrees ---- */
  kit.paint.add(place(new THREE.TorusGeometry(HOOP.r, 0.026, 8, 64, Math.PI), 0, HOOP.y, HOOP.z), POST);
  for (const s of [-1, 1]) {
    kit.paint.cyl(0.034, 0.034, HOOP.y, s * HOOP.r, 0, HOOP.z, POST, 10);
    kit.paint.cyl(0.1, 0.1, 0.02, s * HOOP.r, 0, HOOP.z, DARK, 12);
    kit.colliders.push(boxCollider(s * HOOP.r, 0.5, HOOP.z, 0.2, 1.0, 0.2));
  }
  for (let hour: number = BENCH.firstHour; hour <= BENCH.lastHour; hour++) {
    const a = rad((hour - 6) * BENCH.degreesPerHour);
    const cx = Math.cos(a);
    const cy = Math.sin(a);
    // a collar on the hoop at every hour, and a tag that names it
    kit.steel.add(place(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 10), cx * HOOP.r, HOOP.y + cy * HOOP.r, HOOP.z, 0, 0, a), DARK);
    const text = hour === 12 ? '12 noon' : `${hour > 12 ? hour - 12 : hour} ${hour < 12 ? 'am' : 'pm'}`;
    const r = HOOP.r + (hour === 12 ? 0.27 : 0.34);
    const w = hour === 12 ? 0.5 : hour === 10 || hour === 11 ? 0.4 : 0.34;
    kit.paint.box(w + 0.03, 0.17, 0.016, cx * r, HOOP.y + cy * r, HOOP.z - 0.012, 0x17384a);
    kit.plates.add(
      w,
      0.14,
      [cx * r, HOOP.y + cy * r, HOOP.z],
      (c, pw, ph) => {
        c.fillStyle = '#17384a';
        c.fillRect(0, 0, pw, ph);
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `800 ${ph * 0.72}px ${BODY}`;
        c.fillText(text, pw / 2, ph * 0.54);
      },
      { px: 300 },
    );
  }

  /* ---- a small sign on the rack post: it says that this is a model ---- */
  kit.paint.box(0.4, 0.27, 0.016, 0, 0.33, BZ + 0.262, 0x17384a);
  kit.steel.box(0.04, 0.04, 0.26, 0, 0.33, BZ + 0.13, DARK);
  kit.plates.add(
    0.38,
    0.25,
    [0, 0.33, BZ + 0.272],
    (c, w, h) => {
      c.fillStyle = '#f6f3ea';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.24}px ${FONT}`;
      c.fillText('Sun and', w / 2, h * 0.2);
      c.fillText('surfaces', w / 2, h * 0.46);
      c.fillStyle = '#5b6577';
      c.font = `700 ${h * 0.17}px ${BODY}`;
      c.fillText('a model', w / 2, h * 0.8);
    },
    { px: 380 },
  );

  /* ---- what moves: the two covers, the two thermometers, the model Sun ---- */
  const coverGeometry = roundedBox(LENGTH - 0.02, COVER, DEPTH, 0.016, 2);
  // dull black scatters the light that reaches it; shiny white mirrors it
  const black = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.97, metalness: 0 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf7f6f1, roughness: 0.1, metalness: 0.08 });
  const covers = [new THREE.Mesh(coverGeometry, black), new THREE.Mesh(coverGeometry, white)] as [THREE.Mesh, THREE.Mesh];
  const coverSpots = BENCH_X.map((x) => new THREE.Vector3(x, SEAT + COVER / 2, BZ)) as [THREE.Vector3, THREE.Vector3];
  covers.forEach((c, i) => {
    // the steel seat underneath casts the bench's shadow; the cover only takes shadows
    c.receiveShadow = true;
    c.position.copy(coverSpots[i]);
    object.add(c);
  });

  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: number) => parts.push(tint(g.index ? g.toNonIndexed() : g, colour));
  add(place(roundedBox(0.22, 0.03, 0.13, 0.008, 1), 0, 0.015, 0), DARK);
  add(place(new THREE.BoxGeometry(0.18, T_HEIGHT - 0.03, 0.018), 0, 0.03 + (T_HEIGHT - 0.03) / 2, -0.024), 0xf4f1e8);
  add(place(new THREE.BoxGeometry(TUBE_WIDTH + 0.02, scaleY(82) - 0.1, 0.004), TUBE_X, (scaleY(82) + 0.1) / 2, -0.013), 0xcfd6da);
  add(place(new THREE.SphereGeometry(0.04, 12, 8), TUBE_X, 0.1, -0.004), 0xd8342b);
  // the liquid up to the air temperature is part of the thermometer; the simulation draws the rest
  add(place(new THREE.BoxGeometry(TUBE_WIDTH, scaleY(BENCH.air) - 0.1, 0.006), TUBE_X, (scaleY(BENCH.air) + 0.1) / 2, -0.008), 0xd8342b);
  for (let t = T_LOW; t <= 80; t += 10) {
    const long = t % 20 === 0;
    const w = long ? 0.055 : 0.035;
    add(place(new THREE.BoxGeometry(w, 0.007, 0.004), TUBE_X + TUBE_WIDTH / 2 + 0.016 + w / 2, scaleY(t), -0.013), DARK);
  }
  const thermoMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });
  const thermoGeometry = merge(parts);
  const thermometers = new THREE.InstancedMesh(thermoGeometry, thermoMaterial, 2);
  thermometers.frustumCulled = false;
  object.add(thermometers);
  const rackSpots = [-0.1, 0.1].map((x) => new THREE.Vector3(x, RACK + 0.025, BZ)) as [THREE.Vector3, THREE.Vector3];
  const benchSpots = BENCH_X.map((x) => new THREE.Vector3(x + Math.sign(x) * 0.36, TOP, BZ)) as [THREE.Vector3, THREE.Vector3];
  // an unseen box round each thermometer: where a press takes hold
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const gripGeometry = place(new THREE.BoxGeometry(0.2, T_HEIGHT + 0.02, 0.16), 0, (T_HEIGHT + 0.02) / 2, 0);
  const grips = [new THREE.Mesh(gripGeometry, unseen), new THREE.Mesh(gripGeometry, unseen)] as [THREE.Mesh, THREE.Mesh];
  object.add(...grips);

  const sunParts: THREE.BufferGeometry[] = [];
  sunParts.push(tint(new THREE.SphereGeometry(0.14, 20, 14).toNonIndexed(), 0xffd23a));
  // short rays round it, in the plane of the hoop
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    sunParts.push(tint(place(new THREE.ConeGeometry(0.024, 0.07, 6).toNonIndexed(), Math.cos(a) * 0.195, Math.sin(a) * 0.195, 0, 0, 0, a - Math.PI / 2), 0xffb81c));
  }
  const sunMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const sun = new THREE.Mesh(merge(sunParts), sunMaterial);
  object.add(sun);

  const m = new THREE.Matrix4();
  const rig: HotBenchRig = {
    root: object,
    sun,
    covers,
    grips,
    hoop: { centre: new THREE.Vector3(0, HOOP.y, HOOP.z), radius: HOOP.r },
    spots: { cover: coverSpots, bench: benchSpots, rack: rackSpots },
    scale: { air: scaleY(BENCH.air), perDegree: PER_DEGREE, x: TUBE_X, z: -0.008, width: TUBE_WIDTH },
    thermometerHeight: T_HEIGHT,
    setSun(angle) {
      const a = rad(angle);
      sun.position.set(Math.cos(a) * HOOP.r, HOOP.y + Math.sin(a) * HOOP.r, HOOP.z);
    },
    setCover(which, at) {
      covers[which].position.copy(at);
    },
    setThermometer(which, at) {
      thermometers.setMatrixAt(which, m.makeTranslation(at.x, at.y, at.z));
      thermometers.instanceMatrix.needsUpdate = true;
      grips[which].position.copy(at);
    },
    setHighlight(on) {
      thermoMaterial.emissive.setHex(on ? 0x1c1400 : 0x000000);
    },
  };
  rig.setSun((BENCH.firstHour - 6) * BENCH.degreesPerHour);
  rig.setThermometer(0, rackSpots[0]);
  rig.setThermometer(1, rackSpots[1]);

  return {
    object,
    rig,
    shot: { position: [0, 2.6, 6.7], target: [0, 1.33, BZ], fov: 40 },
    dispose() {
      coverGeometry.dispose();
      black.dispose();
      white.dispose();
      thermoGeometry.dispose();
      thermoMaterial.dispose();
      gripGeometry.dispose();
      unseen.dispose();
      sun.geometry.dispose();
      sunMaterial.dispose();
    },
  };
}
