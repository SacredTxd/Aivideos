// Seagrass and plankton: a hand winch on the pier's south bay with a davit over the water. Turning the handle
// lowers a cage with a pot of seagrass into the sea. Under water the cage cannot be seen from the pier, so a
// wide screen shows the picture from the cage's camera (the seagrass and its bubbles of oxygen), how deep the
// cage is, and a graph of the bubbles counted against the light intensity, built one count at a time.
// Built around its own origin: the visitor stands on the +z side and the sea is behind the exhibit, at -z.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { SEAGRASS } from '../../../stations/data/ocean/ocean-seagrass';
import { lightRGB } from '../../../stations/sims/ocean/ocean-fading-light.model';
import { lightAt, percent, rateFor, type Reading } from '../../../stations/sims/ocean/ocean-seagrass.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { DECK, SEA } from '../../ocean/layout';
import { fitText } from '../../../core/lettering';

/** What the screen shows. */
export interface SeagrassView {
  /** depth of the cage, in metres */
  depth: number;
  /** seconds of the present count so far, or -1 */
  counting: number;
  /** bubbles in the present count so far */
  counted: number;
  readings: readonly Reading[];
  solved: boolean;
}

export interface SeagrassRig {
  /** the winch handle: the part to take hold of */
  handle: THREE.Object3D;
  /** the middle of the handle's circle, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** turn the handle and the drum; radians, anticlockwise seen from the front */
  setCrank(angle: number): void;
  /** the count button: tap it */
  button: THREE.Object3D;
  /** push the button in for a moment */
  press(): void;
  /** put the cage at a depth; once it is under the water it cannot be seen from the pier */
  setCage(depth: number): void;
  /** one bubble of oxygen leaves the seagrass, in the camera's picture */
  bubble(): void;
  /** redraw the screen; `dt` is the time since the last drawing, for the bubbles and the swaying leaves */
  draw(view: SeagrassView, dt: number): void;
  /** places for name tags */
  tags: { winch: THREE.Object3D; button: THREE.Object3D; screen: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
const YELLOW = 0xf0b323;
const CABLE = 0x30363d;
const SCREEN = { x: -0.45, y: 2.3, z: -0.5, w: 3.0, h: 1.25 };
/** the winch's axle */
const AXLE = { x: 1.9, y: 1.75 };
const CRANK = 0.22;
const BUTTON = { x: 1.3, y: 1.5, z: -0.16 };
/** where the cable goes into the sea, and the sea's surface, measured from the exhibit's origin on the pier */
const DROP = { x: 1.9, z: -2.7 };
const WATER = SEA - DECK;
/** the parts of the screen, in pixels: the depth strip, the camera's picture and the graph */
const STRIP = { x: 14, w: 120 };
const CAM = { x: 150, y: 14, w: 410, h: 472 };
const PLOT = { x: 672, y: 44, w: 496, h: 350, top: 36 };
const LEAVES = 7;

export function build(kit: ExhibitKit): Exhibit<SeagrassRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the screen's board, the button's post, the winch's frame, the davit and the cable ---- */
  for (const x of [SCREEN.x - 1.2, SCREEN.x + 1.2]) kit.steel.cyl(0.04, 0.045, SCREEN.y - 0.4, x, 0, SCREEN.z - 0.07, STEEL, 10);
  kit.paint.add(place(new THREE.BoxGeometry(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.06), SCREEN.x, SCREEN.y, SCREEN.z - 0.035), DARK);
  kit.paint.box(SCREEN.w, 0.3, 0.05, SCREEN.x, SCREEN.y - 0.86, SCREEN.z - 0.04, 0x0e2b52);
  kit.paint.box(0.26, BUTTON.y - 0.04, 0.26, BUTTON.x, (BUTTON.y - 0.04) / 2, BUTTON.z, NAVY);
  kit.steel.cyl(0.1, 0.11, 0.04, BUTTON.x, BUTTON.y - 0.04, BUTTON.z, STEEL, 20);
  kit.paint.box(0.66, 1.4, 0.66, AXLE.x, 0.7, -0.62, NAVY);
  kit.steel.box(0.72, 0.04, 0.72, AXLE.x, 1.42, -0.62, DARK);
  for (const z of [-0.38, -0.86]) kit.paint.box(0.5, 0.64, 0.05, AXLE.x, 1.44 + 0.32, z, YELLOW);
  // the davit: a mast behind the winch and a jib out over the water
  const MAST = { x: AXLE.x + 0.42, z: -0.98, top: 3.1 };
  const TIP: [number, number, number] = [DROP.x, 3.16, DROP.z];
  kit.steel.cyl(0.05, 0.06, MAST.top, MAST.x, 0, MAST.z, YELLOW, 12);
  kit.steel.beam([MAST.x, MAST.top - 0.05, MAST.z], TIP, 0.075, YELLOW);
  kit.steel.beam([MAST.x, 2.1, MAST.z], [AXLE.x + 0.2, 3.11, -1.95], 0.04, YELLOW);
  for (const [x, y, z] of [[MAST.x, MAST.top + 0.07, MAST.z], [TIP[0], TIP[1] + 0.09, TIP[2]]] as const) kit.steel.add(place(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), x, y, z, 0, 0, Math.PI / 2), DARK);
  kit.steel.beam([AXLE.x + 0.12, AXLE.y + 0.1, -0.62], [MAST.x, MAST.top + 0.16, MAST.z], 0.012, CABLE);
  kit.steel.beam([MAST.x, MAST.top + 0.16, MAST.z], [TIP[0], TIP[1] + 0.18, TIP[2]], 0.012, CABLE);
  kit.steel.beam([TIP[0], TIP[1] + 0.1, TIP[2] - 0.09], [DROP.x, WATER - 0.2, DROP.z - 0.09], 0.012, CABLE);
  kit.colliders.push(boxCollider(0.15, 0.9, -0.55, 4.4, 1.8, 0.85));

  /* ---- printed plates ---- */
  const words = (lines: string[], colour = '#ffffff', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${weight} ${(h / lines.length) * 0.74}px ${FONT}`;
    lines.forEach((t, i) => fitText(c, t, w / 2, ((i + 0.55) / lines.length) * h, w * 0.96));
  };
  kit.plates.add(0.6, 0.2, [AXLE.x, 1.22, -0.287], words(['Clockwise lowers', 'the cage'], '#ffffff', 700));
  kit.plates.add(0.24, 0.1, [BUTTON.x, BUTTON.y - 0.2, BUTTON.z + 0.132], words(['COUNT']));
  kit.plates.add(SCREEN.w - 0.04, 0.27, [SCREEN.x, SCREEN.y - 0.86, SCREEN.z - 0.013], (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText('Seagrass and plankton', w / 2, h * 0.32);
    c.font = `600 ${h * 0.24}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    c.fillText('Lower the cage of seagrass and count its bubbles of oxygen', w / 2, h * 0.76);
  });

  /* ---- the drum, its axle and the crank, one mesh that turns ---- */
  const rotorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.5, emissive: 0x000000 });
  const across = (g: THREE.BufferGeometry, z: number) => place(g, 0, 0, z, Math.PI / 2);
  const rotorGeo = merge([
    tint(across(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10), -0.57), STEEL),
    tint(across(new THREE.CylinderGeometry(0.14, 0.14, 0.38, 20), -0.62), 0x3a4048),
    tint(across(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24), -0.82), 0x59616b),
    tint(across(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24), -0.42), 0x59616b),
    tint(place(new THREE.BoxGeometry(0.06, CRANK + 0.08, 0.03), 0, CRANK / 2, -0.33), DARK),
    tint(across(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), -0.33), DARK),
    tint(across(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 14), -0.22).translate(0, CRANK, 0), 0xf2c21c),
  ]);
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.position.set(AXLE.x, AXLE.y, 0);
  rotor.castShadow = true;
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  handle.position.set(0, CRANK, -0.22);
  rotor.add(handle);
  const axle = new THREE.Object3D();
  axle.position.set(AXLE.x, AXLE.y, -0.22);
  object.add(rotor, axle);

  /* ---- the count button ---- */
  const buttonGeo = new THREE.CylinderGeometry(0.075, 0.082, 0.06, 22);
  const buttonMat = new THREE.MeshStandardMaterial({ color: 0xe8862a, roughness: 0.4, metalness: 0.1 });
  const button = new THREE.Mesh(buttonGeo, buttonMat);
  button.position.set(BUTTON.x, BUTTON.y + 0.03, BUTTON.z);
  object.add(button);
  let pressed = 0;

  /* ---- the cage with its pot of seagrass: the origin is the cage's top ---- */
  const cageMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 });
  const cageParts: THREE.BufferGeometry[] = [
    tint(place(new THREE.TorusGeometry(0.21, 0.014, 6, 20), 0, 0, 0, Math.PI / 2), STEEL),
    tint(place(new THREE.TorusGeometry(0.21, 0.014, 6, 20), 0, -0.22, 0, Math.PI / 2), STEEL),
    tint(place(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 20), 0, -0.45, 0), STEEL),
    tint(place(new THREE.CylinderGeometry(0.11, 0.09, 0.12, 14), 0, -0.38, 0), 0xb5653a),
    tint(place(new THREE.TorusGeometry(0.05, 0.012, 6, 12), 0, 0.07, 0), STEEL),
  ];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    cageParts.push(tint(place(new THREE.CylinderGeometry(0.01, 0.01, 0.45, 6), Math.cos(a) * 0.21, -0.225, Math.sin(a) * 0.21), STEEL));
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    cageParts.push(tint(place(new THREE.BoxGeometry(0.028, 0.26, 0.006), Math.cos(a) * 0.04, -0.2, Math.sin(a) * 0.04, Math.sin(a) * 0.25, a, Math.cos(a) * 0.25), 0x3fa35a));
  }
  const cageGeo = merge(cageParts);
  const cage = new THREE.Mesh(cageGeo, cageMat);
  cage.castShadow = true;
  object.add(cage);
  const setCage = (depth: number) => {
    // at 0 m the cage's top ring just shows above the water; a little deeper it is out of sight
    cage.position.set(DROP.x, WATER + 0.1 - Math.min(Math.max(depth, 0), 1.6), DROP.z - 0.09);
  };
  setCage(0);

  /* ---- name tags ---- */
  const winchTag = new THREE.Object3D();
  winchTag.position.set(AXLE.x, AXLE.y + 0.42, -0.4);
  const buttonTag = new THREE.Object3D();
  buttonTag.position.set(BUTTON.x, BUTTON.y + 0.16, BUTTON.z);
  const screenTag = new THREE.Object3D();
  screenTag.position.set(SCREEN.x - 0.8, SCREEN.y + SCREEN.h / 2 + 0.02, SCREEN.z);
  object.add(winchTag, buttonTag, screenTag);

  /* ---- the screen: read from a few metres away, so everything on it is large ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 500;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  object.add(screen);
  /** the colour of the sea at a depth, from the light that is left there */
  const sea = (depth: number, k = 1): string => {
    const [r, gr, b] = lightRGB(depth);
    return `rgb(${Math.round((8 + r * 70) * k)},${Math.round((16 + gr * 150) * k)},${Math.round((30 + b * 200) * k)})`;
  };
  let seed = 23;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const leaves = Array.from({ length: LEAVES }, (_, i) => ({ lean: (i - (LEAVES - 1) / 2) * 34 + (rnd() - 0.5) * 14, tall: 250 + rnd() * 110, phase: rnd() * 6.3 }));
  const tips = leaves.map(() => ({ x: 0, y: 0 }));
  const drops: { x: number; y: number; r: number; phase: number }[] = [];
  let sway = 0;
  const bubble = () => {
    const tip = tips[Math.floor(rnd() * LEAVES)];
    if (drops.length < 60) drops.push({ x: tip.x + (rnd() - 0.5) * 16, y: tip.y, r: 7 + rnd() * 4, phase: rnd() * 6.3 });
  };
  const draw = (v: SeagrassView, dt: number) => {
    const w = canvas.width;
    const h = canvas.height;
    const light = lightAt(v.depth);
    sway += dt;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    /* the depth strip: the sea from 0 to 100 m, with the cage on its cable */
    const top = 14;
    const tall = h - 28;
    for (let i = 0; i < 40; i++) {
      g.fillStyle = sea(((i + 0.5) / 40) * SEAGRASS.cable);
      g.fillRect(STRIP.x, top + (i / 40) * tall, STRIP.w, tall / 40 + 1);
    }
    const cy = top + (Math.min(v.depth, SEAGRASS.cable) / SEAGRASS.cable) * (tall - 16) + 8;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(STRIP.x + 40, top);
    g.lineTo(STRIP.x + 40, cy);
    g.stroke();
    g.fillStyle = '#ffd76a';
    g.fillRect(STRIP.x + 26, cy - 9, 28, 18);
    g.fillStyle = '#ffffff';
    g.textAlign = 'right';
    g.font = `800 24px ${FONT}`;
    g.fillText('0 m', STRIP.x + STRIP.w - 6, top + 16);
    g.fillText('50', STRIP.x + STRIP.w - 6, top + tall / 2);
    g.fillText('100', STRIP.x + STRIP.w - 6, top + tall - 16);
    /* the camera's picture: the seagrass in its cage, lit by what light is left */
    g.save();
    g.beginPath();
    g.rect(CAM.x, CAM.y, CAM.w, CAM.h);
    g.clip();
    const water = g.createLinearGradient(0, CAM.y, 0, CAM.y + CAM.h);
    water.addColorStop(0, sea(v.depth));
    water.addColorStop(1, sea(v.depth, 0.55));
    g.fillStyle = water;
    g.fillRect(CAM.x, CAM.y, CAM.w, CAM.h);
    const bright = 0.25 + 0.75 * Math.sqrt(light);
    const mid = CAM.x + CAM.w / 2;
    const floor = CAM.y + CAM.h - 54;
    g.lineCap = 'round';
    leaves.forEach((leaf, i) => {
      const bend = Math.sin(sway * 1.3 + leaf.phase) * 16;
      const tx = mid + leaf.lean + bend;
      const ty = floor - leaf.tall;
      tips[i].x = tx;
      tips[i].y = ty;
      g.strokeStyle = `rgb(${Math.round(50 * bright)},${Math.round((150 + (i % 3) * 22) * bright)},${Math.round(78 * bright)})`;
      g.lineWidth = 15;
      g.beginPath();
      g.moveTo(mid + leaf.lean * 0.25, floor);
      g.quadraticCurveTo(mid + leaf.lean * 0.5 - bend * 0.4, floor - leaf.tall * 0.55, tx, ty);
      g.stroke();
    });
    // the pot, and the bars of the cage
    g.fillStyle = `rgb(${Math.round(170 * bright)},${Math.round(98 * bright)},${Math.round(58 * bright)})`;
    g.fillRect(mid - 70, floor - 6, 140, 60);
    g.strokeStyle = `rgba(200,210,220,${0.25 + 0.35 * bright})`;
    g.lineWidth = 5;
    for (const x of [CAM.x + 24, CAM.x + CAM.w - 24]) {
      g.beginPath();
      g.moveTo(x, CAM.y);
      g.lineTo(x, CAM.y + CAM.h);
      g.stroke();
    }
    // the bubbles of oxygen rise out of the picture
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.y -= 250 * dt;
      d.phase += dt * 7;
      if (d.y < CAM.y - 12) {
        drops.splice(i, 1);
        continue;
      }
      g.fillStyle = `rgba(255,255,255,${0.55 + 0.4 * bright})`;
      g.beginPath();
      g.arc(d.x + Math.sin(d.phase) * 5, d.y, d.r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    // what the cage's light meter reads, and the count
    g.fillStyle = 'rgba(5,12,20,0.62)';
    g.fillRect(CAM.x, CAM.y + CAM.h - 58, CAM.w, 58);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = `800 34px ${FONT}`;
    g.fillText(`${v.depth.toFixed(1)} m   light ${percent(light)}`, mid, CAM.y + CAM.h - 28);
    if (v.counting >= 0) {
      g.fillStyle = 'rgba(5,12,20,0.7)';
      g.fillRect(CAM.x, CAM.y, CAM.w, 84);
      g.fillStyle = '#ffd76a';
      g.font = `800 44px ${FONT}`;
      g.fillText(`COUNT  ${v.counted}`, mid, CAM.y + 36);
      g.fillStyle = '#31475c';
      g.fillRect(CAM.x + 24, CAM.y + 64, CAM.w - 48, 10);
      g.fillStyle = '#ffd76a';
      g.fillRect(CAM.x + 24, CAM.y + 64, (CAM.w - 48) * Math.min(1, v.counting / SEAGRASS.countSeconds), 10);
    }
    /* the graph: bubbles in one count against light intensity */
    const px = (fraction: number) => PLOT.x + fraction * PLOT.w;
    const py = (bubbles: number) => PLOT.y + PLOT.h - (bubbles / PLOT.top) * PLOT.h;
    g.strokeStyle = '#2a3d52';
    g.lineWidth = 2;
    g.fillStyle = '#9fc3dc';
    g.font = `700 24px ${BODY}`;
    for (let b = 0; b <= 30; b += 10) {
      g.beginPath();
      g.moveTo(PLOT.x, py(b));
      g.lineTo(PLOT.x + PLOT.w, py(b));
      g.stroke();
      g.textAlign = 'right';
      g.fillText(`${b}`, PLOT.x - 10, py(b));
    }
    g.textAlign = 'center';
    for (let p = 0; p <= 100; p += 20) {
      g.beginPath();
      g.moveTo(px(p / 100), PLOT.y);
      g.lineTo(px(p / 100), PLOT.y + PLOT.h);
      g.stroke();
      g.fillText(`${p}`, px(p / 100), PLOT.y + PLOT.h + 22);
    }
    g.strokeStyle = '#9fc3dc';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(PLOT.x, PLOT.y);
    g.lineTo(PLOT.x, PLOT.y + PLOT.h);
    g.lineTo(PLOT.x + PLOT.w, PLOT.y + PLOT.h);
    g.stroke();
    g.fillStyle = '#d5e4f0';
    g.font = `800 26px ${FONT}`;
    g.fillText('light intensity (% of the light at the surface)', PLOT.x + PLOT.w / 2, PLOT.y + PLOT.h + 62);
    g.save();
    g.translate(PLOT.x - 62, PLOT.y + PLOT.h / 2);
    g.rotate(-Math.PI / 2);
    g.fillText('bubbles in 10 s', 0, 0);
    g.restore();
    // once the task is done, the line the points lie on
    if (v.solved) {
      g.strokeStyle = '#58d68d';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(px(0), py(rateFor(0)));
      g.lineTo(px(SEAGRASS.saturation), py(rateFor(SEAGRASS.saturation)));
      g.lineTo(px(1), py(rateFor(1)));
      g.stroke();
      g.fillStyle = '#7be39a';
      g.font = `800 24px ${FONT}`;
      g.textAlign = 'left';
      g.fillText('light limits the rate', px(0.21), py(8));
      g.textAlign = 'center';
      g.fillText('another factor limits the rate', px(0.69), py(26));
    }
    // where the cage is now on the light axis
    g.setLineDash([8, 8]);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px(light), PLOT.y);
    g.lineTo(px(light), PLOT.y + PLOT.h);
    g.stroke();
    g.setLineDash([]);
    v.readings.forEach((r, i) => {
      const last = i === v.readings.length - 1;
      g.fillStyle = '#ffd76a';
      g.beginPath();
      g.arc(px(r.light), py(r.bubbles), last ? 12 : 10, 0, Math.PI * 2);
      g.fill();
      if (last) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 4;
        g.stroke();
      }
    });
    if (v.readings.length === 0) {
      g.fillStyle = '#5d7389';
      g.font = `700 26px ${BODY}`;
      g.textAlign = 'center';
      g.fillText('each count adds a point', PLOT.x + PLOT.w / 2, PLOT.y + PLOT.h / 2);
    }
    screenMap.needsUpdate = true;
  };
  draw({ depth: 0, counting: -1, counted: 0, readings: [], solved: false }, 0);

  const rig: SeagrassRig = {
    handle,
    axis(centre, axis, zero) {
      object.updateWorldMatrix(true, true);
      axle.getWorldPosition(centre);
      axis.set(0, 0, 1).transformDirection(axle.matrixWorld);
      zero.set(0, 1, 0).transformDirection(axle.matrixWorld);
    },
    setCrank(angle) {
      rotor.rotation.z = angle;
    },
    button,
    press() {
      pressed = 0.25;
    },
    setCage,
    bubble,
    draw,
    tags: { winch: winchTag, button: buttonTag, screen: screenTag },
    setHighlight(on) {
      rotorMat.emissive.setHex(on ? 0x2a2000 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0.2, 2.3, 5.2], target: [0.2, 2.42, -0.5], fov: 44 },
    update(dt) {
      pressed = Math.max(0, pressed - dt);
      button.position.y = BUTTON.y + 0.03 - (pressed > 0 ? 0.025 : 0);
    },
    dispose() {
      rotorGeo.dispose();
      rotorMat.dispose();
      handle.geometry.dispose();
      (handle.material as THREE.Material).dispose();
      buttonGeo.dispose();
      buttonMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
